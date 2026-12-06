import * as THREE from 'three';
import { glowSprite, sparks, smoke } from './props.js';
import { label, noGround, setSky, rng, stars } from './space.js';
import { arrow, cross, ruler, building } from './fall.js';
import { slab, line, ocean, puffClouds, tick } from './whale.js';
import { crowd } from './crowd.js';
import { hero } from './ketapel.js';
import { chili, chilies, heap, sambal, cobek, ladle, pour, iceberg, iceCube, puddle, thermo, thumb, button, bubble, cursor, receptor, molecule } from './sambal.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[7.65, 7.98, 8.15, 8.42]];

// =============== helpers ===============
const mk = (ctx, sh = 14, sun = [-8, 14, 11], I = 2.1) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
const popH = (s, h, p) => { const k = lerp(1.6, 1, p); s.visible = p > 0; s.scale.set(h * 4 * k, h * k, 1); };
const popO = (o, p, s = 1) => { o.visible = p > 0; o.scale.setScalar(s * lerp(1.7, 1, p)); };
const add = (scene, o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); return o; };
function studio(ctx, c, floor, sh = 14) { const scene = mk(ctx, sh); setSky(scene, c[0], c[1], c[2], floor); scene.add(slab(90, 0.4, 90, floor, [0, -0.21, 0], 0.1, { roughness: 1 })); return scene; }
const BLUE = [0x1a2c4c, 0x2f4d7c, 0x6a8ab8], WARM = [0x6e2f14, 0xc4702a, 0xffd59a], SKY = [0x1f63c0, 0x62a8ec, 0xd9f0ff], RED = [0x2a0508, 0x7a1612, 0xe0663a];
function polar(ctx, sh = 20) { const scene = mk(ctx, sh); setSky(scene, 0x1c5cb4, 0x5ca4e8, 0xdcf2ff, 0x1c6f9f); noGround(scene); const sea = ocean(scene, { color: 0x14699c, y: 0, size: 220 }); const R = rng(33); for (let i = 0; i < 9; i++) add(scene, iceberg(2 + R() * 3, 1 + R() * 2.5, 50 + i), (i % 2 ? 1 : -1) * (9 + R() * 20), 0, -18 - R() * 40); puffClouds(scene, 8, 71, [-30, 30, 14, 22, -70, -40], 1.1); return { scene, sea }; }
const warn = (scene) => { const sign = new THREE.Group(); const tri = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 3), new THREE.MeshStandardMaterial({ color: 0xffc21f, emissive: 0xff9a00, emissiveIntensity: 0.8 })); tri.rotation.x = Math.PI / 2; tri.rotation.y = Math.PI; sign.add(tri); scene.add(sign); return sign; };
function fire(scene, n, seed) { const R = rng(seed); const a = Array.from({ length: n }, (_, i) => { const s = glowSprite([0xfff0b0, 0xffa030, 0xff4a14][i % 3], 1); scene.add(s); return { s, u: R(), v: R() - 0.5, w: R() - 0.5, p: R() * 6 }; }); return (t, from, dir, len, wid, k = 1) => { const side = V(-dir.y, dir.x, 0); a.forEach(o => { const q = (o.u + t * 1.8) % 1; o.s.position.copy(from).addScaledVector(dir, q * len).addScaledVector(side, o.v * wid * (0.3 + q * 1.8)); o.s.position.z += o.w * wid * 0.5; o.s.scale.setScalar(Math.max(0.001, (0.35 + q * 1.4) * wid * 0.75 * (1 + 0.2 * Math.sin(t * 30 + o.p)) * k)); o.s.material.opacity = (1 - q) * 0.7 * k; o.s.visible = k > 0.02; }); }; }
// seated man eating, with a red glow on his face
function eater(scene, x, y, z, s = 1.9) { const h = hero(s); h.position.set(x, y, z); scene.add(h); const flush = glowSprite(0xff2a10, 1); scene.add(flush); return { h, set: (t, k) => { h.pose({ lSh: [-0.9 - Math.sin(t * 15) * 0.5 * k, 0, 0.75], rSh: [-0.9 + Math.sin(t * 15) * 0.5 * k, 0, -0.75], lEl: [-1.4, 0, 0], rEl: [-1.4, 0, 0], head: [-0.15 * k, Math.sin(t * 19) * 0.12 * k, 0] }); h.h.setMouth(0.2 + 0.8 * k); const p = h.h.j.head.getWorldPosition(new THREE.Vector3()); flush.position.set(p.x, p.y + 0.25, p.z + 0.5); flush.scale.setScalar(1.5 * s / 1.9); flush.material.opacity = 0.55 * k; return p; } }; }

// put a sprite at a fixed screen spot (ny: -1 bottom .. 1 top), d units in front of the camera
const pin = (c, sp, ny, d = 10) => { c.updateMatrixWorld(true); sp.position.copy(V(0, ny, 0.5).unproject(c).sub(c.position).normalize().multiplyScalar(d).add(c.position)); };

// =============== shots ===============
// 1 hook: can giant sambal melt an iceberg?
function s1(ctx) {
  const { scene, sea } = polar(ctx); add(scene, iceberg(4.6, 5.6, 9), -0.4, 0, 0); const l = add(scene, ladle(1.9), 1.7, 10.2, 1); const p = pour(scene, 110, 18); const top = add(scene, sambal(1.9, 0.9, 3), -0.5, 5.35, 0.9); const tag = tagAt(scene, 'SAMBAL vs ES!', 1, '#ffd23c', 0, 13.8, 0); const c = cam(46);
  return out(scene, c, (t) => { sea.wave(t, 0.22); const u = easeInOut(range(t, 0.15, 0.9)); l.rotation.z = 0.75 * u; l.position.x = 2.3 - 0.5 * u; l.userData.sambal.scale.setScalar(1 - 0.5 * range(t, 0.7, 3.3)); p(t, V(0.2, 9.4, 1.1), 5.6, 0.55, range(t, 0.5, 1.0)); const g = easeOut(range(t, 1.1, 3.2)); top.visible = g > 0; top.scale.set(g, g, g); popH(tag, 1.0, easeOut(range(t, 1.9, 2.2))); const w = easeInOut(t / 3.35); place(c, [lerp(8, 1, w), lerp(5, 8.5, w), lerp(22, 29, w)], [0, 5.2, 0]); pin(c, tag, 0.68); return { bloom: 0.4 }; });
}
// 2 many think it can
function s2(ctx) {
  const scene = studio(ctx, SKY, 0xe8f4fb, 18); add(scene, iceberg(3.4, 4.2, 9), 0, 0.6, -8); add(scene, sambal(1.5, 1.0, 3), 0, 4.2, -7.4); const cr = crowd(60, (i, t, r) => ({ x: (i % 10 - 4.5) * 1.0 + (r[0] - 0.5) * 0.5, y: Math.max(0, Math.sin(t * 10 + r[1] * 6)) * 0.28, z: 2 - Math.floor(i / 10) * 1.05, yaw: (r[2] - 0.5) * 0.7, s: 1.1 }), 22); scene.add(cr); const tag = tagAt(scene, 'PASTI BISA!', 1.3, '#6dff8c', 0, 10.2, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); popH(tag, 1.3, easeOut(range(t, 0.5, 0.75))); place(c, [lerp(3, 0, t / 1.55), 6.5, lerp(21, 19, t / 1.55)], [0, 3.1, -2]); return { bloom: 0.35 }; });
}
// 3 that spicy, how could the ice not melt?
function s3(ctx) {
  const scene = studio(ctx, [0x240a06, 0x5e200e, 0xb86a3c], 0x7a4a30); const e = eater(scene, -0.8, 2.05, 0, 2.25); add(scene, cobek(1.3), 1.9, 0, 1.6); const fl = fire(scene, 46, 33); const tag = tagAt(scene, 'PEDEEES!', 1.25, '#ffffff', 0, 7.2, 0); const c = cam(44);
  return out(scene, c, (t) => { const k = easeOut(range(t, 0.1, 0.7)); const p = e.set(t, k); fl(t, V(p.x + 0.35, p.y + 0.0, p.z + 0.45), V(0.86, 0.3, 0.25).normalize(), 3.0, 0.85, easeOut(range(t, 0.75, 1.2))); popH(tag, 1.25, easeOut(range(t, 1.0, 1.25))); const s = shake(t, 3 * k, 3); const u = easeInOut(t / 3.3); place(c, [lerp(2.4, 0.4, u) + s[0] * 8, 4.2 + s[1] * 8, lerp(17, 14.5, u)], [0.2, 2.9, 0]); return { bloom: 0.5 }; });
}
// 4 but spicy is not hot
function s4(ctx) {
  const scene = studio(ctx, [0x07060f, 0x1d1226, 0x6a2f38], 0x241a22); scene.environmentIntensity = 0.65; const ch = add(scene, chili(), -1.4, 0.2, 0, 1.9); const th = add(scene, thermo(3.6), 2.1, 0.8, 0); const a = tagAt(scene, 'PEDAS', 1.25, '#ff6a4a', 0, 7.4, 0); const b = tagAt(scene, '≠ PANAS', 1.45, '#ffffff', 0, 5.95, 0); const sign = warn(scene); sign.position.set(0, 9.2, 0); const ex = tagAt(scene, '!', 0.9, '#2a1400', 0, 9.05, 0.6); const c = cam(44);
  return out(scene, c, (t) => { ch.rotation.z = Math.sin(t * 3) * 0.06; th.set(0.28); const q = easeOut(range(t, 0.2, 0.45)); sign.visible = ex.visible = q > 0 && t < 2.0; sign.scale.setScalar(0.85 * lerp(2, 1, q)); ex.scale.set(3.6, 0.9, 1); popH(a, 1.25, easeOut(range(t, 0.7, 0.95))); popH(b, 1.45, easeOut(range(t, 2.1, 2.4))); const s = shake(t, t > 2.1 && t < 2.6 ? 5 : 0.4, 4); const u = easeInOut(t / 3.9); place(c, [lerp(2.5, 0.3, u) + s[0] * 6, 3.8 + s[1] * 6, lerp(21, 18, u)], [0, 3.4, 0]); return { bloom: 0.55 }; });
}
// 5 the chili compound fools the nerve that detects heat above forty degrees
function s5(ctx) {
  const scene = mk(ctx, 12); setSky(scene, 0x2a0a22, 0x5a1838, 0xa83a50, 0x3a0f22); noGround(scene); scene.environmentIntensity = 0.75; const rc = add(scene, receptor(), 0, 0, 0); const mols = [0, 1, 2, 3, 4].map(i => add(scene, molecule(0.8), 0, 0, 0)); const al = add(scene, glowSprite(0xff3a14, 7), 0, 2.4, -0.5); const a = tagAt(scene, 'SARAF DITIPU!', 1.15, '#ffffff', 0, 8.3, 0); const b = tagAt(scene, 'sensor panas > 40°C', 1.65, '#ffd23c', 0, 6.7, 0); const z = tagAt(scene, 'zat pedas cabai', 0.8, '#ffb09a', -0.4, 5.2, 1); const c = cam(44);
  return out(scene, c, (t) => { let hits = 0; mols.forEach((m, i) => { const st = 0.1 + i * 0.42; const u = easeIn(range(t, st, st + 0.85)); const from = V(-6 + i * 3, 8.5 + (i % 2), 1.5), to = V([-0.45, 0.4, -0.1, 0.55, -0.55][i], 1.9 + i * 0.14, 0.75); m.position.copy(from).lerp(to, u); m.rotation.set(t * 2 * (1 - u), 0, t * 3 * (1 - u) + i); m.visible = t > st; if (u >= 1) hits++; }); const k = Math.min(1, hits / 3); rc.set(k); al.material.opacity = k * (0.35 + 0.3 * Math.sin(t * 17)); popH(z, 0.8, easeOut(range(t, 0.3, 0.55)) * (t < 1.9 ? 1 : 0)); popH(a, 1.15, easeOut(range(t, 1.75, 2.05))); popH(b, 1.65, easeOut(range(t, 3.3, 3.6))); const s = shake(t, 0.4 + 2.4 * k, 5); const w = easeInOut(t / 4.9); place(c, [lerp(-4, 1, w) + s[0] * 7, lerp(5, 4, w) + s[1] * 7, lerp(19, 18, w)], [0, 3.1, 0]); return { bloom: 0.65 }; });
}
// 6 your mouth feels on fire but its temperature does not rise
function s6(ctx) {
  const scene = studio(ctx, RED, 0x6a3428); const e = eater(scene, -1.4, 2.0, 0, 2.15); const fl = fire(scene, 40, 66); const th = add(scene, thermo(3.6), 2.3, 1.0, 0.5); const deg = tagAt(scene, '37°C', 1.1, '#ffffff', 2.1, 6.9, 0.6); const a = tagAt(scene, 'suhunya TETAP', 1.1, '#6dff8c', 0, 8.6, 0); const c = cam(44);
  return out(scene, c, (t) => { const p = e.set(t, 1); fl(t, V(p.x + 0.3, p.y, p.z + 0.4), V(0.5, 0.75, 0.2).normalize(), 2.6, 0.7, 1.0 * (1 - 0.6 * range(t, 2.4, 3.2))); th.set(0.37 + Math.sin(t * 2) * 0.003); popH(deg, 1.1, easeOut(range(t, 1.5, 1.75))); popH(a, 1.1, easeOut(range(t, 2.4, 2.7))); const u = easeInOut(t / 3.75); place(c, [lerp(-2, 1.2, u), 4.6, lerp(18, 16.5, u)], [0.2, 3.4, 0]); return { bloom: 0.55 }; });
}
// 7 and ice has no nerves
function s7(ctx) {
  const scene = studio(ctx, SKY, 0xcfe6f4); const ice = add(scene, iceCube(3.2), -0.5, 0, 0); const ch = add(scene, chili(), 3.2, 0.1, 1.4, 1.15); const tag = tagAt(scene, 'es: nggak punya saraf', 1.42, '#ffffff', 0, 6.7, 0); const dots = tagAt(scene, '…', 1.4, '#1d2c3c', -0.5, 4.7, 1); const c = cam(44);
  return out(scene, c, (t) => { ch.position.x = 3.1 - Math.max(0, Math.sin(t * 7)) * 0.75; ch.rotation.z = 0.35 + Math.max(0, Math.sin(t * 7)) * 0.25; popH(tag, 1.42, easeOut(range(t, 0.6, 0.85))); dots.visible = t > 1.6; place(c, [lerp(3, 0.6, t / 2.85), 3.8, lerp(17, 15, t / 2.85)], [0.3, 2.5, 0]); return { bloom: 0.35 }; });
}
// 8 only temperature melts ice
function s8(ctx) {
  const scene = studio(ctx, BLUE, 0x46587a); const ice = add(scene, iceCube(2.8, false), -1.2, 0, 0); const wet = add(scene, puddle(2.4), -1.2, 0.05, 0); const th = add(scene, thermo(4), 2.2, 0.8, 0.5); const lamp = add(scene, glowSprite(0xffa040, 6), -1.2, 3, -2); const drops = Array.from({ length: 8 }, (_, i) => add(scene, new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0x9ad8ff, roughness: 0.05, clearcoat: 1 })), 0, 0, 0)); const tag = tagAt(scene, 'cuma SUHU', 1.35, '#ffd23c', 0, 7.5, 0); const c = cam(44);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.2, 2.2)); th.set(0.2 + 0.65 * u); lamp.material.opacity = 0.55 * u; ice.scale.set(1 - 0.12 * u, 1 - 0.28 * u, 1 - 0.12 * u); wet.scale.set(0.3 + 0.7 * u, 1, (0.3 + 0.7 * u) * 0.7); drops.forEach((d, i) => { const q = (t * 1.3 + i / 8) % 1; d.position.set(-1.2 + (i % 4 - 1.5) * 0.75, 2.3 * (1 - 0.28 * u) * (1 - q * q), 1.35); d.visible = u > 0.15; }); popH(tag, 1.35, easeOut(range(t, 1.0, 1.25))); place(c, [lerp(2, 0.5, t / 2.25), 4.2, lerp(18, 16.5, t / 2.25)], [0.2, 3.0, 0]); return { bloom: 0.45 }; });
}
// 9 one kilo of room-temperature sambal melts only about a third of a kilo of ice
function s9(ctx) {
  const scene = studio(ctx, BLUE, 0x46587a); add(scene, cobek(1.5), -2.1, 1.2, 0); scene.add(slab(3.5, 1.2, 2.6, 0xdfe6ee, [-2.1, 0.6, 0], 0.2, { metalness: 0.35 })); scene.add(slab(3.5, 1.2, 2.6, 0xdfe6ee, [2.1, 0.6, 0], 0.2, { metalness: 0.35 })); const ice = add(scene, iceCube(2.1, false), 2.1, 1.2, 0); const wet = add(scene, puddle(1.5), 2.1, 1.25, 0); const sp = add(scene, sambal(0.55, 0.4, 4), 2.1, 3.2, 0); const a = tagAt(scene, '1 kg sambal', 0.9, '#ff8a6a', -2.0, 5.3, 0.5); const b = tagAt(scene, '± ⅓ kg es', 0.9, '#9fe0ff', 2.0, 5.3, 0.5); const q = tagAt(scene, 'cuma segitu?!', 1.15, '#ffd23c', 0, 7.5, 0); const c = cam(46);
  return out(scene, c, (t) => { popH(a, 0.9, easeOut(range(t, 0.15, 0.4))); const u = easeInOut(range(t, 1.6, 3.6)); sp.visible = t > 1.4; sp.position.y = lerp(6, 1.2 + 2.1 * (1 - 0.33 * u), easeIn(range(t, 1.4, 1.8))); ice.scale.y = 1 - 0.33 * u; wet.scale.set(0.2 + 0.8 * u, 1, (0.2 + 0.8 * u) * 0.7); popH(b, 0.9, easeOut(range(t, 3.2, 3.5))); popH(q, 1.15, easeOut(range(t, 3.9, 4.2))); const w = easeInOut(t / 5); place(c, [lerp(-3, 0.6, w), lerp(5.5, 5, w), lerp(19, 18, w)], [0, 3.1, 0]); return { bloom: 0.35 }; });
}
// 10 now take a small iceberg of one million tonnes
function s10(ctx) {
  const { scene, sea } = polar(ctx, 24); const b = add(scene, iceberg(5.4, 7.4, 9), 0, 0, -1); const boat = new THREE.Group(); boat.add(slab(1.7, 0.45, 0.7, 0xe2453a, [0, 0.25, 0], 0.15), slab(0.6, 0.5, 0.5, 0xffffff, [-0.2, 0.7, 0], 0.08)); add(scene, boat, 6.5, 0, 6); const tag = tagAt(scene, '1.000.000 TON', 1, '#ffd23c', 0, 12.6, 0); const c = cam(46);
  return out(scene, c, (t) => { sea.wave(t, 0.22); boat.position.set(6.2 - t * 0.9, Math.sin(t * 3) * 0.12, 6); popH(tag, 1.05, easeOut(range(t, 1.5, 1.8))); const w = easeInOut(t / 3.5); place(c, [lerp(-11, -2, w), lerp(5, 8, w), lerp(27, 31, w)], [0, 4.2, 0]); pin(c, tag, 0.62); return { bloom: 0.4 }; });
}
// 11 roughly a cube a hundred metres tall
function s11(ctx) {
  const scene = studio(ctx, SKY, 0x8fb768, 22); const cube = add(scene, iceCube(6.4, false), -2.6, 0, -1); const bd = building({ floors: 10, w: 5, color: 0xd9a577 }); const bb = new THREE.Box3().setFromObject(bd); const k = 6.4 / (bb.max.y - bb.min.y); add(scene, bd, 3.7, -bb.min.y * k, -1, k); const rl = ruler(0.05, 6.4, 0xffd23c, 0.12); rl.position.set(0.9, 0, 2.6); scene.add(rl); const tag = tagAt(scene, '± 100 m', 1.45, '#ffd23c', 0.4, 9.4, 1); const sub = tagAt(scene, 'kubus es', 1.35, '#ffffff', -2.4, 7.5, 2); const c = cam(46);
  return out(scene, c, (t) => { rl.set(easeInOut(range(t, 0.45, 1.4))); popH(sub, 1.35, easeOut(range(t, 0.15, 0.4))); popH(tag, 1.45, easeOut(range(t, 1.25, 1.55))); place(c, [lerp(7, 1, t / 2.6), lerp(5, 6.5, t / 2.6), lerp(27, 28, t / 2.6)], [0.3, 3.5, 0]); return { bloom: 0.35 }; });
}
// 12 you need about three million tonnes of sambal
function s12(ctx) {
  const scene = studio(ctx, WARM, 0xb98a58, 26); const cube = add(scene, iceCube(3.4, false), -4.8, 0, 4); const mt = add(scene, sambal(8.5, 10, 13), 1.2, 0, -6); const h = add(scene, hero(0.8), 4.6, 0.72, 6); const tag = tagAt(scene, '3 JUTA TON', 2.7, '#ffffff', 0, 15.4, -3); const sub = tagAt(scene, 'sambal!', 1.8, '#ffd23c', 0, 13.0, -3); const c = cam(46);
  return out(scene, c, (t) => { const u = easeOut(range(t, 0.15, 2.6)); mt.scale.set(0.25 + 0.75 * u, 0.1 + 0.9 * u, 0.25 + 0.75 * u); h.pose({ head: [-0.35, 0, 0] }); const p = easeOut(range(t, 1.35, 1.65)); popH(tag, 2.7, p); popH(sub, 1.8, p); const s = shake(t, t < 2.6 ? 2 : 0.4, 12); const w = easeInOut(t / 4); place(c, [lerp(-7, 0, w) + s[0] * 7, lerp(7, 10, w) + s[1] * 7, lerp(28, 32, w)], [0, 4.8, 0]); return { bloom: 0.35 }; });
}
// 13 nearly twice a year's rawit harvest in Indonesia
function s13(ctx) {
  const scene = studio(ctx, SKY, 0x8fb768, 18); const a = chilies(520, heap(520, 3.1, 3.6, 0.48), 41); add(scene, a, -3.3, 0, 0); const b = chilies(900, heap(900, 3.9, 6.2, 0.48), 42); add(scene, b, 3.1, 0, -2); const la = tagAt(scene, '1 tahun panen', 1.5, '#ffffff', -2.8, 5.5, 1.5); const lb = tagAt(scene, 'sambal tadi', 1.4, '#ffd23c', 2.6, 8.5, 0); const tag = tagAt(scene, 'hampir 2×!', 1.8, '#ffffff', 0, 11.6, 0); const c = cam(46);
  return out(scene, c, (t) => { a.setCount(easeOut(range(t, 0.05, 1.0))); b.setCount(easeOut(range(t, 0.2, 1.5))); popH(tag, 1.8, easeOut(range(t, 0.25, 0.55))); popH(la, 1.5, easeOut(range(t, 1.0, 1.25))); popH(lb, 1.4, easeOut(range(t, 1.5, 1.75))); const w = easeInOut(t / 3.55); place(c, [lerp(5, 0, w), lerp(6, 7.5, w), lerp(24, 27, w)], [0, 4.2, 0]); return { bloom: 0.35 }; });
}
// 14 so, can sambal melt an iceberg?
function s14(ctx) {
  const { scene, sea } = polar(ctx); add(scene, iceberg(4.6, 5.6, 9), -0.4, 0, 0); const l = add(scene, ladle(1.9), 1.9, 10.2, 1); const q = tagAt(scene, '?', 3.2, '#ffd23c', -3.4, 10.6, 1); const c = cam(46);
  return out(scene, c, (t) => { sea.wave(t, 0.22); l.rotation.z = 0.12 + 0.28 * easeInOut(range(t, 0.6, 2.9)) + Math.sin(t * 9) * 0.015; popH(q, 3.2, easeOut(range(t, 1.9, 2.2))); q.position.y = 10.6 + Math.sin(t * 4) * 0.3; const w = easeInOut(t / 3.1); place(c, [lerp(-9, -1, w), lerp(5, 7, w), lerp(28, 26, w)], [0, 5.4, 0]); return { bloom: 0.45 }; });
}
// 15 yes
function s15(ctx) {
  const { scene, sea } = polar(ctx); const b = add(scene, iceberg(4.6, 5.6, 9), -0.4, 0, 0); const s = add(scene, sambal(2.3, 1.2, 3), -0.5, 5.2, 0.7); const ok = tick(3.2); ok.position.set(0, 9.4, 3); scene.add(ok); const tag = tagAt(scene, 'BISA.', 1.7, '#6dff8c', 0, 12.4, 0); const sm = smoke(24, 15, { size: 1.8, rise: 2.4, spread: 3, life: 2, color: 0xffffff, opacity: 0.6 }); sm.position.set(0, 4.5, 1.5); scene.add(sm); const c = cam(46);
  return out(scene, c, (t) => { sea.wave(t, 0.22); const u = easeInOut(range(t, 0.2, 1.7)); b.scale.set(1, 1 - 0.3 * u, 1); s.position.y = 5.2 - 1.7 * u; sm.update(t); const p = easeOut(range(t, 0.1, 0.35)); ok.visible = p > 0; ok.scale.setScalar(lerp(2, 1, p)); popH(tag, 1.7, p); place(c, [lerp(-2, 0, t / 1.75), 7, lerp(27, 25, t / 1.75)], [0, 5.2, 0]); return { bloom: 0.45 }; });
}
// 16 but the chili does no work at all
function s16(ctx) {
  const scene = studio(ctx, SKY, 0xd5ecf8); scene.add(slab(4.6, 0.35, 2.0, 0xff8a2a, [-0.1, 0.9, 0], 0.15)); const back = slab(0.35, 2.7, 2.0, 0xff8a2a, [-2.55, 1.9, 0], 0.15); back.rotation.z = 0.5; scene.add(back); for (const x of [-1.9, 1.7]) scene.add(slab(0.25, 0.85, 1.7, 0x8a5a34, [x, 0.42, 0], 0.08)); const ch = add(scene, chili({ shades: true }), 1.95, 1.62, 0.2, 1.65); ch.rotation.z = 1.18; const gelas = add(scene, new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 1.0, 20), new THREE.MeshPhysicalMaterial({ color: 0x8ee0ff, roughness: 0.08, transparent: true, opacity: 0.85 })), 2.9, 0.5, 1.3); const straw = line(V(2.9, 0.6, 1.3), V(3.25, 1.75, 1.3), 0.05, 0xff3b30); scene.add(straw); const tag = tagAt(scene, 'cabainya: SANTAI', 1.2, '#ffffff', 0, 6.4, 0); const c = cam(44);
  return out(scene, c, (t) => { ch.position.y = 1.5 + Math.sin(t * 2.4) * 0.04; popH(tag, 1.2, easeOut(range(t, 0.7, 0.95))); const u = easeInOut(t / 2.6); place(c, [lerp(-2.4, 0.8, u), 4.4, lerp(18, 16, u)], [0, 2.4, 0]); return { bloom: 0.35 }; });
}
// 17 which sambal level are you? tell us in the comments
function s17(ctx) {
  const scene = studio(ctx, RED, 0x6a3428); const chs = [1, 2, 3, 4, 5].map(i => { const ch = add(scene, chili({ color: [0x6db84a, 0xf2b01e, 0xf4741c, 0xe8261c, 0x9c0f0a][i - 1] }), (i - 3) * 1.6, 0.1, 0, 0.5 + i * 0.17); const n = tagAt(scene, `${i}`, 0.8, '#ffffff', (i - 3) * 1.6, 3.55, 1); return [ch, n]; }); const bb = add(scene, bubble(5.6, 2.2), 0, 7.3, 0); const txt = label('level berapa?', 1.35, '#2a1008'); txt.position.set(0, 7.3, 0.7); scene.add(txt); const kom = tagAt(scene, 'TULIS DI KOMEN!', 1.35, '#ffd23c', 0, 5.0, 0.5); const c = cam(46);
  return out(scene, c, (t) => { chs.forEach(([ch, n], i) => { const p = easeOut(range(t, 0.05 + i * 0.16, 0.3 + i * 0.16)); ch.visible = n.visible = p > 0; ch.position.y = 0.1 + Math.max(0, Math.sin(t * 8 - i * 0.9)) * 0.35; ch.rotation.z = Math.sin(t * 5 + i) * 0.08; }); const b = easeOut(range(t, 0.5, 0.75)); popO(bb, b); txt.visible = b > 0; popH(kom, 1.35, easeOut(range(t, 1.9, 2.15))); place(c, [lerp(2, 0, t / 2.95), 4.6, lerp(22, 20.5, t / 2.95)], [0, 3.4, 0]); return { bloom: 0.45 }; });
}
// 18 like, subscribe, follow!
function s18(ctx) {
  const scene = studio(ctx, [0x14103a, 0x3a2a8a, 0xb060c0], 0x2a2250); const th = add(scene, thumb(1), 0, 7.6, 0, 1.4); const sb = add(scene, button('SUBSCRIBE', 0xe81c1c, 6, 1.5), 0, 5.0, 0); const fw = add(scene, button('+ FOLLOW', 0x1f8fff, 4.6, 1.3), 0, 3.0, 0); const cur = add(scene, cursor(1), 3.5, 2, 1.5); const sp = sparks(150, { speed: 8, spread: 3, gravity: -4, life: 1.2, size: 0.2, seed: 18, dir: V(0, 0.4, 1), color: [1, 0.85, 0.35] }); sp.position.set(0, 5.5, 0.5); scene.add(sp); const ch = add(scene, chili(), -3.1, 6.4, 0, 0.9); const c = cam(46);
  return out(scene, c, (t) => { popO(th, easeOut(range(t, 0.1, 0.35)), 1.4 * (1 + 0.05 * Math.sin(t * 9))); popO(sb, easeOut(range(t, 0.6, 0.85)), 1 - 0.1 * Math.sin(Math.PI * range(t, 1.35, 1.6))); popO(fw, easeOut(range(t, 1.7, 1.95)), 1 - 0.1 * Math.sin(Math.PI * range(t, 2.2, 2.45))); const m = easeInOut(range(t, 0.8, 1.35)), n = easeInOut(range(t, 1.75, 2.2)); cur.position.set(lerp(lerp(4, 1.6, m), 1.3, n), lerp(lerp(1.5, 4.9, m), 2.9, n), 1.2); ch.rotation.z = Math.sin(t * 7) * 0.25; sp.update(t - 1.4); place(c, [lerp(1.5, 0, t / 2.8), 5, lerp(21, 19.5, t / 2.8)], [0, 4.0, 0]); return { bloom: 0.5 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
