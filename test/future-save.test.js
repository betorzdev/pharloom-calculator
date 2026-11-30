/* test/future-save.test.js: a save from a patch the site hasn't caught up with yet (Sea of Sorrow,
   design/00-study.md §9, the update rehearsed). The game adds playerData fields, scenes, Tools,
   Crests, Journal entries, wishes and a higher version; until npm run refresh brings them in, the
   site has to read such a save as it reads today's: what it knows counted as before, what it
   doesn't left out, and nothing thrown on the way (import, Your game, Progress, the Map, the road
   to the next Act, "Since last time", the Crest screen).
   Each real save is made into a future one and run through the site's pure code; with no saves on
   this machine, a made-up one is. The real saves are read where the game keeps them (or
   PHARLOOM_SAVES), never copied: they're somebody's games. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const F = require('../js/savefile.js');
const CP = require('../js/completion.js');
const A = require('../js/acts.js');
const R = require('../js/rooms.js');
const CH = require('../js/changes.js');
const E = require('../js/engine.js');

const KEY = 'UKu52ePUBwetZ9wNX88o54dnfKRu0T1l';
const HEADER = [0, 1, 0, 0, 0, 255, 255, 255, 255, 1, 0, 0, 0, 0, 0, 0, 0, 6, 1, 0, 0, 0];
// A userN.dat as the game writes it (test/savefile.test.js datOf).
function datOf(json) {
  const c = crypto.createCipheriv('aes-256-ecb', Buffer.from(KEY, 'latin1'), null);
  const b64 = Buffer.from(Buffer.concat([c.update(JSON.stringify(json), 'utf8'), c.final()]).toString('base64'), 'ascii');
  const len = [];
  for (let n = b64.length; ; n >>= 7) { if (n < 0x80) { len.push(n); break; } len.push((n & 0x7f) | 0x80); }
  return new Uint8Array(Buffer.concat([Buffer.from(HEADER), Buffer.from(len), b64, Buffer.from([11])]));
}

/* A save as a later patch could write it: everything the game keeps today, and beside it what an
   expansion brings. `away`: Hornet away in the new lands too (resting at a new bench, wearing a new
   Crest, her cocoon in a new room, the caravan at a new stop), the things the screens place her by. */
function future(pd0, sd0, away) {
  const pd = structuredClone(pd0), sd = structuredClone(sd0 || {});
  const push = (k, ...xs) => { pd[k] = pd[k] && Array.isArray(pd[k].savedData) ? pd[k] : { savedData: [] }; pd[k].savedData.push(...xs); };
  pd.version = '1.1.41234';
  Object.assign(pd, { seaOfSorrowStarted: true, HasSeaMap: true, defeatedTideMother: true, seaPearls: 7, SeaVesselState: { Level: 2, Name: 'x' },
    SeaRoutes: ['Sea_01', 'Sea_04'] });
  push('Tools', { Name: 'Tide Hook', Data: { IsUnlocked: true, IsHidden: false, HasBeenSeen: true, HasBeenSelected: false, AmountLeft: 4, NewField: 1 } });
  push('ToolEquips', { Name: 'Tidal', Data: { IsUnlocked: true, Slots: [{ EquippedTool: 'Tide Hook', IsUnlocked: true }, { EquippedTool: '', IsUnlocked: false }], DisplayNewIndicator: true } });
  push('ExtraToolEquips', { Name: 'Attack2', Data: { EquippedTool: 'Tide Hook', IsUnlocked: true } });
  push('Collectables', { Name: 'Sea Pearl', Data: { Amount: 3, IsSeenMask: 1, AmountWhileHidden: 0 } });
  push('Relics', { Name: 'Sea Record Sea_02', Data: { IsCollected: true, IsDeposited: false, HasSeenInRelicBoard: true } });
  push('QuestCompletionData', { Name: 'Sea Wish', Data: { HasBeenSeen: true, IsAccepted: true, CompletedCount: 1, IsCompleted: true, WasEverCompleted: true } });
  push('MementosDeposited', { Name: 'Sea Memento', Data: { IsDeposited: true, HasSeenInRelicBoard: true } });
  push('MateriumCollected', { Name: 'Sea Glass', Data: { IsCollected: true, HasSeenInRelicBoard: true } });
  pd.EnemyJournalKillData = pd.EnemyJournalKillData && Array.isArray(pd.EnemyJournalKillData.list) ? pd.EnemyJournalKillData : { list: [] };
  pd.EnemyJournalKillData.list.push({ Name: 'Sea Crawler', Record: { Kills: 12, HasBeenSeen: true, Variant: 2 } });
  const scenes = ['Sea_01', 'Sea_02_boss', 'Sea_03_top', 'Abyss_Sea_04'];
  pd.scenesVisited = [...(Array.isArray(pd.scenesVisited) ? pd.scenesVisited : []), ...scenes];
  pd.scenesMapped = [...(Array.isArray(pd.scenesMapped) ? pd.scenesMapped : []), ...scenes];
  for (const [k, value] of [['persistentBools', true], ['persistentInts', 3], ['geoRocks', 0]]) {
    sd[k] = sd[k] && Array.isArray(sd[k].serializedList) ? sd[k] : { serializedList: [] };
    // New rooms, with ids today's rooms use too (a Mask Shard, a cache, a rock).
    for (const sc of scenes) for (const ID of ['Heart Piece', 'Collectable Item Pickup', 'Geo Rock 1', 'Sea Gate']) sd[k].serializedList.push({ SceneName: sc, ID, Value: value, Mutator: 3 });
  }
  sd.persistentFloats = { serializedList: [{ SceneName: 'Sea_01', ID: 'Tide', Value: 0.5, Mutator: 0 }] };
  if (away) {
    Object.assign(pd, { CurrentCrestID: 'Tidal', respawnScene: 'Sea_01', respawnMarkerName: 'RestBench', respawnType: 1, currentArea: 'SEA_OF_SORROW',
      mapZone: 97, HeroCorpseScene: 'Sea_02_boss', HeroCorpseMoneyPool: 120, CaravanTroupeLocation: 9 });
  }
  return { playerData: pd, sceneData: sd };
}

/* Everything the screens ask of a game, as they ask it. */
function drive(pd, sd) {
  const r = F.read(datOf({ playerData: pd, sceneData: sd }));
  assert.equal(r.ok, true);
  const meta = F.meta(r.pd);
  const g = F.game(r.pd, r.sd);
  const snap = F.toSnapshot(r.pd, r.sd, Date.now());
  const kept = F.gameOf(JSON.parse(JSON.stringify(snap)));
  const pct = CP.count(kept);
  A.next(kept);
  A.next({ ...kept, act: 1 });
  A.next({ ...kept, act: 2 });
  for (const all of [true, false]) R.mapView(kept, { all });
  const pins = R.pinsOn(kept);
  R.restPoint(kept, pins);
  if (kept.bench) R.areaOf(kept.bench);
  if (kept.bench) R.walk(kept.bench, kept.lit);
  if (kept.build && kept.build.crest) E.compute(kept.build);
  return { meta, g, kept, pct, snap };
}

/* The saves on this machine: every user#.dat (and per-patch copy) under the game's folder. */
function realSaves() {
  const root = process.env.PHARLOOM_SAVES || path.join(os.homedir(), '.config', 'unity3d', 'Team Cherry', 'Hollow Knight Silksong');
  const out = [];
  const walk = (d, depth) => {
    let list = [];
    try { list = fs.readdirSync(d, { withFileTypes: true }); } catch (e) { return; }
    for (const e of list) {
      if (e.isDirectory() && depth < 2) walk(path.join(d, e.name), depth + 1);
      else if (/^user\d+(_[\d.]+)?\.dat$/.test(e.name)) out.push(path.join(d, e.name));
    }
  };
  walk(root, 0);
  return out.sort();
}

const BASE = { silk: 0, silkMax: 9, maxHealth: 5, nailUpgrades: 0, playTime: 0, completionPercentage: 0, geo: 0, ShellShards: 0, permadeathMode: 0, version: '1.0.30000',
  CurrentCrestID: 'Hunter', ToolEquips: { savedData: [{ Name: 'Hunter', Data: { IsUnlocked: true, Slots: [{ EquippedTool: 'Straight Pin', IsUnlocked: true }] } }] },
  Tools: { savedData: [{ Name: 'Straight Pin', Data: { IsUnlocked: true, IsHidden: false } }] }, scenesVisited: ['Tut_01', 'Bone_01'], respawnScene: 'Bone_01', respawnType: 1 };

test('a made-up save from a later patch: read, counted as before, nothing thrown', () => {
  const now = drive(BASE, {});
  for (const away of [false, true]) {
    const f = future(BASE, {}, away);
    const then = drive(f.playerData, f.sceneData);
    assert.equal(then.meta.version, '1.1.41234');
    assert.equal(then.pct.total, now.pct.total);
    assert.deepEqual(then.kept.tools, now.kept.tools);
    assert.deepEqual(CH.diff(now.kept, then.kept).filter((c) => !['act', 'pct'].includes(c.kind)), []);
  }
  // A version the profile screen can't show as one is left out, not thrown on.
  assert.equal(F.meta({ ...BASE, version: '2.0.0-sea' }).version, '');
});

test("the author's saves made into a later patch's: what the site knows is counted as before", (t) => {
  const files = realSaves();
  if (!files.length) { t.skip('no Silksong saves on this machine (PHARLOOM_SAVES)'); return; }
  let n = 0;
  for (const file of files) {
    const r = F.read(fs.readFileSync(file));
    if (!r.ok) continue;
    n++;
    const now = drive(r.pd, r.sd);
    for (const away of [false, true]) {
      const f = future(r.pd, r.sd, away);
      let then;
      assert.doesNotThrow(() => { then = drive(f.playerData, f.sceneData); }, `${path.basename(file)}${away ? ', away' : ''}`);
      const at = `${path.basename(file)}${away ? ' (away)' : ''}`;
      assert.equal(then.meta.version, '1.1.41234', at);
      // The 100%, the things had, the Journal and the Act: the new things change none of them.
      assert.equal(then.pct.total, now.pct.total, at + ': completion');
      for (const k of ['tools', 'crests', 'skills', 'arts', 'pieces', 'wishes', 'gauntlets', 'act', 'masks', 'spools', 'needle'])
        assert.deepEqual(then.kept[k], now.kept[k], `${at}: ${k}`);
      // The wishes done are kept by the save's names, the new one among them (a later refresh may know it).
      assert.deepEqual(then.kept.quests.filter((q) => q !== 'Sea Wish'), now.kept.quests, at + ': quests');
      assert.deepEqual(then.kept.journal, now.kept.journal, at + ': journal');
      // "Since last time" between today's save and the later one tells nothing new.
      assert.deepEqual(CH.diff(now.kept, then.kept), [], at + ': changes');
      if (away) {
        // Away in the new lands: no bench the Map knows, no Crest the site knows, the cocoon kept by name.
        assert.equal(R.restPoint(then.kept, R.pinsOn(then.kept)), null, at + ': rest point');
        assert.equal(then.kept.build.crest || null, null, at + ': crest');
        assert.equal(then.kept.cocoon, 'Sea_02_boss', at + ': cocoon');
      }
    }
  }
  assert.ok(n > 0, 'no save could be read');
});
