/* js/savefile.js — a real game, imported: the game's save file turned into what the site keeps.
   Pure: bytes in, the save's JSON out, no DOM and no language. The interface picks the error's
   words. read() opens the file, meta() says what the game's profile screen says, and game()
   sums up the save in the site's own ids (js/collectibles.js has the save's names).

   The file. Silksong saves each profile as user1.dat … user4.dat, exactly as Hollow Knight
   does: a .NET BinaryFormatter header (22 bytes), the string's length (7 bits per byte), the
   string in base64, and a last byte 0x0B. The base64 is the save's JSON encrypted with AES-256
   in ECB mode and PKCS7 padding, with the same fixed key as Hollow Knight's (checked on
   27-Sep-2026 in two independent readers: silksong-completionist's codec.ts and apocalyptech's
   silksong-save-decrypt; see design/00-study.md §4.3). AES is written here, not taken from
   crypto.subtle: that one doesn't do ECB and isn't there over file://. A save that is already
   JSON (a Switch dump, or one decrypted with an editor) is read as it is. Beside user#.dat the
   game keeps user#.dat.bak1, user#_<patch>.dat (the save as it was before a patch), shared.dat
   and, in Restore_Points#/, restoreData#.dat: a restore point wraps a whole user#.dat (below).

   The JSON is { playerData, sceneData }. playerData's scalars (playTime, completionPercentage,
   geo —the rosaries—, ShellShards, permadeathMode, silk, maxHealth, silkMax, nailUpgrades) sit
   at the top; the collections are lists of { Name, Data } under savedData (Tools, ToolEquips,
   Collectables, Relics, MateriumCollected, QuestCompletionData, MementosDeposited); the Journal
   is EnemyJournalKillData.list[{ Name, Record: { Kills } }]; scenesVisited lists scene names;
   sceneData.persistentBools / persistentInts / geoRocks .serializedList[{ SceneName, ID, Value }]
   hold the rooms' state. All of it checked on 92 real saves (the author's, 0% to 100%, patches
   1.0.28891 to 1.0.30000, Steel Soul among them): npm run check-pack. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const CO = SS.collectibles || require('./collectibles.js');
  const D = SS.data || require('./data.js');
  // The most Silkeaters Hornet can hold (the wiki's infobox, js/data.js ITEMS).
  const EATERS = D.ITEMS.find((x) => x.id === 'silkeater').max;
  // The items a save says were had (js/data.js ITEMS had / of): the keys, the Bellhome's pieces.
  const HELD = D.ITEMS.filter((x) => x.had || x.of);
  const GA = SS.gauntlets || require('./gauntlets.js');
  const MAP = SS.map || require('./map.js');
  const SEA = (SS.rooms || require('./rooms.js')).SEA;
  const QU = SS.quests || require('./quests.js');
  // js/spots.js, the Map's extras and bosses; a page without it reads none.
  const SP = SS.spots || (() => { try { return require('./spots.js'); } catch (e) { return { EXTRAS: [], BOSSES: [] }; } })();
  // js/reelbugs.js, the sixty reelbugs (their names in the save); a page without it reads none.
  const RB = SS.reelbugs || (() => { try { return require('./reelbugs.js'); } catch (e) { return { BUGS: [] }; } })();
  // js/requires.js, what the Map's marks still ask (its CHECKS, kept as needs); a page without it reads none.
  const RQ = SS.requires || (() => { try { return require('./requires.js'); } catch (e) { return { CHECKS: [] }; } })();
  // The 'found' ways the save says (js/how.js HOW, a way's when): 'cat:id' → that check.
  const HW = SS.how || (() => { try { return require('./how.js'); } catch (e) { return { HOW: {} }; } })();
  const WHEN = [];
  for (const [cat, m] of Object.entries(HW.HOW || {})) {
    if (!m || Array.isArray(m)) continue;
    for (const [id, ways] of Object.entries(m)) for (const w of ways || []) if (w.kind === 'found' && w.when) WHEN.push([cat + ':' + id, w.when]);
  }
  // And what Act 3 moves (js/spots.js ALSO with way { kind: 'moved' }): the check that says it's in its Act 3 room.
  for (const [k, v] of Object.entries(SP.ALSO || {})) if (v[2] && v[2].kind === 'moved' && !WHEN.some(([x]) => x === k)) WHEN.push([k, v[1]]);
  // The vendors the game takes away for good (js/spots.js LEFT: the Twelfth Architect) → that check.
  const LEFT = Object.entries(SP.LEFT || {});
  // js/people.js, the Map's people: the playerData fields that say whom you've met and where they are.
  const PE = SS.people || (() => { try { return require('./people.js'); } catch (e) { return { VARS: [] }; } })();
  // The achievements' own fields (js/feats.js read): kept as feats, read back by its clean.
  const FE = SS.feats || require('./feats.js');
  // Their spots that go by the save (PEOPLE here, and HERE for Shakra's and Jubilana's), as ['<id>:<scene>', check].
  const HERE = [...(PE.PEOPLE || []).filter((x) => x.here).flatMap((x) => Object.entries(x.here).map(([sc, c]) => [x.id + ':' + sc.toLowerCase(), c])),
    ...Object.entries(PE.HERE || {}).flatMap(([id, m]) => Object.entries(m).map(([sc, c]) => [id + ':' + sc.toLowerCase(), c]))];
  const HERE_KEYS = new Set(HERE.map(([k]) => k));
  // The map's pins that light up (a station, a toll bench), by what they are: "bellway Bellway_02".
  const pinKey = (p) => p[0] + ' ' + p[3];
  // After them, what the open sea's travel needs that no pin says (js/rooms.js SEA).
  const LIGHTS = [...MAP.PINS.filter((p) => p[4]), ...SEA];
  // Every thing a wish asks to be brought, by its save name (the game's), for «carried».
  const ASKED = [...new Set(Object.values(QU.CHAIN).flatMap((e) => (e.asks || []).filter((a) => a.kind === 'item').map((a) => a.save)))];

  const KEY = 'UKu52ePUBwetZ9wNX88o54dnfKRu0T1l';
  const HEADER = [0, 1, 0, 0, 0, 255, 255, 255, 255, 1, 0, 0, 0, 0, 0, 0, 0, 6, 1, 0, 0, 0];

  /* ── AES-256, decryption only (FIPS-197) ─────────────────────────────── */
  const SBOX = new Uint8Array(256), INV = new Uint8Array(256);
  const xt = (a) => ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff;
  const mul = (a, b) => { let r = 0; for (; b; b >>= 1, a = xt(a)) if (b & 1) r ^= a; return r; };
  (() => {
    // The S-box from the multiplicative inverse in GF(2^8) and the affine transform.
    for (let i = 0; i < 256; i++) {
      let inv = 0;
      if (i) for (let j = 1; j < 256; j++) if (mul(i, j) === 1) { inv = j; break; }
      let s = inv;
      for (let k = 1; k < 5; k++) s ^= ((inv << k) | (inv >> (8 - k))) & 0xff;
      SBOX[i] = s ^ 0x63;
      INV[SBOX[i]] = i;
    }
  })();
  const M9 = new Uint8Array(256), M11 = new Uint8Array(256), M13 = new Uint8Array(256), M14 = new Uint8Array(256);
  for (let i = 0; i < 256; i++) { M9[i] = mul(i, 9); M11[i] = mul(i, 11); M13[i] = mul(i, 13); M14[i] = mul(i, 14); }

  // The 15 round keys of a 32-byte key, as 240 bytes.
  function expandKey(key) {
    const w = new Uint8Array(240);
    w.set(key);
    let rcon = 1;
    for (let i = 32; i < 240; i += 4) {
      let t = w.slice(i - 4, i);
      if (i % 32 === 0) {
        t = [SBOX[t[1]] ^ rcon, SBOX[t[2]], SBOX[t[3]], SBOX[t[0]]];
        rcon = xt(rcon);
      } else if (i % 32 === 16) t = t.map((b) => SBOX[b]);
      for (let j = 0; j < 4; j++) w[i + j] = w[i - 32 + j] ^ t[j];
    }
    return w;
  }

  function decryptBlock(rk, src, off, out) {
    const s = src.slice(off, off + 16);
    const add = (r) => { for (let i = 0; i < 16; i++) s[i] ^= rk[r * 16 + i]; };
    const invShiftSub = () => {
      const t = s.slice();
      // Column-major state: row r of column c is s[4c + r]; row r moves r columns to the right.
      for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) s[4 * ((c + r) % 4) + r] = INV[t[4 * c + r]];
    };
    add(14);
    for (let r = 13; r >= 1; r--) {
      invShiftSub();
      add(r);
      for (let c = 0; c < 16; c += 4) {
        const a = s[c], b = s[c + 1], d = s[c + 2], e = s[c + 3];
        s[c] = M14[a] ^ M11[b] ^ M13[d] ^ M9[e];
        s[c + 1] = M9[a] ^ M14[b] ^ M11[d] ^ M13[e];
        s[c + 2] = M13[a] ^ M9[b] ^ M14[d] ^ M11[e];
        s[c + 3] = M11[a] ^ M13[b] ^ M9[d] ^ M14[e];
      }
    }
    invShiftSub();
    add(0);
    out.set(s, off);
  }

  const bytesOf = (str) => Uint8Array.from(str, (ch) => ch.charCodeAt(0) & 0xff);
  const ROUND_KEYS = expandKey(bytesOf(KEY));

  // AES-256-ECB and PKCS7 → the plain bytes, or null if the padding doesn't check out.
  function decrypt(bytes) {
    if (!bytes.length || bytes.length % 16) return null;
    const out = new Uint8Array(bytes.length);
    for (let off = 0; off < bytes.length; off += 16) decryptBlock(ROUND_KEYS, bytes, off, out);
    const pad = out[out.length - 1];
    if (pad < 1 || pad > 16) return null;
    for (let i = out.length - pad; i < out.length; i++) if (out[i] !== pad) return null;
    return out.subarray(0, out.length - pad);
  }

  function base64(str) {
    const clean = str.replace(/\s+/g, '');
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) return null;
    try { return bytesOf(atob(clean)); } catch (e) { return null; }
  }

  const utf8 = (bytes) => new TextDecoder('utf-8').decode(bytes).replace(/^﻿/, '');

  /* The file's bytes → its JSON text, or null. First as the PC's .dat; if the header isn't
     there, as JSON as it is. */
  function unwrap(bytes) {
    const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (HEADER.every((x, i) => b[i] === x)) {
      let len = 0, shift = 0, i = HEADER.length;
      for (; i < b.length && i < HEADER.length + 5; i++, shift += 7) {
        len |= (b[i] & 0x7f) << shift;
        if (!(b[i] & 0x80)) { i++; break; }
      }
      const raw = base64(utf8(b.subarray(i, i + len)));
      const plain = raw && decrypt(raw);
      return plain ? utf8(plain) : null;
    }
    const text = utf8(b).trim();
    return text.startsWith('{') ? text : null;
  }

  /* The file → { ok: true, pd, sd } or { ok: false, error }, error being 'unreadable' (not a save
     from the game: it can't be decrypted or isn't JSON) or 'notSave' (JSON, but without a
     playerData that looks like Hornet's: silk is the one number every Silksong save carries). */
  function read(bytes, depth = 0) {
    const text = unwrap(bytes);
    let json = null;
    try { json = text && JSON.parse(text); } catch (e) { json = null; }
    if (!json || typeof json !== 'object') return { ok: false, error: 'unreadable' };
    /* A restore point (restoreData#.dat) wraps a whole user#.dat: { data, date, version, number,
       identifier }, data being that file's bytes in base64 and identifier the event that wrote
       it (GAINED_MELODY_CONDUCTOR…). Seen on real saves, 27-Sep-2026. */
    if (typeof json.data === 'string' && !json.playerData && depth === 0) {
      const inner = base64(json.data);
      if (!inner) return { ok: false, error: 'unreadable' };
      const r = read(inner, 1);
      return r.ok ? { ...r, restore: restoreOf(json) } : r;
    }
    // Inside a restore point the save comes one level down, as { saveGameData: { playerData, sceneData } }.
    if (json.saveGameData && typeof json.saveGameData === 'object' && !json.playerData) json = json.saveGameData;
    const pd = json.playerData;
    if (!pd || typeof pd !== 'object' || typeof pd.silk !== 'number') return { ok: false, error: 'notSave' };
    // The rooms' state (what's been picked up, broken, opened): the collectibles are read from it.
    const sd = json.sceneData && typeof json.sceneData === 'object' ? json.sceneData : null;
    return { ok: true, pd, sd };
  }

  /* shared.dat, the file beside the profiles where the game keeps what the whole account has earned
     (design/149-achievements-study.md §4): the same cipher as a save, { pairs: [{ Key, Value }] },
     a key set to "1" per achievement, in the order earned, among a few others (the Map's pins, the
     menu styles, Steel Soul unlocked). → { ok: true, keys } (the keys set, as the file has them; the
     site keeps those of js/achievements.js) or { ok: false, error } as read()'s. */
  function readShared(bytes) {
    const text = unwrap(bytes);
    let json = null;
    try { json = text && JSON.parse(text); } catch (e) { json = null; }
    if (!json || typeof json !== 'object') return { ok: false, error: 'unreadable' };
    if (!Array.isArray(json.pairs)) return { ok: false, error: 'notSave' };
    const on = (v) => v === '1' || v === 1 || v === true || v === 'True' || v === 'true';
    const keys = [...new Set(json.pairs.filter((p) => p && typeof p.Key === 'string' && /^[A-Z0-9_]{1,64}$/.test(p.Key) && on(p.Value)).map((p) => p.Key))];
    return { ok: true, keys };
  }

  /* What the `import-bad` event says about a file that couldn't be read, with nothing that
     identifies it: why (the reader's `unreadable` / `notSave`, or `io` when the browser couldn't
     read the bytes), the lowercased extension (`none` without one, `odd` if it isn't a plain
     short word) and what the name looks like: a profile (user#.dat), a restore point
     (restoreData#.dat), `shared` (shared.dat) or `other`. The name itself never leaves. */
  function importProps(name, why) {
    const n = typeof name === 'string' ? name.trim() : '';
    const m = /\.([^.\\/]*)$/.exec(n);
    const ext = !m || !m[1] ? 'none' : /^[a-z0-9]{1,6}$/i.test(m[1]) ? m[1].toLowerCase() : 'odd';
    const kind = /^user\d+\.dat$/i.test(n) ? 'user' : /^restoredata\d*\.dat$/i.test(n) ? 'restore'
      : /^shared\.dat$/i.test(n) ? 'shared' : 'other';
    return { why: why === 'unreadable' || why === 'notSave' || why === 'io' ? why : 'unreadable', ext, kind };
  }

  // A restore point's label: its number, the day it was written (yyyy/mm/dd) and the event.
  const restoreOf = (j) => ({
    number: Number.isInteger(j.number) ? j.number : null,
    date: typeof j.date === 'string' && /^\d{4}\/\d{2}\/\d{2}$/.test(j.date) ? j.date : '',
    event: typeof j.identifier === 'string' && /^[A-Z0-9_]{1,64}$/.test(j.identifier) ? j.identifier : '',
  });

  const int = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : 0);
  /* What the game's own profile screen shows of a save: the time played (playTime, in seconds),
     the completion (completionPercentage, the game's own figure, which check-pack compares
     against), the rosaries (geo, as the code still calls them), the shell shards, whether it's
     Steel Soul (permadeathMode 1, or 2 once Hornet has died in it) and the game's version. */
  const meta = (pd) => ({
    version: typeof pd.version === 'string' && /^[0-9.]{1,24}$/.test(pd.version) ? pd.version : '',
    time: Math.max(0, Number(pd.playTime) || 0),
    completion: Math.max(0, Number(pd.completionPercentage) || 0),
    rosaries: Math.max(0, int(pd.geo)),
    shards: Math.max(0, int(pd.ShellShards)),
    steel: int(pd.permadeathMode) > 0,
    dead: int(pd.permadeathMode) === 2,   // a Steel Soul game lost: the profile says «Derrota»
    profile: int(pd.profileID) || null,   // the game's slot it was last played in: its Auto Saves carry the same (js/story.js fits)
  });

  /* ── The save in the site's ids ────────────────────────────────────────── */
  // The flags the game keeps per Silk Skill and per ability (playerData.has*), by the site's ids
  // (js/data.js). The Silk Skills are counted by these and not by the Tools list, which a
  // restore point can write a moment before the Skill is in it.
  const SKILL_PD = { silkspear: 'hasNeedleThrow', 'thread-storm': 'hasThreadSphere', 'cross-stitch': 'hasParry',
    sharpdart: 'hasSilkCharge', 'rune-rage': 'hasSilkBomb', 'pale-nails': 'hasSilkBossNeedle' };
  const ART_PD = { 'needle-strike': 'hasChargeSlash', 'swift-step': 'hasDash', 'cling-grip': 'hasWalljump',
    clawline: 'hasHarpoonDash', 'silk-soar': 'hasSuperJump', sylphsong: 'HasBoundCrestUpgrader', needolin: 'hasNeedolin',
    'drifters-cloak': 'hasBrolly', 'faydown-cloak': 'hasDoubleJump',
    // Found on the restore points GAINED_MELODY_BEAST and GAINED_MELODY_DEEP (27-Sep-2026).
    'beastling-call': 'UnlockedFastTravelTeleport', 'elegy-of-the-deep': 'hasNeedolinMemoryPowerup' };

  /* The Silk Skills by their names in the save's Tools and Crest slots (the completionist's
     abilities: "Thread Sphere" is Thread Storm), for the build equipped. */
  const SKILL_SAVE = { 'Silk Spear': 'silkspear', 'Thread Sphere': 'thread-storm', Parry: 'cross-stitch',
    'Silk Charge': 'sharpdart', 'Silk Bomb': 'rune-rage', 'Silk Boss Needle': 'pale-nails' };
  const TOOL_OF = new Map();
  for (const [id, names] of Object.entries(CO.TOOLS)) for (const n of names) TOOL_OF.set(n, id);
  // Silkshot's variants by their ToolItems: a game repairs it once, and holds only that one (js/data.js).
  const WEBSHOT = { 'WebShot Weaver': 'original', 'WebShot Architect': 'architect', 'WebShot Forge': 'forge' };
  const CREST_OF = new Map(Object.entries(CO.CRESTS).map(([id, n]) => [n, id]));

  /* What Hornet wears now: playerData.CurrentCrestID ("Hunter_v2": the Hunter at its second
     stage), that Crest's slots in ToolEquips (each { EquippedTool, IsUnlocked }; the Tools and
     the Silk Skill in them) and the Vesticrest's (ExtraToolEquips). Checked on the author's
     saves, 27-Sep-2026. The Crest's slots come in the order js/crest-slots.js lists them (the
     game's): seats is what each holds (a Tool's or Silk Skill's id, or null) and unlocked
     whether a Memory Locket opened it (the game keeps it false on the slots that start open).
     Checked on the author's saves, 29-Sep-2026. */
  function buildOf(pd) {
    const cur = typeof pd.CurrentCrestID === 'string' ? pd.CurrentCrestID : '';
    const m = /^(.*?)(?:_v(\d))?$/.exec(cur);
    const crest = CREST_OF.get(m[1]) || null;
    // Cursed: the Witch's curse, worn for a while in the story (no slots: js/engine.js normalize).
    if (m[1] === 'Cursed') return { crest: 'witch', cursed: true, hunterStage: 1, seats: [], unlocked: [], tools: [], skill: null, skills: [], vest: { yellow: false, blue: false } };
    if (!crest) return null;
    const slots = (list(pd.ToolEquips).find((e) => e.Name === cur) || { Data: {} }).Data.Slots;
    const own = Array.isArray(slots) ? slots : [];
    const name = (x) => (x && typeof x.EquippedTool === 'string' ? x.EquippedTool : '');
    const worn = [...own, ...list(pd.ExtraToolEquips).map((e) => e.Data || {})].map(name).filter(Boolean);
    return {
      seats: own.map((x) => TOOL_OF.get(name(x)) || SKILL_SAVE[name(x)] || null),
      unlocked: own.map((x) => !!(x && x.IsUnlocked === true)),
      crest, hunterStage: crest === 'hunter' ? Number(m[2]) || 1 : 1,
      tools: [...new Set(worn.map((n) => TOOL_OF.get(n)).filter(Boolean))],
      skill: worn.map((n) => SKILL_SAVE[n]).find(Boolean) || null,
      skills: [...new Set(worn.map((n) => SKILL_SAVE[n]).filter(Boolean))],
      vest: { yellow: pd.UnlockedExtraYellowSlot === true, blue: pd.UnlockedExtraBlueSlot === true },
    };
  }

  const list = (v) => (v && Array.isArray(v.savedData) ? v.savedData : []);
  const named = (v) => { const m = new Map(); for (const e of list(v)) if (e && !m.has(e.Name)) m.set(e.Name, e.Data || {}); return m; };
  // What Mooshka's FSMs check besides the fleas before the caravan moves on (js/acts.js LEGS).
  const CARAVAN_FLAGS = ['SeenLastJudgeGateOpen', 'CaravanTroupeLeaderCanLeaveGreymoor', 'CaravanTroupeLeaderCanLeaveJudge', 'SeenFleatopiaEmpty'];

  /* playerData and sceneData → what the site keeps of a game, in its own ids:
       tools, crests      owned (IsUnlocked; a Tool also not IsHidden), by js/collectibles.js's names
       gaveBack           the Tools IsUnlocked and IsHidden: had, then handed over
       skills, arts       the has* flags above
       masks, spools      whole ones gained (maxHealthBase − 5, silkMax − 9), as the game counts them
       hearts             Silk Hearts (silkRegenMax); needle, kit, pouch: the three upgrade ladders
       everbloom          the White Flower in Collectables
       seafarerUp         the Seafarer Crest evolved (upgradedSeafarerCrest, Sea of Sorrow)
       reelGiven, reelNet the reelbugs (js/reelbugs.js ids) given to Saltservant Scratch (ReelbugsDeposited)
                          and those in the net, caught and not given (Collectables, Amount above 0);
                          reelRead true: the save has said (a slot kept before has none)
       lure               the lure on the Linecaster (LinecasterToolState): 0 its own, 1 the Lava Lure, 2 the
                          Lifeblood Lure, changed at a bench; -1 unknown (a slot kept before has none)
       reelOnce           the rooms (js/reelbugs.js ONCE) whose water's one-off has bitten already, caught or
                          lost: the game doesn't say which. Its source's bool is true from the moment it's
                          drawn (the game's code; the author's saves have no row of one yet); no row, not yet
       purse              { item id: how many held } of js/collectibles.js's PURSE (the strings of
                          rosaries and the things that break into shell shards: Collectables Amount)
       silkeaters         the Silkeaters held (the "Silk Grub" in Collectables, Amount), up to
                          js/data.js ITEMS' max for it
       rosaries, shards   what Hornet holds (geo, ShellShards); farsight: the Farsight carried or
                          already assembled (ConstructedFarsight); hasJournal: the Hunter's Journal
       items              { item id: how many had } of js/data.js ITEMS with a save check (the keys,
                          the Plasmium Gland, the Materium, the Crawbell): had (1 or 0) or of (the
                          pieces had); a key spent at its door still counts
       pieces             the indices of js/collectibles.js's PIECES found
       wishes             the indices of its WISHES done (the pane «Tareas»)
       gauntlets          the ids of js/gauntlets.js's enemy gauntlets cleared (each one's done)
       lit                the map's pins lit (js/map.js PINS with a condition that holds: a
                          Bellway or Ventrica station unlocked, a toll bench paid), by pinKey
       journal            { entry id: kills } for every entry the save lists
       act                1, 2 from act2Started, 3 once the world is black-threaded (blackThreadWorld)
       mapFlags           the flags the map's rooms change with (js/map.js VARY) that the save has
                          set (HasWhiteFlower: the Everbloom); js/rooms.js mapFlags reads them
       mapRead            true: this game's mapFlags were read (a slot kept before they were has
                          none, and js/rooms.js guesses them from its Act)
       mapVars            the playerData fields the map's rules read (js/map.js VARS), with this
                          save's values: js/rooms.js mapView draws the map with them
       bench, area        where Hornet rests (respawnScene) and the area she's in (currentArea)
       rested             whether that's a bench (respawnType 1); false: a room's own respawn marker
                          (the game's SetDeathRespawn, "Death Respawn Marker"), where she wakes standing
       marker             that marker's name (respawnMarkerName: "RestBench", "Death Respawn Marker"…),
                          by which the game finds it in the scene: js/rooms.js restPoint puts her there
       moored             where the Seaswimmer is moored (BaySubmersibleLocation, Sea of Sorrow), a place
                          of js/rooms.js MOORINGS: Hornet's, when she rests inside it (sceneIn). 0: the
                          save has none, or a slot kept before it was read
       build              what she wears (buildOf): { crest, hunterStage, tools, skill, skills, vest, seats, unlocked },
                          or null (skills: every Silk Skill worn, the Shaman's three; skill the first);
                          cursed: true when she wears the Cursed Crest (CurrentCrestID "Cursed")
       silkshot           the Silkshot she holds ('original', 'architect', 'forge'; '' none yet): WEBSHOT
     and what js/acts.js reads for the road to the next Act (js/quests.js has the game's rules):
       quests             the save names of the quests complete (QuestCompletionData IsCompleted),
                          sorted: Broodfeast done the Runt's way is "Huntress Quest Runt", which no
                          group counts
       taken              the save names of the quests accepted and not yet complete (IsAccepted):
                          the pane «Tareas» shows their description, a Wishwall the rest's
       carried            { save name: how many held } of every thing a wish asks to be brought
                          (js/quests.js CHAIN asks, kind 'item'): a Collectable's Amount, 1 for a
                          Tool unlocked. Only the ones held; what a wish takes is gone once given
       bellshrines        the Bellshrines rung, by their playerData field (js/quests.js BELLSHRINES)
       bells              every Bellshrine rung, the Songclave's too (the Map's; the Grand Gate wants five)
       lastJudge, phantom the two bosses either of which opens the Citadel (defeated*)
       caravan            where the flea caravan is (CaravanTroupeLocation: 3 is Fleatopia)
       caravanFlags       of CARAVAN_FLAGS, those set: what its moves ask besides the fleas
                          (js/acts.js LEGS); caravanRead as foundRead
       doubleJump        the Faydown Cloak (hasDoubleJump); laceTower: Lace beaten atop the
                          Cradle's tower (defeatedLaceTower)
       bellhomeKey        Pavo has given the Bellhome's key (BelltownGreeterHouseFullDlg)
       snareOffered       the Caretaker has offered the wish Silk and Soul (CaretakerOfferedSnareQuest)
       snarePieces        the Soul Snare's pieces held, by their save names (js/quests.js SNARE): a
                          Collectable with Amount above 0, or the Tool unlocked. Given, they're 0.
       snareReady         the Soul Snare built (soulSnareReady)
       endings            the endings seen, by ENDINGS' ids (CompletedEndings, a bit each)
       sentinel           what posts Final Audience on Songclave's Wishwall (js/app-progress.js
                          OPENS): { read, woke, met, ready, clave, pieces }, the Second Sentinel
                          woken (wokeSongChevalier), met how often (songChevalierEncounters), the
                          wish posted (songChevalierQuestReady), Songclave's level (enclaveLevel),
                          the Cogheart Pieces held (Collectables "Cog Heart Pieces", given on
                          waking it); {} in a slot kept before the site read them
       posting            what posts the other late wishes on their Wishwalls (js/app-progress.js
                          wishNext), each wish's playerDataTest in its quest asset and the flags
                          GameManager.TimePasses sets at a rest: { read, relic (BelltownRelicDealerGaveRelic),
                          pavo (BelltownGreeterConvo > 0), greeter (BelltownGreeterMetTimePassed),
                          house (BelltownHouseState), halfway (citadelHalfwayComplete), dancers
                          (defeatedCogworkDancers), clawline (hasHarpoonDash), enclave (visitedEnclave),
                          shakra (ShakraFinalQuestAppear), groal (DefeatedSwampShaman), sherma
                          (metShermaEnclave), ward (visitedWard), balm (shermaQuestActive), clave2
                          (enclaveDonation2_Available), and Sea of Sorrow's, bay saying the slot has
                          them: couriersMet (BelltownCouriersMet), abyss (visitedAbyss), entered
                          (bayIntroSequenceCompleted), couriers (BelltownCouriersOpenedBay), sub
                          (UnlockedBaySubmersible), attack (defeatedBayTownAssault), meego
                          (smeebugSentQuest), gamorga (DiscoveredLocation_Blue) }; {} in a slot kept
                          before the site read them
     and what the Map's cards read for what a mark still asks (js/requires.js):
       needs              the indices of js/requires.js CHECKS that hold in this save: a requirement
                          whose check is among them is met, and the card leaves it out; needsRead
                          true (a slot kept before has none and needsRead false: the card then shows
                          every requirement, as Free mode). The slot keeps each by its text, so a
                          regenerated list still reads it; a check new since the slot was written
                          isn't among them until the save is read again (shown, not hidden) */
  function game(pd, sd = null) {
    const tools = named(pd.Tools), crests = named(pd.ToolEquips), quests = named(pd.QuestCompletionData);
    // The rooms' state (sceneData), each list by room and id; the first of a repeated one.
    const rooms = (list) => {
      const m = new Map();
      for (const e of (sd && sd[list] && Array.isArray(sd[list].serializedList) ? sd[list].serializedList : [])) {
        const k = e.SceneName + '\u0000' + e.ID;
        if (!m.has(k)) m.set(k, e.Value);
      }
      return m;
    };
    const bools = rooms('persistentBools'), ints = rooms('persistentInts'), rocks = rooms('geoRocks');
    const relics = named(pd.Relics), items = named(pd.Collectables);
    const deposited = new Set(list(pd.MementosDeposited).filter((e) => e && e.Data && e.Data.IsDeposited).map((e) => e.Name));
    const visited = new Set(Array.isArray(pd.scenesVisited) ? pd.scenesVisited : []);
    // The Steel Sentinel's spots this game chose (three of six), and whether each was seen.
    const steel = (Array.isArray(pd.SteelQuestSpots) ? pd.SteelQuestSpots : list(pd.SteelQuestSpots)).filter((e) => e && typeof e.SceneName === 'string' && /^[\w ()-]{1,64}$/.test(e.SceneName));
    const kills = new Map((pd.EnemyJournalKillData && Array.isArray(pd.EnemyJournalKillData.list) ? pd.EnemyJournalKillData.list : [])
      .map((e) => [e.Name, e.Record ? int(e.Record.Kills) : 0]));
    const has = (c) => {
      switch (c[0]) {
        case 'flag': return !!pd[c[1]];
        case 'min': return (Number(pd[c[1]]) || 0) >= c[2];
        case 'is': return pd[c[1]] === c[2];   // a field with that value (a number, a scene's name)
        case 'quest': return !!(quests.get(c[1]) || {}).IsCompleted;
        case 'accepted': return !!(quests.get(c[1]) || {}).IsAccepted;   // taken, done or not
        case 'bool': return !!bools.get(c[1] + '\u0000' + c[2]);
        case 'visited': return visited.has(c[1]);
        case 'journal': return kills.has(c[1]);   // the entry is listed (seen)
        case 'kills': return (kills.get(c[1]) || 0) >= c[2];   // at least that many of it beaten
        case 'relic': return !!(relics.get(c[1]) || {}).IsCollected;
        case 'memento': return deposited.has(c[1]) || int((items.get(c[1]) || {}).Amount) > 0;
        case 'held': return int((items.get(c[1]) || {}).Amount) > 0;
        case 'crest': return !!(crests.get(c[1]) || {}).IsUnlocked;   // a Crest by its save name (Eva's Hunter_v2, _v3)
        case 'tool': return !!(tools.get(c[1]) || {}).IsUnlocked;   // a Tool by its save name, hidden or not
        case 'steel': return steel.some((e) => e.SceneName === c[1] && e.IsSeen === true);
        case 'int': { const v = ints.get(c[1] + '\u0000' + c[2]); return c[4] === 'min' ? v >= c[3] : v === c[3]; }   // 'min': at least
        case 'geo': return rocks.get(c[1] + '\u0000' + c[2]) === 0;   // listed, with no hits left
        case 'any': return c.slice(1).some(has);
        case 'all': return c.slice(1).every(has);
        case 'count': return c.slice(2).filter(has).length >= c[1];   // at least n of the checks after it (js/requires.js: n Lost Fleas)
        case 'not': return !has(c[1]);
        default: return false;
      }
    };
    const whole = (v, base) => Math.max(0, int(v) - base);
    const journal = {};
    for (const [id, name] of Object.entries(CO.JOURNAL)) if (kills.has(name)) journal[id] = Math.max(0, kills.get(name));
    const flower = (items.get('White Flower') || {}).Amount;
    const corpse = typeof pd.HeroCorpseScene === 'string' && /^[\w ()-]{1,64}$/.test(pd.HeroCorpseScene) ? pd.HeroCorpseScene : '';
    const at = (v) => (v && typeof v === 'object' ? v : {});
    const held = (x) => (x.kind === 'tool' ? !!(tools.get(x.save) || {}).IsUnlocked : int((items.get(x.save) || {}).Amount) > 0);
    return {
      // Unlocked and not hidden, as the game's ToolItemManager counts them (IsUnlockedNotHidden):
      // the Curveclaw handed to the Unnamed Skarr stays unlocked but hidden, and isn't Hornet's.
      tools: Object.keys(CO.TOOLS).filter((id) => CO.TOOLS[id].some((n) => { const x = tools.get(n) || {}; return x.IsUnlocked && !x.IsHidden; })),
      // Unlocked and hidden: had and handed over. The Map and the Inventory show the two Tools a
      // wish lends (Needle Phial back to Zylotol, Snare Setter to the Caretaker) as found by it.
      gaveBack: Object.keys(CO.TOOLS).filter((id) => CO.TOOLS[id].some((n) => { const x = tools.get(n) || {}; return x.IsUnlocked && x.IsHidden; })),
      crests: Object.keys(CO.CRESTS).filter((id) => (crests.get(CO.CRESTS[id]) || {}).IsUnlocked),
      skills: Object.keys(SKILL_PD).filter((id) => pd[SKILL_PD[id]] === true),
      arts: Object.keys(ART_PD).filter((id) => pd[ART_PD[id]] === true),
      masks: whole(pd.maxHealthBase, 5), spools: whole(pd.silkMax, 9), hearts: whole(pd.silkRegenMax, 0),
      needle: Math.min(4, whole(pd.nailUpgrades, 0)), kit: Math.min(4, whole(pd.ToolKitUpgrades, 0)),
      pouch: Math.min(4, whole(pd.ToolPouchUpgrades, 0)),
      everbloom: int(flower) > 0,
      // The Seafarer Crest evolved (Seafarer_v2): its own point of the game's % (CountGameCompletion)
      seafarerUp: pd.upgradedSeafarerCrest === true,
      ...reels(pd, items),
      lure: [0, 1, 2].includes(pd.LinecasterToolState) ? pd.LinecasterToolState : -1,
      reelOnce: ONCE.filter(([scene, , , , , , , save]) => has(['bool', scene, save])).map(([scene]) => scene),
      purse: Object.fromEntries(CO.PURSE.map((p) => [p[0], Math.max(0, int((items.get(p[1]) || {}).Amount))])),
      silkeaters: Math.min(EATERS, Math.max(0, int((items.get('Silk Grub') || {}).Amount))),
      rosaries: Math.max(0, int(pd.geo)), shards: Math.max(0, int(pd.ShellShards)),
      farsight: int((items.get('Farsight') || {}).Amount) > 0 || pd.ConstructedFarsight === true,
      hasJournal: pd.hasJournal === true,
      items: Object.fromEntries(HELD.map((x) => [x.id, x.of ? x.of.filter(has).length : has(x.had) ? 1 : 0])),
      pieces: CO.PIECES.map((p, i) => (has(p[2]) ? i : -1)).filter((i) => i >= 0),
      wishes: CO.WISHES.map((w, i) => (has(w[2]) ? i : -1)).filter((i) => i >= 0),
      gauntlets: GA.GAUNTLETS.filter((x) => has(x.done)).map((x) => x.id),
      lit: LIGHTS.filter((p) => has(p[4])).map(pinKey),
      journal,
      act: pd.blackThreadWorld === true ? 3 : pd.act2Started === true ? 2 : 1,
      mapRead: true,
      mapFlags: MAP_VARY.filter((f) => (f === 'HasWhiteFlower' ? int(flower) > 0 : pd[f] === true)),
      mapVars: Object.fromEntries(MAP.VARS.map((f) => [f, f === 'HasWhiteFlower' ? int(flower) > 0 : mapValue(pd[f], MAP.FREE[f])])),
      bench: typeof pd.respawnScene === 'string' && /^[\w ()-]{1,64}$/.test(pd.respawnScene) ? pd.respawnScene : '',
      rested: pd.respawnType === 1,
      marker: typeof pd.respawnMarkerName === 'string' && /^[\w ()-]{1,64}$/.test(pd.respawnMarkerName) ? pd.respawnMarkerName : '',
      moored: Math.max(0, int(pd.BaySubmersibleLocation)),
      area: typeof pd.currentArea === 'string' && /^[A-Z_]{1,32}$/.test(pd.currentArea) ? pd.currentArea : '',
      build: buildOf(pd) || {},
      silkshot: WEBSHOT[Object.keys(WEBSHOT).find((n) => (tools.get(n) || {}).IsUnlocked === true)] || '',
      quests: [...quests].filter(([, d]) => !!d.IsCompleted).map(([n]) => n).sort(),
      taken: [...quests].filter(([, d]) => !!d.IsAccepted && !d.IsCompleted).map(([n]) => n).sort(),
      carried: Object.fromEntries(ASKED.map((n) => [n, tools.has(n) ? +!!tools.get(n).IsUnlocked : Math.max(0, int((items.get(n) || {}).Amount))]).filter(([, k]) => k > 0)),
      bellshrines: QU.BELLSHRINES.map((b) => b.field).filter((f) => pd[f] === true),
      bells: Object.keys(pd).filter((f) => /^bellShrine[A-Z]/.test(f) && pd[f] === true),
      lastJudge: pd.defeatedLastJudge === true,
      phantom: pd.defeatedPhantom === true,
      caravan: int(pd.CaravanTroupeLocation),
      caravanFlags: CARAVAN_FLAGS.filter((f) => pd[f] === true),
      caravanRead: true,
      doubleJump: pd.hasDoubleJump === true,
      laceTower: pd.defeatedLaceTower === true,
      bellhomeKey: pd.BelltownGreeterHouseFullDlg === true,
      snareOffered: pd.CaretakerOfferedSnareQuest === true,
      snarePieces: QU.SNARE.filter(held).map((x) => x.save),
      snareReady: pd.soulSnareReady === true,
      endings: ENDINGS.filter((e) => (int(pd.CompletedEndings) & e.bit) !== 0).map((e) => e.id),
      sentinel: { read: true, woke: pd.wokeSongChevalier === true, met: Math.max(0, int(pd.songChevalierEncounters)), ready: pd.songChevalierQuestReady === true,
        clave: Math.max(0, int(pd.enclaveLevel)), pieces: Math.max(0, int((items.get('Cog Heart Pieces') || {}).Amount)) },
      posting: { read: true, relic: pd.BelltownRelicDealerGaveRelic === true, pavo: int(pd.BelltownGreeterConvo) > 0, greeter: pd.BelltownGreeterMetTimePassed === true,
        house: Math.max(0, int(pd.BelltownHouseState)), halfway: pd.citadelHalfwayComplete === true, dancers: pd.defeatedCogworkDancers === true,
        clawline: pd.hasHarpoonDash === true, enclave: pd.visitedEnclave === true, shakra: pd.ShakraFinalQuestAppear === true,
        groal: pd.DefeatedSwampShaman === true, sherma: pd.metShermaEnclave === true, ward: pd.visitedWard === true, balm: pd.shermaQuestActive === true,
        clave2: pd.enclaveDonation2_Available === true,
        bay: true, couriersMet: pd.BelltownCouriersMet === true, abyss: pd.visitedAbyss === true, entered: pd.bayIntroSequenceCompleted === true,
        couriers: pd.BelltownCouriersOpenedBay === true, sub: pd.UnlockedBaySubmersible === true, attack: pd.defeatedBayTownAssault === true,
        meego: pd.smeebugSentQuest === true, gamorga: pd.DiscoveredLocation_Blue === true },
      // For the Map: the rooms entered and the rooms the game has mapped (scenesMapped: what its
      // map draws, behind what's entered until Hornet sits at a bench or with the Quill), the
      // Quill (hasQuill: without it the game draws nothing it has mapped), mapAllRooms, the areas
      // whose map is bought (Has<Area>Map, by the area's name in the flag), where the cocoon lies
      // (the scene Hornet last fell in, while it's there, and where in it: cocoonAt, the point and
      // the scene's size the game marks it by, HeroDeathScenePos and HeroDeathSceneSize, as
      // js/rooms.js mapPoint takes them; [] without), the things beyond the 100% had
      // (js/spots.js EXTRAS) and the bosses beaten; the wishes' and the main objectives' marks done
      // (js/spots.js TASKS) and the places one of them isn't in (elsewhere), and the Steel Sentinel's
      // three spots this game chose (SteelQuestSpots).
      visited: [...visited].filter((x) => typeof x === 'string' && /^[\w ()-]{1,64}$/.test(x)).sort(),
      mapped: scenes(pd.scenesMapped),
      mappedRead: true,
      quill: pd.hasQuill === true,
      mapAll: pd.mapAllRooms === true,
      maps: MAP_FLAGS.filter((f) => pd[f] === true).map((f) => f.slice(3, -3)),
      cocoon: corpse,
      cocoonAt: corpse ? fourNumbers([at(pd.HeroDeathScenePos).x, at(pd.HeroDeathScenePos).y, at(pd.HeroDeathSceneSize).x, at(pd.HeroDeathSceneSize).y]) : [],
      // The rosaries the cocoon holds (HeroCorpseMoneyPool), while there is one.
      cocoonRosaries: corpse ? whole(pd.HeroCorpseMoneyPool, 0) : 0,
      extras: SP.EXTRAS.map((x, i) => (has(x[2]) ? i : -1)).filter((i) => i >= 0),
      // What lies in the room its 'found' way says now, its owner dead (js/how.js, a way's when:
      // the Curveclaw once the Mottled Skarr is, the Weighted Belt by Mort's corpse, the Magnetite
      // Dice by Lumble's), by 'cat:id' (the Map's key), and what Act 3 has moved to another room
      // (js/spots.js ALSO: Mossberry no. 3, the Memory Locket of «Volatile Flintbeetles»), by its
      // 'piece:<i>' or 'extra:<i>'; foundRead: the save has said (an older slot hasn't: the Act
      // says, js/completion.js wayOf, and the Map shows both rooms).
      foundNow: WHEN.filter(([, c]) => has(c)).map(([k]) => k),
      foundRead: true,
      // Where a thing is at the place a value of the save names (js/spots.js PLACES: the Flea Brew at
      // the caravan's stop, the Bell Eater at its Bellway), by '<key>@<place>'; placesRead as foundRead.
      placesNow: Object.entries(SP.PLACES || {}).flatMap(([k, p]) => p.at.map((x, i) => (has(x[1]) ? k + '@' + i : null))).filter(Boolean),
      placesRead: true,
      // The vendors the game has taken away (js/spots.js LEFT: the Twelfth Architect, ArchitectLeft):
      // their shop and what they repair are gone; leftRead as foundRead.
      left: LEFT.filter(([, c]) => has(c)).map(([v]) => v),
      leftRead: true,
      // What the game has taken away with someone (js/spots.js EXTRAS more.lost: Grindle's cell door), not had.
      lostExtras: SP.EXTRAS.map((x, i) => (x[5] && x[5].lost && !has(x[2]) && has(x[5].lost) ? i : -1)).filter((i) => i >= 0),
      evaSlots: evaSlots(crests),
      bosses: SP.BOSSES.filter((b) => has(b[2])).map((b) => b[0]),
      // A boss that may come back (js/spots.js BOSSES' more.coming: the Skull Tyrant to Bone Bottom)
      // the game has on its way; comingRead as foundRead.
      coming: SP.BOSSES.filter((b) => b[4] && b[4].coming && has(b[4].coming)).map((b) => b[0]),
      comingRead: true,
      // A boss the game has taken away, not beaten (BOSSES' more.lost: Garmond's duel, once he rests in Songclave).
      lostBosses: SP.BOSSES.filter((b) => b[4] && b[4].lost && !has(b[2]) && has(b[4].lost)).map((b) => b[0]),
      // A gauntlet the game will never put there any more (js/gauntlets.js lost: Hunter's March's fifth), not cleared.
      lostGauntlets: GA.GAUNTLETS.filter((x) => x.lost && !has(x.done) && has(x.lost)).map((x) => x.id),
      tasks: SP.TASKS.map((x, i) => (has(x[2]) ? i : -1)).filter((i) => i >= 0),
      // Of the places one thing may be in (TASKS' alt: a Flintbeetle's two, the Bellbeast's stations
      // while its wish is on, FastTravelNPCLocation), those it isn't in this game.
      elsewhere: SP.TASKS.map((x, i) => (x[9] && !has(x[9].at) ? i : -1)).filter((i) => i >= 0),
      steelSpots: steel.map((e) => e.SceneName).sort(),
      // The fights whose opening the game waits for (js/spots.js OPENS) that this game has opened.
      opens: Object.entries(SP.OPENS || {}).filter(([, o]) => has(o.check)).map(([k]) => k),
      opensRead: true,
      // What the Map's marks ask that this game has (js/requires.js CHECKS, by index).
      needs: (RQ.CHECKS || []).map((c, i) => (has(c) ? i : -1)).filter((i) => i >= 0),
      needsRead: true,
      // The Map's people: the fields their rules read (js/people.js VARS), as the save has them.
      peopleVars: Object.fromEntries(PE.VARS.filter((f) => mapValue(pd[f], undefined) !== undefined).map((f) => [f, pd[f]])),
      // Whether each spot that goes by the save (js/people.js PEOPLE here, HERE: Shakra's, Jubilana's) has them
      // now, by '<id>:<scene>'; a spot a slot has no word of is shown.
      peopleHere: Object.fromEntries(HERE.map(([k, c]) => [k, has(c)])),
      // What the game's achievements ask of the save and the site keeps nowhere else (js/feats.js).
      feats: FE.read(pd),
    };
  }

  const ONCE = RB.ONCE || [];
  /* The reelbugs: the save lists one given by its name with IsDeposited, and one in the net as a
     Collectable; giving one takes it from the net, and one caught again goes back into it. */
  function reels(pd, items) {
    const given = new Set(list(pd.ReelbugsDeposited).filter((e) => e && e.Data && e.Data.IsDeposited).map((e) => e.Name));
    const net = (b) => int((items.get(b.save) || {}).Amount) > 0;
    return { reelGiven: RB.BUGS.filter((b) => given.has(b.save)).map((b) => b.id), reelNet: RB.BUGS.filter((b) => !given.has(b.save) && net(b)).map((b) => b.id), reelRead: true };
  }

  /* The slots Eva counts (the wiki's Eva page, kb/data/raw/Eva.wiki): every slot open on every Crest
     Hornet has but the Hunter's, those a Crest starts with and those a Memory Locket opened. A
     Crest's slots come in js/crest-slots.js's order (locked 1: a Locket opens it); the save marks a
     Locket's slot IsUnlocked. Checked on the author's saves: each of Eva's flags is set only past
     its count. */
  const CREST_SLOTS = SS.crestSlots || (() => { try { return require('./crest-slots.js'); } catch (e) { return {}; } })();
  function evaSlots(crests) {
    let n = 0;
    for (const [id, save] of Object.entries(CO.CRESTS)) {
      const c = crests.get(save), slots = CREST_SLOTS[id];
      if (id === 'hunter' || !c || !c.IsUnlocked || !Array.isArray(slots)) continue;
      const own = Array.isArray(c.Slots) ? c.Slots : [];
      slots.forEach((x, i) => { if (!x[3] || (own[i] && own[i].IsUnlocked === true)) n++; });
    }
    return n;
  }

  /* ── A slot's keys (js/saves.js) ──────────────────────────────────────
     A game is kept in four keys, the ones js/saves.js moves between slots:
       pharloom.owned     { tools, crests, skills, arts }: what the Crest screen can equip
       pharloom.journal   { entry id: kills }
       pharloom.progress  the rest of game(): masks, spools, hearts, needle, kit, pouch,
                          everbloom, purse, rosaries, shards, farsight, hasJournal, items, pieces, wishes, gauntlets, lit, act, mapFlags, mapVars, bench,
                          area, build, the road's fields (quests … snareReady) and the Map's
                          (visited … elsewhere, steelSpots, peopleVars, peopleHere)
       pharloom.meta      what the profile screen shows (meta()) and when the file was saved
     toSnapshot() writes them; gameOf() reads them back into one game, with the same defaults as
     an empty game for anything missing or damaged. */
  const OWNED = ['tools', 'crests', 'skills', 'arts'];
  // The flags kept as mapFlags (before mapVars: a slot with these alone still draws its Act 3).
  const MAP_VARY = Object.freeze(['act3MapUpdated', 'HasWhiteFlower', 'SeenDivingBellGoneAbyss']);
  // A rule's field as the save has it: a bool, a number or a short string, else its value with no save.
  const mapValue = (x, free) => (typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x))
    || (typeof x === 'string' && /^[\w ()-]{0,64}$/.test(x)) ? x : free);
  const scenes = (l) => [...new Set(Array.isArray(l) ? l : [])].filter((x) => typeof x === 'string' && /^[\w ()-]{1,64}$/.test(x)).sort();
  // A point and a size (the cocoon's): four finite numbers, the size above zero, else none.
  const fourNumbers = (a) => (Array.isArray(a) && a.length === 4 && a.every(Number.isFinite) && a[2] > 0 && a[3] > 0 ? a : []);
  /* The area maps, as the save flags them: the 28 of Pharloom (checked on the author's saves), then
     Sea of Sorrow's six (1.1.33339, GameMap.mapZoneInfo: Pharloom Bay's, the Undersea's six isles',
     Gamorga's, Scourer's Fort's, the Dauntilus's, the Drowned Depths'), last so a list kept before
     reads as it did. Without them the Bay and the islands showed faint for every save. */
  const MAP_FLAGS = Object.freeze(['HasMossGrottoMap', 'HasWildsMap', 'HasBoneforestMap', 'HasDocksMap', 'HasGreymoorMap',
    'HasBellhartMap', 'HasShellwoodMap', 'HasCrawlMap', 'HasHuntersNestMap', 'HasJudgeStepsMap', 'HasDustpensMap', 'HasSlabMap',
    'HasPeakMap', 'HasCitadelUnderstoreMap', 'HasCoralMap', 'HasSwampMap', 'HasCloverMap', 'HasAbyssMap', 'HasHangMap',
    'HasSongGateMap', 'HasHallsMap', 'HasWardMap', 'HasCogMap', 'HasLibraryMap', 'HasCradleMap', 'HasArboriumMap',
    'HasAqueductMap', 'HasWeavehomeMap',
    'HasBayTownMap', 'HasBaySeaMap', 'HasBlueIslandMap', 'HasBayFortMap', 'HasBayGalleonMap', 'HasBayKelpForestMap']);
  /* The endings, as the game keeps them seen in playerData.CompletedEndings: its CompletionState
     flags (Assembly-CSharp, read on 28-Sep-2026: Act2Regular 1, Act2Cursed 2, Act2SoulSnare 4,
     Act3Ending 8), in the wiki's order (Endings (Silksong)) and named by the game's text
     (ENDING_<letter>_NAME). ENDING_B, «Strung to Serve», is a cut ending: no flag, not here. */
  const ENDINGS = Object.freeze([
    { id: 'weaver-queen', bit: 1, key: 'A' }, { id: 'snared-silk', bit: 4, key: 'C' },
    { id: 'twisted-child', bit: 2, key: 'D' }, { id: 'sister-of-the-void', bit: 8, key: 'E' }]);
  /* The pieces go into a slot by a key that says what they are (the kind and where the save
     keeps them), not by their place in js/collectibles.js: a list regenerated after a patch
     (new pieces, another order) still finds the ones a slot saved before it. */
  const pieceKey = (p) => p[0] + ' ' + JSON.stringify(p[2]);
  const KEY_AT = new Map(CO.PIECES.map((p, i) => [pieceKey(p), i]));
  /* A piece whose check took in more of the save (['any', its old check, …]: the Memory Locket of
     «Volatile Flintbeetles», also had in Bone_10 in Act 3) is found in a slot kept before by its old one. */
  CO.PIECES.forEach((p, i) => {
    if (p[2][0] !== 'any') return;
    for (const c of p[2].slice(1)) if (!KEY_AT.has(p[0] + ' ' + JSON.stringify(c))) KEY_AT.set(p[0] + ' ' + JSON.stringify(c), i);
  });
  // A found way's key in a slot: a Tool's by its id, a moved piece or extra (js/spots.js ALSO) by what it is, as the pieces go.
  const foundKey = (k) => { const [cat, i] = k.split(':'); const x = cat === 'piece' ? CO.PIECES[i] : cat === 'extra' ? SP.EXTRAS[i] : null; return x ? cat + ' ' + pieceKey(x) : k; };
  const FOUND_AT = new Map(WHEN.map(([k]) => [foundKey(k), k]));
  const WISH_AT = new Map(CO.WISHES.map((w, i) => [pieceKey(w), i]));
  const NEED_AT = new Map((RQ.CHECKS || []).map((c, i) => [JSON.stringify(c), i]));
  // An extra by its key → its places in the list: a map had in two rooms is a mark in each, one check.
  const EXTRA_AT = new Map();
  SP.EXTRAS.forEach((x, i) => { const k = pieceKey(x); EXTRA_AT.set(k, [...(EXTRA_AT.get(k) || []), i]); });
  /* A slot kept before an extra's check took in more of the save (js/spots.js EXTRAS' more.was: a
     way also open by a flag, a room's masks also by their wall; design/03-redesign.md, step 6, the
     save checks) has it under its old check: what was had then is had now, as the new check holds
     whenever the old one did. Read silently; the slot's kept save, when there is one, reads it all
     again at the next start (js/app-saves.js refreshSlots). */
  /* Its checks in between too: what says it's had is added at the end of an 'any' (tools/gen-spots.js,
     the save checks), so each shorter one was a check once; a room's masks, one mask's at a time. */
  const earlier = (c) => (c[0] === 'any' ? c.slice(2, -1).map((_, n) => c.slice(0, n + 3))
    : c[0] === 'all' ? c.flatMap((l, n) => (Array.isArray(l) && l[0] === 'any' ? [c.map((x, m) => (m !== n ? x : l.length > 3 ? l.slice(0, -1) : l[1]))] : [])) : []);
  SP.EXTRAS.forEach((x, i) => {
    if (x[5] && x[5].was) for (const c of earlier(x[2])) { const k = x[0] + ' ' + JSON.stringify(c); if (!EXTRA_AT.has(k)) EXTRA_AT.set(k, [i]); }
    if (!x[5] || (!x[5].was && !x[5].wasKind)) return;
    // Its kind before too (more.wasKind: Slab_16's jail gate and Bone_12's cell doors were locks).
    const k = (x[5].wasKind || x[0]) + ' ' + JSON.stringify(x[5].was || x[2]);
    if (!EXTRA_AT.has(k)) EXTRA_AT.set(k, [i]);
  });
  // A wish's or an objective's mark (js/spots.js TASKS): its kind, room and check (the Bellbeast's
  // thirteen pins share a check), → its places in the list: the Silver Bells' seven drop spots in a
  // room share one key and one check, so the key stands for all of them (it kept only the last, and
  // twelve of the fourteen never showed done: design/03-redesign.md, step 6, the save checks, 1 A).
  const taskKey = (x) => x[0] + ' ' + x[3] + ' ' + JSON.stringify(x[2]);
  const TASK_AT = new Map();
  SP.TASKS.forEach((x, i) => { const k = taskKey(x); TASK_AT.set(k, [...(TASK_AT.get(k) || []), i]); });
  // meta.book: how many Journal entries the site read then (js/app-saves.js staleBook: a slot kept before Sea of Sorrow's has none).
  function toSnapshot(pd, sd = null, saved = null) {
    const snap = snapOf(game(pd, sd), { ...meta(pd), book: Object.keys(CO.JOURNAL).length, saved: Number.isFinite(saved) && saved > 0 ? saved : null });
    // The order of the rooms, which the lists above keep sorted: «Your run» on the Map (js/story.js).
    snap['pharloom.trail'] = (SS.story || require('./story.js')).trailOf(pd);
    return snap;
  }
  /* A game (game()'s or gameOf()'s: the lists by their places in today's data) and its profile
     (meta() and when it was saved) → the slot's keys. js/handoff.js makes a slot with it from the
     game a phone is handed. */
  function snapOf(g, m) {
    const progress = { ...g, pieces: g.pieces.map((i) => pieceKey(CO.PIECES[i])), wishes: g.wishes.map((i) => pieceKey(CO.WISHES[i])),
      extras: [...new Set(g.extras.map((i) => pieceKey(SP.EXTRAS[i])))], lostExtras: [...new Set(g.lostExtras.map((i) => pieceKey(SP.EXTRAS[i])))], tasks: [...new Set(g.tasks.map((i) => taskKey(SP.TASKS[i])))], elsewhere: [...new Set(g.elsewhere.map((i) => taskKey(SP.TASKS[i])))],
      foundNow: g.foundNow.map(foundKey), needs: g.needs.map((i) => JSON.stringify(RQ.CHECKS[i])) };
    for (const k of [...OWNED, 'journal']) delete progress[k];
    return {
      'pharloom.owned': JSON.stringify(Object.fromEntries(OWNED.map((k) => [k, g[k]]))),
      'pharloom.journal': JSON.stringify(g.journal),
      'pharloom.progress': JSON.stringify(progress),
      'pharloom.meta': JSON.stringify(m),
    };
  }
  const EMPTY = Object.freeze({ tools: [], gaveBack: [], crests: [], skills: [], arts: [], journal: {}, masks: 0, spools: 0, hearts: 0,
    needle: 0, kit: 0, pouch: 0, everbloom: false, seafarerUp: false, purse: {}, silkeaters: 0, rosaries: 0, shards: 0, farsight: false, hasJournal: false, items: {}, pieces: [], wishes: [], gauntlets: [], lit: [], act: 1, mapFlags: [], mapRead: false, mapVars: {}, bench: '', rested: true, marker: '', moored: 0, area: '', build: {},
    quests: [], taken: [], carried: {}, bellshrines: [], bells: [], lastJudge: false, phantom: false, caravan: 0, caravanFlags: [], caravanRead: false, doubleJump: false, laceTower: false,
    bellhomeKey: false, snareOffered: false, snarePieces: [], snareReady: false, endings: [], sentinel: {}, posting: {},
    visited: [], mapped: [], mappedRead: false, quill: true, mapAll: false, maps: [], cocoon: '', cocoonAt: [], extras: [], foundNow: [], foundRead: false, placesNow: [], placesRead: false, left: [], leftRead: false, lostExtras: [], bosses: [], coming: [], lostBosses: [], comingRead: false, lostGauntlets: [],
    tasks: [], elsewhere: [], steelSpots: [], peopleVars: {}, peopleHere: {}, evaSlots: 0, silkshot: '', cocoonRosaries: 0, opens: [], opensRead: false, needs: [], needsRead: false,
    reelGiven: [], reelNet: [], reelOnce: [], reelRead: false, feats: {}, lure: -1 });
  const parse = (v) => { try { const x = JSON.parse(v); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch (e) { return {}; } };
  /* The last games read, by their keys' text: the screens ask for the game many times a render
     (Free mode's Progress, two hundred), and reading it each time took a good part of one
     (22-Oct-2026). Each caller gets its own copy, so none changes another's. */
  const READ = [];
  /* A deep copy of plain data (objects, arrays, values). structuredClone where the browser has it;
     an old one lacks it (Chrome for Android before 98, an app's old webview: Footworn, Dec 2026),
     and there the whole page stopped drawing. js/app-fight.js copies its undo steps with it too. */
  const copy = (v) => Array.isArray(v) ? v.map(copy)
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)])) : v;
  const clone = typeof structuredClone === 'function' ? (v) => structuredClone(v) : copy;
  function gameOf(snap) {
    const s = snap || {};
    const owned = s['pharloom.owned'], progress = s['pharloom.progress'], journal = s['pharloom.journal'];
    let hit = READ.find((r) => r.owned === owned && r.progress === progress && r.journal === journal);
    if (!hit) {
      hit = { owned, progress, journal, game: readGame(s) };
      READ.unshift(hit);
      if (READ.length > 6) READ.pop();
    }
    return clone(hit.game);
  }
  // Each field only if it has the type an empty game gives it.
  function readGame(s) {
    const src = { ...parse(s['pharloom.owned']), ...parse(s['pharloom.progress']), journal: parse(s['pharloom.journal']) };
    const out = {};
    for (const [k, def] of Object.entries(EMPTY)) {
      const v = src[k];
      const ok = Array.isArray(def) ? Array.isArray(v) : typeof v === typeof def && v !== null;
      out[k] = ok ? v : (Array.isArray(def) ? [] : typeof def === 'object' ? {} : def);
    }
    // The held counts: only the items the list has, as whole numbers.
    out.purse = Object.fromEntries(CO.PURSE.map((p) => [p[0], Number.isInteger(out.purse[p[0]]) ? Math.max(0, out.purse[p[0]]) : 0]));
    out.silkeaters = Number.isInteger(out.silkeaters) ? Math.max(0, Math.min(EATERS, out.silkeaters)) : 0;
    out.items = Object.fromEntries(HELD.map((x) => [x.id, Number.isInteger(out.items[x.id]) ? Math.max(0, Math.min(x.max || 1, out.items[x.id])) : 0]));
    out.carried = Object.fromEntries(ASKED.filter((n) => Number.isInteger(out.carried[n]) && out.carried[n] > 0).map((n) => [n, out.carried[n]]));
    // The pieces by their keys → today's places in the list; a key the list no longer has is dropped.
    out.pieces = out.pieces.map((k) => KEY_AT.get(k)).filter((i) => i !== undefined);
    out.wishes = out.wishes.map((k) => WISH_AT.get(k)).filter((i) => i !== undefined);
    /* An area map's marks also by the maps the slot keeps (Has<Area>Map): a slot imported before
       the maps were marks (or before any mark of one) still has them. */
    const bought = new Set(out.maps.map((a) => 'Has' + a + 'Map'));
    out.extras = [...new Set([...out.extras.flatMap((k) => EXTRA_AT.get(k) || []),
      ...SP.EXTRAS.flatMap((x, i) => (x[0] === 'map' && x[2][0] === 'flag' && bought.has(x[2][1]) ? [i] : []))])].sort((a, b) => a - b);
    out.lostExtras = [...new Set(out.lostExtras.flatMap((k) => EXTRA_AT.get(k) || []))].filter((i) => !out.extras.includes(i)).sort((a, b) => a - b);
    out.tasks = [...new Set(out.tasks.flatMap((k) => TASK_AT.get(k) || []))].sort((a, b) => a - b);
    // A slot kept before it (or with a key gone) has none: the Map shows every place.
    out.elsewhere = [...new Set(out.elsewhere.flatMap((k) => TASK_AT.get(k) || []))].filter((i) => SP.TASKS[i][9]).sort((a, b) => a - b);
    out.gaveBack = out.gaveBack.filter((id) => CO.TOOLS[id]);
    out.reelGiven = RB.BUGS.map((b) => b.id).filter((id) => out.reelGiven.includes(id));
    out.reelNet = RB.BUGS.map((b) => b.id).filter((id) => out.reelNet.includes(id) && !out.reelGiven.includes(id));
    out.reelOnce = ONCE.map(([scene]) => scene).filter((s) => out.reelOnce.includes(s));
    if (![0, 1, 2].includes(out.lure)) out.lure = -1;
    // The Second Sentinel's fields, each of its type; a slot kept before has none (read false).
    const sn = out.sentinel, whole = (v) => (Number.isInteger(v) ? Math.max(0, v) : 0);
    out.sentinel = sn.read === true ? { read: true, woke: sn.woke === true, met: whole(sn.met), ready: sn.ready === true, clave: whole(sn.clave), pieces: whole(sn.pieces) } : {};
    const po = out.posting;
    out.posting = po.read === true ? { read: true, ...Object.fromEntries(POSTING.map((k) => [k, po[k] === true])), house: whole(po.house) } : {};
    out.foundNow = [...new Set(out.foundNow.map((k) => FOUND_AT.get(k)).filter(Boolean))];
    out.left = out.left.filter((v) => LEFT.some(([x]) => x === v));
    out.placesNow = out.placesNow.filter((k) => typeof k === 'string' && (SP.PLACES || {})[k.split('@')[0]]);
    out.steelSpots = out.steelSpots.filter((x) => typeof x === 'string' && /^[\w ()-]{1,64}$/.test(x));
    out.cocoonAt = out.cocoon ? fourNumbers(out.cocoonAt) : [];
    out.cocoonRosaries = out.cocoon && Number.isInteger(out.cocoonRosaries) ? Math.max(0, out.cocoonRosaries) : 0;
    // A fight's opening by its key; a slot kept before says nothing (opensRead false: the card then says what opens it only).
    out.opens = out.opens.filter((k) => typeof k === 'string' && SP.OPENS && SP.OPENS[k]);
    // The checks met by their text → today's places in js/requires.js CHECKS; one the list no longer has is dropped.
    out.needs = [...new Set(out.needs.map((k) => NEED_AT.get(k)).filter((i) => i !== undefined))].sort((a, b) => a - b);
    out.bosses = out.bosses.filter((id) => SP.BOSSES.some((b) => b[0] === id));
    out.coming = out.coming.filter((id) => SP.BOSSES.some((b) => b[0] === id && b[4] && b[4].coming));
    out.lostBosses = out.lostBosses.filter((id) => !out.bosses.includes(id) && SP.BOSSES.some((b) => b[0] === id && b[4] && b[4].lost));
    // The gauntlets go by their ids, the wiki's subpages: one the list no longer has is dropped.
    out.gauntlets = out.gauntlets.filter((id) => GA.GAUNTLETS.some((x) => x.id === id));
    out.lostGauntlets = out.lostGauntlets.filter((id) => !out.gauntlets.includes(id) && GA.GAUNTLETS.some((x) => x.id === id && x.lost));
    /* A slot kept before the save checks (design/03-redesign.md, step 6) has no word of the flags and
       bools some marks now also go by, but the slot itself says some of them: the bool or flag of a
       mark or boss had by that alone, the wishes complete, the Journal's kills. Each way, gauntlet,
       boss and wish place not had whose check holds by those is had too (the other lock of a cell
       door, a wall seen from another room, Mosshome's silk vines once the Bell Beast is beaten,
       Sinner's Road's first gauntlet once its key is taken, Last Dive by Lost Lace, the Act 3 Moss
       Mother by her kills), read three ways: holds, doesn't, or the slot can't say (then not had).
       Silent, and never against the save: a slot made today has all of these already. The rest
       waits for the slot's save to be read again (its kept copy at the next start, the live file,
       an import). */
    const knownBool = new Set(), knownFlag = new Set();
    const learn = (c) => { if (c[0] === 'bool') knownBool.add(c[1] + '\u0000' + c[2]); if (c[0] === 'flag') knownFlag.add(c[1]); };
    for (const i of out.extras) learn((SP.EXTRAS[i][5] && SP.EXTRAS[i][5].was) || SP.EXTRAS[i][2]);
    for (const b of SP.BOSSES) if (out.bosses.includes(b[0])) learn(b[2]);
    for (const x of GA.GAUNTLETS) if (out.gauntlets.includes(x.id)) learn(x.done);
    const done = new Set(out.quests);
    const killsOf = new Map(Object.entries(CO.JOURNAL).map(([id, name]) => [name, out.journal[id]]));
    const says = (c) => {
      switch (c[0]) {
        case 'bool': return knownBool.has(c[1] + '\u0000' + c[2]) ? true : null;
        case 'flag': return knownFlag.has(c[1]) ? true : null;
        case 'quest': return done.has(c[1]);
        case 'journal': return killsOf.has(c[1]) ? killsOf.get(c[1]) !== undefined : null;
        case 'kills': return killsOf.has(c[1]) ? (killsOf.get(c[1]) || 0) >= c[2] : null;
        case 'not': { const v = says(c[1]); return v === null ? null : !v; }
        case 'any': { const v = c.slice(1).map(says); return v.includes(true) ? true : v.includes(null) ? null : false; }
        case 'all': { const v = c.slice(1).map(says); return v.includes(false) ? false : v.includes(null) ? null : true; }
        default: return null;
      }
    };
    const more = (list, checks) => { const had = new Set(list); checks.forEach(([k, c]) => { if (!had.has(k) && says(c) === true) had.add(k); }); return [...had]; };
    out.extras = more(out.extras, SP.EXTRAS.map((x, i) => [i, x[2]]).filter(([i]) => SP.EXTRAS[i][5] && SP.EXTRAS[i][5].was)).sort((a, b) => a - b);
    out.tasks = more(out.tasks, SP.TASKS.map((x, i) => [i, x[2]])).sort((a, b) => a - b);
    out.bosses = more(out.bosses, SP.BOSSES.map((b) => [b[0], b[2]]));
    out.gauntlets = more(out.gauntlets, GA.GAUNTLETS.map((x) => [x.id, x.done]));
    out.lit = out.lit.filter((k) => LIGHTS.some((p) => pinKey(p) === k));
    out.mapFlags = out.mapFlags.filter((f) => MAP_VARY.includes(f));
    out.mapVars = Object.fromEntries(Object.entries(out.mapVars).filter(([k, x]) => MAP.VARS.includes(k) && mapValue(x, undefined) !== undefined));
    out.peopleVars = Object.fromEntries(Object.entries(out.peopleVars).filter(([k, x]) => PE.VARS.includes(k) && mapValue(x, undefined) !== undefined));
    out.peopleHere = Object.fromEntries(Object.entries(out.peopleHere).filter(([k, x]) => HERE_KEYS.has(k) && typeof x === 'boolean'));
    // A slot kept before the achievements has none (read false): its kept save reads them at the next start.
    out.feats = FE.clean(out.feats);
    return out;
  }
  // The posting fields that are bools (house is a number).
  const POSTING = ['relic', 'pavo', 'greeter', 'halfway', 'dancers', 'clawline', 'enclave', 'shakra', 'groal', 'sherma', 'ward', 'balm', 'clave2',
    'bay', 'couriersMet', 'abyss', 'entered', 'couriers', 'sub', 'attack', 'meego', 'gamorga'];
  const metaOf = (snap) => ({ version: '', time: 0, completion: 0, rosaries: 0, shards: 0, steel: false, dead: false, saved: null,
    ...parse((snap || {})['pharloom.meta']) });

  SS.savefile = { clone, ENDINGS, EMPTY, pinKey, pieceKey, SKILL_PD, ART_PD, decrypt, unwrap, read, readShared, meta, game, toSnapshot, snapOf, gameOf, metaOf, HERE_KEYS: [...HERE_KEYS], LIGHTS: LIGHTS.map(pinKey), MAP_AREAS: MAP_FLAGS.map((f) => f.slice(3, -3)),
    HELD: HELD.map((x) => x.id), POSTING: ['read', ...POSTING, 'house'], SENTINEL: ['read', 'woke', 'met', 'ready', 'clave', 'pieces'], importProps };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.savefile;
})();
