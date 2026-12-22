/* js/way-fixes.js: the way finder's corrections by hand, room by room: WRITTEN by the ways tool's
   audit (#view=map&ways=1, its Rooms; saved through `npm run admin`, tools/admin.js), or pasted
   from its Copy. Not generated. js/paths.js reads the game's terrain for which of a room's doors
   Hornet can walk between (tools/extract-terrain.py); this says where it's wrong.
   A door is named by the scene it leads to, as js/graph.js names it; where a room has two doors or
   more to the same scene, by its point on the map too ('Library_02@1663,662', whole map px). No
   place in a list: nothing to follow when the data is regenerated, and `npm test` says when a name
   no longer names a door.
     apart   a scene → [[door, door]…]: no way between the two in that room, whatever its terrain
             says (a lever that turns the room, a gate that opens from one side only)
     joined  a scene → [[door, door]…]: a way between the two, though its terrain keeps them apart
     seen    a scene → true: looked at in the audit, right as it is
   The body of FIXES is rewritten whole by format() (scenes sorted, one per line): keep its shape. */
(() => {
  'use strict';
  const SS = globalThis.SS || (globalThis.SS = {});
  const FIXES = {
    apart: {
    },
    joined: {
    },
    seen: {
    },
  };

  // FIXES as this file writes it, from `  const FIXES = {` to its `  };`.
  const q = (s) => JSON.stringify(s);
  function format(f) {
    const pairs = (m) => Object.keys(m || {}).sort().map((k) => `      ${q(k)}: [${m[k].map(([a, b]) => `[${q(a)}, ${q(b)}]`).join(', ')}],`);
    const seen = Object.keys(f.seen || {}).sort().map((k) => `      ${q(k)}: true,`);
    const block = (name, lines) => `    ${name}: {\n${lines.map((l) => l + '\n').join('')}    },\n`;
    return `  const FIXES = {\n${block('apart', pairs(f.apart))}${block('joined', pairs(f.joined))}${block('seen', seen)}  };`;
  }

  SS.wayFixes = { FIXES, format };
  if (typeof module !== 'undefined' && module.exports) module.exports = SS.wayFixes;
})();
