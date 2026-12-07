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
import { boomerang, frisbee, airfoil, plane, streaks, loop } from './bumerang.js';
import { bulb } from './hamster.js';
import { track, posts } from './kura.js';
import { acacia, car } from './props.js';
import { building } from './fall.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[8.19, 8.52, 8.69, 8.96]];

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

// =============== bumerang helpers ===============
const throwPose = (t, t0) => ({ rSh: [lerp(-3.0, -1.0, easeOut(range(t, t0, t0 + 0.28))), 0, -0.2], rEl: [-0.3, 0, 0], lSh: [-0.3, 0, 0.3] });
function thrower(scene, x = 0, z = 1.5, sc = 1.5) { const h = hero(sc); h.position.set(x, 0.9 * sc - 0.9 * sc + 1.35, z); h.position.y = 1.4 * sc / 1.5 * 0.9; h.rotation.y = Math.PI; scene.add(h); return h; }
const camBehind = (c, t, T, x0 = 3, x1 = -1, d = 18, ty = 4, y = 5) => place(c, [lerp(x0, x1, t / T), y, d], [0, ty, -2]);

// 1 hook
function s1(ctx) { const scene = day(ctx, 20); const h = thrower(scene); h.pose({ rSh: [-3.0, 0, -0.2], rEl: [-0.3, 0, 0] }); const b = boomerang(5.2); b.position.set(0, 6.6, 0.5); scene.add(b); const g = glowSprite(0xffe27a, 9); g.position.set(0, 6.6, 0.3); scene.add(g); const tag = tagAt(scene, 'BUMERANG RAKSASA?', 1.5, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { b.spin(t, 0.35); b.position.y = 6.6 + 0.2 * Math.sin(t * 2); g.material.opacity = 0.35 + 0.15 * Math.sin(t * 4); popH(tag, 1.5, easeOut(range(t, 0.8, 1.05))); place(c, [lerp(3, 0.5, t / 3.2), 4.6, lerp(17, 14, t / 3.2)], [0, 4.4, 0]); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 2 many think it is magic
function s2(ctx) { const scene = day(ctx, 18); const cr = crowd(60, (i, t, r) => ({ x: (i % 10 - 4.5) * 1.0 + (r[0] - 0.5) * 0.5, y: Math.max(0, Math.sin(t * 8 + r[1] * 6)) * 0.2, z: 2 - Math.floor(i / 10) * 1.05, yaw: (r[2] - 0.5) * 0.7, s: 1.1 }), 22); scene.add(cr);
  const bb = add(scene, bubble(7.4, 5.2, 0x1d4a8a), 0, 8.2, -4); const b = boomerang(3.2); b.position.set(0, 8.2, -3.4); scene.add(b); const sp = sparks(90, { speed: 2, spread: 1.6, gravity: 0, life: 1.4, size: 0.14, seed: 5, dir: V(0, 0.3, 1), color: [1, 0.92, 0.5] }); sp.position.set(0, 8.2, -3.0); scene.add(sp); const tag = tagAt(scene, 'AJAIB?', 1.7, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); popO(bb, easeOut(range(t, 0.2, 0.45))); b.visible = t > 0.3; b.spin(t, 0.6); sp.update(t); popH(tag, 1.7, easeOut(range(t, 0.7, 0.95))); place(c, [lerp(2, 0, t / 2.9), 6.4, lerp(22, 20, t / 2.9)], [0, 4.4, -2]); pin(c, tag, 0.72); return { bloom: 0.3 }; }); }
// 3 just throw it, it comes back (a cartoon loop)
function s3(ctx) { const scene = day(ctx, 20); const h = thrower(scene); const b = boomerang(2.0); scene.add(b); const tag = tagAt(scene, 'PASTI KEMBALI?', 1.6, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { h.pose(throwPose(t, 0.2)); const u = range(t, 0.5, 2.4); const p = loop(u); b.position.set(p[0], p[1], p[2]); b.spin(t, 1.0); popH(tag, 1.6, easeOut(range(t, 0.8, 1.05))); camBehind(c, t, 2.9, 3, 1); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 4 Tapi - not magic
function s4(ctx) { const scene = day(ctx, 20); const b = boomerang(3.6); b.position.set(0, 4.0, 0); scene.add(b); const sp = sparks(100, { speed: 2.4, spread: 2, gravity: 0, life: 1.4, size: 0.14, seed: 8, dir: V(0, 0.3, 1), color: [1, 0.92, 0.5] }); sp.position.set(0, 4.2, 0.8); scene.add(sp); const x = cross(3.4); x.position.set(2.6, 6.6, 2.0); x.visible = false; scene.add(x); const tag = tagAt(scene, 'BUKAN SIHIR!', 1.6, '#ff9a8a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { b.spin(t, 0.5); sp.update(t); const q = easeOut(range(t, 1.2, 1.5)); x.visible = q > 0; x.scale.setScalar(lerp(1.8, 1, q)); popH(tag, 1.6, easeOut(range(t, 1.6, 1.85))); place(c, [lerp(-2, 2, t / 2.7), 4.6, 15], [0, 4.0, 0]); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 5 wings like airplane wings
function s5(ctx) { const scene = studio(ctx, [0x0c1630, 0x1b2c52, 0x3c5688], 0x26344e, 22); const af = airfoil(6, 3); af.position.set(0, 3.6, 0); scene.add(af); const up = streaks(12, -4.6, 4.6, 4.8, 0.2, 1.7), dn = streaks(10, -4.6, 4.6, 2.5, 0.2, 0.9); scene.add(up, dn); const pl = plane(1.2); pl.position.set(3.2, 8.4, -1); pl.rotation.z = 0.15; scene.add(pl); const tag = tagAt(scene, 'SAYAP PESAWAT', 1.6, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { up.update(t); dn.update(t); pl.position.y = 8.4 + 0.2 * Math.sin(t * 2); popH(tag, 1.6, easeOut(range(t, 0.6, 0.85))); place(c, [lerp(-3, 3, t / 2.5), 4.8, 15], [0, 4.4, 0]); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 6 spinning makes lift
function s6(ctx) { const scene = studio(ctx, [0x0c1630, 0x1b2c52, 0x3c5688], 0x26344e, 22); const b = boomerang(4.0); b.position.set(0, 4.2, 0); scene.add(b); const a1 = arrow(0x7dffa0, 1.4); a1.position.set(-1.8, 5.0, 0.6); const a2 = arrow(0x7dffa0, 1.4); a2.position.set(1.8, 5.0, 0.6); scene.add(a1, a2); const tag = tagAt(scene, 'GAYA ANGKAT', 1.7, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { b.spin(t, 0.9); const k = easeOut(range(t, 1.6, 2.4)); a1.set(2.2 * k); a2.set(2.2 * k); a1.visible = a2.visible = k > 0.02; popH(tag, 1.7, easeOut(range(t, 2.4, 2.65))); place(c, [lerp(-2, 2, t / 3.7), 4.8, 14], [0, 4.6, 0]); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 7 the blade against the wind gets more lift than the blade with the wind
function s7(ctx) { const scene = studio(ctx, [0x0c1630, 0x1b2c52, 0x3c5688], 0x26344e, 22); const b = boomerang(4.2); b.position.set(0, 4.2, 0); scene.add(b); const w = streaks(10, -5, 5, 4.2, 0.3, 1.2); scene.add(w); const big = arrow(0xff5a4a, 1.5), small = arrow(0x6aa8ff, 1.0); big.position.set(-2.4, 4.4, 1.0); small.position.set(2.4, 4.4, 1.0); scene.add(big, small);
  const t1 = tagAt(scene, 'LAWAN ANGIN', 1.5, '#ff9a8a', 0, 0, 0), t2 = tagAt(scene, 'SEARAH ANGIN', 1.5, '#9ec4ff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { b.spin(t, 0.8); w.update(t); big.set(2.4 * easeOut(range(t, 0.8, 1.8))); small.set(1.0 * easeOut(range(t, 3.3, 4.0))); big.visible = t > 0.8; small.visible = t > 3.3; popH(t1, 1.5, easeOut(range(t, 0.7, 0.95)) * (t < 3.1 ? 1 : 0)); popH(t2, 1.5, easeOut(range(t, 3.3, 3.55))); place(c, [lerp(-2, 2, t / 5.0), 4.8, 15.5], [0, 4.2, 0]); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 8 the difference bends the path back to the thrower (top view)
function s8(ctx) { const scene = day(ctx, 20); const h = thrower(scene); const b = boomerang(1.6); b.rotation.x = -Math.PI / 2; scene.add(b); const dots = []; for (let i = 0; i < 40; i++) { const d = glowSprite(0xffe27a, 0.9); scene.add(d); dots.push(d); } const tag = tagAt(scene, 'MELENGKUNG KEMBALI', 1.5, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { h.pose(throwPose(t, 0.1)); const u = range(t, 0.3, 3.3); const p = loop(u, [0, 3.4, 1.5], 4.2, 0.0); b.position.set(p[0], 3.4, p[2]); b.spin(t, 1.0); b.children[0].rotation.set(0, 0, 0); dots.forEach((d, i) => { const q = loop(i / 39, [0, 3.4, 1.5], 4.2, 0.0); d.position.set(q[0], 3.4, q[2]); d.visible = i / 39 <= u; }); popH(tag, 1.5, easeOut(range(t, 1.8, 2.05))); place(c, [lerp(1, -1, t / 3.8), 21, 6], [0, 0, -1.5]); pin(c, tag, 0.84, 20); return { bloom: 0.3 }; }); }
// 9 thrown almost upright and spinning
function s9(ctx) { const scene = day(ctx, 20); const h = thrower(scene); const b = boomerang(2.0); scene.add(b); const t1 = tagAt(scene, 'HAMPIR TEGAK', 1.5, '#ffe27a', 0, 0, 0), t2 = tagAt(scene, 'SAMBIL DIPUTAR', 1.5, '#8fe4ff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { h.pose(throwPose(t, 0.4)); const u = range(t, 0.7, 3.2); const p = loop(u); b.position.set(p[0], p[1], p[2]); b.spin(t, 1.3); b.rotation.y = 0; popH(t1, 1.5, easeOut(range(t, 2.35, 2.6)) * (t < 3.25 ? 1 : 0)); popH(t2, 1.5, easeOut(range(t, 3.3, 3.55))); camBehind(c, t, 4.8, 3, -1); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 10 not flat like a frisbee
function s10(ctx) { const scene = day(ctx, 20); const f = frisbee(1.1); scene.add(f); const x = cross(3.2); x.position.set(0, 6.6, 2); scene.add(x); const tag = tagAt(scene, 'BUKAN FRISBEE', 1.6, '#ff9a8a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { f.position.set(lerp(-5, 6, t / 2.1), 3.0 + 0.3 * Math.sin(t * 3), -1); f.rotation.y = t * 9; f.rotation.z = 0.08; const q = easeOut(range(t, 0.5, 0.8)); x.visible = q > 0; x.scale.setScalar(lerp(1.8, 1, q)); popH(tag, 1.6, easeOut(range(t, 0.2, 0.45))); place(c, [0, 4.4, 15], [0, 3.6, 0]); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 11 Guinness record: 2.74 m
function s11(ctx) { const scene = day(ctx, 20); const h = hero(1.5); h.position.set(-3.2, 1.35, 0); scene.add(h); h.pose({}); const b = boomerang(4.3); b.position.set(0.9, 2.2, 0); scene.add(b); const dim = new THREE.Group(); const bar = slab(4.3, 0.1, 0.1, 0xffffff, [0, 0, 0], 0); dim.add(bar); for (const s of [-1, 1]) { const e = slab(0.1, 0.5, 0.1, 0xffffff, [s * 2.15, 0, 0], 0); dim.add(e); } dim.position.set(0.9, 4.9, 0.5); scene.add(dim); const t1 = tagAt(scene, 'REKOR GUINNESS', 1.4, '#ffe27a', 0, 0, 0), t2 = tagAt(scene, '2,74 METER', 1.4, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { b.spin(t, 0.15); dim.visible = t > 1.4; dim.scale.x = easeOut(range(t, 1.4, 2.0)) + 0.001; popH(t1, 1.4, easeOut(range(t, 0.4, 0.65)) * (t < 2.0 ? 1 : 0)); popH(t2, 1.4, easeOut(range(t, 2.1, 2.35))); place(c, [lerp(-1.6, -0.6, t / 4.0), 3.6, 15.5], [-1.1, 2.8, 0]); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 12 record throw: 238 m
function s12(ctx) { const scene = day(ctx, 20); const h = hero(1.5); h.position.set(-5.4, 1.35, 0); h.rotation.y = Math.PI / 2; scene.add(h); const b = boomerang(1.2); scene.add(b); const labels = [['0', -5.4], ['100 m', -1.2], ['238 m', 3.4]]; labels.forEach(([tx, x]) => { const p = slab(0.12, 2.2, 0.12, 0xffffff, [x, 1.1, -1.5], 0); scene.add(p); const l = label(tx, 0.9, '#ffffff'); l.position.set(x, 2.9, -1.5); scene.add(l); });
  const tag = tagAt(scene, '238 METER', 1.4, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const u = range(t, 0.2, 2.2); b.position.set(lerp(-5.0, 3.4, u), 3.2 + 2.0 * Math.sin(Math.PI * u), -1.0); b.spin(t, 1.0); popH(tag, 1.4, easeOut(range(t, 1.6, 1.85))); place(c, [lerp(-0.5, 0.5, t / 4.2), 4.4, 17], [-0.8, 3.0, 0]); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 13 so, can a giant one come back?
function s13(ctx) { const scene = day(ctx, 20); const b = boomerang(5.0); b.position.set(0, 6.0, 0); scene.add(b); const q = tagAt(scene, '?', 4.6, '#ffd23c', 3.0, 9.6, 0); const c = cam(46);
  return out(scene, c, (t) => { b.spin(t, 0.6); b.position.y = 6.0 + 0.3 * Math.sin(t * 1.5); const p = easeOut(range(t, 0.4, 0.7)); q.scale.set(4.6 * 4 * lerp(1.6, 1, p), 4.6 * lerp(1.6, 1, p), 1); q.visible = p > 0; place(c, [lerp(-3, 3, t / 4.5), 4.6, 16], [0, 5.6, 0]); return { bloom: 0.3 }; }); }
// 14 yes, if the wings are right and it spins
function s14(ctx) { const scene = day(ctx, 20); const h = thrower(scene); const b = boomerang(3.0); scene.add(b); const tk = tick(2.4); tk.position.set(2.8, 8.4, -1); tk.visible = false; scene.add(tk); const t1 = tagAt(scene, 'BISA!', 2.2, '#7dffa0', 0, 0, 0), t2 = tagAt(scene, 'DILEMPAR BERPUTAR', 1.4, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { h.pose(throwPose(t, 0.6)); const u = range(t, 0.9, 3.9); const p = loop(u, [0, 3.4, 1.5], 4.4, 4.8); b.position.set(p[0], p[1], p[2]); b.spin(t, 1.0); const q = easeOut(range(t, 3.9, 4.2)); tk.visible = q > 0; tk.scale.setScalar(lerp(1.6, 1, q)); popH(t1, 2.2, easeOut(range(t, 0.05, 0.3)) * (t < 2.4 ? 1 : 0)); popH(t2, 1.4, easeOut(range(t, 2.5, 2.75))); camBehind(c, t, 4.6, 3, 0, 19); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 15 what else would come back by itself?
function s15(ctx) { const scene = studio(ctx, RED, 0x6a3428); scene.add(slab(8.4, 0.8, 3.6, 0x5a3b22, [0, 3.6, 0], 0.15)); const b = boomerang(2.6); b.position.set(-2.4, 5.4, 0); scene.add(b); const f = frisbee(1.2); f.position.set(0.8, 4.4, 0); scene.add(f); const bl = put(scene, bulb(1.1), 3.2, 4.4, 0, 1.0); const bb = add(scene, bubble(3.0, 2.6), 3.4, 11.4, 0); const q = label('?', 2.2, '#2a1008'); q.position.set(3.4, 11.4, 0.7); scene.add(q); const tag = tagAt(scene, 'KEMBALI SENDIRI?', 1.3, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { b.spin(t, 0.7); f.rotation.y = t * 3; const bq = easeOut(range(t, 0.3, 0.55)); popO(bb, bq); q.visible = bq > 0; popH(tag, 1.3, easeOut(range(t, 1.5, 1.75))); place(c, [lerp(1, 0, t / 3.0), 6.6, lerp(22, 20, t / 3.0)], [0, 6.4, 0]); pin(c, tag, 0.84, 14); return { bloom: 0.35 }; }); }
// 16 CTA
function s16(ctx) {
  const scene = studio(ctx, [0x14103a, 0x3a2a8a, 0xb060c0], 0x2a2250); const th = add(scene, thumb(1), 0, 8.0, 0, 1.4); const sb = add(scene, button('SUBSCRIBE', 0xe81c1c, 6, 1.5), 0, 5.4, 0); const fw = add(scene, button('+ FOLLOW', 0x1f8fff, 4.6, 1.3), 0, 3.4, 0); const cm = add(scene, bubble(5.6, 1.5, 0xffffff), 0, 1.4, 0); const ct = label('KOMEN', 1.1, '#2a1008'); ct.position.set(0, 1.4, 0.5); scene.add(ct);
  const cur = add(scene, cursor(1), 3.5, 2, 1.5); const sp = sparks(150, { speed: 8, spread: 3, gravity: -4, life: 1.2, size: 0.2, seed: 18, dir: V(0, 0.4, 1), color: [1, 0.85, 0.35] }); sp.position.set(0, 6, 0.5); scene.add(sp); const dec = boomerang(2.0); dec.position.set(-4.4, 4.6, 0); scene.add(dec); const c = cam(46);
  return out(scene, c, (t) => { dec.spin(t, 0.8); popO(th, easeOut(range(t, 2.0, 2.25)), 1.4 * (1 + 0.05 * Math.sin(t * 9))); popO(sb, easeOut(range(t, 2.66, 2.91)), 1 - 0.1 * Math.sin(Math.PI * range(t, 3.1, 3.35))); popO(fw, easeOut(range(t, 3.42, 3.67)), 1 - 0.1 * Math.sin(Math.PI * range(t, 3.85, 4.1))); const q = easeOut(range(t, 0.15, 0.4)); popO(cm, q); ct.visible = q > 0; const m = easeInOut(range(t, 2.66, 3.0)), n = easeInOut(range(t, 3.42, 3.8)); cur.position.set(lerp(lerp(4, 1.6, m), 1.3, n), lerp(lerp(1.5, 5.3, m), 3.3, n), 1.2); sp.update(t - 2.66); place(c, [lerp(1.5, 0, t / 4.6), 5.3, lerp(22, 20, t / 4.6)], [0, 4.6, 0]); return { bloom: 0.4 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
