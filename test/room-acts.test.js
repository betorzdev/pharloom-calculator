/* test/room-acts.test.js: each room's first Act (js/spots.js ROOM_ACT, tools/gen-spots.js ACT2_DOORS),
   which the Map's Act filter gives the marks with no Act of their own (design/03-redesign.md, step 6,
   the Act filter). The Citadel and what the Clawline or the Faydown Cloak opens are Act 2's, what
   only Act 3 has Act 3's, the rest Act 1's; and no thing's own Act is earlier than its room's. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');

require('../js/data.js');
require('../js/map.js');
const G = require('../js/graph.js');
const CO = require('../js/collectibles.js');
require('../js/gauntlets.js');
const SP = require('../js/spots.js');
const R = require('../js/rooms.js');
const GA = globalThis.SS.gauntlets;

const low = (s) => String(s).toLowerCase();
const roomAct = (scene) => SP.ROOM_ACT[low(scene)] || SP.ROOM_ACT[low((R.roomOf(scene) || {}).scene)] || 1;
const scenes = [...new Set(Object.entries(G).flatMap(([a, bs]) => [a, ...bs]))];

test('ROOM_ACT says 2 or 3, of rooms the doors know or the map\'s Act 3 pieces; AREA_ACT of areas all that late', () => {
  const known = new Set(scenes.map(low));
  for (const [s, v] of Object.entries(SP.ROOM_ACT)) {
    assert.ok(v === 2 || v === 3, s);
    // A part of a room, or a memory, the doors don't know is there only for Act 3's.
    assert.ok(known.has(s) || v === 3, s);
  }
  for (const [a, v] of Object.entries(SP.AREA_ACT)) for (const s of scenes) if (R.areaOf(s) === a) assert.ok(roomAct(s) >= v, `${s} in ${a}`);
});

test('the Citadel and what an ability of Act 2 opens are Act 2; the Abyss and Verdania Act 3; the first room Act 1', () => {
  // The wiki's seven areas of the Citadel but the Grand Gate (its gate room is Act 1's), the Underworks,
  // the Songclave and the Cradle; Mount Fay and the Sands of Karak (the Clawline), Wisp Thicket (the
  // Faydown Cloak), the Putrified Ducts (from the Memorium).
  const two = ['HALLS', 'COGWORK_CORE', 'HANG', 'ARBORIUM', 'LIBRARY', 'WARD', 'UNDERSTORE', 'ENCLAVE', 'CRADLE', 'MOUNTAIN', 'CORAL_RIVER', 'WISP', 'AQUEDUCTS'];
  for (const s of scenes) {
    const a = R.areaOf(s);
    if (two.includes(a)) assert.ok(roomAct(s) >= 2, `${s} (${a}) is Act ${roomAct(s)}`);
    if (['ABYSS', 'GROVE'].includes(a)) assert.equal(roomAct(s), 3, s);
  }
  for (const s of ['Tut_01', 'Bonetown', 'Coral_10', 'Coral_Judge_Arena', 'Belltown', 'Slab_16', 'Organ_01', 'Greymoor_06', 'Peak_01']) assert.equal(roomAct(s), 1, s);
  for (const s of ['Song_19_entrance', 'Library_12', 'Peak_02', 'Coral_25', 'Wisp_04', 'Aqueduct_04']) assert.equal(roomAct(s), 2, s);
  for (const s of ['Cradle_03_Destroyed', 'Abandoned_town', 'Abyss_05']) assert.equal(roomAct(s), 3, s);
});

test('no thing\'s own Act is earlier than its room\'s', () => {
  const check = (what, act, scene) => { if (act && scene) assert.ok(act >= roomAct(scene), `${what} is Act ${act} in ${scene}, a room of Act ${roomAct(scene)}`); };
  CO.PIECES.forEach((p, i) => check(`piece ${i} ${p[0]}`, p[1], SP.AT.pieces[i]));
  for (const cat of ['tools', 'crests', 'skills', 'arts']) for (const [id, w] of Object.entries(CO.WHERE[cat])) check(`${cat} ${id}`, w[0], SP.AT[cat][id]);
  for (const [foe, scene, , act] of SP.BOSSES) check(`boss ${foe}`, act, scene);
  for (const g of GA.GAUNTLETS) check(`gauntlet ${g.id}`, g.act, g.scene);
  SP.EXTRAS.forEach((x, i) => check(`extra:${i} ${x[0]}`, x[1], x[3]));
});

/* Issue #343: Brightvein's marks showed in Act 2 and asked the Clawline. What only the Silk Soar (or
   another gate of tools/room-gates.js) opens is its Act's, and each mark in it says what it asks. */
const { GATES, roomNeeds, doors, roomOfPart } = require('../tools/room-gates.js');
const { markKeys } = require('../tools/mark-keys.js');
const RQ = require('../js/requires.js');

test('the rooms past a door of Act 3 are Act 3, and the one before it is not', () => {
  for (const s of ['Peak_06b', 'Peak_06', 'Ant_09', 'Bone_East_18', 'Bone_East_24', 'Bone_East_27_top', 'Sprintmaster_Cave', 'Ant_Queen',
    'Under_27', 'Shellwood_22', 'Coral_39', 'Tut_04', 'Tut_05', 'Room_CrowCourt_02', 'Room_Diving_Bell', 'Bone_10_act3_bench']) assert.equal(roomAct(s), 3, s);
  for (const s of ['Peak_05e', 'Under_01', 'Coral_23', 'Peak_Mask_Maker', 'Coral_27', 'Bone_East_LavaChallenge', 'Dust_Chef', 'Dock_15', 'Slab_12', 'Slab_19b', 'Slab_16b']) assert.equal(roomAct(s), 2, s);
  for (const s of ['Ant_05c', 'Bone_East_11', 'Tut_03', 'Room_CrowCourt', 'Dock_03c', 'Slab_03']) assert.equal(roomAct(s), 1, s);
  for (const [a, b, act, needs] of GATES) if (needs.includes('art:silk-soar')) assert.equal(act, 3, `${a} ↔ ${b}`);
});

test('what asks the Silk Soar with nothing else in its place asks Act 3, and every mark past its door asks it', () => {
  const asks = (key, scene) => [...(RQ.AREAS[scene && R.areaOf(scene)] || []), ...(RQ.MARKS[key] || [])];
  const soar = (r) => r.to === 'arts:silk-soar' && !r.alt, act3 = (r) => r.kind === 'act' && r.name.key === 'ACT_3_SUPER';
  const needs = roomNeeds(G), adj = doors(G);
  let n = 0;
  for (const [key, m] of markKeys()) {
    const list = asks(key, m.scene);
    if (list.some(soar)) assert.ok(list.some(act3), `${key} asks the Silk Soar and not Act 3`);
    // And the Act of a room past a door of the table, as the Map's filter has it (the Skull Cave is drawn in another's).
    // A wish's own place leaves it to its wish.
    if (!key.startsWith('task:') && m.scene && needs[roomOfPart(m.scene, adj)]) assert.ok(list.some((r) => r.kind === 'act' && Number(r.name.key.slice(4, 5)) >= roomAct(m.scene)), `${key} doesn't say Act ${roomAct(m.scene)}`);
    if (m.scene && (needs[roomOfPart(m.scene, adj)] || []).includes('art:silk-soar')) { n++; assert.ok(list.some(soar), `${key} is past a Silk Soar door`); }
  }
  assert.ok(n > 40, `${n} marks past a Silk Soar door`);
});
