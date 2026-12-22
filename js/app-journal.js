/* js/app-journal.js — the Hunter's Journal («Diario de caza») (design/16-journal-top-variants.html,
   B, next hunts): on top, Nuu's Memento as a ring beside the four entries missing closest to your
   bench; under it the portraits by area, the areas with the most missing first, or in the
   Journal's own order, each in a ring that fills with its kills and lights up once complete. A
   tap opens the entry (a modal <dialog>, design/03-redesign.md step 6n): a small screen framed as
   its tab, its name on the plaque, the drawing (assets/journal/art/, tools/extract-journal-art.py)
   smaller beside its kills and what's left, then its places, the description, and the Hunter's note
   under the Hunter's symbol, which the game shows only once the entry is complete. In a save, what's complete is the entries with
   their kills done: the game writes the kills even for the entries it completes another way (a
   boss's minions, the Void Tendrils' tablet), as the author's full Journal shows, and npm run
   check-pack checks it against Nuu's Memento (258 required since 1.1, 259 in Steel Soul; 230 and 231
   for a save of 1.0, whose game hasn't Sea of Sorrow's entries: js/completion.js inBook; six optional). An
   entry not yet seen is in shadow in a dashed ring, «???». In Free mode, your Journal marked by hand
   (design/03-redesign.md, step 7, Free mode's marks: all A): it starts as a New Game's, every entry in
   shadow; an entry's card marks it Not encountered, Encountered (no kills) or Completed (the kills it
   asks), each area's head has «All · None» and the ring «Start from»; the marks are pharloom.journal,
   kills by entry as a save keeps them (js/app-saves.js setFreeGame), so the Map, Progress and Your
   game read them as a save's (App.journalNow). Free mode has no mode: Steel Soul's entry shows and is
   marked, outside the 258 Nuu asks.
   Where to find each one: js/journal-rooms.js, from the game's own files: the enemies it places in
   each scene, and for the 33 it makes at run time (bosses, a hive's, a corpse's, a hazard's) the
   scenes whose objects name or spawn them; an arena off the map (Lost Lace's, the Bell Eater's)
   as the scenes that load it. Named by area; the Border Caves, which the site's areas don't
   have, by the game's name, and the Bell Eater by the Bellways it's met from; with no scene, a
   boss by its wiki infobox (js/enemies.js BOSSES). In a save, the nearest place from your bench in
   rooms (js/rooms.js), and on top, what's missing closest.
   Shares SS.app with js/app.js (see there). */
(() => {
  'use strict';
  const SS = globalThis.SS;
  const J = SS.journal;
  const App = SS.app;
  const { t, pick, esc, NT, brackets, screenHead, prefs, savePrefs, render, actions } = App;

  const num = (n) => App.NF[0].format(n);
  const portrait = (id) => `assets/icons/journal/${id}.webp`;
  const NAME = new Map(J.BOOK.map((e) => [e.id, e]));
  let picked = null;
  const R = SS.rooms, CO = SS.collectibles, EN = SS.enemies, JR = SS.journalRooms || {}, LOADS = SS.journalLoads || {};
  const HUNTS = 4;
  const areaName = (a) => (a && CO.AREAS[a] ? pick(CO.AREAS[a]) : '');
  /* The Bell Eater's arena is loaded by every Bellway station, so it's met on the Bellways. The
     places the site's areas don't name are js/rooms.js's (placeOf). */
  const LOADED_PLACE = { bellway_centipede_arena: () => t('mapPlace_bellway') };
  const placeOf = (scene) => areaName(R.areaOf(scene)) || pick(R.placeOf(scene) || { es: '', en: '' });
  // Its rooms in this game: a save from before 1.1 has none of Sea of Sorrow's, where some of the base game's bugs are too.
  const roomsOf = (e) => { const r = JR[e.key] || []; return App.game() && SS.completion.beforeSos(App.gameMeta()) ? r.filter(([s]) => !/^bay_/i.test(s)) : r; };
  // Where an entry is: its places, the one with the most first; with no scene, its boss infobox's.
  function whereOf(e) {
    if (LOADED_PLACE[LOADS[e.key]]) return [LOADED_PLACE[LOADS[e.key]]()];
    const by = new Map();
    for (const [scene, n] of roomsOf(e)) { const a = placeOf(scene); if (a) by.set(a, (by.get(a) || 0) + n); }
    if (by.size) return [...by].sort((a, b) => b[1] - a[1]).map(([a]) => a);
    const foe = EN.FOES.find((f) => f.key === e.key && f.boss);
    const info = foe && EN.BOSSES[foe.page];
    return info && info.where ? info.where.map((w) => pick(w)) : [];
  }
  // The nearest place it's in from your bench: { place, n } or null.
  let walked = null;
  function nearest(e, g) {
    const from = R.sceneIn(g);
    if (!from) return null;
    const lit = R.litOf(g), k = [from, ...lit].join('|');
    if (!walked || walked.k !== k) walked = { k, w: R.walk(from, lit) };
    let best = null;
    for (const [scene] of roomsOf(e)) {
      const n = R.steps(from, scene, null, walked.w);
      if (n != null && (!best || n < best.n)) best = { n, place: placeOf(scene) };
    }
    return best;
  }

  /* The Journal the site shows, for every screen: a save's, or Free mode's marks (js/app-saves.js
     freeGame), the kills by entry. { journal, meta, free } (meta null in Free mode: no mode, no
     version, so Nuu asks 258), or null. journalCount: Nuu's count of it, { done, need }. */
  App.journalNow = () => {
    const g = App.game();
    if (g) return { journal: g.journal, meta: App.gameMeta(), free: false };
    const f = App.freeGame ? App.freeGame() : null;
    return f ? { journal: f.journal || {}, meta: null, free: true } : null;
  };
  App.journalCount = () => {
    const j = App.journalNow();
    return j ? { done: SS.completion.bookDone(j.journal, j.meta), need: SS.completion.bookNeed(j.meta) } : null;
  };

  // Each entry's state in a game: 'done', 'seen' (listed, kills short) or 'unseen'.
  function states() {
    const g = App.game(), now = App.journalNow(), m = now ? now.meta : null, jr = now ? now.journal : {};
    const book = J.BOOK.filter((e) => !g || SS.completion.inBook(e, m));   // the save's own game's; in Free mode, all
    return {
      g, m, free: !!now && now.free,
      list: book.map((e) => {
        const kills = jr[e.id];
        const state = SS.completion.journalDone(e, jr) ? 'done' : kills !== undefined ? 'seen' : 'unseen';
        return { e, kills: kills || 0, state };
      }),
    };
  }

  // A portrait with its kills as a ring round it: the arc is kills / needed, full and lit once complete.
  const ring = (x, cls = '') => `<span class="hj-ring is-${x.state}${cls}" style="--f:${x.state === 'done' ? 1 : Math.min(1, x.kills / (x.e.kills || 1)).toFixed(3)}">
      <img src="${portrait(x.e.id)}" alt="" loading="lazy"></span>`;

  /* The entry, on a tap (design/03-redesign.md, step 6n, after design/17-journal-entry-variants.html):
     a small screen of its own, framed and lit as its tab, its name on the plaque. Its drawing smaller,
     beside its kills in the list's ring and what's left; under them its areas as tags (the nearest
     lit) and the way to it, and the game's page: the description and the Hunter's note under his
     symbol, which the game shows only once the entry is complete. */
  const art = (e) => `assets/journal/art/${e.key.toLowerCase()}.webp`;
  /* Free mode's mark, under the kills: the game's two words and the one before them, as a
     choose-one (design/145, 1 A). Completed sets the kills the entry asks; Encountered, none. The
     Void Tendrils, with no kills, is either. */
  function marker(x) {
    const { e, state } = x;
    const opts = [['unseen', t('hjMarkUnseen')], ...(e.inspect ? [] : [['seen', t('hjMarkSeen')]]), ['done', t('hjDone')]];
    return `<div class="seg sm hj-mark" role="group" aria-label="${esc(t('hjMarkAs'))}">${opts.map(([v, text]) =>
      `<button type="button" data-act="hjMark" data-key="${e.id}" data-value="${v}" aria-pressed="${state === v}">${esc(text)}</button>`).join('')}</div>`;
  }
  let shownSheet = '';   // the entry the card showed last: drawn again after a mark, it doesn't slide in again
  function sheet(x, free) {
    if (!x) return '';
    const { e, kills, state } = x;
    const again = shownSheet === e.id;
    shownSheet = e.id;
    const by = (e.by || []).map((id) => (NAME.get(id) ? pick(NAME.get(id).name) : null)).filter(Boolean);
    const name = pick(e.name);
    const f = state === 'done' ? 1 : Math.min(1, kills / (e.kills || 1));
    const count = e.inspect ? '' : `<p class="sh-kills is-${state}" style="--f:${f.toFixed(3)}"><b>${num(Math.min(kills, 9999))}</b><i class="u">/${num(e.kills)}</i></p>`;
    const left = state === 'done' ? `<p class="sh-state is-got">${App.tick}<span>${esc(t('hjDone'))}</span></p>`
      : `<p class="sh-state"><i class="sh-dot" aria-hidden="true"></i><span>${esc(e.inspect ? t('hjInspect') : state === 'unseen' ? t('hjUnseen') : t('hjNotesDefeat', { 0: num(Math.max(0, e.kills - kills)) }))}</span></p>`;
    const notes = !e.note ? '' : state === 'done' ? `<img class="hj-sym" src="assets/journal/hunter-symbol.webp" alt=""><p class="hj-note">${esc(pick(e.note))}</p>`
      : '<img class="hj-sym is-locked" src="assets/journal/hunter-symbol.webp" alt="">';
    return `<dialog class="hj-sheet${again ? ' is-again' : ''}" tabindex="-1" aria-label="${esc(name)}"${NT}>${App.sheetHead(esc(name))}
      <button type="button" class="icon-btn hj-sheet-x" data-act="hjPick" data-key="" aria-label="${esc(t('mapCardClose'))}" title="${esc(t('mapCardClose'))}">${App.cross}</button>
      <div class="sh-top${free ? ' has-mark' : ''}"><div class="sh-art is-${state}"><img src="${art(e)}" alt="" decoding="async"></div>
      <div class="sh-id">${count}${left}</div>${free ? marker(x) : ''}</div>
      <div class="sh-body">${whereHtml(e, state, name)}
      ${e.optional ? `<p class="inv-not">${esc(t('hjOptional'))}</p>` : ''}
      ${e.steel ? `<p class="inv-not">${esc(t('steelSoul'))}</p>` : ''}
      ${state !== 'unseen' && e.desc ? `<p class="inv-desc">${esc(pick(e.desc))}</p>` : ''}
      ${notes}
      ${state !== 'done' && by.length ? `<p class="hj-by">${esc(t('hjBy', { names: by.join(', ') }))}</p>` : ''}
      </div></dialog>`;
  }

  /* Where it is, and the way onto the Map: its areas as tags, the nearest from your bench lit, and the
     round pin the lists carry (design/69, 1 A and 2 A) at the end of the «Nearest» line, or of the
     areas with no bench. */
  function whereHtml(e, state, name) {
    const where = whereOf(e);
    const near = state !== 'done' ? nearest(e, App.game()) : null;
    const pin = App.mapBeastKeys && App.mapBeastKeys(e.id).length
      ? `<button type="button" class="pg-onmap" data-act="mapBeast" data-value="${e.id}" aria-label="${esc(t('mapOnMap') + ': ' + name)}" title="${esc(t('mapOnMap'))}">${App.pin}</button>` : '';
    const tags = where.length ? `<ul class="hj-areas">${where.slice(0, 4).map((a) => `<li${near && near.place === a ? ' class="is-near"' : ''}>${esc(a)}</li>`).join('')}</ul>` : '';
    return (near ? tags + `<p class="hj-where"><span class="lbl">${esc(t('hjNearest'))}</span><span>${esc(near.place)}</span>${pin}</p>`
      : tags || pin ? `<div class="hj-where">${tags}${pin}</div>` : '');
  }

  /* Free mode, beside the ring: what it is, and where to start from (design/145, 3 A), as the
     Inventory's: a New Game's Journal, or every entry complete. */
  const freeSide = () => `<div class="hj-free"><p class="inv-lead">${esc(t('hjFreeLead'))}</p>
      <p class="inv-presets"><span class="lbl">${esc(t('invStart'))}</span><button type="button" class="text-btn" data-act="hjStart" data-value="base">${esc(t('invBase'))}</button>
        <span class="lbl" aria-hidden="true">·</span><button type="button" class="text-btn" data-act="hjStart" data-value="all">${esc(t('hjAllDone'))}</button></p></div>`;
  // The hunts: what's missing closest to your bench, by rooms, as cards.
  function hunts(list, g) {
    if (!g || !g.bench) return '';
    const rows = list.filter((x) => x.state !== 'done' && !x.e.optional).map((x) => ({ x, near: nearest(x.e, g) }))
      .filter((r) => r.near).sort((a, b) => a.near.n - b.near.n).slice(0, HUNTS);
    if (!rows.length) return '';
    return `<section class="hj-hunts" aria-labelledby="hj-hunts-h"><h3 class="ct-h" id="hj-hunts-h">${esc(t('hjNear'))}</h3>
      <ol class="hj-hunt-row">${rows.map(({ x }) => `<li><button type="button" class="hj-hunt${picked === x.e.id ? ' is-picked' : ''}" data-act="hjPick" data-key="${x.e.id}"${NT}>
        ${ring(x)}<b>${esc(pick(x.e.name))}</b>
        <span class="hj-hunt-left">${esc(x.e.inspect ? t('hjInspect') : t('hjLeft', { n: num(Math.max(0, x.e.kills - x.kills)) }))}</span></button></li>`).join('')}</ol></section>`;
  }

  let shown = [];
  const cell = (x) => {
    const key = x.e.id, name = x.state === 'unseen' ? '???' : pick(x.e.name);
    return `<li><button type="button" class="hj-cell${picked === key ? ' is-picked' : ''}" data-act="hjPick" data-key="${key}"
        aria-pressed="${picked === key}" title="${esc(name)}" aria-label="${esc(name + ' · ' + t('hjState_' + x.state))}"${NT}>
        ${ring(x)}${x.e.optional ? '<span class="hj-opt" aria-hidden="true"></span>' : ''}</button></li>`;
  };
  // The areas, the ones with the most missing first; what has no place, last as «Elsewhere».
  function byArea(list, keep) {
    const areas = new Map();
    for (const x of list) {
      const a = whereOf(x.e)[0] || '';
      if (!areas.has(a)) areas.set(a, []);
      areas.get(a).push(x);
    }
    const left = (xs) => xs.filter((x) => x.state !== 'done').length;
    return [...areas].sort(([a, xs], [b, ys]) => (!a) - (!b) || left(ys) - left(xs))
      .map(([a, xs]) => ({ name: a || t('hjElsewhere'), done: xs.filter((x) => x.state === 'done').length, all: xs.length, xs: xs.filter(keep),
        open: xs.filter((x) => x.state !== 'done') }))
      .filter((a) => a.xs.length);
  }

  /* The search: in Spanish, English and the language in use, without accents («polilla» finds it in
     English too), by name or by area. While it has text it looks through the whole Journal, what's
     complete included. */
  let query = '';
  const fold = (x) => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const HAY = new Map(J.BOOK.map((e) => [e.id, fold(e.name.es + ' ' + e.name.en)]));
  const matches = (x, q) => HAY.get(x.e.id).includes(q) || fold(pick(x.e.name)).includes(q) || whereOf(x.e).some((a) => fold(a).includes(q));
  /* An area's pin (design/106-group-pins-variants.html, 3 A): the Map on the rooms of that area
     where its entries not yet complete are met (the 'beast' marks); an entry met only elsewhere
     (the Bellways') brings all its rooms. */
  function areaPin(a) {
    if (!App.groupPin || !App.mapApi || !a.open.length) return '';
    const ids = new Set(a.open.map((x) => x.e.id));
    const marks = App.mapApi.list().filter((m) => m.layer === 'beast' && ids.has(m.entry));
    const here = marks.filter((m) => placeOf(m.scene) === a.name);
    return App.groupPin('hj:' + a.name, (here.length ? here : marks).map((m) => m.key), a.name, 'hj-pin');
  }
  // The portraits, by area or in the Journal's order, with what the two choose-ones and the search keep.
  /* An area's «All · None» in Free mode (design/145, 3 A), as the Inventory's shelves: every entry
     of it complete, or none of it marked. */
  const areaAll = (a) => `<span class="inv-all hj-all">
      <button type="button" class="text-btn" data-act="hjArea" data-area="${esc(a.name)}" data-value="1">${esc(t('invAll'))}</button><span aria-hidden="true">·</span>
      <button type="button" class="text-btn" data-act="hjArea" data-area="${esc(a.name)}" data-value="0">${esc(t('invNone'))}</button></span>`;
  function shelf(list, free) {
    const q = fold(query.trim());
    const missing = !prefs.hjAll && !q;
    const keep = (x) => (!missing || x.state !== 'done') && (!q || matches(x, q));
    const groups = prefs.hjBy !== 'book' ? byArea(list, keep) : [{ name: '', xs: list.filter(keep) }];
    const grid = groups.map((a) => (a.name ? `<section class="hj-area-group"><h3 class="ct-h"><span${NT}>${esc(a.name)}</span>
        <span class="hj-area-n">${num(a.done)}/${num(a.all)}</span>${free ? areaAll(a) : ''}${areaPin(a)}</h3>` : '')
      + `<ul class="hj-grid">${a.xs.map(cell).join('')}</ul>${a.name ? '</section>' : ''}`).join('');
    const empty = q ? `<p class="pg-note">${esc(t('hjNone'))}</p>` : `<p class="pg-done">${App.tick}${esc(t('pgDone'))}</p>`;
    return `<div class="hj-shelf">${groups.some((a) => a.xs.length) ? grid : empty}</div>`;
  }

  App.screens.journal = (sec) => {
    const { g, m, free, list } = states();
    shown = list;
    // Nuu's count: in Free mode Steel Soul's entry shows but isn't asked, as in Classic (design/145, 4 A).
    const req = list.filter((x) => !x.e.optional && SS.completion.inBook(x.e, m));
    const done = req.filter((x) => x.state === 'done').length;
    const need = SS.completion.bookNeed(m);
    const seen = list.filter((x) => x.state !== 'unseen').length;
    const missing = !prefs.hjAll;
    const area = prefs.hjBy !== 'book';
    /* Two choose-ones, each in words under its label, as the Crest screen's «Try with»
       (design/48-journal-controls-variants.html, 1 A: the icons alone didn't read). */
    const pair = (id, act, label, opts) => `<div class="hj-pair"><span class="lbl" id="hj-${id}-l">${esc(label)}</span>
        <div class="seg sm" role="group" aria-labelledby="hj-${id}-l">${opts.map(([v, on, text]) =>
      `<button type="button" data-act="${act}" data-value="${v}" aria-pressed="${on}">${esc(text)}</button>`).join('')}</div></div>`;
    const search = `<label class="search hj-find"><span class="sr-only">${esc(t('hjFind'))}</span>${App.lens}
        <input type="search" data-act="hjQuery" value="${esc(query)}" placeholder="${esc(t('hjFind'))}" autocomplete="off"></label>`;
    const tools = `<div class="hj-tools">${search}<div class="hj-ctl">${g || free ? pair('show', 'hjShow', t('pgShow'), [['missing', missing, t('pgMissing')], ['all', !missing, t('pgAll')]]) : ''}
        ${pair('order', 'hjBy', t('hjOrder'), [['area', area, t('hjByArea')], ['book', !area, t('hjByBook')]])}</div></div>`;
    /* The Memento as a ring: complete, and a dimmer arc for what's seen and not yet complete. A game
       that got it before 1.1, when Nuu asked for 230 (231), keeps it with Sea of Sorrow's still to do:
       its ring says what it counts, the Journal's own COMPLETED, not a Memento already had. */
    const kept = !!g && done < need && g.extras.some((i) => SS.spots.EXTRAS[i][2][0] === 'memento' && SS.spots.EXTRAS[i][2][1] === 'Hunter Memento');
    const memento = `<div class="hj-memento" role="img" style="--d:${(done / need).toFixed(3)};--s:${(seen / list.length).toFixed(3)}"
        aria-label="${esc(t(kept ? 'mapDone' : 'hjMemento') + ': ' + num(done) + '/' + num(need) + ' · ' + t('hjSeen', { n: num(seen), m: num(list.length) }))}">
        <div><b>${num(done)}</b><i class="u">/${num(need)}</i><span>${esc(t(kept ? 'mapDone' : 'hjMementoShort'))}</span></div></div>`;
    /* The entry is a modal: drawn only on the Journal itself. Painted again while another screen
       shows (its «See on the map» took the page elsewhere), it would lock that screen, so leaving
       closes it for good. */
    if (prefs.view !== 'journal') picked = null;
    if (!picked) shownSheet = '';
    // One the save's game hasn't (Sea of Sorrow's, with a 1.0 save) opens from its boss's card on the Map all the same.
    const current = picked ? list.find((x) => x.e.id === picked) || (NAME.has(picked) ? { e: NAME.get(picked), kills: 0, state: 'unseen' } : null) : null;
    sec.innerHTML = `<div class="hj">${brackets}${screenHead(esc(t('navJournal')))}
      ${g || free ? `<div class="hj-hero">${memento}${g ? hunts(list, g) : freeSide()}</div>` : ''}
      ${tools}
      ${shelf(list, free)}
      ${sheet(current, free)}</div>`;
    const d = sec.querySelector('dialog.hj-sheet');
    if (d) {
      d.showModal();
      // The sheet itself takes the focus, after render() has put back the one it had (no ring on the ×);
      // drawn again after a mark, the focus stays on the mark.
      const again = d.classList.contains('is-again');
      setTimeout(() => {
        const o = document.querySelector('dialog.hj-sheet[open]'), on = document.activeElement;
        if (o && (!again || !o.contains(on) || on.classList.contains('hj-sheet-x'))) o.focus();
      });
      d.addEventListener('close', () => { if (d.isConnected) close(d); });   // not when a render replaces it
      // A tap on the dim around it closes it too.
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    }
  };
  /* Closing the entry (its ×, Esc, the dim around it): the focus goes back to what opened it (a
     hunt's card or a portrait); if that isn't drawn any more (a complete entry in «What's
     missing»), to the entry's other control, and failing that to the screen's title. */
  let opener = '';
  function close(d) {
    const key = picked;
    if (!key) return;
    picked = null;
    if (d.open) d.close();
    render();
    const own = (c) => document.querySelector(`.${c}[data-key="${key}"]`);
    const b = (opener === 'hunt' ? own('hj-hunt') || own('hj-cell') : own('hj-cell') || own('hj-hunt'))
      || document.querySelector('.screen:not([hidden]) .screen-title');
    if (b) b.focus({ preventScroll: true });
  }
  // Leaving the screen with the entry open (the browser's back): a modal left behind would lock the page.
  window.addEventListener('hashchange', () => {
    const d = document.querySelector('dialog.hj-sheet[open]');
    if (d) { picked = null; d.close(); }
  });

  // The Map's "See in the Journal": that entry open when the screen shows.
  App.journalOpen = (id) => { picked = id; opener = ''; };

  Object.assign(actions, {
    hjPick(node) {
      const d = document.querySelector('dialog.hj-sheet[open]');
      if (d) { close(d); return; }
      picked = node.dataset.key || null;
      opener = node.classList.contains('hj-hunt') ? 'hunt' : 'cell';
      render();
    },
    /* Free mode's marks (js/app-saves.js setFreeGame): one entry from its card, an area, or the
       whole Journal from the ring's «Start from». */
    hjMark(node) {
      const e = NAME.get(node.dataset.key);
      if (e) setMarks((j) => mark(j, e, node.dataset.value));
    },
    hjArea(node) {
      const v = node.dataset.value === '1' ? 'done' : 'unseen';
      setMarks((j) => { for (const x of shown) if ((whereOf(x.e)[0] || t('hjElsewhere')) === node.dataset.area) mark(j, x.e, v); });
    },
    hjStart(node) {
      setMarks((j) => { for (const e of J.BOOK) mark(j, e, node.dataset.value === 'all' ? 'done' : 'unseen'); });
    },
    hjShow(node) { prefs.hjAll = node.dataset.value === 'all'; savePrefs(); render(); },
    hjBy(node) { prefs.hjBy = node.dataset.value; savePrefs(); render(); },
  });
  // An entry marked in a Journal (kills by entry): not encountered, encountered with none, or complete.
  function mark(j, e, v) {
    if (v === 'unseen') delete j[e.id];
    else j[e.id] = v === 'done' || e.inspect ? e.kills || 0 : 0;
  }
  function setMarks(f) {
    const g = App.game() ? null : App.freeGame && App.freeGame();
    if (!g) return;
    g.journal = { ...(g.journal || {}) };
    f(g.journal);
    App.setFreeGame(g);
    render();
  }
  // Each entry asks for the game: read once, as in a render (js/app-saves.js oneReading; one cached from before it hasn't it).
  const once = (fn) => (App.oneReading ? App.oneReading(fn) : fn());
  // The search filters as you type; only the portraits are repainted, so the field keeps its focus.
  document.addEventListener('input', (e) => {
    if (!e.target.matches || !e.target.matches('[data-act="hjQuery"]')) return;
    query = e.target.value;
    const old = document.querySelector('.hj-shelf');
    if (!old) return;
    const box = document.createElement('div');
    once(() => { const { free, list } = states(); box.innerHTML = shelf(list, free); });
    old.replaceWith(box.firstElementChild);
  });
})();
