// Verifies every target in src/config.js sits on a walkable tile and is reachable from the spawn.
// Run: node tools/check-reachability.js
global.window = {}; require('../src/font.js'); require('../src/config.js');
const F = window.FOLIO, rows = F.maze.rows, [sc, sr] = F.maze.spawn;
const d = { [sc + ',' + sr]: 0 }, q = [[sc, sr]];
for (let i = 0; i < q.length; i++) { const [c, r] = q[i]; for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1]]) { const k = (c + a) + ',' + (r + b); if (rows[r + b] && rows[r + b][c + a] === '.' && !(k in d)) { d[k] = d[c + ',' + r] + 1; q.push([c + a, r + b]); } } }
let bad = 0;
for (const t of F.targets) { const v = d[t.col + ',' + t.row]; console.log(t.id.padEnd(24), v === undefined ? 'UNREACHABLE' : v + ' steps from spawn'); if (v === undefined) bad++; }
console.log(bad ? bad + ' unreachable target(s)' : 'All ' + F.targets.length + ' targets reachable');
process.exit(bad ? 1 : 0);
