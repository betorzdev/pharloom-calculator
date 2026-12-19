/* tools/gating.js: kb/data/game/gating.json (tools/extract-gating.py), for the generators that read
   it (tools/gen-gauntlets.js, tools/gen-spots.js), and the check that it and kb/data/game/pickups.json
   (tools/extract-pickups.py) were read from the same patch of the game. A patch moves things in both
   files at once: npm run data stops until both extractors have run on it (kb/README.md), rather
   than join one patch's checks to another's places. Each extractor writes the game's own version
   ("1.0.30000", its PlayerSettings) as `patch`. npm run data runs this file first, so it stops
   before any generator reads either file; each generator that reads gating.json checks again. */
'use strict';
const fs = require('fs');
const path = require('path');

/* What a scan of the components can't tell, read by hand in the scenes and the game's code on
   13-Dec-2026 and checked against 96 saves (none has one of NEVER true), by "Scene|ID":
     NEVER      what nothing in the game gives: out of the Map
     OPENED_BY  a thing another saved one takes away without setting its bool: it's done with it
     NORMAL     what can be reached before Act 3 only, though it stays in its scene after
     REMOVED_BY the playerData bool that switches it off by a TestGameObjectActivator, where that means done
     STOLEN     the same, where it means gone: what it was is taken by someone (more.lost, tools/gen-spots.js) */
const NEVER = {
  'Shellwood_11|Shell Shard Fossil Tiny Bumpy': 'in a shaft with no way in, 24 units of rock from any open ground',
  'Shellwood_11|Shell Shard Fossil Tiny Bumpy (1)': 'in the same shaft',
  'Shellwood_11|Shell Shard Fossil Tiny Bumpy (2)': 'in the same shaft',
  'Shellwood_11|Shell Shard Fossil Mid': 'in the same shaft',
  'Shellwood_11|Shell Shard Fossil Tiny Egg': 'in the same shaft',
  'Mosstown_02|Bone Lever 2': 'switched off in its scene, with no gate of its own',
  'Coral_28|Coral_gate_large': 'nothing in the scene opens it: shut in the 39 saves that entered it',
  'Coral_28|Coral_gate_large (1)': 'nothing in the scene opens it',
  'Coral_23|Breakable Wall': "its script (breakable_wall_v2) is switched off in the scene and nothing switches it on: four hits and nothing, tried in the game by Albert (14-Dec-2026); whole in the 69 saves that entered it. The only mark so, of every scene's",
  'Slab_03|door_slabCaged': 'the cage Hornet is shut in when a Wardenfly takes her, not a way: never again once she has the Faydown Cloak',
  'Library_02|Collectable Item Pickup': "the Acolytes' arena never lays it: its «Drop Reward - deprecated» waits for an event nobody sends, and the arena is off once won (no save that won it has the pickup)",
  // Hidden corners' covers (a flood fill of each room from its doors, with everything that breaks or opens, open).
  'Aqueduct_08|Remasker New (1)': 'in the rock over the roof',
  'Coral_28|Remasker New Sharp Ultra': 'in the rock at the top right',
  'Library_11b|Secret Mask New': 'in the rock, nothing near it',
  'Shadow_19|Remasker New Sharp': 'in the rock past the left wall',
  'Song_01|Remasker New': 'over a cell cut in the rock, with no way in',
  'Weave_02|Remasker New': 'in the rock over the roof',
  'Weave_04|Remasker New Sharp': 'in the rock over the roof',
  'Dust_06|Remasker New': 'under the maggoted water Hornet only floats on',
  'Ward_03|Remasker New': 'its collider is off, with nothing that switches it on',
  'Dock_12|Remasker New Sharp Ultra': 'over a trapdoor that only opens with the cover gone (BallowMovedToDivingBell)',
  'Belltown_06|Remasker New Sharp Ultra': 'an attic shut on all sides but its door, to Belltown_Room_Fisher, a room the game doesn\'t have',
  'Clover_10_web|Remasker New Sharp Ultra': 'in the rock over the right wall',
  /* 19-Dec-2026, from two players' reports (the High Halls' bank corner never done): the pocket under the
     corridor's hatch at the bank's left end. The hatch (Pipe_Vent_Hatch, a Trapdoor) opens only from below:
     its «Lever Top», the one struck from above, is switched off in the scene and nothing switches it on;
     the pocket's two ends are pipe ends (pipe_vent_end (3) and (4), solid, only a TinkEffect). Unset in the
     39 saves that entered the bank, the other four covers set in all of them. */
  'Hang_06_bank|Remasker New Sharp (2)': 'under a hatch that opens only from below, in a pocket two pipe ends shut',
  // Only there in the flight off the Dauntilus, once (its planks and fossils are left out too), off the way out.
  'Bay_Ship_01|Remasker New Sharp Ultra (3)': 'the flight off the Dauntilus',
  'Bay_Ship_02|Remasker New Sharp Ultra': 'the flight off the Dauntilus',
  'Bay_Ship_02|Remasker New Sharp Ultra (1)': 'the flight off the Dauntilus',
  'Bay_Ship_02|Remasker New Sharp Ultra (2)': 'the flight off the Dauntilus',
};
const OPENED_BY = {
  'Bone_East_20|explode_wall_norck': ['DropBomb Rock'],   // its «Break Floor»
  'Shellwood_11|Remasker New Twig Wall': ['Shellwood Twig Wall start', 'Shellwood Twig Wall top'],   // their «Attached Object»
  'Coral_44|Secret Mask New Sharp Ultra': ['Coral Crust Wall Mid', 'Coral Crust Wall Mid (1)'],   // their «Event Receiver», BROKEN
  // Switched off by the vent's door (its Gate's onOpened), which that lever opens.
  'Ward_01|Remasker New - Left': ['Understore Lever L Main'],
  'Ward_01|Remasker New - Right': ['Understore Lever L Main'],
  'Ward_01|Remasker New - Centre': ['Understore Lever L Main'],
  // In the floor the arena drops as its fight ends («Crumble Gate»): its «End Scene» switches the whole
  // floor off from then on, and the next visit saves the cover as never lifted.
  'Bone_01|Remasker New': ['Battle Scene'],
  // Parts of what breaks: gone with it.
  'Peak_04d|Remasker New Sharp Ultra': ['junk_pile_break_peak'],
  'Peak_07|Remasker New Sharp Ultra': ['sack_multi_breakable (2)'],
  'Slab_22|Remasker New': ['Collapser Small (2)'],
  'Under_27|Remasker New Sharp Ultra': ['Fall_platform_barrel'],
};
// Slab_03's rubbish, the corner it hid uncovered with it («Cage Rubbish_Before» off).
const REMOVED_BY = { 'Slab_03|Secret Mask New': ['slab_03_rubbishCleared'], 'Slab_03|One Way Wall (1)': ['slab_03_rubbishCleared'] };
/* The High Halls' bank once its vault has been opened and the game saved far from it: «Thieves Not
   Here» goes whole, what was left in it with it (wiki High Halls: "All remaining Rosaries there,
   including the Pale Rosary Necklace, disappear"). */
const STOLEN = { flag: 'rosaryThievesInBank', scene: 'Hang_06_bank', ids: ['Chest', 'Chest (1)', 'Chest (2)', 'rosary_string_small', 'rosary_string_medium',
  'rosary_string_large_mixed Variant', 'rosary_string_large_full Variant', 'rosary_string_small_half', 'rosary_string_small_half (1)', 'Collectable Item Pickup',
  'Geo Small Persistent', 'Geo Small Persistent (6)', 'Geo Small Persistent (7)'] };
const NORMAL = ['Tube_Hub|Breakable Wall_Silhouette', 'Tube_Hub|Remasker New Sharp Ultra (1)'];   // the hub's collapse shuts the way to it

const GAME = path.join(__dirname, '..', 'kb', 'data', 'game');
const read = (f) => JSON.parse(fs.readFileSync(path.join(GAME, f), 'utf8'));

// given: { gating, pickups } instead of the files (test/save-checks.test.js), which throws; on the
// files it says why and stops the run.
function load(who, given = null) {
  const stop = (msg) => {
    if (given) throw new Error(`${who}: ${msg}`);
    console.error(`${who}: ${msg}`);
    process.exit(1);
  };
  if (!given && !fs.existsSync(path.join(GAME, 'gating.json'))) stop('kb/data/game/gating.json is missing: run tools/extract-gating.py');
  const gating = given ? given.gating : read('gating.json'), pickups = given ? given.pickups : read('pickups.json');
  const g = gating.patch, p = pickups.patch;
  if (!p) stop('kb/data/game/pickups.json says no patch: it was read before the extractors wrote one. Run tools/extract-pickups.py and tools/extract-gating.py again (kb/README.md)');
  if (!g) stop('kb/data/game/gating.json says no patch: run tools/extract-gating.py again (kb/README.md)');
  if (g !== p) stop(`kb/data/game/gating.json was read from patch ${g} and pickups.json from ${p}: after a patch run both tools/extract-pickups.py and tools/extract-gating.py (kb/README.md)`);
  const at = new Map(Object.keys(gating.items || {}).map((k) => [k.toLowerCase(), k]));
  const put = (k, more) => { const key = at.get(k.toLowerCase()) || k; gating.items[key] = { ...gating.items[key], ...more }; };
  if (!given) {
    for (const k of Object.keys(NEVER)) put(k, { never: true });
    for (const [k, by] of Object.entries(OPENED_BY)) put(k, { openedBy: by });
    for (const k of NORMAL) put(k, { world: 'normal' });
    for (const [k, by] of Object.entries(REMOVED_BY)) put(k, { removedBy: by });
  }
  return gating;
}

module.exports = { load, NEVER, OPENED_BY, NORMAL, REMOVED_BY, STOLEN };

if (require.main === module) load('npm run data');
