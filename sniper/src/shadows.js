// Soft dark discs where feet, bodies and drums meet the ground. The sun's shadow map leaves everything in the shade floating without them.
import * as THREE from 'three';
export function createContact(ctx) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, '#000f'); r.addColorStop(0.45, '#0009'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const N = 90, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x000000, transparent: true, depthWrite: false, opacity: 0.62, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), N); m.frustumCulled = false; m.renderOrder = 2; m.name = 'contact'; ctx.scene.add(m);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(0, -1, 0); let n = 0;
  const put = (x, y, z, rx, rz, yaw) => { if (n >= N || rx < 0.03) return; m.setMatrixAt(n++, M.compose(p.set(x, y + 0.022, z), q.setFromAxisAngle(up, yaw), s.set(rx, 1, rz))); };
  function man(e) {
    const j = e.rig?.j; if (!j || e.position.distanceTo(ctx.camera.position) > 45) return;
    if (e.alive) { const y = e.position.y; for (const f of [j.anL, j.anR]) { const k = Math.max(0, 1 - Math.max(0, f.y - y - 0.12) / 0.45); put(f.x, y, f.z, 0.27 * k, 0.27 * k, 0); } put(j.pelvis.x, y, j.pelvis.z, 0.5, 0.5, 0); return; }
    if (e.floor === undefined || (e.fT = (e.fT || 0) - 1) < 0) { e.fT = 12; const h = ctx.physics.raycast(p.copy(j.pelvis).setY(j.pelvis.y + 0.25), down, 8); e.floor = h ? h.point.y : 0; } const k = Math.max(0, 1 - Math.max(0, j.pelvis.y - e.floor - 0.25) / 0.7);
    const dx = j.headC.x - j.anL.x, dz = j.headC.z - j.anL.z; put((j.headC.x + j.pelvis.x) / 2, e.floor, (j.headC.z + j.pelvis.z) / 2, 0.5 * k, 0.8 * k, Math.atan2(dx, dz)); put((j.knL.x + j.knR.x) / 2, e.floor, (j.knL.z + j.knR.z) / 2, 0.42 * k, 0.55 * k, Math.atan2(dx, dz));
  }
  return { update() { n = 0; for (const e of ctx.enemies.list) man(e); for (const a of ctx.squad.list) man(a); for (const d of ctx.drones.drums || []) if (d.live) put(d.pos.x, d.pos.y > 0.3 ? d.pos.y - 0.44 : d.pos.y, d.pos.z, 0.5, 0.5, 0); m.count = n; m.instanceMatrix.needsUpdate = true; } };
}
