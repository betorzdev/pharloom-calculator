/* js/app-run.js: «Your run», a mode of the Map (design/150-run-story-study.md; Albert's picks,
   21-Dec-2026: a switch by the zoom; each moment with the thing's picture, its game name, the area,
   the hours, the % and the day, and what came since the Auto Save before in pictures; it plays on a
   press, an Auto Save a second; before the Auto Saves are added, the thread from the save itself and
   the ask that names their folder).

   The Map (js/app-map.js) asks this file four things: App.runTool (the switch), App.runMap (the
   game to draw: the save's at the moment shown, or null with the mode off), App.runPanel (in place
   of the legend) and App.runAfter (after it paints: the thread over the map, the track, the
   moment). The story itself is js/story.js. Shares SS.app with js/app.js (see there). */
(() => {
  'use strict';
  const SS = globalThis.SS, App = SS.app;
  const { t, pick, NT, esc, prefs, actions, render, toast, track, load, save } = App;
  const F = SS.savefile, ST = SS.story, R = SS.rooms, D = SS.data, CO = SS.collectibles, PT = SS.paths;

  const run = { on: false, t: null, playing: false, done: false, last: 0, shown: -1, reading: null, followed: false };
  const phone = () => matchMedia('(max-width: 599px)').matches;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const num = (n) => App.NF[0].format(n);
  const hours = (s) => t('runHours', { h: num(Math.floor(s / 3600)) });
  const pct = (p) => num(p) + App.pctSpace();
  const locale = () => SS.i18n.locale();
  const dayOf = (d) => { try { return d.toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
  const ymd = (s) => { const [y, m, d] = String(s).split('/').map(Number); return y && m && d ? dayOf(new Date(y, m - 1, d)) : ''; };

  /* ── The story of the game shown ───────────────────────────────────────── */
  /* The moments: the Auto Saves added that still fit the save (js/story.js merge), then the save
     itself (now). Each with the rooms it had walked (nv). Read again when a key changes. */
  let memo = null, linkMemo = null;
  function model(own) {
    const trailText = load('pharloom.trail'), storyText = load('pharloom.story');
    const m = App.gameMeta() || {};
    const stamp = [trailText, storyText, m.saved, m.time, own.visited.length].join('|');
    if (memo && memo.stamp === stamp) return memo;
    const tr = ST.trail(own, trailText);
    const pts = tr ? ST.merge(ST.read(storyText), [], tr, m.time || 0).pts : [];
    const now = { now: true, t: Math.round(m.time || 0), p: Math.round(m.completion || 0), a: own.area, nv: tr ? tr.v.length : 0, has: ST.thingsOf(own), saved: m.saved };
    if (tr && (!linkMemo || linkMemo.text !== trailText)) linkMemo = { text: trailText, rooms: ST.links(tr.v) };
    memo = { stamp, own, tr, pts, moments: [...pts, now], rooms: tr ? linkMemo.rooms : [], profile: m.profile, time: m.time || 0 };
    return memo;
  }
  /* The thread by the doors: each step's line through the rooms it crossed (js/paths.js along), once
     their shapes are in; straight from room to room until then, and where there's no door between two.
     Worked out a few at a time, so opening the mode never waits for it, and shown whole. */
  const SLICE = 10;   // ms at a time
  function weave(md) {
    if (!md.tr || !PT || !linkMemo || linkMemo.woven) return;
    linkMemo.woven = true;
    const mine = linkMemo;
    PT.ready((ok) => {
      if (!ok) { mine.woven = false; return; }
      const from = mine.rooms, out = [], done = new Map();
      const one = (v) => Math.round(v * 10) / 10;
      const next = () => {
        if (linkMemo !== mine || !run.on) { mine.woven = false; return; }
        const t0 = performance.now();
        while (out.length < from.length && performance.now() - t0 < SLICE) {
          const j = out.length, [p, link, way] = from[j], prev = j && out[j - 1][0];
          const sc = R.graphScene(md.tr.v[j]) || md.tr.v[j];
          const q = p && PT.stand(sc, { x: p[0], y: p[1] }), at = q && [one(q.x), one(q.y)];
          let line = null;
          if (at && prev && way) {
            const k = way.join() + '|' + prev + '|' + at;
            if (!done.has(k)) {
              const pts = PT.along({ x: prev[0], y: prev[1] }, way, { x: at[0], y: at[1] });
              done.set(k, pts && pts.slice(1).map((v) => `L${one(v.x)} ${one(v.y)}`).join(''));
            }
            line = done.get(k);
          }
          out.push([at || null, link, way, line]);
        }
        if (out.length < from.length) { setTimeout(next); return; }
        mine.rooms = out;
        if (memo) memo.rooms = out;
        paint();
      };
      next();
    });
  }
  // Where the play head can go: an Auto Save each (and now), or with none the rooms from 0 to 1.
  const span = (md) => (md.pts.length ? md.moments.length - 1 : 1);
  const at = (md) => Math.max(0, Math.min(span(md), run.t == null ? span(md) : run.t));
  const index = (md) => (md.pts.length ? Math.floor(at(md) + 1e-6) : span(md));
  // The game at a moment: an Auto Save's map, Hornet at its bench; the save's own for now.
  const gameOf = (own, md, i) => (md.pts.length && i < md.moments.length - 1 ? ST.gameAt(own, md.moments[i], md.tr) : own);
  function roomsAt(md, x) {
    if (!md.pts.length) return Math.round(x * md.rooms.length);
    const i = Math.floor(x), f = x - i, ms = md.moments;
    return i >= ms.length - 1 ? ms[ms.length - 1].nv : Math.round(ms[i].nv + f * (ms[i + 1].nv - ms[i].nv));
  }
  // Where the bright end of the thread starts: at the moment before (what's new at this one), or
  // with no Auto Saves the last forty rooms.
  function newFrom(md, x) {
    if (!md.pts.length) return Math.max(0, roomsAt(md, x) - 40);
    const i = Math.floor(x);
    return x === i ? (i > 0 ? md.moments[i - 1].nv : 0) : md.moments[i].nv;
  }
  const xyMemo = new Map();
  function xyOf(own, md, i) {
    const k = md.stamp + '#' + i;
    if (!xyMemo.has(k)) { if (xyMemo.size > 200) xyMemo.clear(); xyMemo.set(k, R.restPoint(gameOf(own, md, i), [])); }
    return xyMemo.get(k);
  }

  /* ── What a moment shows ───────────────────────────────────────────────── */
  const HORNET = 'assets/hornet/stand.png';
  const ROMAN = ['', 'I', 'II', 'III'];
  function whatOf(p) {
    if (p.now) return { pic: HORNET, name: t('runNow') };
    const e = ST.eventOf(p.e);
    if (!e) return { pic: HORNET, name: t('runAutoSave') };
    if (e.act) return { act: e.act, name: pick(e.sup) + ' · ' + pick(e.name), label: pick(e.label) };
    return { pic: e.pic || HORNET, name: e.name ? pick(e.name) : pick(e.label), label: pick(e.label) };
  }
  // The things that came since the moment before, as pictures: Tools, Crests, Skills, abilities, bosses.
  const BOOK = new Map(SS.journal.BOOK.map((e) => [e.id, e]));
  function picOf(id) {
    const [kind, x] = [id.slice(0, id.indexOf(':')), id.slice(id.indexOf(':') + 1)];
    const of = (list) => list.find((y) => y.id === x);
    if (kind === 'tool') { const y = of(D.TOOLS); return y && { src: `assets/icons/tools/${x}.webp`, name: pick(y.name) }; }
    if (kind === 'crest') { const y = of(D.CRESTS); return y && { src: `assets/icons/crests/${x}.webp`, name: pick(y.name) }; }
    if (kind === 'skill') { const y = of(D.SKILLS); return y && { src: `assets/icons/skills-inv/${x}.webp`, name: pick(y.name) }; }
    if (kind === 'art') { const y = of(D.ARTS); return y && { src: `assets/icons/arts/${x}.webp`, name: pick(y.name) }; }
    if (kind === 'boss') {
      const e = (App.mapApi && App.mapApi.bookOf && App.mapApi.bookOf(x)) || BOOK.get(x);
      return e && { src: `assets/journal/art/${e.key.toLowerCase()}.webp`, name: pick(e.name), boss: true };
    }
    return null;
  }
  const WAY_MAX = 9;
  function momentHtml(md, i) {
    const p = md.moments[i], w = whatOf(p);
    const art = w.act ? `<span class="rn-act-art" aria-hidden="true"><span>${ROMAN[w.act]}</span></span>` : `<img class="rn-art" src="${w.pic}" alt="">`;
    const area = p.a && CO.AREAS[p.a] ? pick(CO.AREAS[p.a]) : '';
    const day = p.now ? (p.saved ? dayOf(new Date(p.saved)) : '') : ymd(p.d);
    const before = i > 0 ? new Set(md.moments[i - 1].has) : null;
    const way = before ? p.has.filter((x) => !before.has(x)).map(picOf).filter(Boolean) : [];
    const pics = way.slice(0, way.length > WAY_MAX ? WAY_MAX - 1 : WAY_MAX)
      .map((x) => `<img${x.boss ? ' class="is-boss"' : ''} src="${x.src}" alt="${esc(x.name)}" title="${esc(x.name)}">`).join('');
    const more = way.length > WAY_MAX ? `<span class="rn-more">+${num(way.length - WAY_MAX + 1)}</span>` : '';
    return `<div class="rn-moment"${p.a ? App.areaLight(p.a) : ''}>
        ${art}
        <div class="rn-what">${area ? `<p class="rn-sup"${NT}>${esc(area)}</p>` : ''}<p class="rn-name"${NT}>${esc(w.name)}</p>
          ${w.label ? `<p class="rn-game"${NT}>${esc(w.label)}</p>` : ''}
          <p class="rn-when"><b>${esc(hours(p.t))}</b> · ${esc(pct(p.p))}${day ? ` · ${esc(day)}` : ''}</p></div>
        ${way.length ? `<div class="rn-way"><span class="rn-way-t">${esc(t('runSince'))}</span>${pics}${more}</div>` : ''}
      </div>`;
  }

  /* ── The switch, by the zoom ───────────────────────────────────────────── */
  // A thread wound on the needle: the run.
  const THREAD = '<svg class="rn-icon" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="M3 13 L13 3"/><path d="M11.5 2.5 l2 2"/><path d="M3 13 C 6 15, 9 9, 6 7 S 2 6, 4 3"/></svg>';
  App.runTool = (on) => `<button type="button" class="rn-mode" data-act="runMode" aria-pressed="${on}" title="${esc(t('runTitle'))}">${THREAD}<span>${esc(t('runTitle'))}</span></button>`;
  App.runMap = (own) => {
    if (!run.on || !own) return null;
    const md = model(own);
    return gameOf(own, md, index(md));
  };

  /* ── The panel under the map ───────────────────────────────────────────── */
  const FOLDER = '<svg class="rn-icon" width="20" height="16" viewBox="0 0 16 14" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round" aria-hidden="true"><path d="M1 2 H6 L7.5 3.5 H15 V13 H1 Z"/></svg>';
  // The folder the Auto Saves are in: the save's own number's (the game's profile), next to it.
  const folderOf = (md) => 'Restore_Points' + (md.profile || '');
  function askHtml(md) {
    if (run.reading) return `<p class="rn-reading" role="status">${esc(t('runReading', { i: num(run.reading.i), n: num(run.reading.n) }))}</p>`;
    if (md.pts.length) return `<button type="button" class="text-btn rn-more-btn" data-act="runPick">${FOLDER}${esc(t('runAddMore'))}</button>`;
    return `<button type="button" class="rn-add" data-act="runPick">${FOLDER}<span><b>${esc(t('runAdd'))}</b>
        <small>${t('runAddHint', { folder: `<code${NT}>${esc(folderOf(md))}</code>` })}</small></span></button>`;
  }
  App.runPanel = (own) => {
    const md = model(own), n = md.pts.length;
    const sub = n ? t('runSub', { n: num(n), a: ymd(md.pts[0].d), b: dayOf(new Date(md.moments[n].saved || Date.now())) }) : '';
    // The legend's class, so the Map swaps it as it swaps the legend (js/app-map.js paintScreen).
    return `<section class="mp-legend rn" aria-labelledby="rn-t">
        <div class="rn-h"><h3 class="mp-legend-t" id="rn-t">${esc(t('runTitle'))}</h3>${sub ? `<span class="rn-sub">${esc(sub)}</span>` : ''}</div>
        ${md.tr ? `<div class="rn-track"><button type="button" class="rn-play" data-act="runPlay"></button><div class="rn-svg"></div></div>` : ''}
        <div class="rn-here"></div>
        <div class="rn-ask">${askHtml(md)}</div>
      </section>`;
  };

  /* ── Painting: the thread on the map, the track, the moment ────────────── */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  let ctx = null;   // { sec, own, md }: what was painted last
  App.runAfter = (sec, runG) => {
    const svg = sec.querySelector('.mp-svg');
    if (!runG) {
      ctx = null; stop();
      for (const x of sec.querySelectorAll('.rn-g, .rn-on-map')) x.remove();
      return;
    }
    const own = App.game();
    if (!own || !svg) return;
    ctx = { sec, own, md: model(own) };
    if (!svg.querySelector(':scope > .rn-g')) {
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('class', 'rn-g');
      g.setAttribute('aria-hidden', 'true');
      svg.appendChild(g);
    }
    paint();
    weave(ctx.md);
  };
  // Draws what changes as the head moves: the thread, the beads, the track and the moment.
  function paint() {
    if (!ctx || !ctx.sec.isConnected) return;
    const { sec, own, md } = ctx;
    const x = at(md), i = index(md);
    const g = sec.querySelector('.mp-svg > .rn-g');
    if (g && md.tr) g.innerHTML = threadSvg(own, md, x, i);
    const box = sec.querySelector('.rn-svg');
    if (box) box.innerHTML = trackSvg(md, box, x);
    const play = sec.querySelector('.rn-play');
    if (play) {
      const label = t(run.playing ? 'runPause' : 'runPlay');
      play.innerHTML = run.playing ? PAUSE : run.done ? AGAIN : PLAY;
      play.setAttribute('aria-label', label); play.title = label;
    }
    // The ask (or the reading's progress, which the Map doesn't know of when it compares its legend).
    const ask = sec.querySelector('.rn-ask'), askNow = askHtml(md);
    if (ask && ask._html !== askNow) { ask.innerHTML = askNow; ask._html = askNow; }
    // The moment: over the map on a wide screen, under the track on a phone.
    const card = md.pts.length ? momentHtml(md, i) : '';
    let spot = sec.querySelector('.rn-on-map');
    if (!phone()) {
      if (!spot && card) { sec.querySelector('.mp-stage').insertAdjacentHTML('beforeend', '<div class="rn-on-map"></div>'); spot = sec.querySelector('.rn-on-map'); }
      if (spot && spot._html !== card) { spot.innerHTML = card; spot._html = card; spot.hidden = !card; }
      const here = sec.querySelector('.rn-here'); if (here) here.innerHTML = '';
    } else {
      if (spot) spot.remove();
      const here = sec.querySelector('.rn-here');
      if (here && here._html !== card) { here.innerHTML = card; here._html = card; }
    }
  }
  // The thread in the map's own units; the beads at a pin's size (--k, as the marks: js/app-map.js pinsAt).
  function threadSvg(own, md, x, i) {
    const k = roomsAt(md, x), from = newFrom(md, x);
    let out = `<path class="rn-old" d="${ST.path(md.rooms, 0, from)}"/><path class="rn-new" d="${ST.path(md.rooms, from, k)}"/>`;
    let tip = null;
    for (let j = k - 1; j >= 0 && !tip; j--) tip = md.rooms[j] && md.rooms[j][0];
    if (tip) out += `<g class="rn-tip" style="--px:${tip[0]}px;--py:${tip[1]}px"><circle r="0.14"/></g>`;
    if (!md.pts.length) return out;
    for (let j = 0; j <= i && j < md.moments.length - 1; j++) {
      const p = md.moments[j], xy = xyOf(own, md, j), w = whatOf(p);
      if (!xy) continue;
      const now = j === i, s = now ? 1.6 : 1.1, cy = now ? -s * 1.15 : 0;
      const pos = `style="--px:${Math.round(xy.x)}px;--py:${Math.round(xy.y)}px"`;
      if (w.act) { out += `<g class="rn-bead is-act${now ? ' is-now' : ''}" ${pos}><rect x="${-s / 4}" y="${-s / 4 + cy}" width="${s / 2}" height="${s / 2}" transform="rotate(45 0 ${cy})"/></g>`; continue; }
      out += `<g class="rn-bead${now ? ' is-now' : ''}" ${pos}>${now ? `<line class="rn-ring" x1="0" x2="0" y1="${cy + s * 0.62}" y2="0"/><circle class="rn-ring" cy="${cy}" r="${s * 0.62}"/>` : ''}`
        + `<image href="${w.pic}" x="${-s / 2}" y="${cy - s / 2}" width="${s}" height="${s}"/></g>`;
    }
    return out;
  }
  /* The track: the % climbing over the Auto Saves, a bead each (their pictures, or ticks when they
     crowd), the one shown bigger; with none, the rooms walked, the head on a line. */
  const PLAY = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 1.5 L12 7 L3 12.5 Z" fill="currentColor"/></svg>';
  const PAUSE = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 2 H5.5 V12 H3 Z M8.5 2 H11 V12 H8.5 Z" fill="currentColor"/></svg>';
  const AGAIN = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M11.5 7 A4.5 4.5 0 1 1 9.8 3.4 M10 0.8 V3.6 H7.2"/></svg>';
  function trackSvg(md, box, x) {
    const W = Math.max(200, Math.round(box.clientWidth || 600));
    const small = phone(), bead = small ? 20 : 26, big = small ? 32 : 40, H = !md.pts.length ? 30 : small ? 74 : 92;
    const top = big / 2 + 4, base = H - 2, pad = big / 2 + 2;
    const attrs = `viewBox="0 0 ${W} ${H + 18}" width="${W}" height="${H + 18}" data-w="${W}" data-pad="${pad}" role="slider" tabindex="0" aria-label="${esc(t('runTitle'))}"`;
    if (!md.pts.length) {
      const hx = pad + x * (W - 2 * pad), k = roomsAt(md, x);
      return `<svg ${attrs} aria-valuemin="0" aria-valuemax="${md.rooms.length}" aria-valuenow="${k}"><line class="rn-base" x1="${pad}" x2="${W - pad}" y1="${base}" y2="${base}"/>
        <line class="rn-on" x1="${pad}" x2="${hx}" y1="${base}" y2="${base}"/><circle class="rn-head" cx="${hx}" cy="${base}" r="4"/>
        <text class="rn-lab" x="${pad}" y="${base - 10}">${esc(t('runRooms', { k: num(k), n: num(md.rooms.length) }))}</text></svg>`;
    }
    const P = md.moments, N = P.length;
    const xs = P.map((_, i) => pad + i * (W - 2 * pad) / (N - 1));
    const ys = P.map((p) => top + (1 - Math.min(p.p, 110) / 110) * (base - top - 6));
    const crowd = (W - 2 * pad) / (N - 1) < bead * 0.95;
    const i0 = Math.floor(x), f = x - i0, i1 = Math.min(N - 1, i0 + 1);
    const nx = xs[i0] + f * (xs[i1] - xs[i0]), ny = ys[i0] + f * (ys[i1] - ys[i0]);
    const pts = P.map((_, i) => `${xs[i].toFixed(1)},${ys[i].toFixed(1)}`);
    const on = [...pts.slice(0, i0 + 1), `${nx.toFixed(1)},${ny.toFixed(1)}`].join(' ');
    const cur = Math.round(x);
    const beads = P.map((p, i) => {
      if (i === cur) return '';
      const bx = xs[i], by = ys[i], off = i > x ? ' is-off' : '', w = whatOf(p);
      if (w.act) return `<rect class="rn-tick${i <= x ? ' is-in' : ''}${off}" x="${bx - 4}" y="${by - 4}" width="8" height="8" transform="rotate(45 ${bx} ${by})"/>`
        + (crowd || w.act === 1 ? '' : `<text class="rn-act" x="${bx}" y="${base + 14}" text-anchor="middle">${esc(ROMAN[w.act])}</text>`);
      if (crowd || p.now) return `<circle class="rn-tick${i <= x ? ' is-in' : ''}" cx="${bx}" cy="${by}" r="${crowd ? 2.5 : 4}"/>`;
      return `<image class="${off.trim()}" href="${w.pic}" x="${bx - bead / 2}" y="${by - bead / 2}" width="${bead}" height="${bead}"/>`;
    }).join('');
    const c = P[cur], cw = whatOf(c), cx = xs[cur], cy = ys[cur];
    const curArt = cw.act ? `<rect class="rn-cur" x="${cx - 9}" y="${cy - 9}" width="18" height="18" transform="rotate(45 ${cx} ${cy})"/>`
      : `<image href="${cw.pic}" x="${cx - big / 2}" y="${cy - big / 2}" width="${big}" height="${big}"/>`;
    const lab = (lx, s, hi, anchor = 'middle') => `<text class="rn-lab${hi ? ' is-hi' : ''}" x="${lx}" y="${base + 14}" text-anchor="${anchor}">${esc(s)}</text>`;
    const labs = [lab(xs[0] - bead / 2, hours(P[0].t), false, 'start'), lab(xs[N - 1] + bead / 2, hours(P[N - 1].t), false, 'end')];
    if (cur > 0 && cur < N - 1) labs.push(lab(cx, hours(c.t), true));
    return `<svg ${attrs} aria-valuemin="0" aria-valuemax="${N - 1}" aria-valuenow="${cur}" aria-valuetext="${esc(whatOf(c).name + ', ' + hours(c.t))}">
      <line class="rn-base" x1="${pad}" x2="${W - pad}" y1="${base}" y2="${base}"/>
      <polygon class="rn-fill" points="${xs[0]},${base} ${on} ${nx.toFixed(1)},${base}"/>
      <polyline class="rn-curve" points="${pts.join(' ')}"/><polyline class="rn-curve-on" points="${on}"/>
      <line class="rn-needle" x1="${nx}" x2="${nx}" y1="${ny}" y2="${base}"/>
      ${beads}${curArt}${labs.join('')}</svg>`;
  }

  /* ── Moving along ──────────────────────────────────────────────────────── */
  // A step to another Auto Save redraws the Map (its map then); between them only the thread grows.
  function moveTo(x, settle = false) {
    if (!ctx) return;
    const md = ctx.md;
    run.t = Math.max(0, Math.min(span(md), settle && md.pts.length ? Math.round(x) : x));
    const i = index(md);
    if (md.pts.length && i !== run.shown) {
      run.shown = i;
      render();
      // On a phone the map follows the run: the moment's bench in the middle.
      if (run.playing && phone()) { const xy = xyOf(ctx.own, md, i); if (xy && App.mapApi.centre) App.mapApi.centre(xy.x, xy.y); }
      return;
    }
    paint();
  }
  function stop() { run.playing = false; }
  function step(now) {
    if (!run.playing || !ctx) return;
    if (prefs.view !== 'map' || !run.on) { stop(); return; }
    const dt = Math.max(0, Math.min(0.1, (now - run.last) / 1000));
    run.last = now;
    const md = ctx.md, end = span(md);
    // An Auto Save a second; with none, the rooms in twenty-four seconds.
    let x = at(md) + (md.pts.length ? dt : dt / 24);
    if (x >= end) { x = end; run.playing = false; run.done = true; }
    moveTo(x);
    if (run.playing) requestAnimationFrame(step);
  }
  // Out of the mode, as it was: the Map's focus on a thing (js/app-map.js focusMarks) needs its marks.
  App.runOff = () => { run.on = false; stop(); run.done = false; run.t = null; run.shown = -1; };
  actions.runMode = () => {
    run.on = !run.on;
    stop(); run.done = false; run.t = null; run.shown = -1;
    if (run.on) track('run-open');
    // The route to 100% (js/app-map.js) draws its thread to marks the mode hides: it ends here.
    if (run.on && App.mapApi && App.mapApi.route && App.mapApi.route()) { actions.mapFocusOff(); return; }
    render();
  };
  actions.runPlay = () => {
    if (!ctx) return;
    if (run.playing) { stop(); paint(); return; }
    const md = ctx.md;
    if (at(md) >= span(md)) { run.t = 0; run.shown = -1; }
    run.done = false;
    if (reduce()) { moveTo(span(md)); run.done = true; paint(); return; }
    run.playing = true; run.last = performance.now();
    track('run-play');
    moveTo(at(md));
    requestAnimationFrame(step);
  };

  // Along the track: a press or a drag moves the head; let go, it rests on the nearest Auto Save.
  let drag = null;
  const headAt = (ev, box) => {
    const svg = box.querySelector('svg');
    if (!svg) return 0;
    const r = svg.getBoundingClientRect(), W = +svg.dataset.w, pad = +svg.dataset.pad;
    const f = Math.max(0, Math.min(1, ((ev.clientX - r.left) * (W / r.width) - pad) / (W - 2 * pad)));
    return f * span(ctx.md);
  };
  document.addEventListener('pointerdown', (ev) => {
    const box = ev.target.closest && ev.target.closest('.rn-svg');
    if (!box || !ctx) return;
    drag = box; stop();
    try { box.setPointerCapture(ev.pointerId); } catch (e) { /* not captured: moves still come while over it */ }
    moveTo(headAt(ev, box));
  });
  document.addEventListener('pointermove', (ev) => { if (drag && ctx) moveTo(headAt(ev, drag)); });
  document.addEventListener('pointerup', () => { if (!drag || !ctx) return; drag = null; moveTo(at(ctx.md), true); });
  document.addEventListener('keydown', (ev) => {
    const box = ev.target.closest && ev.target.closest('.rn-svg');
    if (!box || !ctx) return;
    const md = ctx.md, stepBy = md.pts.length ? 1 : 1 / 20;
    const to = { ArrowRight: at(md) + stepBy, ArrowUp: at(md) + stepBy, ArrowLeft: at(md) - stepBy, ArrowDown: at(md) - stepBy, Home: 0, End: span(md) }[ev.key];
    if (to == null) return;
    ev.preventDefault(); stop();
    moveTo(md.pts.length ? Math.round(to) : to);
    const again = ctx && ctx.sec.querySelector('.rn-svg svg'); if (again) again.focus({ preventScroll: true });
  });

  /* ── Adding the Auto Saves ─────────────────────────────────────────────── */
  /* The files are picked with the browser's own picker, several at once (Firefox and Safari too,
     and over file://), and read here one by one, never sent anywhere. Each one that belongs to the
     save (js/story.js fits) is cut down to its point; the rest are another game's. */
  const picker = document.createElement('input');
  picker.type = 'file';
  picker.multiple = true;
  picker.accept = '.dat';
  picker.hidden = true;
  document.body.appendChild(picker);
  actions.runPick = () => { picker.value = ''; picker.click(); };
  picker.addEventListener('change', () => { const files = [...(picker.files || [])]; if (files.length) add(files); });
  const pause = () => new Promise((ok) => setTimeout(ok, 0));
  const ACT_STARTS = /^ACT_\d$/;
  async function add(files) {
    const own = App.game();
    if (!own || run.reading) return;
    const md = model(own);
    if (!md.tr) return;
    const found = [], other = [];
    let bad = 0;
    run.reading = { i: 0, n: files.length };
    paintAsk();
    for (const file of files) {
      run.reading.i++;
      paintAsk();
      await pause();
      let r = null;
      try { r = F.read(new Uint8Array(await file.arrayBuffer())); } catch (e) { r = null; }
      if (!r || !r.ok || !r.restore) { bad++; continue; }
      if (ST.fits(r.pd, md.tr, md.time, md.profile)) found.push(ST.pointOf(r.pd, r.sd, r.restore, md.tr));
      else other.push(r.restore.event);
    }
    run.reading = null;
    // Only act starts fitting, and the rest not: the folder of another game, whose first rooms are anyone's.
    const kept = found.length && found.every((p) => ACT_STARTS.test(p.e)) && other.length ? [] : found;
    const before = md.pts.length;
    const story = ST.merge(ST.read(load('pharloom.story')), kept, md.tr, md.time);
    if (kept.length) save('pharloom.story', ST.write(story));
    const added = story.pts.length - before, otherN = other.length + found.length - kept.length;
    track('run-add', { added, other: otherN, bad });
    run.t = null; run.shown = -1;
    toast(added > 0 ? t('runAdded', { n: num(added) }) + (otherN ? ' · ' + t('runOther', { n: num(otherN) }) : '')
      : otherN ? t('runNone') : t('runNoneRead'));
    render();
  }
  function paintAsk() {
    if (!ctx) return;
    const box = ctx.sec.querySelector('.rn-ask');
    if (box) { box.innerHTML = askHtml(ctx.md); box._html = box.innerHTML; }
  }
})();
