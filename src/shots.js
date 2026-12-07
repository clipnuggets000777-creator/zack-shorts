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
import { hippo, semi, weighScale, rope, tire } from './hippo.js';
import { track, posts } from './kura.js';
import { acacia, car } from './props.js';
import { building } from './fall.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[19.76, 20.09, 20.26, 20.53]];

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

// =============== hippo scene helpers ===============
const road = (scene, ax = false) => { const r = ax ? slab(90, 0.08, 9, 0x4a4d55, [0, 0, 0], 0.02) : slab(9, 0.08, 90, 0x4a4d55, [0, 0, 0], 0.02); r.castShadow = false; scene.add(r); for (let i = -12; i <= 12; i++) { const d = ax ? slab(1.6, 0.02, 0.18, 0xf2f2f2, [i * 3.5, 0.05, 0], 0) : slab(0.18, 0.02, 1.6, 0xf2f2f2, [0, 0.05, i * 3.5], 0); d.castShadow = false; scene.add(d); } return r; };
const W = (o, x, y, z) => { o.updateMatrixWorld(true); return o.localToWorld(V(x, y, z)); };
// tug layout along z: hippo near the camera facing -z, semi far away facing +z, joined by a rope
function tug(scene, hz = 5, tz = -13) { road(scene); const hp = put(scene, hippo(), 0, 0.04, hz, 0.85, Math.PI / 2); const tr = put(scene, semi(0xd83a2e), 0, 0.04, tz, 0.8, -Math.PI / 2); const rp = rope(V(0, 1, 0), V(0, 1, -1), 0.09); scene.add(rp); const upd = () => rp.set(W(hp, 3.1, 1.0, 0), W(tr, 5.7, 1.3, 0)); upd(); return { hp, tr, rp, upd }; }
const dust = (scene, seed = 3) => { const sp = sparks(90, { speed: 2.4, spread: 1.4, gravity: -1, life: 1.0, size: 0.3, seed, dir: V(0, 1, 0.4), color: [0.8, 0.7, 0.55] }); scene.add(sp); return sp; };

// =============== shots ===============
// 1 hook
function s1(ctx) {
  const scene = day(ctx, 40); const { hp, upd } = tug(scene, 3, -13); const tag = tagAt(scene, 'KUDA NIL vs TRUK', 1.5, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { hp.userData.t = t; hp.walk(t, 1.2, 0.3); hp.mouth(0.12); upd(); const w = easeInOut(t / 3.0); place(c, [lerp(7.5, 5.5, w), 3.4, lerp(13, 11, w)], [-0.5, 1.9, -3]); popH(tag, 1.5, easeOut(range(t, 0.55, 0.8))); pin(c, tag, 0.84); return { bloom: 0.35 }; });
}
// 2 many people think it can
function s2(ctx) {
  const scene = day(ctx, 18); const cr = crowd(60, (i, t, r) => ({ x: (i % 10 - 4.5) * 1.0 + (r[0] - 0.5) * 0.5, y: Math.max(0, Math.sin(t * 8 + r[1] * 6)) * 0.2, z: 2 - Math.floor(i / 10) * 1.05, yaw: (r[2] - 0.5) * 0.7, s: 1.1 }), 22); scene.add(cr);
  const bb = add(scene, bubble(7.4, 5.2), 0, 8.2, -4); const hp = put(scene, hippo(), 0.4, 5.9, -3.6, 0.9, -0.6); const tag = tagAt(scene, 'BISA!', 1.6, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); hp.userData.t = t; hp.walk(t, 1.5, 0.4); popO(bb, easeOut(range(t, 0.2, 0.45))); hp.visible = t > 0.25; popH(tag, 1.6, easeOut(range(t, 0.8, 1.05))); place(c, [lerp(2, 0, t / 1.9), 6.4, lerp(22, 20, t / 1.9)], [0, 4.4, -2]); pin(c, tag, 0.72); return { bloom: 0.35 }; });
}
// 3 hippos are strong: a big roar
function s3(ctx) {
  const scene = day(ctx, 24); road(scene, true); const hp = put(scene, hippo(), 0, 0.04, 0, 1.1, -0.55); const sp = sparks(120, { speed: 7, spread: 3, gravity: -4, life: 1.0, size: 0.18, seed: 5, dir: V(0.3, 0.8, 0.5), color: [1, 0.85, 0.3] }); sp.position.set(2.2, 2.4, 1.6); scene.add(sp); const tag = tagAt(scene, 'KUAT!', 2.0, '#ff8a3a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { hp.userData.t = t; hp.walk(t, 2, 0.3); hp.mouth(easeOut(range(t, 0.3, 0.7)) * (0.7 + 0.3 * Math.sin(t * 9))); hp.puff(0.5 + 0.5 * Math.sin(t * 8)); sp.update(Math.max(0, t - 0.3)); const s = shake(t, 1.2, 1.5); popH(tag, 2.0, easeOut(range(t, 0.55, 0.8))); place(c, [lerp(5.5, 3.5, t / 2.0) + s[0], 3.0 + s[1], lerp(13, 11, t / 2.0)], [0.8, 1.8, 0]); pin(c, tag, 0.84); return { bloom: 0.4 }; });
}
// 4 3,200 kg on a scale
function s4(ctx) {
  const scene = day(ctx, 24); road(scene, true); const sc = put(scene, weighScale(7.4, 3.6), 0, 0, 0, 1); const hp = put(scene, hippo(), 0, sc.top, 0, 0.8, -0.2); const tag = tagAt(scene, '3.200 KG', 2.0, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { hp.userData.t = t; hp.walk(t, 1.0, 0.15); sc.set(easeOut(range(t, 0.4, 2.8))); sc.position.y = -0.06 * easeOut(range(t, 0.2, 0.7)); hp.position.y = sc.top + sc.position.y; popH(tag, 2.0, easeOut(range(t, 1.5, 1.75))); place(c, [lerp(2, -1, t / 3.5), 3.8, lerp(14.5, 13.5, t / 3.5)], [0, 2.4, 0]); pin(c, tag, 0.84); return { bloom: 0.35 }; });
}
// 5 huge teeth
function s5(ctx) {
  const scene = day(ctx, 24); road(scene, true); const hp = put(scene, hippo(), 0, 0.04, 0, 1.3, -0.6); const rl = ruler(0, 1); scene.add(rl); const tag = tagAt(scene, '50 CM+', 1.8, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { hp.userData.t = t; hp.walk(t, 1.0, 0.1); hp.mouth(easeOut(range(t, 0.2, 1.0))); hp.updateMatrixWorld(true); const b = hp.tusk.localToWorld(V(0, -0.35, 0)), tp = hp.tusk.localToWorld(V(0, 0.35, 0)); rl.visible = false; rl.children.forEach(() => {}); rl.userData.k = 1; const y0 = b.y, y1 = tp.y; const bar = rl.children[0], a = rl.children[1], bb = rl.children[2]; const k = easeOut(range(t, 1.7, 2.3)); const top = y0 + (y1 - y0) * Math.max(0.001, k); bar.scale.y = Math.abs(top - y0); bar.position.y = (y0 + top) / 2; a.position.y = y0; bb.position.y = top; popH(tag, 1.8, easeOut(range(t, 2.3, 2.55))); place(c, [lerp(6, 5, t / 4.0), 2.6, lerp(10, 9, t / 4.0)], [3.3, 1.5, 2.0]); pin(c, tag, 0.84); return { bloom: 0.35 }; });
}
// 6 runs 30 km/h
function s6(ctx) {
  const scene = day(ctx, 30); track(scene, 90); const hp = put(scene, hippo(), 0, 0.05, 0, 0.9); const sk = posts(scene, 12, 5, -4, 1.6); const dt = dust(scene, 6); const tag = tagAt(scene, '30 KM/JAM', 1.7, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { hp.userData.t = t; hp.run(t, 1.6, 1); sk(14 * t); dt.position.set(-2.4, 0.2, 0.6); dt.update(t); place(c, [0.9, 2.9, 19], [0.9, 1.5, 0]); popH(tag, 1.7, easeOut(range(t, 1.4, 1.65))); pin(c, tag, 0.82); return { bloom: 0.35 }; });
}
// 7 come on, pull the truck! (then dip to black)
function s7(ctx) {
  const scene = day(ctx, 40); const { hp, upd } = tug(scene); const dt = dust(scene, 7); dt.position.set(0, 0.2, 5); const c = cam(46);
  return out(scene, c, (t) => { hp.userData.t = t; hp.walk(t, 3, 0.35); hp.mouth(0.1); hp.rotation.z = 0.1; hp.position.z = 5 + Math.sin(t * 20) * 0.04; upd(); dt.update(t); const s = shake(t, 1.0, 2.5); place(c, [lerp(6.5, 5, t / 2.0) + s[0], 1.9 + s[1], lerp(8, 6.5, t / 2.0)], [-0.3, 1.5, 1]); return { bloom: 0.4 }; });
}
// 8 the loaded semi weighs 36 tons
function s8(ctx) {
  const scene = day(ctx, 40); road(scene, true); const sc = put(scene, weighScale(13, 4.4), 0, 0, 0, 1); const tr = put(scene, semi(0xd83a2e), -26, sc.top, 0, 1.0); const tag = tagAt(scene, '36 TON', 2.4, '#ff8a3a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const p = easeOut(range(t, 0, 1.9)); tr.position.x = lerp(-26, 0.2, p); tr.roll(tr.position.x); sc.set(easeOut(range(t, 2.0, 4.2))); tr.position.y = sc.top - 0.08 * range(t, 2.0, 2.6); popH(tag, 2.4, easeOut(range(t, 3.3, 3.55))); place(c, [lerp(3, 0, t / 5.1), 5.4, 29], [0, 2.8, 0]); pin(c, tag, 0.82); return { bloom: 0.35 }; });
}
// 9 eleven hippos weigh one truck
function s9(ctx) {
  const scene = day(ctx, 30); road(scene, true); const tr = put(scene, semi(0xd83a2e), -0.4, 0.04, -9, 0.7); const hs = []; for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) { if (hs.length >= 11) break; const h = put(scene, hippo(), (q - 1) * 3.1 + 0.4, 0.04, 4.8 - r * 2.7, 0.3, -0.35); hs.push(h); } const tag = tagAt(scene, '11x', 3.0, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { hs.forEach((h, i) => { h.userData.t = t; h.walk(t, 1.4, 0.2); popO(h, easeOut(range(t, 0.3 + i * 0.16, 0.5 + i * 0.16)), 0.3); h.rotation.y = -0.35; }); popH(tag, 3.0, easeOut(range(t, 0.5, 0.8))); place(c, [lerp(-1.5, 1.5, t / 3.6), 13, lerp(19, 17.5, t / 3.6)], [0, 0.6, -2]); pin(c, tag, 0.82); return { bloom: 0.35 }; });
}
// 10 friction: tyre grips, hoof slips
function s10(ctx) {
  const scene = day(ctx, 24); scene.add(slab(30, 0.1, 10, 0x9b7b52, [0, 0.0, 0], 0.03)); const ty = put(scene, tire(1.2), -1.9, 0.05, 0, 1); const foot = new THREE.Group(); const skin = new THREE.MeshStandardMaterial({ color: 0x9a8aa6, roughness: 0.55 }); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 2.6, 24), skin); leg.position.y = 2.1; leg.castShadow = true; foot.add(leg); const hoof = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), new THREE.MeshStandardMaterial({ color: 0x2a2030, roughness: 0.5 })); hoof.scale.set(1.35, 0.45, 1.0); hoof.position.y = 0.45; hoof.castShadow = true; foot.add(hoof); foot.position.set(1.9, 0, 0); scene.add(foot);
  const a1 = arrow(0xff3b30, 1.4), a2 = arrow(0xff3b30, 1.4); for (const [a, x] of [[a1, -1.9], [a2, 1.9]]) { a.rotation.z = Math.PI / 2; a.position.set(x + 0.6, 0.35, 1.7); scene.add(a); } const lt = tagAt(scene, 'BAN', 1.0, '#ffffff', -1.9, 3.9, 1), lf = tagAt(scene, 'KAKI', 1.0, '#ffffff', 1.9, 4.1, 1); const tag = tagAt(scene, 'GESEKAN', 1.9, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = easeOut(range(t, 0.5, 1.4)); a1.set(3.0 * k); a2.set(0.7 * k); a1.position.x = -1.9 + 1.7; a2.position.x = 1.9 + 0.7; foot.position.x = 1.9 + Math.sin(t * 10) * 0.07 * k; popH(tag, 1.9, easeOut(range(t, 2.55, 2.8))); place(c, [0, 3.2, lerp(15, 13, t / 4.1)], [0, 2.0, 0]); pin(c, tag, 0.82); return { bloom: 0.35 }; });
}
// 11 not who is strongest
function s11(ctx) {
  const scene = day(ctx, 24); road(scene, true); const hp = put(scene, hippo(), 0, 0.04, 0, 1.1, -1.0); const cr = cross(7); scene.add(cr); const tag = tagAt(scene, 'PALING KUAT', 1.7, '#ff8a3a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { hp.userData.t = t; hp.walk(t, 2, 0.3); hp.mouth(0.5 + 0.2 * Math.sin(t * 9)); hp.puff(0.5 + 0.5 * Math.sin(t * 8)); popH(tag, 1.7, easeOut(range(t, 0.1, 0.35))); const q = easeOut(range(t, 0.55, 0.8)); cr.visible = q > 0; cr.scale.setScalar(lerp(2, 1, q)); place(c, [lerp(-3, -1.5, t / 2.3), 3.0, lerp(12, 11, t / 2.3)], [1, 1.8, 0]); pin(c, tag, 0.78); pin(c, cr, 0.78, 16); return { bloom: 0.4 }; });
}
// 12 heavier means a better grip
function s12(ctx) {
  const scene = day(ctx, 30); road(scene, true); const tr = put(scene, semi(0xd83a2e), 0, 0.04, 0, 1.0); const arrs = [-3.6, -1.0, 2.2].map(x => { const a = arrow(0xff3b30, 2.0); a.rotation.z = Math.PI; a.position.set(x, 11, 0.4); scene.add(a); return a; }); const t1 = tagAt(scene, 'MAKIN BERAT', 1.7, '#ff8a3a', 0, 0, 0), t2 = tagAt(scene, 'MAKIN CENGKERAM', 1.5, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = easeOut(range(t, 0.2, 1.2)); arrs.forEach((a, i) => { a.set(2.6 * k); a.position.y = 5.8 + 2.6 * k; }); tr.wheels.forEach(w => { w.scale.y = 1 - 0.05 * k; }); popH(t1, 1.7, easeOut(range(t, 0.4, 0.65)) * (t < 1.7 ? 1 : 0)); popH(t2, 1.5, easeOut(range(t, 1.7, 1.95))); place(c, [lerp(-3, 1, t / 3.0), 4.2, lerp(24, 20, t / 3.0)], [0, 2.8, 0]); pin(c, t1, 0.82); pin(c, t2, 0.82); return { bloom: 0.35 }; });
}
// 13 the hippo slips and is dragged to the truck
function s13(ctx) {
  const scene = day(ctx, 30); road(scene, true); const hp = put(scene, hippo(), -6, 0.04, 0, 0.6); const tr = put(scene, semi(0xd83a2e), 4.2, 0.04, 0, 0.45, Math.PI); const rp = rope(V(0, 1, 0), V(1, 1, 0), 0.08); scene.add(rp); const dt = dust(scene, 9); const tag = tagAt(scene, 'TERSERET!', 1.6, '#ff6a5a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const x = lerp(-6, -1.6, easeIn(range(t, 0.2, 3.9))); hp.position.x = x; hp.userData.t = t; hp.skid(1); hp.mouth(0.55 + 0.1 * Math.sin(t * 12)); rp.set(W(hp, 3.1, 1.0, 0), W(tr, 5.7, 1.3, 0)); dt.position.set(x - 0.5, 0.2, 0.6); dt.update(t); popH(tag, 1.6, easeOut(range(t, 2.8, 3.05))); place(c, [1.0, 3.6, 26], [1.0, 1.5, 0]); pin(c, tag, 0.82); return { bloom: 0.35 }; });
}
// 14 so can the hippo win?
function s14(ctx) {
  const scene = day(ctx, 40); const { hp, upd } = tug(scene, 3, -9); const q = tagAt(scene, '?', 4.2, '#ffd23c', 0.8, 7.6, -3); const c = cam(46);
  return out(scene, c, (t) => { hp.userData.t = t; hp.walk(t, 1.2, 0.25); hp.mouth(0.12); upd(); const p = easeOut(range(t, 0.4, 0.7)); q.scale.set(4.2 * 4 * lerp(1.6, 1, p), 4.2 * lerp(1.6, 1, p), 1); q.visible = p > 0; place(c, [lerp(7, 9, t / 3.0), 3.4, lerp(10, 9, t / 3.0)], [-0.5, 2.0, -3]); return { bloom: 0.4 }; });
}
// 15 no!
function s15(ctx) {
  const scene = day(ctx, 40); const { hp, upd } = tug(scene, 3, -9); const x = cross(8); x.position.set(0, 3, 0); scene.add(x); const tag = tagAt(scene, 'TIDAK!', 3.0, '#ff4a3a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { hp.userData.t = t; hp.walk(t, 1.2, 0.2); upd(); const q = easeOut(range(t, 0.05, 0.3)); x.visible = q > 0; x.scale.setScalar(lerp(2.2, 1, q)); popH(tag, 3.0, q); const s = shake(t, 0.1, 0.8); place(c, [s[0] * 5 + 7, 3.4 + s[1] * 5, lerp(10, 8.5, t / 1.2)], [-0.5, 2.0, -3]); pin(c, tag, 0.3, 14); pin(c, x, 0.3, 16); return { bloom: 0.5 }; });
}
// 16 unless the road is as slippery as ice
function s16(ctx) {
  const scene = day(ctx, 30); scene.add(slab(60, 0.2, 9, 0xbfe9ff, [0, 0.0, 0], 0.05, { roughness: 0.06, metalness: 0.1 })); const hp = put(scene, hippo(), -3.2, 0.15, 0, 0.6); const tr = put(scene, semi(0xd83a2e), 4.6, 0.15, 0, 0.45, Math.PI); const rp = rope(V(0, 1, 0), V(1, 1, 0), 0.08); scene.add(rp); const snow = sparks(120, { speed: 1.4, spread: 6, gravity: -0.5, life: 2.4, size: 0.12, seed: 14, dir: V(0, 1, 0), color: [0.8, 0.95, 1] }); snow.position.set(0, 4, 2); scene.add(snow); const tag = tagAt(scene, 'JALAN LICIN', 1.6, '#8fe4ff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const d = easeInOut(t / 2.4) * 3.0; hp.position.x = -3.2 - d; tr.position.x = 4.6 - d; hp.userData.t = t; hp.walk(-t, 1.4, 0.5); hp.mouth(0.12); rp.set(W(hp, 3.1, 1.0, 0), W(tr, 5.7, 1.3, 0)); snow.update(t); popH(tag, 1.6, easeOut(range(t, 1.0, 1.25))); place(c, [-d * 0.6 + 0.6, 3.4, 25], [-d * 0.6 + 0.6, 1.4, 0]); pin(c, tag, 0.82); return { bloom: 0.4 }; });
}
// 17 otherwise it loses badly
function s17(ctx) {
  const scene = day(ctx, 30); road(scene, true); const hp = put(scene, hippo(), -1.5, 2.1, 1.5, 0.85, -0.5); hp.rotation.z = Math.PI; const tr = put(scene, semi(0xd83a2e), 6.5, 0.04, -5, 0.8, -0.35); const st = sparks(100, { speed: 3, spread: 1.8, gravity: -2, life: 1.2, size: 0.2, seed: 16, dir: V(0, 1, 0), color: [1, 0.9, 0.3] }); st.position.set(0.8, 3.4, 2.6); scene.add(st); const tag = tagAt(scene, 'KALAH TELAK!', 1.8, '#ff6a5a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { hp.userData.t = t; hp.skid(0.6); hp.mouth(0.2); hp.rotation.z = Math.PI; st.update(t); popH(tag, 1.8, easeOut(range(t, 1.2, 1.45))); place(c, [lerp(-3, -1, t / 2.4), 3.6, 11.5], [0.8, 1.8, 0]); pin(c, tag, 0.84); return { bloom: 0.35 }; });
}
// 18 which animal vs the truck? comment
function s18(ctx) {
  const scene = studio(ctx, RED, 0x6a3428); scene.add(slab(8.4, 0.8, 3.6, 0x5a3b22, [-0.6, 3.6, 0], 0.15)); const tr = put(scene, semi(0xd83a2e), -0.8, 4.0, 0, 0.62); const cols = [0x8a5ad0, 0x1fb5a0, 0xff8a2a]; const bs = cols.map((col, i) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.4, 32), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }))); g.children[0].rotation.x = Math.PI / 2; const l = label('?', 1.5, '#ffffff'); l.position.set(0, 0, 0.5); g.add(l); g.position.set(4.2, 5.2 + i * 2.4, 0); scene.add(g); return g; });
  const bb = add(scene, bubble(7.4, 2.2), 0, 12.4, 0); const txt = label('lawan truk?', 1.2, '#2a1008'); txt.position.set(0, 12.4, 0.7); scene.add(txt); const tag = tagAt(scene, 'ADU DENGAN TRUK?', 1.4, '#ffd23c', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { tr.roll(t * 2); bs.forEach((g, i) => { const p = easeOut(range(t, 0.7 + i * 0.28, 0.95 + i * 0.28)); g.visible = p > 0; g.scale.setScalar(lerp(1.7, 1, p)); g.position.y = 5.2 + i * 2.4 + Math.max(0, Math.sin(t * 5 - i)) * 0.25; }); const b = easeOut(range(t, 0.2, 0.45)); popO(bb, b); txt.visible = b > 0; popH(tag, 1.4, easeOut(range(t, 1.9, 2.15))); place(c, [lerp(1, 0, t / 2.5), 7.4, 24], [0, 7.8, 0]); pin(c, tag, 0.72, 14); return { bloom: 0.45 }; });
}
// 19 comment, like, subscribe, follow
function s19(ctx) {
  const scene = studio(ctx, [0x14103a, 0x3a2a8a, 0xb060c0], 0x2a2250); const th = add(scene, thumb(1), 0, 8.0, 0, 1.4); const sb = add(scene, button('SUBSCRIBE', 0xe81c1c, 6, 1.5), 0, 5.4, 0); const fw = add(scene, button('+ FOLLOW', 0x1f8fff, 4.6, 1.3), 0, 3.4, 0); const cm = add(scene, bubble(5.6, 1.5, 0xffffff), 0, 1.4, 0); const ct = label('KOMEN', 1.1, '#2a1008'); ct.position.set(0, 1.4, 0.5); scene.add(ct);
  const cur = add(scene, cursor(1), 3.5, 2, 1.5); const sp = sparks(150, { speed: 8, spread: 3, gravity: -4, life: 1.2, size: 0.2, seed: 18, dir: V(0, 0.4, 1), color: [1, 0.85, 0.35] }); sp.position.set(0, 6, 0.5); scene.add(sp); const hp = put(scene, hippo(), -3.4, 6.0, 0, 0.45); const c = cam(46);
  return out(scene, c, (t) => { hp.userData.t = t; hp.walk(t, 1.5, 0.6); hp.rotation.y = t * 1.2; popO(th, easeOut(range(t, 1.7, 1.95)), 1.4 * (1 + 0.05 * Math.sin(t * 9))); popO(sb, easeOut(range(t, 2.25, 2.5)), 1 - 0.1 * Math.sin(Math.PI * range(t, 2.7, 2.95))); popO(fw, easeOut(range(t, 3.0, 3.25)), 1 - 0.1 * Math.sin(Math.PI * range(t, 3.5, 3.75))); const q = easeOut(range(t, 0.1, 0.35)); popO(cm, q); ct.visible = q > 0; const m = easeInOut(range(t, 2.3, 2.65)), n = easeInOut(range(t, 3.0, 3.4)); cur.position.set(lerp(lerp(4, 1.6, m), 1.3, n), lerp(lerp(1.5, 5.3, m), 3.3, n), 1.2); sp.update(t - 2.3); place(c, [lerp(1.5, 0, t / 4.1), 5.3, lerp(22, 20, t / 4.1)], [0, 4.6, 0]); return { bloom: 0.5 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
