/* js/app-journal.js — the Hunter's Journal («Diario de caza») (design/16-journal-top-variants.html,
   B, next hunts): on top, Nuu's Memento as a ring beside the four entries missing closest to your
   bench; under it the portraits by area, the areas with the most missing first, or in the
   Journal's own order, each in a ring that fills with its kills and lights up once complete. A
   tap opens the entry as the game's page (design/17-journal-entry-variants.html, A; a modal
   <dialog>): the whole drawing (assets/journal/art/, tools/extract-journal-art.py) on the pane's
   light at the size the game draws it, and beside it the name, kills, places, description, and
   the Hunter's note under the Hunter's symbol, which the game shows only once the entry is complete
   (until then, its «Defeat {0} more…»). In a save, what's complete is the entries with
   their kills done: the game writes the kills even for the entries it completes another way (a
   boss's minions, the Void Tendrils' tablet), as the author's full Journal shows, and npm run
   check-pack checks it against Nuu's Memento (258 required since 1.1, 259 in Steel Soul; 230 and 231
   for a save of 1.0, whose game hasn't Sea of Sorrow's entries: js/completion.js inBook; six optional). An
   entry not yet seen is in shadow in a dashed ring, «???». In Free mode, the whole Journal, complete.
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
  const { t, pick, esc, NT, brackets, screenHead, sosNote, prefs, savePrefs, render, actions } = App;

  const num = (n) => App.NF[0].format(n);
  const portrait = (id) => `assets/icons/journal/${id}.webp`;
  const NAME = new Map(J.BOOK.map((e) => [e.id, e]));
  let picked = null;
  const R = SS.rooms, CO = SS.collectibles, EN = SS.enemies, JR = SS.journalRooms || {}, LOADS = SS.journalLoads || {};
  const HUNTS = 4;
  const areaName = (a) => (a && CO.AREAS[a] ? pick(CO.AREAS[a]) : '');
  /* Places the site's areas don't name: the map's Surface branch holds the Border Caves (their
     scenes, Cradle_Destroyed_Challenge_*, by the game's name for them), and the Bell Eater's arena
     is loaded by every Bellway station, so it's met on the Bellways. */
  const PLACE = [[/^Cradle_Destroyed_Challenge/i, { es: 'Cuevas Fronterizas', en: 'Border Caves' }],   // ABOVE_CRADLE
    // Sea of Sorrow's places off the Map: the raft and the Captain's last island, by the game's names.
    [/^bay_raft$/i, { es: 'Balsa de faenantes', en: 'Reelers\' Raft' }],   // BAY_LOCATION_RAFT
    [/^bay_(armada|treasure_island)$/i, { es: 'Roca Eclosión', en: 'Hatchery Rock' }]];   // BAY_LOCATION_ARMADA
  const LOADED_PLACE = { bellway_centipede_arena: () => t('mapPlace_bellway') };
  const placeOf = (scene) => areaName(R.areaOf(scene)) || pick((PLACE.find(([re]) => re.test(scene)) || [])[1] || { es: '', en: '' });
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
    if (!g || !g.bench) return null;
    if (!walked || walked.bench !== g.bench) walked = { bench: g.bench, w: R.walk(g.bench, g.lit) };
    let best = null;
    for (const [scene] of roomsOf(e)) {
      const n = R.steps(g.bench, scene, g.lit, walked.w);
      if (n != null && (!best || n < best.n)) best = { n, place: placeOf(scene) };
    }
    return best;
  }

  // Each entry's state in a game: 'done', 'seen' (listed, kills short) or 'unseen'.
  function states() {
    const g = App.game(), m = App.gameMeta();
    const book = J.BOOK.filter((e) => !g || SS.completion.inBook(e, m));   // the save's own game's; in Free mode, all
    return {
      g, m,
      list: book.map((e) => {
        const kills = g ? g.journal[e.id] : e.kills;
        const state = !g || SS.completion.journalDone(e, g.journal) ? 'done' : kills !== undefined ? 'seen' : 'unseen';
        return { e, kills: kills || 0, state };
      }),
    };
  }

  // A portrait with its kills as a ring round it: the arc is kills / needed, full and lit once complete.
  const ring = (x, cls = '') => `<span class="hj-ring is-${x.state}${cls}" style="--f:${x.state === 'done' ? 1 : Math.min(1, x.kills / (x.e.kills || 1)).toFixed(3)}">
      <img src="${portrait(x.e.id)}" alt="" loading="lazy"></span>`;

  // The entry, on a tap, as the game's page (design/17-journal-entry-variants.html, A): the whole
  // drawing on its light at the game's size, and beside it the name, kills, description and notes.
  const art = (e) => `assets/journal/art/${e.key.toLowerCase()}.webp`;
  function sheet(x) {
    if (!x) return '';
    const { e, kills, state } = x;
    const by = (e.by || []).map((id) => (NAME.get(id) ? pick(NAME.get(id).name) : null)).filter(Boolean);
    const name = pick(e.name);
    const notes = !e.note ? ''
      : state === 'done' ? `<img class="hj-sym" src="assets/journal/hunter-symbol.webp" alt=""><p class="hj-note">${esc(pick(e.note))}</p>`
      : `<img class="hj-sym is-locked" src="assets/journal/hunter-symbol.webp" alt=""><p class="hj-later">${esc(e.inspect ? t('hjInspect') : t('hjNotesDefeat', { 0: num(Math.max(0, e.kills - kills)) }))}</p>`;
    return `<dialog class="hj-sheet" tabindex="-1" aria-label="${esc(name)}"${NT}>
      <button type="button" class="icon-btn hj-sheet-x" data-act="hjPick" data-key="" aria-label="${esc(t('mapCardClose'))}" title="${esc(t('mapCardClose'))}">${App.cross}</button>
      <div class="hj-art is-${state}"><img src="${art(e)}" alt="" decoding="async"></div>
      <div class="hj-entry">
      <h3 class="hj-name">${esc(name)}</h3>
      ${e.inspect ? '' : `<p class="hj-kills"><b>${num(Math.min(kills, 9999))}</b><i class="u">/${num(e.kills)}</i></p>`}
      ${whereHtml(e, state, name)}
      ${e.optional ? `<p class="inv-not">${esc(t('hjOptional'))}</p>` : ''}
      ${e.steel ? `<p class="inv-not">${esc(t('steelSoul'))}</p>` : ''}
      ${state !== 'unseen' && e.desc ? `<p class="inv-desc">${esc(pick(e.desc))}</p>` : ''}
      ${notes}
      ${state !== 'done' && by.length ? `<p class="hj-by">${esc(t('hjBy', { names: by.join(', ') }))}</p>` : ''}
      </div></dialog>`;
  }

  /* Where it is, and the way onto the Map: the round pin the lists carry (design/69, 1 A and 2 A),
     at the end of the «Nearest» line; on the areas' line with no bench, alone with neither. */
  function whereHtml(e, state, name) {
    const where = whereOf(e);
    const near = state !== 'done' ? nearest(e, App.game()) : null;
    const pin = App.mapBeastKeys && App.mapBeastKeys(e.id).length
      ? `<button type="button" class="pg-onmap" data-act="mapBeast" data-value="${e.id}" aria-label="${esc(t('mapOnMap') + ': ' + name)}" title="${esc(t('mapOnMap'))}">${App.pin}</button>` : '';
    const line = (cls, text, last) => `<p class="${cls}${last && pin ? ' has-pin' : ''}"><span>${text}</span>${last ? pin : ''}</p>`;
    return (where.length ? line('hj-area', esc(where.slice(0, 4).join(' · ')), !near) : '')
      + (near ? line('hj-where', `${esc(t('hjNearest'))}: ${esc(near.place)}`, true) : '')
      + (!where.length && !near ? pin : '');
  }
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

  /* The search: in both languages and without accents («polilla» finds it in English too), by name
     or by area. While it has text it looks through the whole Journal, what's complete included. */
  let query = '';
  const fold = (x) => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const HAY = new Map(J.BOOK.map((e) => [e.id, fold(e.name.es + ' ' + e.name.en)]));
  const matches = (x, q) => HAY.get(x.e.id).includes(q) || whereOf(x.e).some((a) => fold(a).includes(q));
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
  function shelf(list, g) {
    const q = fold(query.trim());
    const missing = !!g && !prefs.hjAll && !q;
    const keep = (x) => (!missing || x.state !== 'done') && (!q || matches(x, q));
    const groups = prefs.hjBy !== 'book' ? byArea(list, keep) : [{ name: '', xs: list.filter(keep) }];
    const grid = groups.map((a) => (a.name ? `<section class="hj-area-group"><h3 class="ct-h"><span${NT}>${esc(a.name)}</span>
        <span class="hj-area-n">${num(a.done)}/${num(a.all)}</span>${areaPin(a)}</h3>` : '')
      + `<ul class="hj-grid">${a.xs.map(cell).join('')}</ul>${a.name ? '</section>' : ''}`).join('');
    const empty = q ? `<p class="pg-note">${esc(t('hjNone'))}</p>` : `<p class="pg-done">${App.tick}${esc(t('pgDone'))}</p>`;
    return `<div class="hj-shelf">${groups.some((a) => a.xs.length) ? grid : empty}</div>`;
  }

  App.screens.journal = (sec) => {
    const { g, m, list } = states();
    shown = list;
    const req = list.filter((x) => !x.e.optional);
    const done = req.filter((x) => x.state === 'done').length;
    const need = SS.completion.bookNeed(m);
    const seen = list.filter((x) => x.state !== 'unseen').length;
    const missing = !!g && !prefs.hjAll;
    const area = prefs.hjBy !== 'book';
    /* Two choose-ones, each in words under its label, as the Crest screen's «Try with»
       (design/48-journal-controls-variants.html, 1 A: the icons alone didn't read). */
    const pair = (id, act, label, opts) => `<div class="hj-pair"><span class="lbl" id="hj-${id}-l">${esc(label)}</span>
        <div class="seg sm" role="group" aria-labelledby="hj-${id}-l">${opts.map(([v, on, text]) =>
      `<button type="button" data-act="${act}" data-value="${v}" aria-pressed="${on}">${esc(text)}</button>`).join('')}</div></div>`;
    const search = `<label class="search hj-find"><span class="sr-only">${esc(t('hjFind'))}</span>${App.lens}
        <input type="search" data-act="hjQuery" value="${esc(query)}" placeholder="${esc(t('hjFind'))}" autocomplete="off"></label>`;
    const tools = `<div class="hj-tools">${search}<div class="hj-ctl">${g ? pair('show', 'hjShow', t('pgShow'), [['missing', missing, t('pgMissing')], ['all', !missing, t('pgAll')]]) : ''}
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
    // One the save's game hasn't (Sea of Sorrow's, with a 1.0 save) opens from its boss's card on the Map all the same.
    const current = picked ? list.find((x) => x.e.id === picked) || (NAME.has(picked) ? { e: NAME.get(picked), kills: 0, state: 'unseen' } : null) : null;
    sec.innerHTML = `<div class="hj">${brackets}${screenHead(esc(t('navJournal')))}${sosNote('journal')}
      ${g ? `<div class="hj-hero">${memento}${hunts(list, g)}</div>` : ''}
      ${tools}
      ${shelf(list, g)}
      ${sheet(current)}</div>`;
    const d = sec.querySelector('dialog.hj-sheet');
    if (d) {
      d.showModal();
      // The sheet itself takes the focus, after render() has put back the one it had (no ring on the ×).
      setTimeout(() => { const o = document.querySelector('dialog.hj-sheet[open]'); if (o) o.focus(); });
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
    hjShow(node) { prefs.hjAll = node.dataset.value === 'all'; savePrefs(); render(); },
    hjBy(node) { prefs.hjBy = node.dataset.value; savePrefs(); render(); },
  });
  // The search filters as you type; only the portraits are repainted, so the field keeps its focus.
  document.addEventListener('input', (e) => {
    if (!e.target.matches || !e.target.matches('[data-act="hjQuery"]')) return;
    query = e.target.value;
    const old = document.querySelector('.hj-shelf');
    if (!old) return;
    const { g, list } = states();
    const box = document.createElement('div');
    box.innerHTML = shelf(list, g);
    old.replaceWith(box.firstElementChild);
  });
})();
