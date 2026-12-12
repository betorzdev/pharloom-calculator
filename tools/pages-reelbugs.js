/* tools/pages-reelbugs.js: what the reelbugs' page (tools/pages-text.js, `reelbugs`) takes from the
   data: every species by region with the area of its best water and its share of the bites there, as
   the Reelbugs screen says it (js/reelbugs.js watersOf; js/app-reelbugs.js), its lure when it isn't
   the Linecaster's own, and the names each lure takes. A patch that moves a fish moves its page with
   `npm run data && npm run pages`. */
'use strict';
for (const f of ['map', 'graph', 'rooms', 'collectibles', 'reelbugs']) require(`../js/${f}.js`);
const { collectibles: CO, reelbugs: RB } = globalThis.SS;

const LANGS = ['es', 'en'];
const both = (f) => Object.fromEntries(LANGS.map((l) => [l, f(l)]));
// "a, b and c" / «a, b y c», with «e» before an i.
const list = (xs, lang) => (xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ')
  + (lang === 'es' ? (/^h?[ií]/i.test(xs[xs.length - 1]) ? ' e ' : ' y ') : ' and ') + xs[xs.length - 1]);

const LURE = {
  lava: { es: 'Señuelo de lava', en: 'Lava Lure' },             // INV_NAME_LAVA_LURE
  lifeblood: { es: 'Señuelo de saviavida', en: 'Lifeblood Lure' },   // INV_NAME_LOCKET_LURE
};
const takes = (lure) => RB.BUGS.filter((b) => RB.lureOf(b.id) === lure);
const named = (lure) => both((l) => list(takes(lure).map((b) => b.name[l]), l));

// [{ name, bugs: [{ name, area, pct, lure }] }], in the game's order.
const by = new Map();
for (const b of RB.BUGS) {
  const w = RB.watersOf(b.id)[0], pct = Math.round(w.chance * 100);
  by.set(b.place, [...(by.get(b.place) || []), { name: b.name, area: CO.AREAS[w.area], pct: { es: `${pct} %`, en: `${pct}%` }, lure: LURE[RB.lureOf(b.id)] || null }]);
}
const REGIONS = [...by].map(([k, bugs]) => ({ name: RB.PLACES[k], bugs }));

module.exports = { REGIONS, LURE, takes, named, ALL: RB.BUGS.length };
