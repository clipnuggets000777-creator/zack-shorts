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
import { paper } from './kerupuk.js';
import { tortoise, cheetah, track, finish, posts } from './kura.js';
import { acacia } from './props.js';
import { building } from './fall.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[24.39, 24.72, 24.89, 25.16]];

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

// =============== shots ===============
// 1 hook: tortoise vs cheetah
function s1(ctx) {
  const scene = day(ctx); track(scene, 90); startLine(scene, 1.8); const tt = put(scene, tortoise(), -0.9, 0.05, 1.3, 1.25), ch = put(scene, cheetah(), -0.8, 0.05, -1.3, 1.3); const tag = tagAt(scene, 'KURA-KURA vs CHEETAH', 1.6, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { tt.walk(t, 1.2, 0.35); ch.run(t, 6, 0.12); popH(tag, 1.6, easeOut(range(t, 1.3, 1.6))); const w = easeInOut(t / 3.1); place(c, [lerp(4, 2, w), lerp(8, 6, w), lerp(19, 16, w)], [0, 1.4, 0]); pin(c, tag, 0.8); return { bloom: 0.35 }; });
}
// 2 many people think it is impossible
function s2(ctx) {
  const scene = day(ctx, 18); const tt = put(scene, tortoise(), 0, 0.05, -8, 1.9); const x = cross(3.2); x.position.set(0, 4.4, -6); scene.add(x);
  const cr = crowd(60, (i, t, r) => ({ x: (i % 10 - 4.5) * 1.0 + (r[0] - 0.5) * 0.5, y: Math.max(0, Math.sin(t * 8 + r[1] * 6)) * 0.2, z: 2 - Math.floor(i / 10) * 1.05, yaw: (r[2] - 0.5) * 0.7, s: 1.1 }), 22); scene.add(cr); const tag = tagAt(scene, 'MUSTAHIL!', 1.5, '#ff6a5a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); tt.walk(t, 1.2, 0.5); const q = easeOut(range(t, 0.9, 1.15)); x.visible = q > 0; x.scale.setScalar(lerp(2, 1, q)); popH(tag, 1.5, easeOut(range(t, 0.9, 1.15))); place(c, [lerp(3, 0, t / 2.0), 6.2, lerp(21, 19, t / 2.0)], [0, 3.4, -2]); pin(c, tag, 0.72); return { bloom: 0.35 }; });
}
// 3 tortoises are slow
function s3(ctx) {
  const scene = day(ctx); track(scene, 90); const tt = put(scene, tortoise(), -1, 0.05, 0, 1.5); const zz = label('Zzz', 1.1, '#ffffff'); scene.add(zz); const tag = tagAt(scene, 'LAMBAT!', 1.5, '#ffb347', 0, 0, 0); const sk = posts(scene, 12, 5, -4, 1.6); const c = cam(42);
  return out(scene, c, (t) => { tt.walk(t, 0.9, 1); tt.sleepy(0.55); tt.position.x = -1 + 0.25 * t; sk(0.5 * t); zz.position.set(tt.position.x + 2.6, 3.0 + Math.sin(t * 2.4) * 0.2, 0.6); zz.visible = t > 0.25; popH(tag, 1.5, easeOut(range(t, 0.95, 1.2))); place(c, [tt.position.x + 0.5, 2.6, 15.5], [tt.position.x + 0.5, 1.7, 0]); pin(c, tag, 0.75); return { bloom: 0.3 }; });
}
// 4 walks 0.6 km/h
function s4(ctx) {
  const scene = day(ctx); track(scene, 90); const tt = put(scene, tortoise(), 0, 0.05, 0, 1.55); const sk = posts(scene, 12, 5, -4, 1.6); const tag = tagAt(scene, '0,6 KM/JAM', 1.7, '#ffd23c', 0, 0, 0); const c = cam(44);
  return out(scene, c, (t) => { tt.walk(t, 1.1, 1); sk(0.9 * t); popH(tag, 1.7, easeOut(range(t, 1.7, 1.95))); place(c, [Math.sin(t * 0.8) * 0.4, 2.8, 15.5], [0.2, 1.8, 0]); pin(c, tag, 0.78); return { bloom: 0.3 }; });
}
// 5 the cheetah, fastest land animal
function s5(ctx) {
  const scene = day(ctx, 24); track(scene, 120); const ch = put(scene, cheetah(), 0, 0.05, 0, 1.4); const sk = posts(scene, 14, 5, -4.2, 1.8); const c = cam(44);
  return out(scene, c, (t) => { ch.run(t, 11, 1); sk(34 * t); const s = shake(t, 2, 3); place(c, [s[0] * 6 + Math.sin(t) * 0.5, 2.8 + s[1] * 6, 14.5], [0.2, 1.9, 0]); return { bloom: 0.35 }; });
}
// 6 up to 114 km/h
function s6(ctx) {
  const scene = day(ctx, 24); track(scene, 120); const ch = put(scene, cheetah(), 0, 0.05, 0, 1.4); const sk = posts(scene, 14, 5, -4.2, 1.8); const g = gauge(); scene.add(g); g.scale.setScalar(3.6); const c = cam(44);
  return out(scene, c, (t) => { ch.run(t, 11, 1); sk(36 * t); g.set(114 * easeOut(range(t, 0.2, 2.1))); const s = shake(t, 2, 5); place(c, [lerp(4, 2.5, t / 2.85) + s[0] * 6, 2.8 + s[1] * 6, 14.5], [0.3, 1.9, 0]); pin(c, g, 0.58, 12); return { bloom: 0.35 }; });
}
// 7 almost 200 times faster
function s7(ctx) {
  const scene = day(ctx, 24); track(scene, 120); const tt = put(scene, tortoise(), 0, 0.05, 1.0, 1.3), ch = put(scene, cheetah(), -18, 0.05, -1.0, 1.3); const tag = tagAt(scene, '200× LEBIH CEPAT', 1.6, '#ff6a5a', 0, 0, 0); const sk = posts(scene, 12, 6, -4.4, 1.6); const c = cam(46);
  return out(scene, c, (t) => { tt.walk(t, 1.0, 1); ch.run(t, 12, 1); ch.position.x = lerp(-18, 18, easeIn(range(t, 0.2, 1.5))); sk(0.8 * t); popH(tag, 1.6, easeOut(range(t, 0.45, 0.7))); place(c, [0, 3.6, 19], [0, 1.6, 0]); pin(c, tag, 0.75); return { bloom: 0.4 }; });
}
// 8 only 200-300 m before overheating
function s8(ctx) {
  const scene = day(ctx, 24); track(scene, 140); const ch = put(scene, cheetah(), 0, 0.05, 0, 1.4); const sk = posts(scene, 14, 5, -4.2, 1.8);
  const flags = ['100 M', '200 M', '300 M'].map((tx, i) => { const g = new THREE.Group(); g.add(slab(0.15, 3.4, 0.15, 0xffffff, [0, 1.7, 0], 0.03)); const l = label(tx, 1.0, '#ffd23c'); l.position.set(0, 3.9, 0.2); g.add(l); g.userData.D = 12 + i * 26; scene.add(g); g.position.z = -2.9; return g; });
  const heat = glowSprite(0xff3a10, 1); scene.add(heat); const sm = smoke(18, 41, { size: 1.1, rise: 1.6, spread: 1.8, life: 1.4, color: 0xffffff, opacity: 0.6 }); scene.add(sm); const t1 = tagAt(scene, '200–300 M', 1.5, '#ffd23c', 0, 0, 0), t2 = tagAt(scene, 'KEPANASAN!', 1.5, '#ff6a5a', 0, 0, 0); const c = cam(44);
  return out(scene, c, (t) => { const slow = easeIn(range(t, 2.4, 3.7)); const d = 22 * t - 13 * Math.max(0, t - 2.4) ** 2; ch.run(t, 11 * (1 - 0.55 * slow), 1 - 0.7 * slow); ch.pant(range(t, 2.5, 3.1)); sk(d); flags.forEach(f => { f.position.x = f.userData.D - d; f.visible = Math.abs(f.position.x) < 12; }); const h = range(t, 0.8, 3.2); heat.visible = h > 0; heat.position.set(0, 1.9, 0.8); heat.scale.setScalar(4.2); heat.material.opacity = 0.65 * h; sm.position.set(-1.2, 3.2, 0.3); sm.visible = t > 2.6; sm.update(t - 2.6); popH(t1, 1.5, easeOut(range(t, 1.95, 2.2))); popH(t2, 1.5, easeOut(range(t, 3.3, 3.55))); place(c, [0, 2.8, 14.5], [0.2, 1.9, 0]); pin(c, t1, 0.78); pin(c, t2, 0.58); return { bloom: 0.4 }; });
}
// 9 the tortoise is far behind
function s9(ctx) {
  const scene = day(ctx, 30); track(scene, 140); const fin = finish(6.4); scene.add(fin); const ch = put(scene, cheetah(), 3.4, 0.05, 0.2, 1.5), tt = put(scene, tortoise(), -10, 0.05, 0.2, 1.4); const tag = tagAt(scene, 'KETINGGALAN JAUH', 1.6, '#ffd23c', 0, 0, 0); const rl = ruler(-9.5, 2.6, 0xff6a5a, 0.1); rl.rotation.z = -Math.PI / 2; rl.position.set(0, 5.2, 0); scene.add(rl); const c = cam(46);
  return out(scene, c, (t) => { ch.run(t, 3, 0.1); ch.pant(1); ch.rotation.y = -0.25; tt.walk(t, 1.0, 1); tt.position.x = -10 + 0.35 * t; rl.set(easeOut(range(t, 0.4, 1.6))); popH(tag, 1.6, easeOut(range(t, 1.7, 1.95))); place(c, [lerp(-3, 0, t / 2.9), 5.0, 30], [-2.4, 2.2, 0]); pin(c, tag, 0.78); return { bloom: 0.3 }; });
}
// 10 but what if the tortoise grows?
function s10(ctx) {
  const scene = day(ctx, 20); const tt = put(scene, tortoise(), -1.1, 0.05, 0, 2.0, -Math.PI / 2); const bb = add(scene, bubble(3.0, 2.4), 1.3, 6.0, 0); const q = label('?', 2.2, '#2a1008'); q.position.set(1.3, 6.0, 0.7); scene.add(q); const c = cam(46);
  return out(scene, c, (t) => { tt.walk(t, 1.0, 0.3); tt.sleepy(0); popO(bb, easeOut(range(t, 0.25, 0.5))); q.visible = t > 0.25; place(c, [lerp(-1, 1, t / 1.5), 3.6, 14], [0, 2.6, 0]); return { bloom: 0.35 }; });
}
// 11 the tortoise gets bigger and bigger
function s11(ctx) {
  const scene = day(ctx, 30); const tt = put(scene, tortoise(), 0, 0.05, 0, 1.6); const trees = [-6, 6, 9, -9].map((x, i) => put(scene, acacia(3), x, 0, 3 + (i % 2) * 2, 1.3)); const houses = [-4, 4].map((x, i) => { const h = slab(2.6, 1.8, 2.4, [0xe8a66a, 0xd96b5a][i], [x, 0.9, 6], 0.12); scene.add(h); return h; }); const tag = tagAt(scene, 'MAKIN BESAR?', 1.6, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const g = easeInOut(range(t, 0.2, 2.7)); tt.scale.setScalar(lerp(1.6, 7.5, g)); tt.walk(t, 1.0, 1); const w = easeInOut(range(t, 0, 2.9)); place(c, [lerp(3, 9, w), lerp(3.5, 15, w), lerp(14, 62, w)], [0, lerp(1.8, 6.5, w), 0]); popH(tag, 1.6, easeOut(range(t, 1.3, 1.55))); pin(c, tag, 0.78); return { bloom: 0.3 }; });
}
// 12 bigger body, longer stride, faster
function s12(ctx) {
  const scene = day(ctx, 26); track(scene, 120); const A = put(scene, tortoise(), -6, 0.05, 2.2, 1.1), B = put(scene, tortoise(), -6, 0.05, -1.2, 2.6); const fa = [], fb = []; const fp = (arr, stride, z, r) => { for (let k = 0; k < 16; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.04, 14), new THREE.MeshStandardMaterial({ color: 0x5a3b22 })); m.position.set(-5 + k * stride, 0.09, z); m.scale.z = 1.4; scene.add(m); arr.push(m); } };
  fp(fa, 0.9, 2.2, 0.22); fp(fb, 2.2, -1.2, 0.5); const ta = tagAt(scene, 'KECIL', 1.3, '#ffffff', 0, 0, 0), tb = tagAt(scene, 'BESAR', 1.6, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { A.position.x = -6 + 1.2 * t; B.position.x = -6 + 2.4 * t; A.walk(t, 2.0, 1); B.walk(t, 1.5, 1); fa.forEach((m, k) => { m.visible = A.position.x > m.position.x + 0.3; }); fb.forEach((m, k) => { m.visible = B.position.x > m.position.x + 0.8; }); ta.position.set(A.position.x, 2.4, 2.2); tb.position.set(B.position.x, 5.2, -1.2); const mx = -6 + 1.8 * t + 1; place(c, [mx, 7, 31], [mx, 2.2, 0]); return { bloom: 0.3 }; });
}
// 13 rough calculation
function s13(ctx) {
  const scene = studio(ctx, SKY, 0xd5ecf8, 16); const p = paper(7.8, 9.6); add(scene, p, 0, 5.6, 0); p.rotation.y = -0.08; const mkBar = (y, wid, color) => { const pv = new THREE.Group(); pv.position.set(-3.1, y, 0.1); const b = slab(wid, 0.6, 0.1, color, [wid / 2, 0, 0], 0.1); pv.add(b); p.add(pv); return pv; };
  const bc = mkBar(1.2, 6.2, 0xe2432e), bt = mkBar(-1.6, 6.2, 0x2e9d4a); const l1 = label('CHEETAH 114', 0.9, '#e2432e'), l2 = label('KURA-KURA 0,6', 0.9, '#2e9d4a'); l1.position.set(0, 2.5, 0.2); l2.position.set(0, -0.3, 0.2); p.add(l1, l2); const eq = label('= ?', 1.8, '#1f5fbf'); eq.position.set(0, -3.8, 0.2); p.add(eq); const ok = tag => tag; const tag = tagAt(scene, 'SAMA CEPAT!', 1.5, '#6dff8c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { bc.scale.x = Math.max(0.001, easeOut(range(t, 0.15, 0.7))); bt.scale.x = lerp(0.02, 1, easeInOut(range(t, 1.2, 2.3))); l1.visible = t > 0.15; l2.visible = t > 0.4; eq.visible = t > 2.3; popH(tag, 1.5, easeOut(range(t, 2.35, 2.6))); place(c, [lerp(-1.5, 1, t / 2.7), 6.2, lerp(21, 18, t / 2.7)], [0, 5.8, 0]); pin(c, tag, 0.78); return { bloom: 0.3 }; });
}
// 14 47 km long
function s14(ctx) {
  const scene = day(ctx, 60); const tt = put(scene, tortoise(), 0, 0.05, 0, 9.5); const rl = ruler(-21, 21, 0xffd23c, 0.45); rl.rotation.z = -Math.PI / 2; rl.position.set(0, 19, 4); scene.add(rl); for (let i = 0; i < 14; i++) { const b = building({ floors: 2 + (i * 3) % 5, w: 9, color: [0xd9a577, 0xc9d3dc, 0xe8c27a][i % 3] }); put(scene, b, -24 + i * 3.8, 0, 22, 0.33); } const tag = tagAt(scene, '47 KM', 2.4, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { tt.walk(t, 0.8, 1); rl.set(easeOut(range(t, 0.2, 1.4))); popH(tag, 2.4, easeOut(range(t, 1.5, 1.8))); place(c, [lerp(-4, 4, t / 2.9), 14, 95], [0, 11, 0]); pin(c, tag, 0.7, 40); return { bloom: 0.3 }; });
}
// 15 as big as a city
function s15(ctx) {
  const scene = day(ctx, 60); const tt = put(scene, tortoise(), 0, 0, -44, 13, -Math.PI / 2); const rows = []; for (let i = 0; i < 7; i++) for (const sx of [-1, 1]) { const b = building({ floors: 3 + (i * 2) % 6, w: 9, color: [0xd9a577, 0xc9d3dc, 0xe8c27a, 0xb9c7a8][(i + (sx > 0 ? 1 : 0)) % 4] }); put(scene, b, sx * (8 + (i % 2) * 2), 0, 6 - i * 7, 1, sx > 0 ? -0.35 : 0.35); rows.push(b); } const tag = tagAt(scene, 'SEBESAR KOTA!', 1.7, '#ff6a5a', 0, 0, 0); const c = cam(50);
  return out(scene, c, (t) => { tt.walk(t, 0.8, 1); const s = shake(t, 5, 2); place(c, [s[0] * 8, 2 + s[1] * 8, 16], [0, lerp(11, 16, easeInOut(t / 1.9)), -40]); popH(tag, 1.7, easeOut(range(t, 0.2, 0.45))); pin(c, tag, 0.8); return { bloom: 0.3 }; });
}
// 16 so can a tortoise beat a cheetah?
function s16(ctx) {
  const scene = day(ctx); track(scene, 90); startLine(scene, 0); const tt = put(scene, tortoise(), -2.4, 0.05, 0, 1.25), ch = put(scene, cheetah(), 2.6, 0.05, 0, 1.3, Math.PI); const bb = add(scene, bubble(3.0, 2.4), 0, 6.0, 0); const q = label('?', 2.2, '#2a1008'); q.position.set(0, 6.0, 0.7); scene.add(q); const c = cam(46);
  return out(scene, c, (t) => { tt.walk(t, 1.2, 0.3); ch.run(t, 6, 0.15); popO(bb, easeOut(range(t, 0.3, 0.6))); q.visible = t > 0.3; bb.position.y = 6.0 + Math.sin(t * 3) * 0.12; q.position.y = bb.position.y; place(c, [lerp(-1, 1, t / 3.2), 3.2, 17], [0, 2.2, 0]); return { bloom: 0.35 }; });
}
// 17 yes, if it is the size of a city
function s17(ctx) {
  const scene = day(ctx, 40); track(scene, 160); const tt = put(scene, tortoise(), 2, 0.05, 0, 7); const ch = put(scene, cheetah(), 0, 0.05, 6.5, 1.2); const sk = posts(scene, 14, 8, -10, 3); const ok = tick(3.2); ok.position.set(0, 17.5, 3); scene.add(ok); const c = cam(46);
  return out(scene, c, (t) => { tt.walk(t, 1.0, 1); ch.run(t, 12, 1); ch.position.x = lerp(6, -14, easeIn(range(t, 0, 2.8))); sk(10 * t); const p = easeOut(range(t, 0.15, 0.4)); ok.visible = p > 0; ok.scale.setScalar(lerp(2.4, 1.3, p)); const s = shake(t, 2.5, 4); place(c, [lerp(-6, 4, t / 2.8) + s[0] * 8, 6 + s[1] * 8, 48], [1, 8, 0]); return { bloom: 0.4 }; });
}
// 18 if not, it loses badly
function s18(ctx) {
  const scene = day(ctx, 30); track(scene, 140); const fin = finish(5.0); scene.add(fin); const ch = put(scene, cheetah(), 2.4, 0.05, 0.4, 1.4, -0.3), tt = put(scene, tortoise(), -7.2, 0.05, 0.4, 1.3); const x = cross(2.8); x.position.set(-6.9, 3.4, 1.5); scene.add(x); const cf1 = sparks(160, { speed: 7, spread: 3, gravity: -5, life: 1.6, size: 0.18, seed: 9, dir: V(0, 1, 0.3), color: [1, 0.8, 0.3] }), cf2 = sparks(160, { speed: 7, spread: 3, gravity: -5, life: 1.6, size: 0.18, seed: 10, dir: V(0, 1, 0.3), color: [0.4, 0.8, 1] }); cf1.position.set(2, 4, 1); cf2.position.set(2, 4, 1); scene.add(cf1, cf2); const tag = tagAt(scene, 'KALAH TELAK!', 1.7, '#ff6a5a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { ch.run(t, 3, 0.1); ch.pant(0.6); tt.walk(t, 1.0, 1); tt.position.x = -7.2 + 0.3 * t; tt.sleepy(0.4); const q = easeOut(range(t, 1.45, 1.7)); x.visible = q > 0; x.scale.setScalar(lerp(2, 1, q)); cf1.update(Math.max(0, t - 0.2)); cf2.update(Math.max(0, t - 0.5)); popH(tag, 1.7, easeOut(range(t, 2.5, 2.75))); place(c, [lerp(-1, 1, t / 3.8), 4.6, 28], [-2, 2, 0]); pin(c, tag, 0.78); return { bloom: 0.4 }; });
}
// 19 which animal vs cheetah? comment
function s19(ctx) {
  const scene = studio(ctx, RED, 0x6a3428); scene.add(slab(7.6, 0.8, 3.6, 0x5a3b22, [-0.4, 3.6, 0], 0.15)); const ch = put(scene, cheetah(), -2.6, 4.0, 0, 1.2); const cols = [0x8a5ad0, 0x1fb5a0, 0xff8a2a]; const bs = cols.map((col, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.4, 32), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }))); g.children[0].rotation.x = Math.PI / 2; const l = label('?', 1.5, '#ffffff'); l.position.set(0, 0, 0.5); g.add(l); g.position.set(3.4, 5.2 + i * 2.4, 0); scene.add(g); return g; });
  const bb = add(scene, bubble(7.4, 2.2), 0, 12.4, 0); const txt = label('lawan cheetah?', 1.2, '#2a1008'); txt.position.set(0, 12.4, 0.7); scene.add(txt); const kom = tagAt(scene, 'TULIS DI KOMEN!', 1.4, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { ch.userData.y0 = 4.0; ch.run(t, 6, 0.25); bs.forEach((g, i) => { const p = easeOut(range(t, 0.7 + i * 0.28, 0.95 + i * 0.28)); g.visible = p > 0; g.scale.setScalar(lerp(1.7, 1, p)); g.position.y = 5.2 + i * 2.4 + Math.max(0, Math.sin(t * 5 - i)) * 0.25; }); const b = easeOut(range(t, 0.2, 0.45)); popO(bb, b); txt.visible = b > 0; popH(kom, 1.4, easeOut(range(t, 2.6, 2.85))); place(c, [lerp(1, 0, t / 3.7), 7.4, 24], [0, 7.8, 0]); pin(c, kom, 0.72, 14); return { bloom: 0.45 }; });
}
// 20 like, subscribe, follow, comment
function s20(ctx) {
  const scene = studio(ctx, [0x14103a, 0x3a2a8a, 0xb060c0], 0x2a2250); const th = add(scene, thumb(1), 0, 8.0, 0, 1.4); const sb = add(scene, button('SUBSCRIBE', 0xe81c1c, 6, 1.5), 0, 5.4, 0); const fw = add(scene, button('+ FOLLOW', 0x1f8fff, 4.6, 1.3), 0, 3.4, 0); const cm = add(scene, bubble(5.6, 1.5, 0xffffff), 0, 1.4, 0); const ct = label('KOMEN', 1.1, '#2a1008'); ct.position.set(0, 1.4, 0.5); scene.add(ct);
  const cur = add(scene, cursor(1), 3.5, 2, 1.5); const sp = sparks(150, { speed: 8, spread: 3, gravity: -4, life: 1.2, size: 0.2, seed: 18, dir: V(0, 0.4, 1), color: [1, 0.85, 0.35] }); sp.position.set(0, 6, 0.5); scene.add(sp); const tk = put(scene, tortoise(), -3.6, 6.8, 0, 0.8); const c = cam(46);
  return out(scene, c, (t) => { tk.walk(t, 1.5, 1); tk.rotation.y = t * 1.2; popO(th, easeOut(range(t, 0.7, 0.95)), 1.4 * (1 + 0.05 * Math.sin(t * 9))); popO(sb, easeOut(range(t, 1.05, 1.3)), 1 - 0.1 * Math.sin(Math.PI * range(t, 1.5, 1.75))); popO(fw, easeOut(range(t, 1.9, 2.15)), 1 - 0.1 * Math.sin(Math.PI * range(t, 2.35, 2.6))); const q = easeOut(range(t, 2.5, 2.75)); popO(cm, q); ct.visible = q > 0; const m = easeInOut(range(t, 1.3, 1.6)), n = easeInOut(range(t, 2.1, 2.45)); cur.position.set(lerp(lerp(4, 1.6, m), 1.3, n), lerp(lerp(1.5, 5.3, m), 3.3, n), 1.2); sp.update(t - 1.6); place(c, [lerp(1.5, 0, t / 3.0), 5.3, lerp(22, 20, t / 3.0)], [0, 4.6, 0]); return { bloom: 0.5 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
