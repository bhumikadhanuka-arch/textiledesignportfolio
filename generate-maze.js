// Folio Man maze generator. Run: node tools/generate-maze.js  -> prints JSON layout.
// Re-run with a different SEED_START to get a different maze; the script only accepts
// mazes where the zones are met in the order Resume > Embroidery > Print > Weaving.
const W = 21, H = 25, LW = 10, LH = 12;
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

function build(seed) {
  const rnd = rng(seed);
  const g = Array.from({ length: H }, () => Array(W).fill('#'));
  const reserved = (lx, ly) => lx >= 4 && lx <= 5 && ly >= 5 && ly <= 6;
  const seen = Array.from({ length: LH }, (_, y) => Array.from({ length: LW }, (_, x) => reserved(x, y)));
  const open = (lx, ly) => (g[2 * ly + 1][2 * lx + 1] = '.');
  const stack = [[0, 0]]; seen[0][0] = true; open(0, 0);
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy, dx, dy])
      .filter(([nx, ny]) => nx >= 0 && ny >= 0 && nx < LW && ny < LH && !seen[ny][nx]);
    if (!nb.length) { stack.pop(); continue; }
    const [nx, ny, dx, dy] = nb[Math.floor(rnd() * nb.length)];
    g[2 * y + 1 + dy][2 * x + 1 + dx] = '.'; open(nx, ny); seen[ny][nx] = true; stack.push([nx, ny]);
  }
  // loops: knock out a few walls so it plays like a maze, not a tree
  let loops = 0, tries = 0;
  while (loops < 7 && tries++ < 400) {
    const lx = Math.floor(rnd() * LW), ly = Math.floor(rnd() * LH);
    const [dx, dy] = [[1, 0], [0, 1]][Math.floor(rnd() * 2)];
    const nx = lx + dx, ny = ly + dy;
    if (nx >= LW || ny >= LH || reserved(lx, ly) || reserved(nx, ny)) continue;
    const wx = 2 * lx + 1 + dx, wy = 2 * ly + 1 + dy;
    if (g[wy][wx] === '#') { g[wy][wx] = '.'; loops++; }
  }
  // ghost house (decorative, sealed): outline walls, 'H' interior, 'D' door
  for (let r = 10; r <= 14; r++) for (let c = 8; c <= 12; c++) {
    const edge = r === 10 || r === 14 || c === 8 || c === 12;
    g[r][c] = edge ? '#' : 'H';
  }
  g[10][10] = 'D';
  return g;
}

function bfs(g, sc, sr) {
  const d = Array.from({ length: H }, () => Array(W).fill(-1)); d[sr][sc] = 0;
  const q = [[sc, sr]];
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dx, nr = r + dy;
      if (nc < 0 || nr < 0 || nc >= W || nr >= H || d[nr][nc] >= 0 || g[nr][nc] !== '.') continue;
      d[nr][nc] = d[r][c] + 1; q.push([nc, nr]);
    }
  }
  return d;
}

function isDeadEnd(g, c, r) {
  if (g[r][c] !== '.') return false;
  let n = 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (g[r + dy]?.[c + dx] === '.') n++;
  return n === 1;
}

function pathBetween(g, a, b) {
  const prev = {}; const key = (c, r) => c + ',' + r; const q = [a]; prev[key(...a)] = null;
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i]; if (c === b[0] && r === b[1]) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dx, nr = r + dy;
      if (g[nr]?.[nc] !== '.' || key(nc, nr) in prev) continue;
      prev[key(nc, nr)] = [c, r]; q.push([nc, nr]);
    }
  }
  const out = []; let cur = b; while (cur) { out.push(cur); cur = prev[key(...cur)]; }
  return out.reverse();
}

const ZONES = [
  { id: 'resume', label: 'RESUME', count: 1 },
  { id: 'embroidery', label: 'EMBROIDERY', count: 3 },
  { id: 'print', label: 'PRINT', count: 2 },
  { id: 'weaving', label: 'WEAVING', count: 2 },
];
const SPAWN = [3, 1];       // Folio Man starts here...
const RESUME = [1, 1];      // ...right next to the Resume target.

function plan(seed) {
  const g = build(seed);
  if (g[1][1] !== '.' || g[1][3] !== '.') return null;
  const d = bfs(g, SPAWN[0], SPAWN[1]);
  if (d[RESUME[1]][RESUME[0]] < 0 || d[RESUME[1]][RESUME[0]] > 3) return null;
  let D = 0; const cells = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (d[r][c] >= 0) { D = Math.max(D, d[r][c]); if (isDeadEnd(g, c, r) && !(c === SPAWN[0] && r === SPAWN[1])) cells.push({ c, r, d: d[r][c] }); }
  if (D < 60) return null;
  const used = [RESUME];
  const far = (c, r, min) => used.every(([uc, ur]) => Math.abs(uc - c) + Math.abs(ur - r) >= min);
  const out = [{ id: 'resume', zone: 'resume', order: 1, c: RESUME[0], r: RESUME[1] }];
  const bands = { embroidery: [0.18, 0.34], print: [0.5, 0.66], weaving: [0.86, 1.0] };
  const placed = {};
  for (const z of ['embroidery', 'print', 'weaving']) {
    const [lo, hi] = bands[z];
    const cand = cells.filter(x => x.d >= lo * D && x.d <= hi * D).sort((a, b) => (z === 'weaving' ? b.d - a.d : a.d - b.d));
    let got = null;
    for (const a of cand) {
      if (!far(a.c, a.r, 5)) continue;
      const need = ZONES.find(x => x.id === z).count;
      const dd = bfs(g, a.c, a.r);
      const group = [a];
      const near = cells.filter(x => x !== a && dd[x.r][x.c] >= 4 && dd[x.r][x.c] <= 14 && far(x.c, x.r, 5))
        .sort((p, q) => dd[p.r][p.c] - dd[q.r][q.c]);
      for (const n of near) {
        if (group.length >= need) break;
        if (group.every(m => Math.abs(m.c - n.c) + Math.abs(m.r - n.r) >= 4)) group.push(n);
      }
      if (group.length === need) { got = group; break; }
    }
    if (!got) return null;
    placed[z] = got; got.forEach(x => used.push([x.c, x.r]));
  }
  // strict nearest-first ordering by shortest-path distance from spawn
  const zmin = z => Math.min(...placed[z].map(x => d[x.r][x.c]));
  const zmax = z => Math.max(...placed[z].map(x => d[x.r][x.c]));
  const dr = d[RESUME[1]][RESUME[0]];
  if (!(dr < zmin('embroidery') && zmax('embroidery') < zmin('print') && zmax('print') < zmin('weaving'))) return null;
  // names are assigned in a fixed order; "order" is the zone stage
  const names = { embroidery: ['embroidery-catan', 'embroidery-poem', 'embroidery-chikankari'], print: ['print-elephant', 'print-apd'], weaving: ['weaving-beaches', 'weaving-exploratory'] };
  const orderOf = { embroidery: 2, print: 3, weaving: 4 };
  for (const z of ['embroidery', 'print', 'weaving']) placed[z].forEach((x, i) => out.push({ id: names[z][i], zone: z, order: orderOf[z], c: x.c, r: x.r }));
  // main path (spawn -> each zone anchor in order) gets the full dot trail
  const main = new Set();
  let from = SPAWN;
  for (const z of ['embroidery', 'print', 'weaving']) {
    const anchor = placed[z][0];
    pathBetween(g, from, [anchor.c, anchor.r]).forEach(([c, r]) => main.add(c + ',' + r));
    from = [anchor.c, anchor.r];
  }
  const dots = []; let k = 0;
  const isTarget = (c, r) => out.some(t => t.c === c && t.r === r) || (c === SPAWN[0] && r === SPAWN[1]);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    if (g[r][c] !== '.' || isTarget(c, r)) continue;
    const onMain = main.has(c + ',' + r);
    k++;
    // trail gets denser the further along it is (more dots toward the next zone)
    const keep = onMain ? true : (k % 3 === 0);
    if (keep) dots.push({ c, r, main: onMain, t: Math.round((d[r][c] / D) * 100) / 100 });
  }
  return { seed, D, maze: g.map(row => row.join('')), spawn: SPAWN, targets: out, dots };
}

let res = null;
for (let s = Number(process.env.SEED_START || 1); s < 20000 && !res; s++) res = plan(s);
if (!res) { console.error('no seed found'); process.exit(1); }
if (require.main === module) {
  const dm = bfs(res.maze.map(r => r.split('')), res.spawn[0], res.spawn[1]);
  console.error('seed', res.seed, 'D', res.D);
  res.targets.forEach(t => console.error(t.id.padEnd(22), 'dist', dm[t.r][t.c]));
  console.log(JSON.stringify(res));
}
module.exports = { plan, bfs };
