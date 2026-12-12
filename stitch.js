// Procedural cross-stitch engine. Everything (title, text, maze, sprites) is a grid of cells
// that is drawn as "X" stitches. Cells are plain data: { x, y, color }.
(function () {
  const F = window.FOLIO, T = F.tokens, FONT = window.FOLIO_FONT;
  const C = T.color;

  // deterministic hash -> [0,1) so imperfections are stable between frames/renders
  function h(x, y, k) {
    let n = (x * 374761393 + y * 668265263 + (k || 0) * 2147483647) | 0;
    n = (n ^ (n >>> 13)) * 1274126177 | 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  // geometry of one X stitch at cell (x,y) with size s: two diagonal strokes
  function xGeom(x, y, s) {
    const p = s * 0.14, j = T.stitch.jitter * s;
    const a = (h(x, y, 1) - 0.5) * 2 * j, b = (h(x, y, 2) - 0.5) * 2 * j;
    const c = (h(x, y, 3) - 0.5) * 2 * j, d = (h(x, y, 4) - 0.5) * 2 * j;
    const x0 = x * s, y0 = y * s;
    return [
      [x0 + p + a, y0 + p + b, x0 + s - p + c, y0 + s - p + d],   // top-left to bottom-right (under)
      [x0 + s - p + d, y0 + p + a, x0 + p + b, y0 + s - p + c],   // top-right to bottom-left (over)
    ];
  }

  // ---------- bitmap helpers ----------
  function cellsFromRows(rows, color, ox, oy) {
    const out = [];
    rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.' && ch !== ' ') out.push({ x: x + (ox || 0), y: y + (oy || 0), color, ch }); }));
    return out;
  }

  // text -> cells with the 5x7 menu font
  function textCells(str, opts) {
    opts = opts || {};
    const g = FONT.small.glyphs, ls = opts.letterSpacing != null ? opts.letterSpacing : T.menu.letterSpacing;
    const cells = []; let cx = 0;
    for (const raw of String(str).toUpperCase()) {
      const rows = g[raw] || g['?'];
      cells.push(...cellsFromRows(rows, opts.color || C.mazeOutline, cx + (opts.ox || 0), opts.oy || 0));
      cx += FONT.small.w + ls;
    }
    return { cells, w: Math.max(0, cx - ls), h: FONT.small.h };
  }

  // ---------- SVG output ----------
  function svgFromCells(cells, w, h, cell, label, extra) {
    const byColor = {};
    for (const c of cells) (byColor[c.color] = byColor[c.color] || []).push(c);
    const sw = (cell * T.stitch.thickness * 1.9).toFixed(2);
    const sh = (cell * T.stitch.thickness * 0.55).toFixed(2);
    let under = '', sheen = '';
    for (const color in byColor) {
      let d = '', hl = '';
      for (const c of byColor[color]) {
        const [g1, g2] = xGeom(c.x, c.y, cell);
        d += `M${g1[0].toFixed(1)} ${g1[1].toFixed(1)}L${g1[2].toFixed(1)} ${g1[3].toFixed(1)}M${g2[0].toFixed(1)} ${g2[1].toFixed(1)}L${g2[2].toFixed(1)} ${g2[3].toFixed(1)}`;
        hl += `M${(g2[0] - cell * 0.03).toFixed(1)} ${(g2[1] - cell * 0.03).toFixed(1)}L${(g2[2] - cell * 0.03).toFixed(1)} ${(g2[3] - cell * 0.03).toFixed(1)}`;
      }
      under += `<path d="${d}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" fill="none"/>`;
      sheen += `<path d="${hl}" stroke="#fff" stroke-opacity="${T.stitch.sheen}" stroke-width="${sh}" stroke-linecap="round" fill="none"/>`;
    }
    const aria = label ? `role="img" aria-label="${label.replace(/"/g, '&quot;')}"` : 'aria-hidden="true"';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w * cell} ${h * cell}" ${aria} ${extra || ''}>${under}${sheen}</svg>`;
  }

  function textSvg(str, cell, color, label, opts) {
    const t = textCells(str, Object.assign({ color }, opts));
    return svgFromCells(t.cells, t.w, t.h, cell, label || str, 'class="stitch-text" style="width:' + (t.w * cell) + 'px;height:auto"');
  }

  // ---------- title (FOLIO MAN) ----------
  // letters are a pixel grid; outline = 1-cell dilation, bevel = highlight top/left, shade bottom/right.
  function titleModel() {
    const G = FONT.title, str = F.text.title.toUpperCase();
    const pad = 4, gap = 1, spaceW = 4;
    const fill = new Set();
    let cx = pad + 2;
    const place = [];
    for (const ch of str) {
      if (ch === ' ') { cx += spaceW; continue; }
      const rows = G.glyphs[ch];
      rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') fill.add((cx + x) + ',' + (y + pad + 2)); }));
      place.push(ch); cx += G.w + gap;
    }
    const W = cx - gap + pad + 2, H = G.h + (pad + 2) * 2;
    const has = (x, y) => fill.has(x + ',' + y);
    const cells = [];
    // panel: stitched fill + double stitched border
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const border = x < 2 || y < 2 || x >= W - 2 || y >= H - 2;
      if (border) { if ((x < 1 || y < 1 || x >= W - 1 || y >= H - 1) || ((x + y) % 2 === 0)) cells.push({ x, y, color: C.mazeOutline }); }
      else if ((x + y) % 2 === 0) cells.push({ x, y, color: C.pathDots });
    }
    const drop = new Set(); // cells replaced by letters / their outline
    const outline = new Set();
    for (const k of fill) {
      const [x, y] = k.split(',').map(Number);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (!has(nx, ny)) outline.add(nx + ',' + ny); }
    }
    outline.forEach(k => drop.add(k)); fill.forEach(k => drop.add(k));
    const base = cells.filter(c => !drop.has(c.x + ',' + c.y));
    outline.forEach(k => { const [x, y] = k.split(',').map(Number); base.push({ x, y, color: C.mazeOutline }); });
    fill.forEach(k => {
      const [x, y] = k.split(',').map(Number);
      let color = C.character;
      if (!has(x, y - 1)) color = C.pathDots;          // lit top edge
      else if (!has(x, y + 1)) color = C.target;       // shaded bottom edge
      base.push({ x, y, color });
    });
    return { cells: base, w: W, h: H };
  }

  function titleSvg(cell) {
    const m = titleModel();
    return svgFromCells(m.cells, m.w, m.h, cell, F.text.title, 'class="title-svg"');
  }

  // ---------- canvas drawing ----------
  function drawX(ctx, x, y, s, color, scale) {
    const sc = scale || 1;
    const cxm = (x + 0.5) * s, cym = (y + 0.5) * s;
    const [g1, g2] = xGeom(x, y, s);
    const m = (v, c) => c + (v - c) * sc;
    ctx.strokeStyle = color; ctx.lineWidth = Math.max(1, s * T.stitch.thickness * 1.9 * sc); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m(g1[0], cxm), m(g1[1], cym)); ctx.lineTo(m(g1[2], cxm), m(g1[3], cym));
    ctx.moveTo(m(g2[0], cxm), m(g2[1], cym)); ctx.lineTo(m(g2[2], cxm), m(g2[3], cym));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,' + T.stitch.sheen + ')'; ctx.lineWidth = Math.max(0.6, s * T.stitch.thickness * 0.55 * sc);
    ctx.beginPath(); ctx.moveTo(m(g2[0], cxm) - s * 0.03, m(g2[1], cym) - s * 0.03); ctx.lineTo(m(g2[2], cxm) - s * 0.03, m(g2[3], cym) - s * 0.03); ctx.stroke();
  }

  // Folio Man mouth frames, derived from the circle bitmap. dir: 0 right,1 down,2 left,3 up
  function folioCells(frame, dir) {
    const base = cellsFromRows(FONT.sprites.folio, C.character, 0, 0);
    const cut = [[], [[4, 2]], [[3, 2], [4, 2], [4, 1], [4, 3]]][frame];
    const rot = (x, y) => { // rotate around centre (2,2)
      let dx = x - 2, dy = y - 2;
      for (let i = 0; i < dir; i++) { const t = dx; dx = -dy; dy = t; }
      return [dx + 2, dy + 2];
    };
    const cutSet = new Set(cut.map(([x, y]) => x + ',' + y));
    return base.filter(c => !cutSet.has(c.x + ',' + c.y)).map(c => { const [x, y] = rot(c.x, c.y); return { x, y, color: c.color }; });
  }

  window.Stitch = { h, xGeom, cellsFromRows, textCells, textSvg, svgFromCells, titleSvg, titleModel, drawX, folioCells };
})();
