// Map layouts and grid logic (walls, line of sight, pathfinding). One cell is one metre.
// Props: [type, x, y, w, h]. "tall" props block sight and light, "low" props only block movement.
const TALL = new Set(['hedge', 'shelf', 'pillar', 'trunks', 'stove', 'clock', 'cabinet']);
const FLAT = new Set(['rug']);

export const MAPS = [
  {
    id: 'fernery', name: 'The Night Fernery', blurb: 'Hedges, pools and long sightlines', W: 46, H: 32, seed: 11,
    rooms: [
      ['Orchid room', 2, 2, 11, 8, 'hex'], ['Palm court', 14, 2, 17, 8, 'tile'], ['Potting shed', 32, 2, 12, 8, 'plank'],
      ['Moss garden', 2, 11, 9, 10, 'moss'], ['Fountain hall', 12, 11, 21, 10, 'flag'], ['Lily pool', 34, 11, 10, 10, 'moss'],
      ['Seed library', 2, 22, 13, 8, 'plank'], ['Tea terrace', 16, 22, 13, 8, 'tile'], ['Cactus house', 30, 22, 14, 8, 'hex'],
    ],
    doors: [[13, 5, 1, 2], [31, 5, 1, 2], [5, 10, 2, 1], [21, 10, 3, 1], [38, 10, 2, 1], [11, 15, 1, 2], [33, 15, 1, 2], [5, 21, 2, 1], [21, 21, 3, 1], [38, 21, 2, 1], [15, 25, 1, 2], [29, 25, 1, 2]],
    props: [
      ['planter', 4, 3, 3, 1], ['planter', 8, 3, 3, 1], ['planter', 4, 7, 1, 1], ['palm', 10, 7, 1, 1], ['table', 7, 6, 2, 1],
      ['palm', 16, 4, 1, 1], ['palm', 19, 7, 1, 1], ['palm', 25, 7, 1, 1], ['palm', 28, 4, 1, 1], ['bench', 21, 3, 3, 1], ['planter', 15, 8, 2, 1], ['planter', 28, 8, 2, 1],
      ['cabinet', 34, 2, 3, 1], ['table', 36, 5, 3, 1], ['crate', 42, 2, 2, 2], ['planter', 41, 8, 3, 1], ['crate', 33, 8, 1, 1],
      ['hedge', 4, 13, 1, 3], ['hedge', 7, 17, 3, 1], ['palm', 8, 13, 1, 1], ['rock', 3, 18, 2, 1],
      ['fountain', 20, 14, 5, 4], ['hedge', 15, 13, 3, 1], ['hedge', 27, 13, 3, 1], ['hedge', 15, 18, 3, 1], ['hedge', 27, 18, 3, 1], ['bench', 12, 12, 1, 2], ['bench', 32, 18, 1, 2],
      ['pool', 37, 14, 4, 4], ['rock', 35, 19, 1, 1], ['palm', 42, 12, 1, 1], ['palm', 35, 12, 1, 1], ['bench', 42, 18, 1, 2],
      ['shelf', 4, 24, 4, 1], ['shelf', 9, 24, 4, 1], ['shelf', 4, 27, 4, 1], ['shelf', 9, 27, 4, 1],
      ['rug', 19, 24, 7, 4], ['table', 20, 25, 2, 1], ['table', 24, 26, 2, 1], ['planter', 16, 29, 3, 1], ['planter', 26, 29, 3, 1], ['palm', 17, 23, 1, 1],
      ['cactus', 32, 24, 1, 1], ['cactus', 35, 26, 1, 1], ['cactus', 39, 25, 1, 1], ['cactus', 42, 27, 1, 1], ['rock', 33, 28, 2, 1], ['planter', 40, 23, 3, 1], ['rock', 36, 23, 1, 1],
    ],
    lamps: [[3, 5, 0], [11.5, 4, 0], [18, 5.5, 1], [27, 5.5, 1], [22.5, 8.5, 1], [35, 7, 2], [42, 6, 2], [9.5, 11.7, 3], [3, 16.5, 3], [14, 15.8, 4], [30.8, 15.8, 4], [22.5, 12.4, 4], [22.5, 19.6, 4], [36, 16, 5], [42.4, 15.5, 5], [2.7, 22.7, 6], [8.5, 26, 6], [14, 28.8, 6], [18, 25.8, 7], [27, 24.5, 7], [22.5, 28.6, 7], [31, 23, 8], [37.5, 26, 8], [43, 29, 8]],
  },
  {
    id: 'station', name: 'Cinder Station', blurb: 'A stranded sleeper train, few ways round', W: 46, H: 32, seed: 23,
    rooms: [
      ['North platform', 2, 2, 42, 6, 'flag'], ['Sleeper train', 7, 9, 32, 5, 'carriage'], ['South platform', 2, 15, 42, 6, 'flag'],
      ['West crossing', 2, 8, 3, 7, 'grate'], ['East crossing', 41, 8, 3, 7, 'grate'],
      ['Ticket office', 2, 22, 12, 8, 'plank'], ['Waiting room', 15, 22, 15, 8, 'tile'], ['Luggage store', 31, 22, 13, 8, 'stone'],
    ],
    doors: [[10, 8, 2, 1], [22, 8, 2, 1], [34, 8, 2, 1], [10, 14, 2, 1], [22, 14, 2, 1], [34, 14, 2, 1], [7, 21, 2, 1], [21, 21, 3, 1], [36, 21, 2, 1], [14, 25, 1, 2], [30, 25, 1, 2]],
    props: [
      ['pillar', 8, 4, 1, 1], ['pillar', 15, 4, 1, 1], ['pillar', 22, 4, 1, 1], ['pillar', 29, 4, 1, 1], ['pillar', 36, 4, 1, 1],
      ['bench', 11, 2, 3, 1], ['bench', 25, 2, 3, 1], ['bench', 32, 2, 3, 1], ['trunks', 18, 2, 2, 1], ['trunks', 40, 2, 2, 2], ['crate', 3, 2, 2, 1], ['crate', 18, 6, 1, 1], ['trunks', 39, 6, 1, 1],
      ['seat', 7, 9, 1, 2], ['seat', 7, 12, 1, 2], ['seat', 14, 9, 1, 2], ['seat', 14, 12, 1, 2], ['cabinet', 17, 9, 1, 2], ['seat', 19, 12, 1, 2], ['seat', 26, 9, 1, 2], ['seat', 26, 12, 1, 2], ['cabinet', 29, 12, 1, 2], ['seat', 31, 9, 1, 2], ['seat', 38, 9, 1, 2], ['seat', 38, 12, 1, 2],
      ['pillar', 8, 17, 1, 1], ['pillar', 15, 17, 1, 1], ['clock', 22, 17, 1, 1], ['pillar', 29, 17, 1, 1], ['pillar', 36, 17, 1, 1],
      ['bench', 3, 20, 3, 1], ['bench', 16, 20, 3, 1], ['bench', 26, 20, 3, 1], ['trunks', 11, 19, 2, 1], ['trunks', 32, 16, 1, 2], ['crate', 41, 20, 2, 1], ['crate', 12, 16, 1, 1],
      ['counter', 3, 25, 6, 1], ['cabinet', 2, 28, 1, 2], ['cabinet', 10, 22, 3, 1], ['table', 10, 27, 2, 1], ['rug', 4, 26, 5, 3],
      ['stove', 22, 26, 1, 1], ['rug', 19, 24, 7, 5], ['bench', 17, 24, 1, 3], ['bench', 27, 24, 1, 3], ['bench', 18, 29, 3, 1], ['bench', 24, 29, 3, 1],
      ['trunks', 33, 24, 2, 1], ['trunks', 38, 24, 1, 2], ['trunks', 34, 27, 1, 2], ['trunks', 40, 27, 2, 1], ['crate', 42, 23, 2, 2], ['crate', 31, 29, 2, 1], ['crate', 37, 28, 1, 1],
    ],
    lamps: [[5.5, 4.5, 0], [12, 5, 0], [19, 4.5, 0], [26, 4.5, 1], [33, 5, 1], [41, 5.5, 1], [9.5, 11.5, 2], [16.4, 13, 2], [22.8, 10, 2], [28.4, 10, 3], [35, 12.5, 3], [3.5, 11.5, 4], [42.5, 11.5, 4], [5, 17.5, 5], [12.5, 18, 5], [19, 17.5, 5], [26, 17.5, 6], [33.8, 18.5, 6], [41, 17.5, 6], [4, 23.5, 7], [12, 25, 7], [19, 23, 8], [22.5, 27.8, 8], [26, 23, 8], [32, 25.5, 9], [36.5, 25, 9], [42.8, 28.5, 9]],
  },
  {
    id: 'library', name: 'The Drowned Library', blurb: 'Tall stacks, a flooded rotunda, blind corners', W: 47, H: 33, seed: 37,
    rooms: [
      ['Map gallery', 13, 2, 21, 5, 'herring'], ['Tide gallery', 13, 26, 21, 5, 'herring'],
      ['Natural history', 2, 2, 10, 13, 'carpet'], ['Lost letters', 2, 16, 10, 15, 'plank'],
      ['Astronomy', 35, 2, 10, 13, 'carpet'], ['Sea charts', 35, 16, 10, 15, 'plank'],
      ['North steps', 22, 7, 3, 4, 'marble'], ['South steps', 22, 22, 3, 4, 'marble'], ['West steps', 12, 15, 6, 3, 'marble'], ['East steps', 29, 15, 6, 3, 'marble'],
    ],
    disc: ['Rotunda', 23.5, 16.5, 7.1, 'marble'],
    doors: [[12, 4, 1, 2], [34, 4, 1, 2], [12, 28, 1, 2], [34, 28, 1, 2], [6, 15, 2, 1], [39, 15, 2, 1]],
    props: [
      ['cabinet', 15, 2, 3, 1], ['cabinet', 20, 2, 2, 1], ['cabinet', 25, 2, 2, 1], ['cabinet', 29, 2, 3, 1], ['table', 17, 5, 3, 1], ['table', 27, 5, 3, 1],
      ['cabinet', 15, 30, 3, 1], ['cabinet', 29, 30, 3, 1], ['bench', 20, 30, 2, 1], ['bench', 25, 30, 2, 1], ['table', 17, 27, 3, 1], ['table', 27, 27, 3, 1],
      ['shelf', 4, 4, 3, 1], ['shelf', 8, 4, 3, 1], ['shelf', 4, 7, 3, 1], ['shelf', 8, 7, 3, 1], ['globe', 3, 11, 1, 1], ['table', 6, 11, 3, 1], ['rug', 4, 10, 6, 4],
      ['shelf', 4, 19, 1, 4], ['shelf', 7, 19, 1, 4], ['shelf', 10, 19, 1, 4], ['table', 4, 26, 2, 2], ['table', 8, 26, 2, 2], ['cabinet', 5, 30, 3, 1], ['rug', 3, 25, 8, 4],
      ['shelf', 36, 4, 3, 1], ['shelf', 40, 4, 3, 1], ['shelf', 36, 7, 3, 1], ['shelf', 40, 7, 3, 1], ['globe', 43, 11, 1, 1], ['table', 38, 11, 3, 1], ['rug', 37, 10, 6, 4],
      ['shelf', 36, 19, 1, 4], ['shelf', 39, 19, 1, 4], ['shelf', 42, 19, 1, 4], ['table', 37, 26, 2, 2], ['table', 41, 26, 2, 2], ['cabinet', 39, 30, 3, 1], ['rug', 36, 25, 8, 4],
      ['pool', 21, 14, 5, 5], ['pillar', 18, 12, 1, 1], ['pillar', 28, 12, 1, 1], ['pillar', 18, 20, 1, 1], ['pillar', 28, 20, 1, 1],
    ],
    lamps: [[14, 6, 0], [23.5, 4, 0], [33, 6, 0], [3, 2.8, 1], [7.4, 6, 1], [11, 10, 1], [4, 14, 1], [11, 2.8, 1], [36, 2.8, 2], [39.6, 6, 2], [35.7, 10, 2], [43.5, 14, 2], [3, 17.5, 3], [6.5, 24.4, 3], [9.4, 18, 3], [3, 29.5, 3], [35.8, 24, 4], [41.5, 18, 4], [40.4, 25, 4], [44, 29.5, 4], [19.5, 16.5, 5], [27.8, 16.5, 5], [23.5, 12.4, 5], [23.5, 20.7, 5], [14, 27, 6], [23.5, 28.6, 6], [33, 27, 6]],
  },
];

export class Grid {
  constructor(m) {
    this.m = m; const W = this.W = m.W, H = this.H = m.H;
    this.floor = new Uint8Array(W * H); this.solid = new Uint8Array(W * H).fill(1); this.opaque = new Uint8Array(W * H).fill(1);
    this.room = new Int8Array(W * H).fill(-1); this.names = []; this.kinds = [];
    const carve = (x, y, r) => { const i = y * W + x; this.floor[i] = 1; this.solid[i] = 0; this.opaque[i] = 0; if (r >= 0 || this.room[i] < 0) this.room[i] = r; };
    m.rooms.forEach(([n, x, y, w, h, k], r) => { this.names.push(n); this.kinds.push(k); for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) carve(i, j, r); });
    if (m.disc) { const [n, cx, cz, R, k] = m.disc, r = this.names.push(n) - 1; this.kinds.push(k); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (Math.hypot(i + .5 - cx, j + .5 - cz) < R) carve(i, j, r); }
    for (const [x, y, w, h] of m.doors) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { carve(i, j, -1); this.room[j * W + i] = this.nearRoom(i, j); }
    for (const [t, x, y, w, h] of m.props) { if (FLAT.has(t)) continue; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { this.solid[j * W + i] = 1; if (TALL.has(t)) this.opaque[j * W + i] = 1; } }
    this.free = []; for (let i = 0; i < W * H; i++) if (!this.solid[i]) this.free.push(i);
    this.byRoom = this.names.map((_, r) => this.free.filter(i => this.room[i] === r));
    this.came = new Int32Array(W * H); this.cost = new Float32Array(W * H);
  }
  nearRoom(x, y) { for (const [a, b] of [[0, -1], [-1, 0], [0, 1], [1, 0]]) { const r = this.room[(y + b) * this.W + x + a]; if (r >= 0) return r; } return -1; }
  at(x, z) { return Math.floor(z) * this.W + Math.floor(x); }
  isSolid(x, z) { return x < 0 || z < 0 || x >= this.W || z >= this.H || this.solid[this.at(x, z)] === 1; }
  isOpaque(x, z) { return x < 0 || z < 0 || x >= this.W || z >= this.H || this.opaque[this.at(x, z)] === 1; }
  roomAt(x, z) { return this.room[this.at(x, z)]; }
  roomName(x, z) { return this.names[this.roomAt(x, z)] || 'the hall'; }
  spot(i = this.free[Math.floor(Math.random() * this.free.length)]) { return { x: i % this.W + .5, z: Math.floor(i / this.W) + .5 }; }
  // Distance along a ray to the first blocked cell, up to max.
  ray(x, z, dx, dz, max, g = this.opaque) {
    let cx = Math.floor(x), cz = Math.floor(z); const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const ix = dx ? Math.abs(1 / dx) : 1e9, iz = dz ? Math.abs(1 / dz) : 1e9;
    let tx = dx ? (dx > 0 ? cx + 1 - x : x - cx) * ix : 1e9, tz = dz ? (dz > 0 ? cz + 1 - z : z - cz) * iz : 1e9, t = 0;
    while (t < max) {
      if (tx < tz) { t = tx; tx += ix; cx += sx; } else { t = tz; tz += iz; cz += sz; }
      if (t >= max) return max;
      if (cx < 0 || cz < 0 || cx >= this.W || cz >= this.H || g[cz * this.W + cx]) return t;
    }
    return max;
  }
  los(a, b) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); return d < .05 || this.ray(a.x, a.z, dx / d, dz / d, d) >= d - .01; }
  // Can a body of radius r walk straight from a to b?
  clear(a, b, r = .32) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < .05) return true; const ux = dx / d, uz = dz / d;
    for (const s of [-r, r]) if (this.ray(a.x - uz * s, a.z + ux * s, ux, uz, d, this.solid) < d - .01) return false; return true;
  }
  collide(p, r = .3) {
    for (let k = 0; k < 2; k++) for (let j = Math.floor(p.z - r); j <= Math.floor(p.z + r); j++) for (let i = Math.floor(p.x - r); i <= Math.floor(p.x + r); i++) {
      if (!this.isSolid(i + .5, j + .5)) continue;
      const nx = Math.max(i, Math.min(p.x, i + 1)), nz = Math.max(j, Math.min(p.z, j + 1)), dx = p.x - nx, dz = p.z - nz, d = Math.hypot(dx, dz);
      if (d < r) { if (d > 1e-5) { p.x = nx + dx / d * r; p.z = nz + dz / d * r; } else { const o = [[i - r - p.x, 0], [i + 1 + r - p.x, 0], [0, j - r - p.z], [0, j + 1 + r - p.z]].sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]))[0]; p.x += o[0]; p.z += o[1]; } }
    }
  }
  // A* with string-pulling. "avoid" adds cost near a point so bots route around danger.
  path(a, b, avoid) {
    const W = this.W, S = this.at(a.x, a.z), G = this.at(b.x, b.z); if (this.solid[G]) return null; if (S === G) return [{ x: b.x, z: b.z }];
    const { came, cost } = this; came.fill(-1); cost.fill(1e9); cost[S] = 0; const gx = G % W, gz = Math.floor(G / W), heap = [[0, S]];
    const push = e => { let i = heap.push(e) - 1; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break;[heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t; };
    while (heap.length) {
      const [, c] = pop(); if (c === G) break; const cx = c % W, cz = Math.floor(c / W);
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
        if (!i && !j) continue; const n = c + j * W + i; if (this.solid[n]) continue; if (i && j && (this.solid[c + i] || this.solid[c + j * W])) continue;
        let k = cost[c] + (i && j ? 1.414 : 1); if (avoid) { const d = Math.hypot(cx + i + .5 - avoid.x, cz + j + .5 - avoid.z); if (d < 7) k += (7 - d) * 1.6; }
        if (k < cost[n]) { cost[n] = k; came[n] = c; push([k + Math.hypot(cx + i - gx, cz + j - gz), n]); }
      }
    }
    if (came[G] < 0) return null; const raw = [{ x: b.x, z: b.z }]; for (let c = came[G]; c !== S && c >= 0; c = came[c]) raw.push(this.spot(c)); raw.reverse();
    if (avoid) return raw; const out = []; let from = a, i = 0; while (i < raw.length) { let j = i; while (j + 1 < raw.length && j - i < 14 && this.clear(from, raw[j + 1])) j++; out.push(from = raw[j]); i = j + 1; } return out;
  }
}
