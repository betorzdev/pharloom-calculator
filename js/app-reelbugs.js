/* js/app-reelbugs.js: the Reelbugs screen, Sea of Sorrow's fishing (design/03-redesign.md,
   step 6e, all the recommended ones): the sixty by region with the water each bites
   best in, or laid out as Scratch's board (step 6m), what's in the net in a box on top (step 6j), what Scratch gives for them on a thread, and a page per species; on the other side of its
   switch, what else bites (step 6g): the strings and bundles, where and how often, those a water gives once
   with the save's word of each; and what the Map draws of it all (reelMarks, reelCard, called by
   js/app-map.js): each species at its best water, at every other the one you lack that bites most
   there (step 6j), what a water gives once at that water with a switch of its own, and one species'
   waters with its share in each (step 6f).
   The data and the odds are js/reelbugs.js; what Scratch has, what's in the net and which one-offs have
   bitten, the save's (js/savefile.js reelGiven, reelNet, reelOnce). In Free mode, the species given are
   marked by hand (step 6n, design/146: a box where a given one's tick goes, on its page, on Scratch's
   board and on its card on the Map), kept as a save keeps them (reelGiven in pharloom.progress,
   js/app-saves.js App.setFreeGame); the net and what a water gives once stay a guide. */
(() => {
  'use strict';
  const SS = globalThis.SS, App = SS.app, RB = SS.reelbugs, R = SS.rooms, CO = SS.collectibles, D = SS.data, SP = SS.spots;
  const { t, pick, esc, NT, brackets, screenHead, prefs, savePrefs, render, actions } = App;
  const num = (n) => App.NF[0].format(n);
  const pct = (x) => num(Math.round(x * 100)) + App.pctSpace();
  const areaName = (a) => (a && CO.AREAS[a] ? pick(CO.AREAS[a]) : '');
  const art = (id) => `assets/icons/reelbugs/${id}.webp`;
  const ALL = RB.BUGS.length;
  // Free mode's marks, read as a save's: what Scratch has, by hand; nothing in the net, no one-off said to have bitten.
  const freeGame = () => { if (App.game() || !App.freeGame) return null; const f = App.freeGame(); return f ? { ...f, reelNet: [], reelOnce: [], reelRead: true, free: true } : null; };
  const isFree = (g) => !!g && !!g.free;
  // Marked under What's missing: kept in place, ticked, until the list is drawn anew (leaving, or another view; design/146, 5 A).
  let justMarked = new Set();

  /* Scratch's rewards (js/reelbugs.js GIFTS), each by its check and so its mark on the Map, and the
     lures two of them lead to. */
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const extraOf = (check) => SP.EXTRAS.findIndex((x) => same(x[2], check));
  const lureOf = (check, src) => { const i = extraOf(check); return { i, art: src, mark: 'extra:' + i, name: () => pick(SP.EXTRAS[i][4]) }; };
  /* The Linecaster's three lures (js/reelbugs.js LURES), one on at a time, changed at a bench: its own
     comes with it (its mark, the Linecaster's), the other two from their marks. `on`, the Linecaster as the
     HUD draws it with that lure on (the save's lure: 0, 1, 2, LURE_ON's order). */
  const LURES = {
    base: { art: 'assets/map/icons/t_cast_reel_lure_basic.webp', mark: 'tools:linecaster', name: () => t('lureBase') },
    lava: lureOf(['flag', 'hasLavaLure'], 'assets/map/icons/t_cast_reel_lure_lava.webp'),
    lifeblood: lureOf(['flag', 'HasLocketLure'], 'assets/map/icons/t_cast_reel_lure_locket.webp') };
  const LURE_ON = RB.LURES;
  const ON_ART = { base: 'tiny_tool_icon_cast_reel', lava: 'tiny_tool_icon_cast_reel_lava', lifeblood: 'tiny_tool_icon_cast_reel_locket' };
  const SCRATCH = { mark: 'person:scratch', art: 'assets/map/people/bay-mansion-attendant.webp',
    name: () => pick(SP.EXTRAS[LURES.lava.i][5].how.who) };
  const NET = 'assets/map/icons/i_catchers_net_single.webp';
  const GIFT_ART = { hasLavaLure: LURES.lava.art, BayMansionAttendantGaveKey: 'assets/icons/items/bedchamber-key.webp', 'Reelbug Memento': 'assets/icons/extras/reelers-memento.webp' };
  const GIFTS = RB.GIFTS.map((x) => {
    if (x.quest) return { n: x.n, art: 'assets/icons/items/memory-locket.webp', mark: 'piece:' + CO.PIECES.findIndex((p) => same(p[2], ['quest', x.quest])),
      name: () => pick(D.ITEMS.find((i) => i.id === 'memory-locket').name) };
    const i = extraOf(x.check);
    return { n: x.n, art: GIFT_ART[x.check[1]], mark: 'extra:' + i, name: () => pick(SP.EXTRAS[i][4]) };
  });

  const given = (id, g) => !!g && g.reelGiven.includes(id), net = (id, g) => !!g && g.reelNet.includes(id);
  const had = (id, g) => given(id, g) || net(id, g);
  // A slot kept before the site read them says nothing of them: a guide (its notice asks for the save again). Free mode, its marks.
  const read = (g) => (g && g.reelRead ? g : freeGame());
  const hasLure = (k, g) => !!g && (k === 'base' ? g.tools.includes('linecaster') : g.extras.includes(LURES[k].i));
  // The lure a save has on, with the Linecaster had; null without (Free mode, a slot kept before it, none yet).
  const lureOn = (g) => (g && !g.free && g.lure >= 0 && g.tools.includes('linecaster') ? LURE_ON[g.lure] : null);
  // What a water waits for (js/reelbugs.js WATERS waits): the wish's place among js/collectibles.js WISHES, and whether a game has it.
  const wishAt = (x) => CO.WISHES.findIndex((w) => same(w[2], ['quest', x.wish]));
  const open = (x, g) => !!g && (x.wish ? g.wishes.includes(wishAt(x)) : g.gauntlets.includes(x.gaunt));
  /* Each species' waters for this game, the best first (js/reelbugs.js watersOf): lava once it has
     the Lava Lure, one that waits once what it waits for is done, and of the equals the nearest to where she is (R.sceneIn). Worked out again when those change. */
  let memo = { k: '', m: new Map() };
  function watersOf(id) {
    const g = App.game(), from = R.sceneIn(g), k = g ? [from, g.lit.length, hasLure('lava', g), RB.WATERS.map((w) => (w[6] && open(w[6], g) ? 1 : ''))].join('|') : '';
    if (memo.k !== k) memo = { k, m: new Map(), w: from ? R.walk(from, g.lit) : null };
    if (!memo.m.has(id)) memo.m.set(id, RB.watersOf(id, { lava: hasLure('lava', g), open: (x) => open(x, g), ...(memo.w && { away: (s) => R.steps(from, s, g.lit, memo.w) }) }));
    return memo.m.get(id);
  }
  const waterKey = (id, w) => `reelwater:${id}:${w.i}`;

  /* What else bites (js/reelbugs.js CATCHES): each thing with the waters that give it once (`once`, the
     likeliest first) and, by area, those where it bites again and again (`again`, at the likeliest's
     share). A one-off the save says has bitten was caught or lost (reelOnce): the site never says which. */
  const THINGS = RB.CATCHES.map((c) => {
    const again = new Map();
    const ws = RB.WATERS.map(([scene, x, y, kind, group], i) => ({ i, scene, x, y, kind, group, chance: RB.chance(c.id, group), area: R.areaOf(scene) })).filter((w) => w.chance > 0).sort((a, b) => b.chance - a.chance);
    for (const w of ws) again.set(w.area, [...(again.get(w.area) || []), w]);
    return { ...c, art: `assets/icons/items/${c.id}.webp`, again: [...again.values()], once: RB.ONCE.filter((o) => o[5] === c.id)
      .map(([scene, x, y, kind, group, , pc]) => ({ key: 'reelonce:' + scene, scene, x, y, kind, group, chance: pc / 100, area: R.areaOf(scene), thing: c.id })).sort((a, b) => b.chance - a.chance) };
  });
  const THING = new Map(THINGS.map((x) => [x.id, x])), ONCE = THINGS.flatMap((x) => x.once);
  const bitten = (o, g) => !!g && !g.free && g.reelOnce.includes(o.scene);

  /* ── The list ── */
  const pinBtn = (act, value, label) => `<button type="button" class="pg-onmap" data-act="${act}" data-value="${esc(value)}" aria-label="${esc(label)}" title="${esc(t('mapOnMap'))}">${App.pin}</button>`;
  const lureImg = (k, cls) => (LURES[k] ? `<img class="${cls}" src="${LURES[k].art}" alt="${esc(LURES[k].name())}" title="${esc(LURES[k].name())}">` : '');
  // Each lure a species bites, in a ring by its picture (step 6o, 1 A): one, two for Chask (water and lava).
  const rings = (id) => RB.luresOf(id).map((k, n) => `<span class="rb-lure is-${k}${n ? ' is-next' : ''}">${lureImg(k, '')}</span>`).join('');
  // Likelier somewhere the Map has no room of (Reelers' Raft).
  const offMap = (id) => RB.OFF.map((o) => ({ name: pick(o.name), p: RB.chance(id, o.group) })).filter((o) => o.p > watersOf(id)[0].chance);
  // To Scratch with what's in the net.
  const takeTo = (n) => `${t(n > 1 ? 'rbTakeThem' : 'rbTakeTo')} ${SCRATCH.name()}`;
  /* What's in the net, caught and not given: out of what's missing, in a box over it, with one way to Scratch. */
  const netBox = (g) => `<section class="rb-net"><img class="rb-net-art" src="${NET}" alt=""><h3>${esc(t('rbNet'))} <b>${num(g.reelNet.length)}</b></h3><ul>${g.reelNet.map((id) =>
    `<li><button type="button" data-act="rbPick" data-value="${id}"><img src="${art(id)}" alt=""><span${NT}>${esc(pick(RB.BY_ID.get(id).name))}</span></button></li>`).join('')}</ul>
    <button type="button" class="btn rb-net-go" data-act="mapShow" data-value="${SCRATCH.mark}" title="${esc(t('mapOnMap'))}"><img src="${SCRATCH.art}" alt=""><span>${esc(takeTo(g.reelNet.length))}</span>${App.pin}</button></section>`;
  /* A species: its picture (its page) with the lure it needs, its name, and where it bites most, of how
     many waters, with a way to them on the Map; one in the net, dimmed with the net; one given, its tick.
     In Free mode the tick's place is a box of its own, empty until marked; the picture still opens the page.
     `slot`: on Scratch's board, in the ring of its empty place there, and out of reach if the search leaves it out. */
  function tile(b, g, slot) {
    const xs = watersOf(b.id), w = xs[0], name = pick(b.name), st = given(b.id, g) ? 'given' : net(b.id, g) ? 'net' : 'missing';
    const where = st === 'given' ? '' : st === 'net' ? `<span>${esc(t('rbNet'))}</span>`
      : `<span${NT}>${esc(areaName(w.area))}</span>${!slot && xs.length > 1 && !offMap(b.id).length ? `<span>${esc(t('rbBestOf', { n: num(xs.length) }))}</span>` : ''}<span class="rb-at"><b${slot ? ` title="${esc(t('rbBites', { pct: pct(w.chance) }))}"` : ''}>${pct(w.chance)}</b>${pinBtn('rbMap', b.id, t('mapOnMap') + ': ' + name)}</span>`;
    const free = isFree(g);
    const box = free ? `<button type="button" class="rb-box" data-act="rbMark" data-value="${b.id}" aria-pressed="${st === 'given'}" aria-label="${esc(t('rbMark') + ': ' + name)}" title="${esc(t('rbMark'))}">${App.tick}</button>` : '';
    return `<li class="rb-tile is-${st}${slot ? ' is-slot' : ''}"${slot ? ` style="--hue:${RB.HUES[b.hint]}"${slot.out ? ' inert' : ''}` : ''}><button type="button" class="rb-pic" data-act="rbPick" data-value="${b.id}" aria-label="${esc(name)}">
        <img src="${art(b.id)}" alt="" loading="lazy">${rings(b.id)}${st === 'given' && !free ? `<span class="rb-tick">${App.tick}</span>` : st === 'net' ? `<span class="rb-netted"><img src="${NET}" alt=""></span>` : ''}</button>${box}
      <span class="rb-name"${NT}>${esc(name)}</span><span class="rb-where">${where}</span></li>`;
  }
  /* By region, in the game's order, each as wide as what it holds. The search, in both languages and
     without accents, by species or by an area one bites in; with text it looks through the sixty. */
  let query = '';
  const fold = (x) => String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const found = (q) => (b) => !q || fold([b.name.es, b.name.en, pick(RB.PLACES[b.place]), ...watersOf(b.id).slice(0, 4).map((w) => areaName(w.area))].join(' ')).includes(q);
  /* Or as Scratch's board has them (design/03-redesign.md, step 6m): the sixty in their order, four to a
     row, none left out, so what's a gap there is found by its place here; its rows numbered. The
     search dims the rest without moving any. */
  const onBoard = () => prefs.rbBy === 'board', ROW = 4;
  function board(g) {
    const is = found(fold(query.trim()));
    if (!RB.BUGS.some(is)) return `<p class="pg-note">${esc(t('rbNone'))}</p>`;
    const rows = [];
    for (let i = 0; i < ALL; i += ROW) rows.push(`<li class="rb-row"><span class="rb-row-n" aria-hidden="true">${num(i / ROW + 1)}</span><ul>${RB.BUGS.slice(i, i + ROW).map((b) => tile(b, g, { out: !is(b) })).join('')}</ul></li>`);
    return `<div class="rb-two">${asHis(g)}<ol class="rb-board">${rows.join('')}</ol></div>`;
  }
  /* And his board itself beside it, as the game shows it: what he has and the rings still empty, which it
     only leaves once Reeler's Rite is done (CollectableItemReelbugList). A ring opens the page of the one that
     goes there: for the mouse alone, the list has the same buttons. In Free mode it's there from the first and a
     ring marks its species, to copy his board as the game shows it (design/146, 2 B). */
  const asHis = (g) => (!g || (g.reelGiven.length < GIFTS[0].n && !isFree(g)) ? '' : `<div class="rb-his" aria-hidden="true"><b${NT}>${esc(t('rbByBoard', { npc: SCRATCH.name() }))}</b><ul>${RB.BUGS.map((b) =>
    `<li><button type="button" tabindex="-1" data-act="${isFree(g) ? 'rbMark' : 'rbPick'}" data-value="${b.id}" title="${esc(pick(b.name))}">${given(b.id, g) ? `<img src="${art(b.id)}" alt="">` : `<i style="--hue:${RB.HUES[b.hint]}"></i>`}</button></li>`).join('')}</ul></div>`);
  function shelf(g) {
    if (onBoard()) return board(g);
    const q = fold(query.trim()), missing = !!g && !prefs.rbAll && !q, is = found(q);
    const keep = (b) => (!missing || !had(b.id, g) || justMarked.has(b.id)) && is(b);
    const by = new Map();
    for (const b of RB.BUGS) by.set(b.place, [...(by.get(b.place) || []), b]);
    const html = [...by].map(([k, xs]) => {
      const ys = xs.filter(keep), name = pick(RB.PLACES[k]), left = xs.filter((b) => !had(b.id, g));
      if (!ys.length) return '';
      // Counted as the Map and the bar count, caught; its pin, to those still to catch. One left has its own pin right under: no other for the region.
      const pin = left.length > 1 && App.groupPin ? App.groupPin('rb:' + k, left.map((b) => 'reelbug:' + b.id), name, 'hj-pin') : '';
      return `<section class="hj-area-group rb-region${ys.length === 1 ? ' is-one' : ''}" style="--n:${ys.length}"><h3 class="ct-h"><span${NT}>${esc(name)}</span>${xs.length > 1
        ? `<span class="hj-area-n">${g ? num(xs.length - left.length) + '/' : ''}${num(xs.length)}</span>` : ''}${pin}</h3><ul class="rb-grid">${ys.map((b) => tile(b, g)).join('')}</ul></section>`;
    }).join('');
    if (missing && g.reelNet.length) return netBox(g) + html;
    return html || (q ? `<p class="pg-note">${esc(t('rbNone'))}</p>` : `<p class="pg-done">${App.tick}${esc(t('pgDone'))}</p>`);
  }

  /* The other side of the switch (design/03-redesign.md, step 6g, 1 A): the six things, each with what it
     gives and a row per place: once or again, the area, its share of the bites, a way to it on the Map; a
     one-off that has bitten, ticked, with no share. */
  const GLYPH = (d, cls = '') => `<svg class="rb-g${cls}" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const G = { once: GLYPH('<path d="M7 1.8L12.2 7 7 12.2 1.8 7z"/>'), again: GLYPH('<path d="M11.8 7A4.8 4.8 0 1 1 10 3.2M10.3 1v2.6H7.7"/>'), bitten: GLYPH('<path d="M2.5 7.5l3 3 6-7"/>', ' is-had') };
  const COIN = { rosaries: ['rosaries', 'mapExtra_rosaries'], shards: ['shell-shards', 'mapExtra_shards'] };
  function loot(g) {
    const row = (icon, says, w, had, btn) => `<li${had ? ' class="is-had"' : ''}>${icon}<span class="rb-loot-at"><span${NT}>${esc(areaName(w.area))}</span>${w.kind === 'lava' ? lureImg('lava', 'rb-loot-lure') : ''}${had ? '' : `<span class="sr-only">, ${esc(says)}</span>`}</span>${had ? `<span class="rb-loot-had">${esc(says)}</span>` : `<b title="${esc(t('rbBites', { pct: pct(w.chance) }))}">${pct(w.chance)}</b>`}${btn}</li>`;
    const onMap = (c, w) => `${t('mapOnMap')}: ${pick(c.name)}, ${areaName(w.area)}`;
    const one = (c) => {
      const [icon, word] = COIN[c.gives];
      return `<li class="rb-thing${!c.again.length && c.once.every((o) => bitten(o, g)) ? ' is-had' : ''}" id="rb-thing-${c.id}" tabindex="-1"><span class="rb-thing-art"><img src="${c.art}" alt=""></span><h3${NT}>${esc(pick(c.name))}</h3>
        <p class="rb-thing-n"><img src="assets/icons/items/${icon}.webp" alt=""><b>${num(c.n)}</b> <span${NT}>${esc(t(word))}</span></p><ul class="rb-loot">${c.once.map((o) => row(bitten(o, g) ? G.bitten : G.once, t(bitten(o, g) ? 'rbBitten' : 'rbOnce'), o, bitten(o, g), pinBtn('mapShow', o.key, onMap(c, o)))).join('')}${c.again
        .map((ws) => row(G.again, t('rbAgainKey'), ws[0], false, pinBtn('rbLootMap', c.id + ':' + ws[0].area, onMap(c, ws[0])))).join('')}</ul></li>`;
    };
    return `<p class="rb-loot-key"><span>${G.once}${esc(t('rbOnceKey'))}</span><span>${lureImg('lifeblood', 'rb-loot-lure')}${esc(t('rbBlueKey', { lure: LURES.lifeblood.name() }))}</span><span>${G.again}${esc(t('rbAgainKey'))}</span></p>
      <ul class="rb-things">${THINGS.map(one).join('')}</ul>`;
  }

  /* On top: how many Scratch has of the sixty (and, dimmer, with the net's), and his rewards on a thread
     at their counts, the next one lit, each a way to it on the Map. What's in the net goes on along the
     thread in dashes, as far as giving it would take you (--s), the net over them a way to Scratch; a
     reward it would reach has its diamond half lit and says so. */
  function hero(g) {
    const n = g ? g.reelGiven.length : 0, inNet = g ? g.reelNet.length : 0, next = g && GIFTS.find((x) => n < x.n);
    const ring = g ? `<div class="hj-memento" role="img" style="--d:${(n / ALL).toFixed(3)};--s:${((n + inNet) / ALL).toFixed(3)}" aria-label="${esc(`${t('rbGiven')}: ${num(n)}/${num(ALL)}`)}">
        <div><b>${num(n)}</b><i class="u">/${num(ALL)}</i><span>${esc(t('rbGiven'))}</span></div></div>` : '';
    const gifts = GIFTS.map((x, i) => {
      const from = i ? GIFTS[i - 1].n : 0, to = (m) => (g ? Math.min(1, Math.max(0, (m - from) / (x.n - from))) : 0), f = to(n), s = to(n + inNet);
      const ends = inNet && n + inNet > from && n + inNet <= x.n, ready = inNet && n < x.n && n + inNet >= x.n, say = takeTo(inNet);
      // Over the middle of its dashes (css keeps it clear of the pictures on either side).
      const net = ends ? `<button type="button" class="rb-road-net" style="--at:${((f + s) / 2).toFixed(3)}" data-act="mapShow" data-value="${SCRATCH.mark}" aria-label="${esc(`${t('rbNet')}: ${num(inNet)}. ${say}`)}" title="${esc(say)}"><img src="${NET}" alt=""><b>+${num(inNet)}</b></button>` : '';
      return `<li class="rb-gift${g && n >= x.n ? ' is-got' : ''}${x === next ? ' is-next' : ''}${ready ? ' is-ready' : ''}" style="--f:${f.toFixed(3)};--s:${s.toFixed(3)}"><button type="button" class="rb-gift-b" data-act="mapShow" data-value="${x.mark}" title="${esc(t('mapOnMap'))}">
        <span class="rb-gift-art"><img src="${x.art}" alt=""></span><i class="rb-gift-dia" aria-hidden="true"></i><span class="rb-gift-n">${num(x.n)}</span><b${NT}>${esc(x.name())}</b>${ready ? `<span class="rb-gift-left">${esc(t('rbNetGets'))}</span>` : x === next
        ? `<span class="rb-gift-left">${esc(t(x.n - n === 1 ? 'rbLeft1' : 'rbLeft', { n: num(x.n - n) }))}</span>` : ''}</button>${net}</li>`;
    }).join('');
    return `<div class="hj-hero rb-hero">${ring}<section class="rb-road"><h3 class="ct-h"><span>${esc(t('rbRewards', { npc: SCRATCH.name() }))}</span></h3><ol class="rb-gifts">${gifts}</ol></section></div>`;
  }

  /* A species' page (design/03-redesign.md, step 6n): a small screen of its own, framed and lit as
     its tab, its name on the plaque. Its picture at its own size, never larger (the game's are 95
     to 150 px), in the ring of its place on Scratch's board; beside it its region, that row of the
     board and where it stands (to catch, in the net with the way to Scratch, given). Under them what
     it waits for (its lure), the areas it bites best in, each with its share as a bar and a way to
     its water, all its waters at once, and how hard it is to reel in, with the Tool it likes. */
  let sheetOf = null;
  function sheet(g) {
    const b = RB.BY_ID.get(sheetOf);
    if (!b) return '';
    const name = pick(b.name), ks = RB.luresOf(b.id), xs = watersOf(b.id), areas = new Map();
    for (const w of xs) if (!areas.has(w.area)) areas.set(w.area, w);
    const step = (mark, src, text, nt = '') => `<button type="button" class="pg-step" data-act="mapShow" data-value="${mark}" title="${esc(t('mapOnMap'))}"><img class="pg-step-ic" src="${src}" alt=""><span${nt}>${esc(text)}</span></button>`;
    // Likelier off the Map: first, with the way to who takes you there. Each bar at its share of the best one's.
    const away = offMap(b.id), best = [...areas.values()].slice(0, 4 - away.length);
    const top = Math.max(...away.map((o) => o.p), ...best.map((w) => w.chance));
    // Of one that bites two lures (Chask), each water with the lure it takes there.
    const row = (place, p, btn, k) => `<li style="--p:${(p / top).toFixed(3)}"><span class="rb-w-at"><span${NT}>${esc(place)}</span>${k ? lureImg(k, 'rb-loot-lure') : ''}</span><b>${pct(p)}</b>${btn}</li>`;
    const rows = away.map((o) => row(o.name, o.p, pinBtn('mapShow', 'shop:boatbug:0', t('mapOnMap') + ': ' + o.name)))
      .concat(best.map((w) => row(areaName(w.area), w.chance, pinBtn('mapShow', waterKey(b.id, w), t('mapOnMap') + ': ' + areaName(w.area)), ks.length > 1 ? RB.lureIn(b.id, w.kind) : '')));
    const likes = (b.likes || []).map((id) => D.TOOLS.find((x) => x.id === id)).filter(Boolean);
    const st = given(b.id, g) ? 'given' : net(b.id, g) ? 'net' : 'missing';
    const state = isFree(g) ? `<p class="sh-state"><button type="button" class="check rb-mark" data-act="rbMark" data-value="${b.id}" aria-pressed="${given(b.id, g)}"><span class="check-box" aria-hidden="true">${App.tick}</span><span>${esc(t('rbGivenOne'))}</span></button></p>`
      : !g ? '' : st === 'given' ? `<p class="sh-state is-got">${App.tick}<span>${esc(t('rbGivenOne'))}</span></p>`
      : st === 'net' ? `<p class="sh-state"><img src="${NET}" alt=""><span>${esc(t('rbNet'))}</span></p>`
      : `<p class="sh-state"><i class="sh-dot" aria-hidden="true"></i><span>${esc(t('invMissing'))}</span></p>`;
    const row4 = Math.floor(RB.BUGS.indexOf(b) / ROW) + 1;
    const pips = `<span class="sh-pips" aria-hidden="true">${[1, 2, 3].map((n) => `<i${n <= b.hard ? ' class="on"' : ''}></i>`).join('')}</span>`;
    return `<dialog class="hj-sheet rb-sheet" tabindex="-1" aria-label="${esc(name)}">${App.sheetHead(esc(name), NT)}<button type="button" class="icon-btn hj-sheet-x" data-act="rbPick" data-value="" aria-label="${esc(t('mapCardClose'))}" title="${esc(t('mapCardClose'))}">${App.cross}</button>
      <div class="sh-top"><div class="sh-art rb-art is-${st}" style="--hue:${RB.HUES[b.hint]}"><img src="${art(b.id)}" alt="">${rings(b.id)}</div>
      <div class="sh-id"><p class="sh-sub"><span${NT}>${esc(pick(RB.PLACES[b.place]))}</span><span>${esc(t('rbByBoard', { npc: SCRATCH.name() }))}, ${esc(t('rbRow', { n: num(row4) }))}</span></p>${state}
      ${st === 'net' ? `<p class="rb-st">${step(SCRATCH.mark, SCRATCH.art, t('rbTakeTo') + ' ' + SCRATCH.name())}</p>` : ''}</div></div>
      <div class="sh-body"><p class="rb-st"><span>${esc(t('rbAsks'))}</span>${ks.map((k, n) => (n ? `<span>${esc(t('rbOr'))}</span>` : '') + step(LURES[k].mark, LURES[k].art, LURES[k].name(), NT)).join('')}</p>
      ${st === 'given' && !isFree(g) ? '' : `<div class="rb-waters"><p class="lbl">${esc(t('rbWhere'))}</p><ul>${rows.join('')}</ul>
      ${xs.length > 1 ? `<button type="button" class="btn rb-all" data-act="rbMap" data-value="${b.id}">${App.pin}${esc(t('rbAllWaters', { n: num(xs.length) }))}</button>` : ''}</div>`}
      <ul class="rb-facts"><li>${pips}<span>${esc(t('rbHard' + b.hard))}</span></li>${likes.length ? `<li><img src="assets/icons/tools/${likes[0].id}.webp" alt=""><span>${esc(t('rbLikes', { tool: pick(likes[0].name) }))}</span></li>` : ''}</ul></div></dialog>`;
  }

  App.screens.reelbugs = (sec) => {
    const g = read(App.game());
    // Drawn while another screen shows, the modal would lock that one: leaving closes it for good.
    if (prefs.view !== 'reelbugs') { sheetOf = null; justMarked = new Set(); }
    const other = !!prefs.rbOther, of = (n, all) => (g ? num(n) + '/' : '') + num(all);
    // The two lists: the species, caught; what else bites, the one-offs that have bitten (in Free mode, how many).
    const side = `<div class="seg rb-side" role="group" aria-label="${esc(t('rbSides'))}">${[['', 'navReelbugs', of(g ? g.reelGiven.length + g.reelNet.length : 0, ALL)], ['1', 'rbOther', isFree(g) ? num(ONCE.length) : of(ONCE.filter((o) => bitten(o, g)).length, ONCE.length)]]
      .map(([v, k, n]) => `<button type="button" data-act="rbSide" data-value="${v}" aria-pressed="${other === !!v}"><span>${esc(t(k))} <i>${n}</i></span></button>`).join('')}</div>`;
    const pair = (id, act, label, opts) => `<div class="hj-pair"><span class="lbl" id="rb-${id}-l">${esc(t(label))}</span><div class="seg sm" role="group" aria-labelledby="rb-${id}-l">${opts
      .map(([v, on, text]) => `<button type="button" data-act="${act}" data-value="${v}" aria-pressed="${on}">${esc(text)}</button>`).join('')}</div></div>`;
    // On the board none is left out: nothing to choose to show.
    // The lure the save has on (step 6o, 2 A), as the HUD draws the Linecaster with it.
    const on = lureOn(g), onPair = on ? `<div class="hj-pair rb-on"><span class="lbl">${esc(t('rbLure'))}</span><span class="rb-on-v"><img src="assets/map/icons/${ON_ART[on]}.webp" alt=""><span${NT}>${esc(LURES[on].name())}</span></span></div>` : '';
    const seg = onPair + (g && !onBoard() ? pair('show', 'rbShow', 'pgShow', [['', !prefs.rbAll, t('pgMissing')], ['1', !!prefs.rbAll, t('pgAll')]]) : '')
      + pair('order', 'rbBy', 'hjOrder', [['', !onBoard(), t('rbByRegion')], ['board', onBoard(), t('rbByBoard', { npc: SCRATCH.name() })]]);
    sec.innerHTML = `<div class="hj rb">${brackets}${screenHead(esc(t('navReelbugs')))}${hero(g)}
      ${other ? `<div class="hj-tools">${side}</div>${loot(g)}` : `<div class="hj-tools">${side}<label class="search hj-find"><span class="sr-only">${esc(t('rbFind'))}</span>${App.lens}<input type="search" data-act="rbQuery" value="${esc(query)}" placeholder="${esc(t('rbFind'))}" autocomplete="off"></label><div class="hj-ctl">${seg}</div></div>
      ${onBoard() ? '' : `<p class="rb-key">${esc(t('rbKey'))} ${esc(t('rbBench'))}</p>`}<div class="hj-shelf ${onBoard() ? 'rb-slots' : 'rb-shelf'}">${shelf(g)}</div>${sheet(g)}`}</div>`;
    const d = sec.querySelector('dialog.rb-sheet');
    if (!d) return;
    d.showModal();
    // The page itself takes the focus, after render() has put back the one it had (js/app-journal.js).
    setTimeout(() => { const o = document.querySelector('dialog.rb-sheet[open]'); if (o) o.focus(); });
    d.addEventListener('close', () => { if (d.isConnected) close(d); });   // not when a render replaces it
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  };
  // Closed (its ×, Esc, the dim around it), the focus goes back to its picture in the list, or to the title.
  function close(d) {
    const id = sheetOf;
    if (!id) return;
    sheetOf = null;
    if (d.open) d.close();
    if (prefs.view !== 'reelbugs') return;
    render();
    const b = document.querySelector(`.rb-pic[data-value="${id}"]`) || document.querySelector('.screen:not([hidden]) .screen-title');
    if (b) b.focus({ preventScroll: true });
  }

  /* ── The Map ── */
  /* Each species at its best water (js/app-map.js dot), its rim light from close up, and at every other
     the one you lack that bites most there, with how many more you lack on its corner, with the layer and
     only close up ('reelspot', step 6j). What a water gives once at that water, a hook on its disc and its
     share under it, ticked once it has bitten: a layer of its own ('reelonce'). And, only in a focus
     ('reelwater'), a species' own waters with its share under each: the likeliest the size of
     any mark, its rim light, the rest the smaller the less it bites; the first last, drawn over the others. */
  /* By lure (step 6o, 4 A): a layer each (reel-base, reel-lava, reel-lifeblood, one switch in What the map
     shows with a caret), every species at its best water for each lure it bites (Chask twice, its lava one
     not counted again: `uncounted`). A water's own mark, one per lure there, `under` that lure's layer, the
     likeliest still to catch with it; the Map shows one per water (`spotOf`, js/app-map.js layout): a
     species' own best mark first, then of these the first whose layer is on, in the order added here: what's
     still to catch, the lure on, the lures had, the likeliest. */
  App.reelMarks = (add, game, dot) => {
    const own = game || freeGame(), on = lureOn(own);
    const at = (w) => ({ scene: w.scene, at: { x: w.x, y: w.y }, act: w.waits ? w.waits.act : 2 });
    for (const b of RB.BUGS) {
      const xs = watersOf(b.id), top = xs[0].chance, got = had(b.id, own), one = { name: pick(b.name), bug: b.id, draw: (s, ti, k, c) => dot('reelbug', art(b.id), s, ti, k, c) };
      const main = RB.lureIn(b.id, xs[0].kind);
      for (const k of RB.luresOf(b.id)) {
        const w = xs.find((x) => RB.lureIn(b.id, x.kind) === k);
        add({ key: 'reelbug:' + b.id + (k === main ? '' : ':' + k), layer: 'reel-' + k, lure: k, spotOf: w.i, ...(k === main ? {} : { uncounted: true }), ...at(w), ...one, got, water: w, ...(got ? {} : { lit: true }) });
      }
      for (const w of [...xs].reverse()) {
        const k = w.chance / top, lit = k > 0.995;
        add({ key: waterKey(b.id, w), layer: 'reelwater', lure: RB.lureIn(b.id, w.kind), ...at(w), ...one, got: false, water: w, ...(lit ? { lit } : { size: 0.6 + 0.3 * k }), tag: pct(w.chance) });
      }
    }
    for (const c of THINGS) {
      const one = { name: pick(c.name), thing: c.id, draw: (s, ti, k, cl) => dot('reelonce', c.art, s, ti, k, cl) };
      for (const o of c.once) {
        const got = bitten(o, own);
        add({ key: o.key, layer: 'reelonce', lure: o.kind === 'lava' ? 'lava' : 'base', ...at(o), ...one, got, once: o, water: o, fished: true, tag: got ? '' : pct(o.chance) });
      }
      for (const w of c.again.flat()) add({ key: waterKey(c.id, w), layer: 'reelwater', lure: w.kind === 'lava' ? 'lava' : 'base', ...at(w), ...one, got: false, water: w, tag: pct(w.chance) });
    }
    RB.WATERS.forEach(([scene, x, y, kind, group, , waits], i) => {
      const spots = RB.LURES.map((k) => {
        const ids = Object.keys(RB.GROUPS[group].bugs).filter((id) => RB.lureIn(id, kind) === k);
        if (!ids.length) return null;
        const left = ids.filter((id) => !had(id, own)), [b, ...more] = (left.length ? left : ids).map((id) => ({ id, p: RB.chance(id, group) })).sort((a, z) => z.p - a.p);
        return { k, b, more, left, rank: [left.length ? 0 : 1, k === on ? 0 : 1, hasLure(k, own) ? 0 : 1, -b.p] };
      }).filter(Boolean).sort((a, z) => { const n = a.rank.findIndex((v, j) => v !== z.rank[j]); return n < 0 ? 0 : a.rank[n] - z.rank[n]; });
      for (const { k, b, more, left } of spots) {
        add({ key: 'reelspot:' + i + (spots.length > 1 ? ':' + k : ''), layer: 'reelspot', under: 'reel-' + k, lure: k, spotOf: i, ...at({ scene, x, y, waits }), got: !left.length, name: pick(RB.BY_ID.get(b.id).name), bug: b.id,
          sub: more.map((z) => pick(RB.BY_ID.get(z.id).name)).join(', '), others: left.length ? more.length : 0, water: { i, scene, x, y, kind, group, waits, chance: b.p }, draw: (s, ti, kk, c) => dot('reelbug', art(b.id), s, ti, kk, c) });
      }
    });
  };
  // The lure a mark of the fishing's bites with: its own, else its water's (a species, a thing).
  const markLure = (m) => m.lure || (m.bug ? RB.lureIn(m.bug, m.water.kind) : m.water.kind === 'lava' ? 'lava' : 'base');
  // What a species' water waits for: the Linecaster, the lure it bites, and what comes before that water is there (Needs chips).
  const waitChip = (x, own) => {
    if (x.wish) { const i = wishAt(x); return { kind: 'wish', name: pick(CO.WISHES[i][4]), icon: App.wishIcon(i), to: null, met: open(x, own) }; }
    const last = SS.gauntlets.GAUNTLETS.find((g) => g.id === x.gaunt).waves.at(-1)[0][0];
    return { kind: 'boss', name: App.gauntletName(x.gaunt), icon: `assets/icons/journal/${last}.webp`, to: 'gaunt:' + x.gaunt, met: open(x, own) };
  };
  App.reelNeeds = (m, own) => {
    const k = markLure(m), tool = D.TOOLS.find((x) => x.id === 'linecaster');
    return [{ kind: 'item', name: pick(tool.name), icon: 'assets/icons/tools/linecaster.webp', to: 'tools:linecaster', met: !!own && own.tools.includes('linecaster') },
      ...(k !== 'base' ? [{ kind: 'item', name: LURES[k].name(), icon: LURES[k].art, to: LURES[k].mark, met: hasLure(k, own) }] : []), ...(m.water.waits ? [waitChip(m.water.waits, own)] : [])];
  };
  // The Map's button to the list, with how many Scratch has of n (a reward's, the sixty); in the net alone, how many to give.
  const listBtn = (own, n) => `<button type="button" class="mp-ab" data-act="rbList" aria-label="${esc(t('navReelbugs'))}" title="${esc(t('navReelbugs'))}"><img src="assets/icons/tools/linecaster.webp" alt=""><span aria-hidden="true">${esc(t('navReelbugs'))} ${own ? `<b class="rb-ab-n">${num(Math.min(own.reelGiven.length, n))}</b>/` : ''}${num(n)}</span></button>`;
  /* A water's card: how likely this species is in it, what else bites there (what you lack first),
     each a way to its page, and all of this one's waters. What it gives once comes first among them, and
     the strings and bundles last, a way to their list; a one-off's own, that it bites only once. In Free
     mode a species' card has its box in the foot, as a piece's (js/app-map.js mapMark). */
  App.reelCard = (m, card, game, state) => {
    const own = read(game);
    const w = m.water, mine = m.bug ? watersOf(m.bug) : [], all = mine.length;
    // Two waters hold no species, only their one-off: no group of theirs in the data.
    const grp = RB.GROUPS[w.group] || { bugs: {} }, here = m.once ? null : ONCE.find((o) => o.scene === w.scene && o.x === w.x && o.y === w.y);
    // What else bites there, by the lure it takes in this water (step 6o, 3 A), the card's own lure first.
    const mine1 = markLure(m), lureOfId = (id) => RB.lureIn(id, w.kind);
    const others = Object.keys(grp.bugs).filter((id) => id !== m.bug).map((id) => ({ id, p: RB.chance(id, w.group), k: lureOfId(id) }))
      .sort((a, b) => had(a.id, own) - had(b.id, own) || b.p - a.p);
    card.tags = [];
    card.subs = m.bug ? [t('rbBites', { pct: pct(w.chance) }), ...(all > 1 && mine[0].i === w.i && !offMap(m.bug).length ? [t('rbItsBest')] : [])] : [];
    if (m.thing && !m.once) card.subs = [t('rbBites', { pct: pct(w.chance) })];
    if (m.once) {
      const b = bitten(m.once, own);
      card.subs = b ? [t('rbBittenHere')] : [t('rbOnce'), t('rbBites', { pct: pct(m.once.chance) })];
      // The Lifeblood Lure loses one in water (drawn, then thrown away); in lava it burns before any draw.
      if (!b) card.note = t('rbOnceNote') + (hasLure('lifeblood', own) && m.once.kind !== 'lava' ? ` ${t('rbBlueKey', { lure: LURES.lifeblood.name() })}.` : '');
      card.had = own ? b : null; card.sr = own ? t(b ? 'rbBitten' : 'rbNotBitten') : '';
    } else if (!m.bug) { card.had = null; card.sr = ''; } else if (own) { card.had = had(m.bug, own); card.sr = t(given(m.bug, own) ? 'rbGivenOne' : net(m.bug, own) ? 'rbNet' : 'invMissing'); }
    if (m.bug && net(m.bug, own)) card.states = state(t('rbNet'));
    // Another lure on than this mark's (step 6o, 2 A): which, and how to change it, the game's own words.
    const on = lureOn(own);
    if (on && on !== mine1) card.note = [card.note, `${t('rbLureOn', { lure: LURES[on].name() })} ${t('rbBench')}`].filter(Boolean).join(' ');
    const row = (x) => `<li${had(x.id, own) ? ' class="is-had"' : ''}><button type="button" data-act="rbOpen" data-value="${x.id}"><img src="${art(x.id)}" alt=""><span class="rb-c-n"${NT}>${esc(pick(RB.BY_ID.get(x.id).name))}</span>${had(x.id, own) ? `<span class="rb-c-t">${App.tick}</span>` : ''}<b>${pct(x.p)}</b></button></li>`;
    const thing = (id, p, o) => `<li${o && bitten(o, own) ? ' class="is-had"' : ''}><button type="button" data-act="rbThing" data-value="${id}"><img src="${THING.get(id).art}" alt=""><span class="rb-c-n"${NT}>${esc(pick(THING.get(id).name))}</span>${o ? `<span class="rb-c-once">${esc(t(bitten(o, own) ? 'rbBitten' : 'rbOnce'))}</span>` : ''}${o && bitten(o, own) ? `<span class="rb-c-t">${App.tick}</span>` : `<b>${pct(p)}</b>`}</button></li>`;
    // The things (a one-off, strings and bundles) bite the water's own lure, never the Lifeblood Lure.
    const plainK = w.kind === 'lava' ? 'lava' : 'base';
    const lists = RB.LURES.map((k) => [k, [...(k === plainK && here ? [thing(here.thing, here.chance, here)] : []), ...others.filter((x) => x.k === k).map(row),
      ...(k === plainK ? Object.keys(grp.loot || {}).filter((id) => m.once || id !== m.thing).map((id) => thing(id, RB.chance(id, w.group))) : [])]])
      .filter(([, xs]) => xs.length).sort(([a], [b]) => (b === mine1) - (a === mine1));
    // Two lures in a water: a list each, under its lure; one: the list alone, as it was.
    const many = lists.length > 1 || (lists.length === 1 && lists[0][0] !== mine1);
    const rows = lists.flatMap(([, xs]) => xs);
    const listsHtml = lists.map(([k, xs]) => (many ? `<p class="rb-c-h">${lureImg(k, '')}<span${NT}>${esc(LURES[k].name())}</span></p>` : '') + `<ul class="rb-c">${xs.join('')}</ul>`).join('');
    const more = all > 1 ? `<button type="button" class="mp-ab" data-act="rbMap" data-value="${m.bug}" aria-label="${esc(t('rbAllWaters', { n: num(all) }))}" title="${esc(t('rbAllWaters', { n: num(all) }))}">${App.pin}<span aria-hidden="true">${esc(t('rbWaters', { n: num(all) }))}</span></button>` : '';
    if (isFree(own) && m.bug) card.acts += `<button type="button" class="mp-ab" data-act="rbMark" data-value="${m.bug}" aria-label="${esc(t('rbMark'))}" title="${esc(t('rbMark'))}" aria-pressed="${given(m.bug, own)}"><span class="mp-ab-box" aria-hidden="true"></span><span aria-hidden="true">${esc(t('rbGivenOne'))}</span></button>`;
    card.steps = (rows.length || more ? `<p class="rb-c-l"><span class="lbl">${rows.length ? esc(t('rbAlso')) : ''}</span>${more}</p>` : '') + listsHtml;
  };
  // A reward of Scratch's (mark key): how many of how many he has, and the list. '' for any other mark.
  App.reelPrize = (key, own) => { const x = GIFTS.find((g) => g.mark === key); return x ? listBtn(read(own), x.n) : ''; };
  // Scratch himself: what's in the net for him, and the list. Nothing once he has the sixty.
  App.reelScratch = (key, own, state) => (key !== SCRATCH.mark || (own && own.reelGiven.length >= ALL) ? null
    : { states: own && own.reelNet.length ? state(t('rbToGive', { n: num(own.reelNet.length) })) : '', acts: listBtn(read(own), ALL) });
  App.reelWho = () => ({ icon: SCRATCH.art, name: SCRATCH.name(), to: SCRATCH.mark });

  const goList = (id = null, other = false) => { sheetOf = id; prefs.rbOther = other; savePrefs(); if (prefs.view === 'reelbugs') render(); else App.go('reelbugs'); };
  Object.assign(actions, {
    rbPick(node) {
      const d = document.querySelector('dialog.rb-sheet[open]');
      if (d) { close(d); return; }
      goList(node.dataset.value || null);
    },
    rbOpen(node) { goList(node.dataset.value); },
    rbList() { goList(); },
    rbMap(node) { const id = node.dataset.value; App.mapFocus(watersOf(id).map((w) => waterKey(id, w)), pick(RB.BY_ID.get(id).name), true); },
    // From a water's card to the thing in its list.
    rbThing(node) {
      goList(null, true);
      const x = document.getElementById('rb-thing-' + node.dataset.value);
      if (x) { x.scrollIntoView({ block: 'center' }); x.focus({ preventScroll: true }); }
    },
    rbLootMap(node) {
      const [id, area] = node.dataset.value.split(':'), c = THING.get(id), ws = c.again.find((xs) => xs[0].area === area) || [];
      App.mapFocus(ws.map((w) => waterKey(id, w)), pick(c.name), true);
    },
    // Free mode: a species marked given or not, from its box, its page, Scratch's board or its card on the Map.
    rbMark(node) {
      const id = node.dataset.value;
      if (!RB.BY_ID.has(id) || App.game() || !App.freeMark) return;
      App.freeMark((m) => {
        const on = m.reelGiven.includes(id);
        m.reelGiven = on ? m.reelGiven.filter((x) => x !== id) : [...m.reelGiven, id];
        if (!on) justMarked.add(id);
      });
    },
    rbSide(node) { justMarked = new Set(); prefs.rbOther = !!node.dataset.value; savePrefs(); render(); },
    rbBy(node) { justMarked = new Set(); prefs.rbBy = node.dataset.value; savePrefs(); render(); },
    rbShow(node) { justMarked = new Set(); prefs.rbAll = !!node.dataset.value; savePrefs(); render(); },
  });
  document.addEventListener('input', (e) => {
    if (!e.target.matches || !e.target.matches('[data-act="rbQuery"]')) return;
    query = e.target.value;
    const s = document.querySelector('.rb .hj-shelf');
    const paint = () => { s.innerHTML = shelf(read(App.game())); };
    if (s) { if (App.oneReading) App.oneReading(paint); else paint(); }   // each reelbug asks for the game: read once
  });
})();
