/* tools/follow-fixes.js and tools/js-lex.js: the hand-written requirements in tools/gen-requires.js
   (HAND, EVENTS…) name marks by their place in a generated list ('extra:1050', 'pin:94', 'piece:7'),
   so they follow the marks when a generator shifts a list, as js/map-fixes.js does, in the same pass.
   No game data is needed beyond today's lists. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const FF = require('../tools/follow-fixes.js');
const { mapSource } = require('../tools/js-lex.js');
const SP = require('../js/spots.js');
const CO = require('../js/collectibles.js');
const PE = require('../js/people.js');
const M = require('../js/map.js');

const OWN = { collectibles: CO, spots: SP, people: PE, map: M };
const SRC = path.join(__dirname, '..', 'tools', 'gen-requires.js');
const plain = (v) => JSON.parse(JSON.stringify(v));
const list = (prefix, items) => ({ prefix, items, scene: (x) => x[1], tiers: [{ id: (x) => [x[0], x[1]] }, { id: (x) => [x[1]], loose: true }] });
const A = [['a', 'R1'], ['b', 'R2'], ['c', 'R3']];
const INSERTED = [A[0], ['new', 'R9'], A[1], A[2]];

test('js-lex: only strings and comments are handed over, the rest comes back byte for byte', () => {
  const src = [
    "const a = 'x:1'; // y:2",
    'const b = "x:3" + `t ${ f(\'x:4\') } x:5`;',
    "const re = /'x:6'/g, d = a / 2; /* x:7 */ const e = d / 3 / 4;",
    "const f = '\\'x:8';",
  ].join('\n');
  const seen = [];
  const out = mapSource(src, { string: (b) => { seen.push('s' + b); }, comment: (b) => { seen.push('c' + b); } });
  assert.equal(out, src);
  assert.deepEqual(seen, ["sx:1", 'c// y:2', 'sx:3', 'st ', "sx:4", 's x:5', 'c/* x:7 */', "s\\'x:8"]);
  // Rewriting the strings changes them and nothing else (the comments, the regex and the division stay).
  assert.equal(mapSource(src, { string: (b) => b.toUpperCase() }), src.replace('x:1', 'X:1').replace('x:3', 'X:3').replace('x:4', 'X:4').replace('t ${', 'T ${').replace('} x:5', '} X:5').replace("\\'x:8", "\\'X:8"));
  assert.throws(() => mapSource("const a = 'open;\n", {}), /left open/);
});

test('follow source: a key in a string follows its mark, the rest of the file stays as it was', () => {
  const src = [
    "/* header: 'e:2' is an example */",
    'const HAND = {',
    "  // Row b: its source, EXTRAS[1] (e:1 here) and the wiki",
    "  'e:1': ['art:x', 'e:2'],",
    "  'e:2:found': ['art:y'], 'e:0': [], 'other:2': [], 'tools:e:2x': [],",
    "  'e:1,e:2': 'both',",
    '};',
    "const re = /^e:(\\d+)$/, key = 'e:' + i;",
  ].join('\n');
  const r = FF.followSource(src, [list('e:', A)], [list('e:', INSERTED)], 'x.js');
  assert.deepEqual(r.problems, []);
  assert.equal(r.text, src
    .replace("'e:1': ['art:x', 'e:2']", "'e:2': ['art:x', 'e:3']")
    .replace("'e:2:found'", "'e:3:found'")
    .replace("'e:1,e:2'", "'e:2,e:3'")
    .replace('// Row b: its source, EXTRAS[1] (e:1 here)', '// Row b: its source, EXTRAS[1] (e:2 here)')
    .replace("'e:2' is an example", "'e:3' is an example"));
  assert.deepEqual(r.changes.map((c) => c.from + '>' + c.to + ' x' + c.n).sort(), ['e:1>e:2 x2', 'e:2>e:3 x3'].sort());
});

test('follow source: a key whose mark vanished or is ambiguous stops it, naming the file, the line and the key', () => {
  const src = "const HAND = {\n  'e:0': [],\n  'e:1': ['e:2'],\n};";
  const gone = FF.followSource(src, [list('e:', A)], [list('e:', [A[0], A[2]])], 'tools/gen-requires.js');
  assert.deepEqual(gone.problems.map((p) => p.split('\n')[0]), ["line 3, 'e:1': the mark is gone or ambiguous (no entry, or several, is the same thing now)"]);
  const twin = FF.followSource(src, [list('e:', A)], [list('e:', [A[0], ['x', 'R2'], ['y', 'R2'], A[2]])], 'x.js');
  assert.match(twin.problems[0], /line 3, 'e:1': .*ambiguous/);
  const stale = FF.followSource("const a = 'e:7';", [list('e:', A)], [list('e:', A)], 'x.js');
  assert.match(stale.problems[0], /line 1, 'e:7': .*stale already/);
  // A key of no list here is none of this run's business.
  assert.deepEqual(FF.followSource("const a = 'z:7';", [list('e:', A)], [list('e:', A)], 'x.js'), { text: "const a = 'z:7';", changes: [], problems: [] });
});

test('follow source: the keys in tools/gen-requires.js are all real, and none moves on today\'s lists', () => {
  const src = fs.readFileSync(SRC, 'utf8');
  for (const [owner, O] of Object.entries(FF.OWNERS)) {
    const lists = O.lists(plain(OWN[owner]));
    const r = FF.followSource(src, lists, lists, 'tools/gen-requires.js');
    assert.deepEqual(r.problems, [], `${owner}: a key names no entry of its list`);
    assert.deepEqual(r.changes, [], owner);
    assert.equal(r.text, src, owner);
  }
});

test('follow source: a real HAND key follows its mark when an entry is inserted before it', () => {
  const src = fs.readFileSync(SRC, 'utf8');
  const was = plain(SP);
  const key = /'extra:(\d+)'/.exec(src.slice(src.indexOf('const HAND')))[1];
  const at = Math.max(0, Number(key) - 2);
  const neu = plain(was);
  neu.EXTRAS.splice(at, 0, ['wall', 0, ['bool', 'Fake_01', 'x'], 'Fake_01']);
  neu.XY = Object.fromEntries(Object.entries(was.XY).map(([k, v]) => [/^extra:\d+$/.test(k) && Number(k.slice(6)) >= at ? 'extra:' + (Number(k.slice(6)) + 1) : k, v]));
  const r = FF.followSource(src, FF.OWNERS.spots.lists(was), FF.OWNERS.spots.lists(neu), 'tools/gen-requires.js');
  assert.deepEqual(r.problems, []);
  assert.ok(r.text.includes(`'extra:${Number(key) + 1}'`), 'the HAND row names the same mark one place later');
  assert.ok(r.changes.some((c) => c.from === 'extra:' + key && c.to === 'extra:' + (Number(key) + 1)));
});

test('run: map-fixes.js and the requirements source are rekeyed in one pass, or neither is written', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'follow-requires-'));
  try {
    const fixesFile = path.join(dir, 'map-fixes.js'), requiresFile = path.join(dir, 'gen-requires.js');
    const was = plain(SP);
    const first = was.EXTRAS.findIndex((x, i) => i > 100 && was.XY['extra:' + i]);
    const fixes = { moved: { ['extra:' + first]: [1, 2, was.EXTRAS[first][3]] }, hidden: {} };
    const fixesText = FF.withFixes(fs.readFileSync(path.join(__dirname, '..', 'js', 'map-fixes.js'), 'utf8'), fixes, { format: require('../js/map-fixes.js').format });
    const srcText = `// the row for EXTRAS[${first + 3}]\nconst HAND = {\n  'extra:${first + 3}': ['art:needolin'],\n  'piece:3': [],\n};\n`;
    fs.writeFileSync(fixesFile, fixesText);
    fs.writeFileSync(requiresFile, srcText);
    const insert = (from, at) => { const n = plain(from); n.EXTRAS.splice(at, 0, ['wall', 0, ['bool', 'Fake_01', 'x'], 'Fake_01']); n.XY = Object.fromEntries(Object.entries(from.XY).map(([k, v]) => [/^extra:\d+$/.test(k) && Number(k.slice(6)) >= at ? 'extra:' + (Number(k.slice(6)) + 1) : k, v])); return n; };
    const log = console.log; const lines = []; console.log = (l) => lines.push(l);
    try { FF.run('spots', insert(was, first), { fixesFile, requiresFile }); } finally { console.log = log; }
    assert.ok(fs.readFileSync(requiresFile, 'utf8').includes(`'extra:${first + 4}': ['art:needolin']`));
    assert.ok(fs.readFileSync(requiresFile, 'utf8').includes(`EXTRAS[${first + 4}]`));
    assert.ok(fs.readFileSync(requiresFile, 'utf8').includes("'piece:3'"), "another owner's list is not this run's business");
    assert.ok(lines.some((l) => l.includes(`extra:${first + 3} -> extra:${first + 4}`)), 'it says what it followed');
    assert.ok(Object.keys(require(fixesFile).FIXES.moved).includes('extra:' + (first + 1)));
    delete require.cache[fixesFile];
    // A key that can't follow stops the run before either file is touched, and the message names the source file and the key.
    fs.writeFileSync(fixesFile, fixesText);
    fs.writeFileSync(requiresFile, srcText);
    const gone = plain(was);
    gone.EXTRAS.splice(first + 3, 1);
    assert.throws(() => FF.run('spots', gone, { fixesFile, requiresFile }), (e) => /gen-requires\.js: 1 key can't follow/.test(e.message) && new RegExp(`line 3, 'extra:${first + 3}': the mark is gone`).test(e.message));
    assert.equal(fs.readFileSync(requiresFile, 'utf8'), srcText);
    assert.equal(fs.readFileSync(fixesFile, 'utf8'), fixesText);
    // Both files at fault: both are named, still nothing written.
    const both = plain(was);
    both.EXTRAS.splice(first + 3, 1);
    both.EXTRAS.splice(first, 1);
    assert.throws(() => FF.run('spots', both, { fixesFile, requiresFile }), (e) => /map-fixes\.js: 1 fix can't follow/.test(e.message) && /gen-requires\.js: 1 key can't follow/.test(e.message));
    assert.equal(fs.readFileSync(requiresFile, 'utf8'), srcText);
  } finally { fs.rmSync(dir, { recursive: true }); }
});
