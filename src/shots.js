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
import { house } from './petir.js';
import { boat, airflow, buoys } from './perahu.js';
import { bulb } from './hamster.js';
import { track, posts } from './kura.js';
import { acacia, car } from './props.js';
import { building } from './fall.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[10.56, 10.89, 11.06, 11.33]];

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

// =============== kipas-perahu helpers ===============
const lake = (ctx, sh = 26) => studio(ctx, SKY, 0x2a78c8, sh);
const arr = (color, dir = 1) => { const g = new THREE.Group(); const a = arrow(color, 1.3); a.rotation.z = -dir * Math.PI / 2; g.add(a); g.set = (l) => { a.set(Math.max(0.01, l)); g.visible = l > 0.06; }; return g; };
function rig(ctx, o = {}) {
  const scene = lake(ctx); const b = boat(); scene.add(b); const air = airflow(32); scene.add(air); const bu = buoys(); scene.add(bu);
  b.sailMode(o.sail || 'flat'); return { scene, b, air, bu };
}
// animate the rig: v = scroll speed of buoys, spin = fan speed, flow = airflow visibility, back = fan faces backward (0..1)
function run(r, t, { v = 0, spin = 1, flow = 1, back = 0, bob = 1 } = {}) {
  const { b, air, bu } = r; b.position.y = 0.06 * bob * Math.sin(t * 2.1); b.rotation.z = 0.025 * bob * Math.sin(t * 1.6); b.fanPivot.rotation.y = Math.PI * back; b.fan.spin(t, spin); bu.update(t, v);
  const c = air.cfg, bk = back > 0.5; c.y = 2.3; c.sp = 0.9;
  if (bk) { c.x0 = -2.8; c.x1 = -9; } else if (b.flat.visible || b.curved.visible) { c.x0 = -1.0; c.x1 = 0.85; } else { c.x0 = -1.0; c.x1 = 7; }
  air.update(t, flow * spin);
}
const place3 = (c, p, l) => { const k = 1.12, A = -0.62, co = Math.cos(A), si = Math.sin(A); const q = [l[0] + (p[0] - l[0]) * k, l[1] + (p[1] - l[1]) * k, l[2] + (p[2] - l[2]) * k]; const R = (v) => [v[0] * co + v[2] * si, v[1], -v[0] * si + v[2] * co]; place(c, R(q), R(l)); };
const side = (c, t, T, d = 16, y = 3.2, x0 = -2.5, x1 = 2.5, ty = 2.2) => place3(c, [lerp(x0, x1, t / T), y, d], [0, ty, 0]);

// 1 hook
function s1(ctx) { const r = rig(ctx); const tag = tagAt(r.scene, 'KIPAS → LAYAR = ?', 1.5, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { v: 0.3 }); side(c, t, 3.99, 16.5 - t * 0.4); popH(tag, 1.5, easeOut(range(t, 0.9, 1.15))); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 2 many people think it works
function s2(ctx) { const scene = day(ctx, 18); const cr = crowd(60, (i, t, r) => ({ x: (i % 10 - 4.5) * 1.0 + (r[0] - 0.5) * 0.5, y: Math.max(0, Math.sin(t * 8 + r[1] * 6)) * 0.2, z: 2 - Math.floor(i / 10) * 1.05, yaw: (r[2] - 0.5) * 0.7, s: 1.1 }), 22); scene.add(cr);
  const bb = add(scene, bubble(7.4, 5.2, 0x1d4a8a), 0, 8.2, -4); const bt = boat(); bt.scale.setScalar(0.5); bt.position.set(0, 7.4, -3.4); scene.add(bt); bt.sailMode('flat'); const tag = tagAt(scene, 'BISA!', 1.6, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); popO(bb, easeOut(range(t, 0.2, 0.45))); bt.visible = t > 0.3; bt.fan.spin(t); bt.position.x = Math.sin(t * 2) * 0.2; popH(tag, 1.6, easeOut(range(t, 0.7, 0.95))); place(c, [lerp(2, 0, t / 2.2), 6.4, lerp(22, 20, t / 2.2)], [0, 4.4, -2]); pin(c, tag, 0.72); return { bloom: 0.3 }; }); }
// 3 big fan blowing its own sail
function s3(ctx) { const r = rig(ctx); const tag = tagAt(r.scene, 'KIPAS BESAR', 1.4, '#6ec6ff', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { spin: 1.6 }); place(c, [lerp(-8, -4, t / 2.7), 3.6, lerp(10, 8, t / 2.7)], [0, 2.4, 0]); popH(tag, 1.4, easeOut(range(t, 0.45, 0.7))); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 4 the boat "speeds" (imagined)
function s4(ctx) { const r = rig(ctx); const tag = tagAt(r.scene, 'MELAJU!', 1.6, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { v: 9, spin: 2 }); place3(c, [lerp(-3, 2, t / 2.1), 3.2, 15], [0, 2.2, 0]); popH(tag, 1.6, easeOut(range(t, 0.5, 0.75))); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 5 "Tapi" - fan and sail on the SAME boat
function s5(ctx) { const r = rig(ctx); const g1 = glowSprite(0xffd23c, 3.2), g2 = glowSprite(0xffd23c, 4.6); g1.position.set(-1.9, 2.3, 1.2); g2.position.set(1.0, 2.7, 1.3); r.scene.add(g1, g2); const tag = tagAt(r.scene, 'PERAHU YANG SAMA', 1.2, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { spin: 1 }); const k = 0.5 + 0.5 * Math.sin(t * 7); g1.material.opacity = g2.material.opacity = 0.35 + 0.35 * k * easeOut(range(t, 0.4, 0.8)); place3(c, [lerp(-3, 3, t / 4.03), 3.4, 15], [0, 2.2, 0]); popH(tag, 1.2, easeOut(range(t, 2.1, 2.35))); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 6 fan pushes air forward -> air pushes fan backward
function s6(ctx) { const r = rig(ctx); const red = arr(0xff3b30, 1), blue = arr(0x2f7bff, -1); red.position.set(-0.7, 3.7, 1.2); blue.position.set(-2.4, 3.7, 1.2); r.scene.add(red, blue);
  const t1 = tagAt(r.scene, 'UDARA → DEPAN', 1.3, '#ff7a6a', 0, 0, 0), t2 = tagAt(r.scene, 'KIPAS ← BELAKANG', 1.3, '#7ab0ff', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { spin: 1.2 }); red.set(1.8 * easeOut(range(t, 0.3, 0.9))); blue.set(1.8 * easeOut(range(t, 2.9, 3.5))); popH(t1, 1.3, easeOut(range(t, 0.6, 0.85)) * (t < 3.0 ? 1 : 0)); popH(t2, 1.3, easeOut(range(t, 3.1, 3.35))); r.b.position.x = -0.08 * easeOut(range(t, 3.0, 4.2)); place3(c, [lerp(-1, 1, t / 4.26), 3.4, 15], [-0.5, 2.5, 0]); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 7 air hits the sail -> pushes the boat forward
function s7(ctx) { const r = rig(ctx); const red = arr(0xff3b30, 1); red.position.set(1.2, 3.7, 1.3); r.scene.add(red); const tag = tagAt(r.scene, 'LAYAR → DEPAN', 1.3, '#ff7a6a', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { spin: 1.2 }); red.set(1.8 * easeOut(range(t, 1.0, 1.7))); popH(tag, 1.3, easeOut(range(t, 1.3, 1.55))); place3(c, [lerp(1, 4, t / 3.39), 3.4, 14], [0.8, 2.6, 0]); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 8 equal pushes cancel
function s8(ctx) { const r = rig(ctx); const red = arr(0xff3b30, 1), blue = arr(0x2f7bff, -1); red.position.set(1.2, 3.9, 1.3); blue.position.set(-2.4, 3.9, 1.3); r.scene.add(red, blue); const t1 = tagAt(r.scene, 'SAMA BESAR', 1.5, '#ffe27a', 0, 0, 0), t2 = tagAt(r.scene, 'SALING BATAL!', 1.4, '#ff9a5a', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { spin: 1.2 }); const L = 2.0 * easeOut(range(t, 0.3, 0.9)) * (1 - easeIn(range(t, 3.3, 3.9))); red.set(L); blue.set(L); popH(t1, 1.5, easeOut(range(t, 1.2, 1.45)) * (t < 3.3 ? 1 : 0)); popH(t2, 1.4, easeOut(range(t, 3.45, 3.7))); place3(c, [lerp(-2, 2, t / 4.65), 3.4, 16], [-0.5, 2.6, 0]); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 9 Newton's third law: fan alone pushes boat backward
function s9(ctx) { const r = rig(ctx, { sail: 'none' }); const red = arr(0xff3b30, 1), blue = arr(0x2f7bff, -1); red.position.set(-0.7, 3.9, 1.3); blue.position.set(-2.4, 3.9, 1.3); r.scene.add(red, blue); const t1 = tagAt(r.scene, 'HUKUM NEWTON III', 1.2, '#ffe27a', 0, 0, 0), t2 = tagAt(r.scene, 'AKSI = REAKSI', 1.3, '#9ec4ff', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { spin: 1.3, v: -1.2 }); red.set(1.6 * easeOut(range(t, 0.8, 1.4))); blue.set(1.6 * easeOut(range(t, 1.8, 2.4))); popH(t1, 1.2, easeOut(range(t, 0.9, 1.15)) * (t < 3.7 ? 1 : 0)); popH(t2, 1.3, easeOut(range(t, 3.8, 4.05))); place3(c, [lerp(-2, 2, t / 4.7), 3.4, 16], [-0.5, 2.6, 0]); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 10 big curved sail deflects air backward
function s10(ctx) { const r = rig(ctx, { sail: 'curved' }); const back = airflow(22); r.scene.add(back); const t1 = tagAt(r.scene, 'LAYAR BESAR', 1.3, '#ffe27a', 0, 0, 0), t2 = tagAt(r.scene, 'UDARA DIBELOKKAN', 1.2, '#8fe4ff', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { spin: 1.3 }); const bc = back.cfg; bc.x0 = 0.6; bc.x1 = -3.4; bc.y = 3.4; bc.sp = 0.7; bc.dy = 1.1; back.update(t + 0.3, easeOut(range(t, 1.4, 2.0))); popH(t1, 1.3, easeOut(range(t, 1.2, 1.45)) * (t < 3.7 ? 1 : 0)); popH(t2, 1.2, easeOut(range(t, 3.8, 4.05))); place3(c, [lerp(-2, 3, t / 5.3), 3.6, 15], [-0.5, 2.8, 0]); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 11 the boat moves, but only 3 mph
function s11(ctx) { const r = rig(ctx, { sail: 'curved' }); const tag = tagAt(r.scene, '3 MPH', 1.8, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { spin: 1.3, v: 1.4 }); place3(c, [lerp(-2, 2, t / 4.0), 3.2, 15], [0, 2.2, 0]); popH(tag, 1.8, easeOut(range(t, 2.6, 2.85))); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 12 remove sail, turn fan backward
function s12(ctx) { const r = rig(ctx); const tag = tagAt(r.scene, 'KIPAS DIBALIK', 1.5, '#6ec6ff', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { const q = easeIn(range(t, 0.2, 0.8)); r.b.sailMode(q < 1 ? 'flat' : 'none'); r.b.flat.scale.setScalar(Math.max(0.01, 1 - q)); const bk = easeInOut(range(t, 1.3, 2.2)); run(r, t, { spin: 1.1, back: bk, flow: bk > 0.5 || q >= 1 ? 1 : 1 }); popH(tag, 1.5, easeOut(range(t, 2.0, 2.25))); place3(c, [lerp(-6, -3, t / 3.6), 3.8, lerp(12, 11, t / 3.6)], [-1.2, 2.3, 0]); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 13 swamp boat with a 40 hp fan: 20 mph
function s13(ctx) { const r = rig(ctx, { sail: 'none' }); const t1 = tagAt(r.scene, '40 TENAGA KUDA', 1.3, '#ffd23c', 0, 0, 0), t2 = tagAt(r.scene, '20 MPH', 1.9, '#7dffa0', 0, 0, 0); const spr = sparks(90, { speed: 5, spread: 1.4, gravity: -6, life: 0.7, size: 0.14, seed: 3, dir: V(-1, 0.6, 0), color: [0.85, 0.95, 1] }); spr.position.set(2.8, 0.3, 0); r.scene.add(spr); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { spin: 2.4, v: 14, back: 1 }); r.b.rotation.z = -0.05; spr.update(t); place3(c, [lerp(-3, 2, t / 5.1), 3.0, 15], [0, 2.1, 0]); popH(t1, 1.3, easeOut(range(t, 1.5, 1.75)) * (t < 3.1 ? 1 : 0)); popH(t2, 1.9, easeOut(range(t, 3.3, 3.55))); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 14 so, can it?
function s14(ctx) { const r = rig(ctx); const q = tagAt(r.scene, '?', 4.6, '#ffd23c', 1.6, 7.4, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { spin: 1 }); const p = easeOut(range(t, 0.4, 0.7)); q.scale.set(4.6 * 4 * lerp(1.6, 1, p), 4.6 * lerp(1.6, 1, p), 1); q.visible = p > 0; place3(c, [lerp(-2.5, 2.5, t / 4.6), 3.4, 15.5], [0, 2.8, 0]); return { bloom: 0.3 }; }); }
// 15 almost not - and very slow
function s15(ctx) { const r = rig(ctx, { sail: 'curved' }); const x = cross(8); r.scene.add(x); const t1 = tagAt(r.scene, 'HAMPIR TIDAK!', 1.7, '#ff6a5a', 0, 0, 0), t2 = tagAt(r.scene, 'LAMBAT SEKALI', 1.5, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(r.scene, c, (t) => { run(r, t, { spin: 1.2, v: 0.6 }); const q = easeOut(range(t, 0.1, 0.4)); x.visible = q > 0; x.scale.setScalar(lerp(1.4, 0.4, q)); x.position.set(0, 0, 0); popH(t1, 1.7, q * (t < 1.9 ? 1 : 0)); popH(t2, 1.5, easeOut(range(t, 2.4, 2.65))); place3(c, [lerp(-2, 2, t / 3.9), 3.2, 15.5], [0, 2.4, 0]); pin(c, x, 0.46, 14); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 16 what else moves by its own power?
function s16(ctx) { const scene = studio(ctx, RED, 0x6a3428); scene.add(slab(8.4, 0.8, 3.6, 0x5a3b22, [0, 3.6, 0], 0.15)); const bt = put(scene, boat(), -2.4, 4.0, 0, 0.42); bt.sailMode('flat'); const hs = put(scene, house(), 0.9, 4.0, 0, 0.4); const bl = put(scene, bulb(1.2), 3.2, 4.2, 0, 1.0); const bb = add(scene, bubble(3.0, 2.6), 3.4, 11.4, 0); const q = label('?', 2.2, '#2a1008'); q.position.set(3.4, 11.4, 0.7); scene.add(q); const tag = tagAt(scene, 'JALAN SENDIRI?', 1.3, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { bt.fan.spin(t); bt.rotation.y = Math.sin(t * 1.5) * 0.3; hs.lights(0.5 + 0.5 * Math.sin(t * 3)); const bq = easeOut(range(t, 0.3, 0.55)); popO(bb, bq); q.visible = bq > 0; popH(tag, 1.3, easeOut(range(t, 1.5, 1.75))); place(c, [lerp(1, 0, t / 3.66), 6.6, lerp(22, 20, t / 3.66)], [0, 6.4, 0]); pin(c, tag, 0.84, 14); return { bloom: 0.35 }; }); }
// 17 CTA
function s17(ctx) {
  const scene = studio(ctx, [0x14103a, 0x3a2a8a, 0xb060c0], 0x2a2250); const th = add(scene, thumb(1), 0, 8.0, 0, 1.4); const sb = add(scene, button('SUBSCRIBE', 0xe81c1c, 6, 1.5), 0, 5.4, 0); const fw = add(scene, button('+ FOLLOW', 0x1f8fff, 4.6, 1.3), 0, 3.4, 0); const cm = add(scene, bubble(5.6, 1.5, 0xffffff), 0, 1.4, 0); const ct = label('KOMEN', 1.1, '#2a1008'); ct.position.set(0, 1.4, 0.5); scene.add(ct);
  const cur = add(scene, cursor(1), 3.5, 2, 1.5); const sp = sparks(150, { speed: 8, spread: 3, gravity: -4, life: 1.2, size: 0.2, seed: 18, dir: V(0, 0.4, 1), color: [1, 0.85, 0.35] }); sp.position.set(0, 6, 0.5); scene.add(sp); const bt = put(scene, boat(), -3.6, 4.6, 0, 0.3); bt.sailMode('flat'); const c = cam(46);
  return out(scene, c, (t) => { bt.fan.spin(t, 1.2); bt.rotation.y = t * 0.8; popO(th, easeOut(range(t, 1.85, 2.1)), 1.4 * (1 + 0.05 * Math.sin(t * 9))); popO(sb, easeOut(range(t, 2.33, 2.58)), 1 - 0.1 * Math.sin(Math.PI * range(t, 2.75, 3.0))); popO(fw, easeOut(range(t, 3.33, 3.58)), 1 - 0.1 * Math.sin(Math.PI * range(t, 3.75, 4.0))); const q = easeOut(range(t, 0.1, 0.35)); popO(cm, q); ct.visible = q > 0; const m = easeInOut(range(t, 2.35, 2.7)), n = easeInOut(range(t, 3.3, 3.7)); cur.position.set(lerp(lerp(4, 1.6, m), 1.3, n), lerp(lerp(1.5, 5.3, m), 3.3, n), 1.2); sp.update(t - 2.35); place(c, [lerp(1.5, 0, t / 4.3), 5.3, lerp(22, 20, t / 4.3)], [0, 4.6, 0]); return { bloom: 0.4 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
