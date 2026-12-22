/* tools/room-gates.js: the doors only something later than Act 1 opens, one table for the two
   generators that need it: tools/gen-spots.js works out each room's first Act with it (ROOM_ACT,
   the Map's Act filter) and tools/gen-requires.js what a mark's room asks (its card's «needed»).
   A mark with no Act or requirement of its own (a cache, a wall, a lever, a hidden corner, a bench)
   takes its room's: before this table Brightvein's said Act 2 and the Clawline (issue #343).

   GATES: [one side, the other, the Act, what it asks (tools/gen-requires.js refs), why]. Every way
   into a place has its row, a shortcut opened from within too. Only what has a source: the wiki's
   page, checked against the author's 94 saves (22-Dec-2026: none had entered a room past a Silk Soar
   door without it, with 13 to 43 of them in the room before). The Silk Soar is Act 3's, so whatever
   can't be had without it is too: gen-spots stops on a row that says otherwise. */
'use strict';
const SOAR = ['art:silk-soar'];

const GATES = [
  // Brightvein.
  ['Peak_05e', 'Peak_06b', 3, SOAR, 'Mount_Fay.wiki, Brightvein: «then using Silk Soar on a rock floating in the water»'],
  // The upper Far Fields: Karmelita, Sprintmaster Swift, Gurr. The other three open from within.
  ['Ant_05c', 'Ant_09', 3, SOAR, 'Far_Fields.wiki: «requires using the Silk Soar in the Hunter\'s March statue room»'],
  ['Bone_East_11', 'Ant_09', 3, SOAR, 'the same place, from below'],
  ['Bone_East_11', 'Bone_East_24', 3, SOAR, 'the same place, from below'],
  ['Bone_East_10', 'Bone_East_18c', 3, SOAR, 'the same place: its shortcut'],
  // Nyleth's shrine, up the Grand Gate's lift shaft.
  ['Under_01', 'Under_27', 3, SOAR, 'Grand_Gate.wiki: «After obtaining the Silk Soar, the lift shaft allows passage to a shrine»'],
  ['Coral_23', 'Coral_39', 3, SOAR, 'Watcher_at_the_Edge.wiki: «can only be accessed in Act 3 after obtaining the Silk Soar»'],
  // The Ruined Chapel's closed part, and the Shaman Crest's cave above it.
  ['Tut_03', 'Tut_04', 3, [], 'Moss_Grotto.wiki, Act 3: the Snail Shamans «take refuge in a previously closed area»'],
  ['Tut_04', 'Tut_05', 3, SOAR, 'Shaman_Crest.wiki: «use Silk Soar to access a hidden area above»'],
  ['Room_CrowCourt', 'Room_CrowCourt_02', 3, ['key:craw-summons'], 'Craw_Summons.wiki: it «is used to unlock the door», and is had in Act 3'],
  ['Dock_12', 'Room_Diving_Bell', 3, ['key:diving-bell'], 'Diving_Bell.wiki: «It can only be accessed in Act 3»'],

  ['Bone_East_14b', 'Bone_East_LavaChallenge', 2, ['art:clawline'], 'Far_Fields.wiki, Skull Cave: «The Clawline ability is needed to grasp the hooks that lead to the entrance»'],
  ['Dust_03', 'Dust_Chef', 2, ['art:faydown-cloak'], 'Disgraced_Chef_Lugoli.wiki: «a kitchen arena only accessible with Faydown Cloak»'],
  ['Dust_04', 'Dust_Chef', 2, ['art:faydown-cloak'], 'the same'],
  // The lowest Docks, the Forebrothers' and the diving bell's.
  ['Dock_10', 'Dock_15', 2, ['art:clawline'], 'Forebrothers_Signis_&_Gron.wiki: «a locked door that can only be opened by hanging on the nearby Clawline hook»'],
  ['Dock_02', 'Dock_09', 2, ['art:clawline'], 'the same: the way out of their arena'],
  ['Slab_03', 'Slab_12', 2, ['key:apostate'], 'its only door: the Weaver Effigy\'s in it (tools/gen-requires.js HAND extra:6)'],
  ['Slab_03', 'Slab_19b', 2, ['key:apostate'], 'The_Slab.wiki: the key «opens the door to a room that has hidden tunnels leading to the First Sinner\'s cell»'],
  ['Slab_16', 'Slab_16b', 2, ['took:Broodmother Hunt'], 'Broodmother.wiki: «The passage entrance only opens after accepting The Wailing Mother»'],
];

const low = (s) => String(s || '').toLowerCase();

/* The game's doors both ways (js/graph.js), scenes in lower case. */
function doors(graph) {
  const adj = new Map();
  const link = (a, b) => { if (!adj.has(a)) adj.set(a, new Set()); adj.get(a).add(b); };
  for (const [a, bs] of Object.entries(graph)) for (const b of bs) { link(low(a), low(b)); link(low(b), low(a)); }
  return adj;
}

/* The rooms the doors reach from the game's first, going through none of these rows. */
function reached(adj, rows, out = () => false) {
  const shut = new Set(rows.flatMap(([a, b]) => [low(a) + '|' + low(b), low(b) + '|' + low(a)]));
  const seen = new Set(['tut_01']), todo = ['tut_01'];
  while (todo.length) {
    const n = todo.pop();
    for (const m of adj.get(n) || []) if (!seen.has(m) && !shut.has(n + '|' + m) && !out(m)) { seen.add(m); todo.push(m); }
  }
  return seen;
}

/* What each room asks: a ref for every room its rows shut off (scene in lower case → [ref]). */
function roomNeeds(graph) {
  const adj = doors(graph), all = reached(adj, []), needs = {};
  for (const ref of new Set(GATES.flatMap((g) => g[3]))) {
    const open = reached(adj, GATES.filter((g) => g[3].includes(ref)));
    for (const s of all) if (!open.has(s)) (needs[s] = needs[s] || []).push(ref);
  }
  return needs;
}

/* A part of a room the map has as a scene of its own (Bone_East_27_top, a bench's Peak_07_bench) and
   the doors don't know: the room it's part of, by its name; else the scene itself. */
function roomOfPart(scene, adj) {
  let s = low(scene);
  while (!adj.has(s) && s.includes('_')) s = s.slice(0, s.lastIndexOf('_'));
  return adj.has(s) ? s : low(scene);
}

module.exports = { GATES, doors, reached, roomNeeds, roomOfPart };
