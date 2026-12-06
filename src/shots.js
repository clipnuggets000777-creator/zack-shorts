import * as THREE from 'three';
import { glowSprite, sparks, smoke } from './props.js';
import { label, noGround, setSky, rng, stars, earth } from './space.js';
import { cross, ruler } from './fall.js';
import { slab, line, puffClouds, tick, balloon } from './whale.js';
import { droplets } from './cloud.js';
import { gauge } from './space.js';
import { crowd } from './crowd.js';
import { hero, SUPER, FLAIL } from './ketapel.js';
import { chili, thumb, button, bubble, cursor, thermo } from './sambal.js';
import { rush } from './kerupuk.js';
import { magnet, nail, ship, bridge, ironBar, earthCut } from './magnet.js';
import { acacia, car } from './props.js';
import { building } from './fall.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[18.38, 18.71, 18.88, 19.15]];

// =============== helpers ===============
const mk = (ctx, sh = 14, sun = [-8, 14, 11], I = 2.1) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
const popH = (s, h, p) => { const k = lerp(1.6, 1, p); s.visible = p > 0; s.scale.set(h * 4 * k, h * k, 1); };
const popO = (o, p, s = 1) => { o.visible = p > 0; o.scale.setScalar(s * lerp(1.7, 1, p)); };
const add = (scene, o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); return o; };
function studio(ctx, c, floor, sh = 14) { const scene = mk(ctx, sh); setSky(scene, c[0], c[1], c[2], floor); scene.add(slab(90, 0.4, 90, floor, [0, -0.21, 0], 0.1, { roughness: 1 })); return scene; }
const BLUE = [0x1a2c4c, 0x2f4d7c, 0x6a8ab8], WARM = [0x6e2f14, 0xc4702a, 0xffd59a], SKY = [0x1f63c0, 0x62a8ec, 0xd9f0ff], RED = [0x2a0508, 0x7a1612, 0xe0663a];
const warn = (scene) => { const sign = new THREE.Group(); const tri = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 3), new THREE.MeshStandardMaterial({ color: 0xffc21f, emissive: 0xff9a00, emissiveIntensity: 0.8 })); tri.rotation.x = Math.PI / 2; tri.rotation.y = Math.PI; sign.add(tri); scene.add(sign); const ex = tagAt(scene, '!', 1, '#2a1400', 0, 0, 0); return (y, s) => { sign.visible = ex.visible = s > 0; sign.scale.setScalar(s); sign.position.set(0, y, 0); ex.position.set(0, y - 0.15 * s, 0.6); ex.scale.set(4.6 * s, 1.15 * s, 1); }; };

// put a sprite at a fixed screen spot (ny: -1 bottom .. 1 top), d units in front of the camera
const pin = (c, sp, ny, d = 16) => { c.updateMatrixWorld(true); sp.position.copy(V(0, ny, 0.5).unproject(c).sub(c.position).normalize().multiplyScalar(d).add(c.position)); };



// =============== scene helpers ===============
const day = (ctx, sh = 22) => studio(ctx, SKY, 0x8fcf6a, sh);
const put = (scene, o, x, y, z, s = 1, ry = 0) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = ry; o.userData.y0 = y; scene.add(o); return o; };
const startLine = (scene, x) => { const l = slab(0.25, 0.03, 5, 0xffffff, [x, 0.07, 0], 0); l.castShadow = false; scene.add(l); return l; };
const sweat = (scene) => glowSprite(0x8fd8ff, 1);

// =============== magnet scene helpers ===============
const spc = (ctx, sh = 30) => { const scene = mk(ctx, sh); noGround(scene); setSky(scene, 0x0a1230, 0x1c3a78, 0x4a7ac0, 0x0a1230); scene.add(stars(500, 7, 0.3)); return scene; };
const mg = (scene, s, x, y, z = 0) => { const m = magnet(s); m.position.set(x, y, z); scene.add(m); return m; };
const wob = (o, t, a = 0.25, f = 6, ph = 0) => { o.rotation.z = Math.sin(t * f + ph) * a; o.rotation.x = Math.cos(t * f * 0.8 + ph) * a * 0.6; };
const climb = (o, y0, y1, t, a, b) => { const p = easeIn(range(t, a, b)); o.position.y = lerp(y0, y1, p); return p; };

// =============== shots ===============
// 1 hook: a giant magnet over the Earth
function s1(ctx) {
  const scene = spc(ctx); add(scene, earth(5), 0, -4, 0); const m = mg(scene, 1.5, 0, 4.2); const pl = rush(scene, 22, 3, [-3, 3, 1.3, 4.1, -1, 1], 0.9); const tag = tagAt(scene, 'MAGNET RAKSASA', 1.7, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { m.position.y = 4.2 + Math.sin(t * 2.2) * 0.12; pl(t * 3, 1, easeOut(range(t, 0.6, 1.0))); const w = easeInOut(t / 3.3); place(c, [lerp(3, 0, w), lerp(5, 1.5, w), lerp(38, 33, w)], [0, 1.0, 0]); popH(tag, 1.7, easeOut(range(t, 0.95, 1.2))); pin(c, tag, 0.84); return { bloom: 0.4 }; });
}
// 2 many people think it can
function s2(ctx) {
  const scene = day(ctx, 18); const cr = crowd(60, (i, t, r) => ({ x: (i % 10 - 4.5) * 1.0 + (r[0] - 0.5) * 0.5, y: Math.max(0, Math.sin(t * 8 + r[1] * 6)) * 0.2, z: 2 - Math.floor(i / 10) * 1.05, yaw: (r[2] - 0.5) * 0.7, s: 1.1 }), 22); scene.add(cr);
  const bb = add(scene, bubble(7.4, 5.2), 0, 8.2, -4); const mm = magnet(0.7); mm.position.set(0, 7.2, -3.6); mm.scale.setScalar(0.7); scene.add(mm); const ee = add(scene, earth(1.1), 0, 6.0, -3.6); const tag = tagAt(scene, 'BISA!', 1.6, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); popO(bb, easeOut(range(t, 0.35, 0.6))); mm.visible = ee.visible = t > 0.4; mm.position.y = 6.6 + Math.sin(t * 3) * 0.15; popH(tag, 1.6, easeOut(range(t, 1.0, 1.25))); place(c, [lerp(2, 0, t / 1.9), 6.4, lerp(22, 20, t / 1.9)], [0, 4.4, -2]); pin(c, tag, 0.72); return { bloom: 0.35 }; });
}
// 3 magnets love iron: nails fly to it
function s3(ctx) {
  const scene = day(ctx, 20); const m = mg(scene, 0.7, 0, 3.0); const ns = Array.from({ length: 8 }, (_, i) => { const n = nail(1.0); const sx = i % 2 ? 1 : -1; n.userData = { x0: (i - 3.5) * 1.1, z0: (i % 3) * 0.7 - 0.5, sx, k: Math.floor(i / 2), a: 0.15 + i * 0.12 }; scene.add(n); return n; }); const c = cam(46);
  return out(scene, c, (t) => { m.rotation.z = Math.sin(t * 5) * 0.02; ns.forEach((n) => { const u = n.userData; const p = easeIn(range(t, u.a, u.a + 0.9)); const tx = u.sx * 1.6 * 0.7 + (u.k % 2 ? 0.1 : -0.1), ty = 2.2; n.position.set(lerp(u.x0 * 0.6, tx, p), lerp(0.7, ty, p) + Math.sin(p * Math.PI) * 1.2, lerp(u.z0, 0, p)); n.rotation.z = (1 - p) * (u.sx * 1.4) + (p >= 1 ? 0 : 0); }); place(c, [lerp(1.2, 0, t / 2.0), 3.0, lerp(12.5, 11, t / 2.0)], [0, 3.0, 0]); return { bloom: 0.4 }; });
}
// 4 iron is 32% of the Earth
function s4(ctx) {
  const scene = spc(ctx); const e = add(scene, earthCut(5), 0, -1, 0); e.crust.forEach(q => { q.visible = true; }); const tag = tagAt(scene, 'BESI = 32% BUMI', 1.6, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { e.pulse(t, 0.2); const w = easeInOut(t / 3.0); place(c, [lerp(-2, 2, w), lerp(5, 2, w), lerp(27, 23, w)], [0, -0.5, 0]); popH(tag, 1.6, easeOut(range(t, 0.55, 0.8))); pin(c, tag, 0.82); return { bloom: 0.4 }; });
}
// 5 buried deep in the ground
function s5(ctx) {
  const scene = spc(ctx); const e = add(scene, earthCut(5), 0, 0, 0); e.crust.forEach(q => { q.visible = false; }); const tag = tagAt(scene, 'TERKUBUR DALAM', 1.6, '#ffd23c', 0, 0, 0); const ring = glowSprite(0xffffff, 1); ring.position.set(0, 0, 1.2); scene.add(ring); const c = cam(46);
  return out(scene, c, (t) => { e.pulse(t, 0.2); const w = easeInOut(t / 3.4); place(c, [lerp(1, -1, w), lerp(2, 0.5, w), lerp(19, 15, w)], [0, 0, 0]); popH(tag, 1.6, easeOut(range(t, 0.95, 1.2))); pin(c, tag, 0.82); ring.visible = false; return { bloom: 0.4 }; });
}
// 6 the crust only has 5%
function s6(ctx) {
  const scene = spc(ctx); const e = add(scene, earthCut(5), 0, 0, 0); e.deep.forEach(q => { q.visible = false; }); const tag = tagAt(scene, 'KERAK = 5% BESI', 1.5, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { e.pulse(t, 0.1); const w = easeInOut(t / 2.9); place(c, [lerp(-0.6, 0.6, w), 4.9, lerp(10, 8, w)], [0, 4.7, 0]); popH(tag, 1.5, easeOut(range(t, 1.0, 1.25))); pin(c, tag, 0.78); return { bloom: 0.35 }; });
}
// 7 come on, pull everything! (then dip to black)
function s7(ctx) {
  const scene = spc(ctx); const e = add(scene, earth(5), 0, -4, 0); const m = mg(scene, 1.5, 0, 6.6); const pl = rush(scene, 30, 5, [-3.2, 3.2, 1.3, 6.4, -1, 1], 1.4); const c = cam(46);
  return out(scene, c, (t) => { m.position.y = lerp(6.6, 3.4, easeIn(range(t, 0, 1.9))); const s = shake(t, 1.0, 3.5); e.position.x = s[0] * 0.5; pl(t * 7, 1.6, 1); place(c, [s[0] * 3, 2 + s[1] * 3, lerp(36, 28, easeIn(t / 2.1))], [0, 0.5, 0]); return { bloom: 0.5 }; });
}
// 8 but the core is 5000 degrees
function s8(ctx) {
  const scene = spc(ctx); const e = add(scene, earthCut(5), 0, 0, 0); const th = add(scene, thermo(6), -2.7, -3.4, 4, 0.7); const tag = tagAt(scene, '5.000°C', 2.0, '#ff7a3a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { e.pulse(t, 1); th.set(easeOut(range(t, 0.3, 2.6))); const s = shake(t, 3.4, 2); place(c, [s[0] * 2, 0.5 + s[1] * 2, lerp(21, 17, t / 4.2)], [0, 0, 0]); popH(tag, 2.0, easeOut(range(t, 1.2, 1.45))); pin(c, tag, 0.78); return { bloom: 0.7 }; });
}
// 9 iron hotter than 770 degrees
function s9(ctx) {
  const scene = studio(ctx, [0x2a1208, 0x5a2810, 0x9a5020], 0x2a1a10, 14); scene.add(slab(5.2, 1.0, 2.6, 0x6e6a66, [0, 0.5, 0], 0.1)); const bar = add(scene, ironBar(3, 0.6), 0.5, 1.3, 0); const th = add(scene, thermo(4), -1.6, 0.6, 1, 0.55); const tag = tagAt(scene, '770°C', 2.0, '#ff9a3a', 0, 0, 0); const sp = sparks(120, { speed: 2.4, spread: 0.6, gravity: -2, life: 1.2, size: 0.07, seed: 4, dir: V(0, 1, 0), color: [1, 0.6, 0.2] }); sp.position.set(0, 1.7, 0); scene.add(sp); const c = cam(46);
  return out(scene, c, (t) => { const k = easeInOut(range(t, 0.2, 2.2)); bar.heat(k); th.set(k); sp.update(t); const s = shake(t, 1.8, 1.5); place(c, [lerp(-0.4, 0.4, t / 2.5) + s[0], 2.6, lerp(11, 9.5, t / 2.5)], [0, 1.5, 0]); popH(tag, 2.0, easeOut(range(t, 1.35, 1.6))); pin(c, tag, 0.78, 12); return { bloom: 0.7, exposure: 1.0 }; });
}
// 10 it loses its magnetism: the cold nail jumps, the hot bar stays
function s10(ctx) {
  const scene = studio(ctx, [0x2a1208, 0x5a2810, 0x9a5020], 0x2a1a10, 14); const m = mg(scene, 0.8, 0, 3.0); const nl = add(scene, nail(1.2), -1.28, 0.7, 0); const bar = add(scene, ironBar(3, 0.5), 1.3, 0.35, 0); bar.heat(1); const x = cross(1.8); x.position.set(1.3, 1.3, 1); scene.add(x); const c = cam(46);
  return out(scene, c, (t) => { const p = easeIn(range(t, 0.3, 1.0)); nl.position.set(-1.28, lerp(0.7, 2.1, p), 0); nl.rotation.z = (1 - p) * 0.6; bar.rotation.z = Math.sin(t * 2) * 0.01; const q = easeOut(range(t, 1.2, 1.45)); x.visible = q > 0; x.scale.setScalar(lerp(2, 1, q)); place(c, [lerp(0.5, 0, t / 2.5), 2.2, lerp(12.5, 11.5, t / 2.5)], [0, 1.9, 0]); return { bloom: 0.6 }; });
}
// 11 so the iron in the core is not pulled
function s11(ctx) {
  const scene = spc(ctx); const e = add(scene, earthCut(5), 0, -3, 0); const m = mg(scene, 1.4, 0, 4.8); const pl = rush(scene, 24, 6, [-3, 3, 2.3, 4.6, -1, 1], 1.0); const x = cross(4); x.position.set(0, -3, 3); scene.add(x); const c = cam(46);
  return out(scene, c, (t) => { e.pulse(t, 0.8); m.position.y = 4.8 + Math.sin(t * 3) * 0.1; pl(t * 4, 1, 1); const q = easeOut(range(t, 1.0, 1.25)); x.visible = q > 0; x.scale.setScalar(lerp(2, 1, q)); e.core.position.x = Math.sin(t * 40) * 0.05 * range(t, 0, 1); place(c, [lerp(1.5, 0, t / 3), 3, lerp(31, 28, t / 3)], [0, 0.8, 0]); return { bloom: 0.5 }; });
}
// 12 cars float up to the magnet
function s12(ctx) {
  const scene = day(ctx, 30); const m = mg(scene, 2.2, 0, 15); const colors = [0xd8403a, 0x3b82d6, 0xf2b632]; const cs = colors.map((col, i) => { const o = car(col); o.scale.setScalar(1.0); o.position.set([-3.4, 0.4, 3.6][i], 0.3, [1, -1.5, 1.2][i]); o.rotation.y = [0.3, -0.2, 0.5][i]; scene.add(o); return o; }); const pl = rush(scene, 26, 7, [-6, 6, 1, 14, -2, 2], 1.2); const c = cam(46);
  return out(scene, c, (t) => { cs.forEach((o, i) => { const p = climb(o, 0.3, 12.2 - i * 0.3, t, 0.2 + i * 0.35, 1.7 + i * 0.35); wob(o, t, 0.2 * range(t, 0.2 + i * 0.35, 0.9 + i * 0.35), 7, i); }); pl(t * 8, 1.3, easeOut(range(t, 0.1, 0.5))); place(c, [lerp(1.5, 0, t / 2.3), 5.8, lerp(30, 27, t / 2.3)], [0, 8.4, 0]); return { bloom: 0.45 }; });
}
// 13 bridge, ship, nails
function s13(ctx) {
  const scene = day(ctx, 30); const m = mg(scene, 2.2, 0, 16); const br = add(scene, bridge(0.62), 0, 0.5, -3); const sh = add(scene, ship(0.62), -1.8, 0.7, 3.5); const nails = Array.from({ length: 8 }, (_, i) => { const n = nail(1.2); n.position.set(2.6 + (i % 4) * 0.55, 0.5, 4 + Math.floor(i / 4) * 0.6); scene.add(n); return n; }); const pl = rush(scene, 24, 8, [-6, 6, 1, 15, -2, 2], 1.2); const c = cam(46);
  return out(scene, c, (t) => { climb(br, 0.5, 12.8, t, 0.05, 1.4); wob(br, t, 0.08, 5, 1); climb(sh, 0.7, 12.0, t, 0.6, 2.0); wob(sh, t, 0.1, 6, 2); nails.forEach((n, i) => { climb(n, 0.5, 12.4 + (i % 3) * 0.3, t, 1.3 + i * 0.05, 2.6); wob(n, t, 0.2, 8, i); }); pl(t * 8, 1.3, easeOut(range(t, 0.1, 0.4))); place(c, [lerp(-1, 1, t / 3.4), 6.2, lerp(31, 29, t / 3.4)], [0, 8.4, 0]); return { bloom: 0.45 }; });
}
// 14 can the magnet pull all the iron on Earth?
function s14(ctx) {
  const scene = spc(ctx); add(scene, earth(5), 0, -4, 0); const m = mg(scene, 1.5, 0, 4.2); const pl = rush(scene, 22, 9, [-3, 3, 1.3, 4.1, -1, 1], 0.9); const q = tagAt(scene, '?', 4.2, '#ffd23c', 6.4, 8.0, 0); const c = cam(46);
  return out(scene, c, (t) => { m.position.y = 4.2 + Math.sin(t * 2.2) * 0.12; pl(t * 3, 1, 1); popH(q, 4.2, easeOut(range(t, 0.4, 0.7))); q.scale.set(4.2 * 4 * lerp(1.6, 1, easeOut(range(t, 0.4, 0.7))), 4.2 * lerp(1.6, 1, easeOut(range(t, 0.4, 0.7))), 1); place(c, [lerp(-3, 3, t / 3.3), 5, lerp(34, 32, t / 3.3)], [0, 1.0, 0]); return { bloom: 0.4 }; });
}
// 15 no!
function s15(ctx) {
  const scene = spc(ctx); add(scene, earth(5), 0, -4, 0); mg(scene, 1.5, 0, 4.2); const x = cross(9); x.position.set(0, 3, 4); scene.add(x); const tag = tagAt(scene, 'TIDAK!', 3.2, '#ff4a3a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const q = easeOut(range(t, 0.05, 0.3)); x.visible = q > 0; x.scale.setScalar(lerp(2.2, 1, q)); popH(tag, 3.2, q); const s = shake(t, 0.1, 0.8); place(c, [s[0] * 5, 1.5 + s[1] * 5, lerp(36, 32, t / 1.4)], [0, 1.0, 0]); pin(c, tag, 0.3, 18); return { bloom: 0.5 }; });
}
// 16 it only pulls cold iron on the surface
function s16(ctx) {
  const scene = spc(ctx); add(scene, earth(5), 0, -4, 0); const m = mg(scene, 1.5, 0, 4.2); const cs = [-1.6, 0, 1.6].map((x, i) => { const o = car([0xd8403a, 0x3b82d6, 0xf2b632][i]); o.scale.setScalar(0.5); o.position.set(x, 0.85, 0); scene.add(o); return o; }); const snow = sparks(120, { speed: 1.6, spread: 3, gravity: -0.6, life: 2.0, size: 0.1, seed: 12, dir: V(0, 1, 0), color: [0.7, 0.92, 1] }); snow.position.set(0, 1.2, 1.2); scene.add(snow); const tag = tagAt(scene, 'PERMUKAAN DINGIN', 1.3, '#8fe4ff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { cs.forEach((o, i) => { const p = easeIn(range(t, 0.6 + i * 0.3, 1.9 + i * 0.3)); o.position.y = lerp(1.0, 3.7, p); o.position.x = lerp([-1.6, 0, 1.6][i], [-1.0, 0, 1.0][i], p); wob(o, t, 0.15, 7, i); }); snow.update(t); place(c, [0, lerp(2.5, 3, t / 2.6), lerp(22, 18, t / 2.6)], [0, 1.6, 0]); popH(tag, 1.3, easeOut(range(t, 1.35, 1.6))); pin(c, tag, 0.78, 14); return { bloom: 0.4 }; });
}
// 17 the core is safe
function s17(ctx) {
  const scene = spc(ctx); const e = add(scene, earthCut(5), 0, 0, 0); e.face.visible = true; const tag = tagAt(scene, 'AMAN!', 1.9, '#7dffa0', 0, 0, 0); const sp = sparks(160, { speed: 6, spread: 3, gravity: -3, life: 1.4, size: 0.16, seed: 21, dir: V(0, 0.5, 1), color: [0.5, 1, 0.6] }); sp.position.set(0, 0, 2); scene.add(sp); const c = cam(46);
  return out(scene, c, (t) => { e.pulse(t, 0.25); e.core.position.y = Math.abs(Math.sin(t * 5)) * 0.15; sp.update(Math.max(0, t - 0.6)); place(c, [lerp(-1, 1, t / 2.5), 0.6, lerp(15, 10, easeInOut(t / 2.5))], [0, 0, 0]); popH(tag, 1.9, easeOut(range(t, 0.6, 0.85))); pin(c, tag, 0.76, 12); return { bloom: 0.6 }; });
}
// 18 which thing would you save first?
function s18(ctx) {
  const scene = studio(ctx, RED, 0x6a3428, 20); const m = mg(scene, 1.0, 0, 7.6); const items = [[car(0xd8403a), -3.2, 0.4], [nail(2.0), -1.1, 1], [ship(0.42), 1.3, 0.3], [bridge(0.36), 3.3, 1]]; items[0][0].scale.setScalar(0.9); items.forEach(([o, x]) => { o.position.set(x, 4.0, 0); scene.add(o); }); const pl = rush(scene, 22, 3, [-4, 4, 4.4, 7.2, -1, 1], 1.0); const bb = add(scene, bubble(3.0, 2.6), 3.0, 11.2, 0); const q = label('?', 2.2, '#2a1008'); q.position.set(3.0, 11.2, 0.7); scene.add(q); const tag = tagAt(scene, 'SELAMATKAN APA?', 1.3, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { items.forEach(([o], i) => { o.position.y = 4.0 + Math.sin(t * 3 + i * 1.3) * 0.35; wob(o, t, 0.12, 4, i); }); pl(t * 3, 1, 1); const b = easeOut(range(t, 0.3, 0.55)); popO(bb, b); q.visible = b > 0; popH(tag, 1.5, easeOut(range(t, 1.3, 1.55))); place(c, [lerp(1, 0, t / 3.5), 6.6, lerp(23, 21, t / 3.5)], [0, 6.4, 0]); pin(c, tag, 0.88, 14); return { bloom: 0.45 }; });
}
// 19 comment, like, subscribe, follow
function s19(ctx) {
  const scene = studio(ctx, [0x14103a, 0x3a2a8a, 0xb060c0], 0x2a2250); const th = add(scene, thumb(1), 0, 8.0, 0, 1.4); const sb = add(scene, button('SUBSCRIBE', 0xe81c1c, 6, 1.5), 0, 5.4, 0); const fw = add(scene, button('+ FOLLOW', 0x1f8fff, 4.6, 1.3), 0, 3.4, 0); const cm = add(scene, bubble(5.6, 1.5, 0xffffff), 0, 1.4, 0); const ct = label('KOMEN', 1.1, '#2a1008'); ct.position.set(0, 1.4, 0.5); scene.add(ct);
  const cur = add(scene, cursor(1), 3.5, 2, 1.5); const sp = sparks(150, { speed: 8, spread: 3, gravity: -4, life: 1.2, size: 0.2, seed: 18, dir: V(0, 0.4, 1), color: [1, 0.85, 0.35] }); sp.position.set(0, 6, 0.5); scene.add(sp); const mm = put(scene, magnet(0.5), -3.6, 6.2, 0, 0.5); const c = cam(46);
  return out(scene, c, (t) => { mm.rotation.y = t * 1.4; popO(th, easeOut(range(t, 1.5, 1.75)), 1.4 * (1 + 0.05 * Math.sin(t * 9))); popO(sb, easeOut(range(t, 1.85, 2.1)), 1 - 0.1 * Math.sin(Math.PI * range(t, 2.35, 2.6))); popO(fw, easeOut(range(t, 3.1, 3.35)), 1 - 0.1 * Math.sin(Math.PI * range(t, 3.6, 3.85))); const q = easeOut(range(t, 0.1, 0.35)); popO(cm, q); ct.visible = q > 0; const m = easeInOut(range(t, 1.9, 2.25)), n = easeInOut(range(t, 3.05, 3.45)); cur.position.set(lerp(lerp(4, 1.6, m), 1.3, n), lerp(lerp(1.5, 5.3, m), 3.3, n), 1.2); sp.update(t - 1.9); place(c, [lerp(1.5, 0, t / 4.2), 5.3, lerp(22, 20, t / 4.2)], [0, 4.6, 0]); return { bloom: 0.5 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
