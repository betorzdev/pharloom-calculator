/* js/app-feats.js: the game's achievements, Progress's fourth tab (design/149-achievements-variants.html,
   Albert's choices, all A: a card in Progress; what's left in this game first, then what only a new
   game can earn, then the earned as a shelf of the game's own pictures; the secret ones shown, tagged
   as the game tags them; the 30 hours of Speed Completion as a clock over the list; and shared.dat as
   Steam has them). The list is js/achievements.js, what a save says of each js/feats.js.
   shared.dat is the account's: what every game in that Steam folder has earned. The site keeps its
   keys once (pharloom.shared, whichever profile is open: the file names no profile), from the tab's
   own button or from the import, where it's no profile (js/app-saves.js). Kept, it counts as earned;
   the save says what's left and where. Shares SS.app with js/app.js (see there). */
(() => {
  'use strict';
  const SS = globalThis.SS;
  const App = SS.app;
  const { t, pick, esc, NT, load, save, track, render, actions } = App;
  const F = SS.savefile, FE = SS.feats, R = SS.rooms, CO = SS.collectibles, SP = SS.spots, QU = SS.quests;
  const LIST = SS.achievements.LIST, KEYS = new Set(LIST.map((a) => a.key));
  const num = (n) => App.NF[0].format(n);

  /* ── shared.dat, kept ─────────────────────────────────────────────── */
  const SHARED = 'pharloom.shared';
  // { keys: the achievements it has (of the list), saved: the file's date } or null.
  function shared() {
    try {
      const x = JSON.parse(load(SHARED) || 'null');
      if (!x || !Array.isArray(x.keys)) return null;
      return { keys: x.keys.filter((k) => KEYS.has(k)), saved: Number.isFinite(x.saved) ? x.saved : null };
    } catch (e) { return null; }
  }
  /* A file's bytes → kept as the account's, or { ok: false }. via: where it came in ('progress', the
     tab's button; 'import', where a profile goes), for the import-shared event. */
  function takeShared(bytes, saved, via) {
    const r = F.readShared(bytes);
    if (!r.ok) return r;
    const keys = LIST.map((a) => a.key).filter((k) => r.keys.includes(k));
    save(SHARED, JSON.stringify({ keys, saved: Number.isFinite(saved) ? saved : null }));
    track('import-shared', { via, n: String(keys.length) });
    return { ok: true, n: keys.length };
  }

  /* ── Each achievement on screen ───────────────────────────────────── */
  const MEMORY_AREA = { nyleth: 'SHELLWOOD', 'skarrsinger-karmelita': 'HUNTERS_MARCH' };   // a memory, by where it's entered
  const bossArea = (id) => {
    const b = SP.BOSSES.find((x) => x[0] === id);
    const a = MEMORY_AREA[id] || (b && R.areaOf(b[1]));
    return a && CO.AREAS[a] ? pick(CO.AREAS[a]) : '';
  };
  const hm = (s) => { s = Math.max(0, Math.floor(s)); return t('impTime', { h: num(Math.floor(s / 3600)), m: num(Math.floor((s % 3600) / 60)) }); };
  const pct = (n) => num(n) + App.pctSpace();
  /* Each one's state: 'got' (this game, or the account's shared.dat), 'new' (only another game can
     earn it) or 'left', with what the save says of it (js/feats.js state). */
  function rows(own, meta) {
    const st = own ? FE.state(own, meta) : null, sh = shared(), acc = new Set(sh ? sh.keys : []);
    return LIST.map((a) => {
      const s = st ? st[a.key] : {};
      const kind = s.got || acc.has(a.key) ? 'got' : s.newGame ? 'new' : 'left';
      return { a, s, kind };
    });
  }
  const bar = (have, of) => `<span class="ach-bar" aria-hidden="true"><i style="width:${(100 * Math.min(have, of) / of).toFixed(1)}%"></i></span>`;
  // What's left of one, in a few words: where (with its pin), how far, the time, or why only a new game.
  function leftHtml(r) {
    const { s, kind } = r;
    if (kind === 'new') return `<span>${esc(s.newGame === 'steel' ? t('achSteelOnly', { mode: t('steelSoul') }) : t('achOverTime', { h: num(s.newGame === 'time' && s.limit ? s.limit / 3600 : 0) }))}</span>`;
    if (!s || s.got === undefined) return '';
    const parts = [];
    if (s.clock) parts.push(`<span>${esc(t('achTimeLeft', { time: hm(s.clock.limit - s.clock.now) }))}</span>`);
    if (s.boss) {
      const where = bossArea(s.boss), name = where || '';
      const onMap = !App.mapHas || App.mapHas('boss:' + s.boss);
      parts.push(`<span class="ach-where">${esc(where)}${onMap ? `<button type="button" class="pg-onmap" data-act="mapShow" data-value="boss:${esc(s.boss)}" aria-label="${esc(t('mapOnMap') + (name ? ': ' + name : ''))}" title="${esc(t('mapOnMap'))}">${App.pin}</button>` : ''}</span>`);
    } else if (s.quest && QU.CHAIN[s.quest]) {
      const q = QU.CHAIN[s.quest];
      // The wish by its name, unless the achievement has the same (Passing of the Age), and where it's taken.
      const same = pick(q.name) === pick(r.a.name);
      parts.push(`<span class="ach-where">${[same ? '' : pick(q.name), q.loc ? pick(q.loc) : ''].filter(Boolean).map((x) => `<span${NT}>${esc(x)}</span>`).join(' · ')}</span>`);
    }
    if (s.of) {
      const n = s.of === 100 ? `<b>${esc(pct(s.have))}</b>` : `<b>${num(s.have)}</b>/${num(s.of)}`;
      const names = s.left && s.left.length && s.left.length <= 9 ? `<span class="ach-names"${NT}>${esc(s.left.map((x) => pick(x.name)).join(', '))}</span>` : '';
      parts.push(`<span class="ach-n">${n}</span>${bar(s.have, s.of)}${names}`);
    }
    return parts.join('');
  }
  function rowHtml(r) {
    const { a, kind } = r;
    const tag = a.hidden && kind !== 'got' ? `<span class="ach-tag">${esc(t('achSecret'))}</span>` : '';
    return `<li class="ach-row is-${kind}"><img class="ach-ic" src="${FE.icon(a.key)}" alt="" width="56" height="56" loading="lazy">
      <div class="ach-txt"><p class="ach-name"><span${NT}>${esc(pick(a.name))}</span>${tag}</p><p class="ach-cond"${NT}>${esc(pick(a.desc))}</p></div>
      <div class="ach-left">${kind === 'got' ? `<span class="ach-tick">${App.tick}</span>` : leftHtml(r)}</div></li>`;
  }
  const head = (title, n) => `<h3 class="ach-h"><span>${esc(title)}</span><span class="ach-h-n">${n}</span></h3>`;
  const byKey = (list, k) => list.find((r) => r.a.key === k);

  /* The 100% in 30 hours (4 A): while this game can still earn it, the time it has left and how far
     its 100% is, and what the same run earns with it. */
  function clockHtml(list) {
    const r = byKey(list, 'SPEED_COMPLETION');
    if (!r || r.kind !== 'left' || !r.s.clock) return '';
    const { now, limit } = r.s.clock, name = pick(r.a.name);
    const also = ['COMPLETION', 'STEEL_SOUL_FULL'].map((k) => byKey(list, k)).filter((x) => x && x.kind === 'left');
    const icon = (x) => `<img src="${FE.icon(x.a.key)}" alt="${esc(pick(x.a.name))}" title="${esc(pick(x.a.name))}" width="32" height="32" loading="lazy">`;
    return `<section class="ach-clock" aria-label="${esc(name)}"><img class="ach-clock-ic" src="${FE.icon('SPEED_COMPLETION')}" alt="" width="112" height="112">
      <p class="ach-clock-t"${NT}>${esc(name)}</p>
      <p class="ach-clock-n">${esc(hm(limit - now))}<small>${esc(t('achClockOf', { h: num(limit / 3600) }))}</small></p>
      <div class="ach-clock-m"><span>${esc(t('achTime'))}</span>${bar(now, limit)}<b>${esc(hm(now))}</b>
        <span>${esc(pct(100))}</span>${bar(r.s.have, 100)}<b>${esc(pct(r.s.have))}</b></div>
      <p class="ach-clock-also">${also.length ? `${esc(t('achSameRun'))} ${also.map(icon).join('')} ${esc(t('achThenEnd'))}` : esc(t('achEndToo'))}</p>
    </section>`;
  }
  // shared.dat: the button that adds it, or which it is and the one that takes it away.
  function sharedHtml() {
    const sh = shared();
    if (!sh) {
      const file = (x) => `<span class="ach-file"${NT}>${x}</span>`;
      const text = esc(t('achShared', { file: '\u0001', user: '\u0002' })).replace('\u0001', file('shared.dat')).replace('\u0002', file('user1.dat'));
      return `<div class="ach-shared"><span class="ach-shared-t">${text}${sharedBad ? `<span class="ach-shared-bad" role="alert">${esc(t('achSharedBad'))}</span>` : ''}</span>
        <button type="button" class="btn" data-act="achShared">${esc(t('achSharedAdd'))}</button></div>`;
    }
    return `<div class="ach-shared is-on"><span class="ach-shared-t"><span class="ach-file"${NT}>shared.dat</span> · ${esc(t('achSharedOn', { n: num(sh.keys.length), max: num(LIST.length) }))}</span>
      <button type="button" class="btn btn-quiet" data-act="achSharedDrop">${esc(t('achSharedDrop'))}</button></div>`;
  }
  let sharedBad = false;

  /* The card's count: earned (the save's and the account's) of all; with neither, how many there are. */
  App.featsCount = (own) => {
    const list = rows(own, own ? App.gameMeta() : null);
    return own || shared() ? `<b>${num(list.filter((r) => r.kind === 'got').length)}</b>/${num(LIST.length)}` : num(LIST.length);
  };
  // The tab's panel. Without a save, every achievement as a guide, the account's earned on the shelf.
  App.featsPanel = (own) => {
    const list = rows(own, own ? App.gameMeta() : null);
    const clock = own ? clockHtml(list) : '';
    const left = list.filter((r) => r.kind === 'left' && !(clock && r.a.key === 'SPEED_COMPLETION'));
    // The nearest first: by how much of it is done; the rest in the game's order.
    const done = (r) => (r.s && r.s.of ? r.s.have / r.s.of : 0);
    if (own) left.sort((x, y) => done(y) - done(x));
    const fresh = list.filter((r) => r.kind === 'new'), got = list.filter((r) => r.kind === 'got');
    let body = '';
    if (left.length) body += `<section>${head(own ? t('achLeft') : t('achTitle'), num(left.length))}<ul class="ach-rows">${left.map(rowHtml).join('')}</ul></section>`;
    if (fresh.length) body += `<section>${head(t('achNewGame'), num(fresh.length))}<ul class="ach-rows">${fresh.map(rowHtml).join('')}</ul></section>`;
    if (got.length) {
      body += `<section>${head(t('achEarned'), num(got.length))}<ul class="ach-shelf">${got.map((r) => `<li><img src="${FE.icon(r.a.key)}" alt="${esc(pick(r.a.name))}" title="${esc(pick(r.a.name))}" width="48" height="48" loading="lazy"></li>`).join('')}</ul></section>`;
    }
    return `<div class="ach">${own ? sharedHtml() : ''}${clock}${body}</div>`;
  };

  /* The tab's own file picker for shared.dat, outside the screen (which is redrawn whole), opened
     from the click itself as browsers require. Read here, never sent anywhere. */
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.accept = '.dat';
  picker.hidden = true;
  document.body.appendChild(picker);
  picker.addEventListener('change', () => {
    const file = picker.files && picker.files[0];
    picker.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const r = takeShared(new Uint8Array(reader.result), file.lastModified, 'progress');
      sharedBad = !r.ok;
      render();
    };
    reader.onerror = () => { sharedBad = true; render(); };
    reader.readAsArrayBuffer(file);
  });

  Object.assign(actions, {
    achShared() { picker.click(); },
    achSharedDrop() {
      save(SHARED, null);
      sharedBad = false;
      render();
      const b = document.querySelector('[data-act="achShared"]');
      if (b) b.focus();
    },
  });
  Object.assign(App, { featsShared: shared, takeShared });
})();
