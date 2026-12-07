import * as THREE from 'three';
import { glowSprite, sparks, smoke } from './props.js';
import { label, noGround, setSky, rng, stars, earth } from './space.js';
import { cross, ruler, arrow } from './fall.js';
import { slab, line, puffClouds, tick, balloon } from './whale.js';
import { droplets } from './cloud.js';
import { gauge } from './space.js';
import { crowd } from './crowd.js';
import { hero, SUPER, FLAIL } from './ketapel.js';
import { chili, thumb, button, bubble, cursor, thermo } from './sambal.js';
import { rush } from './kerupuk.js';
import { rope } from './hippo.js';
import { bolt, storm, phone, phoneField, meter, house, socket } from './petir.js';
import { track, posts } from './kura.js';
import { acacia, car } from './props.js';
import { bulb } from './hamster.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { building } from './fall.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[18.77, 19.10, 19.27, 19.54]];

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

// =============== petir scene helpers ===============
const night = (ctx, sh = 30) => studio(ctx, [0x0e1426, 0x24304f, 0x4c5f88], 0x1c2a22, sh);
const flick = (t, f = 7) => (Math.floor(t * f) % 3 !== 2) ? 1 : 0.4;

// =============== shots ===============
// 1 hook: one bolt over a field of phones
function s1(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(18, 3), 0, 17, -6); const b = add(scene, bolt(16, 0.2), 0, 0, -3); const pf = add(scene, phoneField(8, 10, 1.3), 0, 0, 6); const tag = tagAt(scene, '1 PETIR = ? PONSEL', 1.5, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t); b.set(t, k); st.flash(k * 0.8); pf.update(easeOut(range(t, 0.3, 2.8)) * 0.9, t); const w = easeInOut(t / 3.1); place(c, [lerp(2, 0, w), 4.5, lerp(19, 15, w)], [0, 4.2, 0]); popH(tag, 1.5, easeOut(range(t, 1.0, 1.25))); pin(c, tag, 0.84); return { bloom: 0.4 + 0.5 * k }; });
}
// 2 many people think it can
function s2(ctx) {
  const scene = day(ctx, 18); const cr = crowd(60, (i, t, r) => ({ x: (i % 10 - 4.5) * 1.0 + (r[0] - 0.5) * 0.5, y: Math.max(0, Math.sin(t * 8 + r[1] * 6)) * 0.2, z: 2 - Math.floor(i / 10) * 1.05, yaw: (r[2] - 0.5) * 0.7, s: 1.1 }), 22); scene.add(cr);
  const bb = add(scene, bubble(7.4, 5.2, 0x1d2a4a), 0, 8.2, -4); const b = add(scene, bolt(3.6, 0.07), -1.6, 6.0, -3.5); const ph = put(scene, phone(), 1.4, 5.9, -3.5, 0.85); const tag = tagAt(scene, 'BISA!', 1.6, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); popO(bb, easeOut(range(t, 0.2, 0.45))); const on = t > 0.3 ? flick(t, 6) : 0; b.set(t, on); ph.visible = t > 0.3; ph.set(0.3 + 0.5 * Math.abs(Math.sin(t * 3))); popH(tag, 1.6, easeOut(range(t, 0.7, 0.95))); place(c, [lerp(2, 0, t / 1.6), 6.4, lerp(22, 20, t / 1.6)], [0, 4.4, -2]); pin(c, tag, 0.72); return { bloom: 0.35 }; });
}
// 3 lightning is mighty
function s3(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(20, 4), 0, 18, -5); const b = add(scene, bolt(18, 0.3), 0, 0, 0); const sp = sparks(120, { speed: 7, spread: 3, gravity: -5, life: 0.9, size: 0.2, seed: 5, dir: V(0, 1, 0.3), color: [0.7, 0.85, 1] }); scene.add(sp); const tag = tagAt(scene, 'DAHSYAT!', 2.0, '#9ec4ff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 8); b.set(t, k); st.flash(k); sp.update(t); const s = shake(t, 0.2, 1.6); popH(tag, 2.0, easeOut(range(t, 0.5, 0.75))); place(c, [s[0] * 4, 4 + s[1] * 4, lerp(21, 17, t / 2.0)], [0, 8, 0]); pin(c, tag, 0.82); return { bloom: 0.4 + 0.6 * k }; });
}
// 4 1,000 to 5,000 megajoules
function s4(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(18, 5), 0, 17, -6); const b = add(scene, bolt(16, 0.2), 3.6, 0, -2); const m = add(scene, meter(2.4, 0xff9a2a), -1.0, 5.5, 2); const tag = tagAt(scene, '1.000-5.000 MJ', 1.6, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 6); b.set(t, k); st.flash(k * 0.7); m.set(easeOut(range(t, 0.3, 3.0))); popH(tag, 1.6, easeOut(range(t, 1.4, 1.65))); place(c, [lerp(1, -0.5, t / 4.2), 6, lerp(21, 18, t / 4.2)], [0.5, 6, 0]); pin(c, tag, 0.84); return { bloom: 0.4 + 0.4 * k }; });
}
// 5 equal to 280 to 1,300 kWh of electricity
function s5(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(18, 6), 0, 17, -6); const b = add(scene, bolt(16, 0.2), -3, 0, -2); const hs = put(scene, house(), 1.2, 0, 0, 1.3); const t1 = tagAt(scene, '280 kWh', 2.0, '#ffe27a', 0, 0, 0), t2 = tagAt(scene, '1.300 kWh', 2.0, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 6); b.set(t, k); st.flash(k * 0.7); hs.lights(easeOut(range(t, 0.4, 1.4))); popH(t1, 2.0, easeOut(range(t, 1.4, 1.65)) * (t < 3.0 ? 1 : 0)); popH(t2, 2.0, easeOut(range(t, 3.0, 3.25))); place(c, [lerp(-2, 3, t / 5.6), 4.4, lerp(17, 14, t / 5.6)], [0.5, 4.2, 0]); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.45 }; });
}
// 6 come on, plug in millions of phones! (then dip to black)
function s6(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(16, 7), 0, 18, -4); const b = add(scene, bolt(12, 0.22), 0, 6.4, -1); const so = put(scene, socket(1.2), 0, 7.6, 0, 1.0); const plug = new THREE.Group(); plug.add(new THREE.Mesh(new RoundedBoxGeometry(2.8, 2.8, 1.4, 3, 0.2), new THREE.MeshStandardMaterial({ color: 0x222833, roughness: 0.4 }))); for (const x of [-0.5, 0.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, 0.7), new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 1, roughness: 0.2 })); p.position.set(x, 0, -0.9); plug.add(p); } scene.add(plug); const cab = rope(V(0, 0, 0), V(0, 1, 0), 0.18, 0x222833); scene.add(cab); const pf = add(scene, phoneField(9, 10, 1.3), 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 8); b.set(t, 0.5 + 0.5 * k); st.flash(k); const ins = easeIn(range(t, 0.2, 1.0)); plug.position.set(0, 7.6, lerp(6, 0.8, ins)); cab.set(V(0, 7.6, lerp(6, 0.8, ins) + 0.7), V(0, 0.6, 7)); pf.update(easeOut(range(t, 1.0, 1.9)), t); const s = shake(t, 1.0, 2.2); place(c, [s[0] * 3 + lerp(-2, 1, t / 2.0), 7 + s[1] * 3, lerp(20, 17, t / 2.0)], [0, 5, 0]); return { bloom: 0.4 + 0.4 * k }; });
}
// 7 one phone needs about 13 watt-hours
function s7(ctx) {
  const scene = studio(ctx, [0x0e1426, 0x1f3a6a, 0x4c7ab0], 0x16223a, 24); const ph = put(scene, phone(), 0, 0.2, 0, 2.2, 0.0); const sp = sparks(100, { speed: 3, spread: 1.2, gravity: -1, life: 1.2, size: 0.1, seed: 9, dir: V(0, 1, 0.3), color: [0.5, 1, 0.6] }); sp.position.set(0, 3, 1); scene.add(sp); const tag = tagAt(scene, '13 Wh', 2.2, '#4cff7a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { ph.set(easeInOut(range(t, 0.4, 3.2))); ph.rotation.y = Math.sin(t * 1.2) * 0.25; sp.update(t); popH(tag, 2.2, easeOut(range(t, 2.6, 2.85))); place(c, [0, 3.2, lerp(15, 12.5, t / 4.4)], [0, 3.0, 0]); pin(c, tag, 0.84); return { bloom: 0.45 }; });
}
// 8 20,000 to 100,000 phones at most
function s8(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(18, 8), 0, 20, -4); const b = add(scene, bolt(18, 0.25), 0, 0, -5); const pf = add(scene, phoneField(14, 10, 1.0), 0, 0, 0); const tag = tagAt(scene, '20.000-100.000', 1.7, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 6); b.set(t, k); st.flash(k * 0.6); pf.update(easeInOut(range(t, 0.3, 4.2)), t); popH(tag, 1.7, easeOut(range(t, 2.7, 2.95))); place(c, [lerp(-1.5, 1.5, t / 5.7), lerp(23, 19, t / 5.7), lerp(12, 10, t / 5.7)], [0, 0, -1.5]); pin(c, tag, 0.84, 20); return { bloom: 0.4 }; });
}
// 9 not millions yet
function s9(ctx) {
  const scene = night(ctx, 40); const pf = add(scene, phoneField(14, 10, 1.0), 0, 0, 0); const x = cross(8); x.position.set(0, 2, 4); scene.add(x); const tag = tagAt(scene, '1 JUTA', 2.4, '#ff6a5a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { pf.update(0.4 + 0.1 * Math.sin(t * 3), t); popH(tag, 2.6, easeOut(range(t, 0.15, 0.4))); const q = easeOut(range(t, 0.7, 0.95)); x.visible = q > 0; x.scale.setScalar(lerp(2, 1, q)); place(c, [lerp(1, 0, t / 2.2), 21, 10], [0, 0, -1.5]); pin(c, tag, 0.45, 14); pin(c, x, 0.45, 16); x.scale.multiplyScalar(0.55); return { bloom: 0.4 }; });
}
// 10 300 million volts
function s10(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(18, 9), 0, 17, -8); const b = add(scene, bolt(15, 0.2), -4.5, 0, -4); const m = add(scene, meter(2.8, 0xff4a3a), 0.6, 5.2, 2); const tag = tagAt(scene, '300 JUTA VOLT', 1.6, '#ff6a5a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 6); b.set(t, k); st.flash(k * 0.6); m.set(easeOut(range(t, 0.3, 2.0))); m.rotation.z = Math.sin(t * 60) * 0.005 * range(t, 1.8, 2.6); popH(tag, 1.6, easeOut(range(t, 1.2, 1.45))); place(c, [lerp(-0.5, 0.8, t / 2.7), 5.5, lerp(22, 19.5, t / 2.7)], [0, 5.2, 0]); pin(c, tag, 0.84); return { bloom: 0.4 + 0.3 * k }; });
}
// 11 30,000 amperes
function s11(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(18, 10), 0, 17, -8); const b = add(scene, bolt(15, 0.2), 4.5, 0, -4); const m = add(scene, meter(2.8, 0x7dffa0), -0.6, 5.2, 2); const tag = tagAt(scene, '30.000 AMPERE', 1.5, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 6); b.set(t, k); st.flash(k * 0.6); m.set(easeOut(range(t, 0.1, 1.2))); popH(tag, 1.5, easeOut(range(t, 0.45, 0.7))); place(c, [lerp(0.5, -0.5, t / 1.9), 5.5, lerp(21, 19, t / 1.9)], [0, 5.2, 0]); pin(c, tag, 0.84); return { bloom: 0.4 }; });
}
// 12 home electricity is only 120 volts
function s12(ctx) {
  const scene = studio(ctx, [0x1a2438, 0x3a5078, 0x7a98c0], 0x2a3a4a, 24); scene.add(slab(14, 7.4, 0.4, 0xdfe7ef, [0, 4.4, -1.0], 0.1)); const so = put(scene, socket(1.2), -2.4, 4.4, -0.7, 0.9); const m = add(scene, meter(1.8, 0xffd23c), 1.7, 4.5, -0.5); const tag = tagAt(scene, '120 VOLT', 2.0, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { m.set(easeOut(range(t, 0.5, 1.4)) * 0.025); popH(tag, 2.0, easeOut(range(t, 1.3, 1.55))); place(c, [lerp(0.6, -0.4, t / 3.8), 4.6, lerp(15, 13, t / 3.8)], [0, 4.4, 0]); pin(c, tag, 0.84); return { bloom: 0.35 }; });
}
// 13 the phone fries
function s13(ctx) {
  const scene = night(ctx, 40); const b = add(scene, bolt(12, 0.28), 0, 0, 0); const ph = put(scene, phone(), 0, 0.1, 1, 2.2, 0); const sm = smoke(); sm.position.set(0, 4.6, 1); scene.add(sm); const sp = sparks(140, { speed: 5, spread: 2, gravity: -3, life: 1.0, size: 0.15, seed: 11, dir: V(0, 1, 0.3), color: [1, 0.6, 0.2] }); sp.position.set(0, 5, 1.5); scene.add(sp); const fire = glowSprite(0xff7a20, 5); fire.position.set(0, 3.2, 2); scene.add(fire); const tag = tagAt(scene, 'HANGUS!', 2.0, '#ff7a3a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 9); b.set(t, k); ph.burn(easeIn(range(t, 0.3, 1.8))); ph.rotation.y = Math.sin(t * 20) * 0.04 * range(t, 0, 1); fire.visible = t > 0.4; fire.material.opacity = 0.5 + 0.5 * Math.sin(t * 17); sm.update && sm.update(t); sp.update(Math.max(0, t - 0.3)); popH(tag, 2.0, easeOut(range(t, 1.2, 1.45))); place(c, [lerp(-1, 1, t / 2.4), 3.6, lerp(14, 12, t / 2.4)], [0, 3.2, 0]); pin(c, tag, 0.84); return { bloom: 0.6 + 0.4 * k }; });
}
// 14 can one bolt charge millions of phones?
function s14(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(18, 12), 0, 17, -6); const b = add(scene, bolt(16, 0.2), 0, 0, -3); const pf = add(scene, phoneField(8, 10, 1.3), 0, 0, 6); const q = tagAt(scene, '?', 4.2, '#ffd23c', 5.4, 9, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 7); b.set(t, k); st.flash(k * 0.8); pf.update(0.6, t); const p = easeOut(range(t, 0.4, 0.7)); q.scale.set(4.2 * 4 * lerp(1.6, 1, p), 4.2 * lerp(1.6, 1, p), 1); q.visible = p > 0; place(c, [lerp(-3, 3, t / 4.1), 4.5, lerp(18, 16, t / 4.1)], [0, 4.2, 0]); return { bloom: 0.4 + 0.4 * k }; });
}
// 15 no!
function s15(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(18, 13), 0, 17, -6); const b = add(scene, bolt(16, 0.2), 0, 0, -3); const pf = add(scene, phoneField(8, 10, 1.3), 0, 0, 6); const x = cross(9); scene.add(x); const tag = tagAt(scene, 'TIDAK!', 3.0, '#ff4a3a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 7); b.set(t, k); st.flash(k * 0.8); pf.update(0.6, t); const q = easeOut(range(t, 0.05, 0.3)); x.visible = q > 0; x.scale.setScalar(lerp(2.2, 1, q)); popH(tag, 3.0, q); const s = shake(t, 0.1, 0.8); place(c, [s[0] * 5, 4.5 + s[1] * 5, lerp(17, 15, t / 1.1)], [0, 4.2, 0]); pin(c, tag, 0.3, 14); pin(c, x, 0.3, 16); return { bloom: 0.5 }; });
}
// 16 at most tens of thousands, and only in theory
function s16(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(18, 14), 0, 20, -4); const b = add(scene, bolt(18, 0.22), 0, 0, -5); const pf = add(scene, phoneField(14, 10, 1.0), 0, 0, 0); const t1 = tagAt(scene, 'PULUHAN RIBU', 1.7, '#ffd23c', 0, 0, 0), t2 = tagAt(scene, 'CUMA TEORI', 1.7, '#8fe4ff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 6); b.set(t, 0.6 * k); st.flash(k * 0.5); pf.update(0.12, t); popH(t1, 1.7, easeOut(range(t, 0.8, 1.05)) * (t < 2.3 ? 1 : 0)); popH(t2, 1.7, easeOut(range(t, 2.4, 2.65))); place(c, [lerp(1, -1, t / 3.9), lerp(21, 19, t / 3.9), 10], [0, 0, -1.5]); pin(c, t1, 0.84, 20); pin(c, t2, 0.84, 20); return { bloom: 0.4 }; });
}
// 17 otherwise every phone is fried
function s17(ctx) {
  const scene = night(ctx, 40); const st = add(scene, storm(18, 15), 0, 20, -4); const b = add(scene, bolt(18, 0.3), 0, 0, -3); const pf = add(scene, phoneField(14, 10, 1.0), 0, 0, 0); const sm = [-3, 0, 3].map((x, i) => { const g = glowSprite(0xff7a20, 3); g.position.set(x, 0.5, 2 - i); scene.add(g); return g; }); const sp = sparks(160, { speed: 4, spread: 6, gravity: -2, life: 1.2, size: 0.18, seed: 17, dir: V(0, 1, 0), color: [1, 0.55, 0.15] }); sp.position.set(0, 0.5, 0); scene.add(sp); const tag = tagAt(scene, 'HANGUS SEMUA!', 1.7, '#ff7a3a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = flick(t, 8); b.set(t, k); st.flash(k); pf.update(1 - easeIn(range(t, 1.0, 2.8)) * 0.5, t, easeIn(range(t, 0.6, 3.2))); sm.forEach((g, i) => { g.visible = t > 0.7; g.material.opacity = 0.4 + 0.5 * Math.sin(t * 13 + i); }); sp.update(Math.max(0, t - 0.5)); const s = shake(t, 0.5, 1.6); popH(tag, 1.7, easeOut(range(t, 2.1, 2.35))); place(c, [lerp(-1.5, 1.5, t / 3.8) + s[0] * 3, lerp(21, 19, t / 3.8) + s[1] * 3, 10], [0, 0, -1.5]); pin(c, tag, 0.84, 20); return { bloom: 0.6 + 0.4 * k }; });
}
// 18 which thing would you power with lightning? comment
function s18(ctx) {
  const scene = studio(ctx, RED, 0x6a3428); scene.add(slab(8.4, 0.8, 3.6, 0x5a3b22, [0, 3.6, 0], 0.15)); const b = add(scene, bolt(8, 0.14), 0, 4.0, -1.2); const ph = put(scene, phone(), -2.6, 4.0, 0, 1.0); const hs = put(scene, house(), 0.4, 4.0, 0, 0.42); const bl = put(scene, bulb(1.2), 3.0, 4.2, 0, 1.0); const bb = add(scene, bubble(3.0, 2.6), 3.4, 11.4, 0); const q = label('?', 2.2, '#2a1008'); q.position.set(3.4, 11.4, 0.7); scene.add(q); const tag = tagAt(scene, 'ISI DAYA APA?', 1.4, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { b.set(t, flick(t, 6) * 0.8); ph.set(0.5 + 0.4 * Math.sin(t * 2)); hs.lights(0.5 + 0.5 * Math.sin(t * 3)); const bq = easeOut(range(t, 0.3, 0.55)); popO(bb, bq); q.visible = bq > 0; popH(tag, 1.4, easeOut(range(t, 1.5, 1.75))); place(c, [lerp(1, 0, t / 3.3), 6.6, lerp(22, 20, t / 3.3)], [0, 6.4, 0]); pin(c, tag, 0.84, 14); return { bloom: 0.45 }; });
}
// 19 comment, like, subscribe, follow
function s19(ctx) {
  const scene = studio(ctx, [0x14103a, 0x3a2a8a, 0xb060c0], 0x2a2250); const th = add(scene, thumb(1), 0, 8.0, 0, 1.4); const sb = add(scene, button('SUBSCRIBE', 0xe81c1c, 6, 1.5), 0, 5.4, 0); const fw = add(scene, button('+ FOLLOW', 0x1f8fff, 4.6, 1.3), 0, 3.4, 0); const cm = add(scene, bubble(5.6, 1.5, 0xffffff), 0, 1.4, 0); const ct = label('KOMEN', 1.1, '#2a1008'); ct.position.set(0, 1.4, 0.5); scene.add(ct);
  const cur = add(scene, cursor(1), 3.5, 2, 1.5); const sp = sparks(150, { speed: 8, spread: 3, gravity: -4, life: 1.2, size: 0.2, seed: 18, dir: V(0, 0.4, 1), color: [1, 0.85, 0.35] }); sp.position.set(0, 6, 0.5); scene.add(sp); const b = add(scene, bolt(3.0, 0.1), -3.6, 4.8, 0);  const c = cam(46);
  return out(scene, c, (t) => { b.set(t, flick(t, 6)); b.rotation.y = t; popO(th, easeOut(range(t, 1.95, 2.2)), 1.4 * (1 + 0.05 * Math.sin(t * 9))); popO(sb, easeOut(range(t, 2.3, 2.55)), 1 - 0.1 * Math.sin(Math.PI * range(t, 2.75, 3.0))); popO(fw, easeOut(range(t, 3.15, 3.4)), 1 - 0.1 * Math.sin(Math.PI * range(t, 3.6, 3.85))); const q = easeOut(range(t, 0.1, 0.35)); popO(cm, q); ct.visible = q > 0; const m = easeInOut(range(t, 2.35, 2.7)), n = easeInOut(range(t, 3.1, 3.5)); cur.position.set(lerp(lerp(4, 1.6, m), 1.3, n), lerp(lerp(1.5, 5.3, m), 3.3, n), 1.2); sp.update(t - 2.35); place(c, [lerp(1.5, 0, t / 4.1), 5.3, lerp(22, 20, t / 4.1)], [0, 4.6, 0]); return { bloom: 0.5 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
