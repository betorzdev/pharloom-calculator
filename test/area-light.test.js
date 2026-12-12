/* Every area the Map draws has its own light (css/tokens.css --area-<id>-fill and -line), or is one
   of those known to have none, which fall back to the spotlight's bone. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

global.SS = global.SS || {};
for (const f of ['map', 'graph', 'collectibles', 'rooms']) require(`../js/${f}.js`);

test('every area on the Map has its light', () => {
  const css = fs.readFileSync(path.join(__dirname, '../css/tokens.css'), 'utf8');
  const has = (a, part) => css.includes(`--area-${a.toLowerCase().replace(/_/g, '-')}-${part}:`);
  const drawn = new Set(Object.entries(SS.map.ROOMS).filter(([, b]) => b[2] && b[3]).map(([s]) => SS.rooms.areaOf(s)).filter(Boolean));
  assert.ok(drawn.has('PHARLOOM_BAY') && drawn.size > 40, String(drawn.size));
  const without = [...drawn].filter((a) => !has(a, 'fill') || !has(a, 'line')).sort();
  assert.deepStrictEqual(without, ['ENCLAVE', 'ORGAN', 'WISP']);
});
