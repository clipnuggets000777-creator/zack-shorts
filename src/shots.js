import * as THREE from 'three';
import { glowSprite, sparks, truck } from './props.js';
import { person } from './world.js';
import { label, noGround, setSky, rng, stars } from './space.js';
import { arrow, cross } from './fall.js';
import { slab, line } from './whale.js';
import { crowd } from './crowd.js';
import { hamster, wheel, runner, horde, city, village, bulb, foodPile } from './hamster.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[31.6, 31.95, 32.1, 32.4]];

// =============== helpers ===============
const mk = (ctx, sh = 12, sun = [-6, 12, 10], I = 2.2) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
const popH = (s, h, p) => { const k = lerp(1.6, 1, p); s.visible = p > 0; s.scale.set(h * 4 * k, h * k, 1); };
function studio(ctx, c = [0x2b6fc4, 0x69ade8, 0xd6eefc], floor = 0x8fb768, sh = 12) { const scene = mk(ctx, sh); setSky(scene, c[0], c[1], c[2], floor); scene.add(slab(90, 0.4, 90, floor, [0, -0.21, 0], 0.1, { roughness: 1 })); return scene; }
const BLUE = [0x1a2c4c, 0x2f4d7c, 0x6a8ab8], WARM = [0x6e2f14, 0xc4702a, 0xffd59a];
function night(ctx, sh = 24, I = 0.9) { const scene = mk(ctx, sh, [-8, 14, 12], I); setSky(scene, 0x040a1c, 0x0d1c40, 0x2a3f6e, 0x0b1224); scene.add(stars(500, 7, 0.28)); scene.environmentIntensity = 0.6; scene.add(slab(120, 0.4, 120, 0x1c2a22, [0, -0.21, 0], 0.1, { roughness: 1 })); return scene; }
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function pose(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [Math.sin(t * 1.8) * 0.014, 0, 0]; h.setPose(p); h.root.updateMatrixWorld(true); }
function man(scene, x, y, z, yaw, s = 1.2) { const h = person({ shirt: 0x2f9fe8, pants: 0x2c3a5e, scale: s }); h.root.position.set(x, y, z); h.root.rotation.y = yaw; scene.add(h.root); return h; }
const run = (scene, x, z, yaw, s = 1) => { const r = runner(); r.position.set(x, 0, z); r.rotation.y = yaw; r.scale.setScalar(s); scene.add(r); return r; };
const ham = (scene, x, y, z, yaw, s = 1) => { const h = hamster(); h.position.set(x, y, z); h.rotation.y = yaw; h.scale.setScalar(s); scene.add(h); return h; };
// rows of little hamster wheels with a hamster in each
function farm(scene, n = 117, cols = 9) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x3f9be8, roughness: 0.35, metalness: 0.3 }); const rg = new THREE.TorusGeometry(1.35, 0.1, 8, 36); const rims = new THREE.InstancedMesh(rg, mat, n * 2); rims.frustumCulled = false; scene.add(rims); const o = new THREE.Object3D(); const R = rng(55);
  const at = (i) => ({ x: (i % cols - (cols - 1) / 2) * 3.4 + (Math.floor(i / cols) % 2) * 1.2, z: 3 - Math.floor(i / cols) * 3.6 });
  for (let i = 0; i < n; i++) { const p = at(i); [0.55, -0.55].forEach((dz, k) => { o.position.set(p.x, 1.45, p.z + dz); o.updateMatrix(); rims.setMatrixAt(i * 2 + k, o.matrix); }); }
  const hs = horde(n, (i, t, r) => { const p = at(i); return { x: p.x, y: 0.16 + Math.abs(Math.sin(t * 15 + r[1] * 6)) * 0.14, z: p.z, s: 0.9, roll: Math.sin(t * 15 + r[1] * 6) * 0.07 }; }, 6); scene.add(hs);
  return (t) => hs.update(t);
}

// =============== shots ===============
// 1 hook: one hamster sprinting, then a million behind it
function s1(ctx) {
  const scene = studio(ctx, WARM, 0xc99a66); const r = run(scene, 0, 0, 0.28, 1); const hs = horde(260, (i, t, q) => { const a = (i % 20 - 9.5) * 1.7 + (q[0] - 0.5), row = Math.floor(i / 20); return { x: a, y: Math.abs(Math.sin(t * 9 + q[1] * 6)) * 0.35, z: -4.5 - row * 2.1 + q[2], yaw: -Math.PI / 2 + (q[3] - 0.5) * 0.7, s: 0.9 }; }, 3); scene.add(hs); const tag = tagAt(scene, 'SEJUTA?!', 1.25, '#ffffff', 0, 7.3, 0); const c = cam(44);
  return out(scene, c, (t) => { r.update(t); hs.update(t); const u = easeInOut(range(t, 0.5, 2.0)); hs.setCount(260 * u); popH(tag, 1.25, easeOut(range(t, 0.8, 1.1))); place(c, [lerp(3.5, 1.2, t / 2.9), lerp(2.8, 5.4, u), lerp(10.5, 18, u)], [0, lerp(2.4, 3.2, u), -0.5]); return { bloom: 0.35 }; });
}
// 2 power a whole city?!
function s2(ctx) {
  const scene = night(ctx); const ci = city(scene, { n: 66, w: 30, depth: 20, z0: -3 }); const r = run(scene, 0, 8, 0.25, 0.8); const q = tagAt(scene, '?!', 3, '#ffd23c', 4.2, 13.5, 0); const c = cam(46);
  return out(scene, c, (t) => { r.update(t); ci.set(easeIn(range(t, 0.15, 1.25))); popH(q, 3, easeOut(range(t, 1.15, 1.4))); place(c, [lerp(3, 0, t / 1.8), lerp(8, 9.5, t / 1.8), lerp(29, 33, t / 1.8)], [0, 3.5, 0]); return { bloom: 0.65 }; });
}
// 3 many think it can
function s3(ctx) {
  const scene = studio(ctx); const r = run(scene, -0.9, -0.3, 0.35, 0.8); const h = man(scene, 1.65, 0, 0.9, -0.45, 1.5); const tag = tagAt(scene, 'BISA!', 0.9, '#6dff8c', 0.4, 5.1, 0); const c = cam(44);
  return out(scene, c, (t) => { r.update(t); const u = easeOut(range(t, 0.15, 0.7)); pose(h, t, { head: [0.1, -0.35, 0], rSh: [-1.25 * u, 0, -0.55 * u - 0.16], rEl: [-0.25 - 0.2 * u, 0, 0], lSh: [-0.35 * u, 0, 0.5 * u + 0.16], lEl: [-0.25 - 1.5 * u, 0, 0] }); h.setMouth(0.3 + 0.25 * Math.abs(Math.sin(t * 9))); popH(tag, 0.9, easeOut(range(t, 0.7, 0.95))); place(c, [lerp(0.8, 0.2, t / 1.7), 3.0, lerp(14, 13, t / 1.7)], [0.25, 2.5, 0]); return { bloom: 0.35 }; });
}
// 4 it is a million after all!
function s4(ctx) {
  const scene = studio(ctx, WARM, 0xc99a66, 24); const up = farm(scene); const tag = tagAt(scene, '1.000.000', 3, '#ffffff', 0, 13.6, -6); const c = cam(46);
  return out(scene, c, (t) => { up(t); popH(tag, 3, easeOut(range(t, 0.45, 0.75))); const u = easeOut(t / 1.9); place(c, [lerp(5, 1, u), lerp(7, 17, u), lerp(16, 30, u)], [0, lerp(2.5, 3.5, u), -8]); return { bloom: 0.35 }; });
}
// meter: a dark panel with a big readout
function meter(scene, text, x, y, z, w, color = '#6dff8c') { scene.add(slab(w, w * 0.42, 0.5, 0x151d2c, [x, y, z], 0.2, { metalness: 0.4, roughness: 0.35 })); return tagAt(scene, text, w * 0.25, color, x, y, z + 0.5); }
// 5 one running hamster makes about half a watt
function s5(ctx) {
  const scene = studio(ctx, BLUE, 0x46587a); const r = run(scene, -0.2, 0, 0.18, 1); const l = line(V(1.1, 0.2, -0.6), V(2.1, 4.9, -0.4), 0.07, 0x222831); scene.add(l); const m = meter(scene, '± 0,5 W', 0.9, 6.0, -0.4, 4.6); const sub = tagAt(scene, '1 hamster', 0.8, '#ffffff', -0.6, 7.9, 0); const sp = Array.from({ length: 5 }, () => { const g = glowSprite(0x6dff8c, 0.45); scene.add(g); return g; }); const c = cam(44);
  return out(scene, c, (t) => { r.update(t); sp.forEach((g, i) => { const q = (t * 0.8 + i / 5) % 1; g.position.set(lerp(1.1, 2.1, q), lerp(0.2, 4.9, q), -0.3); g.visible = t > 0.9; }); m.material.opacity = range(t, 1.9, 2.2); sub.material.opacity = range(t, 0.2, 0.5); const u = easeInOut(t / 3.95); place(c, [lerp(5, 0.8, u), lerp(3.4, 4.4, u), lerp(13.5, 18.5, u)], [0.2, lerp(2.0, 3.0, u), 0]); return { bloom: 0.5 }; });
}
function bedroom(ctx) { const scene = mk(ctx, 10, [-5, 9, 8], 0.55); setSky(scene, 0x0a0e1c, 0x141b30, 0x222c48, 0x10141f); scene.environmentIntensity = 0.4; scene.add(slab(30, 0.4, 30, 0x4a3a30, [0, -0.21, 0], 0.05)); scene.add(slab(30, 18, 0.4, 0x34405e, [0, 8, -3.2], 0.05)); scene.add(slab(3.2, 0.55, 1.9, 0x7a4a2c, [-1.4, 0.55, -1.6], 0.15)); scene.add(slab(3.0, 0.4, 1.8, 0xdfe6f2, [-1.4, 0.98, -1.55], 0.2)); scene.add(slab(0.8, 0.28, 1.4, 0xffffff, [-2.45, 1.26, -1.55], 0.13)); scene.add(slab(2.9, 3, 0.1, 0x0b1328, [1.7, 3.4, -2.95], 0.02)); for (const x of [0.22, 1.7, 3.18]) scene.add(slab(0.12, 3.1, 0.14, 0xc9d2e4, [x, 3.4, -2.9], 0.02)); const moon = glowSprite(0xcfe0ff, 1.2); moon.position.set(2.4, 4.3, -2.8); scene.add(moon); return scene; }
// 6 not even enough for a bedroom lamp
function s6(ctx) {
  const scene = bedroom(ctx); const b = bulb(0.75); b.position.set(0, 4.2, 0); scene.add(b); const cord = line(V(0, 3.45 + 1.7, 0), V(0, 12, 0), 0.04, 0x15181f); scene.add(cord); const pl = new THREE.PointLight(0xffb54a, 0, 14); pl.position.set(0, 4.4, 0.8); scene.add(pl); const x = cross(2.3); x.position.set(0, 4.35, 1.2); scene.add(x); const tag = tagAt(scene, 'nggak cukup!', 0.75, '#ff6a5a', 0, 6.6, 0.5); const c = cam(44);
  return out(scene, c, (t) => { const f = t < 1.5 ? Math.max(0, Math.sin(t * 23) * Math.sin(t * 7.3)) * 0.22 : 0.015; b.set(f); pl.intensity = f * 28; const p = easeOut(range(t, 1.55, 1.8)); x.visible = p > 0; x.scale.setScalar(lerp(2, 1, p)); popH(tag, 0.75, p); place(c, [lerp(1.2, 0.2, t / 2.5), 3.6, lerp(13, 11.8, t / 2.5)], [0, 3.0, 0]); return { bloom: 0.6 }; });
}
// 7 a million running together: 500 kW
function s7(ctx) {
  const scene = studio(ctx, BLUE, 0x46587a, 24); const up = farm(scene); const m = meter(scene, '500 kW', 0, 12.8, -4, 11, '#ffd23c'); const sub = tagAt(scene, '1 juta hamster', 1.7, '#ffffff', 0, 17.2, -4); const c = cam(46);
  return out(scene, c, (t) => { up(t); sub.material.opacity = range(t, 0.15, 0.45); m.visible = t > 2.3; m.scale.setScalar(1); popH(m, 2.75, easeOut(range(t, 2.35, 2.65))); const u = easeInOut(t / 4.2); place(c, [lerp(-12, -1, u), lerp(11, 15, u), lerp(24, 31, u)], [0, lerp(4, 6, u), -6]); return { bloom: 0.45 }; });
}
// 8 sounds big!
function s8(ctx) {
  const scene = studio(ctx, WARM, 0xc99a66); const h = ham(scene, 0, 0, 0.5, -Math.PI / 2 + 0.2, 2.0); const tag = tagAt(scene, 'BESAR!', 1.5, '#ffffff', 0, 5.9, 0); const sp = sparks(170, { speed: 9, spread: 3, gravity: -6, life: 1.4, size: 0.17, seed: 81, dir: V(0, 1, 0.2), color: [1, 0.85, 0.3] }); sp.position.set(0, 2.4, -1); scene.add(sp); const c = cam(44);
  return out(scene, c, (t) => { const j = Math.abs(Math.sin(t * 6.5)); h.position.y = j * 0.55; h.mouth(0.8); h.cheeks(0.2); sp.update(t - 0.15); popH(tag, 1.5, easeOut(range(t, 0.5, 0.75))); place(c, [lerp(-1, 0, t / 2.1), 3.0, lerp(14, 12.4, t / 2.1)], [0, 2.25, 0]); return { bloom: 0.55 }; });
}
// 9 only enough for about 2,700 Indonesians
function s9(ctx) {
  const scene = night(ctx, 16, 1.1); village(scene); const cr = crowd(46, (i, t, r) => ({ x: (i % 12 - 5.5) * 0.85 + (r[0] - 0.5) * 0.4, y: 0, z: 3.6 + Math.floor(i / 12) * 0.9 + r[1] * 0.3, yaw: (r[2] - 0.5) * 0.8, s: 0.55 }), 9); scene.add(cr); const tag = tagAt(scene, '± 2.700', 2.2, '#ffd23c', 0, 9.8, -2); const sub = tagAt(scene, 'orang saja', 1.2, '#ffffff', 0, 8.0, -2); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); const p = easeOut(range(t, 1.7, 2.0)); popH(tag, 2.2, p); sub.material.opacity = range(t, 2.9, 3.2); const u = easeInOut(t / 4.85); place(c, [lerp(-8, 3, u), lerp(8, 11, u), lerp(21, 25, u)], [0, 1.6, -2]); return { bloom: 0.6 }; });
}
// 10 for a city of one million people
function s10(ctx) {
  const scene = night(ctx); const ci = city(scene, { n: 90, w: 42, depth: 28, z0: -2, seed: 19, hMax: 13 }); const tag = tagAt(scene, 'KOTA 1 JUTA ORANG', 3.4, '#ffffff', 0, 18, -4); const c = cam(46);
  return out(scene, c, (t) => { ci.set(0.04); popH(tag, 3.4, easeOut(range(t, 0.75, 1.05))); place(c, [lerp(-7, -2, t / 2.1), lerp(13, 15, t / 2.1), lerp(34, 31, t / 2.1)], [0, 7, -5]); return { bloom: 0.5 }; });
}
// 11 you need about 360 million hamsters
function s11(ctx) {
  const scene = night(ctx, 24, 2.0); const ci = city(scene, { n: 70, w: 38, depth: 20, z0: -9, seed: 19, hMax: 13 }); const hs = horde(2600, (i, t, r) => { const u = (i % 65) / 64, row = Math.floor(i / 65); const front = -8 + t * 5.2; const z = front - row * 0.55 + (r[1] - 0.5) * 0.8; const hump = Math.max(0, 1 - Math.abs(row - 7) / 9) * 2.6 * smooth(range(t, 0.2, 2)); return { x: (u - 0.5) * 32 + (r[0] - 0.5), y: hump * r[2] + Math.abs(Math.sin(t * 10 + r[3] * 6)) * 0.35, z, yaw: -Math.PI / 2 + (r[3] - 0.5), s: 0.65 }; }, 11); scene.add(hs); const tag = tagAt(scene, '360 JUTA', 3, '#ffd23c', 0, 15.5, 0); const sub = tagAt(scene, 'hamster!', 1.8, '#ffffff', 0, 12.9, 0); const c = cam(46);
  return out(scene, c, (t) => { ci.set(range(t, 2.2, 3.6)); hs.update(t); const p = easeOut(range(t, 1.9, 2.2)); popH(tag, 3, p); popH(sub, 1.8, p); const s = shake(t, 0.4 + 2 * range(t, 0.5, 3), 11); place(c, [lerp(6, 1, t / 4) + s[0] * 8, lerp(10, 13, t / 4) + s[1] * 8, lerp(30, 33, t / 4)], [0, 5.5, 0]); return { bloom: 0.55 }; });
}
// 12 but there is a much bigger problem
function s12(ctx) {
  const scene = studio(ctx, [0x07060f, 0x1d1226, 0x6a2f38], 0x241a22); scene.environmentIntensity = 0.55; const h = ham(scene, 0, 0, 0, -Math.PI / 2 + 0.25, 2.0); const sign = new THREE.Group(); const tri = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 3), new THREE.MeshStandardMaterial({ color: 0xffc21f, emissive: 0xff9a00, emissiveIntensity: 0.8 })); tri.rotation.x = Math.PI / 2; tri.rotation.y = Math.PI; sign.add(tri); scene.add(sign); const ex = tagAt(scene, '!', 1, '#2a1400', 0, 0, 0); const c = cam(44);
  return out(scene, c, (t) => { const w = range(t, 1.0, 1.5); h.mouth(0.5 * w); h.position.x = Math.sin(t * 38) * 0.03 * range(t, 1.8, 3); const q = easeOut(range(t, 1.2, 1.5)); sign.visible = ex.visible = q > 0; sign.scale.setScalar(0.95 * lerp(2, 1, q)); sign.position.set(0, 5.0, 0); ex.position.set(0, 4.85, 0.5); ex.scale.set(4.4, 1.1, 1); const u = easeInOut(t / 3.65); place(c, [lerp(3, 0.8, u), lerp(2.2, 2.9, u), lerp(16, 12.6, u)], [0, 2.15, 0]); return { bloom: 0.55 }; });
}
function seed(scene, x, y, z, s = 1) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ color: 0x5a4a3a, roughness: 0.55 })); m.scale.set(0.34 * s, 0.17 * s, 0.14 * s); m.position.set(x, y, z); m.castShadow = true; scene.add(m); return m; }
// 13 hamsters have to eat
function s13(ctx) {
  const scene = studio(ctx, WARM, 0xc99a66); const h = ham(scene, -0.15, 0, 0, -0.65, 2.0); const sd = seed(scene, 0, 0, 0, 1.7); const pl = foodPile(1.5, 0.8, 160, 31); pl.position.set(2.0, 0, 1.4); scene.add(pl); const tag = tagAt(scene, 'nyam nyam', 0.75, '#ffffff', 0, 4.5, 0); const c = cam(44);
  return out(scene, c, (t) => { const q = Math.abs(Math.sin(t * 15)); h.cheeks(0.35 + 0.5 * range(t, 0, 1.4)); h.mouth(0.25 + 0.45 * q); h.updateMatrixWorld(true); const m = h.head.localToWorld(V(0.82, -0.28 + 0.03 * q, 0)); sd.position.copy(m); sd.rotation.y = -0.65 + Math.PI / 2; popH(tag, 0.75, easeOut(range(t, 0.45, 0.7))); place(c, [lerp(3.4, 2.6, t / 1.5), 3.0, lerp(10.8, 10, t / 1.5)], [0.35, 1.5, 0]); return { dof: { focus: 10, aperture: 0.0008, maxblur: 0.005 }, bloom: 0.35 }; });
}
// 14 about ten grams a day
function s14(ctx) {
  const scene = studio(ctx, BLUE, 0x46587a); scene.add(slab(4.2, 0.9, 3, 0xdfe6ee, [0, 0.45, 0], 0.25, { metalness: 0.35, roughness: 0.35 })); scene.add(slab(3.4, 0.18, 2.4, 0xaab5c4, [0, 1.0, 0], 0.08, { metalness: 0.7, roughness: 0.25 })); scene.add(slab(1.8, 0.45, 0.08, 0x0e1624, [0, 0.45, 1.52], 0.04)); const rd = tagAt(scene, '10 g', 0.42, '#6dff8c', 0, 0.45, 1.65); const pl = foodPile(1.35, 1.1, 190, 33); pl.position.y = 1.09; scene.add(pl); const tag = tagAt(scene, '± 10 gram', 0.95, '#ffd23c', 0, 4.7, 0); const sub = tagAt(scene, 'sehari', 0.62, '#ffffff', 0, 3.8, 0); const c = cam(44);
  return out(scene, c, (t) => { pl.set(easeOut(range(t, 0.05, 1.0))); rd.material.opacity = range(t, 0.7, 0.9); const p = easeOut(range(t, 0.75, 1.0)); popH(tag, 0.95, p); popH(sub, 0.62, p); place(c, [lerp(2.4, 0.8, t / 1.95), 4.4, lerp(12.5, 11.5, t / 1.95)], [0, 1.35, 0]); return { bloom: 0.45 }; });
}
// 15 times 360 million
function s15(ctx) {
  const scene = studio(ctx, BLUE, 0x46587a, 20); const hs = horde(420, (i, t, r) => ({ x: (i % 21 - 10) * 1.35 + (r[0] - 0.5) * 0.5, y: Math.abs(Math.sin(t * 7 + r[1] * 6)) * 0.2, z: 3 - Math.floor(i / 21) * 1.5, yaw: -Math.PI / 2 + (r[2] - 0.5) * 0.6, s: 0.75 }), 15); scene.add(hs); const a = tagAt(scene, '10 gram', 2.0, '#ffffff', 0, 13.2, -3); const b = tagAt(scene, '× 360 juta', 2.7, '#ffd23c', 0, 10.4, -3); const c = cam(46);
  return out(scene, c, (t) => { hs.update(t); hs.setCount(420 * easeOut(range(t, 0.1, 1.5))); a.material.opacity = range(t, 0.1, 0.3); popH(b, 2.7, easeOut(range(t, 0.45, 0.7))); place(c, [0, lerp(8, 11, t / 2.05), lerp(21, 27, t / 2.05)], [0, 5.5, -4]); return { bloom: 0.4 }; });
}
function lorry(scene, x, z, yaw, s = 1) { const g = new THREE.Group(); const t = truck(0xe2573b); g.add(t); const f = foodPile(1.3, 1.1, 130, 40); f.position.set(-1.3, 1.25, 0); g.add(f); g.position.set(x, 0, z); g.rotation.y = yaw; g.scale.setScalar(s); scene.add(g); return g; }
// 16 3,600 tonnes of food
function s16(ctx) {
  const scene = studio(ctx, WARM, 0xb98a58, 24); const pl = foodPile(11, 9, 5200, 16); pl.position.z = -4; scene.add(pl); const ls = [lorry(scene, -4.2, 6.5, 0.15), lorry(scene, 4.4, 7.6, Math.PI - 0.2)]; const h = man(scene, 0.2, 0, 7.8, 0.1, 0.9); const tag = tagAt(scene, '3.600 TON', 3.0, '#ffffff', 0, 13.7, -2); const sub = tagAt(scene, 'makanan', 1.6, '#ffffff', 0, 11.3, -2); const c = cam(46);
  return out(scene, c, (t) => { pl.set(easeOut(range(t, 0.05, 1.9))); pose(h, t, { head: [-0.35, 0, 0] }); const p = easeOut(range(t, 1.25, 1.55)); popH(tag, 3.1, p); popH(sub, 1.6, p); place(c, [lerp(-6, 0, t / 3), lerp(7, 10, t / 3), lerp(27, 31, t / 3)], [0, 3.7, 0]); return { bloom: 0.35 }; });
}
// 17 every single day!
function s17(ctx) {
  const scene = studio(ctx, WARM, 0x8a7a68, 24); const pl = foodPile(8, 6.5, 2600, 17); pl.position.set(0, 0, -11); scene.add(pl); scene.add(slab(60, 0.05, 5, 0x4a4e57, [0, 0.03, 3], 0.01)); const ls = Array.from({ length: 7 }, (_, i) => lorry(scene, 0, 3, 0, 1)); const days = [1, 2, 3].map(n => tagAt(scene, `HARI ${n}`, 1.2, '#ffffff', (n - 2) * 4.6, 11.3, 0)); const tag = tagAt(scene, 'SETIAP HARI!', 2.6, '#ffffff', 0, 14.1, 0); const c = cam(46);
  return out(scene, c, (t) => { ls.forEach((l, i) => { l.position.x = -22 + ((i * 6.6 + t * 9) % 46); }); days.forEach((d, i) => popH(d, 1.2, easeOut(range(t, 0.1 + i * 0.28, 0.3 + i * 0.28)))); popH(tag, 2.6, easeOut(range(t, 0.95, 1.2))); const s = shake(t, t > 0.95 && t < 1.4 ? 3 : 0.3, 17); place(c, [s[0] * 6, 9 + s[1] * 6, 30], [0, 4.2, 0]); return { bloom: 0.35 }; });
}
// 18 the food holds more than ten times the energy they make
function s18(ctx) {
  const scene = studio(ctx, BLUE, 0x46587a); const bar = (x, color) => { const b = slab(2.4, 1, 1.8, color, [x, 0, 0], 0.15, { emissive: color, emissiveIntensity: 0.3 }); scene.add(b); return b; }; const a = bar(-2, 0xf08a2c), b = bar(2, 0x3fb6ff);
  const na = tagAt(scene, 'makanan', 0.95, '#ffbf6a', -2.1, 0, 1.2), nb = tagAt(scene, 'listrik', 0.95, '#8fd8ff', 2.1, 0, 1.2); const big = tagAt(scene, '10× lebih!', 1.6, '#ffd23c', 0.4, 12.4, 0); const pl = foodPile(1.2, 0.9, 150, 44); scene.add(pl); const bl = bulb(0.6); scene.add(bl); const c = cam(46);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.3, 2.4)), v = easeOut(range(t, 2.5, 3.1)); const ha = 0.1 + 7.6 * u, hb = 0.1 + 0.68 * v; a.scale.y = ha; a.position.y = ha / 2; b.scale.y = hb; b.position.y = hb / 2; pl.position.set(-2, ha, 0); bl.position.set(2, hb + 0.65, 0); bl.visible = t > 2.4; bl.set(0.5 * v); na.position.y = ha + 1.8; nb.position.y = hb + 2.6; nb.visible = t > 2.5; popH(big, 1.6, easeOut(range(t, 3.2, 3.5))); const w = easeInOut(t / 4.8); place(c, [lerp(-5, 0, w), lerp(5, 7, w), lerp(24, 26, w)], [0, 5.4, 0]); return { bloom: 0.55 }; });
}
// 19 and they only run when they feel like it
function s19(ctx) {
  const scene = studio(ctx, WARM, 0xc99a66); const r = run(scene, -2.3, -1.6, 0.35, 0.75); const a = ham(scene, 1.7, 0, 0.2, -Math.PI / 2 - 0.35, 1.25), b = ham(scene, -1.1, 0, 3.0, -0.4, 1.15), d = ham(scene, 2.4, 0, -2.8, -2.2, 1.1); const tag = tagAt(scene, 'males ah…', 0.95, '#ffffff', 0.4, 6.4, 0); const c = cam(44);
  return out(scene, c, (t) => { const stop = range(t, 1.2, 2.0); r.update(t - 0.4 * t * stop, 1 - stop); a.sleep(0.45); a.eyes(t > 1.6); a.mouth(t > 1.4 && t < 2.3 ? Math.sin(Math.PI * range(t, 1.4, 2.3)) : 0); b.cheeks(0.5 + 0.2 * Math.sin(t * 13)); b.mouth(0.2 + 0.3 * Math.abs(Math.sin(t * 13))); d.sleep(1); d.eyes(true); popH(tag, 0.95, easeOut(range(t, 1.5, 1.75))); place(c, [lerp(2.5, 0.8, t / 3.05), 5.2, lerp(15.5, 14.2, t / 3.05)], [0, 2.2, 0]); return { bloom: 0.35 }; });
}
function dozer(scene, x, z, s) { const h = ham(scene, x, 0, z, -0.9, s); h.sleep(1); h.eyes(true); const zs = [0, 1, 2].map(i => tagAt(scene, 'z', 0.5 + i * 0.2, '#ffffff', 0, 0, 0)); return (t) => { h.updateMatrixWorld(true); const p = h.head.getWorldPosition(new THREE.Vector3()); h.scale.y = s * (1 + 0.035 * Math.sin(t * 4)); zs.forEach((z, i) => { const q = (t * 0.55 + i / 3) % 1; z.position.set(p.x + 0.8 + q * 1.4, p.y + 0.8 + q * 2.6, p.z + 0.5); z.material.opacity = Math.sin(Math.PI * q); }); }; }
// 20 if the hamsters get sleepy
function s20(ctx) {
  const scene = night(ctx, 14, 1.9); const up = dozer(scene, -0.4, 0, 2.0); const cushion = slab(5, 0.5, 3.6, 0x8a5ad0, [0, -0.12, 0], 0.25); scene.add(cushion); const c = cam(44);
  return out(scene, c, (t) => { up(t + 0.4); place(c, [lerp(2.6, 1.8, t / 1.55), 3.6, lerp(12.6, 11.4, t / 1.55)], [0.2, 2.3, 0]); return { bloom: 0.5 }; });
}
// 21 your city goes dark
function s21(ctx) {
  const scene = night(ctx); const ci = city(scene, { n: 80, w: 36, depth: 24, z0: -2, seed: 19, hMax: 13 }); const tag = tagAt(scene, 'GELAP.', 3.2, '#ffffff', 0, 17.5, -3); const c = cam(46);
  return out(scene, c, (t) => { ci.set(1 - easeIn(range(t, 0.1, 0.95))); popH(tag, 3.2, easeOut(range(t, 0.8, 1.05))); place(c, [lerp(3, 1, t / 1.7), 13, lerp(30, 33, t / 1.7)], [0, 7, -5]); return { bloom: 0.65 }; });
}
// 22 so can a million hamsters power a city?
function s22(ctx) {
  const scene = night(ctx, 24, 1.7); const ci = city(scene, { n: 66, w: 32, depth: 18, z0: -6 }); const r = run(scene, -0.4, 7, 0.3, 1.1); const q = tagAt(scene, '?', 3.4, '#ffd23c', 4, 11.5, 2); const c = cam(46);
  return out(scene, c, (t) => { r.update(t, 1, 3); ci.set(0.45 + 0.35 * Math.sin(t * 3.1) * Math.sin(t * 1.3)); popH(q, 3.4, easeOut(range(t, 2.6, 2.9))); q.position.y = 11.5 + 0.3 * Math.sin(t * 4); const u = easeInOut(t / 3.9); place(c, [lerp(-9, 1, u), lerp(10, 7, u), lerp(30, 26, u)], [0, 3.3, 0]); return { bloom: 0.65 }; });
}
// 23 nope
function s23(ctx) {
  const scene = night(ctx, 14, 1.9); const h = ham(scene, 0, 0, 0, -Math.PI / 2, 2.0); const x = cross(1.9); x.position.set(0, 4.85, 1); scene.add(x); const tag = tagAt(scene, 'NGGAK.', 1.3, '#ff6a5a', 0, 6.7, 0); const c = cam(44);
  return out(scene, c, (t) => { h.rotation.y = -Math.PI / 2 + 0.45 * Math.sin(t * 22); const p = easeOut(range(t, 0.06, 0.28)); x.visible = p > 0; x.scale.setScalar(lerp(2, 1, p)); popH(tag, 1.4, p); const s = shake(t, t > 0.2 && t < 0.6 ? 5 : 0.3, 23); place(c, [s[0] * 4, 3 + s[1] * 4, 13.5], [0, 2.15, 0]); return { bloom: 0.5 }; });
}
// 24 just one village
function s24(ctx) {
  const scene = night(ctx, 16, 1.1); village(scene); const r = run(scene, 0, 6.4, 0.25, 0.8); const tag = tagAt(scene, 'cuma 1 desa', 1.7, '#ffd23c', 0, 8.6, -2); const c = cam(46);
  return out(scene, c, (t) => { r.update(t); popH(tag, 1.7, easeOut(range(t, 0.15, 0.4))); place(c, [lerp(-2, 0, t / 1.25), 8.5, lerp(25, 23, t / 1.25)], [0, 2.0, 0]); return { bloom: 0.6 }; });
}
// 25 and only if they feel like it!
function s25(ctx) {
  const scene = night(ctx, 16, 1.5); const vi = village(scene); const r = run(scene, 0, 6.4, 0.25, 1.0); const h = r.h; const zs = [0, 1, 2].map(i => tagAt(scene, 'z', 0.6 + i * 0.2, '#ffffff', 0, 0, 0)); const tag = tagAt(scene, 'kalau lagi mau!', 1.5, '#ffffff', 0, 8.4, -2); const c = cam(46);
  return out(scene, c, (t) => { const stop = smooth(range(t, 0.5, 1.0)); const wake = smooth(range(t, 2.05, 2.25)); const a = Math.max(1 - stop, wake); r.update(t, a); const sl = stop * (1 - wake); h.sleep(sl); h.eyes(sl > 0.5); h.mouth(wake * 0.8); vi.set(Math.max(1 - range(t, 0.6, 1.2), wake)); zs.forEach((z, i) => { const q = (t * 0.8 + i / 3) % 1; z.position.set(1.2 + q * 1.2, 2.8 + q * 2.6, 7.5); z.material.opacity = sl * Math.sin(Math.PI * q); }); popH(tag, 1.5, easeOut(range(t, 0.9, 1.15))); const u = easeInOut(t / 2.95); place(c, [lerp(0, 2.5, u), lerp(7, 5.5, u), lerp(22, 18.5, u)], [0, 1.9, 0]); return { bloom: 0.6 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24, s25];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
