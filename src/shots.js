import * as THREE from 'three';
import { glowSprite, sparks, smoke } from './props.js';
import { label, noGround, setSky, rng, stars } from './space.js';
import { cross, ruler } from './fall.js';
import { slab, line, puffClouds, tick, balloon } from './whale.js';
import { droplets } from './cloud.js';
import { gauge } from './space.js';
import { crowd } from './crowd.js';
import { hero, SUPER, FLAIL } from './ketapel.js';
import { chili, thumb, button, bubble, cursor } from './sambal.js';
import { kerupuk, pieces, cracks, scale, rush, paper, bag } from './kerupuk.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[27.06, 27.39, 27.56, 27.83]];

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
function air(ctx) { const scene = mk(ctx, 20); setSky(scene, 0x1c5cb4, 0x5ca4e8, 0xdcf2ff, 0x5ca4e8); noGround(scene); return scene; }
const HANG = (t) => ({ lSh: [-2.95, 0, 0.28], rSh: [-2.95, 0, -0.28], lEl: [-0.12, 0, 0], rEl: [-0.12, 0, 0], lHip: [0.1 + Math.sin(t * 3) * 0.06, 0, 0.1], rHip: [0.1 - Math.sin(t * 3) * 0.06, 0, -0.1], lKn: [0.2, 0, 0], rKn: [0.2, 0, 0] });
// a diver hanging from a kerupuk by four straps
function diver(scene, rr = 2.6, sc = 1, drop = 3.2, seed = 3) {
  const g = new THREE.Group(); scene.add(g); const hand = 1.55 * sc;
  const k = kerupuk(rr, 0.16, { seed }); k.position.y = hand + drop; g.add(k);
  const cr = cracks(rr, 8, 7); cr.position.y = 0.06; k.add(cr);
  const h = hero(sc, { helmet: true }); g.add(h);
  const st = [0, 1, 2, 3].map(() => { const l = line(V(0, 0, 0), V(0, 1, 0), 0.03 + 0.02 * sc, 0xf4f4f4); g.add(l); return l; });
  const set = (t, warp = 0, crack = 0, hang = true) => {
    k.warp(warp); cr.warp(warp); cr.set(crack); if (hang) h.pose(HANG(t));
    st.forEach((l, i) => { const a = i * Math.PI / 2 + Math.PI / 4; l.set(V(0, h.position.y + hand, 0), V(Math.cos(a) * rr * 0.96, k.position.y, Math.sin(a) * rr * 0.96)); });
  };
  set(0); return { g, k, h, cr, st, set };
}

// =============== shots ===============
// 1 hook: can a giant kerupuk be a parachute?
function s1(ctx) {
  const scene = air(ctx); puffClouds(scene, 9, 21, [-18, 18, -2, 16, -22, -8], 1.7); const d = diver(scene, 2.6, 1, 3.2, 3); d.g.position.y = 6.2; const flow = rush(scene, 26, 5, [-9, 9, -2, 18, -6, 4], 2); const tag = tagAt(scene, 'KERUPUK = PARASUT', 1.6, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { d.set(t, 0.45); d.g.rotation.z = Math.sin(t * 2.2) * 0.05; flow(5 * t, 1, 0.6); popH(tag, 1.6, easeOut(range(t, 1.5, 1.8))); const w = easeInOut(t / 3.15); place(c, [lerp(-2.5, 1.5, w), 15, lerp(21, 17.5, w)], [0, 8.4, 0]); pin(c, tag, 0.8); return { bloom: 0.35 }; });
}
// 2 many people think it can
function s2(ctx) {
  const scene = studio(ctx, SKY, 0x8fcf6a, 18); const k = kerupuk(3.8, 0.2, { seed: 4 }); k.rotation.x = Math.PI / 2 - 0.25; add(scene, k, 0, 8.2, -8.5);
  const cr = crowd(60, (i, t, r) => ({ x: (i % 10 - 4.5) * 1.0 + (r[0] - 0.5) * 0.5, y: Math.max(0, Math.sin(t * 10 + r[1] * 6)) * 0.28, z: 2 - Math.floor(i / 10) * 1.05, yaw: (r[2] - 0.5) * 0.7, s: 1.1 }), 22); scene.add(cr); const tag = tagAt(scene, 'PASTI BISA!', 1.3, '#6dff8c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); k.position.y = 8.2 + Math.sin(t * 3) * 0.12; popH(tag, 1.3, easeOut(range(t, 0.5, 0.75))); place(c, [lerp(3, 0, t / 2.45), 6.5, lerp(21, 19, t / 2.45)], [0, 3.8, -2]); pin(c, tag, 0.72); return { bloom: 0.35 }; });
}
// 3 wide and light
function s3(ctx) {
  const scene = studio(ctx, SKY, 0xbfe6f8, 18); const k = kerupuk(3.8, 0.2, { seed: 6 }); k.rotation.x = Math.PI / 2 - 0.5; add(scene, k, 0, 9.4, 0); const b = add(scene, balloon(1.5, 0xff4d6d), 0, 17.2, 0); const str = line(V(0, 15.3, 0), V(0, 10.0, 0.2), 0.045, 0xe9edf2); scene.add(str);
  const rl = ruler(-3.8, 3.8, 0xffd23c, 0.1); rl.rotation.z = -Math.PI / 2; rl.position.set(0, 4.9, 0.6); scene.add(rl); const t1 = tagAt(scene, 'LEBAR!', 1.3, '#ffd23c', 0, 0, 0), t2 = tagAt(scene, 'RINGAN!', 1.3, '#9be7ff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { rl.set(easeOut(range(t, 0.1, 0.7))); popH(t1, 1.3, easeOut(range(t, 0.35, 0.6))); popH(t2, 1.3, easeOut(range(t, 1.15, 1.4))); const bob = Math.sin(t * 3) * 0.2; b.position.y = 17.2 + bob; k.position.y = 9.4 + bob; str.set(V(0, 15.3 + bob, 0), V(0, 10.0 + bob, 0.2)); const w = easeInOut(t / 2.05); place(c, [lerp(-3, 2, w), 9.5, lerp(27, 25, w)], [0, 9.4, 0]); pin(c, t1, -0.22); pin(c, t2, 0.8); return { bloom: 0.35 }; });
}
// 4 without a parachute: 200 km/h
function s4(ctx) {
  const scene = air(ctx); const h = hero(1.45, { helmet: true }); add(scene, h, 0, 5.4, 0); const flow = rush(scene, 70, 9, [-10, 10, -6, 18, -4, 6], 2.6); const g = gauge(); scene.add(g); g.scale.setScalar(3.6); const c = cam(46);
  return out(scene, c, (t) => { h.pose(FLAIL(t * 1.4)); h.h.setMouth(0.8); h.rotation.z = Math.sin(t * 3) * 0.12; flow(30 * t, 1 + 0.8 * easeOut(range(t, 0, 1.2))); g.set(200 * easeOut(range(t, 0.25, 3.2))); const s = shake(t, 2.5, 4); place(c, [s[0] * 8, 5.6 + s[1] * 8, 15], [0, 5.2, 0]); pin(c, g, 0.6, 12); return { bloom: 0.35 }; });
}
// 5 nine metres wide
function s5(ctx) {
  const scene = studio(ctx, SKY, 0x8fcf6a, 22); const k = kerupuk(4.5, 0.2, { seed: 7 }); k.rotation.x = Math.PI / 2; add(scene, k, 1.0, 4.7, -2); const h = hero(1.0); add(scene, h, -5.0, 0.9, 0); h.pose({ rSh: [-2.5, 0, -0.25] });
  const rl = ruler(-4.5, 4.5, 0xffd23c, 0.1); rl.rotation.z = -Math.PI / 2; rl.position.set(1.0, 10.6, -1.8); scene.add(rl); const tag = tagAt(scene, '9 METER', 1.7, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { h.h.setMouth(0.4); rl.set(easeOut(range(t, 0.4, 1.5))); popH(tag, 1.7, easeOut(range(t, 2.2, 2.5))); const w = easeInOut(t / 3.8); place(c, [lerp(-2, 2, w), 6.5, lerp(28, 25, w)], [0.3, 5.6, 0]); pin(c, tag, 0.78); return { bloom: 0.35 }; });
}
// 6 only one centimetre thick
function s6(ctx) {
  const scene = studio(ctx, SKY, 0xc8e9f9, 16); const k = kerupuk(3.2, 0.56, { seed: 8 }); add(scene, k, 0, 0.32, 0);
  const rl = ruler(0.0, 0.62, 0xffd23c, 0.03); rl.position.set(1.15, 0, 3.15); scene.add(rl); const tag = tagAt(scene, '1 CM', 1.2, '#ffd23c', 0, 0, 0); const c = cam(40);
  return out(scene, c, (t) => { rl.set(easeOut(range(t, 0.2, 0.8))); popH(tag, 1.2, easeOut(range(t, 0.9, 1.15))); const w = easeInOut(t / 2.65); place(c, [lerp(3.6, 2.6, w), lerp(1.1, 0.85, w), lerp(7.2, 6.0, w)], [1.0, 0.36, 3.0]); pin(c, tag, 0.62, 12); return { bloom: 0.3 }; });
}
// 7/8 balance scale: kerupuk vs you
function weigh(ctx, thick) {
  const scene = studio(ctx, SKY, 0xd5ecf8, 18); const sc = scale(3.6); scene.add(sc);
  const k = kerupuk(2.0, 0.14, { seed: 9 }); k.position.set(0, 0.35, 0); sc.left.add(k); const h = hero(0.9); h.position.set(0, 0.95, 0); sc.right.add(h); h.pose({}); return { scene, sc, k, h };
}
function s7(ctx) {
  const { scene, sc, k, h } = weigh(ctx, false); const tag = tagAt(scene, 'HAMPIR SAMA!', 1.3, '#6dff8c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { sc.set(-0.3 * Math.exp(-t * 2.0) * Math.cos(t * 8) + 0.03); h.pose({ lSh: [-0.6, 0, 0.5] }); h.h.setMouth(0.3); popH(tag, 1.3, easeOut(range(t, 0.7, 0.95))); place(c, [lerp(-2, 1, t / 1.55), 8.4, 29], [0, 5.3, 0]); pin(c, tag, 0.8); return { bloom: 0.3 }; });
}
function s8(ctx) {
  const { scene, sc, k, h } = weigh(ctx, true); const tag = tagAt(scene, '3 CM', 1.5, '#ffd23c', 0, 0, 0), x = cross(3.4); x.position.set(0, 8.6, 2); scene.add(x); const dead = tagAt(scene, 'TAMAT!', 1.6, '#ff5a4a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const e = easeInOut(range(t, 0.2, 0.9)); k.scale.y = lerp(1, 6.4, e); k.position.y = 0.11 + 0.1 * k.scale.y; const a = lerp(0.03, 0.42, easeIn(range(t, 0.55, 1.1))) + Math.sin(t * 9) * 0.03 * range(t, 1.1, 1.9) * Math.exp(-(t - 1.1) * 1.5); sc.set(a); h.pose(FLAIL(t * 0.9)); h.h.setMouth(0.8); popH(tag, 1.5, easeOut(range(t, 0.45, 0.7))); const q = easeOut(range(t, 1.75, 2.0)); x.visible = q > 0; x.scale.setScalar(lerp(2, 1, q)); popH(dead, 1.6, q); place(c, [lerp(1, -1, t / 3.35), 8.4, 29], [0, 5.3, 0]); pin(c, tag, 0.8); pin(c, dead, 0.55); return { bloom: 0.3 }; });
}
// 9 whatever the size, still falls too fast
function s9(ctx) {
  const scene = studio(ctx, SKY, 0x7cc05a, 24); puffClouds(scene, 10, 33, [-20, 20, 12, 30, -24, -6], 1.8); const d = diver(scene, 3.3, 1.1, 3.6, 5); const flow = rush(scene, 44, 12, [-9, 9, 0, 34, -4, 5], 3); const tag = tagAt(scene, 'TERLALU CEPAT!', 1.3, '#ff6a5a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const u = range(t, 0, 4.37); d.g.position.y = lerp(27, 4.4, easeIn(u) * 0.55 + u * 0.45); d.set(t, 0.45); flow(36 * t, 1.8); popH(tag, 1.3, easeOut(range(t, 2.5, 2.75))); const s = shake(t, 2, 8); place(c, [s[0] * 8, 5 + s[1] * 8, 24], [0, 10, 0]); pin(c, tag, 0.78); return { bloom: 0.35 }; });
}
// 10 but there is a crunchy problem
function s10(ctx) {
  const scene = studio(ctx, WARM, 0xc99a66, 16); const k = kerupuk(3.0, 0.2, { seed: 11 }); k.rotation.x = Math.PI / 2 - 0.15; add(scene, k, 0, 5.4, 0); const sg = warn(scene);
  const sp = sparks(120, { speed: 2.5, spread: 2.2, gravity: -7, life: 1.4, size: 0.12, seed: 5, dir: V(0, -0.2, 1), color: [1, 0.8, 0.35] }); sp.position.set(0, 5.4, 1); scene.add(sp); const c = cam(46);
  return out(scene, c, (t) => { k.rotation.z = Math.sin(t * 2.4) * 0.05; sg(10.4, 1.6 * easeOut(range(t, 0.55, 0.85))); sp.update(t); const w = easeInOut(t / 2.93); place(c, [lerp(-3, 1, w), 6.2, lerp(21, 17.5, w)], [0, 6.0, 0]); return { bloom: 0.45 }; });
}
// 11 the kerupuk is brittle
function s11(ctx) {
  const scene = studio(ctx, WARM, 0xc99a66, 16); const k = kerupuk(2.9, 0.2, { seed: 12 }); k.rotation.x = Math.PI / 2; const cr = cracks(2.9, 9, 8); cr.position.y = 0.1; k.add(cr); add(scene, k, 0, 5.4, 0); const tag = tagAt(scene, 'RAPUH!', 1.7, '#ff5a4a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.set(easeOut(range(t, 0.2, 1.1))); k.rotation.z = Math.sin(t * 38) * 0.015 * range(t, 0.3, 1.2); popH(tag, 1.7, easeOut(range(t, 0.6, 0.85))); place(c, [lerp(-1.5, 0.5, t / 1.4), 5.6, lerp(19, 15.5, easeInOut(t / 1.4))], [0, 5.4, 0]); pin(c, tag, 0.78); return { bloom: 0.4 }; });
}
// 12 hang under it and it probably goes...
function s12(ctx) {
  const scene = air(ctx); puffClouds(scene, 9, 21, [-18, 18, -2, 16, -22, -8], 1.7); const d = diver(scene, 2.9, 1.1, 3.4, 12); d.g.position.y = 6.5; const c = cam(46);
  return out(scene, c, (t) => { const u = easeIn(range(t, 0.2, 3.3)); d.set(t, lerp(0.1, -0.5, u), range(t, 0.6, 3.3)); const tr = range(t, 2.0, 3.4); d.g.position.x = Math.sin(t * 34) * 0.05 * tr; d.g.rotation.z = Math.sin(t * 2) * 0.04; const w = easeInOut(t / 3.5); place(c, [lerp(-3, 1.5, w), 15.5, lerp(22, 17.5, w)], [0, 8.2, 0]); return { bloom: 0.35 }; });
}
// 13 KRAK!
function s13(ctx) {
  const scene = air(ctx); puffClouds(scene, 9, 21, [-18, 18, -2, 16, -22, -8], 1.7); const d = diver(scene, 2.9, 1.1, 3.4, 12); d.g.position.y = 6.5; const pc = pieces(2.9, 0.18, 7, { seed: 6 }); pc.position.copy(d.k.position); d.g.add(pc);
  const sp = sparks(160, { speed: 6, spread: 2.5, gravity: -5, life: 1, size: 0.14, seed: 7, dir: V(0, 0.3, 1), color: [1, 0.8, 0.35] }); sp.position.copy(d.k.position).add(d.g.position); scene.add(sp); const tag = tagAt(scene, 'KRAK!', 2.2, '#ff4a3c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const b = t >= 0.3; d.set(t, -0.5, 1, false); d.k.visible = !b; pc.visible = b; d.st.forEach(l => { l.visible = !b; }); pc.set(range(t, 0.3, 1.0)); const f = Math.max(0, t - 0.3); d.h.position.y = -16 * f * f; d.h.pose(b ? FLAIL(t * 1.6) : HANG(t)); d.h.h.setMouth(b ? 0.9 : 0); sp.visible = b; sp.update(f); const q = easeOut(range(t, 0.3, 0.45)); popH(tag, 2.2, q); const s = shake(t, b ? 7 : 1, 3); place(c, [1.5 + s[0] * 8, 15.5 + s[1] * 8, 17.5], [0, 8.2, 0]); pin(c, tag, 0.72); return { bloom: 0.5 }; });
}
// 14 and in a cloud it gets soggy
function s14(ctx) {
  const scene = air(ctx); puffClouds(scene, 12, 41, [-14, 14, 0, 18, -14, -4], 1.9); const d = diver(scene, 2.9, 1.1, 3.4, 14); d.g.position.y = 7; const dr = droplets(260, [13, 11, 7], 7, 0.09); dr.position.set(0, 8, 0); scene.add(dr); const tag = tagAt(scene, 'MELEMPEM!', 1.4, '#ffffff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { dr.update(t); const sag = easeInOut(range(t, 0.5, 3.2)); d.set(t, lerp(0.3, 1.1, sag), 0); d.k.tint(sag); popH(tag, 1.4, easeOut(range(t, 2.9, 3.15))); const w = easeInOut(t / 4.15); place(c, [lerp(-5, 3, w), 9.2, lerp(21, 15.5, w)], [0, 8.2, 0]); pin(c, tag, 0.78); return { bloom: 0.3 }; });
}
// 15 so can a kerupuk be a parachute?
function s15(ctx) {
  const scene = studio(ctx, SKY, 0x8fcf6a, 18); const h = hero(2.0, { helmet: true }); add(scene, h, -2.6, 1.8, 0); const k = kerupuk(2.4, 0.16, { seed: 15 }); k.rotation.x = Math.PI / 2 - 0.2; add(scene, k, 2.8, 5.4, 0); const bb = add(scene, bubble(3.2, 2.4), -2.6, 7.4, 0); const q = label('?', 2.4, '#2a1008'); q.position.set(-2.6, 7.4, 0.7); scene.add(q); const c = cam(46);
  return out(scene, c, (t) => { h.pose({ rSh: [-1.35, 0, -0.35], rEl: [-2.0, 0, 0], head: [0.1, 0.25, 0.18] }); h.h.setMouth(0.1); popO(bb, easeOut(range(t, 0.3, 0.6))); q.visible = t > 0.3; k.position.y = 5.4 + Math.sin(t * 2.6) * 0.15; place(c, [lerp(1.5, -0.5, t / 2.6), 5.2, lerp(19, 17, t / 2.6)], [0, 4.6, 0]); return { bloom: 0.35 }; });
}
// 16 on paper, yes
function s16(ctx) {
  const scene = studio(ctx, SKY, 0xd5ecf8, 16); const p = paper(7.6, 9.6); add(scene, p, 0, 5.6, 0); p.rotation.y = -0.1; const bl = new THREE.MeshBasicMaterial({ color: 0x1f5fbf, toneMapped: false });
  const ell = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.07, 8, 64), bl); ell.scale.y = 0.42; ell.position.set(0, 2.4, 0.09); p.add(ell);
  const ls = [-1.8, -0.6, 0.6, 1.8].map(x => { const l = line(V(x, 2.3, 0.09), V(x * 0.15, -0.9, 0.09), 0.05, 0x1f5fbf); l.material = bl; p.add(l); return l; });
  const man = [new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.07, 8, 28), bl)]; man[0].position.set(0, -1.5, 0.09); p.add(man[0]);
  [[V(0, -1.9, 0.09), V(0, -3.4, 0.09)], [V(0, -2.3, 0.09), V(-0.8, -1.0, 0.09)], [V(0, -2.3, 0.09), V(0.8, -1.0, 0.09)], [V(0, -3.4, 0.09), V(-0.6, -4.3, 0.09)], [V(0, -3.4, 0.09), V(0.6, -4.3, 0.09)]].forEach(([a, b]) => { const l = line(a, b, 0.07, 0x1f5fbf); l.material = bl; p.add(l); man.push(l); });
  const ok = tick(3.2); ok.position.set(3.4, 9.2, 2); scene.add(ok); const tag = tagAt(scene, 'BISA.', 1.7, '#6dff8c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { ell.visible = t > 0.1; ls.forEach(l => { l.visible = t > 0.45; }); man.forEach(m => { m.visible = t > 0.75; }); const o = easeOut(range(t, 1.05, 1.3)); ok.visible = o > 0; ok.scale.setScalar(lerp(2, 1, o)); popH(tag, 1.7, o); place(c, [lerp(-1.5, 1, t / 2.05), 6.4, lerp(20, 17.5, t / 2.05)], [0, 6.0, 0]); pin(c, tag, 0.7); return { bloom: 0.3 }; });
}
// 17 in the sky you just fall holding a snack
function s17(ctx) {
  const scene = air(ctx); const h = hero(1.45, { helmet: true }); add(scene, h, 0, 5.4, 0); const flow = rush(scene, 60, 19, [-10, 10, -6, 18, -4, 6], 2.6); const pc = pieces(1.3, 0.12, 5, { seed: 8 }); pc.position.set(0, 5.4, 0.5); pc.set(0.3); scene.add(pc); const bg = add(scene, bag(1.3), 2.4, 6.4, 0.6); const c = cam(46);
  return out(scene, c, (t) => { h.pose(FLAIL(t * 1.2)); h.h.setMouth(0.9); h.rotation.z = Math.sin(t * 3) * 0.12; flow(26 * t, 1.5); pc.rotation.set(t * 1.5, t * 2.1, t * 0.9); bg.rotation.z = Math.sin(t * 5) * 0.5; bg.position.y = 6.4 + Math.sin(t * 6) * 0.3; const s = shake(t, 2, 6); place(c, [s[0] * 8, 5.6 + s[1] * 8, 15.5], [0, 5.2, 0]); return { bloom: 0.35 }; });
}
// 18 favourite kerupuk? write in the comments
function s18(ctx) {
  const scene = studio(ctx, RED, 0x6a3428); const cols = [0xf3c96a, 0xf6b4c2, 0xeee6cc, 0xb87a3c]; const ks = cols.map((col, i) => { const k = kerupuk(1.05, 0.14, { seed: 20 + i, color: col }); k.rotation.x = Math.PI / 2 - 0.2; add(scene, k, (i - 1.5) * 2.7, 1.6, 0); return k; });
  const bb = add(scene, bubble(7.2, 2.2), 0, 7.6, 0); const txt = label('kerupuk favoritmu?', 1.15, '#2a1008'); txt.position.set(0, 7.6, 0.7); scene.add(txt); const kom = tagAt(scene, 'TULIS DI KOMEN!', 1.35, '#ffd23c', 0, 5.0, 0.5); const c = cam(46);
  return out(scene, c, (t) => { ks.forEach((k, i) => { const p = easeOut(range(t, 0.1 + i * 0.16, 0.35 + i * 0.16)); k.visible = p > 0; k.position.y = 1.6 + Math.max(0, Math.sin(t * 7 - i * 0.9)) * 0.45; k.rotation.z = Math.sin(t * 4 + i) * 0.1; }); const b = easeOut(range(t, 0.4, 0.65)); popO(bb, b); txt.visible = b > 0; popH(kom, 1.35, easeOut(range(t, 1.5, 1.75))); place(c, [lerp(1.5, 0, t / 2.55), 4.6, lerp(25, 23, t / 2.55)], [0, 4.2, 0]); return { bloom: 0.45 }; });
}
// 19 like, subscribe, follow, comment
function s19(ctx) {
  const scene = studio(ctx, [0x14103a, 0x3a2a8a, 0xb060c0], 0x2a2250); const th = add(scene, thumb(1), 0, 8.0, 0, 1.4); const sb = add(scene, button('SUBSCRIBE', 0xe81c1c, 6, 1.5), 0, 5.4, 0); const fw = add(scene, button('+ FOLLOW', 0x1f8fff, 4.6, 1.3), 0, 3.4, 0); const cm = add(scene, bubble(5.6, 1.5, 0xffffff), 0, 1.4, 0); const ct = label('KOMEN', 1.1, '#2a1008'); ct.position.set(0, 1.4, 0.5); scene.add(ct);
  const cur = add(scene, cursor(1), 3.5, 2, 1.5); const sp = sparks(150, { speed: 8, spread: 3, gravity: -4, life: 1.2, size: 0.2, seed: 18, dir: V(0, 0.4, 1), color: [1, 0.85, 0.35] }); sp.position.set(0, 6, 0.5); scene.add(sp); const kr = add(scene, kerupuk(1.0, 0.12, { seed: 31 }), -3.4, 7.2, 0); kr.rotation.x = Math.PI / 2 - 0.2; const c = cam(46);
  return out(scene, c, (t) => { popO(th, easeOut(range(t, 0.7, 0.95)), 1.4 * (1 + 0.05 * Math.sin(t * 9))); popO(sb, easeOut(range(t, 1.05, 1.3)), 1 - 0.1 * Math.sin(Math.PI * range(t, 1.5, 1.75))); popO(fw, easeOut(range(t, 1.75, 2.0)), 1 - 0.1 * Math.sin(Math.PI * range(t, 2.2, 2.45))); const q = easeOut(range(t, 2.4, 2.65)); popO(cm, q); ct.visible = q > 0; const m = easeInOut(range(t, 1.3, 1.6)), n = easeInOut(range(t, 2.05, 2.4)); cur.position.set(lerp(lerp(4, 1.6, m), 1.3, n), lerp(lerp(1.5, 5.3, m), 3.3, n), 1.2); kr.rotation.z = Math.sin(t * 7) * 0.25; sp.update(t - 1.6); place(c, [lerp(1.5, 0, t / 2.98), 5.3, lerp(22, 20, t / 2.98)], [0, 4.6, 0]); return { bloom: 0.5 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
