/* test/boot.test.js: js/app-boot.js checks that every script of the page registered what it
   should (PARTS), so a script that failed to load reloads the page once. The list has to follow
   the page: every script index.html loads is in it, and every path is defined by its file. */
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const boot = read('js/app-boot.js');
const parts = [...boot.matchAll(/\['(js\/[\w-]+\.js)', '([\w.]+)'\]/g)].map((m) => [m[1], m[2]]);
const loaded = [...read('index.html').matchAll(/<script src="(js\/[\w-]+\.js)"/g)].map((m) => m[1]);

test('every script index.html loads is in the boot check, and nothing else', () => {
  assert.ok(loaded.length > 40, 'found the page\'s scripts');
  const listed = parts.map((p) => p[0]);
  for (const f of loaded) if (f !== 'js/app-boot.js') assert.ok(listed.includes(f), `${f} is in PARTS (js/app-boot.js)`);
  for (const f of listed) assert.ok(loaded.includes(f), `${f} in PARTS is loaded by index.html`);
});

/* The screens hidden for now (js/app.js OFF) keep their code here and out of the page: Combat's
   scripts were 35 KB of every first visit for nobody (13-Dec-2026). Shown again, the page needs them. */
test('a hidden screen\'s scripts are not loaded, and a shown one\'s are', () => {
  const off = /const OFF = \[([^\]]*)\]/.exec(read('js/app.js'))[1].includes("'fight'");
  for (const f of ['js/enemy-damage.js', 'js/phases.js', 'js/stagger.js', 'js/fight.js', 'js/app-fight.js']) {
    assert.equal(loaded.includes(f), !off, `${f} ${off ? 'is loaded by index.html with Combat hidden' : 'is missing from index.html with Combat shown'}`);
  }
});

test('each part is something its file defines', () => {
  for (const [file, p] of parts) {
    const last = p.split('.').pop();
    assert.ok(new RegExp(`\\b${last}\\b`).test(read(file)), `${file} mentions ${p}`);
  }
});
