#!/usr/bin/env node
/* tools/gen-enemies.js — generates js/enemies.js: every enemy and boss with its health, its
   black-threaded health and its five damage modifiers, and the bosses' attacks and staggers.
     node tools/gen-enemies.js          (npm run data runs it with the other generators)
   Offline: it reads kb/data/raw/ (npm run kb) and the game's text dump.

   Where each thing comes from:
     · health, modifiers   the damage page's two master tables ("Standard Enemies", "Bosses and
                           Minibosses"), one row per appearance with a Hunter's Journal number.
                           The wiki's disclaimer applies: enemies with several values (a summon
                           inside a boss fight) aren't fully explored yet. What the tables lack
                           comes from the game's own files (GAME and SEA, below).
     · names               the game's Journal names, NAME_<CODE>, by the CODEname on the row's
                           wiki page ({{Localisation}}), so the join is the game's own key.
                           A row's circumstance ("(Fighting Shakra)", "(Greymoor Arena)") is
                           written from the game's names for the place or the boss it names.
     · attacks, staggers   each boss page's "Behaviour and Tactics": the bold attack names
                           (the wiki's, in English: the game doesn't name attacks), the masks
                           from {{Damage|…}} (1 when the wiki gives none) and {{Stagger|…|hits}}.
     · where, drops        each boss page's infobox ({{SS Infobox Boss}}): its location's links
                           and its drops' links, by the game's names; a drop the game doesn't name
                           (the wiki's "Access to…", "Fast travel via Bellways") isn't taken. */
'use strict';
const path = require('path');
const W = require('./wiki.js');
const { names } = require('./names.js');
const { write } = require('./emit.js');
const G = require('./journal-game.js');

const OUT = path.join(__dirname, '..', 'js', 'enemies.js');
const DAMAGE = 'Damage Values and Enemy Health (Silksong)';

function fail(msg) { throw new Error('gen-enemies: ' + msg); }

/* ── The game's names ─────────────────────────────────────────────────── */
let N;   // tools/names.js
const gameName = (en) => N.gameName(en);

/* The words around a place or a boss in a row's circumstance. {x} is the game's name. */
const CIRCUMSTANCE = [
  [/^Fighting (.+)$/, { es: 'contra {x}', en: 'fighting {x}' }],
  [/^(.+) Arena$/, { es: 'arena de {x}', en: '{x} arena' }],
  [/^Act 3 (.+)$/, { es: '{x}, acto 3', en: '{x}, Act 3' }],
  [/^Cutscene$/, { es: 'escena', en: 'cutscene' }],
  [/^First Room$/, { es: 'primera sala', en: 'first room' }],
  [/^Pair$/, { es: 'pareja', en: 'pair' }],
  [/^In Cage$/, { es: 'enjaulada', en: 'caged' }],          // a Muckroach trapped in a cage
  [/^With Cage$/, { es: 'con jaula', en: 'with its cage' }],   // the Wardenfly that cages Hornet
  [/^Hive$/, { es: 'colmena', en: 'hive' }],
  [/^Inner$/, { es: 'sin coraza', en: 'without its shell' }],  // the Shellwood Gnat once its shell breaks
  [/^(.+)$/, { es: '{x}', en: '{x}' }],
];
function circumstance(s) {
  for (const [re, words] of CIRCUMSTANCE) {
    const m = re.exec(s);
    if (!m) continue;
    if (!m[1]) return { ...words };
    const x = gameName(m[1]);
    if (!x) fail(`"${m[1]}" (in "${s}") isn't in the game's text`);
    return { es: words.es.replace('{x}', x.es), en: words.en.replace('{x}', x.en) };
  }
  return null;
}

/* ── The master tables ────────────────────────────────────────────────── */
/* Health as the table writes it: "15 / 60" (normal / black-threaded), "- / 74" (only
   black-threaded, in Act 3), "720 + 520" (two bars at once), "650<ref…>". */
function health(cell, where) {
  const s = W.plain(cell);
  let m;
  if ((m = /^(\d+)$/.exec(s))) return { hp: Number(m[1]) };
  if ((m = /^(\d+|-) \/ (\d+)$/.exec(s))) return { hp: m[1] === '-' ? null : Number(m[1]), bt: Number(m[2]) };
  if ((m = /^(\d+) \+ (\d+)$/.exec(s))) return { hp: Number(m[1]) + Number(m[2]), bars: [Number(m[1]), Number(m[2])] };
  if (/^999999 \(1\)$/.test(s)) return { hp: null };   // Garpid: damage can't finish them; Heavy Damage does (its page)
  fail(`${where}: health "${s}"`);
}

function masterRows(heading, boss) {
  const rows = W.table(W.page(DAMAGE), heading).filter((r) => /^\d+$/.test(W.plain(r[0])));
  return rows.map((r) => {
    if (r.length !== 9) fail(`${heading}: a row with ${r.length} cells: ${r[2]}`);
    const labelCell = r[2];
    const page = W.linkTarget(labelCell);
    const label = W.plain(labelCell);
    // The circumstance: what the link's label adds to the page's name ("Wood Wasp Hive", "Lace 2"),
    // then the parenthesis after the link ("(Fighting Shakra)").
    const name = page.replace(/ \(Silksong\)$/, '');
    const shown = W.plain(labelCell.match(/\[\[[^\]]+\]\]/)[0]);
    const added = shown.startsWith(name) ? shown.slice(name.length).trim() : shown;
    const after = label.slice(shown.length).replace(/^\s*\(|\)\s*$/g, '').trim();
    // "Lace 2" is her second fight, the Cradle's (her infobox).
    const extra = [added === '2' && name === 'Lace' ? 'The Cradle' : added, after].filter(Boolean).join(' ');
    const mods = r.slice(4).map((c) => Number(W.plain(c)));
    if (mods.some((x) => !Number.isFinite(x))) fail(`${label}: modifiers ${r.slice(4)}`);
    return { hj: Number(W.plain(r[0])), page, name, label, extra, boss, ...health(r[3], label), mods };
  });
}

/* ── The game's rows ──────────────────────────────────────────────────── */
/* Five Journal entries have no row in the master tables (of their infoboxes, only the Winged
   Lifeseed's gives a health). The game's files were read for them (28-Sep-2026, patch 1.0.30000,
   UnityPy and dnfile; what makes each is in tools/extract-journal-rooms.py's RUNTIME). An enemy's health and its five modifiers are its
   HealthManager's hp and damageScaling (Level1Mult…Level5Mult, the wiki's modifiers), and none of
   the five carries a HealthManager, so none has modifiers. Two die to the first hit, and are here
   as health 1 (oneHit), so Combat can pick them:
     Wisp             what the Wisp Flame Lanterns let out, the Wisp Fireball
                      (localpoolprefabs_assets_areawisp): its Control FSM goes to Explode on any
                      DAMAGE, in every state that takes it.
     Winged Lifeseed  the Health Flyer a Plasmium Cocoon lets out (localpoolprefabs_assets_lifeblood):
                      a HealthFlyer, an IHitResponder with no health field (Assembly-CSharp), dead
                      on its first Hit. Its wiki infobox says health 1.
   Left out, with no health at all: the Muckmaggots (the water's MaggotRegion; a Pimpillo or a volt
   into it kills some), the Sandcarver (each pit's RangeAttacker: a Tool's damage kills one, and
   counts 5 to 8 kills, journalAmountPerKill) and the Void Tendrils (their tablet, an inspect). */
const GAME = [
  { page: 'Wisp', key: 'NAME_WISP', hp: 1, oneHit: true },
  { page: 'Winged Lifeseed', key: 'NAME_LIFEBLOOD_FLY', hp: 1, oneHit: true },
];

/* Sea of Sorrow's (1.1.33339): the damage page has no row for any of its entries a day after it came
   out, so each one's health, its five modifiers and its black-threaded health are the game's
   (kb/data/game/journal.json foes, tools/extract-journal.py), read the same way for the base game's
   rows: the modifiers of 223 of the 231 with the same health agree with the wiki's, and the 116
   black-threaded ones all do (12-Dec-2026); so do the eight of the expansion's whose page gives them.
   An entry the tables have by then is theirs, not read here. SEA has what the files don't say:
     bosses   the ones the wiki files as bosses (its "Bosses (Silksong)"), so they have their page's
              attacks, where and drops, as far as it gives them.
     more     an entry with more than one health: the scene of each row past the first, and the
              game's name for the place. Captain Blueblood is fought twice: in Pharloom Bay's
              assault (400, as his prefab; he flees at 0) and at Hatchery Rock (1,600, which his
              FSM sets). The Grolls of Gamorga are plasmified ones, 60.
     less     a row left out: three of the Gust Clams of Clambite Cove ("Clam Ground") have 25 and
              no name to tell them from the seven of 50.
   With no health: the Saltspores (they burst and grow back) and the Flinnskipper (caught, not
   fought). */
const SEA = {
  bosses: ['NAME_GULL_BOSS', 'NAME_PIRATE_BOSS', 'NAME_PIRATE_BOSS_KELP', 'NAME_BLUEBLOOD_WHALE', 'NAME_BLUEBLOOD_ANGEL'],
  more: { NAME_PIRATE_BOSS: { bay_treasure_island: 'BAY_LOCATION_ARMADA' }, NAME_GULL_SMALL: { bay_island: 'BAY_LOCATION_BLUEISLAND' } },
  less: { NAME_CLAM_AIR: 25 },
};
function seaRows(have) {
  const out = [];
  for (const r of G.RECORDS.filter((x) => x.expansion && !have.has(x.key))) {
    const rows = (G.FOES[r.key] || []).filter((x) => SEA.less[r.key] !== x.hp);
    const more = SEA.more[r.key] || {};
    if (rows.length > 1 + Object.keys(more).length) fail(`${r.key} has ${rows.map((x) => x.hp).join(', ')}: which is which goes in SEA`);
    const name = N.text(r.key);
    rows.forEach((x, i) => {
      const at = Object.keys(more).find((s) => x.scenes.length === 1 && x.scenes[0] === s);
      if ((i > 0) !== !!at) fail(`${r.key}'s ${x.hp} (${x.scenes.join(', ')}): SEA.more needs reading again`);
      const place = at ? N.text(more[at]) : null;
      out.push({
        id: W.slug(name.en + (place ? ' ' + place.en : '')), hj: r.n, key: r.key, name,
        variant: place ? { es: place.es, en: place.en } : undefined, boss: SEA.bosses.includes(r.key) || undefined,
        page: W.slug(name.en), hp: x.hp, bt: x.bt, mods: x.mods, src: 'game',
      });
    });
  }
  return out;
}

/* ── Boss pages: attacks and staggers ─────────────────────────────────── */
/* The masks of {{Damage|1+1|type=Void}}: [1, 1] and 'void'. */
function damage(tpl) {
  const f = tpl.split('|').map((s) => s.trim());
  const masks = f[1].split('+').map(Number).filter((n) => Number.isFinite(n) && n > 0);
  const type = (f.find((s) => /^type\s*=/.test(s)) || '').replace(/^type\s*=\s*/, '').toLowerCase() || undefined;
  return { masks, type };
}

/* The section a bullet sits under, as the site shows it: a place or a boss by the game's name,
   "Phase n" in the site's words, anything else in the wiki's English. */
function section(h) {
  const s = W.plain(h);
  const phase = /^Phase (\d+)(?: \((.+)\))?$/.exec(s);
  if (phase) {
    const who = phase[2] ? gameName(phase[2]) || fail(`"${phase[2]}" isn't in the game's text`) : null;
    return who ? { es: `Fase ${phase[1]} (${who.es})`, en: `Phase ${phase[1]} (${who.en})` } : { es: 'Fase ' + phase[1], en: 'Phase ' + phase[1] };
  }
  const g = gameName(s);
  return g ? { es: g.es, en: g.en } : { es: s, en: s };
}

function tactics(title) {
  const t = W.page(title);
  const from = t.search(/^==\s*Behaviou?r and Tactics\s*==/m);
  if (from < 0) return null;
  const rest = t.slice(from + 5);
  const end = rest.search(/^==[^=]/m);
  const body = end < 0 ? rest : rest.slice(0, end);
  const attacks = [], staggers = [];
  let where = null;
  for (const line of body.split('\n')) {
    const h = /^={3,}\s*(.+?)\s*={3,}\s*$/.exec(line);
    if (h) {
      // Past the attacks: a tactics section's bold bullets are advice on the same attacks.
      if (/^(Tactics|Strategy|Strategies|Tips)$/i.test(W.plain(h[1]))) break;
      where = section(h[1]);
      continue;
    }
    const b = /^\*\s*<b>([^<]+)<\/b>\s*:?(.*)$/.exec(line);
    if (b) {
      const name = W.plain(b[1]).replace(/:$/, '');
      // An attack whose bullet names no damage takes 1 mask; a bullet with several {{Damage}}
      // (one per variant of the move) keeps the highest.
      const dmg = [...b[2].matchAll(/\{\{Damage\|([^}]*)\}\}/g)].map((m) => damage('Damage|' + m[1]));
      const top = dmg.sort((a, c) => c.masks.reduce((x, y) => x + y, 0) - a.masks.reduce((x, y) => x + y, 0))[0];
      if (attacks.some((a) => a.name.en === name && (a.where || {}).en === (where || {}).en)) continue;
      attacks.push({ name: { es: name, en: name }, masks: top ? top.masks : undefined, type: top ? top.type : undefined, where: where || undefined });
    }
  }
  for (const tpl of W.templates(body, 'Stagger')) {
    const f = tpl.split('|').map((s) => s.trim()).filter(Boolean);
    const hits = f.map(Number).find((n) => Number.isInteger(n) && n > 0);
    if (hits) staggers.push(hits);
  }
  return { attacks, staggers };
}

/* A boss page's infobox: where it's fought and what it gives, by the game's names. A link's
   label goes first ("[[Sands_of_Karak#…|Coral Tower]]" is Coral Tower). A place the game doesn't
   name keeps the wiki's English, as CLAUDE.md's third source says; a drop it doesn't name is left
   out. A Crest is named as js/data.js names it. */
function infobox(title, crests) {
  const box = W.templates(W.page(title), 'SS Infobox Boss')[0];
  if (!box) return null;
  const f = W.fields(box);
  const links = (v) => [...String(v || '').matchAll(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)]
    .map((m) => (m[2] || m[1]).replace(/ \(Silksong\)$/, '').trim()).filter((x) => !/^(File|Category):/i.test(x));
  const uniq = (list) => list.filter((x, i) => list.findIndex((y) => y.en === x.en) === i);
  // Not a place: an Act, or one of the game's titles in capitals (MAP_LIST_TITLE, «VÍAS CAMPANA»).
  const place = (x) => !/^ACT_/.test(x.key || '') && x.es !== x.es.toUpperCase();
  const where = uniq(links(f.location).map((en) => gameName(en) || { es: en, en }).filter(place));
  /* Not a thing it gives: a place it opens (the wiki's "Access to [[Bone Bottom]]": an area's
     title, a Bellshrine, the Citadel, a bench), an ending (Grand Mother Silk's), a boss it leads to. */
  const NOT_A_DROP = /_MAIN$|_SUPER$|^ENDING_|^(BELLSHRINE|CITY_OF_SONG|COG_CORE|WEAVER_SHRINE|KEY_BENCH|NAME_)/;
  // "[[Seafarer Crest]] upgrade" (Captain Blueblood's) isn't the Crest: its evolution, which has no name of its own.
  const drops = uniq(links(String(f.drops || '').replace(/\[\[[^\]]+\]\] upgrade\b/g, '')).map((en) => {
    const c = crests.find((x) => x.name.en + ' Crest' === en || x.name.en === en);
    return c ? c.name : gameName(en);
  }).filter((x) => x && !NOT_A_DROP.test(x.key)));
  return { where: where.length ? where : undefined, drops: drops.length ? drops : undefined };
}

(async () => {
  N = await names();
  require('../js/data.js');
  const CRESTS = globalThis.SS.data.CRESTS;

  const rows = masterRows('=== Standard Enemies ===', false).concat(masterRows('=== Bosses and Minibosses ===', true));
  const ids = new Set();
  /* The tables number each row as the wiki's Journal table does; the game's number is of the entry
     that number is there (the Raging Conchfly's is the Great Conchfly's, whose entry it counts for). */
  const journal = W.table(W.page("Hunter's Journal (Silksong)"), '== Hunter\'s Journal entries ==').slice(1)
    .map((r) => W.linkTarget(r[0].replace(/\[\[File:[^\]]*\]\]/, '')));
  const order = journal.map((p) => N.journalKey(p)), placeOf = G.placeOf(order);
  const listed = new Set(order);
  const foes = rows.map((r) => {
    const key = N.journalKey(r.page);
    if (listed.has(key) && order[r.hj - 1] !== key) fail(`${r.label} is number ${r.hj}, which the Journal's table gives ${order[r.hj - 1]}: one of the two was renumbered`);
    const variant = r.extra ? circumstance(r.extra) : undefined;
    const id = W.slug(r.name + (r.extra ? ' ' + r.extra : ''));
    if (ids.has(id)) fail(`two rows make the id ${id}`);
    ids.add(id);
    return {
      id, hj: placeOf(r.hj) || fail(`${r.label}: no entry ${r.hj} in the Journal's table`), key, name: N.text(key), variant,
      boss: r.boss || undefined, page: W.slug(r.page),
      hp: r.hp, bt: r.bt, bars: r.bars, mods: r.mods,
    };
  });

  // The entries the tables have no row for that the game lets you hit: after the standard rows.
  const game = GAME.map((g) => {
    const key = N.journalKey(g.page);
    if (key !== g.key) fail(`${g.page}: the game's key is ${key}, not ${g.key}`);
    if (foes.some((f) => f.key === key)) fail(`${g.page} has a row in the master tables now: GAME can lose it`);
    const hj = G.BY_KEY.has(key) && journal.includes(g.page) ? G.BY_KEY.get(key).n : 0;
    if (!hj) fail(`${g.page} isn't in the Hunter's Journal table`);
    const id = W.slug(g.page);
    if (ids.has(id)) fail(`two rows make the id ${id}`);
    ids.add(id);
    return { id, hj, key, name: N.text(key), page: id, hp: g.hp, src: 'game', oneHit: g.oneHit || undefined };
  });
  const sea = seaRows(new Set(foes.map((f) => f.key)));
  for (const f of sea) { if (ids.has(f.id)) fail(`two rows make the id ${f.id}`); ids.add(f.id); }
  foes.splice(foes.findIndex((f) => f.boss), 0, ...game, ...sea.filter((f) => !f.boss));
  foes.push(...sea.filter((f) => f.boss));
  const bossPages = [...new Set([...rows.filter((r) => r.boss).map((r) => r.page), ...sea.filter((f) => f.boss).map((f) => f.name.en)])].sort();

  // The attacks, per boss page (a page can have several rows: Lace's two fights, Moss Mother's three).
  const ATTACKS = {};
  for (const page of bossPages) {
    const t = tactics(page);
    if (t && (t.attacks.length || t.staggers.length)) ATTACKS[W.slug(page)] = t;
  }
  // Where each boss is fought and what it gives, per boss page.
  const BOSSES = {};
  for (const page of bossPages) {
    let b = null;
    try { b = infobox(page, CRESTS); } catch (e) { b = null; }   // a page not fetched: no infobox
    if (b && (b.where || b.drops)) BOSSES[W.slug(page)] = b;
  }

  const std = foes.filter((f) => !f.boss).length;
  const header = `js/enemies.js — every enemy and boss: health, black-threaded health, the five damage
   modifiers, and the bosses' attacks and staggers.
   GENERATED by tools/gen-enemies.js from kb/data/raw/ (hollowknight.wiki's damage page and boss
   pages, fetched with npm run kb) and the game's text (patch 1.0.30000),
   Sea of Sorrow's from the game (kb/data/game/journal.json, patch ${G.patch}): not edited by hand.

     FOES      one entry per row of the wiki's master tables: an enemy can appear more than once
               (Moss Mother's three fights, a summon inside a boss fight), told apart by variant;
               then the ones the tables lack that the game lets you hit (src): two of the base
               game's and Sea of Sorrow's.
       hj        its number in the Hunter's Journal.
       name      the game's Journal name { es, en, key }; variant = the circumstance, written from
                 the game's names for the place or the boss.
       hp / bt   health, and black-threaded health (Act 3); hp null = only met black-threaded, or
                 (Garpid) damage can't finish it. bars = bars fought at once, when there are several.
       mods      the five damage modifiers, by the level of what hits (Needle or Crafting Kit, 0..4):
                 damage = weapon[level] × mods[level] × (1 + Σ Hornet's), rounded half to even.
       page      the wiki page, the key into ATTACKS.
       src       'game': a Journal entry the tables have no row for, from the game's own files
                 (tools/gen-enemies.js GAME and SEA). oneHit = its first hit kills it, so hp is 1,
                 and it has no mods (the game has none for it).
     ATTACKS   per boss page: attacks (name in the wiki's English, the game doesn't name attacks;
               masks = [1] per hit when the wiki gives none, [1, 1] is two masks; type = 'void',
               'fire'…; where = the fight or phase) and staggers (hits to stagger, in page order).
     BOSSES    per boss page: where (the places it's fought, the game's names) and drops (what
               it gives that the game names), from its infobox.`;
  const size = write(OUT, header, 'enemies', [['FOES', foes], ['ATTACKS', ATTACKS], ['BOSSES', BOSSES]]);
  console.log(`js/enemies.js: ${std} enemy rows (${foes.filter((f) => f.src).length} rows from the game), ${foes.length - std} boss rows, ${Object.keys(ATTACKS).length} boss pages with attacks, ${Object.keys(BOSSES).length} with where and drops (${(size / 1024).toFixed(1)} KB)`);
})().catch((e) => { console.error(e.message); process.exitCode = 1; });
