import * as THREE from 'three';
import { glowSprite, sparks, smoke, crate } from './props.js';
import { label, noGround, setSky, rng, stars, spaceSky, earth, moonGround, rock } from './space.js';
import { arrow, cross, ruler } from './fall.js';
import { slab, line, puffClouds, ocean, tick } from './whale.js';
import { crowd } from './crowd.js';
import { countryside, wind } from './plane.js';
import { sling, hero, SUPER, FLAIL, SIT, dadar, moon, capsule, chute, sumatra, geoXZ, rail } from './ketapel.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[31.1, 31.45, 31.62, 31.9]];

// =============== helpers ===============
const mk = (ctx, sh = 16, sun = [-8, 14, 11], I = 2.2) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
const popH = (s, h, p) => { const k = lerp(1.6, 1, p); s.visible = p > 0; s.scale.set(h * 4 * k, h * k, 1); };
const add = (scene, o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); return o; };
function day(ctx, sh = 18) { const scene = mk(ctx, sh); setSky(scene, 0x1f63c0, 0x62a8ec, 0xd9f0ff, 0x6f9f4c); countryside(scene, 0); return scene; }
function dusk(ctx) { const scene = mk(ctx, 18, [-8, 12, 12], 2.0); setSky(scene, 0x0b1440, 0x36407e, 0xe89a66, 0x4a5a3c); countryside(scene, 0); scene.add(stars(350, 9, 0.3)); return scene; }
function studio(ctx, c, floor, sh = 12) { const scene = mk(ctx, sh); setSky(scene, c[0], c[1], c[2], floor); scene.add(slab(90, 0.4, 90, floor, [0, -0.21, 0], 0.1, { roughness: 1 })); return scene; }
const BLUE = [0x1a2c4c, 0x2f4d7c, 0x6a8ab8], WARM = [0x6e2f14, 0xc4702a, 0xffd59a];
function space(ctx, I = 2.6) { const scene = mk(ctx, 14, [-10, 8, 9], I); spaceSky(scene); const f = new THREE.DirectionalLight(0x8fb0ff, 0.5); f.position.set(8, -2, 6); scene.add(f); return scene; }
function moonScene(ctx) { const scene = mk(ctx, 14, [-10, 11, 8], 2.4); spaceSky(scene); moonGround(scene); const e = add(scene, earth(2.2), -6, 12, -26); return scene; }
// catapult with the traveller sitting in the pocket
function catapult(scene, x, z, yaw = 0, helmet = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g); const s = sling(8, 2.8); g.add(s); const h = hero(1.45, { helmet }); g.add(h); h.rotation.y = Math.PI / 2;
  g.pull = (p) => { s.set(p); h.position.set(p.x + 0.65, p.y - 0.1, p.z); h.pose(SIT); }; g.s = s; g.h = h; g.pull(V(-4, 3.2, 0)); return g;
}
const warn = (scene) => { const sign = new THREE.Group(); const tri = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 3), new THREE.MeshStandardMaterial({ color: 0xffc21f, emissive: 0xff9a00, emissiveIntensity: 0.8 })); tri.rotation.x = Math.PI / 2; tri.rotation.y = Math.PI; sign.add(tri); scene.add(sign); const ex = tagAt(scene, '!', 1, '#2a1400', 0, 0, 0); return (y, s) => { sign.visible = ex.visible = s > 0; sign.scale.setScalar(s); sign.position.set(0, y, 0); ex.position.set(0, y - 0.15 * s, 0.6); ex.scale.set(4.6 * s, 1.15 * s, 1); }; };
function fire(scene, n, seed) { const R = rng(seed); const a = Array.from({ length: n }, (_, i) => { const s = glowSprite([0xfff0b0, 0xffa030, 0xff4a14][i % 3], 1); scene.add(s); return { s, u: R(), v: R() - 0.5, w: R() - 0.5, p: R() * 6 }; }); return (t, head, dir, len, wid, k = 1) => { const side = V(-dir.y, dir.x, 0); a.forEach(o => { const q = (o.u + t * 1.9) % 1; o.s.position.copy(head).addScaledVector(dir, -q * len + 0.4).addScaledVector(side, o.v * wid * (0.5 + q * 1.4)); o.s.position.z += o.w * wid * 0.6; o.s.scale.setScalar(Math.max(0.001, (1.9 - q * 1.3) * wid * 0.55 * (1 + 0.2 * Math.sin(t * 30 + o.p)) * k)); o.s.material.opacity = (1 - q) * 0.75 * k; o.s.visible = k > 0.02; }); }; }
// a flying traveller pointed along an angle in the x-y plane (0 = to the right)
function flyer(scene, s = 1.4, helmet = false) { const g = new THREE.Group(); scene.add(g); const h = hero(s, { helmet }); h.rotation.y = Math.PI / 2; g.add(h); const inner = new THREE.Group(); g.remove(h); inner.add(h); inner.rotation.z = -Math.PI / 2; g.add(inner); return { g, h, set: (t, x, y, z, ang) => { g.position.set(x, y, z); g.rotation.z = ang; h.pose(SUPER(t)); } }; }

// put a sprite at a fixed screen spot (ny: -1 bottom .. 1 top), d units in front of the camera
const pin = (c, sp, ny, d = 10) => { c.updateMatrixWorld(true); sp.position.copy(V(0, ny, 0.5).unproject(c).sub(c.position).normalize().multiplyScalar(d).add(c.position)); };

// =============== shots ===============
// 1 hook: can a giant catapult throw you to the moon?
function s1(ctx) {
  const scene = dusk(ctx); const cp = catapult(scene, 1.6, 0, 0.35); const m = add(scene, moon(2.3), 5.4, 15.4, -14); const gl = add(scene, glowSprite(0xbfd0ff, 11), 5.4, 15.4, -14.5); gl.material.opacity = 0.45; const tag = tagAt(scene, 'KE BULAN?!', 1.45, '#ffd23c', -2.0, 10.9, 0); const c = cam(46);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.2, 3.3)); cp.pull(V(-3.2 - 1.6 * u + Math.sin(t * 24) * 0.04 * u, 3.6 - 1.0 * u, 0)); popH(tag, 1.45, easeOut(range(t, 2.0, 2.3))); const w = easeInOut(t / 3.4); place(c, [lerp(-9, -2, w), lerp(4, 6, w), lerp(20, 27, w)], [-0.3, lerp(3.0, 4.6, w), -1]); return { bloom: 0.5 }; });
}
// 2 lots of people think so
function s2(ctx) {
  const scene = day(ctx); const cp = catapult(scene, 3, -7, 0.4); const cr = crowd(70, (i, t, r) => ({ x: (i % 10 - 4.5) * 1.05 + (r[0] - 0.5) * 0.5, y: Math.max(0, Math.sin(t * 9 + r[1] * 6)) * 0.25, z: 3.5 - Math.floor(i / 10) * 1.15, yaw: (r[2] - 0.5) * 0.7, s: 1.05 }), 21); scene.add(cr); const tag = tagAt(scene, 'BISA DONG!', 1.35, '#6dff8c', 0, 11.2, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); popH(tag, 1.35, easeOut(range(t, 0.9, 1.2))); const u = easeInOut(t / 2.6); place(c, [lerp(4, 0, u), lerp(6, 8, u), lerp(18, 22, u)], [0, 3.6, -3]); return { bloom: 0.35 }; });
}
// 3 just pull the rubber as hard as you can
function s3(ctx) {
  const scene = day(ctx); const cp = catapult(scene, 3.4, 0, 0.06); const tag = tagAt(scene, 'TARIIIK!', 1.3, '#ffffff', -0.8, 11.6, 0); const c = cam(46);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.05, 1.7)); const q = V(-2.8 - 3.8 * u + Math.sin(t * 40) * 0.05 * u, 4.2 - 1.9 * u, 0); cp.pull(q); cp.h.h.setMouth(0.2 + 0.6 * u); popH(tag, 1.3, easeOut(range(t, 0.45, 0.75))); const s = shake(t, 1 + 2 * u, 3); place(c, [-1.5 + s[0] * 6, 5.2 + s[1] * 6, 24], [-0.7, 3.4, 0]); return { bloom: 0.35 }; });
}
// 4 then let go!
function s4(ctx) {
  const scene = day(ctx); const cp = catapult(scene, 2.2, 0, 0); const f = flyer(scene, 1.45); const tag = tagAt(scene, 'LEPAS!', 1.7, '#ffd23c', -1.2, 12.4, 0); const w = wind(scene, 30, 12, [7, 12]); const sp = sparks(90, { speed: 8, spread: 2, gravity: -5, life: 0.8, size: 0.18, seed: 4, dir: V(1, 0.4, 0) }); sp.position.set(2.2, 5, 1); scene.add(sp); const c = cam(46);
  return out(scene, c, (t) => { const rel = 0.55; const p = range(t, rel, rel + 0.16); const q = V(lerp(-6.4, 1.0, p) + (t > rel + 0.16 ? Math.sin((t - rel) * 30) * Math.exp(-(t - rel) * 4) * 1.6 : 0), lerp(2.4, 7.2, p), 0); cp.s.set(q); const fl = t > rel; cp.h.visible = !fl; if (!fl) cp.pull(V(-6.4 + Math.sin(t * 44) * 0.05, 2.4, 0)); f.g.visible = fl; const d = Math.max(0, t - rel); f.set(t, -3.4 + d * 5.6, 3.6 + d * 6.4, 4.2, 0.82); w(t, 8, -1, 1.5, range(t, rel, rel + 0.3)); sp.update(t - rel); popH(tag, 1.7, easeOut(range(t, 0.55, 0.8))); const s = shake(t, t > rel && t < 1.2 ? 6 : 0.4, 8); place(c, [-1 + s[0] * 8, 6 + s[1] * 8, 25], [-0.2, 4.8 + 3.2 * easeInOut(range(t, 0.8, 1.85)), 0]); return { bloom: 0.45 }; });
}
// 5 to get there...
function s5(ctx) {
  const scene = space(ctx); const e = add(scene, earth(3.4), -2.2, -1.6, 0); const m = add(scene, moon(1.25), 2.4, 8.2, -2); const dots = Array.from({ length: 16 }, () => add(scene, glowSprite(0xffd23c, 0.42), 0, 0, 0)); const curve = new THREE.QuadraticBezierCurve3(V(-1.2, 1.9, 2.4), V(-4, 6.8, 1), V(1.5, 7.4, -1)); dots.forEach((d, i) => d.position.copy(curve.getPoint(i / 15))); const c = cam(46);
  return out(scene, c, (t) => { e.userData.ball.rotation.y = t * 0.25; dots.forEach((d, i) => { d.visible = i / 16 < range(t, 0.1, 1.05); }); const u = easeOut(t / 1.3); place(c, [0, 3.0, lerp(20, 22.5, u)], [0, 0.8, 0]); return { bloom: 0.6 }; });
}
// 6 about forty thousand km per hour
function s6(ctx) {
  const scene = space(ctx); const f = flyer(scene, 1.9); const w = wind(scene, 50, 31, [8, 14]); const holder = new THREE.Group(); scene.add(holder); const fl = fire(scene, 40, 61); const e = add(scene, earth(5), -7, -10, -9); const m = add(scene, moon(1.6), 4.8, 6.2, -10); const tag = tagAt(scene, '40.000', 2.0, '#ffd23c', 0, 10.2, 0); const sub = tagAt(scene, 'km / jam', 1.1, '#ffffff', 0, 8.4, 0); const c = cam(46);
  return out(scene, c, (t) => { const x = Math.sin(t * 1.3) * 0.2, y = 4.0 + Math.sin(t * 2.1) * 0.15; f.set(t, x, y, 0, 0.7); fl(t, V(x - 1.6, y - 1.35, -0.3), V(Math.cos(0.7), Math.sin(0.7), 0), 4.5, 0.75, 0.8); w(t, 4, 1, 2.2, 0.8); const p = easeOut(range(t, 1.45, 1.75)); popH(tag, 2.0, p); popH(sub, 1.1, easeOut(range(t, 2.3, 2.6))); const s = shake(t, 1.6, 6); const u = easeInOut(t / 3.8); place(c, [lerp(3, 0, u) + s[0] * 6, 4.5 + s[1] * 6, lerp(19, 22, u)], [0, 4.0, 0]); return { bloom: 0.65 }; });
}
function track(scene, len, y = 1.2) { const r = rail(V(-len / 2, y, 0), V(len / 2, y, 0), 1.1); scene.add(r); for (let x = -len / 2 + 0.6; x <= len / 2; x += 2.4) scene.add(slab(0.3, y, 0.8, 0x5a6678, [x, y / 2, 0], 0.05, { metalness: 0.5 })); return r; }
// 7 if the catapult were one kilometre long
function s7(ctx) {
  const scene = day(ctx); track(scene, 15, 1.6); const h = hero(1.3); add(scene, h, -5.2, 2.65, 0.1, 1); h.rotation.y = Math.PI / 2; h.pose(SIT); scene.add(slab(1.7, 0.3, 1.2, 0x6a3b22, [-5.2, 1.95, 0], 0.1)); const rl = line(V(-7, 5.2, 0), V(7, 5.2, 0), 0.07, 0xffd23c); scene.add(rl); const e1 = slab(0.18, 1.1, 0.18, 0xffd23c, [-7, 5.2, 0]), e2 = slab(0.18, 1.1, 0.18, 0xffd23c, [7, 5.2, 0]); scene.add(e1, e2); const tag = tagAt(scene, '1 km', 2.9, '#ffd23c', 0, 8.0, 0); const c = cam(46);
  return out(scene, c, (t) => { const u = easeOut(range(t, 0.2, 1.4)); rl.set(V(-7, 5.2, 0), V(-7 + 14 * u + 0.01, 5.2, 0)); e2.position.x = -7 + 14 * u; popH(tag, 2.9, easeOut(range(t, 1.35, 1.65))); const w = easeInOut(t / 2.4); place(c, [lerp(-10, -1, w), lerp(5, 8, w), lerp(24, 34, w)], [lerp(-3, 0, w), 3.0, 0]); return { bloom: 0.35 }; });
}
// 8 six thousand times your body weight
function s8(ctx) {
  const scene = studio(ctx, BLUE, 0x46587a); scene.add(slab(0.7, 7, 3.4, 0x6a3b22, [-2.6, 3.5, 0], 0.2)); const h = hero(1.9); add(scene, h, -1.35, 2.5, 0); h.rotation.y = Math.PI / 2; scene.add(slab(2.4, 0.5, 2.2, 0x394659, [-1.1, 0.9, 0], 0.15)); const blocks = [0, 1, 2].map(i => { const g = new THREE.Group(); g.add(slab(1.9, 1.7, 2.1, 0x3a404c, [0, 0, 0], 0.25, { metalness: 0.75, roughness: 0.35 })); const l = label('TON', 0.62, '#ffffff'); l.position.set(0, 0, 1.2); g.add(l); scene.add(g); return g; }); const tag = tagAt(scene, '6.000×', 1.75, '#ff6a5a', 0.1, 8.5, 0.5); const sub = tagAt(scene, 'berat badanmu', 0.85, '#ffffff', 0.1, 6.9, 0.5); const c = cam(44);
  return out(scene, c, (t) => { const sq = easeIn(range(t, 0.2, 1.4)); h.pose({ ...SIT, head: [-0.25 * sq, 0, 0], lSh: [-1.4, 0, 0.8], rSh: [-1.4, 0, -0.8] }); h.scale.set(1 - 0.3 * sq, 1 - 0.06 * sq, 1); h.h.setMouth(0.4 + 0.5 * sq); blocks.forEach((b, i) => { const a = easeIn(range(t, 0.15 + i * 0.55, 0.6 + i * 0.55)); const tx = [0.65, 2.55, 1.6][i], ty = [2.05, 2.05, 3.8][i]; b.position.set(tx + (1 - a) * 9, ty, 0); b.visible = a > 0; }); popH(tag, 1.75, easeOut(range(t, 0.95, 1.25))); popH(sub, 0.85, easeOut(range(t, 2.0, 2.3))); const s = shake(t, t > 0.55 && t < 2.2 ? 4 : 0.5, 18); place(c, [lerp(2.2, 0.6, t / 3.5) + s[0] * 6, 4.6 + s[1] * 6, lerp(18, 16.4, t / 3.5)], [0.1, 3.4, 0]); return { bloom: 0.4 }; });
}
// 9 instantly flat as an omelette
function s9(ctx) {
  const scene = studio(ctx, WARM, 0xc99a66); const h = hero(1.9); add(scene, h, 0, 2.3, 0); const pan = new THREE.Group(); const iron = new THREE.MeshStandardMaterial({ color: 0x2c3038, metalness: 0.7, roughness: 0.35 }); const base = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.6, 0.35, 48), iron); base.position.y = 0.18; const rim = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.16, 12, 64), iron); rim.rotation.x = Math.PI / 2; rim.position.y = 0.38; pan.add(base, rim); pan.add(slab(2.6, 0.3, 0.5, 0x6a3b22, [3.9, 0.35, 0], 0.12)); pan.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); scene.add(pan); const d = dadar(1.55); add(scene, d, 0, 0.42, 0); const sm = smoke(26, 91, { size: 1.2, rise: 1.4, spread: 3.5, life: 1.2, color: 0xfff0d8, opacity: 0.6 }); sm.position.y = 0.8; scene.add(sm); const tag = tagAt(scene, 'GEPENG!', 1.45, '#ffffff', 0, 7.0, 0); const c = cam(44);
  return out(scene, c, (t) => { const sq = easeIn(range(t, 0.35, 0.75)); h.visible = sq < 1; h.scale.set(1 + 1.1 * sq, 1 - 0.93 * sq, 1 + 1.1 * sq); h.position.y = lerp(2.6, 0.5, sq); h.pose(FLAIL(t)); h.h.setMouth(0.8); d.visible = sq >= 1; const b = range(t, 0.75, 1.5); const j = 1 + Math.sin(b * 18) * 0.12 * (1 - b); d.scale.set(j, 1, 2 - j); sm.update(t - 0.74); popH(tag, 0.85, easeOut(range(t, 0.8, 1.05))); const u = easeInOut(range(t, 0.6, 2.6)); const s = shake(t, t > 0.72 && t < 1.2 ? 6 : 0.4, 9); place(c, [s[0] * 6, lerp(5, 11, u) + s[1] * 6, lerp(16.5, 11.5, u)], [0, lerp(2.9, 0.4, u), 0]); pin(c, tag, 0.58); return { bloom: 0.35 }; });
}
// 10 to stay alive...
function s10(ctx) {
  const scene = day(ctx); track(scene, 22, 1.4); const g = new THREE.Group(); scene.add(g); g.add(slab(2.4, 0.5, 1.7, 0x8a5ad0, [0, 1.85, 0], 0.25)); g.add(slab(0.55, 2.5, 1.7, 0x8a5ad0, [-1.15, 3.0, 0], 0.25)); const h = hero(1.6, { helmet: true }); h.position.set(0.1, 2.95, 0); h.rotation.y = Math.PI / 2 - 0.55; g.add(h); const tag = tagAt(scene, 'biar selamat…', 1.0, '#ffffff', 0, 7.7, 0); const ok = tick(1.6); ok.position.set(2.2, 5.7, 1); scene.add(ok); const c = cam(44);
  return out(scene, c, (t) => { h.pose({ ...SIT, rSh: [-1.5, 0, -0.45], rEl: [-0.5, 0, 0] }); h.h.setMouth(0.35); popH(tag, 1.0, easeOut(range(t, 0.15, 0.4))); const p = easeOut(range(t, 1.0, 1.25)); ok.visible = p > 0; ok.scale.setScalar(lerp(2, 1, p)); place(c, [lerp(5, 2.4, t / 2.25), lerp(4.6, 4.2, t / 2.25), lerp(17.5, 15.5, t / 2.25)], [0.2, 3.4, 0]); return { bloom: 0.4 }; });
}
// 11 the run-up needs to be about 1,600 km
function s11(ctx) {
  const scene = mk(ctx, 30, [-9, 15, 9], 2.1); setSky(scene, 0x143a74, 0x3d7fc4, 0xbfe2fa, 0x6f9f4c); countryside(scene, 0); const r = rail(V(-3.5, 1.2, 9), V(4, 1.2, -58), 1.5); scene.add(r); const cart = new THREE.Group(); cart.add(slab(1.8, 0.8, 1.4, 0x8a5ad0, [0, 0, 0], 0.25)); const h = hero(0.85, { helmet: true }); h.position.set(0, 0.9, 0); h.pose(SIT); cart.add(h); scene.add(cart); const clouds = puffClouds(scene, 12, 44, [-20, 20, 7, 14, -65, -20], 0.9); const tag = tagAt(scene, '1.600 km', 3.2, '#ffd23c', 0, 19, -8); const c = cam(46);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.05, 1.8)); r.set(u); const a = V(-3.5, 1.9, 9), b = V(4, 1.9, -58); cart.position.copy(a.lerp(b, 0.09 + 0.22 * easeIn(range(t, 0.2, 2.35)))); cart.rotation.y = Math.atan2(67, 7.5); popH(tag, 3.2, easeOut(range(t, 0.85, 1.15))); const w = easeInOut(t / 2.35); place(c, [lerp(-5, -10, w), lerp(9, 24, w), lerp(24, 32, w)], [0, lerp(3, 4, w), -14]); return { bloom: 0.4 }; });
}
// 12 nearly the length of Sumatra
function s12(ctx) {
  const scene = mk(ctx, 16, [-8, 15, 8], 2.1); setSky(scene, 0x0a2a58, 0x14508a, 0x2a86c0, 0x1668a0); noGround(scene); const sea = ocean(scene, { color: 0x1670b0, y: -0.15, size: 160 }); const k = 1.35; const isl = sumatra(k); scene.add(isl); const a = geoXZ(95.6, 5.2, k), b = geoXZ(105.4, -5.3, k); a.y = b.y = 2.3; const r = rail(a, b, 0.5); scene.add(r); const dot = add(scene, glowSprite(0xffd23c, 1.4), 0, 0, 0); const tag = label('PULAU SUMATRA', 1.4, '#ffffff'); scene.add(tag); const sub = label('hampir sepanjang ini!', 1.0, '#ffd23c'); scene.add(sub); const c = cam(46);
  return out(scene, c, (t) => { sea.wave(t, 0.08); const u = easeInOut(range(t, 0.25, 1.75)); r.set(u); dot.position.copy(a).lerp(b, u); const w = easeInOut(t / 2.55); const yaw = lerp(0.95, 0.74, w); const dist = lerp(40, 36, w); place(c, [Math.sin(yaw) * dist * 0.62, dist * 0.8, Math.cos(yaw) * dist * 0.62], [0, -2.2, 0]); c.updateMatrixWorld(true); pin(c, tag, 0.8, 22); pin(c, sub, 0.67, 22); popH(tag, 2.1, easeOut(range(t, 0.85, 1.1))); popH(sub, 1.6, easeOut(range(t, 1.35, 1.6))); return { bloom: 0.4 }; });
}
// 13 but there is a much hotter problem
function s13(ctx) {
  const scene = studio(ctx, [0x0a0508, 0x2a0e10, 0xa83c22], 0x2a1616); scene.environmentIntensity = 0.6; const h = hero(1.9, { helmet: true }); add(scene, h, 0, 1.75, 0); const sign = warn(scene); const fl = fire(scene, 44, 77); const pl = new THREE.PointLight(0xff6a20, 0, 20); pl.position.set(3, 3, 3); scene.add(pl); const c = cam(44);
  return out(scene, c, (t) => { h.pose({ lSh: [-0.2, 0, 0.35], rSh: [-0.2, 0, -0.35], head: [-0.2 * range(t, 1.3, 1.7), 0, 0] }); h.h.setMouth(0.6 * range(t, 1.4, 1.8)); const q = easeOut(range(t, 1.0, 1.3)); sign(5.4, q > 0 ? 0.95 * lerp(2, 1, q) : 0); const heat = range(t, 1.9, 2.9); fl(t, V(0, 5.0, -2.5), V(0, -1, 0), 5, 2.2, heat * 0.8); pl.intensity = 45 * heat; const u = easeInOut(t / 3.4); place(c, [lerp(3, 0.8, u), lerp(2.4, 3.2, u), lerp(17, 13.5, u)], [0, 2.4, 0]); return { bloom: 0.6 }; });
}
// 14 air.
function s14(ctx) {
  const scene = studio(ctx, [0x1f63c0, 0x62a8ec, 0xd9f0ff], 0x8fb768); const R = rng(14); const puffs = Array.from({ length: 70 }, () => { const s = glowSprite(0xdff2ff, 0.6 + R() * 1.4); s.material.opacity = 0.4; scene.add(s); return { s, x: R() * 16 - 8, y: R() * 9, z: R() * 6 - 4, v: 3 + R() * 6 }; }); const tag = tagAt(scene, 'UDARA.', 2.0, '#ffffff', 0, 4.4, 1); const w = wind(scene, 30, 55, [8, 8]); const c = cam(44);
  return out(scene, c, (t) => { puffs.forEach(o => { const x = ((o.x - t * o.v + 8) % 16 + 16) % 16 - 8; o.s.position.set(x, o.y, o.z); }); popH(tag, 2.0, easeOut(range(t, 0.02, 0.3))); place(c, [0, 4, lerp(16, 14.5, t / 1.1)], [0, 3.4, 0]); return { bloom: 0.5 }; });
}
// 15 that fast near the ground, the air turns to thousands of degrees
function s15(ctx) {
  const scene = day(ctx); const f = flyer(scene, 2.0, true); const fl = fire(scene, 70, 15); const w = wind(scene, 40, 16, [9, 10]); const shock = new THREE.Mesh(new THREE.SphereGeometry(1.9, 40, 20, 0, Math.PI * 2, 0, 1.15), new THREE.MeshBasicMaterial({ color: 0xff9a30, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); shock.rotation.z = -Math.PI / 2; scene.add(shock); const tag = tagAt(scene, 'RIBUAN °C', 1.4, '#ffffff', 0, 10.6, 0); const sub = tagAt(scene, 'udara jadi api!', 0.9, '#ffd23c', 0, 9.2, 0); const pl = new THREE.PointLight(0xff6a20, 40, 18); scene.add(pl); const c = cam(46);
  return out(scene, c, (t) => { const y = 5.2 + Math.sin(t * 17) * 0.07; f.set(t, 0.3, y, 0, 0); const k = easeOut(range(t, 0.6, 2.4)); fl(t, V(2.6, y, -1.4), V(1, 0, 0), 8, 1.2, 0.2 + 0.7 * k); shock.position.set(1.7, y, 0); shock.material.opacity = 0.3 * k * (0.85 + 0.15 * Math.sin(t * 33)); pl.position.set(2, y, 2); pl.intensity = 30 * k; w(t, 5, 0.0001, 0.1, 0); popH(tag, 1.4, easeOut(range(t, 2.75, 3.05))); popH(sub, 0.9, easeOut(range(t, 2.1, 2.4))); const s = shake(t, 1 + 3 * k, 15); const u = easeInOut(t / 4.6); place(c, [lerp(8, 1, u) + s[0] * 7 - t * 0.0, lerp(6.5, 5.5, u) + s[1] * 7, lerp(13, 16.5, u)], [0.2, 4.8, 0]); return { bloom: 0.45 }; });
}
// 16 even the Apollo capsule needed a heat shield
function s16(ctx) {
  const scene = space(ctx); const cp = add(scene, capsule(), 0, 4, 0, 1.25); const e = add(scene, earth(30), 0, -34, -8); const tag = tagAt(scene, 'kapsul APOLLO', 0.95, '#ffffff', 0, 8.8, 0); const sub = tagAt(scene, 'pelindung panas', 0.8, '#ffb060', 0, 7.65, 0); const c = cam(44);
  return out(scene, c, (t) => { cp.rotation.set(0.12, t * 0.35 - 0.4, 0.28); const k = easeOut(range(t, 0.9, 1.7)); cp.set(k, t); popH(tag, 0.95, easeOut(range(t, 0.15, 0.4))); popH(sub, 0.8, easeOut(range(t, 1.45, 1.75))); const s = shake(t, 0.4 + 2 * k, 16); place(c, [lerp(3, 0, t / 2.55) + s[0] * 6, lerp(2.6, 3.4, t / 2.55) + s[1] * 6, lerp(17, 16, t / 2.55)], [0, 3.7, 0]); return { bloom: 0.65 }; });
}
// 17 and it slowed down in thin air, very high up
function s17(ctx) {
  const scene = space(ctx); const e = add(scene, earth(40), 0, -43, -6); const cp = add(scene, capsule(), 1.6, 9, 0, 0.62); const y0 = 0.2, y1 = 9; const rl = ruler(y0, y1, 0xffd23c, 0.09); rl.position.set(-2.6, 0, 1); scene.add(rl); const tag = tagAt(scene, 'udara tipis', 0.9, '#bfe4ff', 1.4, 6.4, 1); const sub = tagAt(scene, 'tinggi sekali', 0.95, '#ffd23c', 0.3, 11.0, 1); const ground = tagAt(scene, 'tanah', 0.7, '#ffffff', -1.2, 0.4, 1.5); const R = rng(17); const air = Array.from({ length: 40 }, () => add(scene, glowSprite(0x4f7fc0, 1), (R() - 0.5) * 8, 6 + R() * 4, (R() - 0.5) * 3, 0.18)); const c = cam(46);
  return out(scene, c, (t) => { const y = lerp(10.2, 8.4, t / 3.65); cp.position.y = y; cp.rotation.set(0, t * 0.4, 0.35); cp.set(0.7, t); rl.set(easeInOut(range(t, 1.9, 2.9))); popH(tag, 0.9, easeOut(range(t, 0.7, 1.0))); popH(sub, 0.9, easeOut(range(t, 2.6, 2.9))); ground.material.opacity = range(t, 1.9, 2.2); place(c, [lerp(2.5, 0, t / 3.65), 5.6, lerp(25, 23, t / 3.65)], [0, 3.4, 0]); return { bloom: 0.45 }; });
}
// 18 say you make it through
function s18(ctx) {
  const scene = space(ctx); const f = flyer(scene, 1.9, true); const w = wind(scene, 36, 18, [8, 12]); const sm = smoke(22, 83, { size: 1.0, rise: 0.2, spread: 1.2, life: 1.6, color: 0x8a8a90, opacity: 0.5, drift: V(-3, -2.4, 0) }); scene.add(sm); const tag = tagAt(scene, 'anggap LOLOS', 1.25, '#6dff8c', 0, 8.6, 0); const e = add(scene, earth(6), -6, -8, -10); const c = cam(44);
  return out(scene, c, (t) => { const x = lerp(-1.4, 0.8, easeOut(t / 1.6)), y = lerp(2.2, 4.2, easeOut(t / 1.6)); f.set(t, x, y, 0, 0.65); sm.position.set(x - 1.2, y - 1.0, -0.5); sm.update(t + 0.4); w(t, 4, 1, 2, 0.7); popH(tag, 1.25, easeOut(range(t, 0.25, 0.5))); place(c, [lerp(2, 0, t / 1.6), 4, 18], [0, 3.8, 0]); return { bloom: 0.55 }; });
}
// 19 about three days later you arrive
function s19(ctx) {
  const scene = space(ctx); const e = add(scene, earth(2.2), -3.6, -1.2, -3); const m = add(scene, moon(3.6), 2.4, 10.4, -6); const f = flyer(scene, 0.85, true); const days = [1, 2, 3].map(n => tagAt(scene, `HARI ${n}`, 1.15, n === 3 ? '#ffd23c' : '#ffffff', -2.2, 8.6, 2)); const c = cam(46);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0, 2.8)); f.set(t, lerp(-2.4, 0.8, u), lerp(2.0, 6.8, u), 0.5, 0.98); e.userData.ball.rotation.y = t * 0.3; const d = t < 0.75 ? 0 : t < 1.45 ? 1 : 2; days.forEach((s, i) => { const p = i === d ? easeOut(range(t, [0.1, 0.75, 1.45][i], [0.1, 0.75, 1.45][i] + 0.2)) : 0; popH(s, 1.15, p); }); place(c, [0, 3.6, lerp(23, 21, t / 3)], [0, 2.6, 0]); return { bloom: 0.55 }; });
}
// 20 no air on the moon, so a parachute is useless
function s20(ctx) {
  const scene = moonScene(ctx); const g = new THREE.Group(); scene.add(g); const h = hero(1.2, { helmet: true }); g.add(h); const p = chute(); p.position.y = 0.55; g.add(p); const tag = tagAt(scene, 'nggak ada udara', 1.5, '#ffffff', 0, 12.0, 0); const x = cross(2.4); scene.add(x); const sub = tagAt(scene, 'parasut percuma!', 1.5, '#ff6a5a', 0, 10.4, 0); const c = cam(46);
  return out(scene, c, (t) => { const y = lerp(7.4, 3.6, easeIn(range(t, 0, 3.85)) * 0.4 + range(t, 0, 3.85) * 0.6); g.position.set(0, y, 0); h.pose(FLAIL(t * 0.8)); h.h.setMouth(0.5); p.set(easeInOut(range(t, 0.4, 1.6)), t); popH(tag, 1.5, easeOut(range(t, 0.35, 0.6))); const q = easeOut(range(t, 2.4, 2.65)); x.visible = q > 0; x.position.set(1.1, y + 3.1, 1.5); x.scale.setScalar(lerp(2, 1, q)); popH(sub, 1.5, q); const w = easeInOut(t / 3.85); place(c, [lerp(5, 0.5, w), lerp(4, 5.5, w), lerp(18, 19.5, w)], [0, 5.4, 0]); return { bloom: 0.45 }; });
}
// 21 you hit the ground at more than eight thousand km/h
function s21(ctx) {
  const scene = moonScene(ctx); const f = flyer(scene, 1.3, true); const trail = fire(scene, 24, 21); const hit = 2.35; const dust = smoke(60, 92, { size: 2.2, rise: 3.2, spread: 8, life: 3, color: 0xb9b9bf, opacity: 0.5 }); dust.position.y = 0.4; scene.add(dust); const sp = sparks(220, { speed: 13, spread: 2.5, gravity: -3, life: 1.6, size: 0.2, seed: 21, dir: V(0, 1, 0.1), color: [0.8, 0.8, 0.85] }); sp.position.y = 0.4; scene.add(sp); const rocks = Array.from({ length: 14 }, (_, i) => { const r = rock(0.2 + (i % 3) * 0.12, i + 70); r.material.color.set(0x9a9aa0); scene.add(r); return r; }); const tag = tagAt(scene, '8.000+ km/jam', 2.0, '#ff6a5a', 0, 10.4, 0); const flash = add(scene, glowSprite(0xffffff, 1), 0, 1, 1); scene.children.filter(o => o.userData?.ball).forEach(o => o.position.set(-8, 17.5, -30)); const c = cam(46);
  return out(scene, c, (t) => { const u = range(t, 0, hit); const y = lerp(13, 0.8, u * u * 0.5 + u * 0.5); const x = lerp(-4.2, 0, u); f.set(t, x, y, 0, -1.22); f.g.visible = t < hit; trail(t, V(x - 0.35, y + 1.0, -0.3), V(0.32, -0.95, 0).normalize(), 5, 0.4, t < hit ? 0.55 : 0); const d = t - hit; dust.update(d); sp.update(d); rocks.forEach((r, i) => { r.visible = d > 0; const a = i / 14 * 6.283; const dd = Math.max(0, d); r.position.set(Math.cos(a) * dd * (3 + i % 4), 0.3 + dd * (5 + i % 5) - 2.2 * dd * dd, Math.sin(a) * dd * 2.5); r.rotation.set(dd * 5, dd * 3, 0); }); flash.material.opacity = d > 0 ? Math.max(0, 1 - d * 3) : 0; flash.scale.setScalar(2 + Math.max(0, d) * 28); popH(tag, 2.0, easeOut(range(t, hit + 0.15, hit + 0.45))); const s = shake(t, d > 0 && d < 0.8 ? 12 * (1 - d) : 0.5, 22); place(c, [s[0] * 9, 6.5 + s[1] * 9, lerp(23, 26, t / 4.35)], [0, 4.8, 0]); return { bloom: 0.6 }; });
}
// 22 so can a catapult throw you to the moon?
function s22(ctx) {
  const scene = dusk(ctx); const cp = catapult(scene, 1.8, 0, 0.3, true); add(scene, moon(2.3), 3.6, 15.4, -14); const gl = add(scene, glowSprite(0xbfd0ff, 11), 3.6, 15.4, -14.5); gl.material.opacity = 0.45; const q = tagAt(scene, '?', 3.0, '#ffd23c', -3.0, 11, 0); const c = cam(46);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.2, 3.5)); cp.pull(V(-3.2 - 2.6 * u + Math.sin(t * 30) * 0.05 * u, 3.8 - 1.4 * u, 0)); cp.h.h.setMouth(0.35 * u); popH(q, 3.0, easeOut(range(t, 2.3, 2.6))); q.position.y = 11 + 0.3 * Math.sin(t * 4); const w = easeInOut(t / 3.5); place(c, [lerp(5, -6, w), lerp(7, 4.5, w), lerp(27, 23, w)], [-0.4, lerp(4.8, 3.8, w), -1]); return { bloom: 0.5 }; });
}
// 23 you might get there
function s23(ctx) {
  const scene = space(ctx); const m = add(scene, moon(4.2), 1.8, 9.6, -5); const f = flyer(scene, 1.2, true); const e = add(scene, earth(2.4), -4.4, -3.4, -6); const tag = tagAt(scene, 'mungkin sampai…', 1.4, '#ffffff', 0.4, 2.4, 3); const c = cam(46);
  return out(scene, c, (t) => { const u = easeOut(range(t, 0, 2.5)); f.set(t, lerp(-3.6, -0.5, u), lerp(2.8, 6.7, u), 1.5, 0.9); f.g.scale.setScalar(lerp(1.6, 1.05, u)); popH(tag, 1.4, easeOut(range(t, 0.15, 0.45))); place(c, [0, 4, lerp(22, 19.5, t / 2.5)], [0, 3.2, 0]); return { bloom: 0.55 }; });
}
// 24 but not in one piece!
function s24(ctx) {
  const scene = moonScene(ctx); const d = dadar(1.9); add(scene, d, 0, 0.35, 0.3); d.rotation.x = 0.28; d.position.y = 0.75; const helm = new THREE.Mesh(new THREE.SphereGeometry(0.62, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0xf2f4f8, roughness: 0.25, metalness: 0.3, side: THREE.DoubleSide })); helm.castShadow = true; scene.add(helm); const pole = line(V(3.0, 0, -0.8), V(3.0, 4.4, -0.8), 0.07, 0xdfe6f0); scene.add(pole); const flag = slab(1.7, 1.05, 0.06, 0xff7a1f, [2.1, 3.85, -0.8], 0.02); scene.add(flag); const tag = tagAt(scene, 'TAPI NGGAK UTUH!', 1.2, '#ffffff', 0, 6.0, 0); const c = cam(44);
  return out(scene, c, (t) => { const j = 1 + Math.sin(t * 16) * 0.06 * Math.exp(-t * 1.2); d.scale.set(j, 1, 2 - j); const drop = easeIn(range(t, 0.55, 1.25)); const b = range(t, 1.25, 1.9); helm.position.set(0.35, lerp(11, 1.35, drop) + Math.abs(Math.sin(b * 9.4)) * 0.7 * (1 - b), -0.35); helm.rotation.z = 0.35 * Math.sin(t * 5) * (1 - b * 0.7) - 0.15; flag.rotation.z = -0.08; popH(tag, 1.2, easeOut(range(t, 0.85, 1.15))); const u = easeInOut(t / 2.9); place(c, [lerp(3.2, 0.2, u), lerp(7.8, 7.2, u), lerp(17.5, 14.5, u)], [0, 2.0, 0]); return { bloom: 0.4 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
