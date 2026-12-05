import * as THREE from 'three';
import { glowSprite, smoke, sparks } from './props.js';
import { person } from './world.js';
import { label, noGround, setSky, rng } from './space.js';
import { ruler, arrow, cross } from './fall.js';
import { slab, line, tick, ocean, puffClouds } from './whale.js';
import { jetliner, rubber, pylons, countryside, wind, tnt, bandBall, fighter, carrier, hydraulic } from './plane.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake, ikArm } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[32.35, 32.65, 32.8, 33.1]];

// =============== helpers ===============
const mk = (ctx, sh = 26, sun = [-10, 18, 16], I = 2.3) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function pose(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [Math.sin(t * 1.8) * 0.014 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); h.root.updateMatrixWorld(true); }
function man(scene, x, y, z, yaw, s = 1.2) { const h = person({ shirt: 0xe2573b, pants: 0x2c3a5e, scale: s }); h.root.position.set(x, y, z); h.root.rotation.y = yaw; scene.add(h.root); return h; }
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
const pop = (s, w, h, p) => { const k = lerp(1.6, 1, p); s.visible = p > 0; s.scale.set(w * k, h * k, 1); };
const DAY = [0x2468bd, 0x62a9ea, 0xd8efff];
function sky(ctx, c = DAY, sh = 26) { const scene = mk(ctx, sh); noGround(scene); setSky(scene, c[0], c[1], c[2], 0x6f9f4c); return scene; }
function studio(ctx, c = [0x1a2c4c, 0x2f4d7c, 0x6a8ab8], floor = 0x46587a) { const scene = mk(ctx, 10, [-5, 10, 8]); setSky(scene, c[0], c[1], c[2], 0x2a3a52); scene.add(slab(70, 0.4, 70, floor, [0, -0.21, 0], 0.1, { roughness: 1 })); return scene; }
// the catching rig high above the countryside
function rig(ctx, c = DAY) { const scene = sky(ctx, c, 24); countryside(scene); pylons(scene); const cl = puffClouds(scene, 7, 31, [-30, 30, -12, 22, -48, -26], 1.1); const band = rubber(scene); return { scene, band, cl }; }
const dive = (p, noseY, x = 0) => { p.rotation.set(0, 0, -Math.PI / 2); p.position.set(x, noseY + 3.8 * p.scale.y, 0); };
const catchAt = (p, band, y, x = 0) => { dive(p, y + 0.2, x); band.set(x, y, 1.4); };
const jet = (scene, s = 1.5) => { const p = jetliner(); p.scale.setScalar(s); scene.add(p); return p; };

// =============== shots ===============
// 1 hook: a jet dives toward a giant rubber band
function s1(ctx) {
  const { scene, band } = rig(ctx); const p = jet(scene); const w = wind(scene); const sm = smoke(18, 4, { size: 1.0, spread: 0.5, rise: 5, life: 1.3, color: 0x59606b }); scene.add(sm); const c = cam(46);
  return out(scene, c, (t) => { const y = lerp(16, 5.5, t / 2.2); dive(p, y); p.rotation.y = t * 0.35 - 0.4; band.set(0, -0.3, 1); w(t, y + 4, 1, 1.4); sm.position.set(0.9, y + 6.5, -0.9); sm.update(t + 0.6);
    const s = shake(t, 1.2, 1); place(c, [lerp(9, 3, t / 2.2) + s[0] * 10, lerp(9, 5, t / 2.2) + s[1] * 10, lerp(46, 42, t / 2.2)], [0, lerp(5, 3, t / 2.2), 0]); return { bloom: 0.35 }; });
}
// 2 stop a falling plane?!
function s2(ctx) {
  const { scene, band } = rig(ctx); const p = jet(scene); const w = wind(scene); const q = tagAt(scene, '?!', 4.2, '#ffd23c', 5.6, 11, 0); const c = cam(46);
  return out(scene, c, (t) => { const u = range(t, 0, 1.0); const y = t < 1.0 ? lerp(8, 0.2, u) : -4.6 * easeOut(range(t, 1.0, 1.89)); if (t < 1.0) { dive(p, y); band.set(0, -0.01); } else catchAt(p, band, y); w(t, 4, 1, 1.4, 1 - range(t, 1.0, 1.8)); pop(q, 16.8, 4.2, easeOut(range(t, 0.85, 1.15)));
    const s = shake(t, t > 1 ? 6 * Math.exp(-(t - 1) * 4) + 0.3 : 0.6, 2); place(c, [s[0] * 10, 5 + s[1] * 10, lerp(46, 43, t / 1.9)], [0, 1.2, 0]); return { bloom: 0.35 }; });
}
// a man holding a small rubber band between both hands
function holder(ctx) {
  const scene = studio(ctx, [0x2b6fc4, 0x69ade8, 0xd6eefc], 0x8fb768); const h = man(scene, 0, 0, 0, 0, 1.3); const a = [0, 1].map(() => { const l = line(V(), V(0, 1, 0), 0.028, 0xe0a050); scene.add(l); return l; });
  const hands = (t, st, y = 1.62) => { pose(h, t, { head: [0.08, 0, 0.04 * Math.sin(t * 3)] }); const w = 0.17 + 0.32 * st; ikArm(h, 'l', V(w, y, 0.46), V(1.2, 0.9, -0.2), V(0, 0, 1), 0.39, 0.435); ikArm(h, 'r', V(-w, y, 0.46), V(-1.2, 0.9, -0.2), V(0, 0, 1), 0.39, 0.435); a.forEach((l, i) => l.set(V(-w, y + (i ? 0.07 : -0.07), 0.52), V(w, y + (i ? 0.07 : -0.07), 0.52))); };
  return { scene, h, hands, a };
}
// 3 many think it is easy
function s3(ctx) {
  const { scene, h, hands } = holder(ctx); const tag = tagAt(scene, 'gampang!', 0.46, '#ffd23c', 0, 2.95, 0); const c = cam(44);
  return out(scene, c, (t) => { hands(t, 0.5 + 0.5 * Math.sin(t * 6)); h.setMouth(0.25 + 0.25 * Math.abs(Math.sin(t * 9))); pop(tag, 1.84, 0.46, easeOut(range(t, 0.9, 1.2)));
    place(c, [lerp(0.8, 0.3, t / 1.75), 1.9, lerp(6.6, 6.0, t / 1.75)], [0, 1.58, 0]); return { dof: { focus: 6, aperture: 0.0008, maxblur: 0.006 }, bloom: 0.35 }; });
}
// 4 just make a bigger band
function s4(ctx) {
  const { scene, h, hands, a } = holder(ctx); const mat = new THREE.MeshStandardMaterial({ color: 0xd99a4e, roughness: 0.6 }); const big = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 14, 80), mat); big.castShadow = true; scene.add(big); const fl = glowSprite(0xfff2c0, 5); fl.position.set(0, 1.7, -0.4); scene.add(fl); const ar = arrow(0xffd23c, 1.3); scene.add(ar); const c = cam(46);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.35, 1.7)); hands(t, 1); a.forEach(l => { l.visible = u < 0.02; }); h.setMouth(0.2 + 0.5 * u); const s = lerp(0.5, 3.1, u) * (1 + 0.04 * Math.sin(u * 22) * (u < 1 ? 1 : 0)); big.position.set(0, lerp(1.62, 3.35, u), lerp(0.5, -0.9, u)); big.scale.set(s, s * lerp(0.15, 1, u), s); big.visible = u >= 0.02; fl.material.opacity = Math.max(0, 1 - Math.abs(t - 0.45) * 3.5) * 0.8; ar.visible = t > 0.6; ar.set(0.4 + 1.8 * u); ar.position.set(2.1, 3.9 + u, 0);
    place(c, [lerp(0.4, 0, t / 2.2), lerp(2.0, 2.9, u), lerp(6.4, 15.5, u)], [0, lerp(1.6, 2.7, u), 0]); return { bloom: 0.5 }; });
}
// 5 imagine a 70 tonne jet
function s5(ctx) {
  const scene = sky(ctx); countryside(scene, -16); const cl = puffClouds(scene, 9, 55, [-35, 35, -9, 14, -50, -22], 1.0); const p = jet(scene, 1.2); const tag = tagAt(scene, '± 70 TON', 2.3, '#ffd23c', 0, 6.3, 0); const c = cam(46);
  return out(scene, c, (t) => { p.position.set(lerp(-1.2, 0.6, t / 1.9), 0.4 + 0.15 * Math.sin(t * 3), 0); p.rotation.set(0.1 * Math.sin(t * 2), -0.12, 0.03); cl.forEach((o, i) => { o.g.position.x -= 0.06 + (i % 3) * 0.02; }); pop(tag, 9.2, 2.3, easeOut(range(t, 0.7, 1.0)));
    const u = easeInOut(t / 1.9); place(c, [lerp(17, 11, u), lerp(2, 3.5, u), lerp(17, 21, u)], [0, 1.0, 0]); return { bloom: 0.35 }; });
}
// 6 diving at 200 m/s
function s6(ctx) {
  const scene = sky(ctx); countryside(scene, -34); const cl = puffClouds(scene, 12, 66, [-22, 22, -30, 24, -40, -14], 1.0); const p = jet(scene, 1.35); const w = wind(scene, 70, 3, [8, 18]); const t1 = tagAt(scene, '200 m/detik', 2.5, '#ffd23c', 0, 11.4, 0); const t2 = tagAt(scene, '= 720 km/jam', 1.9, '#ffffff', 0, 9.2, 0); const c = cam(46);
  return out(scene, c, (t) => { dive(p, -4.2 + 0.2 * Math.sin(t * 21)); p.rotation.y = t * 0.5 - 0.7; w(t, 1, 1, 2.4); cl.forEach((o) => { o.g.position.y = ((o.y + 30 + t * 22) % 56) - 32; }); pop(t1, 10.4, 2.6, easeOut(range(t, 0.55, 0.85))); t2.material.opacity = range(t, 1.3, 1.6);
    const s = shake(t, 2.2, 6); place(c, [s[0] * 12, 3 + s[1] * 12, lerp(36, 33, t / 2.5)], [0, 0.6, 0]); return { bloom: 0.35 }; });
}
// 7 about 1.4 billion joules of energy
function s7(ctx) {
  const scene = studio(ctx, [0x07101f, 0x12264a, 0x2d5088], 0x1b2a44); scene.environmentIntensity = 0.6; const p = jet(scene, 1.15); const g = glowSprite(0xff8a20, 8); scene.add(g); const sp = sparks(150, { speed: 7, spread: 3, gravity: 0, life: 1.6, size: 0.16, seed: 71, dir: V(0, 0.2, 1), color: [1, 0.65, 0.2] }); scene.add(sp);
  const t1 = tagAt(scene, '1,4 MILIAR', 2.3, '#ffd23c', 0, 16.4, 0); const t2 = tagAt(scene, 'JOULE', 1.7, '#ffffff', 0, 14.3, 0); const c = cam(46);
  return out(scene, c, (t) => { dive(p, 2.6 + 0.1 * Math.sin(t * 30)); p.rotation.y = t * 0.4 - 0.6; const u = easeIn(range(t, 0.2, 2.0)); g.position.set(0, 3.2, 0.8); g.scale.setScalar(3 + 8 * u + Math.sin(t * 25) * 0.5 * u); g.material.opacity = 0.25 + 0.55 * u; sp.position.set(0, 3.5, 0); sp.update(t - 1.1); const q = easeOut(range(t, 1.0, 1.3)); pop(t1, 9.2, 2.3, q); pop(t2, 6.8, 1.7, q);
    const s = shake(t, 0.3 + 3 * u, 7); place(c, [s[0] * 8, 8 + s[1] * 8, lerp(33, 29, t / 3.05)], [0, 7.2, 0]); return { bloom: 0.8 }; });
}
// 8 like 300+ kg of TNT
function s8(ctx) {
  const scene = studio(ctx, [0x3a1c14, 0x8a3c1c, 0xf09a50], 0x6a4a38); const spots = [[-2.2, 0], [0, 0], [2.2, 0], [-1.1, 1], [1.1, 1], [0, 2]]; const bs = spots.map(([x, row]) => { const b = tnt(1.05); b.userData.y = 0.85 + row * 1.65; b.position.x = x; scene.add(b); return b; }); const tag = tagAt(scene, '300+ kg TNT', 1.4, '#ffd23c', 0, 7.4, 0.5); const sub = tagAt(scene, 'energinya setara', 0.9, '#ffffff', 0, 8.9, 0.5); const fl = glowSprite(0xffd080, 10); fl.position.set(0, 3, -2.5); scene.add(fl); const c = cam(46);
  return out(scene, c, (t) => { bs.forEach((b, i) => { const a = 0.1 + i * 0.2; const u = easeIn(range(t, a, a + 0.28)); b.visible = t > a; b.position.y = b.userData.y + (1 - u) * 9; b.rotation.z = Math.sin(t * 30 + i) * 0.02 * range(t, 2.3, 3.2); }); pop(tag, 5.6, 1.4, easeOut(range(t, 1.5, 1.8))); sub.material.opacity = range(t, 1.9, 2.2); fl.material.opacity = 0.35 + 0.45 * range(t, 2.2, 3.2) + 0.08 * Math.sin(t * 20);
    const s = shake(t, t > 1.3 ? 1.2 : 0.4, 8); place(c, [lerp(-3, 0, t / 3.25) + s[0] * 5, 4.4 + s[1] * 5, lerp(17.5, 15.5, t / 3.25)], [0, 3.6, 0]); return { bloom: 0.65 }; });
}
// 9 to hold all of that you need at least...
function s9(ctx) {
  const scene = studio(ctx); const core = bandBall(2.4, 9); scene.add(core); const R = rng(91); const mat = new THREE.MeshStandardMaterial({ color: 0xe5a85c, roughness: 0.6 });
  const fly = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.55 + R() * 0.4, 0.07, 8, 40), mat); scene.add(m); return { m, a: R() * 6.3, r: 6 + R() * 5, y: 1 + R() * 9, d: i / 26 * 1.9 }; }); const q = tagAt(scene, 'minimal ???', 1.2, '#ffd23c', 0, 8.6, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = lerp(0.3, 1, easeOut(range(t, 0, 2.7))); core.scale.setScalar(k); core.position.y = 2.4 * k; core.rotation.y = t * 1.5; fly.forEach(o => { const u = easeIn(range(t, o.d, o.d + 0.8)); const r = o.r * (1 - u); o.m.visible = u < 0.97; o.m.position.set(Math.cos(o.a + t) * r, lerp(o.y, 2.4 * k, u), Math.sin(o.a + t) * r * 0.5); o.m.rotation.set(t * 3 + o.a, t * 2, o.a); }); pop(q, 4.8, 1.2, easeOut(range(t, 1.6, 1.9)));
    place(c, [lerp(3, 0, t / 2.75), 4.6, lerp(21, 18, t / 2.75)], [0, 3.7, 0]); return { bloom: 0.4 }; });
}
// 10 about 280 tonnes of rubber
function s10(ctx) {
  const scene = studio(ctx); const core = bandBall(3.2, 10); scene.add(core); const h = man(scene, 2.4, 0, 3.6, -0.5, 0.95); const tag = tagAt(scene, '± 280 TON', 1.7, '#ffd23c', 0, 10.4, 0); const sub = tagAt(scene, 'karet', 1.0, '#ffffff', 0, 8.8, 0); const d = smoke(20, 10, { size: 1.1, spread: 6, rise: 0.8, life: 1.8, color: 0xc8d0dc }); d.position.set(0, 0.3, 1.5); scene.add(d); const c = cam(46);
  return out(scene, c, (t) => { const T = 0.45; const u = easeIn(range(t, 0, T)); core.position.y = lerp(13, 3.15, u); core.scale.set(1 + 0.08 * Math.max(0, Math.sin(Math.PI * range(t, T, T + 0.3))), 1 - 0.09 * Math.max(0, Math.sin(Math.PI * range(t, T, T + 0.3))), 1); core.rotation.y = 0.4 + t * 0.2; d.update(t - T); const j = range(t, T, T + 0.2); pose(h, t, { neck: [-0.25, 0, 0], head: [-0.15, 0, 0], lSh: [-0.8 * j, 0, 0.8 * j + 0.16], rSh: [-0.8 * j, 0, -0.8 * j - 0.16] }); h.setMouth(0.15 + 0.45 * j); const q = easeOut(range(t, 0.65, 0.95)); pop(tag, 6.8, 1.7, q); pop(sub, 4, 1.0, q);
    const s = shake(t, t > T ? 7 * Math.exp(-(t - T) * 4) + 0.3 : 0.3, 10); place(c, [s[0] * 6, 5.2 + s[1] * 6, lerp(23, 21, t / 2.5)], [0, 4.5, 0]); return { bloom: 0.4 }; });
}
// 11 four times the weight of the plane: a balance scale
function s11(ctx) {
  const scene = studio(ctx); const steel = new THREE.MeshStandardMaterial({ color: 0xb9c3d1, metalness: 0.7, roughness: 0.35 }); const base = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5, 4), steel); base.position.y = 2.5; scene.add(base); const beam = slab(9.4, 0.3, 0.5, 0xf5b82e, [0, 5.1, 0], 0.1); scene.add(beam);
  const pans = [-1, 1].map(s => { const g = new THREE.Group(); const pl = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 1.8, 0.25, 40), steel); g.add(pl); scene.add(g); return g; });
  const p = jetliner(); p.scale.setScalar(0.62); p.rotation.y = -0.45; p.position.y = 0.7; pans[0].add(p); const b = bandBall(1.9, 11); b.position.y = 2.0; pans[1].add(b); const tag = tagAt(scene, '4 × LEBIH BERAT', 2.9, '#ffd23c', 0, 11.6, 0); const c = cam(46);
  return out(scene, c, (t) => { b.position.y = 2.0 + (1 - easeIn(range(t, 0.05, 0.4))) * 8; const k = easeOut(range(t, 0.4, 0.75)); const a = -0.3 * k + 0.05 * Math.sin(t * 14) * Math.exp(-Math.max(0, t - 0.7) * 3) * k; beam.rotation.z = a; pans.forEach((g, i) => { const s = i ? 1 : -1; g.position.set(s * 4.4 * Math.cos(a), 5.2 + s * 4.4 * Math.sin(a), 0); }); pop(tag, 11.6, 2.9, easeOut(range(t, 0.8, 1.1)));
    const s = shake(t, t > 0.4 && t < 0.9 ? 4 : 0.3, 11); place(c, [s[0] * 5, 6 + s[1] * 5, lerp(30, 28, t / 2.15)], [0, 5.4, 0]); return { bloom: 0.4 }; });
}
// 12 so the plane does not snap when caught
function s12(ctx) {
  const { scene, band } = rig(ctx); const p = jet(scene); const t1 = tagAt(scene, 'JANGAN PATAH!', 3.4, '#ff6a5a', 0, 13.6, 0); const g = tagAt(scene, 'batas ± 2,5 g', 2.4, '#ffffff', 0, 10.8, 0); const sp = sparks(60, { speed: 5, spread: 3, gravity: -5, life: 0.8, size: 0.16, seed: 12, dir: V(0, 0, 1) }); scene.add(sp); const c = cam(46);
  return out(scene, c, (t) => { const y = lerp(-1, -6, easeOut(range(t, 0, 2.7))); catchAt(p, band, y); const k = 0.6 + 0.4 * Math.sin(t * 16); p.flex(k * range(t, 0.1, 0.8)); p.position.x += Math.sin(t * 43) * 0.05; sp.position.set(0, y + 4.4, 0.7); sp.update((t % 0.9)); pop(t1, 13.6, 3.4, easeOut(range(t, 0.55, 0.85))); g.material.opacity = range(t, 1.3, 1.6);
    const s = shake(t, 2, 12); place(c, [lerp(10, 6, t / 2.75) + s[0] * 10, 4 + s[1] * 10, lerp(39, 36, t / 2.75)], [0, 2.2, 0]); return { bloom: 0.45 }; });
}
// 13 the band must stretch about 8 km
function s13(ctx) {
  const { scene, band } = rig(ctx); const p = jet(scene); const r = ruler(0, -15, 0xffd23c, 0.28); r.position.set(6.2, 0, 1.5); scene.add(r); const tag = tagAt(scene, '± 8 km', 3.4, '#ffd23c', 3.6, 9.8, 2); const c = cam(46);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.1, 3.0)); const y = lerp(-2, -15, u); catchAt(p, band, y); band.set(0, y, 1.0, 1 - 0.4 * u); r.set(u); pop(tag, 14.4, 3.6, easeOut(range(t, 1.7, 2.0)));
    place(c, [lerp(7, 2, t / 3.8), lerp(5, 1, u), lerp(46, 55, u)], [0, lerp(0, -4.5, u), 0]); return { bloom: 0.35 }; });
}
const DARK = [0x07060f, 0x241430, 0x7a2f38];
// 14 but there is a big problem
function s14(ctx) {
  const { scene, band } = rig(ctx, DARK); scene.environmentIntensity = 0.55; const p = jet(scene); const sign = new THREE.Group(); const tri = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 3), new THREE.MeshStandardMaterial({ color: 0xffc21f, emissive: 0xff9a00, emissiveIntensity: 0.8 })); tri.rotation.x = Math.PI / 2; tri.rotation.y = Math.PI; sign.add(tri); scene.add(sign); const ex = tagAt(scene, '!', 1, '#2a1400', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { catchAt(p, band, -9); band.glow(0.08 + 0.1 * Math.sin(t * 8)); const q = easeOut(range(t, 0.95, 1.25)); sign.visible = ex.visible = q > 0; sign.scale.setScalar(2.1 * lerp(2, 1, q)); sign.position.set(0, 7, 0.5); ex.position.set(0, 6.65, 1.4); ex.scale.set(9, 2.25, 1);
    const u = easeInOut(t / 2.6); place(c, [lerp(6, 1, u), lerp(2, 0, u), lerp(45, 38, u)], [0, -1.2, 0]); return { bloom: 0.55 }; });
}
// energy motes streaming from points around into the band
function motes(scene, n = 90, seed = 15) { const R = rng(seed); const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc04a, toneMapped: false }), n); m.frustumCulled = false; scene.add(m); const d = Array.from({ length: n }, () => [R(), R() * 2 - 1, R(), R() * 6.3]); const o = new THREE.Object3D(); return (t, y, k) => { d.forEach(([ph, x, v, a], i) => { const q = (ph + t * (0.6 + v * 0.6)) % 1; const bx = x * 8.5, by = y * (1 - Math.abs(x)); o.position.set(bx + Math.cos(a) * 5 * (1 - q), by + Math.sin(a) * 6 * (1 - q), Math.sin(a * 3) * 2 * (1 - q)); o.scale.setScalar(k * (0.4 + q)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }; }
// 15 rubber does not throw energy away
function s15(ctx) {
  const { scene, band } = rig(ctx, DARK); scene.environmentIntensity = 0.55; const p = jet(scene); const mo = motes(scene); const c = cam(46);
  return out(scene, c, (t) => { catchAt(p, band, -9); band.glow(0.2 + 0.7 * range(t, 0, 2.1)); mo(t, -9, 1);
    place(c, [lerp(-8, -4, t / 2.1), lerp(-1, 1, t / 2.1), lerp(37, 34, t / 2.1)], [0, -2.8, 0]); return { bloom: 0.75 }; });
}
// 16 it stores it: a battery fills up
function s16(ctx) {
  const scene = studio(ctx, [0x07101f, 0x12264a, 0x2d5088], 0x1b2a44); const glass = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 6.2, 40), new THREE.MeshPhysicalMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false })); glass.position.y = 3.9; scene.add(glass); for (const y of [0.65, 7.15]) scene.add(slab(4.5, 0.55, 4.5, 0x8b96a8, [0, y, 0], 0.25, { metalness: 0.7 })); scene.add(slab(1.3, 0.6, 1.3, 0x8b96a8, [0, 7.65, 0], 0.15, { metalness: 0.7 }));
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 1, 40), new THREE.MeshStandardMaterial({ color: 0xff9a1f, emissive: 0xff6a00, emissiveIntensity: 0.9 })); scene.add(fill); const loop = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.28, 16, 80), new THREE.MeshStandardMaterial({ color: 0xd99a4e, emissive: 0xff5a14, emissiveIntensity: 0.4 })); loop.rotation.x = Math.PI / 2 - 0.2; scene.add(loop); const tag = tagAt(scene, 'TERSIMPAN!', 1.4, '#ffd23c', 0, 10.2, 0); const c = cam(46);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.05, 1.3)); const H = 0.2 + 5.7 * u; fill.scale.y = H; fill.position.y = 0.95 + H / 2; loop.position.y = 1.2 + 5.4 * u; loop.scale.setScalar(1 + 0.04 * Math.sin(t * 20)); pop(tag, 5.6, 1.4, easeOut(range(t, 0.6, 0.9)));
    place(c, [lerp(3, 0.5, t / 1.7), 6, lerp(22, 20, t / 1.7)], [0, 5, 0]); return { bloom: 0.8 }; });
}
// 17 the moment the plane stops
function s17(ctx) {
  const { scene, band } = rig(ctx); const p = jet(scene); const tag = tagAt(scene, 'BERHENTI', 3.0, '#ffffff', 0, 6.8, 0); const c = cam(46);
  return out(scene, c, (t) => { const y = lerp(-8, -11.5, easeOut(range(t, 0, 0.8))); catchAt(p, band, y); band.glow(0.55 + 0.35 * range(t, 0.8, 1.6)); const j = range(t, 0.8, 1.6); p.position.x += Math.sin(t * 55) * 0.07 * j; pop(tag, 12, 3.0, easeOut(range(t, 0.65, 0.9)));
    const s = shake(t, 0.3 + 2 * j, 17); place(c, [s[0] * 10, 1 + s[1] * 10, lerp(40, 36, t / 1.6)], [0, -3.2, 0]); return { bloom: 0.6 }; });
}
// launch: band snaps up and throws the plane back
function fire(ctx, c0 = DAY) { const r = rig(ctx, c0); const p = jet(r.scene); const w = wind(r.scene, 60, 18, [9, 20]); const fl = glowSprite(0xfff0c0, 14); r.scene.add(fl); return { ...r, p, w, fl }; }
// 18 all that energy is released again
function s18(ctx) {
  const { scene, band, p, w, fl } = fire(ctx); const sp = sparks(150, { speed: 13, spread: 3, gravity: -6, life: 1.4, size: 0.22, seed: 18, dir: V(0, 1, 0.4), color: [1, 0.75, 0.3] }); scene.add(sp); const tag = tagAt(scene, 'DILEPAS!', 3.2, '#ffd23c', 0, -5.2, 2); const c = cam(46);
  return out(scene, c, (t) => { const T = 0.7; const u = easeIn(range(t, T, T + 0.35)); const y = t < T ? -11.5 - 0.4 * range(t, 0, T) : lerp(-11.9, 0.5, u); if (t < T + 0.35) { catchAt(p, band, y); p.position.x += Math.sin(t * 60) * 0.08; } else { const v = t - T - 0.35; band.set(0, 3.5 * Math.sin(v * 18) * Math.exp(-v * 3) + 0.001); dive(p, 0.7 + v * 9); } band.glow(Math.max(0, 0.9 - range(t, T, T + 0.8))); w(t, 2, -1, 2.5, u); sp.position.set(0, -1, 0.5); sp.update(t - T - 0.25); fl.position.set(0, 0, 1); fl.material.opacity = Math.max(0, 1 - Math.abs(t - T - 0.3) * 4); pop(tag, 12.8, 3.2, easeOut(range(t, 1.15, 1.4)));
    const s = shake(t, t > T ? 7 * Math.exp(-(t - T) * 2) + 0.5 : 1.5, 18); place(c, [s[0] * 10, 1 + s[1] * 10, lerp(40, 46, range(t, T, 2))], [0, lerp(-3.2, 2, easeInOut(range(t, T, 1.8))), 0]); return { bloom: 0.8 }; });
}
// 19 the plane is shot back into the sky
function s19(ctx) {
  const scene = sky(ctx, [0x0b2a66, 0x3a7fd0, 0xcdeaff]); countryside(scene, -42); const cl = puffClouds(scene, 14, 19, [-22, 22, -30, 26, -40, -12], 1.1); const p = jet(scene, 1.35); const w = wind(scene, 70, 19, [8, 18]); const sm = smoke(22, 19, { size: 1.0, spread: 0.7, rise: -8, life: 1.3, color: 0xffffff }); scene.add(sm); const tag = tagAt(scene, 'BALIK KE LANGIT!', 3.0, '#ffd23c', 0, 14.0, 0); const c = cam(46);
  return out(scene, c, (t) => { dive(p, -3.4 + t * 1.5); p.rotation.y = t * 2.2; w(t, 1, -1, 2.4); cl.forEach((o) => { o.g.position.y = ((o.y + 26 - t * 24) % 56 + 56) % 56 - 30; }); sm.position.set(0, -4 + t * 1.5, 0); sm.update(t + 0.6); pop(tag, 12, 3.0, easeOut(range(t, 0.55, 0.85)));
    const s = shake(t, 2, 19); place(c, [s[0] * 10, -1 + s[1] * 10, 36], [0, 2.6, 0]); return { bloom: 0.4 }; });
}
// 20 like a giant catapult
function s20(ctx) {
  const { scene, band, p } = fire(ctx); const sm = Array.from({ length: 22 }, () => { const g = glowSprite(0xffffff, 1.8); scene.add(g); return g; }); const c = cam(50);
  return out(scene, c, (t) => { band.set(0, 3 * Math.sin(t * 14) * Math.exp(-t * 1.6) + 0.001); const y = 3 + 24 * easeOut(range(t, 0, 2.0)); dive(p, y, t * 1.2); p.rotation.z = -Math.PI / 2 - 0.05 * t; sm.forEach((g, i) => { const q = i / 22; g.position.set(t * 1.2 * q, lerp(0.5, y, q), -0.3); g.material.opacity = 0.55 * q; g.scale.setScalar(2.4 - q * 1.2); });
    const u = easeInOut(t / 2.0); place(c, [lerp(5, 12, u), lerp(3, -5, u), lerp(48, 62, u)], [0, lerp(5, 12, u), 0]); return { bloom: 0.4 }; });
}
function sea(ctx, c = DAY) { const scene = mk(ctx, 20, [-10, 18, 14]); noGround(scene); setSky(scene, c[0], c[1], c[2], 0x12608f); const o = ocean(scene, { y: -2.5, size: 300 }); const cv = carrier(); scene.add(cv); puffClouds(scene, 8, 77, [-80, 80, 12, 34, -110, -70], 2.2); return { scene, o }; }
// jet landing on the deck and caught by the wire; x = nose-to-tail position
function landing(scene) { const j = fighter(); scene.add(j); const m = [0, 1].map(() => { const l = line(V(), V(0, 1, 0), 0.07, 0xf5f5f5); scene.add(l); return l; }); const hook = line(V(), V(0, 1, 0), 0.07, 0x20262e); scene.add(hook);
  return (x, y) => { j.position.set(x, y, 0); const caught = x > -2.4 && y < 1.2; const mx = caught ? x - 2.4 : -4; m[0].set(V(-4, 0.15, -3.9), V(Math.max(-4, mx), 0.15, 0)); m[1].set(V(Math.max(-4, mx), 0.15, 0), V(-4, 0.15, 3.9)); hook.visible = y < 2.5; hook.set(V(x - 1.4, y - 0.2, 0), V(Math.max(x - 2.4, -20), 0.15, 0)); return j; }; }
// 21 an aircraft carrier knows the secret
function s21(ctx) {
  const { scene, o } = sea(ctx); const land = landing(scene); const tag = tagAt(scene, 'KAPAL INDUK', 2.8, '#ffd23c', 0, 10.6, 0); const c = cam(46);
  return out(scene, c, (t) => { o.wave(t, 0.3); const u = range(t, 0, 1.5); const x = t < 1.5 ? lerp(-18, -1.5, u) : -1.5 + 7 * easeOut(range(t, 1.5, 2.25)); const j = land(x, lerp(6.5, 1.05, easeOut(u))); j.rotation.z = lerp(0.12, 0, u); pop(tag, 11.2, 2.8, easeOut(range(t, 0.3, 0.6)));
    const v = easeInOut(t / 2.25); place(c, [lerp(22, 20, v), lerp(12, 10, v), lerp(20, 23, v)], [lerp(-3, 1, v), 2.2, 0]); return { bloom: 0.35 }; });
}
// cutaway under the deck
function below(ctx) { const scene = studio(ctx, [0x101c30, 0x24385c, 0x46648e], 0x2a3a56); scene.add(slab(12, 0.5, 5, 0x33383f, [0, 13.4, 0], 0.08)); const j = fighter(); scene.add(j); const hy = hydraulic(); hy.rotation.z = Math.PI / 2; hy.position.set(0, 4.6, 0); scene.add(hy); const wire = [0, 1].map(() => { const l = line(V(), V(0, 1, 0), 0.07, 0xf5f5f5); scene.add(l); return l; });
  return { scene, hy, set: (k) => { const x = lerp(-3.4, 2.2, k); j.position.set(x, 14.7, 0); hy.set(k); const top = 4.6 + lerp(1.9, -0.9, k) + 5.6; wire[0].set(V(0.55, top, 0.2), V(0.55, 13.4, 0.2)); wire[1].set(V(0.55, 13.9, 0.2), V(x - 1.6, 13.9, 0.2)); } }; }
// 22 the arresting wire runs into a hydraulic engine
function s22(ctx) {
  const r = below(ctx); const { scene } = r; const a = tagAt(scene, 'kabel', 1.5, '#ffffff', -2.8, 11.3, 1.5); const b = tagAt(scene, 'mesin hidrolik', 1.45, '#ffd23c', -2.9, 6.2, 2.2); const c = cam(46);
  return out(scene, c, (t) => { r.set(0.35 * easeInOut(range(t, 0.4, 2.3))); a.material.opacity = range(t, 0.2, 0.5); b.material.opacity = range(t, 0.9, 1.2); const u = easeInOut(t / 2.3); place(c, [lerp(6, 2, u), lerp(11, 9, u), lerp(30, 28, u)], [0, 8.2, 0]); return { bloom: 0.45 }; });
}
// 23 it swallows the energy instead of bouncing it back
function s23(ctx) {
  const r = below(ctx); const { scene } = r; const h = glowSprite(0xff6a10, 8); h.position.set(0, 4.5, 1.4); scene.add(h); const t1 = tagAt(scene, 'ENERGI DITELAN', 2.6, '#ffd23c', 0, 18.4, 0); const no = new THREE.Group(); const ar = arrow(0x9fe0ff, 3); ar.set(2.2); no.add(ar); const x = cross(2.6); x.position.set(0, 1.4, 0.6); no.add(x); no.position.set(3.7, 7.6, 1); scene.add(no); const t2 = tagAt(scene, 'tidak memantul', 1.5, '#ff6a5a', 3.2, 5.6, 1.6); const c = cam(46);
  return out(scene, c, (t) => { const u = easeOut(range(t, 0, 1.9)); r.set(0.35 + 0.65 * u); r.hy.heat(u); h.material.opacity = 0.6 * u * (0.85 + 0.15 * Math.sin(t * 17)); pop(t1, 10.4, 2.6, easeOut(range(t, 0.2, 0.5))); const q = easeOut(range(t, 2.0, 2.3)); no.visible = q > 0; no.scale.setScalar(lerp(1.8, 1, q)); x.visible = t > 2.35; t2.material.opacity = range(t, 2.35, 2.6);
    place(c, [lerp(-3, 0, t / 3.3), 10, lerp(33, 32, t / 3.3)], [0, 9.3, 0]); return { bloom: 0.6 }; });
}
const DUSK = [0x2b2f6e, 0x9a6a9c, 0xffbd86];
// 24 so can a giant band stop a falling plane?
function s24(ctx) {
  const { scene, band } = rig(ctx, DUSK); const p = jet(scene); const w = wind(scene); const q = tagAt(scene, '?', 5, '#ffd23c', 5.5, 8, 1); const c = cam(46);
  return out(scene, c, (t) => { const y = lerp(11, 2.5, t / 4.45); dive(p, y); p.rotation.y = t * 0.3 - 0.5; band.set(0, -0.3); w(t, y + 3, 1, 0.8, 0.7); q.scale.set(20, 5, 1); q.position.y = 8 + 0.5 * Math.sin(t * 4); q.material.opacity = range(t, 1.2, 1.5);
    const u = easeInOut(t / 4.45); place(c, [lerp(-13, 2, u), lerp(10, 4, u), lerp(46, 42, u)], [0, 2.4, 0]); return { bloom: 0.4 }; });
}
// 25 yes
function s25(ctx) {
  const { scene, band } = rig(ctx, DUSK); const p = jet(scene); const k = tick(5); k.position.set(0, 9.3, 2); scene.add(k); const tag = tagAt(scene, 'BISA.', 3.2, '#6dff8c', 0, 13.9, 1); const c = cam(46);
  return out(scene, c, (t) => { const y = -9 * easeOut(range(t, 0, 0.95)); catchAt(p, band, y - 0.01); band.glow(0.5 * range(t, 0, 0.95)); const q = easeOut(range(t, 0.15, 0.4)); k.visible = q > 0; k.scale.setScalar(lerp(2, 1, q)); pop(tag, 12.8, 3.2, q);
    const s = shake(t, 3 * Math.exp(-t * 3) + 0.3, 25); place(c, [s[0] * 10, 4 + s[1] * 10, 43], [0, 1.2, 0]); return { bloom: 0.45 }; });
}
// 26 ... for a moment
function s26(ctx) {
  const { scene, band } = rig(ctx, DUSK); const p = jet(scene); const tag = tagAt(scene, 'sebentar…', 2.8, '#ffffff', 0, 6.0, 1); const watch = new THREE.Group(); const rim = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.22, 14, 48), new THREE.MeshStandardMaterial({ color: 0xf5b82e, metalness: 0.7, roughness: 0.3 })); watch.add(rim); const face = new THREE.Mesh(new THREE.CircleGeometry(1.65, 48), new THREE.MeshBasicMaterial({ color: 0xf6f6ee })); watch.add(face); const hand = new THREE.Group(); const hm = slab(0.14, 1.35, 0.08, 0xd8342a, [0, 0.6, 0.1], 0.04); hand.add(hm); watch.add(hand); watch.add(slab(0.5, 0.5, 0.3, 0xf5b82e, [0, 2.05, 0], 0.1, { metalness: 0.7 })); watch.position.set(0, 9.3, 0); scene.add(watch); const c = cam(46);
  return out(scene, c, (t) => { catchAt(p, band, -9.5); band.glow(0.6 + 0.3 * range(t, 0, 1.1)); p.position.x += Math.sin(t * 55) * 0.05 * (1 + 2 * range(t, 0.5, 1.1)); hand.rotation.z = -Math.floor(t * 5) * 0.55;
    place(c, [lerp(3, 1, t / 1.15), 2, lerp(42, 39, t / 1.15)], [0, 0.2, 0]); return { bloom: 0.55 }; });
}
// 27 then the passengers fly again
function s27(ctx) {
  const { scene, band, p, w, fl } = fire(ctx, DUSK); const R = rng(27); const bags = Array.from({ length: 14 }, (_, i) => { const g = new THREE.Group(); const col = [0xe2573b, 0x2f9fe8, 0x3fb56a, 0xf5b82e, 0x9a5ad0][i % 5]; g.add(slab(0.9, 0.65, 0.35, col, [0, 0, 0], 0.12)); const hd = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0x222933 })); hd.position.y = 0.33; g.add(hd); scene.add(g); return { g, vx: (R() - 0.5) * 9, vy: 5 + R() * 8, z: 1 + R() * 3, r: R() * 6 }; });
  const tag = tagAt(scene, 'WUIII!', 3.2, '#ffd23c', -3.2, 14, 2); const c = cam(46);
  return out(scene, c, (t) => { const T = 0.2; const v = Math.max(0, t - T); const u = easeIn(range(t, 0, T)); if (t < T) catchAt(p, band, lerp(-9.5, 0.4, u)); else { band.set(0, 3.5 * Math.sin(v * 17) * Math.exp(-v * 2.2) + 0.001); dive(p, 0.6 + v * 6.2, v * 0.7); p.rotation.y = v * 3.5; } band.glow(Math.max(0, 0.9 - t)); w(t, 6, -1, 2.2, range(t, 0.1, 0.5)); fl.position.set(0, 0, 1); fl.material.opacity = Math.max(0, 1 - Math.abs(t - 0.25) * 4);
    bags.forEach(b => { b.g.visible = t > T; b.g.position.set(b.vx * v, 1 + b.vy * v - 2.2 * v * v, b.z); b.g.rotation.set(v * 4 + b.r, v * 3, v * 5 + b.r); }); pop(tag, 12.8, 3.2, easeOut(range(t, 0.6, 0.85)));
    const s = shake(t, 5 * Math.exp(-v * 2) + 0.4, 27); place(c, [s[0] * 10 + 2, 1 + s[1] * 10, lerp(46, 52, range(t, 0, 2.4))], [0, lerp(-1, 6, easeInOut(range(t, 0, 1.8))), 0]); return { bloom: 0.5 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24, s25, s26, s27];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
