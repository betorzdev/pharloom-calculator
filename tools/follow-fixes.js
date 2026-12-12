#!/usr/bin/env node
/* tools/follow-fixes.js: makes what names a mark by its place in a generated list follow the mark
   when a generator rewrites that list. Two files do:
     js/map-fixes.js      the Map admin's fixes (data, rewritten through its own format())
     tools/gen-requires.js  the hand-written requirements (HAND, EVENTS…: source, so only the key
                          literals in its strings change, and the `LIST[N]` cites in its comments;
                          the rest of the file byte for byte: tools/js-lex.js)
   They name a mark by its place in a list ('extra:120' is js/spots.js EXTRAS[120], 'task:16'
   TASKS[16], 'piece:3' js/collectibles.js PIECES[3], 'pin:7' js/map.js PINS[7], 'shakra:2' and
   'shop:<vendor>:0' a VENDORS room, 'shop:<trader>:0' js/people.js TRADE). When a patch inserts or
   removes an entry mid-list every later index shifts, and the key would name another mark.
   So each generator, just before it writes its file, calls run(owner, newLists): it reads the
   file as it is now (the previous run), pairs every old entry with its new one by what it is, not
   where it is, and rewrites the keys of both files, in the same pass.
   The pairing goes by tiers, from the strictest identity to the loosest (an entry's kind + check +
   room, then kind + room…): identical entries pair in order; a looser tier pairs only a lone
   leftover on each side, and says so. A key whose mark vanished or whose pairing is ambiguous
   stops the run, and so does a fix whose mark changed room (the fix says where it was made): the
   message names the file, the key (a line, for the source) and what it was, and nothing is
   written, in either file: remove or redo that fix in js/map-fixes.js (the admin mode), or that
   row in tools/gen-requires.js, and run again. One pairing, one set of rules, for both files.
   Wired in: tools/gen-collectibles.js (piece), gen-spots.js (extra, task, vendors), gen-people.js
   (traders) and, for the pins, tools/extract-map.py (node tools/follow-fixes.js map <new map.js>).
   Run by hand: node tools/follow-fixes.js <owner> <new file>   (owner: collectibles, spots, people, map) */
'use strict';
const fs = require('fs');
const path = require('path');
const { mapSource } = require('./js-lex.js');

const ROOT = path.resolve(__dirname, '..');
const FIXES_FILE = path.join(ROOT, 'js', 'map-fixes.js');
const REQUIRES_FILE = path.join(ROOT, 'tools', 'gen-requires.js');
const low = (s) => (typeof s === 'string' ? s.toLowerCase() : s);

/* Who owns which lists. A list: prefix (the key without its index), items, scene(item) (the room
   the Map puts it in, for a fix to be checked against; none: not checked) and tiers:
   { id(item, index): what identifies it, loose? }, strictest first (each list's closure reads its own
   file's XY, so the old and the new side are built apart). */
const xy = (m, k) => JSON.stringify((m.XY || {})[k] || null);
const OWNERS = {
  collectibles: { file: 'js/collectibles.js', lists: (m) => [
    { prefix: 'piece:', items: m.PIECES, tiers: [{ id: (x) => [x[0], x[2]] }, { id: (x) => [x[0], x[3]], loose: true }] }] },
  spots: { file: 'js/spots.js', lists: (m) => [
    // Identical entries (the 7 Silver Bells) differ by the point the game has them at (XY).
    { prefix: 'extra:', items: m.EXTRAS, scene: (x) => x[3], tiers: [
      { id: (x, i) => [x[0], x[2], low(x[3]), xy(m, 'extra:' + i)] }, { id: (x) => [x[0], x[2], low(x[3])] }, { id: (x) => [x[0], low(x[3])], loose: true }] },
    { prefix: 'task:', items: m.TASKS, scene: (x) => x[3], tiers: [
      { id: (x, i) => [x[0], x[1], x[2], low(x[3]), xy(m, 'task:' + i)] }, { id: (x) => [x[0], x[1], x[2], low(x[3])] }, { id: (x) => [x[0], x[1], low(x[3])], loose: true }] },
    ...Object.entries(m.VENDORS).map(([v, scenes]) => ({
      prefix: v === 'shakra' ? 'shakra:' : 'shop:' + v + ':', items: scenes, scene: (s) => s, tiers: [{ id: (s) => [low(s)] }] }))] },
  people: { file: 'js/people.js', lists: (m) => m.TRADE.map((x) => ({
    prefix: 'shop:' + x.id + ':', items: x.spots, scene: (s) => s[0], tiers: [{ id: (s) => [low(s[0])] }] })) },
  map: { file: 'js/map.js', lists: (m) => [
    { prefix: 'pin:', items: m.PINS, scene: (p) => p[3], tiers: [{ id: (p) => [p[0], low(p[3]), p[1], p[2]] }, { id: (p) => [p[0], low(p[3])], loose: true }] }] },
};

/* Old index → new index, tier by tier (a tier: { id(item, index) → what identifies it, loose? }).
   Entries with the same identity on both sides pair in order when there are as many of them; a
   loose tier pairs only a lone leftover each side, and its pairs are reported. → { to, how } */
function pair(oldList, newList) {
  const oldItems = oldList.items, newItems = newList.items;
  const to = new Map(), how = new Map(), usedN = new Set();
  newList.tiers.forEach((tier, t) => {
    const groups = new Map();
    const at = (k) => groups.get(k) || groups.set(k, { o: [], n: [] }).get(k);
    oldItems.forEach((x, i) => { if (!to.has(i)) at(JSON.stringify(oldList.tiers[t].id(x, i))).o.push(i); });
    newItems.forEach((x, j) => { if (!usedN.has(j)) at(JSON.stringify(tier.id(x, j))).n.push(j); });
    for (const g of groups.values()) {
      if (g.o.length !== g.n.length || (tier.loose && g.o.length !== 1)) continue;
      g.o.forEach((i, k) => { to.set(i, g.n[k]); usedN.add(g.n[k]); how.set(i, { loose: !!tier.loose, of: g.o.length }); });
    }
  });
  return { to, how };
}

const brief = (x) => JSON.stringify(x).slice(0, 150);

/* The one place a key is followed, for every file that names marks by their place in a list.
   followerOf(oldLists, newLists) → a function (key, { scene, check }) of one key:
     null                                   not a key of these lists (left as it is)
     { fail, extra?, old? }                 can't follow (stale, vanished, ambiguous, in another room)
     { nk, old, neu, loose, of, moved }     followed to nk (`moved`: it changed, or only by a looser identity)
   With `check`, the mark must still be in `scene` (a fix says where it was made). */
function followerOf(oldLists, newLists) {
  const pairs = new Map();   // prefix → pair()
  const keyOf = (key) => {
    for (const l of oldLists) {
      if (!key.startsWith(l.prefix)) continue;
      const rest = key.slice(l.prefix.length);
      if (/^\d+$/.test(rest)) return { list: l, i: Number(rest) };
    }
    return null;
  };
  return (key, { scene: fixed, check } = {}) => {
    const k = keyOf(key);
    if (!k) return null;
    const { list, i } = k;
    const old = list.items[i];
    if (old === undefined) return { fail: `the previous list has no entry ${i} (${list.items.length} entries): the key was stale already` };
    const now = newLists.find((l) => l.prefix === list.prefix);
    if (!now) return { fail: 'the list is gone', old };
    if (!pairs.has(list.prefix)) pairs.set(list.prefix, pair(list, now));
    const { to, how } = pairs.get(list.prefix);
    if (!to.has(i)) {
      const sc = now.scene && now.scene(old);
      const near = sc === undefined ? [] : now.items.map((x, j) => [x, j]).filter(([x]) => low(now.scene(x)) === low(sc)).slice(0, 4).map(([x, j]) => `${list.prefix}${j} ${brief(x)}`);
      return { fail: 'the mark is gone or ambiguous (no entry, or several, is the same thing now)', extra: near.length ? 'in the same room now: ' + near.join(' | ') : '', old };
    }
    const j = to.get(i), neu = now.items[j];
    if (check && now.scene && now.scene(neu) !== fixed) return { fail: `the mark is in another room now (${now.scene(neu)}, the fix was made in ${fixed})`, extra: `now ${list.prefix}${j} ${brief(neu)}`, old };
    const h = how.get(i);
    return { nk: list.prefix + j, old, neu, loose: h.loose, of: h.of, moved: j !== i || h.loose };
  };
}

const why = (head, r) => `${head}: ${r.fail}${r.old === undefined ? '' : '\n      was ' + brief(r.old)}${r.extra ? '\n      ' + r.extra : ''}`;

/* The map admin's fixes ({ moved, hidden }) rekeyed from the old lists to the new ones (both: the
   owner's lists(), each { prefix, items, scene?, tiers }). → { fixes, changes: [{ part, from, to,
   loose, of }], problems: [text] }. Keys of no list here are left as they are. */
function followFixes(fixes, oldLists, newLists) {
  const out = { moved: {}, hidden: {} }, changes = [], problems = [];
  const follower = followerOf(oldLists, newLists);
  for (const part of ['moved', 'hidden']) {
    for (const [key, val] of Object.entries(fixes[part] || {})) {
      const r = follower(key, { scene: part === 'moved' ? val[2] : val, check: true });
      if (!r) { out[part][key] = val; continue; }
      if (r.fail) { problems.push(why(`${part} ${key}`, r)); continue; }
      if (r.nk in out[part]) { problems.push(`${part} ${key}: two fixes follow to ${r.nk}`); continue; }
      out[part][r.nk] = val;
      if (r.moved) changes.push({ part, from: key, to: r.nk, loose: r.loose, of: r.of, old: r.old, neu: r.neu });
    }
  }
  return { fixes: out, changes, problems };
}

/* A file's problems as the run's message names them: which file, how many, what to do. */
const complaint = (file, [one, many], problems, hint) => `${file}: ${problems.length} ${problems.length === 1 ? one : many} can't follow the regenerated lists, nothing written.\n`
  + problems.map((p) => '  ' + p).join('\n') + '\n  ' + hint;
const FIX = ['fix', 'fixes'], KEY = ['key', 'keys'];
const FIXES_HINT = 'Remove or redo them in js/map-fixes.js (the Map admin mode, #view=map&admin=1).';
const SOURCE_HINT = (file) => `Redo or remove those rows in ${file} (HAND, EVENTS…) by hand, to what the lists say now.`;

// Same as followFixes, but throws when a fix can't follow.
function follow(fixes, oldLists, newLists) {
  const r = followFixes(fixes, oldLists, newLists);
  if (r.problems.length) throw new Error(complaint('js/map-fixes.js', FIX, r.problems, FIXES_HINT));
  return { fixes: r.fixes, changes: r.changes };
}

/* Hand-written source that names marks by their place in a list: tools/gen-requires.js (HAND,
   EVENTS and the rest of it: 'piece:7', 'extra:1050', 'pin:94', 'task:56', 'shakra:2',
   'shop:jubilana:2', also with a suffix: 'piece:100:found'). It is code, and each row's source
   lives in the comments around it, so it isn't rewritten from data: only the key literals inside
   its strings change (tools/js-lex.js), the rest of the file byte for byte. A comment that cites an
   entry by its place (`EXTRAS[10]`, `TASKS[91]`, `PIECES[44]`, `PINS[7]`, or `task:68`) follows too, when its mark
   can; one that can't is left, and is no reason to stop. → { text, changes, problems } */
const LIST_NAMES = { 'extra:': 'EXTRAS', 'task:': 'TASKS', 'piece:': 'PIECES', 'pin:': 'PINS' };
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function followSource(text, oldLists, newLists, file) {
  const prefixes = oldLists.map((l) => l.prefix).sort((a, b) => b.length - a.length);
  if (!prefixes.length) return { text, changes: [], problems: [] };
  const follower = followerOf(oldLists, newLists);
  const keyRe = () => new RegExp(`(?<![\\w:$-])(${prefixes.map(escRe).join('|')})(\\d+)(?!\\d)`, 'g');
  const cited = Object.keys(LIST_NAMES).filter((p) => prefixes.includes(p));
  const refRe = () => new RegExp(`\\b(${cited.map((p) => LIST_NAMES[p]).join('|')})\\[(\\d+)\\]`, 'g');
  const lineAt = (at) => text.slice(0, at).split('\n').length;
  const changes = new Map(), problems = new Map();
  const next = mapSource(text, {
    string: (body, at) => body.replace(keyRe(), (m, pre, num, off) => {
      const key = pre + num, r = follower(key);
      if (!r) return m;
      if (r.fail) {
        if (!problems.has(key)) problems.set(key, why(`line ${lineAt(at + off)}, '${key}'`, r));
        return m;
      }
      if (r.moved) { const c = changes.get(key) || { from: key, to: r.nk, loose: r.loose, of: r.of, old: r.old, neu: r.neu, n: 0 }; c.n++; changes.set(key, c); }
      return r.nk;
    }),
    comment: (body) => body.replace(keyRe(), (m, pre, num) => { const r = follower(pre + num); return r && !r.fail ? r.nk : m; })
      .replace(cited.length ? refRe() : /(?!)/g, (m, name, num) => {
        const pre = cited.find((p) => LIST_NAMES[p] === name), r = follower(pre + num);
        return r && !r.fail ? `${name}[${r.nk.slice(pre.length)}]` : m;
      }),
  });
  return { text: next, changes: [...changes.values()], problems: [...problems.values()] };
}

// A file's exports, read fresh and with a SS of its own, so the page's modules never mix with the generator's.
function load(file) {
  const abs = path.resolve(file), prev = globalThis.SS;
  globalThis.SS = {};
  try { delete require.cache[abs]; return require(abs); } finally { delete require.cache[abs]; globalThis.SS = prev; }
}
const plain = (v) => JSON.parse(JSON.stringify(v));

// The fixes file's new text: FIXES as format() writes it, the rest (the header, format itself) as it is.
function withFixes(text, fixes, MF) {
  const open = text.indexOf('  const FIXES = {'), close = text.indexOf('\n  };', open);
  if (open < 0 || close < 0) throw new Error('js/map-fixes.js has lost its shape');
  return text.slice(0, open) + MF.format(fixes) + text.slice(close + '\n  };'.length);
}

/* What a generator calls right before it writes its file: `newMod` holds what it is about to write
   (the owner's names: EXTRAS, TASKS, VENDORS / PIECES / TRADE / PINS). The previous file is still
   on disk. Rekeys js/map-fixes.js and tools/gen-requires.js in one pass: if either has a key that
   can't follow, neither is written and the message names both files' problems. Prints what it
   rekeyed. `requiresFile: null` leaves the source alone. */
function run(owner, newMod, { fixesFile = FIXES_FILE, requiresFile = REQUIRES_FILE, oldMod } = {}) {
  const O = OWNERS[owner];
  if (!O) throw new Error(`follow-fixes: unknown owner ${owner}`);
  const before = oldMod || (fs.existsSync(path.join(ROOT, O.file)) ? load(path.join(ROOT, O.file)) : null);
  if (!before) return { changes: [] };
  const oldLists = O.lists(plain(before)), newLists = O.lists(plain(newMod));
  const MF = load(fixesFile);
  const f = followFixes(MF.FIXES, oldLists, newLists);
  const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');
  const srcName = requiresFile && rel(requiresFile);
  const src = requiresFile && fs.existsSync(requiresFile) ? fs.readFileSync(requiresFile, 'utf8') : null;
  const q = src === null ? { text: null, changes: [], problems: [] } : followSource(src, oldLists, newLists, srcName);
  if (f.problems.length || q.problems.length) {
    throw new Error([f.problems.length && complaint('js/map-fixes.js', FIX, f.problems, FIXES_HINT),
      q.problems.length && complaint(srcName, KEY, q.problems, SOURCE_HINT(srcName))].filter(Boolean).join('\n'));
  }
  const text = fs.readFileSync(fixesFile, 'utf8'), next = withFixes(text, f.fixes, MF);
  if (next !== text) fs.writeFileSync(fixesFile, next);
  if (src !== null && q.text !== src) fs.writeFileSync(requiresFile, q.text);
  const say = (file, noun, changes) => {
    if (!changes.length) return;
    console.log(`${file}  ${changes.length} ${changes.length === 1 ? noun[0] : noun[1]} followed ${changes.length === 1 ? 'its mark' : 'their marks'} (${O.file}):`);
    for (const c of changes) console.log(`  ${c.from} -> ${c.to}${c.n > 1 ? ` (${c.n} uses)` : ''}${c.loose ? '   WARNING: matched only by a looser identity, its check or details changed: ' + brief(c.old) + ' => ' + brief(c.neu) : c.of > 1 ? `   (one of ${c.of} identical, by order)` : ''}`);
  };
  say('js/map-fixes.js', FIX, f.changes);
  say(srcName, KEY, q.changes);
  return { changes: f.changes, sourceChanges: q.changes };
}

module.exports = { follow, followFixes, followSource, pair, run, withFixes, OWNERS };

// node tools/follow-fixes.js <owner> <the new file>: for the generators that aren't JavaScript.
if (require.main === module) {
  const [owner, file] = process.argv.slice(2);
  if (!OWNERS[owner] || !file) { console.error('usage: node tools/follow-fixes.js <collectibles|spots|people|map> <new file>'); process.exit(2); }
  try { run(owner, load(file)); } catch (e) { console.error(e.message); process.exit(1); }
}
