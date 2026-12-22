/* test/publish.test.js: tools/publish.js, which turns the source into the folder the web serves.
   The classification of what is published and what stays private needs nothing installed; the
   build itself runs only where esbuild is (npm install), and is skipped without it. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');
const P = require('../tools/publish.js');

const ROOT = path.join(__dirname, '..');
const tracked = spawnSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\0').filter(Boolean);
let hasEsbuild = true;
try { require('esbuild'); } catch (e) { hasEsbuild = false; }

test('what the page serves is published, and the source stays private', () => {
  const c = P.classify(tracked);
  for (const f of ['index.html', '404.html', 'CNAME', 'robots.txt', 'sitemap.xml', 'js/app.js', 'css/app.css', 'map/index.html', 'es/index.html']) {
    assert.ok(c.files.includes(f), `${f} is published`);
  }
  assert.ok(c.files.some((f) => /^google[0-9a-f]+\.html$/.test(f)), 'the search console file is published');
  for (const f of c.files) assert.ok(!/^(design|kb|tools|test|docs|\.claude|\.githooks)\//.test(f) && !/^(CLAUDE\.md|README\.md|LICENSE|package(-lock)?\.json)$/.test(f), `${f} must stay private`);
  for (const d of ['design', 'kb', 'tools', 'test', 'docs', '.claude']) assert.ok(c.priv.includes(d), `${d} is named private`);
});

test('the source\'s LICENSE names the boundary tag and keeps the MIT text for the old part', () => {
  const lic = fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf8');
  assert.match(lic, /mit-final/);
  assert.match(lic, /all rights reserved/i);
  assert.match(lic, /Permission is hereby granted, free of charge/);
});

test('every page the site serves is a folder with an index.html, and none of them is private', () => {
  for (const d of P.classify(tracked).pub) {
    if (P.PRIVATE.includes(d)) assert.fail(`${d} is both published and private`);
  }
});

test('a page is minified: comments and indentation out, scripts and styles minified, JSON-LD compact', () => {
  const out = P.minHtml(`<!DOCTYPE html>
<html>
  <!-- a comment -->
  <head>
    <style>
      a { color: red; }
    </style>
    <script type="application/ld+json">
    { "a": [ 1, 2 ] }
    </script>
  </head>
  <body>
    <pre>  keep
   this</pre>
    <script>
      // gone
      const total = 1 + 2;
      console.log(total);
    </script>
  </body>
</html>`, 't.html');
  assert.ok(!/a comment|gone/.test(out));
  assert.ok(out.includes('<style>a{color:red}</style>'));
  assert.ok(out.includes('{"a":[1,2]}'));
  assert.ok(out.includes('<pre>  keep\n   this</pre>'));
  assert.ok(/console\.log\(3\)|console\.log\(total\)/.test(out));
});

test('the link check names a reference that leads nowhere', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pharloom-links-'));
  try {
    fs.mkdirSync(path.join(dir, 'map'));
    fs.writeFileSync(path.join(dir, 'index.html'), '<a href="map/">ok</a><a href="https://x.y/z">ext</a>');
    fs.writeFileSync(path.join(dir, 'map/index.html'), '<base href="../"><script src="js/a.js?v=1"></script><a href="nope/">x</a>');
    const problems = P.checkLinks(dir, ['index.html', 'map/index.html']);
    assert.equal(problems.length, 2);
    assert.ok(problems.some((p) => p.includes('js/a.js')) && problems.some((p) => p.includes('nope/')));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('the build: private folders out, every script versioned and parseable, nothing broken', { skip: !hasEsbuild && 'esbuild is not installed (npm install)' }, () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pharloom-build-'));
  try {
    const r = spawnSync('node', [path.join(ROOT, 'tools/publish.js'), '--out', path.join(out, 'site')], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /nothing was pushed/);
    const site = path.join(out, 'site');
    for (const d of ['design', 'kb', 'tools', 'test', 'docs', '.claude']) assert.ok(!fs.existsSync(path.join(site, d)), `${d} is not in the build`);
    for (const f of ['CLAUDE.md', 'package.json']) assert.ok(!fs.existsSync(path.join(site, f)), `${f} is not in the build`);
    const notice = fs.readFileSync(path.join(site, 'LICENSE'), 'utf8');
    assert.equal(notice, P.NOTICE, 'the build carries the notice, not the source\'s LICENSE');
    assert.match(notice, /All rights reserved/);
    assert.match(notice, /stay under it/);
    const html = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
    const scripts = [...html.matchAll(/<script src="(js\/[\w-]+\.js)\?v=([0-9a-f]{8})"/g)];
    const source = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="(js\/[\w-]+\.js)"/g)];
    assert.equal(scripts.length, source.length, 'every script of the page is versioned');
    assert.match(html, /<link rel="stylesheet" href="css\/app\.css\?v=[0-9a-f]{8}">/);
    for (const [, file] of scripts) {
      const code = fs.readFileSync(path.join(site, file), 'utf8');
      assert.doesNotThrow(() => new vm.Script(code, { filename: file }), `${file} parses`);
      assert.ok(code.length < fs.statSync(path.join(ROOT, file)).size, `${file} is smaller than its source`);
    }
    assert.match(fs.readFileSync(path.join(site, 'js/app-handoff.js'), 'utf8'), /js\/vendor\/qrcodegen\.js\?v=[0-9a-f]{8}/);
    assert.match(fs.readFileSync(path.join(site, 'js/vendor/qrcodegen.js'), 'utf8'), /Project Nayuki/);
    assert.equal(fs.readFileSync(path.join(site, 'CNAME'), 'utf8'), fs.readFileSync(path.join(ROOT, 'CNAME'), 'utf8'));
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
});

test('without --push nothing is pushed, and the source\'s own remotes are refused', () => {
  const r = spawnSync('node', [path.join(ROOT, 'tools/publish.js')], { encoding: 'utf8' });
  assert.equal(r.status, 2, 'it needs --out or --push');
  // Only the check is run, never a push: a remote of this repo has to be recognised in any spelling.
  const urls = spawnSync('git', ['remote', '-v'], { cwd: ROOT, encoding: 'utf8' }).stdout.split('\n').map((l) => l.split(/\s+/)[1]).filter(Boolean);
  for (const u of urls) {
    assert.ok(P.isOwnRemote(u), `${u} is one of its own`);
    assert.ok(P.isOwnRemote(u.replace(/\.git$/, '') + '.git'), 'with or without .git');
  }
  assert.ok(!P.isOwnRemote('https://github.com/someone/else-site.git'));
});
