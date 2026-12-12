// Maze game: click a target and Folio Man walks there by himself (BFS shortest path).
// Stitched rendering on canvas; targets are permanent, focusable and always clickable.
(function () {
  const F = window.FOLIO, T = F.tokens, C = T.color, G = F.game, S = window.Stitch;
  const TC = G.tileCells;
  const rows = F.maze.rows, MH = rows.length, MW = rows[0].length;
  const DIRS = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];
  const tile = (c, r) => (rows[r] && rows[r][c]) || '#';
  const isOpen = (c, r) => tile(c, r) === '.';
  const isWallish = (c, r) => tile(c, r) === '#';
  const key = (c, r) => c + ',' + r;
  const reduceMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const targetById = id => F.targets.find(t => t.id === id);

  // ---------- grid graph ----------
  function bfs(sc, sr) {
    const dist = new Map(), prev = new Map();
    dist.set(key(sc, sr), 0); const q = [[sc, sr]];
    for (let i = 0; i < q.length; i++) {
      const [c, r] = q[i];
      for (const d of DIRS) {
        const nc = c + d.x, nr = r + d.y, nk = key(nc, nr);
        if (!isOpen(nc, nr) || dist.has(nk)) continue;
        dist.set(nk, dist.get(key(c, r)) + 1); prev.set(nk, [c, r]); q.push([nc, nr]);
      }
    }
    return { dist, prev };
  }
  // shortest cell route from -> to, inclusive of both ends; null when unreachable
  function route(from, to) {
    const b = bfs(from[0], from[1]);
    if (!b.dist.has(key(to[0], to[1]))) return null;
    const out = []; let cur = to;
    while (cur) { out.push(cur); if (cur[0] === from[0] && cur[1] === from[1]) break; cur = b.prev.get(key(cur[0], cur[1])); }
    return out.reverse();
  }

  // dots: full trail along the main route (spawn -> nearest target of each zone, in order),
  // sparse dots elsewhere. Derived from config, so moving targets re-routes the trail.
  function buildDots() {
    const [sc, sr] = F.maze.spawn;
    const from0 = bfs(sc, sr);
    let maxD = 1; from0.dist.forEach(v => { if (v > maxD) maxD = v; });
    const main = new Set();
    let from = [sc, sr];
    const zones = [...F.zones].sort((a, b) => a.order - b.order);
    for (const z of zones) {
      const ts = F.targets.filter(t => t.zone === z.id);
      if (!ts.length) continue;
      const b = bfs(from[0], from[1]);
      ts.sort((p, q) => b.dist.get(key(p.col, p.row)) - b.dist.get(key(q.col, q.row)));
      const a = ts[0];
      (route(from, [a.col, a.row]) || []).forEach(([c, r]) => main.add(key(c, r)));
      from = [a.col, a.row];
    }
    const blocked = new Set(F.targets.map(t => key(t.col, t.row))); blocked.add(key(sc, sr));
    const dots = [];
    from0.dist.forEach((d, k) => {
      if (blocked.has(k)) return;
      const [c, r] = k.split(',').map(Number), onMain = main.has(k);
      if (!onMain && (c * 3 + r * 5) % 3 !== 0) return;
      dots.push({ c, r, main: onMain, t: d / maxD, k });
    });
    return { dots, dist: from0.dist };
  }

  // ---------- state ----------
  const state = {
    x: F.maze.spawn[0], y: F.maze.spawn[1], dir: null, anim: 0,
    path: [], goal: null, arrive: null, stepAcc: 0,
    visited: new Set(), eaten: new Set(), running: false, hover: null, near: null,
  };
  let canvas, ctx, layer, stage, layerEl, wrap, px = 6, dpr = 1, cw = 0, ch = 0, offX = 0, offY = 0, raf = 0, last = 0, onOpen = () => {}, hintDone = false;
  const model = buildDots();
  const buttons = {};
  const say = msg => { const el = document.getElementById('live'); if (el) el.textContent = msg; };
  const unreachable = F.targets.filter(t => !model.dist.has(key(t.col, t.row))).map(t => t.id);
  if (unreachable.length) console.warn('Unreachable targets (fix F.maze.rows):', unreachable);

  // ---------- static layer (walls + ghost-house door) ----------
  function renderLayer() {
    layer = document.createElement('canvas'); layer.width = Math.ceil(cw * dpr); layer.height = Math.ceil(ch * dpr);
    const g = layer.getContext('2d'); g.scale(dpr, dpr); g.translate(offX, offY);
    const SW = MW * TC, SH = MH * TC;
    const wallAt = (sx, sy) => (sx < 0 || sy < 0 || sx >= SW || sy >= SH) ? true : isWallish(Math.floor(sx / TC), Math.floor(sy / TC));
    for (let sy = 0; sy < SH; sy++) for (let sx = 0; sx < SW; sx++) {
      if (!wallAt(sx, sy)) continue;
      let edge = false;
      for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) if (!wallAt(sx + dx, sy + dy)) { edge = true; break; }
      if (edge) S.drawX(g, sx, sy, px, C.mazeOutline);
    }
    for (let r = 0; r < MH; r++) for (let c = 0; c < MW; c++) if (tile(c, r) === 'D')
      for (let i = 0; i < TC; i++) if (i % 2 === 0) S.drawX(g, c * TC + i, r * TC + 2, px, C.pathDots);
  }

  function placeButtons() {
    const tilePx = TC * px, size = Math.max(44, G.hitRadiusTiles * 2 * tilePx);
    for (const t of F.targets) {
      const b = buttons[t.id]; if (!b) continue;
      b.style.width = b.style.height = size + 'px';
      b.style.left = (offX + (t.col + 0.5) * tilePx - size / 2) + 'px';
      b.style.top = (offY + (t.row + 0.5) * tilePx - size / 2) + 'px';
    }
  }

  function resize() {
    const pad = 2;
    const availW = wrap.clientWidth, availH = Math.max(240, wrap.clientHeight);
    const SW = MW * TC + pad * 2, SH = MH * TC + pad * 2;
    px = Math.max(2.2, Math.min(availW / SW, availH / SH));
    dpr = Math.min(2, window.devicePixelRatio || 1);
    cw = Math.floor(SW * px); ch = Math.floor(SH * px);
    offX = pad * px; offY = pad * px;
    stage.style.width = cw + 'px'; stage.style.height = ch + 'px';
    canvas.style.width = cw + 'px'; canvas.style.height = ch + 'px';
    canvas.width = Math.ceil(cw * dpr); canvas.height = Math.ceil(ch * dpr);
    renderLayer(); placeButtons(); draw(performance.now());
  }

  // ---------- travel ----------
  function eat(c, r) {
    if (!G.eatDots) return;
    const k = key(c, r); if (model.dist.has(k)) state.eaten.add(k);
  }
  const faceTo = (dx, dy) => { if (dx > 0) state.dir = 0; else if (dx < 0) state.dir = 2; else if (dy > 0) state.dir = 1; else if (dy < 0) state.dir = 3; };

  function advance(dt) {
    if (!state.path.length) return;
    if (reduceMq.matches) {              // quick discrete steps, no tweening
      state.stepAcc += dt * 1000;
      while (state.stepAcc >= G.reducedMotionStepMs && state.path.length) {
        state.stepAcc -= G.reducedMotionStepMs;
        const [c, r] = state.path.shift(); faceTo(c - state.x, r - state.y); state.x = c; state.y = r; state.anim += 1; eat(c, r);
      }
      return;
    }
    let move = G.speed * dt;
    while (move > 1e-9 && state.path.length) {
      const [c, r] = state.path[0], dx = c - state.x, dy = r - state.y, dist = Math.abs(dx) + Math.abs(dy);
      if (dist > 1e-9) faceTo(dx, dy);
      const s = Math.min(move, dist);
      if (dist > 1e-9) { state.x += Math.sign(dx) * s; state.y += Math.sign(dy) * s; }
      move -= s; state.anim += s;
      if (s >= dist - 1e-9) { state.x = c; state.y = r; state.path.shift(); eat(c, r); }
    }
  }

  // Plan a route from wherever Folio Man is right now (possibly between two cells) to the target,
  // without teleporting: mid-corridor he may carry on to the next cell or turn back to the previous one.
  function plan(t) {
    const goal = [t.col, t.row], fx = state.x, fy = state.y, cx = Math.round(fx), cy = Math.round(fy);
    if (Math.abs(fx - cx) < 1e-6 && Math.abs(fy - cy) < 1e-6) {
      const p = route([cx, cy], goal); return p ? p.slice(1) : null;
    }
    let a, b;
    if (Math.abs(fx - cx) > 1e-6) { a = [Math.floor(fx), cy]; b = [Math.ceil(fx), cy]; } else { a = [cx, Math.floor(fy)]; b = [cx, Math.ceil(fy)]; }
    const cand = [a, b].map(n => { const p = route(n, goal); return p ? { path: p, cost: Math.abs(fx - n[0]) + Math.abs(fy - n[1]) + p.length - 1 } : null; }).filter(Boolean);
    if (!cand.length) return null;
    cand.sort((p, q) => p.cost - q.cost);
    return cand[0].path;
  }

  function travelTo(id) {
    const t = targetById(id); if (!t) return;
    if (!hintDone) { hintDone = true; const h = document.getElementById('hint'); if (h) h.hidden = true; }
    state.arrive = null;
    const p = plan(t);
    if (!p) { state.goal = null; state.path = []; say('Cannot reach ' + t.label); return; }
    if (!p.length) { state.goal = null; state.path = []; say('Opening ' + t.label); onOpen(id); return; }   // already standing here
    state.goal = id; state.path = p; state.stepAcc = 0; say('Walking to ' + t.label);
  }

  function checkArrival(now) {
    if (state.goal && !state.path.length && !state.arrive) {
      const t = targetById(state.goal);
      if (Math.abs(state.x - t.col) < 1e-6 && Math.abs(state.y - t.row) < 1e-6) {
        if (reduceMq.matches || !G.arrivalPauseMs) { const id = state.goal; state.goal = null; onOpen(id); return; }
        state.arrive = { id: state.goal, t0: now };
      }
    }
    if (state.arrive && now - state.arrive.t0 >= G.arrivalPauseMs) {
      const id = state.arrive.id; state.arrive = null; state.goal = null; say('Opening ' + targetById(id).label); onOpen(id);
    }
  }

  function nearLabel() {
    let near = null, nd = 1e9;
    for (const t of F.targets) { const d = Math.hypot(state.x - t.col, state.y - t.row); if (d < nd) { nd = d; near = t; } }
    state.near = near && nd <= G.labelRadius ? near.id : null;
  }

  // ---------- drawing ----------
  function drawCells(cells, ox, oy, scale) { for (const c of cells) S.drawX(ctx, c.x + ox, c.y + oy, px, c.color, scale); }

  function drawLabel(t) {
    const cell = Math.max(1.6, px * T.type.labelScale), tx = S.textCells(t.label, { color: C.mazeOutline, letterSpacing: 1 });
    const wpx = tx.w * cell + cell * 6, hpx = tx.h * cell + cell * 4;
    let x = offX + (t.col + 0.5) * TC * px - wpx / 2, y = offY + t.row * TC * px - hpx - px * 1.5;
    if (y < 2) y = offY + (t.row + 1) * TC * px + px * 1.5;
    x = Math.max(2, Math.min(cw - wpx - 2, x));
    ctx.save();
    ctx.globalAlpha = 0.94; ctx.fillStyle = C.background; ctx.fillRect(x, y, wpx, hpx);
    ctx.globalAlpha = 1; ctx.strokeStyle = C.target; ctx.lineWidth = Math.max(1, cell * 0.6); ctx.setLineDash([cell * 2, cell * 1.4]); ctx.strokeRect(x + 0.5, y + 0.5, wpx - 1, hpx - 1);
    ctx.translate(x + cell * 3, y + cell * 2);
    for (const c of tx.cells) S.drawX(ctx, c.x, c.y, cell, c.color);
    ctx.restore();
  }

  function draw(now) {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(layer, 0, 0, cw, ch);
    ctx.save(); ctx.translate(offX, offY);
    for (const d of model.dots) {                       // dots are eaten as Folio Man passes
      if (state.eaten.has(d.k)) continue;
      S.drawX(ctx, d.c * TC + 2, d.r * TC + 2, px, C.pathDots, d.main ? 1.1 + 0.6 * d.t : 0.95);
    }
    const tt = now / 1000, still = reduceMq.matches;
    for (const t of F.targets) {
      const pat = window.FOLIO_FONT.sprites.target[t.zone] || window.FOLIO_FONT.sprites.target.resume;
      const cells = S.cellsFromRows(pat, C.target, t.col * TC, t.row * TC);
      const lift = state.hover === t.id ? 1.16 : 1;
      drawCells(cells, 0, 0, (still ? 1 : 0.96 + 0.1 * Math.sin(tt * 3 + t.col)) * lift);
      if (state.visited.has(t.id)) {
        // stitched check mark: progress only, target stays fully active and the same colour
        const ck = S.cellsFromRows(window.FOLIO_FONT.small.glyphs['✓'], C.mazeOutline, 0, 0);
        ctx.save(); ctx.translate((t.col * TC + 3.2) * px, (t.row * TC - 1.8) * px); ctx.scale(0.55, 0.55);
        ctx.fillStyle = C.background; ctx.fillRect(-px * 0.4, px * 0.8, px * 5.8, px * 4.6);
        for (const c of ck) S.drawX(ctx, c.x, c.y, px, c.color); ctx.restore();
      }
    }
    if (state.arrive && !still) {                       // arrival highlight: a stitched ring round the target
      const t = targetById(state.arrive.id), pulse = 0.85 + 0.25 * Math.sin((now - state.arrive.t0) / 60);
      for (let i = -1; i <= 5; i++) for (let j = -1; j <= 5; j++) if (i === -1 || j === -1 || i === 5 || j === 5) S.drawX(ctx, t.col * TC + i, t.row * TC + j, px, C.character, pulse);
    }
    const moving = state.path.length > 0;
    const mouth = moving ? [0, 1, 2, 1][Math.floor(state.anim * 3.2) % 4] : 0;
    drawCells(S.folioCells(state.dir == null ? 0 : mouth, state.dir == null ? 2 : state.dir), state.x * TC, state.y * TC, 1);
    ctx.restore();
    for (const t of F.targets) if (state.near === t.id || state.hover === t.id) drawLabel(t);
  }

  function frame(now) {
    if (!state.running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    advance(dt); checkArrival(now); nearLabel(); draw(now);
    if (state.running) raf = requestAnimationFrame(frame);
  }

  // ---------- focusable targets (real buttons over the canvas) ----------
  function buildButtons() {
    for (const t of F.targets) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'target-btn'; b.dataset.target = t.id;
      b.setAttribute('aria-label', 'Open project: ' + t.label);
      b.addEventListener('click', () => travelTo(t.id));
      const on = () => { state.hover = t.id; if (!state.running) draw(performance.now()); };
      const off = () => { if (state.hover === t.id) state.hover = null; if (!state.running) draw(performance.now()); };
      b.addEventListener('mouseenter', on); b.addEventListener('focus', on);
      b.addEventListener('mouseleave', off); b.addEventListener('blur', off);
      layerEl.appendChild(b); buttons[t.id] = b;
    }
  }

  // ---------- public API ----------
  window.Game = {
    init(cv, openCb) {
      canvas = cv; ctx = cv.getContext('2d'); onOpen = openCb;
      stage = document.getElementById('maze-stage'); layerEl = document.getElementById('targets-layer'); wrap = document.getElementById('maze-wrap');
      buildButtons();
      window.addEventListener('resize', () => { if (canvas.offsetParent) resize(); });
    },
    show() { resize(); },
    start() { if (state.running) return; state.running = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { state.running = false; cancelAnimationFrame(raf); },
    travelTo,
    // back from a project: Folio Man is standing on the target he travelled to; he stays right there
    markVisited(id) { state.visited.add(id); state.arrive = null; state.goal = null; },
    visited: state.visited,
    unreachable,
    state,
    model,
  };
})();
