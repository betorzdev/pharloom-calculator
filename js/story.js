/* js/story.js: the story of a run, for «Your run» on the Map (js/app-run.js; the study and
   Albert's picks are design/150-run-story-study.md).

   Two sources, neither of them kept whole:
   1. The save itself. scenesVisited and scenesMapped only ever grow at the end, so their order is
      the order Hornet first walked into each room and the order the game mapped them. js/savefile.js
      keeps it in pharloom.trail (trailOf): each list as the places of its rooms in the sorted list
      pharloom.progress already keeps, two base-36 digits a room.
   2. The game's Auto Saves (RESTORE_SAVE_SELECTION_TITLE): Restore_Points#/restoreData#.dat, a whole
      save each, written at an event (EVENTS) and dated. The game keeps the last 20 and the act
      starts. Each one the player adds is cut down here (pointOf) to what the Map needs to draw it
      again and what its moment shows, and kept in pharloom.story (write), never the save itself.

   A point belongs to a save when its rooms are where the save's begin (fits): the folder's number
   says nothing (Restore_Points4 needn't be user4.dat's). The site's ids, never the language: the
   screen (js/app-run.js) picks the names. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const D = SS.data || require('./data.js');
  const CO = SS.collectibles || require('./collectibles.js');
  const R = SS.rooms || require('./rooms.js');
  const G = SS.graph || require('./graph.js');
  const M = SS.map || require('./map.js');
  // Read when it's used: js/savefile.js asks this file for trailOf as it loads.
  const F = () => SS.savefile || require('./savefile.js');

  /* ── The save's order ──────────────────────────────────────────────────── */
  const VALID = /^[\w ()-]{1,64}$/;   // the rooms js/savefile.js keeps (its visited and scenes())
  const firsts = (list) => {
    const out = [], seen = new Set();
    for (const x of Array.isArray(list) ? list : []) if (typeof x === 'string' && VALID.test(x) && !seen.has(x)) { seen.add(x); out.push(x); }
    return out;
  };
  // A list in its order, as the places of its rooms in the same rooms sorted: the width first.
  function encode(order) {
    const sorted = [...order].sort(), at = new Map(sorted.map((s, i) => [s, i]));
    const w = sorted.length <= 36 * 36 ? 2 : 3;
    return w + order.map((s) => at.get(s).toString(36).padStart(w, '0')).join('');
  }
  function decode(code, sorted) {
    if (typeof code !== 'string' || !code || !Array.isArray(sorted)) return null;
    const w = Number(code[0]), out = [];
    if (!(w === 2 || w === 3) || (code.length - 1) % w) return null;
    for (let i = 1; i < code.length; i += w) {
      const s = sorted[parseInt(code.slice(i, i + w), 36)];
      if (typeof s !== 'string') return null;
      out.push(s);
    }
    return out.length === sorted.length ? out : null;
  }
  // pharloom.trail for a save (js/savefile.js toSnapshot).
  const trailOf = (pd) => JSON.stringify({ v: encode(firsts(pd && pd.scenesVisited)), m: encode(firsts(pd && pd.scenesMapped)) });
  // The rooms in the order she first walked in, and in the order the game mapped them, from a game
  // and its pharloom.trail; null where it can't be read (a game handed over by QR has none).
  function trail(g, code) {
    let x = null;
    try { x = JSON.parse(code || 'null'); } catch (e) { x = null; }
    if (!g || !x || typeof x !== 'object') return null;
    const v = decode(x.v, g.visited);
    return v ? { v, m: decode(x.m, g.mapped) || [] } : null;
  }

  /* ── What each Auto Save was written for ───────────────────────────────── */
  /* The game's AutoSaveName (read in Assembly-CSharp.dll, 1.1.33339): each event with its label as
     the Auto Saves menu lists it (its own key in the text) and the thing it was for: a Crest, a Silk
     Skill or an ability by its id in js/data.js, else a picture and the thing's game name. */
  const piece = (id, name) => ({ pic: `assets/icons/pieces/${id}.webp`, name });
  const SEA = 'assets/sea-of-sorrow/compass.webp';
  const EVENTS = {
    ACT_1: { act: 1, label: { es: 'Acto1Inicio', en: 'Act1Start', key: 'ACT_1' } },
    ACT_2: { act: 2, label: { es: 'Acto2Inicio', en: 'Act2Start', key: 'ACT_2' } },
    ACT_3: { act: 3, label: { es: 'Acto3Inicio', en: 'Act3Start', key: 'ACT_3' } },
    GAINED_SILKSPEAR: { skill: 'silkspear', label: { es: 'ObtLanzasedeña', en: 'GotSilkspear', key: 'GAINED_SILKSPEAR' } },
    GAINED_THREADSPHERE: { skill: 'thread-storm', label: { es: 'ObtTormentahilos', en: 'GotThreadStorm', key: 'GAINED_THREADSPHERE' } },
    GAINED_SILKCHARGE: { skill: 'sharpdart', label: { es: 'ObtDardoveloz', en: 'GotSharpdart', key: 'GAINED_SILKCHARGE' } },
    GAINED_PARRY: { skill: 'cross-stitch', label: { es: 'ObtPuntocruz', en: 'GotCrossStitch', key: 'GAINED_PARRY' } },
    GAINED_RUNE_BOMB: { skill: 'rune-rage', label: { es: 'ObtFuriarúnica', en: 'GotRuneRage', key: 'GAINED_RUNE_BOMB' } },
    GAINED_SILKNEEDLE: { skill: 'pale-nails', label: { es: 'ObtUñaspálidas', en: 'GotPaleNails', key: 'GAINED_SILKNEEDLE' } },
    GAINED_SPRINT: { art: 'swift-step', label: { es: 'ObtPasoágil', en: 'GotSwiftStep', key: 'GAINED_SPRINT' } },
    GAINED_BROLLY: { art: 'drifters-cloak', label: { es: 'ObtCapaerrante', en: 'GotDrifterCloak', key: 'GAINED_BROLLY' } },
    GAINED_WALLJUMP: { art: 'cling-grip', label: { es: 'ObtAgarrepinza', en: 'GotClingGrip', key: 'GAINED_WALLJUMP' } },
    GAINED_HARPOON: { art: 'clawline', label: { es: 'ObtGarraelongada', en: 'GotClawline', key: 'GAINED_HARPOON' } },
    GAINED_SUPER_JUMP: { art: 'silk-soar', label: { es: 'ObtVuelosedeño', en: 'GotSilkSoar', key: 'GAINED_SUPER_JUMP' } },
    GAINED_DOUBLE_JUMP: { art: 'faydown-cloak', label: { es: 'ObtCapaFay', en: 'GotFayCloak', key: 'GAINED_DOUBLE_JUMP' } },
    GAINED_NEEDOLIN: { art: 'needolin', label: { es: 'ObtAgujolín', en: 'GotNeedolin', key: 'GAINED_NEEDOLIN' } },
    GAINED_SLYTHSONG: { art: 'sylphsong', label: { es: 'ObtSilfonía', en: 'GotSylphsong', key: 'GAINED_SLYTHSONG' } },
    GAINED_MELODY_BEAST: { art: 'beastling-call', label: { es: 'AprMelodíaBestia', en: 'LearntBeastMelody', key: 'GAINED_MELODY_BEAST' } },
    GAINED_MELODY_DEEP: { art: 'elegy-of-the-deep', label: { es: 'AprMelodíaProf', en: 'LearntDeepMelody', key: 'GAINED_MELODY_DEEP' } },
    GAINED_REAPER: { crest: 'reaper', label: { es: 'ObtBlasónParca', en: 'GotReaperCrest', key: 'GAINED_REAPER' } },
    GAINED_WANDERER: { crest: 'wanderer', label: { es: 'ObtBlasónErrante', en: 'GotWandererCrest', key: 'GAINED_WANDERER' } },
    GAINED_BEAST: { crest: 'beast', label: { es: 'ObtBlasónBestia', en: 'GotBeastCrest', key: 'GAINED_BEAST' } },
    GAINED_WITCH: { crest: 'witch', label: { es: 'ObtBlasónBruja', en: 'GotWitchCrest', key: 'GAINED_WITCH' } },
    GAINED_TOOMASTER: { crest: 'architect', label: { es: 'ObtBlasónArquit', en: 'GotArchitectCrest', key: 'GAINED_TOOMASTER' } },
    GAINED_SHAMAN: { crest: 'shaman', label: { es: 'ObtBlasónChamán', en: 'GotShamanCrest', key: 'GAINED_SHAMAN' } },
    GAINED_SEAFARER: { crest: 'seafarer', label: { es: 'ObtBlasónNavegante', en: 'GotSeafarerCrest', key: 'GAINED_SEAFARER' } },
    UPGRADED_SEAFARER: { crest: 'seafarer', pic: 'assets/icons/crests/seafarer-2.webp', label: { es: 'EvolBlasónNavegante', en: 'EvolvedSeafarerCrest', key: 'UPGRADED_SEAFARER' } },
    // The Crest the Greyroot leaves (the Witch's, cursed): the game names it only in this label.
    GAINED_CURSE: { pic: 'assets/crests/cursed.webp', name: { es: 'Maldita', en: 'Cursed', key: 'GAINED_CURSE' }, label: { es: 'Maldita', en: 'Cursed', key: 'GAINED_CURSE' } },
    GAINED_MELODY_CONDUCTOR: { ...piece('melody-conductor', { es: 'Melodía de los Directores', en: "Conductor's Melody", key: 'SQ_MELODY_CONDUCTOR_NAME' }), label: { es: 'ApreMelodíaDirect', en: 'LearntConductMelody', key: 'GAINED_MELODY_CONDUCTOR' } },
    GAINED_MELODY_LIBRARIAN: { ...piece('melody-librarian', { es: 'Melodía de los Guardianes de las Bóvedas', en: "Vaultkeeper's Melody", key: 'SQ_MELODY_LIBRARIAN_NAME' }), label: { es: 'ApreMelodíaBov', en: 'LearntVaultMelody', key: 'GAINED_MELODY_LIBRARIAN' } },
    GAINED_MELODY_ARCHITECT: { ...piece('melody-architect', { es: 'Melodía de los Arquitectos', en: "Architect's Melody", key: 'SQ_MELODY_ARCHITECT_NAME' }), label: { es: 'ApreMelodíaMec', en: 'LearntCogMelody', key: 'GAINED_MELODY_ARCHITECT' } },
    // The three melodies open the lift up to the Cradle: the place is the thing.
    UNLOCKED_MELODY_LIFT: { pic: 'assets/icons/pieces/melody-conductor.webp', name: { es: 'La Cuna', en: 'The Cradle', key: 'CRADLE' }, label: { es: 'AbiAscenCuna', en: 'OpenCradleLift', key: 'UNLOCKED_MELODY_LIFT' } },
    GAINED_HEART_CORAL: { ...piece('heart-coral', { es: 'Corazón de corteza', en: 'Encrusted Heart', key: 'INV_NAME_HEART_CORAL' }), label: { es: 'KhannDerrot', en: 'DefeatedKhann', key: 'GAINED_HEART_CORAL' } },
    GAINED_HEART_BLOOM: { ...piece('heart-bloom', { es: 'Corazón de polen', en: 'Pollen Heart', key: 'INV_NAME_HEART_BLOOM' }), label: { es: 'NylethDerrot', en: 'DefeatedNyleth', key: 'GAINED_HEART_BLOOM' } },
    GAINED_HEART_HUNTER: { ...piece('heart-hunter', { es: 'Corazón de cazadora', en: "Hunter's Heart", key: 'INV_NAME_HEART_HUNTER' }), label: { es: 'KarmelitaDerrot', en: 'DefeatedKarmelita', key: 'GAINED_HEART_HUNTER' } },
    GAINED_HEART_CLOVER: { ...piece('heart-clover', { es: 'Corazón siamés', en: 'Conjoined Heart', key: 'INV_NAME_HEART_CLOVER' }), label: { es: 'BailTrifoliosDerrot', en: 'DefeatedCloverDancers', key: 'GAINED_HEART_CLOVER' } },
    GAINED_WHITE_FLOWER: { pic: 'assets/icons/items/everbloom.webp', name: { es: 'Siempreviva', en: 'Everbloom', key: 'INV_NAME_WHITE_FLOWER' }, label: { es: 'ObtFlorblanca', en: 'GotWhiteFlower', key: 'GAINED_WHITE_FLOWER' } },
    SAVED_BELLHART: { name: { es: 'Campanilla', en: 'Bellhart', key: 'BELLTOWN' }, label: { es: 'CampanillaSalvada', en: 'SavedBellhart', key: 'SAVED_BELLHART' } },
    SLAB_CAPTURED: { name: { es: 'Enjaulada', en: 'Caged', key: 'SLAB_CAPTURED' }, label: { es: 'Enjaulada', en: 'Caged', key: 'SLAB_CAPTURED' } },
    OCEAN_BEGINNING: { pic: SEA, name: { es: 'Mar del Pesar', en: 'Sea of Sorrow', key: 'UI_MENU_EXTRA_SOS' }, label: { es: 'OcéanoDescubierto', en: 'DiscoveredOcean', key: 'OCEAN_BEGINNING' } },
    PRE_ARMADA: { pic: SEA, name: { es: 'Roca Eclosión', en: 'Hatchery Rock', key: 'BAY_ARMADA' }, label: { es: 'PreRocaEclosión', en: 'PreHatcheryRock', key: 'PRE_ARMADA' } },
  };
  // The act starts' names, as the game titles each act (ACT_n_SUPER over ACT_n_NAME).
  const ACTS = {
    1: { sup: { es: 'ACTO 1', en: 'ACT 1', key: 'ACT_1_SUPER' }, name: { es: 'TELALEJANA', en: 'PHARLOOM', key: 'ACT_1_NAME' } },
    2: { sup: { es: 'ACTO 2', en: 'ACT 2', key: 'ACT_2_SUPER' }, name: { es: 'CIUDADELA MELODIOSA', en: 'CITADEL OF SONG', key: 'ACT_2_NAME' } },
    3: { sup: { es: 'ACTO 3', en: 'ACT 3', key: 'ACT_3_SUPER' }, name: { es: 'ABISMO', en: 'ABYSS', key: 'ACT_3_NAME' } },
  };
  // The game's own name for its Auto Saves (its menu's title), for the screen's ask.
  const AUTO_SAVES = { es: 'Guardados automáticos', en: 'Auto Saves', key: 'RESTORE_SAVE_SELECTION_TITLE' };
  const byId = (list, id) => list.find((x) => x.id === id) || null;
  // What an event shows: { pic, name } (name { es, en }), or the act's; null for one the game added after this list.
  function eventOf(id) {
    const e = EVENTS[id];
    if (!e) return null;
    if (e.act) return { act: e.act, name: ACTS[e.act].name, sup: ACTS[e.act].sup, label: e.label };
    const x = e.crest ? byId(D.CRESTS, e.crest) : e.skill ? byId(D.SKILLS, e.skill) : e.art ? byId(D.ARTS, e.art) : null;
    const pic = e.pic || (e.crest ? `assets/icons/crests/${e.crest}.webp` : e.skill ? `assets/icons/skills-inv/${e.skill}.webp` : e.art ? `assets/icons/arts/${e.art}.webp` : '');
    return { pic, name: e.name || (x && x.name) || null, label: e.label };
  }

  /* ── A point ───────────────────────────────────────────────────────────── */
  /* The area a point is in: the save's currentArea, or the room's, where the game's is a sub-zone
     with no area of its own (read on Albert's 23 points, 21-Dec-2026). */
  const AREA_FIX = { BAY_FORT: 'BAY_LOCATION_FORT', BAY_SHIP: 'AREA_PIRATE_FLAGSHIP', Organ_01: 'ORGAN', Shellwood_11b: 'SHELLWOOD', Ant_Queen: 'HUNTERS_MARCH', Tut_01: 'MOSSCAVE' };
  function areaOf(scene, current, event) {
    if (event === 'PRE_ARMADA') return 'PHARLOOM_BAY';
    const a = AREA_FIX[scene] || AREA_FIX[current] || (current && CO.AREAS[current] ? current : R.areaOf(scene));
    return a && CO.AREAS[a] ? a : '';
  }
  // The things a moment shows that came since the one before: by kind:id.
  const thingsOf = (g) => [...g.tools.map((x) => 'tool:' + x), ...g.crests.map((x) => 'crest:' + x), ...g.skills.map((x) => 'skill:' + x),
    ...g.arts.map((x) => 'art:' + x), ...(g.bosses || []).map((x) => 'boss:' + x)];
  /* How far a point is along a save's order (order: one of trail()'s lists): its rooms are the
     save's first ones, give or take three. The game takes a memory's room off the list when the
     memory ends and puts it back at the end if Hornet goes in again (Memory_First_Sinner, on
     Albert's third save), so a room or two can be missing, or be later in the save. */
  const SLACK = 3;
  function along(own, order) {
    const mine = new Set(own);
    let n = 0;
    while (n < order.length && mine.has(order[n])) n++;
    return { n, ok: own.length - n <= SLACK };
  }
  // Whether an Auto Save (its playerData) belongs to a save: its rooms are where the save's begin, and it's no later.
  function fits(pd, tr, time, profile = null) {
    if (!pd || !tr || (profile != null && pd.profileID != null && pd.profileID !== profile)) return false;
    const v = along(firsts(pd.scenesVisited), tr.v);
    return v.ok && v.n > 0 && F().meta(pd).time <= time + 1;
  }
  /* An Auto Save cut down to its moment, for a save whose order is tr: its number, day and event;
     the hours played and the game's %; where Hornet was (the game's fields for js/rooms.js
     restPoint); how far along the save's two orders the Map was (nv, nm, and the last room, which
     says whether a later save still starts the same way); the maps bought and the Map's flags; and
     the things it had (thingsOf). */
  function pointOf(pd, sd, restore, tr) {
    const g = F().game(pd, sd), m = F().meta(pd);
    const v = along(firsts(pd.scenesVisited), tr.v), mp = along(firsts(pd.scenesMapped), tr.m);
    return {
      n: restore && Number.isInteger(restore.number) ? restore.number : null,
      d: (restore && restore.date) || '', e: (restore && restore.event) || '',
      t: Math.round(m.time), p: Math.round(m.completion),
      a: areaOf(typeof pd.respawnScene === 'string' ? pd.respawnScene : '', typeof pd.currentArea === 'string' ? pd.currentArea : '', restore && restore.event),
      k: g.act, b: g.bench, r: g.rested, mk: g.marker, mo: g.moored, all: g.mapAll, q: g.quill,
      nv: v.n, lv: tr.v[v.n - 1] || '', nm: mp.n, maps: [...g.maps], mv: { ...g.mapVars }, has: thingsOf(g),
    };
  }

  /* ── pharloom.story ────────────────────────────────────────────────────── */
  /* { pts: [point…] } in the order they were played, each one's maps and things as bits over the
     lists the story keeps once (ids, maps): two dozen points are a few KB. */
  const bits = (list, all) => { const on = new Set(list); let out = ''; for (let i = 0; i < all.length; i += 4) { let n = 0; for (let j = 0; j < 4; j++) if (on.has(all[i + j])) n |= 1 << j; out += n.toString(16); } return out; };
  const unbits = (hex, all) => { const out = []; for (let i = 0; i < (hex || '').length; i++) { const n = parseInt(hex[i], 16); for (let j = 0; j < 4; j++) if (n & (1 << j) && all[i * 4 + j] != null) out.push(all[i * 4 + j]); } return out; };
  function write(story) {
    const pts = (story && story.pts) || [];
    if (!pts.length) return null;
    const ids = [...new Set(pts.flatMap((p) => p.has))], maps = [...new Set(pts.flatMap((p) => p.maps))];
    return JSON.stringify({ ids, maps, vars: M.VARS, pts: pts.map(({ has, maps: m, mv, ...p }) => ({ ...p, h: bits(has, ids), mp: bits(m, maps), mv: M.VARS.map((k) => (mv && k in mv ? mv[k] : null)) })) });
  }
  function read(text) {
    let x = null;
    try { x = JSON.parse(text || 'null'); } catch (e) { x = null; }
    if (!x || !Array.isArray(x.pts) || !Array.isArray(x.ids) || !Array.isArray(x.maps)) return { pts: [] };
    const vars = Array.isArray(x.vars) ? x.vars : M.VARS;
    const pts = x.pts.filter((p) => p && typeof p === 'object' && Number.isFinite(p.t) && Number.isFinite(p.nv))
      .map(({ h, mp, mv, ...p }) => ({ ...p, has: unbits(h, x.ids), maps: unbits(mp, x.maps),
        mv: Object.fromEntries(vars.map((k, i) => [k, Array.isArray(mv) ? mv[i] : null]).filter(([, v]) => v != null)) }));
    return { pts };
  }
  /* The story kept with the points just read: the ones that still fit the save (its order still
     starts with their rooms, they're no later), one per moment (the same play time and event: the
     same Auto Save read twice), in the order they were played. */
  function merge(story, added, tr, time) {
    const all = [...((story && story.pts) || []), ...(added || [])];
    const out = new Map();
    for (const q of all) {
      if (!tr || q.t > time + 1) continue;
      // Its last room where the order has it now: a memory's room gone from before it moves it back.
      const at = q.nv ? tr.v.indexOf(q.lv) : -1;
      if (q.nv && (at < 0 || Math.abs(at + 1 - q.nv) > SLACK)) continue;
      const p = q.nv && at + 1 !== q.nv ? { ...q, nv: at + 1 } : q;
      out.set(p.t + ' ' + p.e, p);
    }
    return { pts: [...out.values()].sort((a, b) => a.t - b.t || (a.n || 0) - (b.n || 0)) };
  }
  /* A slot's story when its save is imported again (js/saves.js importTo): the points that still
     fit the new save (merge), or null. snap: the slot's new keys. */
  function keep(text, snap) {
    if (!text || !snap) return null;
    const g = F().gameOf(snap), tr = trail(g, snap['pharloom.trail']);
    return tr ? write(merge(read(text), [], tr, F().metaOf(snap).time)) : null;
  }
  // The game as the Map draws it at a point: the save's, with the map of then.
  const gameAt = (own, p, tr) => ({ ...own, visited: tr.v.slice(0, p.nv), mapped: tr.m.slice(0, p.nm), mappedRead: true, maps: p.maps, mapVars: p.mv,
    mapAll: !!p.all, quill: p.q !== false, bench: p.b, rested: p.r !== false, marker: p.mk || '', moored: p.mo || 0, act: p.k || own.act });

  /* ── The thread ────────────────────────────────────────────────────────── */
  /* How she went from each room to the next in the order: through a door (1), through rooms she
     already knew (their points, up to four between), or a jump (0: a Bellway, a ride, a respawn),
     where the thread breaks. From js/graph.js, both ways (a drop is one way, a climb back isn't
     always). Each room with its point on the map, or null if it's on none, and the rooms walked from the
     one before to it, both in (for its line through the doors: js/app-run.js weave). */
  function links(order) {
    const low = new Map(Object.keys(G).map((k) => [k.toLowerCase(), k]));
    const back = new Map();
    for (const [a, l] of Object.entries(G)) for (const b of l) { const k = b.toLowerCase(); if (!back.has(k)) back.set(k, []); back.get(k).push(a.toLowerCase()); }
    const near = new Map();
    const nb = (s) => {
      if (!near.has(s)) near.set(s, new Set([...(G[low.get(s)] || []).map((x) => x.toLowerCase()), ...(back.get(s) || [])]));
      return near.get(s);
    };
    const xy = (s) => { const r = R.roomOf(s); return r ? [Math.round(r.x), Math.round(r.y)] : null; };
    const name = (k) => low.get(k) || k;
    const key = (s) => String(R.graphScene(s) || s).toLowerCase();
    function way(a0, b0) {
      const a = key(a0), b = key(b0);
      if (a === b) return [1, null];
      if (nb(a).has(b)) return [1, [name(a), name(b)]];
      const prev = new Map([[a, null]]), q = [[a, 0]];
      while (q.length) {
        const [x, d] = q.shift();
        if (d >= 5) continue;
        for (const y of nb(x)) {
          if (prev.has(y)) continue;
          prev.set(y, x);
          if (y === b) {
            const out = [];
            for (let z = prev.get(y); z && z !== a; z = prev.get(z)) out.unshift(z);
            return [out.map((z) => xy(name(z))).filter(Boolean), [a, ...out, b].map(name)];
          }
          q.push([y, d + 1]);
        }
      }
      return [0, null];
    }
    return order.map((s, j) => [xy(s), ...(j ? way(order[j - 1], s) : [0, null])]);
  }
  /* The thread's path through the rooms from..to (indices in links()): a ride longer than this
     (the Seaswimmer, a lift across an area) draws none, as a jump. With a room's line (its fourth, from
     the point of the one before to its own), the thread goes by it. */
  const RIDE = 520;
  function path(rooms, from, to) {
    let d = '', last = null;
    for (let j = Math.max(0, from - 1); j < Math.min(to, rooms.length); j++) {
      const [p, link, , line] = rooms[j];
      if (!p) { last = null; continue; }
      if (last && line) { d += line; last = p; continue; }
      const pts = last && link ? [...(Array.isArray(link) ? link : []), p] : [];
      if (pts.length && pts.every((v, n) => Math.hypot(v[0] - (n ? pts[n - 1][0] : last[0]), v[1] - (n ? pts[n - 1][1] : last[1])) < RIDE)) d += pts.map((v) => `L${v[0]} ${v[1]}`).join('');
      else d += `M${p[0]} ${p[1]}`;
      last = p;
    }
    return d;
  }

  SS.story = { EVENTS, ACTS, AUTO_SAVES, eventOf, trailOf, trail, firsts, thingsOf, fits, pointOf, read, write, merge, keep, gameAt, links, path, areaOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.story;
})();
