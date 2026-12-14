/* tools/map-point.js: a point of a scene on the map, for the generators (tools/gen-spots.js,
   tools/gen-people.js: one rule for both, 16-Oct-2026). As the game places a point of a scene on
   its map (GameMap.GetMapPosition, js/rooms.js mapPoint): x / width across its room's box and
   y / height up it, the scene's size its tk2dTileMap's (kb/data/game/pickups.json sizes).
     · A scene loaded over its room (greymoor_08_boss, aqueduct_05_caravan, the Flea Games'
       aqueduct_05_festival) has no size of its own and the room's coordinates: its point is the
       room's (hostOf).
     · A scene with a size of its own but no room on the map (an interior: Plinney's house, the
       Bellhome, the Skull Cave) is at the door it's entered by (Albert's choice, 21-Oct-2026, from
       the Map's audit; it was its door room's middle): the TransitionPoint into it
       (kb/data/game/entrances.json, tools/extract-entrances.py) in the room the Map files it under
       (js/rooms.js roomOf: the scene named without its last part, or ENTRANCE), placed as any point
       of that room (doorAt). Its own coordinates aren't its door room's, so everything inside it
       goes to that one point (Yarnaby's house, Belltown_Room_doctor, is filed by ENTRANCE under
       Wisp_03, its only door). An interior entered through another (the Craw Lake's second room,
       Room_CrowCourt_02, through Room_CrowCourt) is at that one's door, however many lie between
       (13-Dec-2026). With no such door, none: the Map puts it at that room's point.
     · A point well outside its room's box is something parked off the scene: none. One just
       outside (a foot under the scene's floor, a walker leaving by the edge) is brought in to it.
     · A room whose map draws only its two ends (ENDS: the shaft out of the Abyss, 1023 high, whose
       middle would fall over the Deep Docks): a point in either end goes as the game places it there,
       and one between them in the gap, in order up it (14-Dec-2026, a player's report).
   toRoom places a point in its own room only (no door): the benches against the map's pins and
   where Hornet wakes, which are the game's own pins in an interior.
   drawn(scene, x, y) says whether the Map draws that point of it as the scene's own room, parts
   included (kb/data/game/map-drawn.json, tools/map-drawn.py): in the open, not in the rock; null
   for a scene it draws nothing of. */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
require('../js/map.js');
require('../js/graph.js');
const R = require('../js/rooms.js');
const M = globalThis.SS.map;

const ROOM_OF = new Map(Object.entries(M.ROOMS).map(([k, r]) => [k.toLowerCase(), r]));
const DRAWN = path.join(__dirname, '..', 'kb', 'data', 'game', 'map-drawn.json');
const ENTRANCES = path.join(__dirname, '..', 'kb', 'data', 'game', 'entrances.json');

/* scene: [the part drawn as its top end, by its own box; the part its bottom end reaches up to]. */
const ENDS = { abyss_09: ['Abyss_09_top', 'Abyss_09_up_connection'] };
const drawnBox = (s) => {
  const e = M.PIECES.find((p) => p.s === s);
  if (!e) throw new Error(`map-point: the map draws no ${s} (ENDS)`);
  return M.CELLS[e.w[0][0]];
};
// own: the point by its room's box; f: how far down the scene it is, 0 to 1.
function betweenEnds([top, bottom], own, f) {
  const r = M.ROOMS[top], a = drawnBox(top), b = drawnBox(bottom), end = a[1] + a[3], start = b[1];
  const high = r[1] + f * r[3];
  if (own.y >= start) return own;
  if (high <= end) return { x: own.x, y: high };
  const from = (end - r[1]) / r[3], to = f + (start - own.y) / r[3];
  return { x: Math.min(Math.max(own.x, b[0]), b[0] + b[2]), y: end + ((f - from) / (to - from)) * (start - end) };
}

module.exports = (sizes, patch) => {
  if (!fs.existsSync(ENTRANCES)) throw new Error('map-point: kb/data/game/entrances.json is missing: run tools/extract-entrances.py');
  const E = JSON.parse(fs.readFileSync(ENTRANCES, 'utf8'));
  if (patch && E.patch !== patch) throw new Error(`map-point: entrances.json is of patch ${E.patch}, pickups.json of ${patch}: run tools/extract-entrances.py again`);
  const hostOf = (scene) => {
    let host = String(scene).toLowerCase();
    if (!sizes[host]) while (host.includes('_') && !(sizes[host] && ROOM_OF.get(host))) host = host.slice(0, host.lastIndexOf('_'));
    return host;
  };
  function toRoom(scene, x, y) {
    const host = hostOf(scene);
    const r = ROOM_OF.get(host), size = sizes[host];
    let p = r && size && x != null && y != null ? R.mapPoint(host, x, y, size[0], size[1]) : null;
    if (!p) return null;
    if (ENDS[host]) p = betweenEnds(ENDS[host], p, 1 - y / size[1]);
    const out = Math.max(r[0] - p.x, p.x - r[0] - r[2], 0) + Math.max(r[1] - p.y, p.y - r[1] - r[3], 0);
    if (out > 12) return null;
    const px = Math.min(Math.max(p.x, r[0]), r[0] + r[2]), py = Math.min(Math.max(p.y, r[1]), r[1] + r[3]);
    return [Math.round(px * 10) / 10, Math.round(py * 10) / 10];
  }
  // An interior: a scene with a tilemap of its own and no room on the map.
  const interior = (scene) => { const host = hostOf(scene); return !!sizes[host] && !ROOM_OF.get(host); };
  // An interior's door in the room the Map files it under, as a point of that room; null for anything else.
  function doorAt(scene) {
    if (!interior(scene)) return null;
    const room = R.roomOf(scene);
    if (!room) return null;
    // Room by room outwards, the nearest first: through the interiors filed under the same room alone.
    const seen = new Set([hostOf(scene)]);
    for (const at of seen) {
      const ways = (E.doors[at] || []).filter(([s]) => (R.roomOf(s) || {}).scene === room.scene);
      const door = ways.find(([s]) => ROOM_OF.get(s));
      if (door) return toRoom(door[0], door[2], door[3]);
      for (const [s] of ways) if (interior(s)) seen.add(hostOf(s));
    }
    return null;
  }
  const toMap = (scene, x, y) => (interior(scene) ? doorAt(scene) : toRoom(scene, x, y));
  let rooms = null;
  function drawn(scene, x, y) {
    if (!rooms) rooms = new Map(Object.entries(JSON.parse(fs.readFileSync(DRAWN, 'utf8')).rooms));
    const k = hostOf(scene), r = rooms.get(k);
    if (!r) return null;
    if (typeof r[4] === 'string') r[4] = zlib.inflateSync(Buffer.from(r[4], 'base64'));
    const px = Math.floor(x) - r[0], py = Math.floor(y) - r[1];
    return px >= 0 && py >= 0 && px < r[2] && py < r[3] && !!(r[4][py * Math.ceil(r[2] / 8) + (px >> 3)] & (128 >> (px & 7)));
  }
  return { hostOf, drawn, toMap, toRoom, doorAt, interior, ROOM_OF };
};
