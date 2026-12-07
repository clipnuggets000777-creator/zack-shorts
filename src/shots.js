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
import { stack, bullet, ruler as inchRuler, U } from './kertas.js';
import { bulb } from './hamster.js';
import { track, posts } from './kura.js';
import { acacia, car } from './props.js';
import { building } from './fall.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[8.30, 8.63, 8.80, 9.07]];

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

// =============== kertas vs peluru helpers ===============
const lab = (ctx, sh = 22) => studio(ctx, [0x0c1630, 0x1b2c52, 0x3c5688], 0x26344e, sh);
// rig: paper stack of `inch` inches centred on x=0, bullet r/L
function rig(ctx, inch, { r = 0.15, L = 0.5, color = 0xd8a84a, h = 2.4 } = {}) {
  const scene = lab(ctx); const len = inch * U; const x0 = -len / 2; const st = stack(len, h, h); st.position.set(x0, 1.7, 0); scene.add(st);
  const b = bullet(r * 1.6, L * 1.5, color); b.position.set(x0 - 8, 1.7, 0); scene.add(b);
  const sp = sparks(60, { speed: 2.6, spread: 0.6, gravity: -4, life: 0.7, size: 0.1, seed: 4, dir: V(-0.4, 0.8, 0.6), color: [1, 0.95, 0.8] }); sp.position.set(x0, 1.7, 0.9); scene.add(sp);
  return { scene, st, b, sp, x0, len, r };
}
// shoot: fly t0→tIn (reaching the stack face), then stop at `depth` by tStop (or pass through to exit)
function shoot(R, t, { t0 = 0.6, tIn = 1.2, tStop = 2.6, depth = 1, thru = false, slow = 1 } = {}) {
  const { b, st, x0, len, sp, r } = R; b.visible = t >= t0;
  let x;
  if (t < tIn) x = x0 - 8 + 8 * easeIn(range(t, t0, tIn) * 0.6 + 0.4 * range(t, t0, tIn)) ;
  else if (thru) x = x0 + (len + 7) * range(t, tIn, tIn + (tStop - tIn)) ;
  else x = x0 + depth * easeOut(range(t, tIn, tStop));
  b.position.x = x; b.trail.visible = t < tIn || thru;
  st.tun(x - x0, r * 1.7); sp.update(Math.max(0, t - tIn));
}
const cam2 = (c, t, T, inch, y = 2.0, d0 = 0) => { const len = inch * U; const d = Math.max(14, len / 0.2388 * 0.62 + 6) + d0; place(c, [lerp(-0.6, 0.6, t / T), y + 1.2, d - t * 0.2], [0, 1.7, 0]); };

// 1 hook
function s1(ctx) { const R = rig(ctx, 4); const q = tagAt(R.scene, '?', 3.6, '#ffd23c', 0.6, 4.6, 0); const tag = tagAt(R.scene, 'KERTAS vs PELURU', 1.4, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(R.scene, c, (t) => { shoot(R, t, { t0: 0.3, tIn: 2.9, tStop: 3.4, depth: 0.9 }); R.b.position.x = Math.min(R.b.position.x, R.x0 - 0.3); const p = easeOut(range(t, 1.9, 2.2)); q.scale.set(3.6 * 4 * lerp(1.6, 1, p), 3.6 * lerp(1.6, 1, p), 1); q.visible = p > 0; popH(tag, 1.4, easeOut(range(t, 0.6, 0.85))); cam2(c, t, 3.4, 4); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 2 many think impossible
function s2(ctx) { const scene = day(ctx, 18); const cr = crowd(60, (i, t, r) => ({ x: (i % 10 - 4.5) * 1.0 + (r[0] - 0.5) * 0.5, y: Math.max(0, Math.sin(t * 8 + r[1] * 6)) * 0.2, z: 2 - Math.floor(i / 10) * 1.05, yaw: (r[2] - 0.5) * 0.7, s: 1.1 }), 22); scene.add(cr);
  const bb = add(scene, bubble(7.4, 5.2, 0x1d4a8a), 0, 8.2, -4); const st = stack(2.4, 2.6, 2.6); st.position.set(-1.2, 7.0, -3.4); scene.add(st); const x = cross(5); x.position.set(0, 8.2, -3.0); scene.add(x); const tag = tagAt(scene, 'MUSTAHIL?', 1.6, '#ff9a8a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); popO(bb, easeOut(range(t, 0.2, 0.45))); st.visible = t > 0.3; const q = easeOut(range(t, 1.4, 1.7)); x.visible = q > 0; x.scale.setScalar(lerp(1.6, 0.8, q)); popH(tag, 1.6, easeOut(range(t, 0.7, 0.95))); place(c, [lerp(2, 0, t / 2.3), 6.4, lerp(22, 20, t / 2.3)], [0, 4.4, -2]); pin(c, tag, 0.72); return { bloom: 0.3 }; }); }
// 3 a single thin sheet tears
function s3(ctx) { const scene = lab(ctx); const sheet = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.2, 0.04), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide })); sheet.position.set(0, 3.2, 0); scene.add(sheet);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.28, 20), new THREE.MeshBasicMaterial({ color: 0x1a2030 })); hole.position.set(0, 3.2, 0.03); scene.add(hole); const b = bullet(0.15, 0.5); b.rotation.y = -Math.PI / 2; scene.add(b);
  const sp = sparks(80, { speed: 4, spread: 1, gravity: -3, life: 0.9, size: 0.12, seed: 7, dir: V(0, 0.4, 1), color: [1, 1, 1] }); sp.position.set(0, 3.2, 0.3); scene.add(sp);
  const t1 = tagAt(scene, 'TIPIS!', 1.5, '#9ec4ff', 0, 0, 0), t2 = tagAt(scene, 'ROBEK!', 1.7, '#ff9a8a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const fly = range(t, 1.6, 1.9); b.position.set(0, 3.2, lerp(-8, 8, fly)); b.visible = fly > 0 && fly < 1; hole.visible = t > 1.75; sheet.rotation.x = 0.04 * Math.sin(t * 3) + 0.18 * Math.max(0, 1 - range(t, 1.75, 2.4)) * Math.sin((t - 1.75) * 20); sheet.rotation.z = 0.02 * Math.sin(t * 2); sp.update(Math.max(0, t - 1.75)); popH(t1, 1.5, easeOut(range(t, 0.7, 0.95)) * (t < 1.8 ? 1 : 0)); popH(t2, 1.7, easeOut(range(t, 1.95, 2.2))); place(c, [lerp(2, -1, t / 3.0), 3.6, 13], [0, 3.2, 0]); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 4 Tapi - the stack becomes a shield
function s4(ctx) { const R = rig(ctx, 6, { r: 0.2, L: 0.6 }); const g = glowSprite(0xffd23c, 8); g.position.set(0, 1.7, 1.2); R.scene.add(g); const tag = tagAt(R.scene, 'PERISAI!', 1.7, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(R.scene, c, (t) => { shoot(R, t, { t0: 0.9, tIn: 1.5, tStop: 3.0, depth: 1.8 }); g.material.opacity = (0.25 + 0.3 * Math.sin(t * 6)) * easeOut(range(t, 0.2, 0.7)); popH(tag, 1.7, easeOut(range(t, 2.0, 2.25))); cam2(c, t, 4.1, 6); pin(c, tag, 0.84); return { bloom: 0.45 }; }); }
// 5 each sheet absorbs a little energy
function s5(ctx) { const R = rig(ctx, 8, { r: 0.18, L: 0.55 }); const t1 = tagAt(R.scene, 'SERAP TENAGA', 1.4, '#8fe4ff', 0, 0, 0), t2 = tagAt(R.scene, 'BERHENTI!', 1.6, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(R.scene, c, (t) => { shoot(R, t, { t0: 0.3, tIn: 0.8, tStop: 4.6, depth: 2.6 }); popH(t1, 1.4, easeOut(range(t, 1.0, 1.25)) * (t < 4.3 ? 1 : 0)); popH(t2, 1.6, easeOut(range(t, 4.45, 4.7))); cam2(c, t, 5.4, 8); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 6 small pistol bullet: 1 inch
function s6(ctx) { const R = rig(ctx, 8, { r: 0.14, L: 0.45 }); const rl = inchRuler(8); rl.position.set(R.x0, 0.2, 1.5); R.scene.add(rl); const t1 = tagAt(R.scene, 'PISTOL KECIL', 1.4, '#ffe27a', 0, 0, 0), t2 = tagAt(R.scene, '± 1 INCI', 1.7, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(R.scene, c, (t) => { shoot(R, t, { t0: 1.4, tIn: 1.9, tStop: 3.4, depth: 1 * U }); popH(t1, 1.4, easeOut(range(t, 1.9, 2.15)) * (t < 4.1 ? 1 : 0)); popH(t2, 1.7, easeOut(range(t, 4.15, 4.4))); cam2(c, t, 5.0, 8); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 7 9 mm: 7 inches
function s7(ctx) { const R = rig(ctx, 9, { r: 0.2, L: 0.6 }); const rl = inchRuler(9); rl.position.set(R.x0, 0.2, 1.5); R.scene.add(rl); const t1 = tagAt(R.scene, '9 MM', 1.6, '#ffe27a', 0, 0, 0), t2 = tagAt(R.scene, '± 7 INCI', 1.7, '#ff9a8a', 0, 0, 0); const c = cam(46);
  return out(R.scene, c, (t) => { shoot(R, t, { t0: 0.6, tIn: 1.1, tStop: 3.4, depth: 7 * U }); popH(t1, 1.6, easeOut(range(t, 1.0, 1.25)) * (t < 3.0 ? 1 : 0)); popH(t2, 1.7, easeOut(range(t, 3.1, 3.35))); cam2(c, t, 3.9, 9); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 8 1,000 sheets = about 10 cm = 4 inches
function s8(ctx) { const R = rig(ctx, 4, { r: 0.12, L: 0.4 }); R.b.visible = false; const rl = inchRuler(4); rl.position.set(R.x0, 0.2, 1.5); R.scene.add(rl); const t1 = tagAt(R.scene, '1.000 LEMBAR', 1.5, '#ffe27a', 0, 0, 0), t2 = tagAt(R.scene, '± 10 CM', 1.7, '#9ec4ff', 0, 0, 0), t3 = tagAt(R.scene, '4 INCI', 1.7, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(R.scene, c, (t) => { R.b.visible = false; R.st.rotation.y = 0.2 * Math.sin(t * 0.8); popH(t1, 1.5, easeOut(range(t, 0.2, 0.45)) * (t < 2.1 ? 1 : 0)); popH(t2, 1.7, easeOut(range(t, 2.2, 2.45)) * (t < 3.5 ? 1 : 0)); popH(t3, 1.7, easeOut(range(t, 3.6, 3.85))); cam2(c, t, 4.6, 4); pin(c, t1, 0.84); pin(c, t2, 0.84); pin(c, t3, 0.84); return { bloom: 0.3 }; }); }
// 9 enough for the small bullet
function s9(ctx) { const R = rig(ctx, 4, { r: 0.14, L: 0.45 }); const tk = tick(2.2); tk.position.set(0, 4.8, 2); R.scene.add(tk); const tag = tagAt(R.scene, 'KECIL: BERHENTI', 1.4, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(R.scene, c, (t) => { shoot(R, t, { t0: 0.1, tIn: 0.5, tStop: 1.6, depth: 1 * U }); const q = easeOut(range(t, 1.5, 1.8)); tk.visible = q > 0; tk.scale.setScalar(lerp(1.8, 1, q)); popH(tag, 1.4, easeOut(range(t, 1.0, 1.25))); cam2(c, t, 2.3, 4); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 10 not enough for 9 mm
function s10(ctx) { const R = rig(ctx, 4, { r: 0.2, L: 0.6 }); const x = cross(4); x.position.set(0, 4.8, 2); x.visible = false; R.scene.add(x); const tag = tagAt(R.scene, '9 MM: TEMBUS!', 1.5, '#ff9a8a', 0, 0, 0); const c = cam(46);
  return out(R.scene, c, (t) => { shoot(R, t, { t0: 0.2, tIn: 0.7, tStop: 1.5, thru: true }); const q = easeOut(range(t, 1.3, 1.6)); x.visible = q > 0; x.scale.setScalar(lerp(1.8, 1, q)); popH(tag, 1.5, easeOut(range(t, 0.8, 1.05))); cam2(c, t, 2.9, 4); pin(c, tag, 0.84); return { bloom: 0.35 }; }); }
// 11 rifle bullet
function s11(ctx) { const R = rig(ctx, 4, { r: 0.3, L: 1.1, color: 0xb9c0c8 }); const tag = tagAt(R.scene, 'PELURU SENAPAN', 1.5, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(R.scene, c, (t) => { shoot(R, t, { t0: 0.5, tIn: 0.95, tStop: 1.6, thru: true }); R.st.visible = t < 1.7; popH(tag, 1.5, easeOut(range(t, 0.3, 0.55))); cam2(c, t, 2.1, 4); pin(c, tag, 0.84); return { bloom: 0.4 }; }); }
// 12 7 to 20 inches
function s12(ctx) { const R = rig(ctx, 20, { r: 0.3, L: 1.1, color: 0xb9c0c8 }); const rl = inchRuler(20); rl.position.set(R.x0, 0.2, 1.5); R.scene.add(rl); const t1 = tagAt(R.scene, '7 - 20 INCI', 1.8, '#ff9a8a', 0, 0, 0); const c = cam(46);
  return out(R.scene, c, (t) => { shoot(R, t, { t0: 0.2, tIn: 0.6, tStop: 3.0, depth: 19.5 * U }); popH(t1, 1.8, easeOut(range(t, 1.1, 1.35))); cam2(c, t, 3.9, 20, 2.0, 4); pin(c, t1, 0.84); return { bloom: 0.35 }; }); }
// 13 so, can it?
function s13(ctx) { const R = rig(ctx, 4, { r: 0.18, L: 0.5 }); const q = tagAt(R.scene, '?', 4.6, '#ffd23c', 0.6, 6.2, 0); const c = cam(46);
  return out(R.scene, c, (t) => { shoot(R, t, { t0: 0.2, tIn: 3.5, tStop: 3.9, depth: 0.3 }); R.b.position.x = Math.min(R.b.position.x, R.x0 - 0.4); const p = easeOut(range(t, 0.5, 0.8)); q.scale.set(4.6 * 4 * lerp(1.6, 1, p), 4.6 * lerp(1.6, 1, p), 1); q.visible = p > 0; cam2(c, t, 3.8, 4); return { bloom: 0.3 }; }); }
// 14 it depends on the bullet
function s14(ctx) { const scene = lab(ctx); const st = stack(2.0, 2.4, 2.4); st.position.set(-1.0, 1.7, 0); scene.add(st); const a = bullet(0.14, 0.45); a.position.set(-5.2, 1.7, 0); const b = bullet(0.3, 1.1, 0xb9c0c8); b.position.set(5.2, 1.7, 0); b.rotation.y = Math.PI; scene.add(a, b); const tag = tagAt(scene, 'TERGANTUNG PELURU!', 1.3, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { a.position.y = 1.7 + 0.1 * Math.sin(t * 6); b.position.y = 1.7 + 0.1 * Math.sin(t * 6 + 1); a.trail.visible = b.trail.visible = false; popH(tag, 1.3, easeOut(range(t, 0.2, 0.45))); place(c, [lerp(-1, 1, t / 1.6), 3.4, 14], [0, 1.7, 0]); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 15 small ones stop, big ones go through
function s15(ctx) { const scene = lab(ctx); const sA = stack(2.0, 2.4, 2.4), sB = stack(2.0, 2.4, 2.4); sA.position.set(-5.2, 1.7, 0); sB.position.set(1.2, 1.7, 0); scene.add(sA, sB); const bA = bullet(0.14, 0.45), bB = bullet(0.3, 1.1, 0xb9c0c8); scene.add(bA, bB); const tk = tick(2.0); tk.position.set(-3.6, 4.8, 1.5); scene.add(tk); const x = cross(3.4); x.position.set(2.5, 4.8, 1.5); scene.add(x);
  const t1 = tagAt(scene, 'KECIL: BISA', 1.1, '#7dffa0', -3.6, 0, 0), t2 = tagAt(scene, 'BESAR: TEMBUS', 1.1, '#ff9a8a', 3.0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const aIn = -5.2, sAx = aIn; const pa = t < 0.9 ? lerp(-9.5, -5.2, easeIn(range(t, 0.3, 0.9))) : -5.2 + 0.45 * easeOut(range(t, 0.9, 1.5)); bA.position.set(pa, 1.7, 0); sA.tun(pa + 5.2, 0.15); const pb = lerp(-3.0, 5.0, easeIn(range(t, 2.4, 3.3))); bB.position.set(pb, 1.7, 0); bB.visible = t > 2.4; sB.tun(pb - 1.2, 0.32); const qa = easeOut(range(t, 1.2, 1.5)), qb = easeOut(range(t, 3.2, 3.5)); tk.visible = qa > 0; tk.scale.setScalar(lerp(1.6, 1, qa)); x.visible = qb > 0; x.scale.setScalar(lerp(1.6, 1, qb)); popH(t1, 1.1, qa); popH(t2, 1.1, qb); place(c, [lerp(-3, 1.5, t / 4.0), 3.8, 17], [-1.3, 2.4, 0]); pin(c, t1, 0.84, 17); pin(c, t2, 0.7, 17); return { bloom: 0.3 }; }); }
// 16 what else would you test as a shield?
function s16(ctx) { const scene = studio(ctx, RED, 0x6a3428); scene.add(slab(8.4, 0.8, 3.6, 0x5a3b22, [0, 3.6, 0], 0.15)); const st = stack(2.0, 1.8, 1.8); st.position.set(-3.6, 4.4, 0); scene.add(st); const bk = slab(2.6, 0.7, 1.8, 0x2e7ad0, [0.4, 4.1, 0], 0.08); scene.add(bk); const bl = put(scene, bulb(1.1), 3.2, 4.4, 0, 1.0); const bb = add(scene, bubble(3.0, 2.6), 3.4, 11.4, 0); const q = label('?', 2.2, '#2a1008'); q.position.set(3.4, 11.4, 0.7); scene.add(q); const tag = tagAt(scene, 'UJI PERISAI APA?', 1.3, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { st.rotation.y = Math.sin(t * 1.5) * 0.3; const bq = easeOut(range(t, 0.3, 0.55)); popO(bb, bq); q.visible = bq > 0; popH(tag, 1.3, easeOut(range(t, 1.5, 1.75))); place(c, [lerp(1, 0, t / 3.9), 6.6, lerp(22, 20, t / 3.9)], [0, 6.4, 0]); pin(c, tag, 0.84, 14); return { bloom: 0.35 }; }); }
// 17 CTA
function s17(ctx) {
  const scene = studio(ctx, [0x14103a, 0x3a2a8a, 0xb060c0], 0x2a2250); const th = add(scene, thumb(1), 0, 8.0, 0, 1.4); const sb = add(scene, button('SUBSCRIBE', 0xe81c1c, 6, 1.5), 0, 5.4, 0); const fw = add(scene, button('+ FOLLOW', 0x1f8fff, 4.6, 1.3), 0, 3.4, 0); const cm = add(scene, bubble(5.6, 1.5, 0xffffff), 0, 1.4, 0); const ct = label('KOMEN', 1.1, '#2a1008'); ct.position.set(0, 1.4, 0.5); scene.add(ct);
  const cur = add(scene, cursor(1), 3.5, 2, 1.5); const sp = sparks(150, { speed: 8, spread: 3, gravity: -4, life: 1.2, size: 0.2, seed: 18, dir: V(0, 0.4, 1), color: [1, 0.85, 0.35] }); sp.position.set(0, 6, 0.5); scene.add(sp); const dst = stack(1.6, 1.6, 1.6); dst.position.set(-4.4, 4.6, 0); scene.add(dst); const c = cam(46);
  return out(scene, c, (t) => { dst.rotation.y = t * 0.9; popO(th, easeOut(range(t, 1.5, 1.75)), 1.4 * (1 + 0.05 * Math.sin(t * 9))); popO(sb, easeOut(range(t, 1.95, 2.2)), 1 - 0.1 * Math.sin(Math.PI * range(t, 2.35, 2.6))); popO(fw, easeOut(range(t, 2.4, 2.65)), 1 - 0.1 * Math.sin(Math.PI * range(t, 2.85, 3.1))); const q = easeOut(range(t, 0.1, 0.35)); popO(cm, q); ct.visible = q > 0; const m = easeInOut(range(t, 1.95, 2.3)), n = easeInOut(range(t, 2.4, 2.8)); cur.position.set(lerp(lerp(4, 1.6, m), 1.3, n), lerp(lerp(1.5, 5.3, m), 3.3, n), 1.2); sp.update(t - 1.95); place(c, [lerp(1.5, 0, t / 3.4), 5.3, lerp(22, 20, t / 3.4)], [0, 4.6, 0]); return { bloom: 0.4 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
