#!/usr/bin/env node
/* tools/check-pack.js — the site against the game, on a folder of real saves.
     npm run check-pack -- <folder>
   Every save under it, at any depth (user#.dat, user#_<patch>.dat and the restore points,
   restoreData#.dat), is read as the site reads it (js/savefile.js → game()), and what the site
   counts is set against what the game itself saved:
     completion  js/completion.js vs playerData.completionPercentage (must match: exit code 1 if not)
     pieces      the pieces js/collectibles.js finds one by one vs the game's own counters: the
                 Mask Shards (4 per whole mask plus heartPieces), the Spool Fragments (2 per
                 whole spool plus silkSpoolParts), the Needle, Tool Pouch and Crafting Kit
                 upgrades and the Silk Hearts (must match: exit code 1 if not)
     build       what Hornet wears (savefile's buildOf) fits her Crest's slots with the
                 Vesticrest's, as js/engine.js counts them (must: exit code 1 if not)
     gauntlets   the enemy gauntlets cleared (js/gauntlets.js's done), never fewer in a later save
                 of the same game (its folder and profileID, by playTime) than in an earlier one
                 (must: exit code 1 if not)
     journal     once Nuu has given the Hunter's Memento (nuuMementoAwarded), the required
                 entries of the base game complete by their kills are all 230, or 231 in Steel Soul
                 (must: exit code 1 if not)
     acts        the road to the next Act (js/acts.js) against the Act the save is in: an Act 2 or
                 3 save has beaten the Last Judge or the Phantom; a save where the Caretaker has
                 offered Silk and Soul meets the game's group Soul Snare (js/quests.js); an Act 3
                 save has every step of the road to Act 3 done but the last, Grand Mother Silk;
                 and in a later save of the same game no step of either road is undone (must:
                 exit code 1 if not). The road's steps done and the step it's on are printed per save.
                 And nothing the Progress tab files under an Act (js/collectibles.js: the Tools,
                 Crests, skills, abilities and Everbloom of WHERE, every piece and every wish) is
                 held in a save of an earlier Act (must: exit code 1 if not).
     achievements  the game's achievements each save has earned (js/feats.js), printed per save;
                 with the folder's shared.dat (the account's, where the game writes them), every
                 achievement it has is earned in at least one save under the folder (must: exit
                 code 1 if not), and one earned in a save but missing from it is named (a warning:
                 shared.dat lacks what Steam already had, or the save is another account's).
   On Linux the game's folder is ~/.config/unity3d/Team Cherry/Hollow Knight Silksong/<id>/.
   The saves stay where they are: they're somebody's games and don't go in the repo. */
'use strict';
const fs = require('fs');
const path = require('path');
const CO = require('../js/collectibles.js');
const F = require('../js/savefile.js');
const CP = require('../js/completion.js');
const E = require('../js/engine.js');
require('../js/journal.js');
const A = require('../js/acts.js');
const FE = require('../js/feats.js');
const ACH = require('../js/achievements.js').LIST.map((a) => a.key);

const root = process.argv[2];
if (!root || !fs.existsSync(root)) {
  console.error('usage: npm run check-pack -- <folder with Silksong saves>');
  process.exit(2);
}

const SAVE = /^(user\d+(_[\d.]+)?|(NODEL)?restoreData\d+)\.dat$/;
function saves(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...saves(p));
    else if (SAVE.test(e.name)) out.push(p);
  }
  return out;
}
const files = saves(root).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));

function pieceDiffs(pd, g) {
  const n = (kind) => g.pieces.filter((i) => CO.PIECES[i][0] === kind).length;
  const want = {
    'mask-shard': 4 * g.masks + (Number(pd.heartPieces) || 0),
    'spool-fragment': 2 * g.spools + (Number(pd.silkSpoolParts) || 0),
    needle: g.needle, 'tool-pouch': g.pouch, 'crafting-kit': g.kit, 'silk-heart': g.hearts,
  };
  return Object.entries(want).filter(([k, v]) => n(k) !== v).map(([k, v]) => `${k} ${n(k)}≠${v}`);
}

/* What a game holds that its Act shouldn't have yet: [what, its Act]. */
function early(g) {
  const out = [];
  for (const k of ['tools', 'crests', 'skills', 'arts']) {
    for (const [id, w] of Object.entries(CO.WHERE[k])) if (w[0] > g.act && (g[k] || []).includes(id)) out.push([`${k} ${id}`, w[0]]);
  }
  if (g.everbloom && CO.WHERE.everbloom[0] > g.act) out.push(['everbloom', CO.WHERE.everbloom[0]]);
  for (const i of g.pieces) if (CO.PIECES[i][1] > g.act) out.push([`${CO.PIECES[i][0]} ${i}`, CO.PIECES[i][1]]);
  for (const i of g.wishes) if (CO.WISHES[i][1] > g.act) out.push([`wish ${CO.WISHES[i][4].en}`, CO.WISHES[i][1]]);
  return out;
}

let bad = 0, badP = 0, unreadable = 0;
const earned = new Set();   // the achievements some save under the folder has earned
const cleared = new Map();   // game → [[playTime, Set of gauntlets, file]]
const roads = new Map();     // game → [[playTime, Set of road steps done (both roads, as if from Act 1 and 2), file]]
for (const file of files) {
  const name = path.relative(root, file);
  const r = F.read(fs.readFileSync(file));
  if (!r.ok) { unreadable++; console.log(`??  ${name}: ${r.error}`); continue; }
  const g = F.game(r.pd, r.sd);
  const c = CP.count(g);
  const game = Math.round(Number(r.pd.completionPercentage) || 0);
  const ok = c.total === game;
  const pd = pieceDiffs(r.pd, g);
  if (r.pd.nuuMementoAwarded === true) {
    // What Nuu asked for when she gave it: a game that has it from before 1.1 keeps it without Sea of Sorrow's entries.
    const before = { steel: F.meta(r.pd).steel, version: '1.0' };
    const done = CP.bookDone(g.journal, before), need = CP.bookNeed(before);
    if (done !== need) pd.push(`journal ${done}≠${need} with the Memento`);
  }
  const road = A.next(g);
  const stepOn = road ? road.steps.find((s) => !s.ok && !s.bypassed) : null;
  const r2 = A.next({ ...g, act: 1 });
  const met = new Set([...r2.steps.filter((s) => s.ok || s.bypassed).map((s) => '2:' + s.id), ...r2.alt.filter((w) => w.ok).map((w) => '2:' + w.id),
    ...A.next({ ...g, act: 2 }).steps.filter((s) => s.ok).map((s) => '3:' + s.id)]);
  if (g.act >= 2 && !r2.steps.find((s) => s.id === 'grand-gate').ok && !r2.alt.some((w) => w.ok)) pd.push('acts: Act 2 without the Last Judge or the Phantom');
  if (g.snareOffered && !A.group('Soul Snare', g).ok) pd.push('acts: Silk and Soul offered without the group Soul Snare');
  if (g.act === 3) {
    const left = A.next({ ...g, act: 2 }).steps.filter((s) => !s.ok && s.id !== 'silk').map((s) => s.id);
    if (left.length) pd.push('acts: Act 3 with the road not done: ' + left.join(', '));
  }
  for (const [what, act] of early(g)) pd.push(`acts: ${what} (Act ${act}) held in Act ${g.act}`);
  if (g.build.crest) {
    const sl = E.compute(g.build).slots;
    for (const c of ['red', 'blue', 'yellow']) if (sl[c].over) pd.push(`build ${c} +${sl[c].over}`);
  }
  const key = path.dirname(path.relative(root, file)).split(path.sep)[0] + '#' + r.pd.profileID;
  (cleared.get(key) || cleared.set(key, []).get(key)).push([Number(r.pd.playTime) || 0, new Set(g.gauntlets), name]);
  (roads.get(key) || roads.set(key, []).get(key)).push([Number(r.pd.playTime) || 0, met, name]);
  const feats = FE.state(g, F.meta(r.pd)), got = ACH.filter((k) => feats[k].got);
  for (const k of got) earned.add(k);
  if (!ok) bad++;
  if (pd.length) badP++;
  const parts = ok ? '' : '  ' + c.categories.map((k) => `${k.id} ${k.got}/${k.max}`).join(', ');
  const at = r.restore ? `  (${r.restore.date} ${r.restore.event})` : '';
  console.log(`${ok ? 'ok' : 'XX'}  ${String(c.total).padStart(3)}% (game ${String(game).padStart(3)}%)  act ${g.act} ${road ? `(${road.done}/${road.total} ${stepOn ? stepOn.id : '-'})`.padEnd(18) : ''.padEnd(18)}  gauntlets ${String(g.gauntlets.length).padStart(2)}  `
    + `ach ${String(got.length).padStart(2)}/${ACH.length}  ${name}  v${r.pd.version || '?'}${F.meta(r.pd).steel ? ' Steel Soul' : ''}${at}${parts}${pd.length ? '  pieces: ' + pd.join(', ') : ''}`);
}
let lost = 0;
for (const list of roads.values()) {
  list.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < list.length; i++) {
    const undone = [...list[i - 1][1]].filter((id) => !list[i][1].has(id));
    if (undone.length) { lost++; console.log(`XX  ${list[i][2]}: road steps done before and not now: ${undone.join(', ')}`); }
  }
}
for (const list of cleared.values()) {
  list.sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < list.length; i++) {
    const gone = [...list[i - 1][1]].filter((id) => !list[i][1].has(id));
    if (gone.length) { lost++; console.log(`XX  ${list[i][2]}: gauntlets cleared before and not now: ${gone.join(', ')}`); }
  }
}
// The account's achievements (shared.dat, beside the profiles) against what the saves earned.
let unearned = 0;
const sharedFile = path.join(root, 'shared.dat');
if (fs.existsSync(sharedFile)) {
  const sh = F.readShared(fs.readFileSync(sharedFile));
  if (!sh.ok) { unreadable++; console.log(`??  shared.dat: ${sh.error}`); } else {
    const has = new Set(sh.keys.filter((k) => ACH.includes(k)));
    const never = [...has].filter((k) => !earned.has(k)), extra = [...earned].filter((k) => !has.has(k));
    unearned = never.length;
    console.log(`\nshared.dat: ${has.size}/${ACH.length} achievements, ${earned.size} earned in the saves`);
    if (never.length) console.log(`XX  in shared.dat and earned in no save: ${never.join(', ')}`);
    if (extra.length) console.log(`!!  earned in a save and not in shared.dat (Steam had it already, or another account's save): ${extra.join(', ')}`);
  }
}
console.log(`\n${files.length} saves · completion: ${files.length - bad - unreadable} match, ${bad} differ`
  + ` · pieces: ${badP} differ · gauntlets or road steps: ${lost} lost · ${unreadable} unreadable · achievements: ${unearned} in shared.dat and no save`);
process.exit(bad || badP || lost || unreadable || unearned ? 1 : 0);
