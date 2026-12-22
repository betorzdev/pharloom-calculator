/* js/app-map-ways.js: the way finder's test, for the maintainer (#view=map&ways=1, App.ways): the
   Map, where a click sets a point A and the next one a point B, and the way js/paths.js finds
   between them is drawn (the same thread as the route to 100%), to check by hand that it goes
   where Hornet would.
     The panel     a band under the map, above the legend: A and B (their scenes), the way's
                   length, rooms, rides and the time it took; which rides are open (the game's,
                   all of them, none); the rooms' shapes on or off; Swap and Clear.
     On the map    the marks faded, the way (a run walked bright, a ride dotted), A and B as knots, and
                   with Shapes on, the cells js/shapes.js has of each room the way goes through.
     Clicks        a click in the map (not a drag) is a point: A, then B, then A again. Marks
                   don't open their cards in this mode. A and B are kept through a reload
                   (sessionStorage pharloom.ways).
     Audit         the rooms js/way-audit.js lists (their doors the game's terrain keeps apart, or a
                   piece between them that moves, opens or breaks), one at a time, framed: its
                   doors numbered on the map, its moving pieces, and for each two doors whether a
                   way goes between them (the game's terrain, else js/way-fixes.js). A box clicked
                   overrules the game; again, back to it. "Looks right" marks the room seen. Save
                   sends the fixes to `npm run admin` (tools/admin.js), else Copy. Unsaved ones are
                   kept in sessionStorage with the rest.
   Shares SS.app with js/app.js (see there); reads the Map through App.mapApi (js/app-map.js). */
(() => {
  'use strict';
  const SS = globalThis.SS;
  const App = SS.app, A = App.mapApi, P = SS.paths;
  App.waysOn = () => !!App.ways;
  if (!A || !P) return;
  const { t, esc, NT, render, actions } = App;
  const on = () => !!App.ways;

  /* ── What's being tried ── */
  const KEY = 'pharloom.ways';
  let st = null;
  function cur() {
    if (st) return st;
    let kept = null;
    try { kept = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { kept = null; }
    st = { a: null, b: null, rides: 'game', shapes: false, audit: false, room: null, fixes: null, ...(kept && typeof kept === 'object' ? kept : {}) };
    if (st.fixes) useFixes(st.fixes);
    return st;
  }
  function keep() { try { sessionStorage.setItem(KEY, JSON.stringify(cur())); } catch (e) { /* no storage */ } }
  // The rides open: the game's (its lit), every one, or none.
  function lit() {
    const s = cur(), M = SS.map, R = SS.rooms;
    if (s.rides === 'none') return [];
    if (s.rides === 'all' || !App.game || !App.game()) return [...M.PINS, ...(R.SEA || [])].map((p) => p[0] + ' ' + p[3]).concat(Object.values(R.BOAT || {}).filter(Boolean));
    return App.game().lit || [];
  }
  // The pieces this game's map takes off (Free mode: the world before Act 3): which of a room's
  // versions a point is in, and the rooms a way can't go through.
  const off = () => SS.rooms.mapView(App.game ? App.game() : null).off;
  let way = null, ms = 0, stamp = '', withAll = false;
  function work() {
    const s = cur(), gone = off(), id = JSON.stringify([s.a, s.b, s.rides, s.fixes, [...gone]]);
    if (id === stamp) return;
    // A and B in the room this game has at their point (kept ones were placed for another game, maybe).
    for (const k of ['a', 'b']) if (s[k]) { const p = P.sceneAt({ x: s[k].x, y: s[k].y }, gone); if (p) s[k] = p; }
    stamp = id;
    way = null;
    if (!s.a || !s.b) return;
    const t0 = performance.now();
    way = P.from(s.a, lit(), gone).way(s.b) || false;
    ms = performance.now() - t0;
    // None with this game's rides (the Seaswimmer not yet Hornet's, to the far islands): is there one with all of them?
    const all = [...SS.map.PINS, ...(SS.rooms.SEA || [])].map((p) => p[0] + ' ' + p[3]).concat(Object.values(SS.rooms.BOAT || {}).filter(Boolean));
    withAll = way === false && s.rides !== 'all' && !!P.from(s.a, all, gone).way(s.b);
  }

  /* ── The panel ── */
  const where = (p, n) => `<span><b>${n}</b> ${p ? `<span${NT}>${esc(p.scene)}</span> <span>${Math.round(p.x)}, ${Math.round(p.y)}</span>` : '<span>·</span>'}</span>`;
  function panelHtml() {
    const s = cur();
    const opt = (v, label) => `<button type="button" class="text-btn${s.rides === v ? ' is-pending' : ''}" data-act="wfRides" data-value="${v}" aria-pressed="${s.rides === v}">${esc(t(label))}</button>`;
    const fig = (label, v) => `<span><b>${esc(t(label))}</b> <span>${v}</span></span>`;
    const result = !s.a || !s.b ? `<span>${esc(t('wfHint'))}</span>`
      : way === false ? `<span class="is-pending">${esc(t(withAll ? 'wfNoneLit' : 'wfNone'))}</span>`
      : way ? [fig('wfLength', `${Math.round(way.len)} px`), fig('wfRooms', way.scenes.length), fig('wfRides', way.rides.length), fig('wfTime', `${ms.toFixed(1)} ms`)].join('') : '';
    return `<div class="mp-adm mp-wf" aria-label="${esc(t('wfTitle'))}">
      <div class="mp-adm-h"><b>${esc(t('wfTitle'))}</b></div>
      <div class="mp-adm-col">${where(s.a, 'A')}${where(s.b, 'B')}
        <div class="mp-wf-row"><button type="button" class="text-btn" data-act="wfSwap"${s.a && s.b ? '' : ' disabled'}>${esc(t('wfSwap'))}</button>
          <button type="button" class="text-btn" data-act="wfClear"${s.a ? '' : ' disabled'}>${esc(t('wfClear'))}</button></div></div>
      <div class="mp-adm-col">${result}</div>
      <div class="mp-adm-col"><span><b>${esc(t('wfOpen'))}</b></span>
        <div class="mp-wf-row">${opt('game', 'wfGame')}${opt('all', 'wfAll')}${opt('none', 'wfNoRides')}</div>
        <label class="mp-wf-row"><input type="checkbox" data-act="wfShapes"${s.shapes ? ' checked' : ''}> ${esc(t('wfShapes'))}</label>
        <label class="mp-wf-row"><input type="checkbox" data-act="wfAudit"${s.audit ? ' checked' : ''}> ${esc(t('wfAudit'))}</label></div>
    </div>${s.audit ? auditHtml() : ''}`;
  }

  /* ── The audit ── */
  const WF = SS.wayFixes;
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const fixes = () => cur().fixes || WF.FIXES;
  // The fixes being made are the ones the way finder reads (js/way-fixes.js's FIXES, in place).
  function useFixes(f) {
    for (const k of ['apart', 'joined', 'seen']) WF.FIXES[k] = clone(f[k] || {});
    P.mended();
  }
  let saved = null;   // js/way-fixes.js as loaded, to tell what's unsaved
  const unsaved = () => { if (!saved) saved = JSON.stringify(WF.FIXES); return cur().fixes ? Object.keys(cur().fixes).reduce((n, k) => n + (JSON.stringify(cur().fixes[k]) !== JSON.stringify(JSON.parse(saved)[k]) ? 1 : 0), 0) : 0; };
  function change(f) {
    const s = cur();
    if (!saved) saved = JSON.stringify(WF.FIXES);
    const w = clone(fixes());
    f(w);
    for (const k of ['apart', 'joined']) for (const sc of Object.keys(w[k] || {})) if (!w[k][sc].length) delete w[k][sc];
    s.fixes = w;
    useFixes(w);
    keep();
    render();
  }
  const rooms = () => Object.keys(SS.wayAudit || {});
  function doorPoint(scene, name) {
    const at = name.indexOf('@'), b = at < 0 ? name : name.slice(0, at);
    const pts = SS.doors[scene.toLowerCase() + '>' + b.toLowerCase()] || [];
    if (at < 0) return pts[0] ? { x: pts[0][0], y: pts[0][1] } : null;
    const [x, y] = name.slice(at + 1).split(',').map(Number), p = pts.find((q) => Math.round(q[0]) === x && Math.round(q[1]) === y);
    return p ? { x: p[0], y: p[1] } : null;
  }
  // Two doors of the room: whether a way goes between them (by the game, by a fix), and whether a moving piece parts them.
  function pair(scene, a, b) {
    const pa = doorPoint(scene, a[0]), pb = doorPoint(scene, b[0]);
    const za = pa && P.zoneAt(scene, pa), zb = pb && P.zoneAt(scene, pb), game = za === null || zb === null || za === zb;
    const has = (m) => ((m && m[scene]) || []).some(([x, y]) => (x === a[0] && y === b[0]) || (x === b[0] && y === a[0]));
    const f = fixes(), fix = has(f.apart) ? false : has(f.joined) ? true : null;
    return { game, fix, way: fix === null ? game : fix, moves: game && a[1] !== b[1] };
  }
  let server = null, copyText = '';
  function askServer() {
    if (server !== null) return;
    server = false;
    if (location.protocol === 'file:') return;
    fetch('/__admin/ping').then((r) => r.ok, () => false).then((ok) => { if (ok) { server = true; render(); } });
  }
  async function save() {
    const all = clone(fixes());
    if (server) {
      try {
        const r = await fetch('/__admin/way-fixes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(all) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || String(r.status));
        saved = JSON.stringify(all);
        cur().fixes = null;
        keep();
        App.toast(t('wfSaved'));
      } catch (e) { App.toast(t('admFail', { e: e.message })); }
      render();
      return;
    }
    const text = WF.format(all);
    const done = () => { copyText = ''; App.toast(t('wfCopied')); render(); };
    const fallback = () => { copyText = text; render(); };
    try { navigator.clipboard.writeText(text).then(done, fallback); } catch (e) { fallback(); }
  }
  function auditHtml() {
    askServer();
    const s = cur(), list = rooms(), i = Math.max(0, list.indexOf(s.room)), scene = list[i];
    if (!scene) return '';
    const [moving, doors] = SS.wayAudit[scene], seen = !!(fixes().seen || {})[scene], n = unsaved();
    const done = list.filter((r) => (fixes().seen || {})[r]).length;
    const head = `<div class="mp-adm-col"><span><b${NT}>${esc(scene)}</b> <span>${esc(t('wfRoom', { n: i + 1, all: list.length }))} · ${esc(t('wfDone', { n: done }))}</span></span>
      <div class="mp-wf-row"><button type="button" class="text-btn" data-act="wfRoom" data-value="-1">${esc(t('wfPrev'))}</button>
        <button type="button" class="text-btn" data-act="wfRoom" data-value="1">${esc(t('wfNext'))}</button>
        <button type="button" class="text-btn${seen ? ' is-pending' : ''}" data-act="wfSeen" aria-pressed="${seen}">${esc(t(seen ? 'wfIsSeen' : 'wfSeen'))}</button></div>
      <div class="mp-wf-row">${n ? `<span class="is-pending">${esc(t('admPending', { n }))}</span>` : ''}
        <button type="button" class="text-btn" data-act="wfSave"${n || copyText ? '' : ' disabled'}>${esc(t(server ? 'admSave' : 'admCopy'))}</button></div>
      ${copyText ? `<textarea class="mp-adm-in mp-adm-text" readonly aria-label="${esc(t('admCopy'))}"${NT}>${esc(copyText)}</textarea>` : ''}</div>`;
    const pieces = `<div class="mp-adm-col"><span><b>${esc(t('wfMoving'))}</b></span>
      ${moving.length ? `<ul class="mp-wf-list"${NT}>${moving.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : `<span>${esc(t('wfNoPieces'))}</span>`}</div>`;
    const cell = (a, b, j, k) => {
      const q = pair(scene, a, b), title = [t(q.way ? 'wfWay' : 'wfNoWay'), q.fix !== null ? t('wfFixed') : '', q.moves ? t('wfMoves') : ''].filter(Boolean).join(' · ');
      return `<td><button type="button" class="mp-wf-pair${q.fix !== null ? ' is-pending' : ''}${q.moves ? ' is-moves' : ''}" data-act="wfPair" data-value="${j},${k}" title="${esc(title)}" aria-label="${j + 1}–${k + 1}: ${esc(title)}">${q.way ? '✓' : '✗'}${q.moves ? '*' : ''}</button></td>`;
    };
    // Each two doors once: door j's row, door k's column, k after j (the first column and the last row would be empty).
    const rows = doors.slice(0, -1).map((a, j) => `<tr><th scope="row"><b>${j + 1}</b> <span${NT}>${esc(a[0])}</span></th>${doors.slice(1).map((b, k1) => (k1 + 1 <= j ? '<td></td>' : cell(a, b, j, k1 + 1))).join('')}</tr>`).join('');
    const last = doors.length - 1;
    const table = `<div class="mp-adm-col"><span><b>${esc(t('wfDoors'))}</b> <span>${esc(t('wfPairHint'))}</span></span>
      <table class="mp-wf-doors"><thead><tr><th></th>${doors.slice(1).map((_, k1) => `<th scope="col">${k1 + 2}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
      <span><b>${last + 1}</b> <span${NT}>${esc(doors[last][0])}</span></span></div>`;
    return `<div class="mp-adm mp-wf mp-wf-audit" aria-label="${esc(t('wfAudit'))}">${head}${table}${pieces}</div>`;
  }
  function auditSvg() {
    const s = cur(), list = rooms(), scene = list[Math.max(0, list.indexOf(s.room))];
    if (!scene) return '';
    return SS.wayAudit[scene][1].map(([name], j) => {
      const p = doorPoint(scene, name);
      return p ? `<g class="rt-n mp-wf-door" style="transform:translate(${f1(p.x)}px,${f1(p.y)}px) scale(var(--k,1))"><circle r="0.24"/><text y="0.015">${j + 1}</text></g>` : '';
    }).join('');
  }
  let framed = null;
  function frameRoom() {
    const s = cur(), list = rooms(), scene = list[Math.max(0, list.indexOf(s.room))], r = scene && SS.rooms.roomOf(scene), b = r && SS.map.ROOMS[r.scene];
    if (!b || framed === scene) return;
    framed = scene;
    A.frame(b[0], b[1], b[2], b[3]);
  }

  /* ── On the map ── */
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  function shapesSvg(scenes) {
    let d = '';
    for (const scene of new Set(scenes)) {
      const g = P.room(scene);
      if (!g) continue;
      for (let y = 0; y < g.ch; y++) {
        let x = 0;
        while (x < g.cw) {
          if (!g.open[y * g.cw + x]) { x++; continue; }
          const x0 = x;
          while (x < g.cw && g.open[y * g.cw + x]) x++;
          d += `M${(g.cx + x0) * g.C},${(g.cy + y) * g.C}h${(x - x0) * g.C}v${g.C}h${-(x - x0) * g.C}z`;
        }
      }
    }
    return d ? `<path class="mp-wf-cells" d="${d}"/>` : '';
  }
  function waySvg() {
    const s = cur();
    const knot = (p, n) => p ? `<g class="rt-n" style="transform:translate(${f1(p.x)}px,${f1(p.y)}px) scale(var(--k,1))"><circle r="0.24"/><text y="0.015">${n}</text></g>` : '';
    let out = '';
    if (way) {
      if (s.shapes) out += shapesSvg(way.scenes);
      const arc = (a, b) => {
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y;
        return `M${f1(a.x)},${f1(a.y)} Q${f1(mx - dy * 0.2)},${f1(my + dx * 0.2)} ${f1(b.x)},${f1(b.y)}`;
      };
      out += way.rides.map(([a, b]) => `<path class="rt-ride" d="${arc(a, b)}"/>`).join('');
      out += way.runs.map((r) => `<path class="rt-way" d="${P.svg(r)}"/>`).join('');
    } else if (s.shapes && s.a) out += shapesSvg([s.a.scene, s.b && s.b.scene].filter(Boolean));
    return `<g class="rt mp-wf-way" aria-hidden="true">${out}${s.audit ? auditSvg() : ''}${knot(s.a, 'A')}${knot(s.b, 'B')}</g>`;
  }

  const paint = App.screens.map;
  App.screens.map = (sec) => {
    paint(sec);
    if (!on()) return;
    const marks = sec.querySelector('.mp-svg .mp-marks');
    if (!marks) return;
    if (!SS.shapes) { P.ready(() => render()); return; }
    if (cur().audit && !SS.wayAudit) { loadAudit(); return; }
    work();
    sec.querySelector('.mp-svg').classList.add('is-ways');   // the marks faded: the way is what's looked at
    marks.insertAdjacentHTML('afterend', waySvg());
    sec.querySelector('.mp-stage').insertAdjacentHTML('afterend', panelHtml());
    if (cur().audit) requestAnimationFrame(frameRoom);
  };
  // js/way-audit.js, beside js/paths.js, the first time the audit is on.
  let auditAsked = false;
  function loadAudit() {
    if (auditAsked) return;
    auditAsked = true;
    const me = document.querySelector('script[src$="js/paths.js"]'), el = document.createElement('script');
    el.src = me ? me.src.replace(/paths\.js(\?.*)?$/, 'way-audit.js') : 'js/way-audit.js';
    el.onload = el.onerror = () => { if (!SS.wayAudit) { SS.wayAudit = {}; } render(); };
    document.head.appendChild(el);
  }

  /* ── A click is a point ── */
  let down = null;
  const inView = (e) => { const sec = App.screenOf('map'), v = sec && sec.querySelector('.mp-view'); return v && v.contains(e.target) && !e.target.closest('.mp-find, .mp-tools, .mp-card-wrap') ? v : null; };
  window.addEventListener('pointerdown', (e) => { if (on() && inView(e)) down = { x: e.clientX, y: e.clientY }; }, true);
  window.addEventListener('click', (e) => {
    if (!on() || !inView(e) || !SS.shapes) return;
    const moved = down && Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y) > 5;
    down = null;
    e.stopPropagation();
    e.preventDefault();
    if (moved) return;
    const [x, y] = A.toMap(e.clientX, e.clientY), p = P.sceneAt({ x, y }, off());
    if (!p) { App.toast(t('wfOff')); return; }
    const s = cur();
    if (!s.a || s.b) { s.a = p; s.b = null; } else s.b = p;
    keep();
    render();
  }, true);

  Object.assign(actions, {
    wfSwap() { const s = cur(); [s.a, s.b] = [s.b, s.a]; keep(); render(); },
    wfClear() { const s = cur(); s.a = s.b = null; keep(); render(); },
    wfRides(node) { cur().rides = node.dataset.value; keep(); render(); },
    wfShapes() { const s = cur(); s.shapes = !s.shapes; keep(); render(); },
    wfAudit() { const s = cur(); s.audit = !s.audit; framed = null; keep(); render(); },
    wfRoom(node) {
      const s = cur(), list = rooms(), i = Math.max(0, list.indexOf(s.room));
      s.room = list[(i + Number(node.dataset.value) + list.length) % list.length];
      keep(); render();
    },
    wfSeen() {
      const scene = rooms()[Math.max(0, rooms().indexOf(cur().room))];
      if (!scene) return;
      const was = !!(fixes().seen || {})[scene], list = rooms();
      change((w) => { w.seen = w.seen || {}; if (was) delete w.seen[scene]; else w.seen[scene] = true; });
      // Seen: on to the next room not seen yet.
      if (!was) { const i = list.indexOf(scene), next = list.slice(i + 1).concat(list.slice(0, i)).find((r) => !(fixes().seen || {})[r]); if (next) { cur().room = next; keep(); render(); } }
    },
    wfPair(node) {
      const scene = rooms()[Math.max(0, rooms().indexOf(cur().room))], doors = SS.wayAudit[scene][1];
      const [j, k] = node.dataset.value.split(',').map(Number), a = doors[j], b = doors[k], q = pair(scene, a, b);
      const drop = (m) => { m[scene] = (m[scene] || []).filter(([x, y]) => !((x === a[0] && y === b[0]) || (x === b[0] && y === a[0]))); };
      change((w) => {
        w.apart = w.apart || {}; w.joined = w.joined || {};
        drop(w.apart); drop(w.joined);
        // No fix yet: one against the game's. A fix: dropped, back to the game's.
        if (q.fix === null) { const m = q.game ? w.apart : w.joined; m[scene] = [...(m[scene] || []), [a[0], b[0]]]; }
      });
    },
    wfSave() { save(); },
  });
})();
