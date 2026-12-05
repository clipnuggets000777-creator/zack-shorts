import * as THREE from 'three';
import { glowSprite, smoke, sparks } from './props.js';
import { person } from './world.js';
import { label, noGround, setSky, rng } from './space.js';
import { ruler, arrow, cross, mattress } from './fall.js';
import { slab, balloon, line, puffClouds } from './whale.js';
import { countryside, wind } from './plane.js';
import { cumulus, droplets, drop, shoe, wireCube } from './cloud.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[26.3, 26.6, 26.75, 27.05]];

// =============== helpers ===============
const mk = (ctx, sh = 10, sun = [-6, 12, 9], I = 2.1) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
const pop = (s, w, h, p) => { const k = lerp(1.6, 1, p); s.visible = p > 0; s.scale.set(w * k, h * k, 1); };
const popH = (s, h, p) => pop(s, h * 4, h, p);
const DAY = [0x1f62b8, 0x58a2e8, 0xd6eeff], DUSK = [0x2b2f6e, 0x9a6a9c, 0xffbd86], DARK = [0x07060f, 0x1d1838, 0x57406a];
function sky(ctx, c = DAY, { ground = -60, far = true, sh = 10 } = {}) { const scene = mk(ctx, sh); noGround(scene); setSky(scene, c[0], c[1], c[2], 0x8ab552); if (ground !== null) countryside(scene, ground); if (far) { const R = rng(61); for (let i = 0; i < 11; i++) { const k = cumulus(7 + R() * 8, 5, 2.5, 200 + i, { n: 70 }); k.position.set(-45 + i * 9 + R() * 4, -14 + R() * 24, -30 - R() * 22); scene.add(k); } } return scene; }
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function pose(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [Math.sin(t * 1.8) * 0.014 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); h.root.updateMatrixWorld(true); }
function man(scene, x, y, z, yaw, s = 1.2) { const h = person({ shirt: 0xf2a51f, pants: 0x2c3a5e, scale: s }); h.root.position.set(x, y, z); h.root.rotation.y = yaw; scene.add(h.root); return h; }
// walking cycle, a = stride, ph = phase
const walk = (h, t, ph, a = 0.55) => { const s = Math.sin(ph), c = Math.cos(ph); pose(h, t, { lHip: [-s * a, 0, 0.05], rHip: [s * a, 0, -0.05], lKn: [Math.max(0, c) * a * 1.5, 0, 0], rKn: [Math.max(0, -c) * a * 1.5, 0, 0], lSh: [s * a * 0.9, 0, 0.16], rSh: [-s * a * 0.9, 0, -0.16], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0] }); };
// weightless floating: arms out, legs dangling; k blends from standing
const float = (h, t, k = 1, extra = {}) => { const s = Math.sin(t * 2.6); pose(h, t, { lSh: [-0.2 * k, 0, 0.16 + (1.15 + 0.12 * s) * k], rSh: [-0.2 * k, 0, -0.16 - (1.15 - 0.12 * s) * k], lEl: [-0.25 - 0.4 * k, 0, 0], rEl: [-0.25 - 0.4 * k, 0, 0], lHip: [-0.35 * k, 0, 0.07 + 0.14 * k], rHip: [0.1 * k, 0, -0.07 - 0.16 * k], lKn: [0.7 * k, 0, 0], rKn: [0.35 * k, 0, 0], head: [0.15 * k, 0, 0.05 * s * k], ...extra }); };
const upArrow = (scene, s, color = 0x7fe6ff) => { const a = arrow(color, s); scene.add(a); return a; };
function deck(scene, w = 7, d = 4.5, h = 2, seed = 3, x = 0, y = 0, z = 0) { const k = cumulus(w, d, h, seed, { n: 220 }); k.position.set(x, y, z); scene.add(k); return k; }
function studio(ctx, c = [0x1a2c4c, 0x2f4d7c, 0x6a8ab8], floor = 0x46587a) { const scene = mk(ctx, 10, [-5, 10, 8]); setSky(scene, c[0], c[1], c[2], 0x2a3a52); scene.add(slab(70, 0.4, 70, floor, [0, -0.21, 0], 0.1, { roughness: 1 })); return scene; }

// =============== shots ===============
// 1 hook: walking on top of a cloud
function s1(ctx) {
  const scene = sky(ctx); deck(scene, 9, 5, 2.6, 3); const h = man(scene, 0, -0.05, 0.3, 0.75, 1.25); const c = cam(44);
  return out(scene, c, (t) => { h.root.position.x = lerp(-1.1, 0.25, t / 2.35); walk(h, t, t * 6.2); h.setMouth(0.4); const u = easeOut(range(t, 0, 2.35)); place(c, [lerp(5, 2.6, u), lerp(3.6, 2.2, u), lerp(13, 9.6, u)], [0, lerp(0.7, 1.0, u), 0]); return { bloom: 0.35 }; });
}
// 2 if your weight were zero?!
function s2(ctx) {
  const scene = sky(ctx); deck(scene, 7, 4.5, 2, 5); const sc = slab(2.3, 0.3, 1.8, 0xdfe6ee, [0, 0.1, 0], 0.12, { metalness: 0.4 }); scene.add(sc); scene.add(slab(1.3, 0.18, 0.12, 0x17212e, [0, 0.12, 0.93], 0.05)); const h = man(scene, 0, 0.25, 0, 0, 1.2); const tag = tagAt(scene, '0 KG', 0.85, '#ffd23c', 0, 3.45, 0); const c = cam(44);
  return out(scene, c, (t) => { const k = easeInOut(range(t, 0.2, 1.3)); h.root.position.y = 0.25 + 0.28 * k + 0.04 * Math.sin(t * 4) * k; float(h, t, 0.45 * k); h.setMouth(0.2 + 0.5 * k); popH(tag, 0.85, easeOut(range(t, 0.45, 0.75))); place(c, [lerp(1.2, 0, t / 1.8), 2.0, lerp(9.6, 8.6, t / 1.8)], [0, 1.65, 0]); return { bloom: 0.4 }; });
}
// 3 many think you could
function s3(ctx) {
  const scene = sky(ctx); deck(scene, 10, 4.5, 2.2, 7); const h = man(scene, -1, -0.05, 0.4, Math.PI / 2 - 0.35, 1.25); const tag = tagAt(scene, 'BISA!', 0.75, '#6dff8c', 0, 3.4, 0); const c = cam(44);
  return out(scene, c, (t) => { h.root.position.x = lerp(-1.3, 0.8, t / 1.65); walk(h, t, t * 8, 0.65); h.setMouth(0.5); popH(tag, 0.75, easeOut(range(t, 0.55, 0.8))); place(c, [0.4, 1.7, lerp(9.8, 9, t / 1.65)], [0, 1.4, 0]); return { bloom: 0.35 }; });
}
// 4 no weight, so you would not fall?
function s4(ctx) {
  const scene = sky(ctx); deck(scene, 7, 4.5, 2, 9); const h = man(scene, 0, -0.05, 0.2, -0.15, 1.2); const ar = arrow(0xff3b30, 2.2); ar.rotation.z = Math.PI; ar.position.set(1.35, 2.5, 0.6); ar.set(1.0); scene.add(ar); const x = cross(1.1); x.position.set(1.35, 1.7, 1); scene.add(x); const tag = tagAt(scene, 'nggak jatuh?', 0.62, '#ffffff', 0, 3.5, 0); const c = cam(44);
  return out(scene, c, (t) => { const u = easeOut(range(t, 0.5, 1.0)); pose(h, t, { head: [-0.05, 0.1, 0.1 * u], lSh: [-0.3 * u, 0, 0.16 + 0.55 * u], rSh: [-0.3 * u, 0, -0.16 - 0.55 * u], lEl: [-0.25 - 1.15 * u, 0, 0], rEl: [-0.25 - 1.15 * u, 0, 0] }); h.setMouth(0.25 + 0.2 * Math.abs(Math.sin(t * 8))); ar.visible = t > 0.9; const q = easeOut(range(t, 1.75, 2.0)); x.visible = q > 0; x.scale.setScalar(lerp(2, 1, q)); popH(tag, 0.62, easeOut(range(t, 1.8, 2.05))); place(c, [lerp(-1.6, -0.4, t / 2.8), 1.9, lerp(10.2, 9.2, t / 2.8)], [0.15, 1.55, 0]); return { bloom: 0.35 }; });
}
// 5 the problem: a cloud is not a soft mattress
function s5(ctx) {
  const scene = studio(ctx, [0x2b6fc4, 0x69ade8, 0xd6eefc], 0x7f9fc4); const bed = mattress(3.2, 2.2, 0.6); bed.position.set(0, 0.55, 0); scene.add(bed); for (const x of [-1.4, 1.4]) for (const z of [-0.9, 0.9]) scene.add(slab(0.22, 0.55, 0.22, 0x7a4a2c, [x, 0.27, z], 0.05)); const k = cumulus(3.6, 2.4, 0.9, 15, { n: 110 }); scene.add(k); const x = cross(3.0); x.position.set(0, 2.2, 1.5); scene.add(x); const tag = tagAt(scene, 'BUKAN KASUR', 0.85, '#ff6a5a', 0, 4.6, 0); const c = cam(44);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.9, 1.5)); k.position.set(0, lerp(3.2, 1.65, u) + 0.08 * Math.sin(t * 3), 0); const q = easeOut(range(t, 1.75, 2.0)); x.visible = q > 0; x.scale.setScalar(lerp(2, 1, q)); popH(tag, 0.85, easeOut(range(t, 1.85, 2.1))); const s = shake(t, t > 1.75 && t < 2.3 ? 3 : 0.3, 5); place(c, [lerp(3.5, 1.5, t / 2.7) + s[0] * 3, 3.6 + s[1] * 3, lerp(12, 11, t / 2.7)], [0, 2.0, 0]); return { bloom: 0.35 }; });
}
// 6 only tiny droplets floating
function s6(ctx) {
  const scene = sky(ctx, [0x2a5f9e, 0x78aede, 0xdcefff], { ground: null, far: false }); const dr = droplets(750, [9, 15, 9], 6, 0.075); scene.add(dr); const big = Array.from({ length: 5 }, (_, i) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.34 - i * 0.025, 32, 24), dr.material); b.position.set([-1.2, 1.35, 0.15, -0.9, 1.0][i], [3.9, 2.8, 0.6, -0.4, 5.0][i] - 1.5, [1.5, 0.8, 2.6, 0, -1][i]); scene.add(b); return b; }); const k = cumulus(9, 6, 3, 16, { n: 200 }); scene.add(k); const tag = tagAt(scene, 'tetesan air super kecil', 0.85, '#ffd23c', 0, 4.3, 2); const c = cam(46);
  return out(scene, c, (t) => { dr.update(t); big.forEach((b, i) => { b.position.y += 0; b.scale.setScalar(1 + 0.04 * Math.sin(t * 3 + i)); }); const u = easeInOut(range(t, 0, 1.6)); k.position.set(0, 1 - 9 * u, lerp(3, -6, u)); k.visible = u < 0.9; popH(tag, 0.85, easeOut(range(t, 1.4, 1.7))); place(c, [Math.sin(t * 0.25) * 1.5, 2.2, lerp(22, 10.5, u) - 0.5 * range(t, 1.6, 3.75)], [0, 2.0, 0]); return { dof: { focus: 9.5, aperture: 0.0016, maxblur: 0.008 }, bloom: 0.5 }; });
}
// 7 one cloud of one cubic kilometre
function s7(ctx) {
  const scene = sky(ctx, DAY, { ground: -22, far: false }); const k = cumulus(8.4, 8.4, 6.5, 21, { n: 420 }); k.position.y = 3.4; scene.add(k); const cube = wireCube(9.4, 0xffd23c, 0.12); cube.position.y = 0.6; scene.add(cube); const tag = tagAt(scene, '1 km³', 2.6, '#ffd23c', 0, 9.6, 0); const c = cam(46);
  return out(scene, c, (t) => { const u = easeOut(range(t, 0.35, 1.25)); cube.visible = u > 0; cube.scale.setScalar(lerp(1.6, 1, u)); cube.rotation.y = 0.5 + t * 0.12; k.rotation.y = t * 0.12; popH(tag, 2.6, easeOut(range(t, 1.2, 1.5))); place(c, [lerp(-7, -2, t / 2.55), 9, lerp(33, 30, t / 2.55)], [0, 2.0, 0]); return { bloom: 0.3 }; });
}
// 8 about 500 tonnes of water
function s8(ctx) {
  const scene = sky(ctx, DAY, { ground: -22 }); const water = new THREE.MeshPhysicalMaterial({ color: 0x2f9fe8, transparent: true, opacity: 0.82, roughness: 0.08, clearcoat: 1, emissive: 0x0a3a66, emissiveIntensity: 0.6 }); const k = cumulus(9, 6, 3.5, 22, { n: 220 }); k.position.y = 9.5; scene.add(k); const blob = new THREE.Mesh(new THREE.SphereGeometry(2.7, 48, 32), water); scene.add(blob); const dr = droplets(260, [8, 8, 5], 8, 0.14); scene.add(dr); const tag = tagAt(scene, '± 500 TON', 2.8, '#ffd23c', 0, 13.4, 2); const sub = tagAt(scene, 'air', 1.8, '#ffffff', 0, 11.3, 2); const c = cam(46);
  return out(scene, c, (t) => { dr.update(t); const u = easeInOut(range(t, 0.3, 1.7)); dr.position.y = lerp(8, 3.5, u); dr.scale.setScalar(1 - 0.85 * u); dr.visible = u < 0.95; blob.position.set(0, lerp(7, 3.8, u), 0); blob.scale.set(u * (1 + 0.05 * Math.sin(t * 9)), u * (1 - 0.05 * Math.sin(t * 9)), u); const p = easeOut(range(t, 1.5, 1.8)); popH(tag, 2.8, p); sub.material.opacity = range(t, 1.8, 2.1); place(c, [0, 5.5, lerp(32, 28, t / 2.75)], [0, 4.2, 0]); return { bloom: 0.45 }; });
}
function cubeScene(ctx) { const scene = studio(ctx); const cube = wireCube(2.4, 0xffd23c, 0.045); cube.position.set(0, 1.22, 0); scene.add(cube); const glass = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.38, 2.38), new THREE.MeshPhysicalMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false })); glass.position.y = 1.22; scene.add(glass); const dr = droplets(150, [2.2, 2.2, 2.2], 9, 0.016); dr.position.y = 1.22; scene.add(dr); return { scene, cube, dr }; }
// 9 yet in each cubic metre
function s9(ctx) {
  const { scene, dr } = cubeScene(ctx); const h = man(scene, 2.15, 0, 0.5, -0.5, 1.15); const tag = tagAt(scene, '1 m³', 0.8, '#ffd23c', -0.3, 3.45, 0); const c = cam(44);
  return out(scene, c, (t) => { dr.update(t); pose(h, t, { head: [0.2, -0.45, 0], rSh: [-0.9, 0, -0.5], rEl: [-0.4, 0, 0] }); popH(tag, 0.8, easeOut(range(t, 0.5, 0.8))); place(c, [lerp(-2.2, -0.8, t / 2.15), 2.6, lerp(12, 10.8, t / 2.15)], [0.55, 1.5, 0]); return { bloom: 0.45 }; });
}
// 10 only half a gram
function s10(ctx) {
  const { scene, dr } = cubeScene(ctx); const tag = tagAt(scene, '0,5 gram', 0.95, '#ffd23c', 0, 3.75, 0); const sub = tagAt(scene, 'per meter kubik', 0.5, '#ffffff', 0, 3.02, 0); const d = drop(0.22); scene.add(d); const c = cam(44);
  return out(scene, c, (t) => { dr.update(t); const u = easeInOut(range(t, 0.15, 0.9)); dr.scale.setScalar(1 - 0.8 * u); d.visible = u > 0.4; d.scale.setScalar(0.3 * easeOut(range(t, 0.6, 0.95))); d.position.set(0, 1.25 + 0.05 * Math.sin(t * 5), 0); const p = easeOut(range(t, 0.45, 0.7)); popH(tag, 0.95, p); popH(sub, 0.5, p); place(c, [lerp(0.8, 0.2, t / 1.6), 2.5, lerp(9.6, 8.8, t / 1.6)], [0, 1.95, 0]); return { bloom: 0.6 }; });
}
// 11 about ten drops!
function s11(ctx) {
  const scene = studio(ctx, [0x08243e, 0x145a8c, 0x6fc2e8], 0x1f4a6e); const ds = Array.from({ length: 10 }, (_, i) => { const d = drop(0.46); const x = (i % 5 - 2) * 1.12, y = i < 5 ? 4.1 : 2.2; d.userData = { x, y }; scene.add(d); return d; }); const ns = ds.map((d, i) => tagAt(scene, String(i + 1), 0.45, '#ffffff', d.userData.x, d.userData.y - 0.72, 0.5)); const tag = tagAt(scene, '± 10 TETES', 1.0, '#ffd23c', 0, 6.5, 0); const c = cam(44);
  return out(scene, c, (t) => { ds.forEach((d, i) => { const a = 0.08 + i * 0.13; const u = easeOut(range(t, a, a + 0.2)); d.visible = ns[i].visible = u > 0; d.position.set(d.userData.x, d.userData.y + (1 - u) * 1.6 + 0.04 * Math.sin(t * 5 + i), 0); d.rotation.y = t + i; }); popH(tag, 1.0, easeOut(range(t, 1.45, 1.7))); place(c, [0, 3.9, lerp(18, 16.8, t / 2.55)], [0, 3.5, 0]); return { bloom: 0.55 }; });
}
// 12 but there is a stranger problem
function s12(ctx) {
  const scene = sky(ctx, DARK, { ground: null, far: false }); scene.environmentIntensity = 0.5; deck(scene, 6.5, 4, 2, 31); const h = man(scene, 0, 0.35, 0.2, -0.25, 1.2); const sign = new THREE.Group(); const tri = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 3), new THREE.MeshStandardMaterial({ color: 0xffc21f, emissive: 0xff9a00, emissiveIntensity: 0.8 })); tri.rotation.x = Math.PI / 2; tri.rotation.y = Math.PI; sign.add(tri); scene.add(sign); const ex = tagAt(scene, '!', 1, '#2a1400', 0, 0, 0); const c = cam(44);
  return out(scene, c, (t) => { float(h, t, 0.5); const w = range(t, 0.9, 1.4); h.setMouth(0.15 + 0.35 * w); h.root.position.y = 0.35 + 0.08 * Math.sin(t * 2.2); const q = easeOut(range(t, 1.1, 1.4)); sign.visible = ex.visible = q > 0; sign.scale.setScalar(0.55 * lerp(2, 1, q)); sign.position.set(0, 3.95, 0); ex.position.set(0, 3.86, 0.4); ex.scale.set(2.6, 0.65, 1); const u = easeInOut(t / 2.95); place(c, [lerp(2.4, 0.6, u), lerp(1.4, 1.9, u), lerp(11.5, 9.6, u)], [0, 2.0, 0]); return { bloom: 0.55 }; });
}
function floorShot(ctx) { const scene = studio(ctx, [0x1a2c4c, 0x2f4d7c, 0x6a8ab8], 0x8a6a4a); const R = rng(44); for (let i = -9; i <= 9; i++) scene.add(slab(0.05, 0.02, 16, 0x5a4230, [i * 1.2 + R() * 0.2, 0.01, 0], 0.008)); const f = shoe(); scene.add(f); return { scene, f }; }
const sideArrow = (scene, color, s) => { const a = arrow(color, s); scene.add(a); return a; };
// 13 to walk, your foot needs friction
function s13(ctx) {
  const { scene, f } = floorShot(ctx); const a = sideArrow(scene, 0x6dff8c, 2.6); a.rotation.z = -Math.PI / 2; a.position.set(-2.0, 0.42, 1.5); const tag = tagAt(scene, 'GESEKAN', 1.2, '#6dff8c', 0, 7.0, 1); const sp = sparks(60, { speed: 3.5, spread: 1.6, gravity: -5, life: 0.5, size: 0.11, seed: 45, dir: V(-1, 0.6, 0.4) }); scene.add(sp); const c = cam(44);
  return out(scene, c, (t) => { const ph = (t * 0.85) % 1; const lift = ph < 0.45 ? Math.sin(ph / 0.45 * Math.PI) : 0; f.position.set(ph < 0.45 ? lerp(-0.9, 0.5, ph / 0.45) : lerp(0.5, -0.9, (ph - 0.45) / 0.55), lift * 0.9, 0); f.rotation.z = -lift * 0.18; a.visible = lift === 0 && t > 0.9; a.set(2.2 + 0.2 * Math.sin(t * 14)); sp.position.set(f.position.x - 1.2, 0.1, 0.9); sp.visible = lift === 0; sp.update((ph - 0.45) * 1.1); popH(tag, 1.2, easeOut(range(t, 1.5, 1.8))); place(c, [lerp(3.5, 1.5, t / 3), 4.2, lerp(17, 15.5, t / 3)], [0.2, 2.8, 0]); return { bloom: 0.45 }; });
}
// 14 friction needs a push into the floor
function s14(ctx) {
  const { scene, f } = floorShot(ctx); const down = sideArrow(scene, 0xff5a3c, 3.4); down.rotation.z = Math.PI; down.position.set(2.0, 4.8, 0.9); const a = sideArrow(scene, 0x6dff8c, 2.6); a.rotation.z = -Math.PI / 2; a.position.set(-1.8, 0.42, 1.5); const t1 = tagAt(scene, 'TEKANAN', 1.1, '#ff8a6a', 0, 7.0, 1); const c = cam(44);
  return out(scene, c, (t) => { f.position.set(0, 0, 0); const u = easeOut(range(t, 0.25, 0.9)); down.visible = u > 0; down.set(0.2 + 2.6 * u + 0.15 * Math.sin(t * 12)); a.set(0.4 + 2.3 * easeOut(range(t, 0.8, 1.5))); a.visible = t > 0.8; popH(t1, 1.1, easeOut(range(t, 0.55, 0.85))); const s = shake(t, t > 0.8 && t < 1.2 ? 3 : 0.3, 14); place(c, [lerp(1.5, 0.5, t / 2.3) + s[0] * 4, 4.0 + s[1] * 4, lerp(16.5, 15.5, t / 2.3)], [0.3, 2.8, 0]); return { bloom: 0.45 }; });
}
// 15 without weight that push is gone
function s15(ctx) {
  const { scene, f } = floorShot(ctx); const down = sideArrow(scene, 0xff5a3c, 3.4); down.rotation.z = Math.PI; down.position.set(2.0, 5.6, 0.9); const t1 = tagAt(scene, 'TEKANAN = 0', 1.2, '#ff8a6a', 0, 7.8, 1); const c = cam(44);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.3, 1.5)); f.position.set(0.3 * u, 1.5 * u + 0.08 * Math.sin(t * 4) * u, 0); f.rotation.z = 0.14 * u; down.set(Math.max(0.02, 2.6 * (1 - u))); down.visible = u < 0.92; popH(t1, 1.2, easeOut(range(t, 1.35, 1.65))); place(c, [lerp(0.5, -1.5, t / 2.45), 3.6, lerp(16, 16.8, t / 2.45)], [0.3, 3.3, 0]); return { bloom: 0.45 }; });
}
// 16 and the air still pushes you up
function s16(ctx) {
  const scene = sky(ctx); deck(scene, 7, 4.5, 2, 33, 0, -0.9); const h = man(scene, 0, 0, 0.2, 0, 1.2); const as = [[-1.15, 0], [1.15, 0.15], [-0.65, 0.35], [0.7, 0.5], [0, 0.65]].map(([x, d], i) => { const a = upArrow(scene, 1.25); return { a, x, d, z: i === 4 ? -0.8 : 0.5 }; }); const tag = tagAt(scene, 'udara mendorong', 0.85, '#7fe6ff', 0, 4.0, 0); const c = cam(44);
  return out(scene, c, (t) => { const y = 0.1 + 0.55 * easeInOut(t / 2.65); h.root.position.y = y; float(h, t, 0.85); h.setMouth(0.35); as.forEach(({ a, x, d, z }, i) => { const q = (t * 0.9 + d) % 1; a.visible = t > d * 0.7; a.position.set(x, y - 1.5 + q * 1.1 - (i === 4 ? 0.2 : 0), z); a.set(0.35 + 0.35 * Math.sin(Math.PI * q)); }); popH(tag, 0.85, easeOut(range(t, 1.1, 1.4))); place(c, [lerp(-2, -0.5, t / 2.65), 1.7, lerp(11, 10, t / 2.65)], [0, 1.65, 0]); return { bloom: 0.55 }; });
}
// 17 just like a balloon
function s17(ctx) {
  const scene = sky(ctx); deck(scene, 7, 4.5, 2, 35, 0, -1.2); const h = man(scene, -0.85, 0.2, 0.2, 0.2, 1.1); const b = balloon(0.85, 0xe8453c); scene.add(b); const s = line(V(), V(0, 1, 0), 0.02); scene.add(s); const c = cam(44);
  return out(scene, c, (t) => { const y = 0.2 + t * 0.35; h.root.position.y = y; float(h, t, 0.85, { head: [-0.05, 0.4, 0] }); h.setMouth(0.4); b.position.set(1.05 + 0.08 * Math.sin(t * 3), 2.3 + t * 0.35, 0); s.set(V(b.position.x, b.position.y - 0.95, 0), V(1.15, b.position.y - 2.3, 0)); place(c, [lerp(1, 0.2, t / 1.45), 2.1, lerp(10.4, 9.6, t / 1.45)], [0.1, 1.9, 0]); return { bloom: 0.45 }; });
}
// 18 a force like about 80 grams
function s18(ctx) {
  const scene = sky(ctx); deck(scene, 7, 4.5, 2, 37, 0, -1.2); const h = man(scene, 0, 0.1, 0, 0, 1.15); const a = upArrow(scene, 3.0, 0x7fe6ff); a.position.set(1.35, 0.5, 0.6); const tag = tagAt(scene, '± 80 gram', 0.85, '#ffd23c', 0, 4.15, 0); const sub = tagAt(scene, 'gaya ke atas', 0.5, '#ffffff', 0, 3.5, 0); const c = cam(44);
  return out(scene, c, (t) => { h.root.position.y = 0.1 + 0.18 * t; float(h, t, 0.8); h.setMouth(0.25); a.set(0.2 + 1.5 * easeOut(range(t, 0.2, 1.1))); const p = easeOut(range(t, 1.2, 1.5)); popH(tag, 0.85, p); popH(sub, 0.5, p); place(c, [lerp(-0.8, 0.4, t / 2.9), 2.1, lerp(11, 10, t / 2.9)], [0.15, 2.0, 0]); return { bloom: 0.55 }; });
}
// 19 so slowly you rise!
function s19(ctx) {
  const scene = sky(ctx); deck(scene, 7, 4.5, 2.2, 39); const h = man(scene, 0, 0, 0.3, 0.25, 1.2); const tag = tagAt(scene, 'NAIK!', 0.9, '#ffd23c', 0, 5.0, 0); const pf = Array.from({ length: 14 }, (_, i) => { const g = glowSprite(0xffffff, 0.5); scene.add(g); return g; }); const c = cam(46);
  return out(scene, c, (t) => { const y = 2.1 * easeIn(range(t, 0.1, 2.15)); h.root.position.y = y; float(h, t, range(t, 0, 0.8)); h.setMouth(0.3 + 0.4 * range(t, 0.4, 1)); pf.forEach((g, i) => { const q = range(t, 0.15 + i * 0.03, 1.5 + i * 0.03); const a = i / 14 * 6.3; g.position.set(Math.cos(a) * (0.3 + q * 1.8), 0.1 + q * 0.4, Math.sin(a) * (0.3 + q)); g.material.opacity = q > 0 ? 0.5 * (1 - q) : 0; }); popH(tag, 0.9, easeOut(range(t, 0.85, 1.1))); place(c, [1.4, lerp(1.1, 2.0, t / 2.15), 11.5], [0, lerp(1.7, 2.6, t / 2.15), 0]); return { bloom: 0.5 }; });
}
// 20 in one minute about twenty metres
function s20(ctx) {
  const scene = sky(ctx, DAY, { ground: -60, sh: 22 }); deck(scene, 9, 6, 2.6, 41); const h = man(scene, -1.4, 0, 0.2, 0.2, 1.7); const r = ruler(0, 12, 0xffd23c, 0.16); r.position.set(2.2, 0, 0); scene.add(r); const tag = tagAt(scene, '20 m', 3.2, '#ffd23c', 0, 18.4, 0); const sub = tagAt(scene, 'dalam 1 menit', 1.9, '#ffffff', 0, 15.8, 0); const c = cam(46);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.4, 2.4)); h.root.position.y = 9.2 * u + 0.3; float(h, t, 1); r.set(Math.max(0.03, u)); const n = Math.round(20 * u); popH(tag, 3.2, easeOut(range(t, 1.7, 2.0))); sub.material.opacity = range(t, 0.25, 0.55); place(c, [lerp(2, 0, t / 2.85), 8.5, lerp(31, 33, t / 2.85)], [0, 8.2, 0]); return { bloom: 0.4 }; });
}
// 21 your legs pedal but there is nothing to step on
function s21(ctx) {
  const scene = sky(ctx); const k = deck(scene, 7, 4.5, 2, 43, 0, -3.4); const h = man(scene, 0, 0.3, 0, Math.PI / 2 - 0.55, 1.25); const w = tagAt(scene, 'nggak ada pijakan!', 0.85, '#ffffff', 0, 4.15, 0); const c = cam(44);
  return out(scene, c, (t) => { const ph = t * 13; const s = Math.sin(ph), co = Math.cos(ph); pose(h, t, { lHip: [-0.5 - 0.75 * s, 0, 0.07], rHip: [-0.5 + 0.75 * s, 0, -0.07], lKn: [0.95 + 0.7 * co, 0, 0], rKn: [0.95 - 0.7 * co, 0, 0], lSh: [-0.9 + 1.1 * s, 0, 0.5], rSh: [-0.9 - 1.1 * s, 0, -0.5], lEl: [-0.8, 0, 0], rEl: [-0.8, 0, 0], head: [0.35, 0, 0] }); h.setMouth(0.4 + 0.3 * Math.abs(s)); h.root.position.y = 0.45 + 0.22 * t; popH(w, 0.85, easeOut(range(t, 1.9, 2.2))); place(c, [lerp(1.5, -0.8, t / 3.55), 1.8, lerp(10.4, 9.6, t / 3.55)], [0, 1.9 + 0.12 * t, 0]); return { bloom: 0.45 }; });
}
// 22 so can you walk on a cloud?
function s22(ctx) {
  const scene = sky(ctx, DUSK, { sh: 22 }); deck(scene, 10, 6, 2.8, 45); const h = man(scene, 0, 3, 0, -0.2, 1.5); const q = tagAt(scene, '?', 2.6, '#ffd23c', 2.5, 8, 0); const c = cam(46);
  return out(scene, c, (t) => { h.root.position.y = 2.6 + 0.62 * t; float(h, t, 0.9); h.setMouth(0.3); popH(q, 2.6, easeOut(range(t, 1.6, 1.9))); q.position.y = h.root.position.y + 3.3 + 0.2 * Math.sin(t * 4); const u = easeInOut(t / 3.15); place(c, [lerp(-8, -1.2, u), lerp(7, 4.6, u), lerp(20, 16, u)], [0, lerp(2.6, 4.4, u), 0]); return { bloom: 0.4 }; });
}
// 23 no.
function s23(ctx) {
  const scene = sky(ctx, DUSK, { sh: 22 }); deck(scene, 10, 6, 2.8, 45); const h = man(scene, 0, 4.4, 0, -0.1, 1.5); const x = cross(3.8); x.position.set(0, 5.9, 2.5); scene.add(x); const tag = tagAt(scene, 'TIDAK.', 1.9, '#ff6a5a', 0, 10.2, 1); const c = cam(46);
  return out(scene, c, (t) => { h.root.position.y = 4.4 + 0.2 * t; float(h, t, 0.6, { head: [0.05, 0.25 * Math.sin(t * 14), 0] }); const p = easeOut(range(t, 0.08, 0.3)); x.visible = p > 0; x.scale.setScalar(lerp(2, 1, p)); popH(tag, 1.9, p); const s = shake(t, t > 0.25 && t < 0.7 ? 5 : 0.3, 23); place(c, [s[0] * 6, 5 + s[1] * 6, 17], [0, 5.4, 0]); return { bloom: 0.45 }; });
}
// 24 you drift right past it!
function s24(ctx) {
  const scene = sky(ctx, DUSK, { sh: 22 }); deck(scene, 8, 5, 2.4, 45); const top = cumulus(4.5, 3, 1.6, 47, { n: 120 }); top.position.set(2.9, 9.2, -1.5); scene.add(top); const h = man(scene, 0, 2.5, 0.6, -0.25, 1.4); const tag = tagAt(scene, 'dadah awan!', 1.0, '#ffffff', 0, 0, 1); const w = wind(scene, 30, 48, [7, 14]); const c = cam(46);
  return out(scene, c, (t) => { const y = 2.6 + 2.9 * t; h.root.position.set(-0.2 + 0.15 * Math.sin(t * 2), y, 0.6); const wave = Math.sin(t * 10); float(h, t, 0.75, { rSh: [-0.2, 0, -2.5 - 0.25 * wave], rEl: [-0.4, 0, 0.35 * wave] }); h.setMouth(0.55); w(t, y, 1, 0.5, 0.5); tag.position.set(0, y + 3.6, 1); popH(tag, 1.0, easeOut(range(t, 1.1, 1.4))); place(c, [lerp(1, -1, t / 2.7), y + lerp(3.4, 0.4, easeInOut(t / 2.7)), 17], [0, y + 1.0, 0]); return { bloom: 0.45 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
