#!/usr/bin/env node
/* tools/refresh.js: the site's data again from a new game patch, in one command (npm run refresh):
   the game's text, the wiki, the completionist's dictionary, every extractor that reads the
   installed game and every generator, in the order their inputs ask for. Written for Sea of
   Sorrow (design/00-study.md §8: "the expansion will be a re-fetch, not a rewrite"), rehearsed on
   1.0.30000 on 30-Nov-2026 (kb/README.md, "After a game patch").
     npm run refresh                         everything (about an hour: five scans of every scene)
     npm run refresh -- --list               the steps, what each reads and writes
     npm run refresh -- --offline            no network: the game's files and the generators only
     npm run refresh -- --from=map           from a step on (after fixing what stopped the run)
     npm run refresh -- --only=scenes,data   just those steps;  --skip=wiki-art  all but those
   Options (or their environment variables):
     --game=<dir>      the game's folder, the one with "Hollow Knight Silksong_Data" (SILKSONG_GAME);
                       by default Steam's, if it's there
     --python=<file>   a Python with UnityPy and the rest (UNITYPY_PYTHON; default /tmp/unitypy/bin/python):
                         uv venv /tmp/unitypy && uv pip install --python /tmp/unitypy/bin/python UnityPy numpy scipy Pillow dnfile dncil pycryptodome
     --text=pin|game   where the game's text dump comes from: pin (default) the translator's commit
                       pinned in tools/game-text.js, downloaded if missing; game, tools/extract-text.py
                       from the installed game (plan B, when the translator hasn't the patch yet)
     --cache=<dir>     keep the slow scans (pickled) under <dir>/<patch>/, to resume a run that stopped
                       quickly; never shared between patches. Leave it out for a first run of a patch.
   It stops at the first step that fails, and says how to go on (but wiki-art, the wiki's pictures,
   which the wiki refuses scripts at times: the run goes on without them). A generator that stops on a new
   patch is doing its job (a new Tool its tables don't know, a mark a fix can't follow): fix that,
   then --from=<step>. When it ends, read the diff (git status), then npm test and
   npm run text -- --audit, as /finish does. No dependencies. */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const arg = (k, env) => {
  const a = process.argv.slice(2).find((x) => x === '--' + k || x.startsWith('--' + k + '='));
  if (a) return a.includes('=') ? a.slice(a.indexOf('=') + 1) : true;
  return env ? process.env[env] : undefined;
};
const list = (k) => (arg(k) ? String(arg(k)).split(',').filter(Boolean) : null);
const die = (msg) => { console.error('\nrefresh: ' + msg); process.exit(1); };

const OFFLINE = !!arg('offline');
const TEXT = arg('text') || 'pin';
if (!['pin', 'game'].includes(TEXT)) die('--text is pin or game');
const STEAM = ['~/.local/share/Steam', '~/.steam/steam', '~/.var/app/com.valvesoftware.Steam/.local/share/Steam',
  '~/Library/Application Support/Steam', 'C:/Program Files (x86)/Steam']
  .map((s) => path.join(s.replace(/^~/, os.homedir()), 'steamapps', 'common', 'Hollow Knight Silksong'));
const PY = arg('python', 'UNITYPY_PYTHON') || '/tmp/unitypy/bin/python';

/* Each step: what it runs, in order. game: needs the installed game (and the Python); net: the
   network. reads / writes say why it stands where it does: a step comes after every step that
   writes what it reads. */
const py = (script, ...rest) => ({ py: script, rest });
const node = (script, ...rest) => ({ cmd: 'node', args: [script, ...rest] });
const STEPS = [
  { id: 'text', net: TEXT === 'pin', game: TEXT === 'game', reads: 'the translator\'s pinned commit, or the game (--text=game)',
    writes: 'kb/data/all_text.json', run: () => (TEXT === 'game'
      ? [py('tools/extract-text.py')]
      : [{ cmd: 'node', args: ['-e', "require('./tools/game-text.js').load().then(() => console.log('kb/data/all_text.json: there'))"] }]) },
  { id: 'wiki', net: true, reads: 'hollowknight.wiki, kb/data/pages.txt', writes: 'kb/data/raw/',
    run: () => [{ cmd: 'python3', args: ['kb/data/fetch-wiki.py'] }] },
  { id: 'completionist', net: true, reads: 'Br3zzly/silksong-completionist at its pin', writes: 'kb/data/completionist/',
    run: () => [node('tools/fetch-collectibles.js')] },
  { id: 'items', game: true, reads: 'the Tools\', Crests\' and Journal\'s bundles, every scene', writes: 'kb/data/game/tools.json, journal.json: what gen-data, gen-journal, gen-enemies and gen-collectibles fall back on',
    run: () => [py('tools/extract-tools.py'), py('tools/extract-journal.py')] },
  { id: 'wiki-data', reads: 'kb/data/raw/, the dump, completionist/, pickups.json (the last patch\'s, checked again in data)',
    writes: 'js/data.js, js/enemies.js, js/journal.js, js/collectibles.js: what the extractors below read',
    run: () => ['gen-data', 'gen-enemies', 'gen-journal', 'gen-collectibles'].map((g) => node(`tools/${g}.js`)) },
  { id: 'wanted', reads: 'js/collectibles.js, completionist/', writes: 'kb/data/game/wanted.json',
    run: () => [node('tools/spots-wanted.js')] },
  { id: 'scenes', game: true, reads: 'every scene, wanted.json', writes: 'kb/data/game/pickups.json, gating.json, entrances.json',
    run: () => [py('tools/extract-pickups.py', cache('pickups')), py('tools/extract-gating.py', cache('gating')),
      py('tools/extract-entrances.py')] },
  { id: 'map', game: true, reads: 'the map bundle, pickups.json, js/map-fixes.js', writes: 'js/map.js, assets/map/pieces*.webp, door.webp, kb/data/game/map-drawn.json',
    run: () => [py('tools/extract-map.py'), { cmd: PY, args: ['tools/door-map.py'] }, { cmd: PY, args: ['tools/map-drawn.py'] }] },
  { id: 'graph', game: true, reads: 'every scene, js/map.js, pickups.json', writes: 'js/graph.js, js/doors.js', run: () => [py('tools/extract-graph.py')] },
  { id: 'terrain', game: true, reads: 'every scene, pickups.json', writes: 'kb/data/game/terrain.json: what gen-shapes reads (the way finder, js/paths.js)',
    run: () => [py('tools/extract-terrain.py')] },
  { id: 'journal-rooms', game: true, reads: 'every scene, js/enemies.js, journal.js, map.js, rooms.js, graph.js',
    writes: 'js/journal-rooms.js', run: () => [py('tools/extract-journal-rooms.py', cache('journal-rooms'))] },
  { id: 'quests', game: true, reads: 'the quest bundles, the dump, js/graph.js, map.js', writes: 'js/quests.js',
    run: () => [py('tools/extract-quests.py')] },
  { id: 'shops', game: true, reads: 'the shop bundles, js/collectibles.js', writes: 'js/shop.js',
    run: () => [py('tools/extract-shops.py', cache('shops'))] },
  { id: 'people', game: true, reads: 'every scene, the dump', writes: 'kb/data/game/people.json, assets/map/people/',
    run: () => [py('tools/extract-people.py')] },
  { id: 'wishes', game: true, reads: 'every scene, the quest bundles', writes: 'kb/data/game/wishes.json, hunts.json, assets/map/icons/',
    run: () => [py('tools/extract-wishes.py'), py('tools/extract-hunts.py')] },
  { id: 'reelbugs', game: true, reads: 'every scene, the reelbugs\' bundles, pickups.json', writes: 'kb/data/game/reelbugs.json, assets/icons/reelbugs/',
    run: () => [py('tools/extract-reelbugs.py', cache('reelbugs'))] },
  { id: 'combat', game: true, reads: 'the hero and every scene, js/enemies.js, journal.js',
    writes: 'js/hero.js, stagger.js, phases.js, enemy-damage.js',
    run: () => [py('tools/extract-hero.py'), py('tools/extract-stagger.py', cache('stagger')),
      py('tools/extract-phases.py', cache('phases')), py('tools/extract-damage.py', cache('damage'))] },
  // Optional: the wiki refuses scripts its files at times (403 on Special:FilePath, 24-Oct and
  // 30-Nov-2026); the pictures already there stay, and a new Tool's icon waits for a later run.
  { id: 'wiki-art', net: true, optional: true, reads: 'the wiki\'s files, js/data.js, journal.js', writes: 'assets/ (hud, needles, benches…), assets/icons/',
    run: () => [node('tools/fetch-art.js'), node('tools/fetch-icons.js')] },
  { id: 'game-art', game: true, reads: 'the atlases, js/data.js, journal.js, assets/icons/, assets/benches/',
    writes: 'assets/crests/, js/crest-slots.js, assets/icons/tools|crests (the expansion\'s), assets/icons/items|skills-inv|wishes|tasks/, assets/journal/, assets/map/pins|icons/, assets/hornet/, assets/sea-of-sorrow/, js/benches.js, assets/benches/ (those the wiki\'s files don\'t give), kb/data/game/achievements.json, assets/icons/achievements/',
    run: () => ['extract-crests', 'extract-item-icons', 'extract-tool-icons', 'extract-journal-art', 'extract-map-pins', 'extract-map-icons',
      'extract-wish-icons', 'extract-hornet', 'extract-benches', 'extract-sea-art', 'extract-achievements'].map((x) => py(`tools/${x}.py`)) },
  { id: 'marks', reads: 'every picture a Map mark shows, js/crest-slots.js', writes: 'assets/icons/extras/rosary-bead.webp, js/mark-fit.js',
    run: () => [{ cmd: PY, args: ['tools/crop-rosary-bead.py'] }, { cmd: PY, args: ['tools/fit-marks.py'] }] },
  { id: 'data', reads: 'all of the above', writes: 'every generated js/ file (npm run data), the language packs js/lang/*-game.js last',
    run: () => [{ cmd: 'npm', args: ['run', '--silent', 'data'] }] },
  { id: 'pages', reads: 'js/ and tools/pages-text.js', writes: 'index.html\'s head, the pages, sitemap.xml',
    run: () => [node('tools/pages.js')] },
  { id: 'clean-map', reads: 'js/map.js, rooms.js, assets/map/pieces-hd.webp (and google-chrome)', writes: 'map/pharloom-map.png',
    run: () => [node('tools/clean-map.js')] },
];
const IDS = STEPS.map((s) => s.id);

if (arg('list')) {
  for (const s of STEPS) {
    console.log(`${s.id.padEnd(14)}${s.game ? 'game ' : '     '}${s.net ? 'net ' : '    '} reads ${s.reads}`);
    console.log(`${''.padEnd(23)} writes ${s.writes}`);
  }
  process.exit(0);
}

/* Which steps. */
const only = list('only'), skip = list('skip') || [], from = arg('from');
for (const id of [...(only || []), ...skip, ...(from ? [from] : [])]) if (!IDS.includes(id)) die(`no step "${id}": ${IDS.join(', ')}`);
let todo = STEPS.filter((s) => (!only || only.includes(s.id)) && !skip.includes(s.id)
  && (!from || IDS.indexOf(s.id) >= IDS.indexOf(from)));
const chosen = todo.map((s) => s.id);   // before --offline drops the network steps
if (OFFLINE) {
  const net = todo.filter((s) => s.net);
  if (net.length) console.log('offline: skipping ' + net.map((s) => s.id).join(', '));
  todo = todo.filter((s) => !s.net);
}
if (!todo.length) die('no step to run');

/* The game and the Python, when a step needs them: checked before anything runs. */
let GAME = null, PATCH = null;
const needsGame = todo.some((s) => s.game);
const pyRun = (code) => spawnSync(PY, ['-B', '-c', code], { cwd: ROOT, encoding: 'utf8' });
if (needsGame) {
  GAME = arg('game', 'SILKSONG_GAME');
  if (GAME === true) die('--game=<the folder with "Hollow Knight Silksong_Data">');
  GAME = GAME || STEAM.find((d) => fs.existsSync(path.join(d, 'Hollow Knight Silksong_Data')));
  if (!GAME) die('the game isn\'t installed where Steam puts it: pass --game=<the folder with "Hollow Knight Silksong_Data"> (or SILKSONG_GAME)');
  GAME = path.resolve(GAME.replace(/^~/, os.homedir()));
  if (!fs.existsSync(path.join(GAME, 'Hollow Knight Silksong_Data'))) die(`no "Hollow Knight Silksong_Data" in ${GAME}: --game is the game's own folder`);
  if (!fs.existsSync(PY)) die(`no Python at ${PY}: make one with UnityPy (or pass --python=<file>, UNITYPY_PYTHON):\n`
    + '  uv venv /tmp/unitypy && uv pip install --python /tmp/unitypy/bin/python UnityPy numpy scipy Pillow dnfile dncil pycryptodome');
  const mods = ['UnityPy', 'numpy', 'scipy', 'PIL', 'dnfile', 'dncil', ...(TEXT === 'game' ? ['Crypto'] : [])];
  const r = pyRun(`import ${mods.join(', ')}`);
  if (r.status) die(`${PY} lacks a module the extractors need:\n${r.stderr.trim().split('\n').pop()}\n`
    + `  uv pip install --python ${PY} UnityPy numpy scipy Pillow dnfile dncil pycryptodome`);
  // The game's own version, as the extractors write it (tools/extract-pickups.py game_patch).
  const v = pyRun('import importlib.util as u, sys; sys.path.insert(0, "tools"); s = u.spec_from_file_location("p", "tools/extract-pickups.py"); '
    + `m = u.module_from_spec(s); s.loader.exec_module(m); print(m.game_patch(${JSON.stringify(GAME)}))`);
  if (v.status) die('could not read the game\'s version:\n' + v.stderr.trim());
  PATCH = v.stdout.trim();
  const was = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb', 'data', 'game', 'pickups.json'), 'utf8')).patch;
  console.log(`the game: ${GAME}\nits patch: ${PATCH} (the data was read from ${was})`);
  const pinned = require('./game-text.js').PATCH;
  // Checked when the text step runs: a run resumed --from a later step keeps the dump the first one made.
  if (TEXT === 'pin' && PATCH !== pinned && chosen.includes('text')) {
    die(`the text dump is pinned to ${pinned} and the game is ${PATCH}. Either move the pin (tools/game-text.js DUMP and `
      + 'PATCH, once stradivari96/silksong-translator has the patch) and delete kb/data/all_text.json, or make the '
      + 'dump from the game: --text=game (tools/extract-text.py)');
  }
} else if (todo.some((s) => s.id === 'marks')) {
  if (pyRun('import PIL').status) die(`${PY} has no Pillow (the marks step): --python=<a Python with Pillow>`);
}

const CACHE = arg('cache') && PATCH ? path.resolve(String(arg('cache')), PATCH) : null;
if (CACHE) fs.mkdirSync(CACHE, { recursive: true });
function cache(name) { return CACHE ? `--cache=${path.join(CACHE, name + '.pkl')}` : null; }

/* Run. */
const WANTED = path.join(ROOT, 'kb', 'data', 'game', 'wanted.json');
const read = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '');
let wantedRead = todo.some((s) => s.id === 'scenes') ? null : read(WANTED);
const t0 = Date.now(), failed = [];
const mins = (ms) => (ms / 60000).toFixed(1) + ' min';
for (const s of todo) {
  const t = Date.now();
  console.log(`\n── ${s.id} ${'─'.repeat(Math.max(0, 60 - s.id.length))}\n   writes ${s.writes}`);
  if (s.id === 'scenes') wantedRead = read(WANTED);
  for (const c of s.run()) {
    const cmd = c.py ? PY : c.cmd;
    const args = c.py ? [c.py, GAME, ...c.rest.filter(Boolean)] : c.args;
    if (c.py && TEXT === 'game' && c.py === 'tools/extract-text.py' && !GAME) die('--text=game needs the game');
    console.log('   $ ' + [cmd, ...args].map((a) => (/\s/.test(a) ? JSON.stringify(a) : a)).join(' '));
    const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, PYTHONWARNINGS: 'ignore', PYTHONDONTWRITEBYTECODE: '1' } });
    if ((r.error || r.status) && s.optional) {
      console.log(`   ${s.id} failed (${r.error ? r.error.message : 'exit ' + r.status}): optional, the run goes on. Again later: npm run refresh -- --only=${s.id}`);
      failed.push(s.id);
      break;
    }
    if (r.error || r.status) {
      die(`step ${s.id} stopped (${r.error ? r.error.message : 'exit ' + r.status}). Fix what it says, then: npm run refresh -- --from=${s.id}`
        + (OFFLINE ? ' --offline' : '') + (TEXT === 'game' ? ' --text=game' : ''));
    }
  }
  console.log(`   ${s.id}: ${mins(Date.now() - t)}`);
}

/* The one loop in the chain: tools/extract-pickups.py reads wanted.json, which comes from
   js/collectibles.js, which the data step may have changed (a new piece's object). */
if (todo.some((s) => s.id === 'data')) {
  spawnSync('node', ['tools/spots-wanted.js'], { cwd: ROOT, stdio: 'ignore' });
  if (wantedRead !== null && read(WANTED) !== wantedRead) {
    die('kb/data/game/wanted.json changed after the scenes were read (new objects whose place the Map wants): '
      + 'run again from it, without a cache: npm run refresh -- --from=wanted --offline');
  }
}
const st = spawnSync('git', ['status', '--short'], { cwd: ROOT, encoding: 'utf8' }).stdout.trim();
console.log(`\nrefresh: done in ${mins(Date.now() - t0)}${PATCH ? ', patch ' + PATCH : ''}${failed.length ? ', without ' + failed.join(', ') : ''}. `
  + (st ? `${st.split('\n').length} paths changed (git status): read the diff, then npm test and npm run text -- --audit.`
    : 'Nothing changed: the data is this patch\'s already.'));
