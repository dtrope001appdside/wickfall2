// Visual effects: muzzle flashes, tracers, impacts, decals, shells, explosions, airborne dust. Everything is pooled.
import * as THREE from 'three';
import { paintAtlases, TILE as T, DECAL_KIND } from './fx-atlas.js';
import { createParticles, MODE } from './fx-particles.js';
import { createRings, scanGround } from './fx-ground.js';
const R = Math.random, rr = (a, b) => a + (b - a) * R(), pick = (t, n) => t + ((R() * n) | 0), TAU = 6.283185;
const UP = new THREE.Vector3(0, 1, 0), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), tA = new THREE.Vector3(), tB = new THREE.Vector3(), nn = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
const m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), sc = new THREE.Vector3(), col = new THREE.Color(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -50, 0);
function basis(n) { tA.set(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize(); tB.crossVectors(n, tA); }
// Random direction around n; spread 0 = straight, 1 = hemisphere
function cone(o, n, spread) { const a = R() * TAU, s = Math.sqrt(R()) * spread, c = Math.sqrt(Math.max(0, 1 - s * s)); return o.set(n.x * c + (tA.x * Math.cos(a) + tB.x * Math.sin(a)) * s, n.y * c + (tA.y * Math.cos(a) + tB.y * Math.sin(a)) * s, n.z * c + (tA.z * Math.cos(a) + tB.z * Math.sin(a)) * s); }
// Measure the ambient light that the finished world casts on white surfaces facing up, sideways and down.
function probe(ctx) {
  const s = new THREE.Scene(), r = ctx.renderer; s.environment = ctx.scene.environment; s.environmentIntensity = ctx.scene.environmentIntensity; s.environmentRotation.copy(ctx.scene.environmentRotation);
  ctx.scene.traverse(o => { if (o.isAmbientLight || o.isHemisphereLight) s.add(o.clone()); });
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 10), res = [], g = new THREE.PlaneGeometry(4, 4), m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0 }), q = new THREE.Mesh(g, m), rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.FloatType }), old = r.getRenderTarget(), px = new Float32Array(4); s.add(q);
  for (const d of [[0, 1, 0], [1, 0.0001, 0], [0, -1, 0]]) { v1.fromArray(d); q.position.set(0, 0, 0); q.lookAt(v1); cam.position.copy(v1).multiplyScalar(2); cam.up.set(0, 0, 1); cam.lookAt(0, 0, 0); r.setRenderTarget(rt); r.render(s, cam); px.fill(0); r.readRenderTargetPixels(rt, 1, 1, 1, 1, px); res.push([px[0] * Math.PI, px[1] * Math.PI, px[2] * Math.PI]); }
  r.setRenderTarget(old); g.dispose(); m.dispose(); rt.dispose(); return res.flat().every(Number.isFinite) && res[0][0] + res[0][2] > 1e-4 ? res : [[1.2, 1.35, 1.8], [0.9, 0.95, 1.2], [0.4, 0.38, 0.36]];
}
export async function createFx(ctx) {
  const small = ctx.quality.level === 'low', amount = ctx.quality.particles ?? 1, count = n => Math.max(1, Math.round(n * (0.35 + 0.65 * amount)));
  const atlas = paintAtlases(ctx.renderer, small), S = createParticles(ctx, atlas.sprites, Math.round(600 + 1600 * amount), Math.round(900 * amount)), root = new THREE.Group(); root.name = 'fx'; ctx.scene.add(root); root.add(S.group);
  const { begin, emit, U } = S, rings = createRings(U, small ? 16 : 32), groundAt = scanGround(ctx, small ? 512 : 1024); root.children[0].add(rings.mesh); let time = 0, scanned = false;
  // ---- lights: two, always present, so the light count never changes
  const lights = [0, 1].map(() => { const l = new THREE.PointLight(0xffa860, 0, 16, 2); l.position.set(0, -20, 0); l.castShadow = false; root.add(l); return { l, t: 0, life: 1, peak: 0, pri: 0 }; }); let li = 0;
  function flash(p, color, peak, life, range, pri) { let e = lights[li ^= 1]; if (e.pri > pri && e.t < e.life) e = lights[li ^= 1]; if (e.pri > pri && e.t < e.life) return; e.l.position.copy(p); e.l.color.set(color); e.l.distance = range; e.peak = peak; e.t = -1; e.life = life; e.pri = pri; e.l.intensity = peak; }
  // ---- decals
  const DN = small ? 96 : 256, dg = new THREE.PlaneGeometry(1, 1), dInfo = new THREE.InstancedBufferAttribute(new Float32Array(DN * 4), 4); dg.setAttribute('aInfo', dInfo); // tile, birth, life, -
  const dm = new THREE.MeshStandardMaterial({ map: atlas.decals, normalMap: atlas.decalNormals, roughness: 1, metalness: 1, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), dU = { value: 0 }; dm.normalScale.set(1.3, 1.3);
  dm.onBeforeCompile = s => { s.uniforms.uNow = dU;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aInfo; varying float vFade; uniform float uNow;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvec2 dT=(vec2(mod(aInfo.x,4.),floor(aInfo.x/4.))+mix(vec2(.01),vec2(.99),uv))*.25; vMapUv=dT; vNormalMapUv=dT; vFade=1.-smoothstep(aInfo.z-4.,aInfo.z,uNow-aInfo.y);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <map_fragment>', 'vec4 dN=texture2D(normalMap,vNormalMapUv);\nvec4 dC=texture2D(map,vMapUv); diffuseColor.rgb*=dC.rgb; diffuseColor.a*=dC.a*vFade; if(diffuseColor.a<.01) discard;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=dN.b;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=dN.a;')
      .replace('#include <normal_fragment_maps>', 'vec3 mapN=vec3(dN.xy*2.-1.,1.); mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy))); mapN.xy*=normalScale; normal=normalize(tbn*mapN);'); };
  const decals = new THREE.InstancedMesh(dg, dm, DN); decals.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(DN * 3).fill(1), 3); decals.frustumCulled = false; decals.receiveShadow = true; decals.renderOrder = 2; for (let i = 0; i < DN; i++) decals.setMatrixAt(i, HIDE); root.add(decals); let di = 0, full = false;
  function decal(p, n, kind, size, life) {
    const [t0, k] = DECAL_KIND[kind] || DECAL_KIND.concrete, i = di; di = (di + 1) % DN; q1.setFromUnitVectors(v3.set(0, 0, 1), n); const grain = kind === 'wood' && Math.abs(n.y) < 0.5; q2.setFromAxisAngle(v3, grain ? rr(-0.06, 0.06) + (R() < 0.5 ? Math.PI : 0) : R() * TAU);
    if (grain) { m4.makeBasis(v2.crossVectors(UP, n).normalize(), UP, n); q1.setFromRotationMatrix(m4); } q1.multiply(q2);
    const s = size * rr(0.82, 1.2); m4.compose(v2.copy(p).addScaledVector(n, 0.003 + (i % 8) * 0.0004), q1, sc.set(s * rr(0.9, 1.1), s, s)); decals.setMatrixAt(i, m4); const b = rr(0.82, 1.12); col.setRGB(b, b, b); decals.setColorAt(i, col);
    dInfo.setXYZW(i, pick(t0, k), time, life, 0); if (!full) { decals.instanceMatrix.addUpdateRange(i * 16, 16); dInfo.addUpdateRange(i * 4, 4); decals.instanceColor.addUpdateRange(i * 3, 3); } decals.instanceMatrix.needsUpdate = dInfo.needsUpdate = decals.instanceColor.needsUpdate = true;
  }
  // ---- solid bits: chips and shells share one small rigid simulation
  const chipG = new THREE.IcosahedronGeometry(1, 0); { const p = chipG.attributes.position, h = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => x.toFixed(2)).join(); if (!h.has(k)) h.set(k, rr(0.55, 1.2)); const s = h.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.8, p.getZ(i) * s * 0.9); } chipG.computeVertexNormals(); }
  const prof = [[0, 0], [4.35, 0], [4.75, 0.35], [4.75, 1.15], [4.0, 1.5], [4.0, 2.2], [4.75, 2.9], [4.7, 20], [4.55, 34.2], [3.3, 37.2], [3.2, 44.4], [2.85, 44.6], [2.8, 38], [0, 36]].map(([x, y]) => new THREE.Vector2(x / 1000, (y - 22) / 1000)), shellG = new THREE.LatheGeometry(prof, small ? 8 : 14);
  function rigid(geo, mat, cap, shadow) { const mesh = new THREE.InstancedMesh(geo, mat, cap); mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = shadow; for (let i = 0; i < cap; i++) mesh.setMatrixAt(i, HIDE); root.add(mesh);
    return { mesh, cap, next: 0, live: 0, b: Array.from({ length: cap }, () => ({ on: false, rest: false, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), s: new THREE.Vector3(), t: 0, life: 1, floor: 0, r: 0.01, e: 0.35, hits: 0, shell: false })) }; }
  const chips = rigid(chipG, new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, flatShading: true }), Math.round(80 + 240 * amount), true), shells = rigid(shellG, new THREE.MeshStandardMaterial({ color: 0xd9a94e, roughness: 0.27, metalness: 1 }), small ? 24 : 56, true);
  function throwBit(S, p, v, life, floor, e) { const i = S.next; S.next = (i + 1) % S.cap; const b = S.b[i]; b.on = true; b.rest = false; b.p.copy(p); b.v.copy(v); b.q.set(R() - 0.5, R() - 0.5, R() - 0.5, R() - 0.5).normalize(); b.w.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).multiplyScalar(26); b.t = 0; b.life = life; b.floor = floor; b.e = e; b.hits = 0; b.i = i; return b; }
  function stepBits(S, dt) {
    let any = false; for (let i = 0; i < S.cap; i++) { const b = S.b[i]; if (!b.on) continue; b.t += dt; const M = S.mesh;
      if (b.t > b.life) { b.on = false; M.setMatrixAt(i, HIDE); any = true; continue; }
      if (b.rest && b.t < b.life - 0.5) continue; any = true;
      if (!b.rest) { b.v.y -= 9.81 * dt; b.v.multiplyScalar(1 - 0.35 * dt); b.p.addScaledVector(b.v, dt); const w = b.w.length(); if (w > 0.01) { q2.setFromAxisAngle(v3.copy(b.w).divideScalar(w), w * dt); b.q.premultiply(q2); }
        if (b.p.y < b.floor + b.r && b.v.y < 0) { b.p.y = b.floor + b.r; const imp = -b.v.y; b.v.y = imp * b.e; b.v.x *= 0.62; b.v.z *= 0.62; b.w.set(b.w.x * 0.5 + rr(-6, 6), b.w.y * 0.6, b.w.z * 0.5 + rr(-6, 6)); if (b.shell && b.hits++ < 2) ctx.audio?.play('shell', { position: b.p, volume: Math.min(1, imp * 0.3), pitch: rr(0.92, 1.1) });
          if (imp < 0.55) { b.rest = true; if (b.shell) { v1.set(0, 1, 0).applyQuaternion(b.q); const a = Math.atan2(v1.x, v1.z); q1.setFromAxisAngle(UP, a); q2.setFromAxisAngle(v3.set(1, 0, 0), Math.PI / 2); b.q.copy(q1).multiply(q2); } } } }
      sc.copy(b.s).multiplyScalar(Math.min(1, (b.life - b.t) * 2.2)); m4.compose(b.p, b.q, sc); M.setMatrixAt(i, m4); }
    if (any) S.mesh.instanceMatrix.needsUpdate = true;
  }
  const floorAt = p => { v3.set(p.x, p.y + 0.05, p.z); const h = ctx.physics.raycast(v3, down, 30); return h ? h.point.y : 0; };
  const sunAt = p => { if (!ctx.world?.sunDirection) return 1; v3.copy(ctx.world.sunDirection).normalize().multiplyScalar(60).add(p); return ctx.physics.lineOfSight(p, v3) ? 1 : 0.12; };
  // ---- building blocks
  function puff(p, v, o) { const P = begin(); P.px = p.x; P.py = p.y; P.pz = p.z; P.vx = v.x; P.vy = v.y; P.vz = v.z; P.tile = pick(T.smoke, 8); P.vrot = rr(-0.5, 0.5); P.wind = 0.6; P.fadePow = 1.5; Object.assign(P, o); emit(); }
  const opt = {}; // reused option bag for puff()
  const O = (r, g, b, a, s0, s1, life, drag, grav, sun) => { opt.r = r; opt.g = g; opt.b = b; opt.a = a; opt.s0 = s0; opt.s1 = s1; opt.life = life; opt.drag = drag; opt.grav = grav; opt.sun = sun; opt.fadeIn = 0.02; opt.soft = Math.min(0.5, s1 * 0.25); opt.grow = 0.45; opt.near = 0.55; opt.turb = 0.3; opt.glow = 0; opt.tile = pick(T.smoke, 8); opt.fadePow = 1.5; return opt; };
  function spark(p, v, life, size, bright, floor, hot = 1) { const P = begin(); P.px = p.x; P.py = p.y; P.pz = p.z; P.vx = v.x; P.vy = v.y; P.vz = v.z; P.life = life; P.s0 = size; P.s1 = size * 0.5; P.r = 5.5 * bright; P.g = (1.9 + hot * 0.9) * bright; P.b = (0.35 + hot * 0.45) * bright; P.tile = T.streak; P.mode = MODE.ADD; P.grav = 9.8; P.drag = 1.1; P.stretch = 0.011; P.floor = floor; P.bounce = 0.42; P.soft = 0.01; P.near = 0; P.fadePow = 0.7; emit(); }
  function glow(p, size, r, g, b, life, tile = T.glow) { const P = begin(); P.px = p.x; P.py = p.y; P.pz = p.z; P.s0 = size; P.s1 = size * 1.15; P.r = r; P.g = g; P.b = b; P.life = life; P.tile = tile; P.mode = MODE.ADD; P.soft = 0.15; P.near = 0; if (tile !== T.star) P.rot = 0; emit(); return P; }
  function jet(p, n, len, wid, r, g, b, a, life, sun, glowV = 0) { const P = begin(); P.kind = 2; P.px = p.x; P.py = p.y; P.pz = p.z; P.ax = n.x * len * 0.5; P.ay = n.y * len * 0.5; P.az = n.z * len * 0.5; P.vx = n.x * len * 0.7; P.vy = n.y * len * 0.7; P.vz = n.z * len * 0.7; P.drag = 5; P.grav = n.y > 0.3 ? 1.6 : 0.6; P.s0 = wid * 0.45; P.s1 = wid; P.grow = 0.35; P.r = r; P.g = g; P.b = b; P.a = a; P.life = life; P.sun = sun; P.tile = pick(T.jet, 4); P.soft = 0.03; P.near = 0.4; P.fadePow = 1.25; P.glow = glowV; emit(); }
  function grit(p, n, speed, s0, s1, r, g, b, a, life, sun) { const P = begin(); P.px = p.x; P.py = p.y; P.pz = p.z; P.vx = n.x * speed; P.vy = n.y * speed + 0.8; P.vz = n.z * speed; P.drag = 1.6; P.grav = 7; P.s0 = s0; P.s1 = s1; P.grow = 0.5; P.r = r; P.g = g; P.b = b; P.a = a; P.life = life; P.sun = sun; P.tile = pick(T.grit, 4); P.vrot = rr(-1, 1); P.soft = 0.01; P.near = 0.3; P.fadePow = 0.6; emit(); }
  function chip(p, n, sp, size, life, floor, r, g, b, long = 1) { cone(v1, n, 0.85).multiplyScalar(sp * rr(0.4, 1.15)); v1.y += rr(0.3, 1.4); const c = throwBit(chips, p, v1, life, floor, 0.32), s = size * rr(0.45, 1.25); c.shell = false; c.r = s * 0.45; c.s.set(s * rr(0.7, 1.2) / Math.sqrt(long), s * rr(0.7, 1.1) / Math.sqrt(long), s * long); const k = rr(0.7, 1.2); col.setRGB(r * k, g * k, b * k); chips.mesh.setColorAt(c.i, col); chips.mesh.instanceColor.needsUpdate = true; }
  // One bullet's worth of dust: a fast narrow spray along a tilted axis, then a thin cloud that only shows once the spray slows down. Every shot rolls its own axis, size and shape.
  const axis = new THREE.Vector3();
  function specks(p, n, num, speed, spread, r, g, b, size, sun) { for (; num > 0; num--) { cone(v1, n, spread).multiplyScalar(rr(0.2, 1) * speed); v1.y += 0.5; const P = begin(), d = rr(0.6, 1.3); P.px = p.x; P.py = p.y; P.pz = p.z; P.vx = v1.x; P.vy = v1.y; P.vz = v1.z; P.life = rr(0.2, 0.6); P.s0 = P.s1 = rr(0.35, 1) * size; P.r = r * d; P.g = g * d; P.b = b * d; P.a = 0.9; P.grav = 9.8; P.drag = 2; P.tile = T.streak; P.stretch = 0.009; P.sun = sun; P.soft = 0.005; P.near = 0.2; P.fadePow = 0.5; emit(); } }
  function spray(p, n, c, k, r, g, b, dark, sun, op = 1) { // op: opacity of the clouds
    { const a = R() * TAU, s = rr(0.18, 0.55); axis.copy(n).addScaledVector(tA, Math.cos(a) * s).addScaledVector(tB, Math.sin(a) * s); } if (n.y < 0.7) axis.y += rr(0.05, 0.4); axis.normalize(); basis(axis); k *= rr(0.65, 1.35); const thin = rr(0.7, 1.25);
    jet(p, axis, rr(0.7, 1.05) * k, 0.2 * k * thin, r, g, b, 0.8, rr(0.24, 0.34), sun); for (let i = 1 + ((R() * 2.4) | 0); i--;) { cone(v1, axis, 0.5); jet(p, v1, rr(0.25, 0.7) * k, rr(0.07, 0.16) * k, r * dark, g * dark, b * dark, rr(0.6, 0.9), rr(0.18, 0.34), sun); }
    for (let i = c(8); i--;) { const u = R(), o = O(r, g, b, op * rr(0.22, 0.48) * (1.1 - 0.7 * u), rr(0.02, 0.05), (0.09 + 0.2 * u * rr(0.6, 1.3)) * k, rr(0.22, 0.55), 9, 0.1, sun); cone(v1, axis, 0.1 + 0.2 * u).multiplyScalar((1.2 + 8.5 * u) * k); o.fadeIn = 0; o.grow = 0.6; o.soft = 0.03; if (R() < 0.35) o.tile = pick(T.wisp, 4); puff(p, v1, o); }
    specks(p, axis, c(12), 8 * k, 0.5, r * dark, g * dark, b * dark, 0.009, sun);
    for (let i = c(4); i--;) { const o = O(r, g, b, op * rr(0.09, 0.2), 0.08 * k, rr(0.28, 0.75) * k, rr(0.9, 2.2), 3.2, 0.05, sun); cone(v1, axis, 0.6).multiplyScalar(rr(0.5, 2.1) * k); o.fadeIn = rr(0.16, 0.32); puff(v2.copy(p).addScaledVector(axis, rr(0.05, 0.3) * k), v1, o); }
    basis(n);
  }
  const near = p => { const d = p.distanceTo(ctx.camera.position); return d < 25 ? 1 : d < 50 ? 0.5 : 0.25; };
  // ---- public effects
  function muzzleFlash(pos, dir, scale = 1) {
    const n = nn.copy(dir).normalize(), sun = 0.6; basis(n); flash(v2.copy(pos).addScaledVector(n, 0.12), 0xffa45c, 13 * scale, 0.045, 13, 0);
    const life = rr(0.018, 0.034), P = begin(); P.px = pos.x + n.x * 0.03; P.py = pos.y + n.y * 0.03; P.pz = pos.z + n.z * 0.03; P.life = life; P.s0 = 0.14 * scale * rr(0.75, 1.3); P.s1 = P.s0 * 1.2; P.tile = pick(T.flash, 4); P.mode = MODE.ADD; P.r = 6; P.g = 2.3; P.b = 0.6; P.a = rr(0.6, 1); P.soft = 0.01; P.near = 0; P.fadePow = 0.5; emit();
    const L = rr(0.13, 0.27) * scale, k = begin(); k.px = pos.x + n.x * L * 0.5; k.py = pos.y + n.y * L * 0.5; k.pz = pos.z + n.z * L * 0.5; k.ax = n.x * L * 0.5; k.ay = n.y * L * 0.5; k.az = n.z * L * 0.5; k.s0 = 0.052 * scale; k.s1 = 0.06 * scale; k.life = life; k.tile = pick(T.side, 4); k.mode = MODE.ADD; k.r = 5; k.g = 1.9; k.b = 0.5; k.a = 1; k.soft = 0.01; k.near = 0; k.fadePow = 0.5; emit();
    glow(pos, 0.24 * scale, 0.45, 0.16, 0.045, life);
    if (R() < 0.45) for (let i = 0; i < 2; i++) { cone(v1, n, 0.4).multiplyScalar(rr(6, 16)); spark(pos, v1, rr(0.05, 0.13), 0.0022, 1.6, -99); }
    for (let i = 0, c = count(2); i < c; i++) { cone(v1, n, 0.25).multiplyScalar(rr(0.8, 2.6)); v1.y += 0.12; const o = O(0.52, 0.52, 0.54, rr(0.2, 0.34), 0.03, rr(0.18, 0.36) * scale, rr(0.45, 1.1), 3.4, -0.25, sun); o.tile = R() < 0.6 ? pick(T.wisp, 4) : pick(T.smoke, 8); o.glow = i ? 0 : 0.5; o.near = 0.22; o.soft = 0.06; puff(v2.copy(pos).addScaledVector(n, 0.05), v1, o); }
  }
  function tracer(from, to, color) {
    v1.subVectors(to, from); const d = v1.length(); if (d < 2) return; v1.multiplyScalar(260 / d); if (color === undefined || color === null) col.setRGB(1, 0.50, 0.17); else col.set(color);
    const P = begin(); P.kind = 1; P.px = from.x; P.py = from.y; P.pz = from.z; P.vx = v1.x; P.vy = v1.y; P.vz = v1.z; P.dist = d; P.len = rr(5, 8); P.turb = rr(1.5, 5); P.life = (d + P.len) / 260; P.s0 = P.s1 = 0.0125; P.r = col.r * 9; P.g = col.g * 9; P.b = col.b * 9; P.tile = T.streak; P.mode = MODE.ADD; P.soft = 0.01; P.near = 0; emit();
  }
  // The physics ground is one plane called 'dirt'. What was hit there is read from the painted ground: soil, asphalt, slab or water.
  const SOUND = { metal: 'impactMetal', wood: 'impactWood', dirt: 'impactDirt', sand: 'impactDirt', water: 'impactWater', glass: 'impactGlass' }, gs = { kind: 'dirt', damp: 0 };
  function surface(p, n, material) { gs.kind = material; gs.damp = 0; if (n.y > 0.9 && Math.abs(p.y) < 0.03 && material !== 'metal' && material !== 'wood' && material !== 'glass') groundAt(p.x, p.z, gs); if (gs.kind === 'puddle') gs.kind = 'water'; return gs; }
  function impact(point, normal, material = 'concrete', moving = false) { // no lasting mark on something that moves away from it
    const g = surface(point, normal, material); material = g.kind; ctx.audio?.play(SOUND[material] || 'impactConcrete', { position: point });
    const n = nn.copy(normal), p = ip.copy(point).addScaledVector(n, 0.012); basis(n); const q = near(p), sun = sunAt(p), fl = n.y > 0.7 ? p.y - 0.012 : floorAt(p), c = x => Math.max(1, Math.round(count(x) * q));
    if (material === 'metal') {
      if (!moving) decal(point, n, 'metal', 0.17, 60); glow(p, 0.075, 7, 3.6, 1.3, 0.035, T.star); glow(p, 0.16, 0.7, 0.28, 0.08, 0.04);
      for (let i = c(15); i--;) { cone(v1, n, 0.97).multiplyScalar(rr(2, 11) * (R() < 0.25 ? 1.5 : 1)); v1.y += rr(0, 1.4); spark(p, v1, rr(0.12, 0.62), rr(0.0018, 0.0036), rr(0.6, 1.7), fl + 0.006, R()); }
      cone(v1, n, 0.3).multiplyScalar(0.7); puff(p, v1, O(0.4, 0.4, 0.42, 0.26, 0.03, 0.22, 0.7, 3, -0.2, sun)); if (q > 0.4) flash(v1.copy(p).addScaledVector(n, 0.25), 0xffb870, 0.7, 0.05, 4, -1);
    } else if (material === 'wood') {
      decal(point, n, 'wood', 0.15, 60); spray(p, n, c, 0.62, 0.50, 0.38, 0.25, 0.8, sun, 0.9);
      for (let i = c(9); i--;) chip(p, n, 3.6, 0.0065, rr(1.6, 4), fl, 0.50, 0.33, 0.17, rr(2.4, 5));
    } else if (material === 'dirt' || material === 'sand') {
      const s = material === 'sand', a = s ? 0.52 : 0.27, b = s ? 0.42 : 0.235, d = s ? 0.29 : 0.195; decal(point, n, material, 0.22, 45);
      if (s) spray(p, n, c, 1, a * 1.2, b * 1.2, d * 1.25, 0.65, sun, 1.15); else { spray(p, n, c, 1.2, a * 1.9, b * 1.85, d * 1.8, 0.35, sun, 2); specks(p, n, c(26), 6.5, 0.45, 0.06, 0.05, 0.04, 0.028, sun); }
      for (let i = c(8); i--;) chip(p, n, 3.4, 0.011, rr(1.2, 3), fl, a * 0.8, b * 0.8, d * 0.8);
    } else if (material === 'water') {
      const w = c(1.4); rings.add(1, p.x, p.y, p.z, rr(0.55, 0.85), rr(1.3, 1.8)); if (q > 0.4) for (let i = c(4); i--;) { const a = R() * TAU, d = rr(0.15, 0.6); rings.add(1, p.x + Math.cos(a) * d, p.y, p.z + Math.sin(a) * d, rr(0.07, 0.16), rr(0.5, 0.8), rr(0.12, 0.4)); }
      for (let i = w; i--;) { cone(v1, n, 0.16); jet(p, v1, rr(0.55, 1.0), rr(0.13, 0.2), 0.62, 0.68, 0.74, 0.62, rr(0.3, 0.42), sun); } // column
      for (let i = c(4); i--;) { const a = R() * TAU; v1.set(Math.cos(a) * 0.62, 0.8, Math.sin(a) * 0.62).normalize(); jet(p, v1, rr(0.2, 0.34), 0.14, 0.6, 0.66, 0.72, 0.5, rr(0.2, 0.3), sun); } // crown
      grit(p, n, 2.6, 0.03, 0.17, 0.72, 0.78, 0.84, 0.6, 0.42, sun);
      for (let i = c(26); i--;) { cone(v1, n, 0.55).multiplyScalar(rr(1.2, 4.4)); const P = begin(); P.px = p.x; P.py = p.y; P.pz = p.z; P.vx = v1.x; P.vy = v1.y; P.vz = v1.z; P.life = rr(0.35, 0.8); P.s0 = rr(0.004, 0.011); P.s1 = P.s0 * 0.7; P.r = 0.85; P.g = 0.92; P.b = 1; P.a = 0.9; P.grav = 9.8; P.drag = 0.6; P.tile = T.streak; P.stretch = 0.013; P.sun = sun * 1.6; P.soft = 0.005; P.near = 0.2; P.fadePow = 0.4; emit(); }
      cone(v1, n, 0.4).multiplyScalar(0.7); puff(p, v1, O(0.6, 0.64, 0.68, 0.16, 0.06, 0.42, 0.8, 3, 0.4, sun));
    } else if (material === 'asphalt') {
      const w = 1 - 0.6 * g.damp, b = 0.40 - 0.10 * g.damp; decal(point, n, 'asphalt', 0.34, 60); jet(p, n, rr(0.4, 0.7), 0.17, b, b * 0.97, b * 0.93, 0.8, 0.34, sun, 0.05); specks(p, n, c(14), 6.5, 0.6, 0.11, 0.108, 0.105, 0.012, sun); specks(p, n, c(9), 5, 0.7, 0.42, 0.41, 0.39, 0.008, sun);
      for (let i = c(9); i--;) { const k = R() < 0.45 ? 0.34 : 0.07; chip(p, n, 4, 0.010, rr(1.5, 4), fl, k, k * 0.97, k * 0.92); }
      for (let i = c(5 * w); i--;) { cone(v1, n, 0.7).multiplyScalar(rr(0.6, 2.8)); puff(p, v1, O(b, b * 0.975, b * 0.94, rr(0.26, 0.46) * w, 0.05, rr(0.2, 0.46), rr(0.5, 1.4), 4, 0.1, sun)); }
      if (R() < 0.6) { glow(p, 0.05, 4, 2, 0.7, 0.03, T.star); for (let i = c(4); i--;) { cone(v1, n, 0.95).multiplyScalar(rr(3, 8)); spark(p, v1, rr(0.06, 0.22), 0.0022, 1.1, fl + 0.004); } }
    } else if (material === 'glass') {
      decal(point, n, 'glass', 0.30, 60); glow(p, 0.07, 3, 3.4, 3.8, 0.03, T.star); grit(p, n, 2.2, 0.03, 0.34, 0.6, 0.68, 0.7, 0.45, 0.4, sun);
      for (let i = c(12); i--;) chip(p, n, 2.8, 0.008, rr(1.5, 4), fl, 0.72, 0.82, 0.84, rr(1, 2)); cone(v1, n, 0.3).multiplyScalar(0.8); puff(p, v1, O(0.75, 0.78, 0.8, 0.2, 0.03, 0.24, 0.6, 3, 0.2, sun));
    } else {
      decal(point, n, 'concrete', n.y > 0.9 ? 0.31 : 0.23, 60); spray(p, n, c, 0.95, 0.63, 0.60, 0.55, 0.75, sun);
      for (let i = c(8); i--;) chip(p, n, 3.8, 0.010, rr(1.5, 4), fl, 0.44, 0.42, 0.385);
      if (R() < 0.4) for (let i = c(3); i--;) { cone(v1, n, 0.9).multiplyScalar(rr(3, 7)); spark(p, v1, rr(0.05, 0.16), 0.002, 1, fl); }
    }
  }
  const ip = new THREE.Vector3(), ep = new THREE.Vector3();
  function hitPuff(point, dir) { // cloth dust and lint only
    const n = nn.copy(dir).normalize().negate(), sun = sunAt(point); basis(n); const q = near(point);
    for (let i = Math.max(2, Math.round(count(5) * q)); i--;) { cone(v1, n, 0.75).multiplyScalar(rr(0.4, 1.8)); puff(point, v1, O(0.40, 0.375, 0.32, rr(0.2, 0.36), 0.05, rr(0.17, 0.32), rr(0.35, 0.8), 3.4, 0.15, sun)); }
    for (let i = Math.max(2, Math.round(count(4) * q)); i--;) { cone(v1, n, 0.6).multiplyScalar(rr(0.5, 2)); puff(point, v1, O(0.15, 0.04, 0.03, rr(0.3, 0.48), 0.04, rr(0.08, 0.15), rr(0.25, 0.5), 3.6, 0.9, sun)); }
    grit(point, n, 1.3, 0.04, 0.22, 0.24, 0.23, 0.19, 0.8, 0.4, sun); jet(point, n, 0.3, 0.11, 0.40, 0.375, 0.32, 0.55, 0.28, sun);
  }
  // vapour line of a heavy round
  function trail(from, to) { v3.subVectors(to, from); const d = Math.min(90, v3.length()); v3.normalize(); const n = count(Math.min(26, 6 + d * 0.5)); for (let i = 0; i < n; i++) { const o = O(0.75, 0.78, 0.82, 0.16 * (1 - i / n) + 0.04, 0.02, rr(0.10, 0.2), rr(0.5, 1.1), 2, -0.05, 0.6); o.tile = pick(T.wisp, 4); o.near = 0.6; o.soft = 0.05; v1.set(rr(-0.1, 0.1), rr(0, 0.15), rr(-0.1, 0.1)); puff(v2.copy(from).addScaledVector(v3, 0.6 + d * (i + R()) / n), v1, o); } }
  function rocketTrail(p, d, len) { glow(p, 0.5, 5, 2.2, 0.7, 0.03); const n = small ? 2 : 4; for (let i = 0; i < n; i++) { const s = rr(0.3, 0.55), o = O(s, s * 0.98, s * 0.95, rr(0.5, 0.8), 0.09, rr(0.5, 0.95), rr(0.9, 2), 2.4, -0.12, 0.7); o.glow = i ? 0.15 : 1.4; o.near = 0.6; o.turb = 0.6; v1.copy(d).multiplyScalar(-rr(2, 7)); v1.x += rr(-0.5, 0.5); v1.y += rr(-0.3, 0.5); v1.z += rr(-0.5, 0.5); puff(v2.copy(p).addScaledVector(d, len * i / n), v1, o); } }
  function backblast(p, d) { nn.copy(d); basis(nn); for (let i = count(12); i--;) { cone(v1, nn, 0.4).multiplyScalar(rr(3, 11)); const o = O(0.5, 0.48, 0.45, rr(0.3, 0.6), 0.15, rr(0.7, 1.5), rr(0.6, 1.5), 3.5, -0.1, 0.6); o.near = 0.9; puff(p, v1, o); } }
  // one breath of a standing fire: flames, then dark smoke that leans with the wind. Called a few times a second
  function blaze(p, k = 1, flames = true) {
    if (flames) { const a = 0.75 + 0.25 * Math.sin(time * 13 + p.x); glow(v2.set(p.x, p.y + 0.35 * k, p.z), 2.6 * k, (small ? 0.2 : 0.55) * a, (small ? 0.055 : 0.2) * a, (small ? 0.01 : 0.05) * a, small ? 0.2 : 0.13); }
    if (flames) for (let i = 3; i--;) { const P = begin(), q = R(), an = R() * TAU, w = q * 0.62 * k; P.px = p.x + Math.cos(an) * w; P.py = p.y + 0.02; P.pz = p.z + Math.sin(an) * w; P.vx = -Math.cos(an) * w * 0.5 + rr(-0.15, 0.15); P.vy = rr(1.2, 2.9) * (1.15 - q * 0.75); P.vz = -Math.sin(an) * w * 0.5 + rr(-0.15, 0.15); P.drag = 0.8; P.grav = -1.2; P.life = rr(0.6, 1.1); P.s0 = rr(0.16, 0.34) * k; P.s1 = rr(0.4, 0.95) * (1.2 - q * 0.6) * k; P.grow = 0.4; P.tile = T.fire; P.frames = 16; P.mode = MODE.FIRE; P.glow = small ? rr(0.75, 1.05) : rr(1.1, 1.5); P.r = 0.09; P.g = 0.08; P.b = 0.075; P.a = 0.95; P.sun = 0.6; P.vrot = rr(-0.8, 0.8); P.soft = 0.7; P.near = 2.4; P.fadePow = 0.7; emit(); }
    const d = rr(0.035, 0.08), o = O(d, d * 0.97, d * 0.95, rr(0.4, 0.62), 0.6 * k, rr(3, 4.8) * k, rr(5, 8), 0.35, -0.32, 0.8); o.fadeIn = 0.5; o.glow = rr(0, 0.35); o.soft = 1; o.near = 5; o.turb = 0.8; o.wind = 1.5; o.fadePow = 1.2; v1.set(rr(-0.2, 0.2), rr(1.6, 2.6), rr(-0.2, 0.2)); puff(v2.set(p.x, p.y + 0.9 * k, p.z), v1, o);
    if (flames && R() < 0.5) { v1.set(rr(-0.8, 0.8), rr(2, 5), rr(-0.8, 0.8)); spark(p, v1, rr(0.6, 1.6), rr(0.004, 0.008), 1.2, -9, R()); }
  }
  // a far column of smoke: a puff somewhere along a leaning line, wider with height, so that the column has no gaps
  function plume(p, k) { const y = Math.pow(R(), 0.8) * k * 9, top = y / (k * 9), sn = R() < 0.5 ? 1 : 0, d = rr(0.75, 1.25) * (0.035 + 0.11 * top), lean = 0.2 + 0.3 * Math.abs(Math.sin(p.x * 1.7 + p.z)), w = k * (0.4 + y * 0.045) * rr(0.7, 1.25), o = O(d * (1.05 + 0.5 * sn), d * (1 + 0.14 * sn), d * 0.98, 0.66 * Math.max(0, 1 - top ** 1.6), w, w * 2.2, rr(8, 12), 0.2, -0.05, 0.8); o.fadeIn = 0.3; o.soft = 1; o.near = 2; o.turb = 1; o.wind = 0.6; o.fadePow = 1; v1.set(rr(-0.2, 0.2), rr(0.8, 1.6), rr(-0.2, 0.2)); puff(v2.set(p.x + y * lean + rr(-0.4, 0.4) * k, y + 1, p.z + y * (0.34 - lean * 0.5) + rr(-0.4, 0.4) * k), v1, o); if (y < k) glow(v2.set(p.x, 1.5, p.z), k * 2.4, 0.9, 0.3, 0.07, 0.34); }
  function smokeTrail(p, k = 1, hot = 0) { const d = rr(0.05, 0.1), o = O(d, d, d, rr(0.4, 0.62), 0.2 * k, rr(1.2, 2.3) * k, rr(1.2, 2.4), 1.6, -0.3, 0.7); o.glow = hot; o.near = 0.8; v1.set(rr(-0.4, 0.4), rr(0, 0.6), rr(-0.4, 0.4)); puff(p, v1, o); }
  function sparks(p, n = 10, sp = 7) { nn.copy(UP); basis(nn); const fl = floorAt(p); glow(p, 0.35, 6, 3.6, 1.5, 0.05, T.star); for (let i = count(n); i--;) { cone(v1, UP, 1).multiplyScalar(rr(2, sp)); v1.y -= rr(0, 3); spark(p, v1, rr(0.2, 0.8), rr(0.003, 0.006), 1.3, fl, R()); } }
  // plaster dust shaken from a ceiling
  function dust(p, k = 1) { nn.set(0, -1, 0); basis(nn); for (let i = count(7 * k); i--;) { cone(v1, nn, 0.5).multiplyScalar(rr(0.5, 2.2)); const o = O(0.55, 0.52, 0.47, rr(0.25, 0.45), 0.05, rr(0.3, 0.75), rr(0.9, 2), 1.6, 0.35, 0.4); o.near = 0.5; puff(v2.set(p.x + rr(-0.6, 0.6), p.y - 0.04, p.z + rr(-0.6, 0.6)), v1, o); } grit(p, nn, 1.6, 0.05, 0.4, 0.5, 0.47, 0.42, 0.8, 0.7, 0.4); }
  function sky(p, size, r, g, b, life) { return glow(p, size, r, g, b, life); }
  function shell(pos, vel) { const b = throwBit(shells, pos, vel, 14, floorAt(pos), 0.38); b.shell = true; b.r = 0.0055; b.s.setScalar(1.12); b.w.multiplyScalar(1.4); }
  function explosion(pos) {
    const p = ep.copy(pos), fl = floorAt(p), ground = p.y - fl < 1.6; if (ground) p.y = Math.max(p.y, fl + 0.12); const sun = Math.max(0.35, sunAt(v2.copy(p).setY(p.y + 1.5))); nn.copy(UP); basis(nn); const cl = Math.max(0.22, Math.min(1, (ctx.camera.position.distanceTo(p) - 1) / 8)); // a blast in the face must not blind for longer than a blink
    flash(v1.copy(p).setY(p.y + 0.9), 0xffd0a0, 170 * cl, 0.55, 17, 5); const far = small ? 1 + Math.max(0, Math.min(0.4, (ctx.camera.position.distanceTo(p) - 10) / 25)) : 1; glow(p, (small ? 6 * far : 4.2) * cl, (small ? 1.5 : 0.7) * cl, (small ? 0.75 : 0.32) * cl, (small ? 0.25 : 0.11) * cl, small ? 0.13 : 0.07); glow(p, 1.3, 9, 5, 2, 0.035, T.star); if (ground) rings.add(0, p.x, fl + 0.03, p.z, 7.5, 1.5);
    if (!small) { glow(p, 6.5 * cl, 1.1 * cl, 0.5 * cl, 0.16 * cl, 0.12); glow(v2.set(p.x, p.y + 0.7, p.z), 4 * cl, 1.7 * cl, 0.75 * cl, 0.2 * cl, 0.24); }
    if (small) { glow(p, 7 * far * cl, 0.42 * cl, 0.13 * cl, 0.025, 0.35); glow(v2.set(p.x, p.y + 0.7, p.z), 3.6 * far * cl, 2.6 * cl, 1.25 * cl, 0.38 * cl, 0.26); glow(v2.set(p.x, p.y + 1.1, p.z), 2.4 * far * cl, 1.5 * cl, 0.6 * cl, 0.14 * cl, 0.5); } for (let i = count(small ? 27 : 16); i--;) { cone(v1, UP, 1); const sp = rr(3, 10.5), cool = (sp - 3) / 7.5; v1.multiplyScalar(sp); v1.y = Math.abs(v1.y) * 0.85 + rr(0.2, 2.2); if (small && i % 5 === 0) { v1.multiplyScalar(1.7); v1.y += 2.5; } const P = begin(); P.px = p.x + v1.x * 0.03; P.py = p.y + 0.25 + v1.y * 0.03; P.pz = p.z + v1.z * 0.03; P.vx = v1.x; P.vy = v1.y; P.vz = v1.z; P.drag = 5; P.grav = -2.2; P.life = small ? rr(0.5, 1.05) : rr(0.38, 0.95); P.s0 = rr(0.3, 0.5); P.s1 = small ? rr(1, 2.4) : rr(0.8, 1.7); P.grow = 0.38; P.tile = T.fire; P.frames = 16; P.mode = MODE.FIRE; P.glow = 1.5 - 0.5 * cool + rr(-0.2, 0.15); if (small) { const core = cool < 0.25; P.glow = core ? rr(1.6, 2.1) : rr(0.8, 1.25); P.life = core ? rr(0.25, 0.42) : rr(0.55, 1.1); P.s0 *= far; P.s1 *= far * (core ? 0.8 : 1); } P.r = 0.09; P.g = 0.08; P.b = 0.075; P.a = 1; P.sun = sun; P.vrot = rr(-1.2, 1.2); P.soft = 0.6; P.near = 5; P.fadePow = 0.45; emit(); }
    for (let i = count(24); i--;) { cone(v1, UP, 0.95).multiplyScalar(rr(1, 6.5)); v1.y = Math.abs(v1.y) + rr(0.4, 2.4); const d = rr(0.085, 0.17), o = O(d, d * 0.95, d * 0.9, rr(0.6, 0.88), rr(0.35, 0.6), rr(1.1, 2.1), rr(2.4, 5), 2.1, -0.85, sun); o.fadeIn = rr(0.03, 0.2); o.glow = rr(0, 0.6); o.soft = 0.8; o.near = 4; o.turb = 0.9; o.grow = 0.42; o.fadePow = 1.6; puff(v2.set(p.x + v1.x * 0.08, p.y + 0.3, p.z + v1.z * 0.08), v1, o); }
    for (let i = count(9); i--;) { const h = rr(2.4, 5.2); v1.set(rr(-0.5, 0.5), h, rr(-0.5, 0.5)); const d = rr(0.07, 0.12), o = O(d, d * 0.96, d * 0.93, 0.7, 0.5, rr(1.4, 2.6), rr(4, 6.5), 1.0, -0.35, sun); o.fadeIn = 0.35; o.soft = 0.8; o.near = 5; o.turb = 0.9; o.fadePow = 1.2; puff(v2.set(p.x + rr(-0.3, 0.3), p.y + 0.5, p.z + rr(-0.3, 0.3)), v1, o); }
    if (ground) {
      for (let i = count(7); i--;) { v1.set(rr(-0.9, 0.9), rr(0.3, 1.1), rr(-0.9, 0.9)); const d = rr(0.12, 0.2), o = O(d, d * 0.96, d * 0.92, rr(0.3, 0.5), 0.5, rr(1, 1.9), rr(4, 7), 0.9, -0.05, sun); o.fadeIn = 0.5; o.soft = 0.8; o.near = 4.5; o.turb = 0.5; puff(v2.set(p.x + rr(-0.8, 0.8), fl + 0.4, p.z + rr(-0.8, 0.8)), v1, o); }
      const m = count(30); for (let i = 0; i < m; i++) { const a = (i + R()) / m * TAU, s = rr(7, 13); v1.set(Math.cos(a) * s, rr(0.1, 0.7), Math.sin(a) * s); const o = O(0.40, 0.365, 0.32, rr(0.34, 0.6), 0.35, rr(1.2, 2.3), rr(1.8, 4.2), 2.9, -0.03, sun); o.soft = 0.7; o.near = 1.2; o.fadeIn = 0.16; puff(v2.set(p.x + Math.cos(a) * 0.4, fl + 0.22, p.z + Math.sin(a) * 0.4), v1, o); }
      for (let i = count(11); i--;) { cone(v1, UP, 0.8); jet(v2.set(p.x, fl + 0.05, p.z), v1, rr(2.2, 4.6), rr(0.5, 1), 0.14, 0.12, 0.10, 0.95, rr(0.6, 1.15), sun, 0.3); }
      for (let i = 0; i < 3; i++) grit(v2.set(p.x, fl + 0.5, p.z), UP, rr(4, 7), 0.4, rr(2, 3.2), 0.11, 0.095, 0.08, 1, rr(0.8, 1.3), sun); decal(v2.set(p.x, fl, p.z), UP, 'scorch', 4.2, 120);
    }
    for (let i = count(46); i--;) { cone(v1, UP, 1).multiplyScalar(rr(6, 24)); v1.y = Math.abs(v1.y) * 0.8 + 1; spark(p, v1, rr(0.25, 1.25), rr(0.004, 0.009), rr(0.6, 1.5), fl + 0.01, R()); }
    for (let i = count(38); i--;) { const big = R() < 0.25; chip(v2.set(p.x, p.y + 0.1, p.z), UP, 11, big ? 0.05 : 0.022, rr(3, 7), fl, 0.13, 0.118, 0.10, rr(1, 1.8)); }
    for (let i = count(6); i--;) { cone(v1, UP, 0.9).multiplyScalar(rr(7, 13)); v1.y += 3; for (let k = 0; k < 5; k++) { const f = 1 - k * 0.13, o = O(0.17, 0.16, 0.15, 0.34 - k * 0.05, 0.04, 0.2, rr(0.45, 0.9), 1.1, 6, sun); o.glow = k ? 0.2 : 0.9; o.near = 0.8; o.tile = pick(T.wisp, 4); puff(p, v3.copy(v1).multiplyScalar(f), o); } } // smoking fragments
  }
  // ---- lighting inputs
  const amb = probe(ctx), sunLight = { l: null }, lamps = []; U.uAmbUp.value.fromArray(amb[0]).multiplyScalar(0.6).addScaledVector(v1.fromArray(amb[1]), 0.4); U.uAmbDown.value.fromArray(amb[2]).multiplyScalar(0.5).addScaledVector(v1.fromArray(amb[1]), 0.5);
  function scan() { scanned = true; ctx.scene.traverse(o => { if (o.isDirectionalLight && (!sunLight.l || o.intensity > sunLight.l.intensity)) sunLight.l = o; if ((o.isPointLight || o.isSpotLight) && !lights.some(e => e.l === o)) lamps.push(o); }); if (ctx.world?.sunDirection) U.uSunDir.value.copy(ctx.world.sunDirection).normalize(); else if (sunLight.l) U.uSunDir.value.copy(sunLight.l.position).normalize(); }
  const fogD = new THREE.Vector3(); 
  function env() {
    if (!scanned) scan(); const s = sunLight.l, V = U.uSunCol.value; if (s && s.visible) V.set(s.color.r, s.color.g, s.color.b).multiplyScalar(s.intensity); else V.set(0, 0, 0);
    const f = ctx.scene.fog; if (f) { U.uFogCol.value.copy(f.color); if (f.isFogExp2) fogD.set(f.density, 0, 0); else fogD.set(0, f.near, f.far); } else fogD.set(0, 0, 0); U.uFog.value.copy(fogD);
    let k = 0; const put = l => { if (k >= S.LN || !l.visible) return; const e = l.matrixWorld.elements; U.uLP.value[k].set(e[12], e[13], e[14]); U.uLC.value[k].set(l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity, l.intensity > 0 ? (l.distance || 60) : 0); if (l.isSpotLight) { v1.setFromMatrixPosition(l.target.matrixWorld); v1.x -= e[12]; v1.y -= e[13]; v1.z -= e[14]; v1.normalize(); U.uLD.value[k].set(v1.x, v1.y, v1.z, Math.cos(l.angle)); } else U.uLD.value[k].set(0, 0, 0, -1); k++; };
    put(lights[0].l); put(lights[1].l); for (let i = 0; i < lamps.length; i++) put(lamps[i]); for (; k < S.LN; k++) U.uLC.value[k].w = 0;
  }
  const size = new THREE.Vector2();
  const fx = {
    muzzleFlash, tracer, impact, hitPuff, shell, explosion, trail, rocketTrail, backblast, blaze, plume, smokeTrail, sparks, sky, dust, overlay: S.group, atlas, stats: () => ({ particles: S.count }),
    update(dt) {
      time += dt; dU.value = time; rings.update(dt); U.uTime.value = time; S.update(dt, time); stepBits(chips, dt); stepBits(shells, dt);
      for (const e of lights) { if (e.t < 0) { e.t = 0; continue; } if (e.t >= e.life) { if (e.l.intensity) e.l.intensity = 0; e.pri = -9; continue; } e.t += dt; const k = Math.max(0, 1 - e.t / e.life); e.l.intensity = e.peak * k * k * (e.life > 0.2 ? 0.85 + 0.15 * Math.sin(time * 90) : 1); }
      env();
    },
    // Called by the post pipeline (soft particles, separate pass). Without it the particles draw with the scene and the depth test.
    ground: groundAt, prepare(depth, w, h) { S.setSoft(depth, w, h, ctx.camera); S.write(ctx.camera); },
    clear() { S.clear(); rings.clear(); for (const s of [chips, shells]) { for (let i = 0; i < s.cap; i++) { s.b[i].on = false; s.mesh.setMatrixAt(i, HIDE); } s.mesh.instanceMatrix.needsUpdate = true; } for (let i = 0; i < DN; i++) decals.setMatrixAt(i, HIDE); full = true; for (const a of [decals.instanceMatrix, dInfo, decals.instanceColor]) { a.clearUpdateRanges(); a.needsUpdate = true; } for (const e of lights) { e.t = e.life; e.pri = -9; e.l.intensity = 0; } }
  };
  decals.onAfterRender = () => { full = false; }; // after a clear() the whole buffer is uploaded once
  // Plain rendering path: the scene calls this before it draws the particles.
  fx.auto = true; ctx.scene.onBeforeRender = (r, s, cam) => { if (!fx.auto || cam !== ctx.camera) return; r.getDrawingBufferSize(size); S.setSoft(null, size.x, size.y, cam); S.write(cam); };
  env(); S.write(ctx.camera); return fx;
}
