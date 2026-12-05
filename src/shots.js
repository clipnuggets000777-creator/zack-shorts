import * as THREE from 'three';
import { car, glowSprite, smoke } from './props.js';
import { person } from './world.js';
import { label, noGround, setSky, spaceSky, earth, stars, rng } from './space.js';
import { street, arrow } from './fall.js';
import { slab, line, tick } from './whale.js';
import { crowd, grid, proton, atom, megaphone } from './crowd.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake, ikArm } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[22.54, 22.89, 23.04, 23.44]];

// =============== helpers ===============
const mk = (ctx, sh = 12, sun = [-5, 10, 8], I = 2.3) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function pose(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [Math.sin(t * 1.8) * 0.014 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); h.root.updateMatrixWorld(true); }
function man(scene, x, y, z, yaw) { const h = person({ shirt: 0xff7a2f, pants: 0x2c3a5e, scale: 1.2 }); h.root.position.set(x, y, z); h.root.rotation.y = yaw; scene.add(h.root); return h; }
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
const pop = (s, w, h, p) => { const k = lerp(1.6, 1, p); s.visible = p > 0; s.scale.set(w * k, h * k, 1); };
function plain(ctx, sh = 14, top = 0x2c6fc0, mid = 0x5ea6e6, hor = 0xcfe8fb) { const scene = mk(ctx, sh); setSky(scene, top, mid, hor, 0x6f9a4a); scene.add(slab(160, 1, 160, 0x86b254, [0, -0.51, 0], 0.2, { roughness: 1 })); return scene; }
// jump height at time since take-off, repeating
const hop = (q, T = 0.75, h = 0.8) => q < 0 ? 0 : h * Math.sin(Math.PI * ((q % T) / T));
const field = (n, cols, dx, dz, fy, extra = () => ({})) => crowd(n, (i, t, r) => ({ ...grid(i, cols, dx, dz, r), y: fy(i, t, r), yaw: (r[1] - 0.5) * 0.4, ...extra(i, t, r) }), 6);
function space(ctx, sh = 8) { const scene = mk(ctx, sh, [-8, 5, 9], 2.6); spaceSky(scene); return scene; }
// a tiny crowd standing on top of a globe of radius R centred at the origin
function dots(R, n = 220, spread = 0.2, size = 0.09) { return crowd(n, (i, t, r) => { const a = Math.sqrt(r[0]) * spread, b = r[1] * Math.PI * 2; const x = Math.sin(a) * Math.cos(b) * R, z = Math.sin(a) * Math.sin(b) * R; return { x, y: Math.cos(a) * R - 0.03, z, s: size, yaw: 0 }; }, 9); }
function world(scene, R) { const g = new THREE.Group(); const e = earth(R); g.add(e); scene.add(g); return { g, e, spin: (t) => { e.userData.ball.rotation.y = 2.2 + t * 0.04; } }; }
// crowd on a globe that can hover (k = 0..1) above its surface
function jumpers(R, g, n = 260, spread = 0.26, size = 0.13) { const base = []; const c = crowd(n, (i, t, r) => { const a = Math.sqrt(r[0]) * spread, b = r[1] * Math.PI * 2; const nx = Math.sin(a) * Math.cos(b), ny = Math.cos(a), nz = Math.sin(a) * Math.sin(b); const h = R - 0.03 + t; return { x: nx * h, y: ny * h, z: nz * h, s: size }; }, 9); g.add(c); return c; }

// =============== shots ===============
// 1 hook: a huge crowd jumping
function s1(ctx) {
  const scene = plain(ctx); const c1 = field(1400, 35, 0.85, 0.85, (i, t, r) => hop(t - r[0] * 0.25, 0.75, 0.75)); scene.add(c1); const c = cam(46);
  return out(scene, c, (t) => { c1.update(t + 0.2); const k = easeInOut(t / 2.65); place(c, [lerp(2, -1, k), lerp(2.2, 6.5, k), lerp(7, 12, k)], [0, lerp(1.2, 0.5, k), lerp(-2, -7, k)]); return { bloom: 0.3 }; });
}
// 2 move the Earth?!
function s2(ctx) {
  const scene = space(ctx); const w = world(scene, 3); const cr = jumpers(3, w.g); const ar = arrow(0xffd23c, 2); ar.rotation.z = Math.PI; scene.add(ar); const q = tagAt(scene, 'GESER?!', 1.3, '#ffd23c', 0, 3.9, 2); const c = cam(46);
  return out(scene, c, (t) => { w.spin(t); cr.update(0); const p = easeOut(range(t, 0.65, 0.95)); w.g.position.y = -1 - 0.7 * easeInOut(range(t, 0.7, 1.5)) + Math.sin(t * 40) * 0.05 * Math.exp(-Math.max(0, t - 0.7) * 3); pop(q, 4.8, 1.2, p); ar.set(1.1); ar.position.set(3.4, 2.6 - 0.7 * range(t, 0.7, 1.5), 1);
    const s = shake(t, t > 0.65 ? 4 * Math.exp(-(t - 0.65) * 2) : 0.3, 2); place(c, [s[0] * 8, 1 + s[1] * 8, lerp(19, 17, t / 2.1)], [0, -1.3, 0]); return { bloom: 0.5 }; });
}
// 3 many think it can
function s3(ctx) {
  const scene = plain(ctx, 8); const h = man(scene, 0, 0, 0.6, 0.15); const bg = field(500, 25, 0.95, 0.95, () => 0); bg.position.z = -3.5; scene.add(bg); const c = cam(42);
  return out(scene, c, (t) => { const k = easeOut(range(t, 0.15, 0.55)); pose(h, t, { rSh: [-1.7 * k, 0, -0.35], rEl: [-1.5 * k, 0, 0], head: [-0.06, 0.05, 0.08 * k], lSh: [0.1, 0, 0.45], lEl: [-1.5 * k, 0, 0] }); h.setMouth(0.3 + 0.15 * Math.abs(Math.sin(t * 9))); bg.update(t);
    place(c, [lerp(0.8, 0.3, t / 1.65), 2.2, lerp(6.4, 5.6, t / 1.65)], [0, 1.5, 0.3]); return { dof: { focus: 5.2, aperture: 0.002, maxblur: 0.008 }, bloom: 0.3 }; });
}
// 4 imagine!
function s4(ctx) {
  const scene = plain(ctx, 10); const h = man(scene, 0, 0, 0.8, 0); const bg = field(900, 30, 0.85, 0.85, (i, t, r) => 0.1 * Math.abs(Math.sin(t * 6 + r[0] * 6))); bg.position.z = -0.6; scene.add(bg); const c = cam(46);
  return out(scene, c, (t) => { bg.update(t); const k = easeIn(range(t, 0.1, 1.15)); bg.setCount(900 * (0.04 + 0.96 * easeOut(range(t, 0.1, 0.9)))); pose(h, t, { lSh: [0, 0, 2.2], rSh: [0, 0, -2.2], lEl: [-0.2, 0, 0], rEl: [-0.2, 0, 0], head: [-0.15, 0, 0] }); h.setMouth(0.7);
    place(c, [0, lerp(2.0, 5.5, k), lerp(4.8, 11, k)], [0, lerp(1.5, 0.4, k), lerp(0.4, -4, k)]); return { bloom: 0.35 }; });
}
// 5 a billion people gathered
function s5(ctx) {
  const scene = plain(ctx, 20); const bg = field(4200, 60, 0.8, 0.8, (i, t, r) => 0.12 * Math.abs(Math.sin(t * 5 + r[0] * 6))); bg.position.z = 6; scene.add(bg); const tag = tagAt(scene, '1.000.000.000', 2.6, '#ffd23c', 0, 11.4, -14); const sub = tagAt(scene, 'orang', 1.8, '#ffffff', 0, 9.2, -14); const c = cam(48);
  return out(scene, c, (t) => { bg.update(t); const p = easeOut(range(t, 0.35, 0.65)); pop(tag, 10.4, 2.6, p); pop(sub, 7.2, 1.8, p); const k = easeOut(t / 2.5); place(c, [0, lerp(7, 14, k), lerp(13, 18, k)], [0, 1.5, -12]); return { bloom: 0.3 }; });
}
// 6 an area about one and a half Jakartas: two squares to scale on a city map
function s6(ctx) {
  const scene = mk(ctx, 14, [-4, 12, 6]); setSky(scene, 0x16263c, 0x223a58, 0x35557a, 0x16263c); scene.add(slab(60, 0.4, 60, 0x3c5068, [0, -0.2, 0], 0.1, { roughness: 1 }));
  const R = rng(61); for (let i = 0; i < 520; i++) { const x = (R() - 0.5) * 22, z = (R() - 0.5) * 30; scene.add(slab(0.25 + R() * 0.4, 0.1 + R() * 0.35, 0.25 + R() * 0.4, [0x6f869f, 0x8aa0b6, 0x5d758e][i % 3], [x, 0.1, z], 0.04)); }
  const sq = (side, x, z, color, y) => { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(side, 0.12, side), new THREE.MeshStandardMaterial({ color, roughness: 0.6, transparent: true, opacity: 0.92 })); m.position.y = y; g.add(m); const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry), new THREE.LineBasicMaterial({ color: 0xffffff })); e.position.y = y; g.add(e); g.position.set(x, 0, z); scene.add(g); return g; };
  const jk = sq(3.5, 0, 2.5, 0x2f9bff, 0.55); const ar = sq(4.3, 0, -3.1, 0xff8a3d, 0.55); const ppl = crowd(400, (i, t, r) => ({ ...grid(i, 20, 0.205, 0.205, r, 0.4), y: 0.6, s: 0.16 }), 62); ppl.position.set(0, 0, 1.95); ar.add(ppl);
  const t1 = tagAt(scene, 'Jakarta ± 660 km²', 1.7, '#bfe2ff', 0, 1.5, 3.2); const t2 = tagAt(scene, '± 1.000 km²', 1.7, '#ffd23c', 0, 2.1, -4.6); const c = cam(44);
  return out(scene, c, (t) => { const p = easeOut(range(t, 0.2, 0.6)); jk.scale.setScalar(Math.max(0.001, p)); t1.material.opacity = p; const q = easeOut(range(t, 1.2, 1.7)); ar.scale.setScalar(Math.max(0.001, q)); t2.material.opacity = q; ppl.setCount(400 * range(t, 1.5, 2.6));
    const k = easeInOut(t / 3.25); place(c, [lerp(3, 0.4, k), lerp(15, 18, k), lerp(14, 11, k)], [0, 0, -0.3]); return { bloom: 0.3 }; });
}
// 7-9 countdown: everyone crouches lower
function count(ctx, num, camA, camB, level, dur) {
  const scene = plain(ctx, 12); const h = man(scene, 0, 0, 1.0, 0); const bg = field(700, 28, 0.9, 0.9, () => 0, () => ({ sy: 1 - 0.28 * level })); bg.position.z = -0.8; scene.add(bg);
  const tag = tagAt(scene, num, 1.55, '#ffd23c', 0, 3.38, 0.9); const c = cam(44);
  return out(scene, c, (t) => { const k = easeOut(range(t, 0, 0.35)); const d = level * k + (level - 0.33) * (1 - k); pose(h, t, { drop: -0.22 * d, chest: [0.35 * d, 0, 0], head: [-0.3 * d, 0, 0], lHip: [-0.95 * d, 0, 0.1], rHip: [-0.95 * d, 0, -0.1], lKn: [1.6 * d, 0, 0], rKn: [1.6 * d, 0, 0], lAn: [-0.65 * d, 0, 0], rAn: [-0.65 * d, 0, 0], lSh: [0.7 * d, 0, 0.3], rSh: [0.7 * d, 0, -0.3] }); h.setMouth(0.2 + 0.15 * level); bg.update(t); pop(tag, 6.2, 1.55, easeOut(range(t, 0, 0.2)));
    const j = easeOut(t / dur); const s = shake(t, 3 * Math.exp(-t * 6), 7); place(c, [lerp(camA[0], camB[0], j) + s[0] * 5, lerp(camA[1], camB[1], j) + s[1] * 5, lerp(camA[2], camB[2], j)], [0, 1.85, 0.4]); return { dof: { focus: Math.hypot(camB[0], camB[2] - 1), aperture: 0.001, maxblur: 0.006 }, bloom: 0.4 }; });
}
const s7 = (ctx) => count(ctx, '3', [-2.6, 2.4, 8.6], [-2, 2.3, 7.8], 0.34, 1.0);
const s8 = (ctx) => count(ctx, '2', [2.4, 1.9, 7.8], [1.8, 1.9, 7.0], 0.67, 0.95);
const s9 = (ctx) => count(ctx, '1', [0, 1.3, 7.2], [0, 1.2, 6.2], 1.0, 1.2);
// 10 JUMP!
function s10(ctx) {
  const scene = plain(ctx, 12); const h = man(scene, 0, 0, 1.0, 0); const bg = field(800, 28, 0.9, 0.9, (i, t, r) => { const q = t - 0.12 - r[0] * 0.08; return q < 0 ? 0 : 1.7 * Math.sin(Math.PI * Math.min(1, q / 2.1)); }, (i, t) => ({ sy: t < 0.15 ? 0.75 : 1 })); bg.position.z = -0.8; scene.add(bg);
  const dust = smoke(22, 10, { size: 1.1, spread: 6, rise: 0.4, life: 1.4, color: 0xd9d2bd }); dust.position.set(0, 0.2, 1.4); scene.add(dust); const c = cam(48);
  return out(scene, c, (t) => { const q = range(t, 0.15, 1.8); const y = 1.9 * Math.sin(Math.PI * Math.min(0.62, q * 0.75)); const up = range(t, 0.05, 0.25); h.root.position.y = y; pose(h, t, { lSh: [-0.2, 0, lerp(0.3, 2.6, up)], rSh: [-0.2, 0, -lerp(0.3, 2.6, up)], lHip: [-0.5 * up, 0, 0.15], rHip: [0.15 * up, 0, -0.15], lKn: [0.9 * up, 0, 0], rKn: [0.5 * up, 0, 0], head: [-0.1, 0, 0] }); h.setMouth(0.8); bg.update(t); dust.update(t - 0.15);
    const s = shake(t, t < 0.7 ? 4 : 1, 10); place(c, [1.2 + s[0] * 8, lerp(0.7, 1.1, t / 1.7) + s[1] * 8, lerp(8.2, 8.8, t / 1.7)], [0, lerp(1.8, 2.8, easeOut(t / 1.2)), 0.2]); return { bloom: 0.4 }; });
}
function bigNum(scene) { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const x = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, toneMapped: false })); s.renderOrder = 20; scene.add(s); return { s, draw: (str) => { x.fillStyle = '#0c1626'; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#ffd23c'; x.textAlign = 'center'; x.font = '700 128px Cap, sans-serif'; x.fillText(str, 512, 172, 980); tx.needsUpdate = true; } }; }
// 11 together about sixty million tonnes: the whole crowd lands on a giant scale
function s11(ctx) {
  const scene = plain(ctx, 12); const plat = new THREE.Group(); scene.add(plat); plat.add(slab(9, 0.6, 5, 0x3d4755, [0, 0.75, 0], 0.15, { metalness: 0.6, roughness: 0.4 })); scene.add(slab(7, 0.5, 4, 0xd64535, [0, 0.2, 0]));
  const pile = crowd(330, (i, t, r) => { const L = Math.floor(i / 66); return { x: ((i % 11) - 5) * 0.72 + (r[0] - 0.5) * 0.2 + (L % 2) * 0.2, y: 1.05 + L * 0.78, z: (Math.floor((i % 66) / 11) - 2.5) * 0.72 + (r[1] - 0.5) * 0.2, s: 0.8 }; }, 111); plat.add(pile);
  const n = bigNum(scene); n.s.scale.set(7.8, 1.95, 1); n.s.position.set(0, 7.3, 1); const c = cam(46);
  return out(scene, c, (t) => { pile.update(t); pile.setCount(330 * easeOut(range(t, 0.05, 1.5))); plat.position.y = -0.28 * easeInOut(range(t, 0.2, 1.8)); const v = Math.round(60 * easeOut(range(t, 0.3, 2.2))); n.draw(`${v.toLocaleString('id-ID')} JUTA TON`);
    const k = easeInOut(t / 3.2); place(c, [lerp(6, 2, k), lerp(5, 5.6, k), lerp(19, 17.5, k)], [0, 3.3, 0]); return { bloom: 0.4 }; });
}
// 12 sounds terrifying: a nervous man, the ground cracking
function s12(ctx) {
  const scene = plain(ctx, 8, 0x4a3a52, 0x9a6a6a, 0xf0b080); const h = man(scene, 0, 0, 0.8, 0.12); const R = rng(12);
  const cr = []; for (let k = 0; k < 7; k++) { let p = V(0, 0.03, 0.9); const a = k / 7 * Math.PI * 2 + 0.3; for (let j = 0; j < 5; j++) { const q = p.clone().add(V(Math.cos(a + (R() - 0.5)) * 0.7, 0, Math.sin(a + (R() - 0.5)) * 0.7)); const l = line(p, q, 0.05 - j * 0.008, 0x231a14); scene.add(l); cr.push({ l, j }); p = q; } }
  const bg = field(420, 22, 1.0, 1.0, () => 0); bg.position.z = -5; scene.add(bg); const c = cam(44);
  return out(scene, c, (t) => { cr.forEach(({ l, j }) => { l.visible = t > 0.1 + j * 0.14; }); const j = Math.sin(t * 38) * 0.02; h.root.position.x = j; pose(h, t, { head: [0.3, 0.25 * Math.sin(t * 5), 0], lSh: [-0.5, 0, 0.7], rSh: [-0.5, 0, -0.7], lEl: [-1.3, 0, 0], rEl: [-1.3, 0, 0] }); h.setMouth(0.55); bg.update(t);
    const s = shake(t, 3.5, 12); place(c, [0.6 + s[0] * 8, 3.4 + s[1] * 8, lerp(7.6, 6.6, t / 1.8)], [0, 1.1, 0.4]); return { dof: { focus: 6.4, aperture: 0.0015, maxblur: 0.007 }, bloom: 0.3 }; });
}
// 13 but the Earth...
function s13(ctx) {
  const scene = space(ctx); const w = world(scene, 3.4); const c = cam(44); const sun = glowSprite(0xfff0c8, 7); sun.position.set(-9, 6, -14); scene.add(sun);
  return out(scene, c, (t) => { w.spin(t); sun.material.opacity = range(t, 0.2, 1.2); place(c, [lerp(-5, -2, easeOut(t / 1.7)), lerp(0, 1.5, t / 1.7), lerp(13, 17, easeOut(t / 1.7))], [0, 0.3, 0]); return { bloom: 0.65 }; });
}
// 14 a hundred trillion times heavier
function s14(ctx) {
  const scene = space(ctx); const w = world(scene, 3.4); w.g.position.y = -0.6; const cr = dots(3.4, 200, 0.13, 0.07); w.g.add(cr);
  const t1 = tagAt(scene, '100 TRILIUN ×', 1.4, '#ffd23c', 0, 6.1, 1); const t2 = tagAt(scene, 'lebih berat', 1.0, '#ffffff', 0, 4.75, 1); const c = cam(46);
  return out(scene, c, (t) => { w.spin(t + 1.7); cr.update(0); pop(t1, 5.6, 1.4, easeOut(range(t, 0.1, 0.4))); pop(t2, 4, 1.0, easeOut(range(t, 0.7, 1.0))); place(c, [lerp(1.5, 0, t / 2.65), 2.6, lerp(19.5, 17, t / 2.65)], [0, 1.1, 0]); return { bloom: 0.55 }; });
}
// close on the top of the globe
function limb(ctx) { const scene = space(ctx, 8); const w = world(scene, 14); w.g.position.y = -14; const cr = jumpers(14, w.g, 90, 0.095, 0.75); return { scene, w, cr }; }
// 15 everybody jumps
function s15(ctx) {
  const { scene, w, cr } = limb(ctx); const ar = arrow(0x2ee36a, 2); scene.add(ar); const tag = tagAt(scene, 'LOMPAT', 1.6, '#2ee36a', 0, 6.3, 0); const c = cam(46);
  return out(scene, c, (t) => { w.spin(0); const h = 1.5 * easeOut(range(t, 0.15, 1.1)); cr.update(h); ar.set(0.6 + h); ar.position.set(2.9, 1.2 + h, 0.5); tag.material.opacity = range(t, 0.2, 0.5); place(c, [lerp(-2, 0, t / 1.45), 3.2, lerp(16, 15, t / 1.45)], [0, 2.4, 0]); return { bloom: 0.45 }; });
}
// 16 the Earth is pushed the other way
function s16(ctx) {
  const { scene, w, cr } = limb(ctx); const up = arrow(0x2ee36a, 2); scene.add(up); const dn = arrow(0xff3b30, 2.4); dn.rotation.z = Math.PI; scene.add(dn); const tag = tagAt(scene, 'BUMI TERDORONG', 1.9, '#ff6a5a', 0, 6.8, 0); const ghost = line(V(-7, 0, 1), V(7, 0, 1), 0.025, 0xffffff); scene.add(ghost); const c = cam(46);
  return out(scene, c, (t) => { w.spin(0); const k = easeOut(range(t, 0.3, 1.5)); cr.update(1.5 + 0.9 * k); w.g.position.y = -14 - 0.9 * k; up.set(2); up.position.set(2.9, 3.2 + 0.6 * k, 0.5); dn.set(0.5 + 1.4 * k); dn.position.set(-2.6, -1.1 - 0.9 * k, 2.8); tag.material.opacity = range(t, 0.9, 1.2); ghost.visible = false;
    const s = shake(t, t < 1 ? 2 : 0.3, 16); place(c, [s[0] * 8, 3.2 + s[1] * 8, lerp(16, 17.5, t / 2.35)], [0, 1.8, 0]); return { bloom: 0.45 }; });
}
function lens() { const g = new THREE.Group(); const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.16, 20, 72), new THREE.MeshStandardMaterial({ color: 0xd6dce3, metalness: 1, roughness: 0.2 })); g.add(rim); const gl = new THREE.Mesh(new THREE.CircleGeometry(1.45, 64), new THREE.MeshPhysicalMaterial({ color: 0x9fd6ff, transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false })); g.add(gl); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2.2, 20), new THREE.MeshStandardMaterial({ color: 0x23262d, roughness: 0.5 })); h.position.set(1.8, -1.8, 0); h.rotation.z = Math.PI / 4; g.add(h); return g; }
// 17 how far?
function s17(ctx) {
  const { scene, w, cr } = limb(ctx); const L = lens(); scene.add(L); const q = tagAt(scene, 'seberapa jauh?', 1.7, '#ffffff', 0, 4.6, 1); const c = cam(46);
  return out(scene, c, (t) => { w.spin(0); cr.update(0); const k = easeOut(range(t, 0, 0.8)); L.position.set(lerp(7, -0.2, k), lerp(5, 0.9, k), 5); q.material.opacity = range(t, 0.4, 0.7); const j = easeIn(range(t, 0.8, 1.65)); place(c, [lerp(0, -0.2, j), lerp(3.2, 1.1, j), lerp(16, 8.6, j)], [lerp(0, -0.2, j), lerp(2.2, 1.2, j), 2]); return { bloom: 0.45 }; });
}
function micro(ctx) { const scene = mk(ctx, 6, [-4, 6, 8], 2.2); noGround(scene); setSky(scene, 0x05061a, 0x151040, 0x2a1a5c, 0x05061a); scene.environmentIntensity = 0.6; const R = rng(18); for (let i = 0; i < 50; i++) { const g = glowSprite([0x6a8cff, 0xb070ff, 0x50d0ff][i % 3], 0.4 + R() * 2.2); g.position.set((R() - 0.5) * 30, (R() - 0.5) * 40, -10 - R() * 15); g.material.opacity = 0.25; scene.add(g); } return scene; }
// 18 only about the width of two protons
function s18(ctx) {
  const scene = micro(ctx); const a = proton(1.15), b = proton(1.15); scene.add(a, b); const bar = line(V(-2.3, -1.9, 0), V(2.3, -1.9, 0), 0.06, 0xffd23c); scene.add(bar); const caps = [-2.3, 2.3].map(x => { const l = line(V(x, -2.25, 0), V(x, -1.55, 0), 0.06, 0xffd23c); scene.add(l); return l; });
  const t1 = tagAt(scene, '2 PROTON', 1.5, '#ffd23c', 0, 3.6, 0); const t2 = tagAt(scene, '± 0,000000000000003 m', 0.62, '#ffffff', 0, 2.35, 0); const c = cam(44);
  return out(scene, c, (t) => { const p = easeOut(range(t, 0.2, 0.8)), q = easeOut(range(t, 0.9, 1.5)); a.position.set(lerp(-7, -1.15, p), 0.05 * Math.sin(t * 5), 0); b.position.set(lerp(7, 1.15, q), 0.05 * Math.cos(t * 5), 0); b.visible = q > 0; a.rotation.y = t * 0.6; b.rotation.y = -t * 0.6; bar.visible = t > 1.55; caps.forEach(l => { l.visible = bar.visible; }); pop(t1, 6, 1.5, easeOut(range(t, 1.6, 1.9))); t2.material.opacity = range(t, 2.1, 2.4);
    const s = shake(t, t > 1.5 && t < 2.1 ? 4 : 0.4, 18); place(c, [s[0] * 8, 0.3 + s[1] * 8, lerp(15, 13.5, t / 2.95)], [0, 0.4, 0]); return { bloom: 0.75 }; });
}
// 19 far smaller than one atom
function s19(ctx) {
  const scene = micro(ctx); const at = atom(3); scene.add(at); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 10, 60), new THREE.MeshBasicMaterial({ color: 0xffd23c, toneMapped: false, depthTest: false, transparent: true })); ring.renderOrder = 12; scene.add(ring); const tag = tagAt(scene, 'SATU ATOM', 1.2, '#9fe0ff', 0, 5.2, 0); const c = cam(44);
  return out(scene, c, (t) => { at.update(t); const p = easeOut(range(t, 1.2, 1.55)); ring.visible = p > 0; ring.scale.setScalar(lerp(3, 1, p)); tag.material.opacity = range(t, 1.6, 1.9); const k = easeOut(t / 2.85); place(c, [lerp(1, 0, k), 0.6, lerp(7, 20, k)], [0, 0.8, 0]); return { bloom: 0.8 }; });
}
// 20 and that is not all
function s20(ctx) {
  const scene = plain(ctx, 8); const h = man(scene, 0, 0, 0.8, -0.1); const bg = field(500, 25, 0.95, 0.95, () => 0); bg.position.z = -3.5; scene.add(bg); const c = cam(40);
  return out(scene, c, (t) => { const k = easeOut(range(t, 0.05, 0.45)); pose(h, t, { head: [0.05, 0.1, -0.1 * k], rSh: [-1.0 * k, 0, -0.45], rEl: [-1.75 * k, 0, 0] }); h.setMouth(0.28); bg.update(t); place(c, [lerp(-0.7, -0.3, t / 2), 2.15, lerp(5.8, 4.6, easeInOut(t / 2))], [0, 1.7, 0.5]); return { dof: { focus: 4.4, aperture: 0.003, maxblur: 0.009 }, bloom: 0.3 }; });
}
// 21 once they land
function s21(ctx) {
  const scene = plain(ctx, 12); const bg = field(800, 28, 0.9, 0.9, (i, t, r) => Math.max(0, 2.2 * (1 - ((t + r[0] * 0.06) / 0.85) ** 2)), (i, t) => ({ sy: t > 0.82 && t < 1.05 ? 0.78 : 1 })); scene.add(bg);
  const puffs = [-4, 0, 4].map((x, i) => { const d = smoke(16, 21 + i, { size: 1.2, spread: 5, rise: 0.4, life: 1.2, color: 0xd9d2bd }); d.position.set(x, 0.3, 1); scene.add(d); return d; }); const c = cam(48);
  return out(scene, c, (t) => { bg.update(t); puffs.forEach(d => d.update(t - 0.85)); const s = shake(t, t > 0.85 ? 7 * Math.exp(-(t - 0.85) * 4) : 0.3, 21); place(c, [3 + s[0] * 10, 2.4 + s[1] * 10, 10.5], [0, 1.4, -2]); return { bloom: 0.3 }; });
}
// 22 gravity brings people and Earth together again
function s22(ctx) {
  const { scene, w, cr } = limb(ctx); const dn = arrow(0x2ee36a, 2); dn.rotation.z = Math.PI; scene.add(dn); const up = arrow(0xff3b30, 2); scene.add(up); const tag = tagAt(scene, 'GRAVITASI', 1.2, '#ffd23c', 0, 7.2, 0); const c = cam(46);
  return out(scene, c, (t) => { w.spin(0); const k = easeInOut(range(t, 0.5, 3.0)); const h = lerp(2.4, 0, k), e = lerp(0.9, 0, k); cr.update(h); w.g.position.y = -14 - e; const len = 0.4 + 1.6 * (1 - k); dn.visible = up.visible = k < 0.98; dn.set(len); dn.position.set(2.9, 3.6 - e + h * 0.4, 0.5); up.set(len); up.position.set(-2.6, -2.4 - e, 2.8); tag.material.opacity = range(t, 0.2, 0.5); place(c, [lerp(2, -1, t / 3.5), 3.2, lerp(17.5, 16, t / 3.5)], [0, 1.8, 0]); return { bloom: 0.45 }; });
}
function ghostRing(r) { const m = new THREE.MeshBasicMaterial({ color: 0xffd23c, toneMapped: false, transparent: true, depthTest: false }); const g = new THREE.Group(); for (let i = 0; i < 48; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 6, 6, Math.PI / 48), m); s.rotation.z = i * Math.PI / 24; g.add(s); } g.renderOrder = 12; return g; }
// 23 the Earth returns to where it was
function s23(ctx) {
  const scene = space(ctx); const w = world(scene, 3.2); const gr = ghostRing(3.42); scene.add(gr); const v = tick(1.6); v.position.set(0, 5.4, 1); scene.add(v); const tag = tagAt(scene, 'posisi semula', 0.95, '#ffd23c', 0, -4.4, 2); const c = cam(46);
  return out(scene, c, (t) => { w.spin(t); const k = easeInOut(range(t, 0.2, 1.4)); w.g.position.y = lerp(-1.3, 0, k); const p = easeOut(range(t, 1.4, 1.7)); v.visible = p > 0; v.scale.setScalar(lerp(2, 1, p)); tag.visible = false; place(c, [lerp(-1.5, 0, t / 2.6), 1.6, lerp(18, 16.5, t / 2.6)], [0, 0.4, 0]); return { bloom: 0.55 }; });
}
// 24 so, can a billion people move the Earth?
function s24(ctx) {
  const scene = space(ctx); const w = world(scene, 3.2); w.g.position.y = -0.8; const cr = jumpers(3.2, w.g, 260, 0.3, 0.14); const q = tagAt(scene, '?', 2.2, '#ffd23c', 0, 5.2, 1); const c = cam(46);
  return out(scene, c, (t) => { w.spin(t); cr.update(0.35 * Math.abs(Math.sin(t * 4))); pop(q, 8.8, 2.2, easeOut(range(t, 1.6, 1.9))); const k = easeInOut(t / 3.85); place(c, [lerp(-6, 3, k), lerp(4, 2.2, k), lerp(16, 17, k)], [0, 1, 0]); return { bloom: 0.55 }; });
}
// 25 yes... but only for a moment: stopwatch
function s25(ctx) {
  const scene = space(ctx); const w = world(scene, 2.3); w.g.position.set(0, -2.6, -1);
  const sw = new THREE.Group(); sw.position.set(0, 2.3, 2); scene.add(sw); const metal = new THREE.MeshStandardMaterial({ color: 0xd6dce3, metalness: 1, roughness: 0.2 }); sw.add(new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.15, 20, 72), metal)); const face = new THREE.Mesh(new THREE.CircleGeometry(1.32, 64), new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.6 })); sw.add(face); const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 20), metal); knob.position.y = 1.68; sw.add(knob);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const m = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.03), new THREE.MeshBasicMaterial({ color: 0x20252c })); m.position.set(Math.sin(a) * 1.08, Math.cos(a) * 1.08, 0.04); m.rotation.z = -a; sw.add(m); }
  const hand = new THREE.Group(); hand.position.z = 0.1; const hm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.1, 0.04), new THREE.MeshBasicMaterial({ color: 0xe23b34 })); hm.position.y = 0.45; hand.add(hm); sw.add(hand);
  const v = tick(1.5); v.position.set(0, 5.3, 2); scene.add(v); const tag = tagAt(scene, 'cuma sebentar', 0.95, '#ffd23c', 0, 5.3, 2); const c = cam(46);
  return out(scene, c, (t) => { w.spin(t); w.g.position.y = -2.6 - 0.35 * Math.sin(Math.PI * range(t, 0.15, 0.9)); hand.rotation.z = -easeOut(range(t, 0.1, 2.9)) * 2.2; const p = easeOut(range(t, 0.1, 0.4)); v.visible = p > 0 && t < 1.15; v.scale.setScalar(lerp(2, 1, p)); tag.visible = t >= 1.15; tag.material.opacity = range(t, 1.15, 1.4); const k = easeOut(range(t, 1.0, 1.5)); sw.scale.setScalar(0.3 + 0.7 * k); sw.visible = t > 1.0; place(c, [lerp(1, -0.5, t / 3.15), 1.8, lerp(16, 14.5, t / 3.15)], [0, 1.2, 0]); return { bloom: 0.5 }; });
}
// 26 the much harder part?
function s26(ctx) {
  const scene = plain(ctx, 10); const h = man(scene, 0, 0, 0.6, 0.05); const bg = field(700, 28, 0.9, 0.9, () => 0); bg.position.z = -0.5; scene.add(bg); const c = cam(42);
  const side = crowd(10, (i) => ({ x: (i < 5 ? -1 : 1) * (0.95 + (i % 5) * 0.28), y: 0, z: 0.7 - (i % 5) * 0.4 }), 26); scene.add(side);
  return out(scene, c, (t) => { const k = easeOut(range(t, 0.1, 0.6)); pose(h, t, { head: [0.1, 0.35 * Math.sin(t * 4), 0], lSh: [-0.3, 0, 0.55], rSh: [-0.3, 0, -0.55], lEl: [-1.2 * k, 0, 0], rEl: [-1.2 * k, 0, 0] }); h.setMouth(0.2); place(c, [0, lerp(2.4, 4.6, easeInOut(t / 1.7)), lerp(5.4, 7.6, t / 1.7)], [0, 1.3, 0]); return { dof: { focus: 7, aperture: 0.0008, maxblur: 0.005 }, bloom: 0.3 }; });
}
const CARS = [0xe23b34, 0x2f9bff, 0xffc21f, 0x37c96b, 0xf2f2f2, 0xa86bff];
// 27 telling a billion people to go home: endless traffic
function s27(ctx) {
  const scene = mk(ctx, 18); setSky(scene, 0x35508a, 0x9a82b4, 0xffbd86, 0x4a5560); scene.add(slab(160, 1, 160, 0x565c66, [0, -0.52, 0], 0.2, { roughness: 0.95 }));
  const R = rng(27); const base = CARS.map(col => car(col)); for (let r = 0; r < 15; r++) for (let k = -3; k <= 3; k++) { const m = base[Math.floor(R() * base.length)].clone(); m.rotation.y = Math.PI / 2; m.position.set(k * 2.4, 0, -r * 4.3 + 6 + (R() - 0.5) * 0.7); scene.add(m); }
  for (let x = -7.2; x <= 7.2; x += 2.4) scene.add(slab(0.1, 0.02, 80, 0xf2f2f2, [x + 1.2, 0, -25], 0.005));
  const walk = crowd(260, (i, t, r) => ({ x: (i % 8 - 3.5) * 2.4 + 1.2, y: 0.07 * Math.abs(Math.sin(t * 8 + i)), z: ((r[0] * 55 - t * 1.4 + 550) % 55) - 47, s: 0.75, yaw: Math.PI }), 27); scene.add(walk);
  const tag = tagAt(scene, 'MACET TOTAL', 3.2, '#ff6a5a', 0, 7.6, -12); const c = cam(48);
  return out(scene, c, (t) => { walk.update(t); pop(tag, 12.8, 3.2, easeOut(range(t, 0.7, 1.0))); const k = easeInOut(t / 1.95); place(c, [lerp(1, -1, k), lerp(7, 11, k), lerp(15, 18, k)], [0, 1, -9]); return { bloom: 0.35 }; });
}
// 28 ...HOME!
function s28(ctx) {
  const scene = plain(ctx, 10, 0x35508a, 0x9a82b4, 0xffbd86); const h = man(scene, -0.25, 0, 1.2, 0.5); const mp = megaphone(); scene.add(mp); const bg = field(600, 26, 0.9, 0.9, () => 0); bg.position.z = -2.2; scene.add(bg);
  const waves = [0, 1, 2].map(() => { const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.022, 8, 40), new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, toneMapped: false })); scene.add(w); return w; });
  const tag = tagAt(scene, 'PULANG!', 0.6, '#ffd23c', 0.15, 3.45, 1.4); const c = cam(44);
  return out(scene, c, (t) => { pose(h, t, { chest: [0.08, 0, 0], head: [0, 0, 0] }); const hp = h.j.head.getWorldPosition(new THREE.Vector3()); const dir = V(Math.sin(0.5), 0, Math.cos(0.5)); const mpos = hp.clone().addScaledVector(dir, 0.32).add(V(0, -0.08, 0)); mp.position.copy(mpos); mp.rotation.y = 0.5; ikArm(h, 'r', mpos.clone().add(V(-0.02, -0.14, 0)), V(mpos.x - 1, 0.9, mpos.z - 0.3), V(0, 0, 1), 0.36, 0.4); h.setMouth(0.7); bg.update(t);
    waves.forEach((w, i) => { const q = ((t - 0.35) * 1.8 - i / 3 + 3) % 1; w.visible = t > 0.35; w.position.copy(mpos).addScaledVector(dir, 0.65 + q * 1.4); w.rotation.y = 0.5; w.scale.setScalar(0.7 + q * 1.8); w.material.opacity = 1 - q; });
    pop(tag, 2.4, 0.6, easeOut(range(t, 0.15, 0.4))); const s = shake(t, t > 0.2 && t < 0.8 ? 4 : 0.4, 28); place(c, [0.7 + s[0] * 5, 2.3 + s[1] * 5, lerp(7.2, 6.6, t / 1.4)], [0.15, 2.0, 1]); return { dof: { focus: 5.6, aperture: 0.0015, maxblur: 0.007 }, bloom: 0.35 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24, s25, s26, s27, s28];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
