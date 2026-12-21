#!/usr/bin/env node
/* tools/publish.js: builds what the live site serves, minified, into a folder; optionally pushes
   that folder (and nothing else) to a separate, public deploy repository.
     npm run publish-site -- --out <dir> [--force] [--no-minify]
     npm run publish-site -- --push <git remote> [--branch main] [--out <dir>] [--message <text>]
   The source stays as it is: no framework, no build, classic scripts, it opens with a double click
   over file://. Only what leaves the repo is minified, by this script, with esbuild (the one
   devDependency; `npm test` doesn't need it). Nothing is published unless --push is given.

   What it does:
     1. Takes the tracked files of the page: index.html, 404.html, the subpages (every top-level
        folder with an index.html: map/, es/, reelbugs/...), css/, js/, assets/, CNAME, .nojekyll,
        robots.txt, sitemap.xml, favicon.ico and the search console's google*.html. Everything
        else (design/, kb/, tools/, test/, docs/, .claude/, .githooks/, CLAUDE.md, README.md,
        LICENSE, package files...) stays in the private source. A top-level entry it doesn't know
        is NOT published and is named in a warning: add it to PUBLIC_* below if the page needs it.
     2. Minifies every .js and .css (esbuild: whitespace, syntax and local names; the top-level
        names the scripts share through the global scope are kept) and the HTML (comments and
        indentation out, inline scripts and styles minified).
     3. Cache-busts: every js/ and css/ URL in the pages (and the one script app-handoff.js loads
        later) gets ?v=<hash of that file's content>, so a browser never mixes an old script with
        a new one after a deploy (the "mend" case of js/app.js). Same content, same URL: the cache
        keeps what didn't change.
     4. Writes a LICENSE notice into the output (the served code is proprietary, all rights
        reserved; what was published before under MIT stays MIT; the game's assets, the wiki's data
        and the fonts keep their own terms). The source's own LICENSE is never copied.
     5. Checks the result: every local src/href of every page exists in the output.
     6. With --push <remote>: clones the remote's branch (or starts it empty), replaces its whole
        content with the build, commits ("deploy <source commit>") and pushes, never forced. It
        refuses a remote that is one of this repo's own, so the source can't be overwritten by
        accident. Without --push nothing leaves the machine. --out defaults to a temp folder then.
   Needs Node 22 and `npm install` once (esbuild). */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

// What the page serves. Folders of subpages are found (a top-level folder with an index.html).
const PUBLIC_FILES = ['index.html', '404.html', 'CNAME', '.nojekyll', 'robots.txt', 'sitemap.xml', 'favicon.ico'];
const PUBLIC_FILE_PATTERNS = [/^google[0-9a-f]+\.html$/];   // the search console's verification file
const PUBLIC_DIRS = ['assets', 'css', 'js'];
// What stays in the private source (named, so a new top-level entry shows up as a warning).
const PRIVATE = ['design', 'kb', 'tools', 'test', 'docs', '.claude', '.githooks', '.gitignore', 'CLAUDE.md',
  'README.md', 'LICENSE', 'package.json', 'package-lock.json', 'node_modules', '.git'];

// The notice the build carries: the served code is proprietary (the source's LICENSE has the full
// story, with the MIT part for what was public before it closed).
const NOTICE = `Pharloom Calculator (https://pharloomcalculator.com/)
Copyright (c) 2026 Albert (betorzdev). All rights reserved.

The code this site serves (its scripts, styles and pages) is proprietary. It is not licensed for
copying, modification, redistribution or reuse, whole or in part, without the author's written
permission.

Versions of the code published before the source was closed (the former public repository,
github.com/betorzdev/pharloom-calculator, up to its tag mit-final) were released under the MIT
License and stay under it.

Not covered, and under their own terms: the game's artwork, texts and names belong to Team Cherry
(Hollow Knight: Silksong); data from hollowknight.wiki (CC BY-SA 3.0); the fonts (SIL OFL 1.1,
assets/fonts/OFL.txt); the QR code generator by Project Nayuki (MIT, notice kept in
js/vendor/qrcodegen.js).
`;

function git(args, cwd, opts = {}) {
  const r = spawnSync('git', args, { cwd: cwd || ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, ...opts });
  return r;
}

// Sorts the tracked top-level entries into what is published and what isn't.
function classify(tracked) {
  const tops = new Map();   // top-level name -> has files directly under it as a folder?
  for (const f of tracked) {
    const i = f.indexOf('/');
    const name = i < 0 ? f : f.slice(0, i);
    tops.set(name, i >= 0);
  }
  const pageDirs = new Set(tracked.filter((f) => /^[^/]+\/index\.html$/.test(f)).map((f) => f.split('/')[0]));
  const pub = [], priv = [], unknown = [];
  for (const [name, isDir] of tops) {
    if (PRIVATE.includes(name)) priv.push(name);
    else if (!isDir && (PUBLIC_FILES.includes(name) || PUBLIC_FILE_PATTERNS.some((p) => p.test(name)))) pub.push(name);
    else if (isDir && (PUBLIC_DIRS.includes(name) || pageDirs.has(name))) pub.push(name);
    else unknown.push(name);
  }
  const publishes = (f) => { const i = f.indexOf('/'); return pub.includes(i < 0 ? f : f.slice(0, i)); };
  return { pub, priv, unknown, files: tracked.filter(publishes) };
}

// ---- Minifying ---------------------------------------------------------------------------------
let esbuild = null;
function loadEsbuild() {
  if (esbuild) return esbuild;
  try { esbuild = require('esbuild'); } catch (e) {
    console.error('esbuild is missing: run `npm install` once (it is this script\'s only dependency)');
    process.exit(2);
  }
  return esbuild;
}
// The scripts are classic: no format, no bundling, so what they share through the global scope
// keeps its name; only names inside functions and blocks are shortened.
function minJs(code, name) {
  const r = loadEsbuild().transformSync(code, { loader: 'js', minify: true, legalComments: 'none', sourcefile: name, charset: 'utf8' });
  return r.code;
}
function minCss(code, name) {
  const r = loadEsbuild().transformSync(code, { loader: 'css', minify: true, legalComments: 'none', sourcefile: name, charset: 'utf8' });
  return r.code;
}

// A page: comments and indentation out; inline <script> and <style> minified; <pre> and <textarea>
// untouched; JSON-LD kept as compact JSON.
function minHtml(html, name) {
  const parts = html.split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<pre\b[\s\S]*?<\/pre>|<textarea\b[\s\S]*?<\/textarea>)/gi);
  return parts.map((p, i) => {
    if (i % 2 === 0) {
      return p.replace(/<!--[\s\S]*?-->/g, '').split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
    }
    const m = /^(<(script|style)\b([^>]*)>)([\s\S]*?)(<\/\2>)$/i.exec(p);
    if (!m) return p;
    const [, open, tag, attrs, body, close] = m;
    if (!body.trim()) return open + close;
    if (tag.toLowerCase() === 'style') return open + minCss(body, name).trim() + close;
    if (/type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) return open + JSON.stringify(JSON.parse(body)) + close;
    if (/type\s*=/i.test(attrs) && !/type\s*=\s*["'](text|application)\/javascript["']/i.test(attrs)) return p;
    return open + minJs(body, name).trim() + close;
  }).join('\n');
}

const sha = (buf) => crypto.createHash('sha1').update(buf).digest('hex').slice(0, 8);

// ---- The build ---------------------------------------------------------------------------------
function build(out, { minify = true } = {}) {
  const tracked = git(['ls-files', '-z']).stdout.split('\0').filter(Boolean).filter((f) => fs.existsSync(path.join(ROOT, f)));
  const { pub, priv, unknown, files } = classify(tracked);
  for (const f of ['index.html', 'CNAME', 'js/app.js']) if (!files.includes(f)) throw new Error(`${f} is not tracked: is this the repo's root?`);
  const stats = { files: 0, bytesOut: 0, js: 0, css: 0, html: 0 };

  // 1. Scripts and styles first, so their hashes are known when the pages are written. The vendored
  //    library goes before app-handoff.js, which loads it by name and gets its versioned URL.
  const hashOf = new Map();   // 'js/app.js' -> 'a1b2c3d4'
  const body = new Map();     // path -> Buffer to write
  const assetsOrder = files.filter((f) => /^(js|css)\/.*\.(js|css)$/.test(f)).sort((a, b) => (/vendor\//.test(b) - /vendor\//.test(a)));
  for (const f of assetsOrder) {
    let code = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (f.endsWith('.js')) {
      // The one script a script loads later (QR code library).
      code = code.replace(/(['"`])(js\/[\w./-]+\.js)\1/g, (all, q, p) => (hashOf.has(p) ? `${q}${p}?v=${hashOf.get(p)}${q}` : all));
      if (minify) {
        // A vendored library keeps its licence notice (the MIT terms ask for it in every copy).
        const notices = /^js\/vendor\//.test(f) ? (code.match(/\/\*[\s\S]*?\*\//g) || []).filter((c) => /copyright/i.test(c)) : [];
        code = notices.map((c) => c.replace(/^\/\*/, '/*!') + '\n').join('') + minJs(code, f);
      }
      stats.js++;
    } else {
      if (minify) code = minCss(code, f);
      stats.css++;
    }
    const buf = Buffer.from(code);
    hashOf.set(f, sha(buf));
    body.set(f, buf);
  }
  const handoff = body.get('js/app-handoff.js');
  if (handoff && !/js\/vendor\/qrcodegen\.js\?v=\w+/.test(handoff.toString())) throw new Error('js/app-handoff.js no longer names js/vendor/qrcodegen.js: its URL wasn\'t versioned');

  // 2. Everything else: pages minified and versioned, the rest copied as is.
  const versioned = (html) => html.replace(/\b(src|href)="((?:js|css)\/[^"?#]+\.(?:js|css))"/g, (all, attr, p) => (hashOf.has(p) ? `${attr}="${p}?v=${hashOf.get(p)}"` : all));
  for (const f of files) {
    if (body.has(f)) continue;
    const buf = fs.readFileSync(path.join(ROOT, f));
    if (f.endsWith('.html') && !/^google/.test(f)) {
      let html = buf.toString('utf8');
      html = versioned(html);
      if (minify) html = minHtml(html, f);
      body.set(f, Buffer.from(html));
      stats.html++;
    } else body.set(f, buf);
  }

  body.set('LICENSE', Buffer.from(NOTICE));
  fs.mkdirSync(out, { recursive: true });
  for (const [f, buf] of body) {
    const to = path.join(out, f);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, buf);
    stats.files++;
    stats.bytesOut += buf.length;
  }

  // 3. The check: every local src/href of every page exists in the output.
  const problems = checkLinks(out, [...body.keys()].filter((f) => f.endsWith('.html')));
  return { stats, pub, priv, unknown, problems, hashOf };
}

function checkLinks(out, pages) {
  const problems = [];
  for (const page of pages) {
    const html = fs.readFileSync(path.join(out, page), 'utf8');
    const baseM = /<base\s+href="([^"]*)"/i.exec(html);
    const baseDir = baseM ? (baseM[1].startsWith('/') ? '' : path.posix.join(path.posix.dirname(page), baseM[1])) : path.posix.dirname(page);
    const scrubbed = html.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>').replace(/(<style\b[^>]*>)[\s\S]*?<\/style>/gi, '$1</style>').replace(/<base\b[^>]*>/gi, '');
    for (const m of scrubbed.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
      const u = m[1];
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(u)) continue;
      const clean = u.split(/[?#]/)[0];
      if (!clean) continue;
      let rel = clean.startsWith('/') ? clean.slice(1) : path.posix.normalize(path.posix.join(baseDir, clean));
      if (rel === '' || rel === '.' || rel.endsWith('/')) rel = path.posix.join(rel, 'index.html');
      if (!fs.existsSync(path.join(out, rel)) && !fs.existsSync(path.join(out, rel, 'index.html'))) problems.push(`${page}: ${u} -> ${rel} is missing`);
    }
  }
  return problems;
}

// ---- Pushing -----------------------------------------------------------------------------------
// Is this one of the source repo's own remotes? --push must never go there.
function isOwnRemote(remote) {
  const own = git(['remote', '-v']).stdout.split('\n').map((l) => l.split(/\s+/)[1]).filter(Boolean);
  const norm = (u) => u.replace(/\.git$/, '').replace(/^git@github\.com:/, 'https://github.com/').replace(/^ssh:\/\/git@github\.com\//, 'https://github.com/').replace(/\/$/, '').toLowerCase();
  return own.some((u) => norm(u) === norm(remote));
}

function push(out, remote, branch, message) {
  if (isOwnRemote(remote)) throw new Error(`${remote} is one of this repo's own remotes: --push goes to the separate deploy repo`);
  const src = git(['rev-parse', '--short', 'HEAD']).stdout.trim();
  const branchNow = git(['rev-parse', '--abbrev-ref', 'HEAD']).stdout.trim();
  if (branchNow !== 'main') console.warn(`warning: publishing from branch ${branchNow}, not main (the live site is main's)`);
  const dirty = git(['status', '--porcelain']).stdout.trim();
  if (dirty) console.warn('warning: the source has uncommitted changes; the deploy commit names the last commit only');
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'pharloom-deploy-'));
  const run = (args, opts) => {
    const r = git(args, work, opts);
    if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${(r.stderr || '').trim()}`);
    return r;
  };
  try {
    run(['init', '-q']);
    run(['remote', 'add', 'origin', remote]);
    const had = git(['fetch', '-q', '--depth', '1', 'origin', branch], work).status === 0;
    if (had) run(['checkout', '-q', '-B', branch, 'FETCH_HEAD']); else { run(['checkout', '-q', '--orphan', branch]); console.log(`the remote has no ${branch} yet: it starts empty`); }
    for (const e of fs.readdirSync(work)) if (e !== '.git') fs.rmSync(path.join(work, e), { recursive: true, force: true });
    fs.cpSync(out, work, { recursive: true });
    run(['add', '-A']);
    if (!run(['status', '--porcelain']).stdout.trim()) { console.log('nothing to publish: the deploy repo already has this build'); return false; }
    run(['commit', '-q', '-m', message || `deploy ${src}`]);
    run(['push', 'origin', `HEAD:refs/heads/${branch}`]);
    console.log(`pushed to ${remote} (${branch}): ${run(['log', '-1', '--format=%h %s']).stdout.trim()}`);
    return true;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

// ---- Command line ------------------------------------------------------------------------------
function main() {
  const opt = { branch: 'main' };
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const m = /^--([a-z-]+)$/.exec(args[i]);
    if (!m) usage('unknown argument: ' + args[i]);
    if (m[1] === 'force' || m[1] === 'no-minify') { opt[m[1]] = true; continue; }
    if (!['out', 'push', 'branch', 'message'].includes(m[1])) usage('unknown option: ' + args[i]);
    if (i + 1 >= args.length) usage('missing value for ' + args[i]);
    opt[m[1]] = args[++i];
  }
  if (!opt.out && !opt.push) usage('say where: --out <dir> to build, --push <git remote> to build and publish');
  if (opt.push && isOwnRemote(opt.push)) usage(`${opt.push} is one of this repo's own remotes: --push goes to the separate deploy repo`);
  const temp = !opt.out;
  const out = path.resolve(opt.out || fs.mkdtempSync(path.join(os.tmpdir(), 'pharloom-site-')));
  const rel = path.relative(ROOT, out);
  if (rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel))) usage('--out must be outside the repo: ' + out);
  if (out === path.parse(out).root || out === os.homedir() || ROOT.startsWith(out + path.sep)) usage('--out is a folder the repo lives in: ' + out);
  if (fs.existsSync(out) && fs.readdirSync(out).length) {
    if (!opt.force) usage(`${out} isn't empty: pick a new folder, or --force to empty it first`);
    for (const e of fs.readdirSync(out)) fs.rmSync(path.join(out, e), { recursive: true, force: true });
  }
  const r = build(out, { minify: !opt['no-minify'] });
  const kb = (n) => (n / 1024).toFixed(0) + ' KB';
  console.log(`built ${r.stats.files} files (${kb(r.stats.bytesOut)}) into ${out}: ${r.stats.js} scripts, ${r.stats.css} stylesheets and ${r.stats.html} pages minified`);
  console.log(`published: ${r.pub.sort().join(' ')}`);
  console.log(`kept private: ${r.priv.sort().join(' ')}`);
  if (r.unknown.length) console.warn(`warning: not published, not known to tools/publish.js: ${r.unknown.join(' ')} (add to PUBLIC_* or PRIVATE if it matters)`);
  if (r.problems.length) { console.error('broken references in the build:\n  ' + r.problems.join('\n  ')); process.exit(1); }
  if (opt.push) {
    try { push(out, opt.push, opt.branch, opt.message); } catch (e) { console.error(e.message); process.exit(1); }
  } else console.log('nothing was pushed (no --push)');
  if (temp) fs.rmSync(out, { recursive: true, force: true });
}

function usage(msg) {
  if (msg) console.error(msg);
  console.error('usage: npm run publish-site -- --out <dir> [--force] [--no-minify]\n       npm run publish-site -- --push <git remote> [--branch main] [--message <text>] [--out <dir>]');
  process.exit(2);
}

if (require.main === module) main();
module.exports = { NOTICE, isOwnRemote, classify, minHtml, minJs, minCss, checkLinks, PUBLIC_FILES, PUBLIC_DIRS, PRIVATE };
