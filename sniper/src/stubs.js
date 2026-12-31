import * as THREE from 'three';
export const createWorld = async ctx => {
  const s = ctx.scene; s.background = new THREE.Color(0x6b6f86); s.add(new THREE.HemisphereLight(0xaab8dd, 0x554433, 1.4));
  const sun = new THREE.DirectionalLight(0xffb27a, 3); sun.position.set(-40, 18, -30); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 }); s.add(sun);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(100, 100).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x77736c })); g.receiveShadow = true; s.add(g);
  const cover = []; for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 8 + i * 1.3, h = 0.6 + (i % 3) * 0.7, c = new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r);
    const m = new THREE.Mesh(new THREE.BoxGeometry(3, h * 2, 1.2), new THREE.MeshStandardMaterial({ color: 0x8a857a })); m.position.copy(c); m.rotation.y = a; m.castShadow = m.receiveShadow = true; s.add(m); ctx.physics.addBox({ center: c, half: new THREE.Vector3(1.5, h, 0.6), yaw: a }); cover.push(new THREE.Vector3(c.x + Math.sin(a) * 1.4, 0, c.z + Math.cos(a) * 1.4)); }
  const v = (x, z) => new THREE.Vector3(x, 0, z);
  return { playerSpawn: v(0, 38), playerYaw: 0, enemySpawns: [v(-40, -40), v(0, -42), v(40, -40), v(-42, 0), v(42, 0), v(-20, -42), v(20, -42), v(-42, -20)], coverPoints: cover, ammoCrates: [v(4, 30)], sunDirection: new THREE.Vector3(-0.75, 0.33, -0.56), update() {} };
};
export const createWeapons = async () => ({ state: { name: 'Rifle', mag: 30, magSize: 30, reserve: 180, reloading: false, reloadProgress: 0, ads: 0, spread: 0.02, grenades: 2, index: 0 }, update() {}, reset() {}, refill() {} });
export const createEnemies = async () => ({ list: [], alive: 0, spawn() {}, raycast: () => null, damage: () => false, damageRadius() {}, update() {}, clear() {} });
export const createFx = async () => ({ muzzleFlash() {}, tracer() {}, impact() {}, hitPuff() {}, shell() {}, explosion() {}, update() {}, clear() {} });
export const createPost = async ctx => ({ render() { ctx.renderer.render(ctx.scene, ctx.camera); }, setSize() {} });
export const createAudio = async () => ({ resume() {}, play() {}, loop: () => null, say() {}, update() {}, setVolume() {}, setPaused() {} });
export const createDrones = async ctx => { ctx.boom = () => {}; return { list: [], alive: 0, drums: [], heli: { on: false, alive: false }, spawn() {}, callHeli() {}, refillDrums() {}, update() {}, clear() {}, showAll() {} }; };
export const createWar = async () => ({ burn() {}, update() {}, clear() {}, start() {} });
