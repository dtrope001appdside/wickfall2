// Lighter geometry and shadows for phones. Shapes keep their vertex data; only the index changes.
import * as THREE from 'three';

// Vertex clustering: vertices in the same cell with a similar normal, texture position and material become one, and collapsed triangles are dropped.
function thin(g, cell, uvStep = 0) {
  const p = g.attributes.position, n = g.attributes.normal, uv = uvStep && g.attributes.uv, N = p.count, map = new Map(), rep = new Uint32Array(N), old = g.index;
  const extra = Object.keys(g.attributes).filter(k => /layer|mat|kind/i.test(k)).map(k => g.attributes[k]);
  for (let i = 0; i < N; i++) {
    let k = (Math.round(p.getX(i) / cell) + 65536) * 17179869184 + (Math.round(p.getY(i) / cell) + 65536) * 131072 + Math.round(p.getZ(i) / cell) + 65536, k2 = 0;
    if (n) k2 = Math.round(n.getX(i) * 1.4) * 9 + Math.round(n.getY(i) * 1.4) * 3 + Math.round(n.getZ(i) * 1.4) + 13;
    if (uv) k2 += 27 * ((Math.round(uv.getX(i) / uvStep) & 4095) + 4096 * (Math.round(uv.getY(i) / uvStep) & 4095));
    k = k2 ? k + '_' + k2 : k;
    for (const e of extra) k += ',' + e.getX(i).toFixed(2);
    const r = map.get(k); if (r === undefined) { map.set(k, i); rep[i] = i; } else rep[i] = r;
  }
  const out = [], C = old ? old.count : N;
  for (let t = 0; t + 2 < C; t += 3) { const a = rep[old ? old.getX(t) : t], b = rep[old ? old.getX(t + 1) : t + 1], c = rep[old ? old.getX(t + 2) : t + 2]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
  if (out.length < C * 0.92) g.setIndex(new THREE.BufferAttribute(N > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1));
}

// Cut a large merged mesh into tiles, so that what is behind the player is not drawn.
const tiles = [];
function tile(mesh, size) {
  const g = mesh.geometry, p = g.attributes.position, ix = g.index, cells = new Map();
  for (let t = 0; t < ix.count; t += 3) {
    const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2), k = Math.floor((p.getX(a) + p.getX(b) + p.getX(c)) / 3 / size) + ',' + Math.floor((p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3 / size);
    let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(a, b, c);
  }
  const box = new THREE.Box3(), v = new THREE.Vector3();
  for (const l of cells.values()) {
    const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(l);
    box.makeEmpty(); for (const i of l) box.expandByPoint(v.fromBufferAttribute(p, i)); q.boundingBox = box.clone(); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(q, mesh.material); m.name = mesh.name; m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow; m.renderOrder = mesh.renderOrder; m.layers.mask = mesh.layers.mask; m.matrixAutoUpdate = false; mesh.parent.add(m);
    if (l.length > 1500) { // a coarse version for the distance
      const cell = 0.11, map = new Map(), id = new Map(), rep = i => { let r = id.get(i); if (r === undefined) { const k = Math.round((p.getX(i) + 64) / cell) * 4194304 + Math.round((p.getZ(i) + 64) / cell) * 1024 + Math.round((p.getY(i) + 2) / cell); r = map.get(k); if (r === undefined) map.set(k, r = i); id.set(i, r); } return r; }, far = [];
      for (let t = 0; t < l.length; t += 3) { const a = rep(l[t]), b = rep(l[t + 1]), c = rep(l[t + 2]); if (a !== b && b !== c && a !== c) far.push(a, b, c); }
      if (far.length < l.length * 0.75) { const f = new THREE.BufferGeometry(); for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.setIndex(far); f.boundingBox = q.boundingBox; f.boundingSphere = q.boundingSphere; tiles.push({ m, near: q, far: f, box: q.boundingBox }); }
    }
  }
  mesh.removeFromParent();
}

export function lightenWorld(ctx) {
  const root = ctx.scene.getObjectByName('world'), KEEP = new Set(['sheet', 'plaster', 'net', 'cont', 'steel', 'gravel']);
  for (const m of [...root.children]) {
    if (!m.isMesh || !m.geometry.index) continue; const n = m.geometry.index.count / 3;
    if (n > 6000) thin(m.geometry, m.name.startsWith('fabric') ? 0.075 : m.name === 'cont' ? 0.02 : 0.03, 0.12);
    m.castShadow = m.castShadow && KEEP.has(m.name); if (n > 2500) tile(m, 23);
  }
  // simple boxes stand in for the detailed meshes in the shadow map
  const parts = [], idx = [], s = 0.05; let k = 0;
  for (const b of ctx.physics.boxes) {
    if (b.ghost || b.hx > 20 && b.hz > 20) continue; const g = new THREE.BoxGeometry(Math.max(0.02, b.hx * 2 - s * 2), Math.max(0.02, b.hy * 2 - s), Math.max(0.02, b.hz * 2 - s * 2)).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(b.s, b.c)).setPosition(b.x, b.y - s / 2, b.z));
    parts.push(...g.attributes.position.array); for (const i of g.index.array) idx.push(i + k); k += 24;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(parts, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, shadowSide: THREE.DoubleSide })); m.castShadow = true; m.name = 'shadow-boxes'; m.frustumCulled = false; root.add(m);
}

let tick = 0;
export function updateDetail(ctx) {
  if (tick++ % 6) return; const k = ctx.camera.fov / 75;
  for (const t of tiles) { const d = t.box.distanceToPoint(ctx.camera.position) * k, far = t.m.geometry === t.far; if (far ? d < 13 : d > 16) t.m.geometry = far ? t.near : t.far; }
}

export function lightenWeapons(ctx) {
  const done = new Set(); ctx.camera.traverse(o => { if (!o.isMesh || !/^vm-/.test(o.material.name) || done.has(o.geometry) || !o.geometry.index && o.geometry.attributes.position.count < 9000) return; done.add(o.geometry); const c = (o.geometry.index || o.geometry.attributes.position).count / 3; if (c > 4000) thin(o.geometry, o.isSkinnedMesh ? 0.0046 : o.material.name === 'vm-cloth' ? 0.009 : 0.002, 0); });
}

export function lightenEnemies(ctx) {
  const geo = ctx.enemies.geo; if (!geo) return;
  for (const t in geo) { const near = geo[t][0]; const mid = geo[t][1], far = new THREE.BufferGeometry(); thin(mid, 0.014); for (const k in mid.attributes) far.setAttribute(k, mid.attributes[k]); far.setIndex(mid.index); far.boundingSphere = mid.boundingSphere; thin(far, 0.055); geo[t][0] = mid; geo[t][1] = far; near.dispose(); }
  for (const m of ctx.scene.children.flatMap(function f(o) { return [o, ...o.children.flatMap(f)]; })) if (m.isSkinnedMesh && m.name === 'soldier') for (const t in geo) if (!Object.values(geo).some(g => g.includes(m.geometry))) m.geometry = geo[t][1];
}
