#!/usr/bin/env node
/* tools/gen-data.js — generates js/data.js: Hornet's side of the game (the Needle, the Crests,
   the Tools, the Silk Skills and the other abilities, the damage modifiers, the items).
     node tools/gen-data.js          (npm run data runs it with the other generators)
   Offline: it reads kb/data/raw/ (npm run kb downloads it) and the game's text dump
   (kb/data/all_text.json, downloaded by tools/game-text.js the first time).

   Where each thing comes from:
     · names and descriptions   the game's text, by key (CLAUDE.md, "Translations"). Each Tool's key
                                is its page's {{Localisation}} CODEname + _NAME / _DESC, so the join
                                is the game's own, not a guess by name.
     · the Tools                the Tools page (colour and order), each Tool's {{SS Infobox Tool}}
                                (ammo per Tool Pouch level, refill cost), and the damage page's
                                Tools table (damage per Crafting Kit level).
     · the Crests               each Crest's {{SS Infobox Crest}} (slots) and the damage page's
                                Needle Strike table; the Vesticrest's thresholds from Eva's page.
     · the Needle, Silk Skills  the damage page's tables; the modifiers from its Modifiers table.
   The damage cells are the wiki's shorthand ("4+2+1 / 7", "2×2×4 / 16", "5 + 3×6 / 23"). They're
   read into hits, [damage, times], and the wiki's total is checked against their sum. A row whose
   shape isn't the plain one is declared in SHAPES below: a new row after a patch stops the generator
   instead of slipping in wrong. */
'use strict';
const path = require('path');
const W = require('./wiki.js');
const { names } = require('./names.js');
const { write } = require('./emit.js');

const OUT = path.join(__dirname, '..', 'js', 'data.js');
const DAMAGE = 'Damage Values and Enemy Health (Silksong)';

function fail(msg) { throw new Error('gen-data: ' + msg); }

/* ── The game's text ──────────────────────────────────────────────────── */
let N;   // tools/names.js
const text = (key, optional) => N.text(key, optional);

/* ── Damage cells ─────────────────────────────────────────────────────── */
const num = (s) => { const n = Number(String(s).trim()); if (!Number.isFinite(n)) fail(`not a number: "${s}"`); return n; };
/* "5 + 3×6" → [[5, 1], [3, 6]]; "2×2×4" → [[2, 8]]. */
function terms(s) {
  return String(s).split('+').map((t) => {
    const f = t.trim().split(/\s*[×x]\s*/).map(num);
    return [f[0], f.slice(1).reduce((a, b) => a * b, 1)];
  });
}
const sum = (hits) => hits.reduce((a, [d, n]) => a + d * n, 0);
// The Needle Strike table's "(14)" totals are checked apart (buildCrests).
const parts = (cell) => W.plain(cell).replace(/\(\d+(?:-\d+)?\)/g, '').split('/').map((s) => s.trim()).filter(Boolean);

/* The plain shapes: "17", "8+1", or "a+b… / total" with the total checked. */
function plainHits(cell, where) {
  const p = parts(cell);
  const hits = terms(p[0]);
  if (p.length === 2 && sum(hits) !== num(p[1])) fail(`${where}: "${cell}" doesn't add up to its total`);
  if (p.length > 2) fail(`${where}: "${cell}" needs a declared shape (SHAPES)`);
  return hits;
}

/* Rows that aren't the plain shape, by the row's label as the wiki writes it (its plain text).
   modes: the cell's "/" separates alternatives, one attack each, not a total. Their names are the
   site's words (no game text), so they carry every language the site speaks (js/i18n.js LANGS).
   each: the cell is "per hit / total" and the hit count is in the label. */
const MODE_NAMES = {
  spike:  { es: 'una púa', en: 'one spike', pt: 'uma ponta', ru: 'один шип' },
  full:   { es: 'golpe completo', en: 'full hit', pt: 'golpe completo', ru: 'полный удар' },
  high:   { es: 'rosario alto', en: 'high rosary', pt: 'rosário alto', ru: 'верхняя бусина' },
  low:    { es: 'rosario bajo', en: 'low rosary', pt: 'rosário baixo', ru: 'нижняя бусина' },
  direct: { es: 'impacto directo', en: 'direct hit', pt: 'impacto direto', ru: 'прямое попадание' },
  snare:  { es: 'trampa', en: 'snare', pt: 'armadilha', ru: 'ловушка' },
};
const SHAPES = {
  'Sting Shard (one spike/full hit)': { modes: ['spike', 'full'] },
  'Rosary Cannon (High/Low)': { modes: ['high', 'low'] },   // each rosary deals one of the two, at random
  'Snare Setter (direct hit/snare)': { modes: ['direct', 'snare'] },
  'Cross Stitch (per hit, 4 hits / Total)': { each: 4 },
  'Pale Nails (per hit, 3 hits / Total)': { each: 3 },
  // "per first 4 hits / 5th hit / total"
  'Thread Storm (per first 4 hits / 5th hit / Total)': {
    read: (p) => { const h = [[num(p[0]), 4], [num(p[1]), 1]]; return [h, num(p[2])]; },
  },
  // "per extra hit, max 6 hits / total", the total including the base Thread Storm's.
  'Thread Storm (Extended) (per extra hit, max 6 hits / Total)': {
    read: (p, lv, rows) => { const base = rows['Thread Storm'].hits[lv]; const h = base.concat([[num(p[0]), 6]]); return [h, num(p[1])]; },
  },
};

/* A damage table's rows as { label, target, hits: [level 0..4], modes? }. */
function damageRows(heading, levelCells = 5) {
  const out = {};
  for (const r of W.table(W.page(DAMAGE), heading)) {
    const cells = r.slice(-levelCells);
    const labelCell = r[r.length - levelCells - 1];
    if (!labelCell || !/\[\[/.test(labelCell) || cells.some((c) => !/\d/.test(c) || /^Lvl\./.test(c))) continue;
    const target = W.linkTarget(labelCell);
    const label = W.plain(labelCell);
    const shape = SHAPES[label];
    const where = `${heading} "${label}"`;
    const row = { label, target, scale: /uses Needle upgrade/i.test(label) ? 'needle' : undefined };
    if (shape && shape.modes) {
      row.modes = shape.modes.map((m, i) => ({ id: m, hits: cells.map((c) => { const p = parts(c); if (p.length !== shape.modes.length) fail(`${where}: "${c}"`); return terms(p[i]); }) }));
    } else if (shape && shape.each) {
      row.hits = cells.map((c) => { const p = parts(c); const h = [[num(p[0]), shape.each]]; if (sum(h) !== num(p[1])) fail(`${where}: "${c}"`); return h; });
    } else if (shape && shape.read) {
      row.hits = cells.map((c, lv) => { const [h, total] = shape.read(parts(c), lv, out); if (sum(h) !== total) fail(`${where}: "${c}" adds up to ${sum(h)}`); return h; });
    } else {
      row.hits = cells.map((c) => plainHits(c, where));
    }
    // A link to a section ("[[Thread Storm| Thread Storm (Extended)]]") is keyed by its label.
    const key = out[target] ? label : target;
    out[key] = row;
  }
  return out;
}

/* ── The Tools ────────────────────────────────────────────────────────── */
/* Attacks a Tool's damage rows describe that aren't the Tool's only attack, and how they're told
   apart. The names are the site's words for them; where the game has the words, they're its. */
const VARIANTS = {
  // Silkshot has no _DESC: each variant has its own, and its own ammo (the infobox's block whose
  // label is the variant's) and picture. A game holds one: the save's Tools say which (js/savefile.js).
  'Silkshot (Original)': { id: 'original', name: { es: 'Original', en: 'Original', pt: 'Original', ru: 'Первоначальный' }, desc: 'SILKSHOT_DESC_WEAVER', variant: 'Original' },   // "forma original"
  'Silkshot (Twelfth Architect) (1st+2nd+3rd hit)': { id: 'architect', name: 'ARCHITECT_SHOP_TITLE', desc: 'SILKSHOT_DESC_ARCHITECT', roundDown: true, variant: 'Twelfth Architect' },
  'Silkshot (Forge Daughter)': { id: 'forge', name: { es: 'Hija de la Forja', en: 'Forge Daughter', pt: 'Filha da Forja', ru: 'Дочь Кузни' }, desc: 'SILKSHOT_DESC_FORGE', variant: 'Forge Daughter' },   // each language's is the desc's
  'Voltvessels (Spear) (needle + zap, 6 zaps / total) (Attack uses Needle upgrade)': { id: 'spear', name: { es: 'Lanza', en: 'Spear', pt: 'Haste', ru: 'Копьё' } },   // LIGHTNING_ROD_DESC
  'Voltvessels (Bola) (orb + zap, 4 zaps / total)': { id: 'bola', name: { es: 'Boleadora', en: 'Bola', pt: 'Boleadeira', ru: 'Бола' } },   // LIGHTNING_ROD_DESC
};
/* The wiki's rounding exceptions (the damage page, "Rounding"): the follow-up hits round down. */
const ROUND_DOWN = new Set(['Threefold Pin']);
/* Damage that doesn't scale with modifiers or the enemy's (the damage page, "Bonus Damage"). */
const BONUS = new Set(['Flintslate', 'Pollip Pouch']);
/* Upgraded twins and replacements: completion counts each pair once (design/00-study.md §2.4). */
const TWINS = { 'Curveclaw': 'Curvesickle', "Druid's Eye": "Druid's Eyes", 'Claw Mirror': 'Claw Mirrors' };
const STEEL = { 'Shell Satchel': "Dead Bug's Purse" };   // replaces it in Steel Soul
const LOST = new Set(['Snare Setter', 'Needle Phial']);   // taken away by Wishes (the Tools page)

function toolList() {
  // The Tools page, in its order, split by colour.
  const t = W.page('Tools');
  const out = [];
  for (const color of ['Red', 'Blue', 'Yellow']) {
    const from = t.indexOf(`== ${color} Tools ==`);
    const to = t.indexOf('\n== ', from + 5);
    const sect = t.slice(from, to);
    for (const m of sect.matchAll(/\[\[File:[^\]|]+\|link=([^\]|]+)\|72x72px\]\]/g)) {
      // Silkshot's three variants are three rows of one Tool.
      if (!out.some((x) => x.title === m[1].trim())) out.push({ title: m[1].trim(), color: color.toLowerCase() });
    }
  }
  return out;
}

/* One Tool's infobox block (a twin is its page's second block, with `2` on each field). */
function infobox(title) {
  const direct = Object.values(TWINS).includes(title) ? Object.keys(TWINS).find((k) => TWINS[k] === title) : title;
  const f = W.fields(W.templates(W.page(direct), 'SS Infobox Tool')[0]);
  const suffix = direct === title ? '' : '2';
  const get = (k) => f[k + suffix];
  const locs = W.localisations(W.page(direct));
  const loc = direct === title ? locs[0] : locs[locs.length - 1];
  const known = loc && loc.code && text(loc.code + '_NAME', true);
  if (known || (loc && loc.code && !expansion(W.page(direct)))) return { get, code: loc.code };
  // An expansion's page with no CODEname, or one the game's text doesn't have (Linecaster's
  // LINECASTER, which the game calls BAY_LINECASTER): the game's own key, as the game wins.
  const code = expansion(W.page(direct)) ? gameKey(title) : null;
  if (!code) fail(`${title}: no {{Localisation}} with a CODEname, so no key into the game's text`);
  return { get, code, expansion: true };
}

/* A Sea of Sorrow Tool whose wiki page isn't finished: no {{Localisation}} with a CODEname. Read
   on 30-Nov-2026 (Dustpillo, before the expansion) and on 12-Dec-2026 (1.1.33339, a day after it:
   Saltpillo, Linecaster, Trextant, Salt Satchel and Deep Pearl, the last two with no `dlc =` but
   the expansion's header and category). Its key comes from the game's own list of Tools
   (kb/data/game/tools.json, tools/extract-tools.py): the one whose English name is the page's
   title, as the game writes it (also when the page's CODEname isn't one the game's text has:
   Linecaster's). It's marked expansion, and what its page says TBD is left out
   (no ammo, no damage) until the page says it. With no such key in the game (a page ahead of a
   patch), it's left out, said. Any other Tool without a CODEname stops the run. */
const GAME_TOOLS = require('../kb/data/game/tools.json');
const expansion = (page) => /\{\{SS CP Header\|Sea of Sorrow\}\}|\[\[Category:Sea of Sorrow\]\]/.test(page);
function gameKey(title) {
  const found = GAME_TOOLS.tools.filter((t) => t.key && /_NAME$/.test(t.key) && (text(t.key, true) || {}).en === title);
  if (found.length > 1) fail(`${title}: ${found.length} of the game's Tools are named so`);
  return found.length ? found[0].key.replace(/_NAME$/, '') : null;
}
function unreleased(title) {
  if (Object.values(TWINS).includes(title)) return false;   // a twin's block is its twin's page's (infobox)
  const page = W.page(title);
  const f = W.fields(W.templates(page, 'SS Infobox Tool')[0] || '');
  if (!W.plain(f.dlc || '') && !expansion(page)) return false;
  const loc = W.localisations(page)[0];
  return (!loc || !loc.code || !N.text(loc.code + '_NAME', true)) && !gameKey(title);
}

/* What an expansion Tool's page leaves TBD and the game's files say (kb/data/game/tools.json storage
   and damage, tools/extract-tools.py: how the game uses each is in its header). The rules are the
   game's code's, and buildTools checks the first two against every base red Tool the wiki gives:
     ammo    storage + floor(storage x 0.25 x Tool Pouch level)
     refill  40 shell shards a full load at no upgrade: 40 / storage a use
     kit     a Tool's damage x (1 + 0.6 x Crafting Kit level), rounded
   Saltpillo: the burst, then its cloud's ticks: the first on entering it, one more every 0.5 s, and
   it hurts for 2.4 s (Tool_dustpilo_explosion's FSM: 2 s «Active» and 0.4 s of «End»), so five to an
   enemy that stays in. A tick is a DamageTag, as the venom: bonus damage. Salt Satchel: one tick
   on the enemy a Needle Strike hits (DamageTagTicksOverride 1); its +20% is in buildModifiers. */
const gameTool = (id) => GAME_TOOLS.tools.find((t) => t.save === id) || fail(`the game has no Tool ${id}`);
const ammoOf = (storage) => [0, 1, 2, 3, 4].map((l) => storage + Math.floor(storage * 0.25 * l));
const refillOf = (storage) => 40 / storage;
const byKit = (d) => [0, 1, 2, 3, 4].map((l) => Math.round(d * (1 + 0.6 * l)));
const CLOUD_SECONDS = 2.4;
const GAME_FIGURES = {
  Saltpillo: { save: 'Dustpilo', attacks: (d) => [
    { scale: 'kit', hits: byKit(d.burst.value).map((x) => [[x, 1]]) },
    { id: 'cloud', name: { es: 'nube', en: 'cloud', pt: 'nuvem', ru: 'облако' }, scale: 'kit', bonus: true,
      hits: byKit(d.tick.damageAmount).map((x) => [[x, 1 + Math.floor(CLOUD_SECONDS / d.tick.delayPerHit)]]) },
  ] },
  'Salt Satchel': { save: 'Salt Satchel', attacks: (d) => [
    { scale: 'kit', bonus: true, hits: byKit(d.tick.damageAmount).map((x) => [[x, d.strike.DamageTagTicksOverride]]) },
  ] },
};

const perLevel = (s) => {
  const p = W.plain(s).split('/').map((x) => x.trim());
  if (p.length === 5 && p.every((x) => /^\d+$/.test(x))) return p.map(Number);
  const one = /^(\d+)\b/.exec(W.plain(s));
  if (one && /No Changes/i.test(s)) return Array(5).fill(Number(one[1]));
  return null;
};

function refill(s) {
  const raw = String(s || '');
  const shards = /\{\{[Ss]\|([\d.]+)\}\}/.exec(raw);
  const rosaries = /\{\{[Rr]\|([\d.]+)\}\}/.exec(raw);
  const reserve = /File:Icon SS ([^|\]]+?) Reserve/.exec(raw);
  const r = {};
  if (shards) r.shards = Number(shards[1]);
  if (rosaries) r.rosaries = Number(rosaries[1]);
  if (reserve) r.reserve = true;   // Flea Brew and Plasmium Phial draw on their own reserve first
  return Object.keys(r).length ? r : null;
}

function buildTools(rows) {
  const tools = toolList().filter(({ title }) => {
    if (!unreleased(title)) return true;
    console.log(`  ${title}: a Sea of Sorrow Tool the game's Tools don't name: left out`);
    return false;
  });
  const titles = new Set(tools.map((t) => t.title));
  const used = new Set();
  const out = tools.map(({ title, color }) => {
    const box = infobox(title);
    const boxColor = W.plain(box.get('type')).toLowerCase();
    if (boxColor !== color) fail(`${title}: the Tools page says ${color}, its infobox ${boxColor}`);
    const exp = box.expansion || (!Object.values(TWINS).includes(title) && expansion(W.page(title))) || undefined;
    const tool = {
      id: W.slug(title), key: box.code, color,
      name: text(box.code + '_NAME'),
      desc: text(box.code + '_DESC', true) || undefined,
      expansion: exp,
    };
    if (color === 'red') {
      const max = W.plain(box.get('max'));
      tool.ammo = /infinite/i.test(max) ? null : perLevel(box.get('max'));
      // An expansion's Tool whose ammo the page doesn't give per level yet: none, until it does.
      if (exp && tool.ammo === null && !/infinite/i.test(max)) delete tool.ammo;
      else if (tool.ammo === undefined || (tool.ammo === null && !/infinite/i.test(max))) fail(`${title}: ammo "${box.get('max')}"`);
      tool.refill = refill(box.get('refill'));
      const game = GAME_FIGURES[title] && gameTool(GAME_FIGURES[title].save);
      if (game && !tool.ammo) {
        tool.ammo = ammoOf(game.storage);
        const max = Number(W.plain(box.get('max')));
        if (max && max !== tool.ammo[4]) fail(`${title}: the wiki holds ${max} at most, the game's files ${tool.ammo[4]}`);
      }
      if (game && !tool.refill) tool.refill = { shards: refillOf(game.storage) };
    }
    // Its damage rows: the row for the Tool, or one per variant.
    const attacks = [];
    for (const [key, row] of Object.entries(rows)) {
      if (row.target !== title) continue;
      used.add(key);
      const v = VARIANTS[row.label];
      const base = {
        id: v ? v.id : undefined,
        name: v ? (typeof v.name === 'string' ? text(v.name) : v.name) : undefined,
        desc: v && v.desc ? text(v.desc) : undefined,
        scale: row.scale || (color === 'red' || color === 'blue' ? 'kit' : undefined),
        bonus: BONUS.has(title) || undefined,
        roundDown: (v && v.roundDown) || ROUND_DOWN.has(title) || undefined,
      };
      // A variant (Silkshot's): its own block of the infobox, the one labelled as it, for its ammo and refill.
      if (v && v.variant) {
        const f = W.fields(W.templates(W.page(title), 'SS Infobox Tool')[0]);
        const sfx = ['', '2', '3', '4'].find((k) => W.plain(f['label' + k] || '') === v.variant);
        if (sfx === undefined) fail(`${title}: no infobox block labelled ${v.variant}`);
        base.variant = true;
        base.ammo = perLevel(f['max' + sfx]);
        base.refill = refill(f['refill' + sfx]);
        if (!base.ammo || !base.refill) fail(`${title} (${v.variant}): ammo "${f['max' + sfx]}", refill "${f['refill' + sfx]}"`);
      }
      if (row.modes) for (const m of row.modes) attacks.push({ ...base, id: m.id, name: MODE_NAMES[m.id], hits: m.hits });
      else attacks.push({ ...base, hits: row.hits });
    }
    if (!attacks.length && GAME_FIGURES[title]) attacks.push(...GAME_FIGURES[title].attacks(gameTool(GAME_FIGURES[title].save).damage || fail(`${title}: no damage in kb/data/game/tools.json`)));
    // An expansion Tool with no row in the damage page yet, its infobox's "2/2/2/3/3" (Linecaster's).
    const own = exp && !attacks.length && color === 'red' ? perLevel(box.get('damage')) : null;
    if (own) attacks.push({ scale: 'kit', hits: own.map((x) => [[x, 1]]) });
    // Flintslate's row is its burn; its own effect is a modifier (MODIFIERS).
    if (title === 'Flintslate') attacks.forEach((a) => { a.id = 'burn'; a.scale = 'needle'; });
    // The variants in the infobox's order: the Original (the Tool's own ammo and picture) first.
    const order = Object.values(VARIANTS).map((x) => x.id);
    if (attacks.some((a) => a.variant)) attacks.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    if (attacks.length) tool.attacks = attacks;
    if (TWINS[title]) tool.upgrade = W.slug(TWINS[title]);
    const of = Object.keys(TWINS).find((k) => TWINS[k] === title);
    if (of) tool.upgradeOf = W.slug(of);
    if (STEEL[title]) { tool.steel = true; tool.replaces = W.slug(STEEL[title]); }
    if (LOST.has(title)) tool.lost = true;
    return tool;
  });
  for (const key of Object.keys(rows)) if (!used.has(key)) fail(`the damage page's Tools row "${key}" has no Tool on the Tools page`);
  // The game's two rules (GAME_FIGURES), against every base red Tool whose save name is its own: the
  // wiki's refill is cut to two decimals or fewer (13 for 13.33); the Flea Brew's own recipe aside.
  for (const t of out) {
    const g = !t.expansion && t.color === 'red' && GAME_TOOLS.tools.find((x) => x.key === t.key + '_NAME');
    if (!g || !g.storage || (t.attacks || []).some((a) => a.variant) || !t.ammo || !t.refill || !t.refill.shards || t.refill.reserve) continue;
    if (JSON.stringify(ammoOf(g.storage)) !== JSON.stringify(t.ammo)) fail(`${t.name.en}: ammo ${t.ammo}, the game's rule gives ${ammoOf(g.storage)}`);
    if (Math.abs(refillOf(g.storage) - t.refill.shards) > 0.35) fail(`${t.name.en}: ${t.refill.shards} shards a use, the game's rule gives ${refillOf(g.storage)}`);
  }
  const count = (c) => out.filter((t) => t.color === c && !t.expansion).length;
  // 20 red + Curvesickle, 21 blue + Druid's Eyes and Claw Mirrors, 12 yellow + the Steel Soul
  // Shell Satchel (the Tools page), Sea of Sorrow's aside.
  if (count('red') !== 21 || count('blue') !== 23 || count('yellow') !== 13) fail(`Tools per colour: ${count('red')} / ${count('blue')} / ${count('yellow')}`);
  if (titles.size !== out.length) fail('a Tool is listed twice');
  return out;
}

/* ── The Crests ───────────────────────────────────────────────────────── */
const CRESTS = ['Hunter', 'Reaper', 'Wanderer', 'Beast', 'Witch', 'Architect', 'Shaman', 'Seafarer'];
/* Sea of Sorrow's Crest, marked expansion: its key is its page's CODEname, or the game's own list
   of Crests (kb/data/game/tools.json, by its save name) when the page has none. */
const EXPANSION_CRESTS = { Seafarer: 'Seafarer' };
function crestKey(c, t) {
  const loc = W.localisations(t)[0];
  if (loc && loc.code) return loc.code;
  const g = EXPANSION_CRESTS[c] && GAME_TOOLS.crests.find((x) => x.save === EXPANSION_CRESTS[c]);
  if (!g || !g.key) fail(`${c} Crest: no {{Localisation}} with a CODEname, and not one of the game's Crests`);
  return g.key.replace(/_NAME$/, '');
}

/* The Crests whose slashes aren't one hit at the Needle's damage: their pages say it in prose,
   one bullet per attack ("Down-slash: … 0.55x Needle damage … 0.5x"), so the multipliers are
   written here and each is checked against its bullet: if the wiki changes one, npm run data
   fails instead of carrying an old figure. hits: [multiplier, times]; charged: what holding the
   attack adds; onHit: a hit that only comes when the first ones land. The rest slash at 1x. */
const CREST_ATTACKS = {
  Architect: {
    slash: { bullet: 'Neutral Slashes', hits: [[0.9, 1], [0.1, 2]] },
    down: { bullet: 'Down-slash', hits: [[0.55, 1], [0.5, 1]], charged: [[0.5, 2]] },
    run: { bullet: 'Run-slash', hits: [[0.55, 1], [0.5, 1]], charged: [[0.5, 2]] },
  },
  Witch: {
    down: { bullet: 'Down-slash', hits: [[0.55, 1], [0.5, 1]] },
    run: { bullet: 'Run-slash', hits: [[1, 1], [0.5, 1]], onHit: [[0.5, 1]] },
  },
};
/* The Seafarer's follow-up, pressed while she hangs from the enemy she skewered («rend» in the
   Crest's text): its page gives no figure, the game's files do (the Hero prefab, read on
   12-Dec-2026: Attacks/Seafarer, every «… Tear» DamageEnemies at 1x the Needle). Evolved, each Bind
   heals a charge, three at most, and a rend that spends one is «Slash Tear Heavy»: 1x, then three
   lag hits of 0.333x. */
const REND = { Seafarer: { hits: [[1, 1]], charged: [[1, 1], [0.333, 3]] } };
function crestAttacks(c, page) {
  const want = CREST_ATTACKS[c];
  if (!want) return undefined;
  const bullets = page.split('\n').filter((l) => /^\*\s/.test(l)).map((l) => W.plain(l));
  const out = {};
  for (const [id, a] of Object.entries(want)) {
    const line = bullets.find((l) => l.replace(/^\*\s*/, '').startsWith(a.bullet));
    if (!line) fail(`${c} Crest: no "${a.bullet}" bullet`);
    const said = (line.match(/\d+(?:\.\d+)?x/g) || []).map((x) => Number(x.slice(0, -1)));
    for (const [m] of [...a.hits, ...(a.charged || []), ...(a.onHit || [])]) {
      if (!said.includes(m)) fail(`${c} Crest's ${a.bullet}: the page no longer says ${m}x (it says ${said.join(', ')})`);
    }
    out[id] = { hits: a.hits, charged: a.charged, onHit: a.onHit };
  }
  return out;
}

function buildCrests(strikes) {
  const out = CRESTS.map((c) => {
    const title = c + ' Crest';
    const t = W.page(title);
    const f = W.fields(W.templates(t, 'SS Infobox Crest')[0]);
    const n = (k) => Number(W.plain(f[k] || '0')) || 0;
    const code = crestKey(c, t);
    const exp = EXPANSION_CRESTS[c] ? true : undefined;
    const row = strikes[title];
    if (!row && !exp) fail(`no Needle Strike row for ${title}`);
    // "7 (14)": the hit's damage and the total; the count is in the label, "(2 hits)" or "(2-4 hits)".
    const count = row && /\((\d+)(?:-(\d+))? hits\)/.exec(row.label);
    const hits = row && row.hits.map((h) => { if (h.length !== 1) fail(`${title}'s Needle Strike`); return [[h[0][0], count ? Number(count[2] || count[1]) : 1]]; });
    const crest = {
      id: W.slug(c), key: code,
      name: text(code + '_NAME'),
      desc: text(code + '_DESC'),
      slots: {
        skill: n('skill'),
        red: [n('red'), n('redlock')],
        blue: [n('blue'), n('bluelock')],
        yellow: [n('yellow'), n('yellowlock')],
      },
      strike: row ? { hits, minHits: count && count[2] ? Number(count[1]) : undefined } : undefined,
      expansion: exp,
    };
    if (c === 'Hunter') crest.evolved = text('CREST_HUNTER_UPGRADED_DESC');
    if (c === 'Seafarer') crest.evolved = text('CREST_SEAFARER_V2_DESC');   // Seafarer_v2, the game's upgradedSeafarerCrest
    crest.attacks = crestAttacks(c, t);
    crest.rend = REND[c];
    return crest;
  });
  // The totals in the Needle Strike table, "7 (14)", are checked against hits × count.
  for (const r of W.table(W.page(DAMAGE), '=== Needle Strike ===')) {
    const crest = out.find((c) => r[0] && W.linkTarget(r[0]) === c.name.en + ' Crest');
    if (!crest) continue;
    r.slice(1).forEach((cell, lv) => {
      const total = /\(([\d]+)(?:-(\d+))?\)/.exec(cell);
      if (total && sum(crest.strike.hits[lv]) !== Number(total[2] || total[1])) fail(`${crest.name.en}'s Needle Strike total at level ${lv}`);
    });
  }
  return out;
}

/* The states that aren't Crests you pick: no game name for either, so they stay in English
   (CLAUDE.md, "Translations", rule 3; neither wiki page has a {{Localisation}} block). */
const OTHER_CRESTS = [
  { id: 'cloakless', name: { es: 'Cloakless Crest', en: 'Cloakless Crest' }, needle: 3 },   // no Needle: 3 flat, no Strike
  { id: 'cursed', name: { es: 'Cursed Crest', en: 'Cursed Crest' }, silkCap: 3 },          // silk capped at 3, Bind fails
];

function buildVesticrest() {
  const at = {};
  for (const r of W.tableWith(W.page('Eva'), 'Unlock 12 slots')) {
    const m = /Unlock (\d+) slots/.exec(r[0] || '');
    if (!m) continue;
    const what = r[1] || '';
    if (/Vesticrest/.test(what) && /Yellow/.test(what)) at.yellow = Number(m[1]);
    else if (/Vesticrest/.test(what) && /Blue/.test(what)) at.blue = Number(m[1]);
    else if (/Hunter Crest/.test(what)) at.hunter3 = Number(m[1]);
    else if (/Sylphsong/.test(what)) at.sylphsong = Number(m[1]);
  }
  if (!(at.yellow && at.blue && at.hunter3 && at.sylphsong)) fail(`Eva's thresholds: ${JSON.stringify(at)}`);
  // Slots unlocked on Crests other than the Hunter's (Eva's page).
  return { id: 'vesticrest', key: 'UI_MSG_TITLE_EXTRASLOT', name: text('UI_MSG_TITLE_EXTRASLOT_NAME'), at };
}

/* ── The Needle, Silk Skills and abilities ────────────────────────────── */
function buildNeedles() {
  const rows = W.table(W.page(DAMAGE), '=== Needle ===').filter((r) => /^\d$/.test(W.plain(r[0])));
  if (rows.length !== 5) fail('the Needle table has ' + rows.length + ' levels');
  return rows.map((r, i) => {
    const name = text('INV_NAME_NAIL' + (i + 1));
    if (W.plain(r[1]) !== name.en) fail(`Needle level ${i}: wiki "${W.plain(r[1])}", game "${name.en}"`);
    return { level: i, name, desc: text('INV_DESC_NAIL' + (i + 1)), damage: num(W.plain(r[2])) };
  });
}

const SKILLS = [
  ['silkspear', 'THROW'], ['thread-storm', 'SPHERE'], ['cross-stitch', 'PARRY'],
  ['sharpdart', 'SILKDASH'], ['rune-rage', 'SILKBOMB'], ['pale-nails', 'SILKBOSS_NEEDLE'],
];
function buildSkills(rows) {
  return SKILLS.map(([id, k]) => {
    const name = text('INV_NAME_SKILL_' + k);
    const row = rows[name.en];
    if (!row) fail(`no damage row for ${name.en}`);
    const attacks = [{ scale: 'needle', hits: row.hits }];
    if (id === 'thread-storm') attacks.push({ id: 'extended', name: { es: 'prolongada', en: 'extended', pt: 'prolongada', ru: 'продлённая' }, scale: 'needle', hits: rows['Thread Storm (Extended) (per extra hit, max 6 hits / Total)'].hits });
    // Rune Rage: the nth rune of a cast on the same enemy deals 1/n (the damage page's note).
    // Pale Nails' description drops the SKILL_ of its name's key: INV_DESC_SILKBOSS_NEEDLE (its ToolItem says so).
    return { id, key: 'INV_NAME_SKILL_' + k, name, desc: text('INV_DESC_SKILL_' + k, true) || text('INV_DESC_' + k, true) || undefined, silk: 4, attacks };
  });
}

/* The abilities: the seven that count for completion, then the rest (design/00-study.md §2.5). */
const ARTS = [
  ['needle-strike', 'INV_NAME_SKILL_CHARGESLASH', 1], ['swift-step', 'INV_NAME_SKILL_SPRINT', 1],
  ['cling-grip', 'INV_NAME_WALLJUMP', 1], ['clawline', 'INV_NAME_SKILL_HARPOON', 1],
  ['silk-soar', 'INV_NAME_SKILL_ASCENT', 1], ['sylphsong', 'INV_NAME_SKILL_EVAHEAL', 1],
  ['needolin', 'INV_NAME_SKILL_NEEDOLIN', 1],
  ['drifters-cloak', 'INV_NAME_DRESS_BROLLY', 0], ['faydown-cloak', 'INV_NAME_DRESS_DJ', 0],
  ['beastling-call', 'INV_NAME_SKILL_BELLBEAST_MELODY', 0], ['elegy-of-the-deep', 'INV_NAME_SKILL_MEMORY_MELODY', 0],
];
const buildArts = () => ARTS.map(([id, key, completion]) => {
  const desc = text(key.replace('INV_NAME_', 'INV_DESC_'), true);
  return { id, key, name: text(key), desc: desc || undefined, completion: completion ? 1 : undefined };
});

/* ── Modifiers ────────────────────────────────────────────────────────── */
/* The damage page's Modifiers table, joined to what grants each. `add` goes into the sum of
   (1 + Σ); `mul` multiplies after it (the Wanderer's critical, the page's note). */
function buildModifiers() {
  const out = [];
  let to = 'needle';
  for (const r of W.table(W.page(DAMAGE), '=== Modifiers ===')) {
    const head = W.plain(r[0]);
    if (r.length === 1) { to = /Silk Skills/.test(head) ? 'skill' : 'needle'; continue; }
    if (head === 'Source') continue;
    const target = W.linkTarget(r[0]);
    const v = W.plain(r[1]);
    const add = /^\+(\d+)%$/.exec(v), mul = /^x\s*(\d+(?:\.\d+)?)/.exec(v);
    if (!add && !mul) fail(`modifier "${head}": "${v}"`);
    const m = { to, add: add ? Number(add[1]) / 100 : undefined, mul: mul ? Number(mul[1]) : undefined };
    if (target === 'Challenge') Object.assign(m, { id: 'challenge', from: 'BUTTON_TAUNT', name: text('BUTTON_TAUNT'), firstHit: true });
    else if (/Crest$/.test(target)) {
      const crest = W.slug(target.replace(/ Crest$/, ''));
      const stage = /lvl (\d)/.exec(head);
      const id = crest + (stage ? '-focus-' + stage[1] : /Critical/.test(head) ? '-critical' : /fury/.test(head) ? '-fury' : '');
      Object.assign(m, { id, crest, stage: stage ? Number(stage[1]) : undefined });
    } else Object.assign(m, { id: W.slug(target), tool: W.slug(target) });
    out.push(m);
  }
  /* The Salt Satchel's, which the page doesn't list yet: the game's own (GAME_FIGURES), into the
     same sum as the Flintslate's (DamageEnemies.DoDamage adds a NailImbuementConfig's multiplier
     there: with both on the game has one at 1.7, 1 + 0.5 + 0.2), on Needle Strikes only. */
  if (!out.some((m) => m.tool === 'salt-satchel')) {
    const st = gameTool('Salt Satchel').damage.strike;
    if (!st.OnlyAffectNailArts) fail('the Salt Satchel changes every slash now, not the Needle Strike only');
    const at = out.map((m) => m.to).lastIndexOf('needle') + 1;
    out.splice(at, 0, { to: 'needle', add: Math.round((st.NailDamageMultiplier - 1) * 100) / 100, id: 'salt-satchel', tool: 'salt-satchel', strike: true });
  }
  return out;
}

/* ── Items and counts ─────────────────────────────────────────────────── */
/* The completion items and upgrades, by the game's name for them. */
const ITEMS = [
  ['mask-shard', 'INV_NAME_HEART_PIECE_1'], ['spool-fragment', 'INV_NAME_SPOOL_PIECE_HALF'],
  ['memory-locket', 'INV_NAME_CREST_SOCKET'], ['tool-pouch', 'INV_NAME_TOOLPOUCH'],
  ['crafting-kit', 'INV_MSG_TOOLKIT'], ['pale-oil', 'INV_NAME_PLINNEY_TOOLS'],
  ['craftmetal', 'INV_NAME_TOOL_METAL'], ['everbloom', 'INV_NAME_WHITE_FLOWER'],
  ['farsight', 'INV_NAME_FARSIGHT'], ['hunters-journal', 'INV_NAME_JOURNAL'],
  // The Silkeater (a consumable: the Inventory's purse, design/91, 1 A): its picture is the Map's.
  ['silkeater', 'INV_NAME_SILK_GRUB', 'extras'],
  // The purse (Inventory): the two currencies, and what breaks into them (the pane's Consumables).
  ['rosaries', 'INV_NAME_COIN'], ['shell-shards', 'INV_NAME_SHARD'],
  ['beast-shard', 'INV_NAME_GREAT_SHARD'], ['shard-bundle', 'INV_NAME_SHARD_POUCH'], ['pristine-core', 'INV_NAME_PRISTINE_CORE'],
  ['hornet-statuette', 'INV_NAME_FIXER_IDOL'], ['growstone', 'INV_NAME_GROWSTONE'],
  ['frayed-rosary-string', 'INV_NAME_COIN_SET_F'], ['rosary-string', 'INV_NAME_COIN_SET_S'], ['rosary-necklace', 'INV_NAME_COIN_SET_M'],
  ['heavy-rosary-necklace', 'INV_NAME_COIN_SET_M2'], ['pale-rosary-necklace', 'INV_NAME_COIN_SET_L'],
  // The Relics (one per kind) and the Mementos: their pictures are the Map's (assets/icons/extras/).
  ['bone-scroll', 'INV_NAME_R_BONE_RECORD', 'extras'], ['weaver-effigy', 'INV_NAME_R_WEAVER_TOTEM', 'extras'],
  ['choral-commandment', 'INV_NAME_R_SEAL_CHIT', 'extras'], ['rune-harp', 'INV_NAME_R_WEAVER_RECORD', 'extras'],
  ['psalm-cylinder', 'INV_NAME_R_PSALM_CYL', 'extras'], ['arcane-egg', 'INV_NAME_R_ANCIENT_EGG', 'extras'],
  ['grey-memento', 'INV_NAME_MEMENTO_GREY', 'extras'], ['heros-memento', 'INV_NAME_MEMENTO_GARMOND', 'extras'],
  ['surface-memento', 'INV_NAME_MEMENTO_SURFACE', 'extras'], ['hunters-memento', 'INV_NAME_HUNTER_MEMENTO', 'extras'],
  ['craw-memento', 'INV_NAME_MEMENTO_CROWMAN', 'extras'], ['sprintmaster-memento', 'INV_NAME_SPRINT_MEMENTO', 'extras'],
  ['guardians-memento', 'INV_NAME_SETH_MEMENTO', 'extras'],
  /* The rest of the pane's lasting things (the Inventory's Items shelf): the Plasmium Gland, the
     Bellhome's two (the Farsight is above), and the keys (the wiki's Items page, "Keys"). The
     Slab's three keys are one item the pane shows by the keys held (INV_NAME_SLAB_KEYRING). */
  ['plasmium-gland', 'INV_NAME_PLASMIUM_GLAND'], ['materium', 'INV_NAME_MATERIUM'], ['crawbell', 'INV_NAME_CRAWBELL'],
  ['simple-key', 'INV_NAME_TOKEN_FAITH'], ['slab-keys', 'INV_NAME_SLAB_KEYRING'], ['white-key', 'INV_NAME_WARD_KEY'],
  ['surgeons-key', 'INV_NAME_WARD_BOSS_KEY'], ['architects-key', 'INV_NAME_ARCHITECT_KEY'], ['diving-bell-key', 'INV_NAME_DOCK_KEY'],
  ['bellhome-key', 'INV_NAME_BELL_HOUSE_KEY'], ['craw-summons', 'INV_NAME_CRAW_SUMMONS'],
  // Sea of Sorrow's (1.1.33339): its three keys, its string of rosaries and its Memento.
  ['researchers-key', 'INV_NAME_BAY_LAB_KEY'], ['brig-key', 'INV_NAME_FORT_CELL_KEY'], ['bedchamber-key', 'INV_NAME_MANSION_BEDROOM_KEY'],
  ['pearl-cluster', 'INV_NAME_COIN_SET_PEARL'], ['reelers-memento', 'INV_NAME_MEMENTO_REELBUG', 'extras'],
];
/* How a save says Hornet has had each of those (js/savefile.js game() reads them, its checks'
   shapes): had: one check; of: one check per piece, the count the ones that hold (its maximum
   their number). A key is spent at its door, and a Bellhome piece once installed, so each is
   "held, or what having it did". Read over the author's 88 saves (24-Oct-2026), 0% to 100%,
   Steel Soul among them:
     simple-key    the four the wiki lists, by where each is had: Pebb's (or, in Act 3, Grindle's:
                   the same ShopItem flag), the Roachkeeper's, Jubilana's and the Sands of Karak
                   corpse's pickup. Held plus the four doors opened equals it in every save.
     white-key     found in the Songclave (collectedWardKey), or bought from Jubilana once it's a
                   town (MerchantEnclaveWardKey: the Steel Soul game, whose collectedWardKey stays false).
     bellhome-key  as the Map's mark (js/spots.js EXTRAS 'key'): Pavo's last line, the bell opened, or held.
     craw-summons  held, then spent at the Craws' door (OpenedCrowSummonsDoor).
     materium      held, or assembled (ConstructedMaterium).
   No save holds the Plasmium Gland (Zylotol's wish, never done there) or the Crawbell: theirs are
   the game's own (the item held; the Crawbell's pickup and CrawbellInstalled, as the Map's mark). */
const HELD = {
  'plasmium-gland': { had: ['held', 'Plasmium Gland'] },
  materium: { had: ['any', ['held', 'Materium'], ['flag', 'ConstructedMaterium']] },
  crawbell: { had: ['any', ['held', 'Crawbell'], ['flag', 'CrawbellInstalled'], ['bool', 'Room_CrowCourt_02', 'Collectable Item Pickup Crawbell']] },
  'simple-key': { of: [['flag', 'PurchasedBonebottomFaithToken'], ['flag', 'CollectedDustCageKey'], ['flag', 'MerchantEnclaveSimpleKey'],
    ['bool', 'Bellshrine_Coral', 'Collectable Item Pickup']] },
  'slab-keys': { of: [['flag', 'HasSlabKeyA'], ['flag', 'HasSlabKeyB'], ['flag', 'HasSlabKeyC']] },
  'white-key': { had: ['any', ['held', 'Ward Key'], ['flag', 'collectedWardKey'], ['flag', 'MerchantEnclaveWardKey']] },
  'surgeons-key': { had: ['any', ['held', 'Ward Boss Key'], ['flag', 'collectedWardBossKey']] },
  'architects-key': { had: ['any', ['held', 'Architect Key'], ['flag', 'PurchasedArchitectKey']] },
  'diving-bell-key': { had: ['any', ['held', 'Dock Key'], ['flag', 'BallowGivenKey']] },
  'bellhome-key': { had: ['any', ['held', 'Belltown House Key'], ['flag', 'BelltownGreeterHouseFullDlg'], ['flag', 'BelltownHouseUnlocked']] },
  'craw-summons': { had: ['any', ['held', 'Craw Summons'], ['flag', 'OpenedCrowSummonsDoor']] },
  // Sea of Sorrow's, as the Map's marks (tools/gen-spots.js SEA_EXTRAS): held, picked up or given.
  'researchers-key': { had: ['any', ['held', 'Bay Island Lab Key'], ['bool', 'Bay_Island_Lab', 'Collectable Item Pickup']] },
  'brig-key': { had: ['any', ['held', 'Fort Cell Key'], ['flag', 'collectedFortCellKey']] },
  'bedchamber-key': { had: ['any', ['held', 'Mansion Bedroom Key'], ['flag', 'BayMansionAttendantGaveKey']] },
};
for (const id of Object.keys(HELD)) if (!ITEMS.some(([x]) => x === id)) fail(`HELD names ${id}, which ITEMS doesn't list`);
/* Their description, the inventory's: INV_DESC_ for INV_NAME_; the Crafting Kit has none of its
   own, and shares the Tool Pouch's pane text (INV_DESC_POUCHANDTOOLKIT); the Journal has none.
   The Silkeater's is two of the game's texts, what it is and what it does, read as one paragraph. */
const ITEM_DESC = { 'crafting-kit': 'INV_DESC_POUCHANDTOOLKIT', silkeater: 'INV_DESC_SILK_GRUB+INV_DESC_SILK_GRUB_FUNCTION' };
// Every item but the Journal has its text (a key renamed in a patch stops the run).
const NO_DESC = ['hunters-journal'];
// How many can be held, from the item's wiki infobox ("max = 10").
const ITEM_MAX = { silkeater: 'Silkeater' };
const maxOf = (id) => {
  if (!ITEM_MAX[id]) return undefined;
  const m = /\|\s*max\s*=\s*(\d+)/.exec(W.page(ITEM_MAX[id]));
  if (!m) fail(`${ITEM_MAX[id]}: no max in its infobox`);
  return Number(m[1]);
};
const buildItems = () => ITEMS.map(([id, key, art]) => {
  const desc = (ITEM_DESC[id] ? text(ITEM_DESC[id], true) : text(key.replace('INV_NAME_', 'INV_DESC_'), true)) || undefined;
  if (!desc && !NO_DESC.includes(id)) fail(`the item ${id} has no description (${key})`);
  const h = HELD[id] || {};
  return { id, key, name: text(key), desc, art, max: h.of ? h.of.length : maxOf(id), had: h.had, of: h.of };
});

/* The Shell Shards' capacity, read from the Tool Pouch & Crafting Kit page's sentence ("a capacity
   of 400, up to 800", "by 100"); it fails if the wiki rewords it. */
const SHELLS = (() => {
  const t = W.page('Tool Pouch & Crafting Kit');
  const m = /increase the maximum capacity of \[\[Shell Shards\]\] by \{\{S\|(\d+)\}\}, starting with a capacity of \{\{S\|(\d+)\}\}, up to a maximum of \{\{S\|(\d+)\}\}/.exec(t);
  if (!m) fail("the Tool Pouch page's Shell Shards capacity sentence changed");
  const [per, base, max] = m.slice(1).map(Number);
  if (base + 4 * per !== max) fail(`Shell Shards capacity: ${base} + 4 × ${per} is not ${max}`);
  return { base, perPouch: per };
})();

/* Hornet's numbers (design/00-study.md §1, §2.6, from the wiki's Mask Shard, Spool Fragment,
   Silk, Bind and Tool Pouch & Crafting Kit pages). */
const HORNET = {
  masks: { base: 5, shards: 20, perMask: 4 },                  // 5 → 10
  silk: { base: 9, fragments: 18, perSpool: 2, extender: 3, bind: 9, skill: 4 },   // 9 → 18, 21 with the Spool Extender
  bind: { heals: 3, seconds: 1.37 },
  kit: { levels: 4, boost: 0.6 },                              // +60% per level, rounded before anything else
  pouch: { levels: 4 },
  shells: SHELLS,                                              // the Shell Shards' capacity: base + perPouch × Pouch level
};

(async () => {
  N = await names();
  const tools = buildTools(damageRows('=== Tools ==='));
  const skills = buildSkills(damageRows('=== Silk Skills ==='));
  const crests = buildCrests(damageRows('=== Needle Strike ==='));
  const parts = [
    ['NEEDLES', buildNeedles()],
    ['CRESTS', crests],
    ['OTHER_CRESTS', OTHER_CRESTS],
    ['VESTICREST', buildVesticrest()],
    ['TOOLS', tools],
    ['SKILLS', skills],
    ['ARTS', buildArts()],
    ['MODIFIERS', buildModifiers()],
    ['ITEMS', buildItems()],
    ['HORNET', HORNET],
  ];
  const header = `js/data.js — Hornet's side of the game: the Needle, the Crests, the Tools, the Silk Skills
   and the other abilities, the damage modifiers and the items.
   GENERATED by tools/gen-data.js from kb/data/raw/ (hollowknight.wiki, fetched with npm run kb)
   and the game's text (patch 1.0.30000): not edited by hand. Change the generator and run npm run data.

     name, desc   { es, en } from the game's text; key = its key in the dump (CLAUDE.md, "Translations").
     hits         per level (0..4), a list of [damage, times]: "4+2+1" is [[4,1],[2,1],[1,1]], a Cogwork
                  Wheel is [[2,7]]. Damage per hit before the enemy's modifier and Hornet's (1 + Σ);
                  each hit is rounded on its own, half to even (the wiki's damage page).
     scale        which level applies, to the attack and to the enemy's modifier: 'kit' (the Crafting
                  Kit, for Tools) or 'needle' (the Needle, for Strikes, Silk Skills, Voltvessels'
                  spear and Flintslate's burn).
     bonus        bonus damage: ignores every modifier (Flintslate's burn, Pollip Pouch's venom).
     roundDown    the follow-up hits round down (Threefold Pin, the Twelfth Architect's Silkshot).
     ammo         per Tool Pouch level (0..4); null = no limit. refill: shards per use at a bench,
                  rosaries per shot, reserve = a reserve is spent first.
     variant      an attack that is one of a Tool's variants (Silkshot's three: a game holds one, the
                  others are never had), with its own desc, ammo and refill; the Tool's own are the
                  first variant's.
     slots        a Crest's [open, locked] per colour; locked ones open with Memory Lockets.
     strike       the Crest's Needle Strike; minHits = the Witch's hits when not all land.
     attacks      a Crest's slashes when they aren't one hit at 1x the Needle (the Architect's
                  drills, the Witch's whip): { slash, down, run }, each hits [×Needle, times],
                  charged (held) and onHit (only when it lands); read from the Crest's page.
     MODIFIERS    add = into (1 + Σ), mul = after it; to = 'needle' or 'skill'; strike: only a
                  Needle Strike's.
     ITEMS        art: the folder of its picture when not items/; max: how many can be held or had;
                  had / of: how a save says it was had, one check or one per piece (js/savefile.js).`;
  const size = write(OUT, header, 'data', parts);
  console.log(`js/data.js: ${crests.length} Crests, ${tools.length} Tools, ${skills.length} Silk Skills (${(size / 1024).toFixed(1)} KB)`);
})().catch((e) => { console.error(e.message); process.exitCode = 1; });
