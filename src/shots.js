import * as THREE from 'three';
import { car, sparks, glowSprite, smoke } from './props.js';
import { person } from './world.js';
import { label, noGround, setSky, lab, rng } from './space.js';
import { street, arrow, cross } from './fall.js';
import { slab, line, tick } from './whale.js';
import { ant, swarm } from './ant.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake, ikArm } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[25.4, 25.75, 25.95, 26.2]];

// =============== helpers ===============
const mk = (ctx, sh = 6, sun = [-4, 8, 7], I = 2.3) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function pose(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [Math.sin(t * 1.8) * 0.014 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); h.root.updateMatrixWorld(true); }
function man(scene, x, y, z, yaw) { const h = person({ shirt: 0x2e9bb5, pants: 0x2c3a5e, scale: 1.35 }); h.root.position.set(x, y, z); h.root.rotation.y = yaw; scene.add(h.root); return h; }
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
const pop = (s, w, h, p) => { const k = lerp(1.6, 1, p); s.visible = p > 0; s.scale.set(w * k, h * k, 1); };
function road(ctx, sh = 6) { const scene = mk(ctx, sh); street(scene); scene.add(slab(60, 0.02, 24, 0x565c66, [0, -0.005, 9.9], 0.005, { roughness: 0.95 })); for (let x = -28; x < 28; x += 2.4) scene.add(slab(1.1, 0.012, 0.12, 0xf2f2f2, [x, 0.008, 2.0], 0.004)); return scene; }
const auto = (scene, x = 0, y = 0, z = 0) => { const c = car(0xe23b34); c.position.set(x, y, z); scene.add(c); return c; };
// ants under and around a car at x offset; dx(t) moves the whole crowd
const under = (n, dx = () => 0, s = 0.15) => swarm(n, (i, t, r) => ({ x: (r[0] - 0.5) * 3.6 + dx(t) + Math.sin(t * 3 + i) * 0.02, y: 0, z: (r[1] - 0.5) * 2.1, yaw: (r[2] - 0.5) * 0.5, s: s * (0.8 + r[3] * 0.4) }), 7);
// a sheet of ants filling an area, walking toward +x and wrapping around
const carpet = (n, x0, x1, z0, z1, speed, s, seed = 3) => swarm(n, (i, t, r) => { const w = x1 - x0; return { x: x0 + ((r[0] * w + t * speed * (0.7 + r[3] * 0.6)) % w + w) % w, y: 0, z: lerp(z0, z1, r[1]), yaw: (r[2] - 0.5) * 0.35, s: s * (0.8 + r[3] * 0.4) }; }, seed);
// macro world: ants on a giant leaf
function leafWorld(ctx, sh = 5) {
  const scene = mk(ctx, sh, [-3, 8, 6], 2.4); noGround(scene); setSky(scene, 0x1d5a3c, 0x4b9a55, 0xc8e88a, 0x1d4a2c);
  const s = new THREE.Shape(); s.moveTo(-9, 0); s.bezierCurveTo(-5, 5.5, 4, 5, 10, 0); s.bezierCurveTo(4, -5, -5, -5.5, -9, 0);
  const leaf = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 40 }), new THREE.MeshStandardMaterial({ color: 0x4f9a34, roughness: 0.7 })); leaf.rotation.x = -Math.PI / 2; leaf.position.y = -0.2; leaf.receiveShadow = true; scene.add(leaf);
  const vein = new THREE.MeshStandardMaterial({ color: 0x8cc95a, roughness: 0.7 }); const bar = (a, b, r) => { const l = line(a, b, r); l.material = vein; scene.add(l); };
  bar(V(-9, 0.01, 0), V(9.8, 0.01, 0), 0.07); for (let x = -6; x < 7; x += 2.2) for (const k of [1, -1]) bar(V(x, 0.01, 0), V(x + 2.2, 0.01, k * (3.2 - Math.abs(x) * 0.2)), 0.03);
  const R = rng(8); for (let i = 0; i < 26; i++) { const g = glowSprite([0xd8ff9a, 0x7fd070, 0xfff2a0][i % 3], 2 + R() * 4); g.position.set((R() - 0.5) * 44, R() * 18 - 2, -16 - R() * 14); g.material.opacity = 0.28; scene.add(g); }
  return scene;
}
// a chain of ants, each gripping the one in front; returns ants (index 0 = front)
function chain(scene, n, x, z, yaw = 0, gap = 2.55) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g); return Array.from({ length: n }, (_, i) => { const a = ant(); a.position.x = -i * gap; g.add(a); return a; }); }
function twig(scene, x) { const t = slab(1.1, 0.5, 2.6, 0x7a5230, [x, 0.5, 0], 0.22); scene.add(t); return t; }

// =============== shots ===============
// 1 hook: a marching column of ants heads for a parked car
function s1(ctx) {
  const scene = road(ctx); auto(scene, 2.2, 0, -0.4); const a = carpet(520, -7, 1.0, -0.2, 1.5, 1.3, 0.13); scene.add(a); const hero = ant(); hero.scale.setScalar(0.34); scene.add(hero); const c = cam(44);
  return out(scene, c, (t) => { a.update(t); hero.position.set(-2.2 + 0.7 * t, 0, 2.3); hero.walk(t * 14); hero.mood(0.7);
    const k = easeInOut(t / 1.7); place(c, [lerp(-3.4, -2.6, k), lerp(1.2, 1.5, k), lerp(7.2, 6.8, k)], [lerp(-0.9, 0.2, k), 0.6, 0.6]); return { dof: { focus: 5.4, aperture: 0.002, maxblur: 0.008 }, bloom: 0.35 }; });
}
// 2 the car is carried away, the owner is shocked
function s2(ctx) {
  const scene = road(ctx); const dx = (t) => 0.55 * t - 0.4; const a = under(430, dx, 0.17); scene.add(a); const cr = auto(scene); const h = man(scene, -2.5, 0, 1.3, 1.1); const c = cam(46);
  return out(scene, c, (t) => { a.update(t); cr.position.set(dx(t), 0.2 + 0.1 * easeOut(range(t, 0, 0.5)) + Math.sin(t * 17) * 0.015, 0); cr.rotation.z = Math.sin(t * 9) * 0.025;
    pose(h, t, { lSh: [-2.6, 0, 0.5], rSh: [-2.6, 0, -0.5], lEl: [-1.6, 0, 0], rEl: [-1.6, 0, 0], head: [0.05, 0.1, 0] }); h.setMouth(0.75);
    const s = shake(t, 3 * Math.exp(-t * 2) + 0.6, 2); place(c, [0.6 + s[0] * 8, 2.4 + s[1] * 8, lerp(11.8, 12.8, t / 2.1)], [-0.6, 1.15, 0]); return { bloom: 0.35 }; });
}
// 3 many think it is impossible: the owner laughs at one tiny ant
function s3(ctx) {
  const scene = road(ctx); auto(scene, 1.0, 0, -1.8); const h = man(scene, -0.9, 0, 0.6, 0.45); const a = ant(); a.scale.setScalar(0.22); a.position.set(0.6, 0, 1.4); a.rotation.y = Math.PI - 0.35; scene.add(a); const c = cam(42);
  return out(scene, c, (t) => { const q = Math.abs(Math.sin(t * 11)); pose(h, t, { chest: [-0.06 + 0.05 * q, 0, 0], head: [0.2 - 0.1 * q, 0.35, 0] }); h.setMouth(0.3 + 0.5 * q); ikArm(h, 'l', V(0.35, 1.25, 1.2), V(0.4, 1.0, 0.3), V(0, 0, 1));
    a.walk(t * 5, 0.2); a.mood(0.6);
    place(c, [lerp(0.5, 0.2, t / 2.65), 2.2, lerp(7.0, 6.4, t / 2.65)], [0.05, 1.15, 0.4]); return { dof: { focus: 6, aperture: 0.001, maxblur: 0.006 }, bloom: 0.35 }; });
}
// 4 one weaver ant weighs only a few milligrams
function s4(ctx) {
  const scene = leafWorld(ctx); const a = ant(); scene.add(a); const t1 = tagAt(scene, 'SEMUT PENENUN', 1.15, '#ffffff', 0, 4.65, 0); const t2 = tagAt(scene, 'beberapa mg', 1.15, '#ffd23c', 0, 3.55, 0); const c = cam(42);
  return out(scene, c, (t) => { a.position.x = lerp(-2.2, 0, easeOut(range(t, 0, 1.2))); a.walk(t * 12, 1 - range(t, 0.9, 1.3)); a.rotation.y = -0.45; a.body.rotation.z = Math.sin(t * 3) * 0.02; t2.material.opacity = range(t, 1.7, 2.1);
    const k = easeInOut(t / 3.35); place(c, [lerp(3.5, 1.5, k), 3.1, lerp(13, 11.5, k)], [0, 1.65, 0]); return { dof: { focus: 11.5, aperture: 0.0015, maxblur: 0.008 }, bloom: 0.4 }; });
}
// 5 meanwhile a small car
function s5(ctx) {
  const scene = road(ctx); const cr = auto(scene); cr.rotation.y = -0.65; const a = ant(); a.scale.setScalar(0.13); a.position.set(1.0, 0, 3.0); a.rotation.y = 2.1; scene.add(a); const c = cam(44);
  return out(scene, c, (t) => { a.walk(t * 4, 0.15); const k = easeOut(t / 1.85); place(c, [lerp(5, 2.4, k), lerp(0.5, 0.8, k), lerp(10, 8.6, k)], [0.1, 0.9, 0]); return { bloom: 0.35 }; });
}
// 6 about one tonne
function s6(ctx) {
  const scene = road(ctx); const plat = slab(4.4, 0.3, 2.4, 0x3d4755, [0, 0.3, 0], 0.08, { metalness: 0.6, roughness: 0.4 }); scene.add(plat); scene.add(slab(3.6, 0.16, 2, 0xd64535, [0, 0.08, 0])); const cr = auto(scene); const tag = tagAt(scene, '± 1 TON', 1.15, '#ffd23c', 0, 3.5, 0.5);
  const dust = smoke(18, 5, { size: 0.9, spread: 5, rise: 0.4, life: 1.5, color: 0xcfd6de }); dust.position.set(0, 0.2, 1.2); scene.add(dust); const c = cam(44);
  return out(scene, c, (t) => { const T = 0.3; const d = t < T ? lerp(2.5, 0, easeIn(range(t, 0, T))) : -0.1 * Math.sin(Math.PI * range(t, T, T + 0.3)); cr.position.y = 0.45 + d; plat.position.y = 0.3 + Math.min(0, d); dust.update(t - T); pop(tag, 4.6, 1.15, easeOut(range(t, 0.4, 0.65)));
    const s = shake(t, t > T ? 6 * Math.exp(-(t - T) * 3.5) + 0.3 : 0.3, 6); place(c, [1.5 + s[0] * 5, 2.7 + s[1] * 5, lerp(12.4, 11.6, t / 2.4)], [0, 1.45, 0]); return { bloom: 0.4 }; });
}
// 7 to carry it: ants crowd underneath and heave
function s7(ctx) {
  const scene = road(ctx); const a = under(600, undefined, 0.15); scene.add(a); const cr = auto(scene); const c = cam(44);
  const come = carpet(380, -8, -1.8, -1.1, 1.4, 1.6, 0.14, 9); scene.add(come);
  return out(scene, c, (t) => { a.update(t); come.update(t); cr.position.y = 0.1 + 0.07 * Math.abs(Math.sin(t * 4)) * range(t, 0.7, 1.2); cr.rotation.z = Math.sin(t * 8) * 0.015;
    const k = easeInOut(t / 2.65); place(c, [lerp(-6.5, -3.5, k), lerp(1.4, 2.1, k), lerp(8.5, 9.6, k)], [-0.6, 0.75, 0]); return { dof: { focus: 9.5, aperture: 0.0008, maxblur: 0.005 }, bloom: 0.35 }; });
}
// 8 four million ants
function s8(ctx) {
  const scene = road(ctx, 14); const a = carpet(6000, -14, 14, -14, 9, 0.8, 0.2, 11); scene.add(a); const cr = auto(scene, 0, 0.6, 0); const tag = tagAt(scene, '± 4.000.000', 1.7, '#ffd23c', 0, 5.1, 0); const sub = tagAt(scene, 'semut', 1.1, '#ffffff', 0, 3.9, 0); const c = cam(48);
  return out(scene, c, (t) => { a.update(t); a.count = Math.floor(lerp(900, 6000, easeOut(range(t, 0, 0.9)))); cr.position.y = 0.25 + 0.05 * Math.sin(t * 7); const p = easeOut(range(t, 0.3, 0.6)); pop(tag, 6.8, 1.7, p); pop(sub, 4.4, 1.1, p);
    const k = easeOut(t / 2); place(c, [lerp(3, 1, k), lerp(5.5, 9, k), lerp(11, 16, k)], [0, 1.7, 0]); return { bloom: 0.35 }; });
}
// x-ray view from above: the space under the car
function topView(ctx) {
  const scene = road(ctx); const m = new THREE.MeshBasicMaterial({ color: 0xffd23c, toneMapped: false }); const edge = (w, d, x, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), m); b.position.set(x, 0.05, z); scene.add(b); };
  edge(3.8, 0.07, 0, 1.05); edge(3.8, 0.07, 0, -1.05); edge(0.07, 2.17, 1.9, 0); edge(0.07, 2.17, -1.9, 0);
  const cr = auto(scene); const mats = new Set(); cr.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.castShadow = false; mats.add(o.material); } });
  return { scene, cr, ghost: (a) => mats.forEach(x => { x.opacity = a; x.depthWrite = a > 0.95; }) };
}
// 9 problem: under the car...
function s9(ctx) {
  const { scene, cr, ghost } = topView(ctx); const c = cam(42); const q = tagAt(scene, 'di bawah mobil', 1.1, '#ffffff', 0, 0.5, -2.4);
  return out(scene, c, (t) => { const k = easeInOut(range(t, 0.2, 1.7)); ghost(lerp(1, 0.14, k)); cr.position.y = 0; q.material.opacity = range(t, 1.0, 1.4);
    place(c, [lerp(4, 0.01, k), lerp(3.5, 13, k), lerp(9, 2.8, k)], [0, lerp(0.8, 0, k), lerp(0, 0.35, k)]); return { bloom: 0.35 }; });
}
// 10 only about a hundred thousand fit
function s10(ctx) {
  const { scene, ghost } = topView(ctx); ghost(0.12); const N = 900; const a = swarm(N, (i, t, r) => ({ x: -1.75 + (i % 38) * 0.095 + (r[0] - 0.5) * 0.04, y: 0, z: -0.93 + Math.floor(i / 38) * 0.08 + (r[1] - 0.5) * 0.04, yaw: (r[2] - 0.5) * 0.6, s: 0.045 }), 10); scene.add(a);
  const tag = tagAt(scene, '± 100.000', 1.15, '#ffd23c', 0, 0.6, -2.2); const full = tagAt(scene, 'PENUH!', 1.0, '#ff6a5a', 0, 0.6, -3.4); const c = cam(42);
  return out(scene, c, (t) => { a.update(t * 0.5); a.count = Math.floor(N * easeOut(range(t, 0, 1.4))); pop(tag, 4.6, 1.15, easeOut(range(t, 1.1, 1.4))); pop(full, 4, 1.0, easeOut(range(t, 1.6, 1.85)));
    place(c, [0.01, lerp(13.5, 12.3, t / 2.6), 2.8], [0, 0, 0.35]); return { bloom: 0.35 }; });
}
// 11 total failure
function s11(ctx) {
  const scene = road(ctx); const a = under(260, undefined, 0.14); scene.add(a); const cr = auto(scene);
  const front = [[-1.4, 2.4, 0.5], [0.3, 2.7, 2.7], [1.9, 2.3, -2.6]].map(([x, z, y]) => { const q = ant(); q.scale.setScalar(0.3); q.position.set(x, 0, z); q.rotation.y = y; scene.add(q); return q; });
  const x = cross(1.5); x.position.set(0, 3.1, 0.5); scene.add(x); const c = cam(44);
  return out(scene, c, (t) => { a.update(t * (1 - 0.8 * range(t, 0.3, 1))); const fl = easeOut(range(t, 0.3, 0.9)); front.forEach((q, i) => { q.mood(-0.9); q.body.position.y = -0.28 * fl; q.body.rotation.z = -0.12 * fl; }); cr.position.y = 0.08 * (1 - easeIn(range(t, 0.1, 0.45)));
    const p = easeOut(range(t, 0.45, 0.7)); x.visible = p > 0; x.scale.setScalar(lerp(2, 1, p)); const s = shake(t, t > 0.45 && t < 1 ? 4 : 0.3, 11); place(c, [0.5 + s[0] * 5, 2.8 + s[1] * 5, lerp(11.5, 10.8, t / 2.3)], [0, 1.2, 0.4]); return { bloom: 0.35 }; });
}
// 12 but wait: the ant has an idea
function s12(ctx) {
  const scene = leafWorld(ctx); const a = ant(); a.rotation.y = -1.05; scene.add(a);
  const bulb = new THREE.Group(); bulb.add(new THREE.Mesh(new THREE.SphereGeometry(0.45, 32, 24), new THREE.MeshStandardMaterial({ color: 0xfff3a0, emissive: 0xffd23c, emissiveIntensity: 2.2 }))); const base = slab(0.34, 0.35, 0.34, 0x9aa3ad, [0, -0.52, 0], 0.07, { metalness: 0.8, roughness: 0.3 }); bulb.add(base); const gl = glowSprite(0xffe680, 3.4); bulb.add(gl); scene.add(bulb); const c = cam(42);
  return out(scene, c, (t) => { const p = easeOut(range(t, 0.9, 1.2)); bulb.visible = p > 0; bulb.scale.setScalar(lerp(2, 1, p)); bulb.position.set(0.8, 3.25 + 0.08 * Math.sin(t * 5), 1.0); gl.material.opacity = 0.65; a.mood(t < 0.9 ? -0.7 : 0.1); a.body.position.y = -0.2 * (1 - p) + 0.12 * Math.sin(Math.PI * range(t, 0.9, 1.35));
    const k = easeInOut(t / 2.6); place(c, [lerp(3, 4.5, k), 2.9, lerp(11, 8.6, k)], [0.4, 1.9, 0.4]); return { dof: { focus: 9, aperture: 0.002, maxblur: 0.008 }, bloom: 0.55 }; });
}
// 13 a car has wheels!
function s13(ctx) {
  const scene = road(ctx); auto(scene); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.035, 12, 64), new THREE.MeshBasicMaterial({ color: 0xffd23c, toneMapped: false, depthTest: false, transparent: true })); ring.renderOrder = 12; ring.position.set(1.1, 0.34, 1.0); scene.add(ring);
  const tag = tagAt(scene, 'RODA!', 0.55, '#ffd23c', 1.1, 1.75, 1.1); const c = cam(40);
  return out(scene, c, (t) => { const p = easeOut(range(t, 0.45, 0.75)); ring.visible = p > 0; ring.scale.setScalar(lerp(1.9, 1, p) + 0.04 * Math.sin(t * 12)); pop(tag, 2.2, 0.55, p);
    const k = easeOut(range(t, 0, 0.8)); place(c, [lerp(4.5, 2.2, k), lerp(2.2, 1.0, k), lerp(10, 5.6, k)], [lerp(0.3, 1.05, k), lerp(0.8, 0.75, k), 0.5]); return { dof: { focus: 5, aperture: 0.002, maxblur: 0.008 }, bloom: 0.5 }; });
}
function console_(ctx) { const scene = mk(ctx, 3, [-2, 6, 5], 2.4); lab(scene); scene.add(slab(2.2, 0.55, 1.7, 0x2a3038, [0, 0.55, 0], 0.18, { roughness: 0.5 })); return scene; }
function stick(scene, x, z, len, knobR = 0.17) { const g = new THREE.Group(); g.position.set(x, 0.8, z); const m = new THREE.MeshStandardMaterial({ color: 0xd6dce3, metalness: 1, roughness: 0.2 }); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, len, 20), m); s.position.y = len / 2; g.add(s); const k = new THREE.Mesh(new THREE.SphereGeometry(knobR, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0x16181c, roughness: 0.3, clearcoat: 1 })); k.position.y = len + 0.08; g.add(k); const boot = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.25, 24), new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.9 })); boot.position.y = 0.1; g.add(boot); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g; }
// 14 in neutral on a flat road
function s14(ctx) {
  const scene = console_(ctx); const lv = stick(scene, -0.3, 0.1, 0.75); const L = ['P', 'R', 'N', 'D'].map((s, i) => tagAt(scene, s, 0.3, '#ffffff', 0.62, 1.78 - i * 0.24, 0.4));
  const tag = tagAt(scene, 'NETRAL', 0.34, '#ffd23c', 0, 2.3, 0.3); const c = cam(40);
  return out(scene, c, (t) => { const k = easeInOut(range(t, 0.25, 0.8)); lv.rotation.x = lerp(-0.4, 0.02, k); L.forEach((s, i) => { const on = i === 2 && k > 0.8; s.material.color.set(on ? 0xffd23c : 0x8a93a0); s.scale.set((on ? 1.7 : 1.15), (on ? 0.42 : 0.29), 1); }); pop(tag, 1.36, 0.34, easeOut(range(t, 0.8, 1.05)));
    place(c, [lerp(0.8, 0.2, t / 2.35), 2.1, lerp(5.0, 4.5, t / 2.35)], [0.1, 1.38, 0]); return { dof: { focus: 4.5, aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 }; });
}
// 15 the force needed to push it is tiny
function s15(ctx) {
  const scene = road(ctx); const cr = auto(scene, 0.6); const h = man(scene, -1.42, 0, 0.62, Math.PI / 2); const c = cam(44);
  return out(scene, c, (t) => { const x = 0.35 * t + 0.1 * t * t; cr.position.x = 0.6 + x; h.root.position.x = -1.42 + x; const w = t * 6; pose(h, t, { chest: [0.5, 0, 0], head: [-0.4, 0.35, 0], lHip: [-0.45 * Math.max(0, Math.sin(w)) + 0.1, 0, 0.06], rHip: [-0.45 * Math.max(0, -Math.sin(w)) + 0.1, 0, -0.06], lKn: [0.4 * Math.max(0, Math.sin(w)), 0, 0], rKn: [0.4 * Math.max(0, -Math.sin(w)), 0, 0] }); ikArm(h, 'r', V(cr.position.x - 1.72, 0.95, 0.75), V(-1.4 + x, 0.8, 1.6), V(0, 0, 1), 0.405, 0.452); ikArm(h, 'l', V(cr.position.x - 1.72, 0.95, 0.4), V(-1.4 + x, 0.8, -0.5), V(0, 0, 1), 0.405, 0.452); h.setMouth(0.15);
    place(c, [0.2 + x * 0.7, 2.1, 9.4], [-0.2 + x * 0.7, 1.15, 0]); return { bloom: 0.35 }; });
}
function kettle() { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x262a31, metalness: 0.75, roughness: 0.35 }); const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), m); g.add(b); const h = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 14, 40), m); h.position.y = 0.32; g.add(h); const l = label('15 kg', 0.17, '#ffd23c'); l.position.set(0, 0, 0.33); g.add(l); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
// 16 like lifting about fifteen kilograms
function s16(ctx) {
  const scene = road(ctx); auto(scene, 1.8, 0, -2.4); const h = man(scene, 0, 0, 0.8, 0.2); const k = kettle(); scene.add(k); const tag = tagAt(scene, '≈ 15 kg', 0.65, '#ffd23c', 0, 3.1, 0.8); const c = cam(42);
  return out(scene, c, (t) => { const up = easeInOut(range(t, 0.1, 0.9)); pose(h, t, { head: [0, -0.15, 0] }); const y = lerp(0.75, 1.6, up) + 0.03 * Math.sin(t * 5) * up; const p = V(lerp(-0.5, -0.62, up), y, lerp(1.05, 1.25, up)); ikArm(h, 'r', p, V(-1.2, 0.9, 0.4), V(0, 0, 1)); k.position.set(p.x, p.y - 0.32, p.z); h.setMouth(0.25); pop(tag, 2.6, 0.65, easeOut(range(t, 0.8, 1.05)));
    place(c, [lerp(-0.2, 0.3, t / 2.25), 2.2, lerp(8, 7.4, t / 2.25)], [0, 1.6, 0.6]); return { dof: { focus: 7, aperture: 0.001, maxblur: 0.005 }, bloom: 0.4 }; });
}
// 17 working as a team
function s17(ctx) {
  const scene = leafWorld(ctx, 8); const t0 = twig(scene, 4.2); const as = [[2, 1.7], [1.8, -0.1], [2.1, -1.9], [-0.9, 0.8], [-1.0, -1.1]].map(([x, z]) => { const a = ant(); a.position.set(x, 0, z); a.scale.setScalar(0.85); scene.add(a); return a; }); const c = cam(44);
  return out(scene, c, (t) => { const m = -0.45 * easeInOut(range(t, 0.2, 1.85)); as.forEach((a, i) => { a.position.x = [2, 1.8, 2.1, -0.9, -1.0][i] + m; a.walk(-t * 9 + i, 0.55); a.mood(0.9); a.body.rotation.z = 0.07; }); t0.position.x = 4.2 + m;
    place(c, [lerp(5, 3, t / 1.85), lerp(7, 6.2, t / 1.85), 15], [0.4, 0.8, 0]); return { dof: { focus: 16, aperture: 0.0008, maxblur: 0.006 }, bloom: 0.35 }; });
}
// one ant hauling a rope: it faces -x and pulls the load behind it
function hauler(ctx) { const scene = leafWorld(ctx); const a = ant(); a.rotation.y = Math.PI; a.position.x = -1; scene.add(a); const rope = line(V(), V(0, 1, 0), 0.06, 0xf1e2b8); scene.add(rope); return { scene, a, rope }; }
// 18 each weaver ant pulls
function s18(ctx) {
  const { scene, a, rope } = hauler(ctx); const load = slab(1.5, 1.5, 1.5, 0x8a6a48, [3.6, 0.75, 0], 0.4); scene.add(load); const c = cam(42);
  return out(scene, c, (t) => { const m = -0.5 * easeIn(range(t, 0.3, 2.1)); a.position.x = -1 + m; load.position.x = 3.6 + m; a.walk(t * 10, 0.7); a.mood(1); a.body.rotation.z = 0.12; rope.set(V(a.position.x + 1.35, 0.85, 0), V(load.position.x - 0.7, 0.75, 0));
    const s = shake(t, 1.2, 18); place(c, [lerp(-7, -4.5, t / 2.15) + s[0] * 5, 2.8 + s[1] * 5, lerp(15, 14, t / 2.15)], [-0.2, 1.1, 0]); return { dof: { focus: 12, aperture: 0.0015, maxblur: 0.007 }, bloom: 0.35 }; });
}
// 19 more than a hundred times its own weight
function s19(ctx) {
  const { scene, a, rope } = hauler(ctx); a.position.x = -2.1; a.scale.setScalar(0.85); const stack = new THREE.Group(); scene.add(stack); const g = swarm(104, (i) => ({ x: 1.35 + (i % 8) * 0.55, y: 0.1 + Math.floor(i / 8) * 0.34, z: 0, yaw: 0, s: 0.135 }), 19); g.update(0); stack.add(g); stack.add(slab(4.7, 0.12, 0.9, 0x8a6a48, [3.28, 0.03, 0], 0.03)); stack.add(slab(4.7, 4.65, 0.1, 0xf3e9c8, [3.28, 2.38, -0.5], 0.05));
  const tag = tagAt(scene, '100×', 2.2, '#ffd23c', 0.4, 7.35, 0); const sub = tagAt(scene, 'berat tubuhnya', 1.4, '#ffffff', 0.4, 5.6, 0); const c = cam(44);
  return out(scene, c, (t) => { g.count = Math.floor(104 * easeOut(range(t, 0, 1.0))); a.walk(t * 8, 0.6); a.mood(1); a.body.rotation.z = 0.12; rope.set(V(a.position.x + 1.15, 0.72, 0), V(0.95, 0.5, 0)); const p = easeOut(range(t, 0.7, 1.0)); pop(tag, 8.8, 2.2, p); pop(sub, 5.6, 1.4, p);
    const s = shake(t, t > 0.7 && t < 1.2 ? 4 : 0.4, 19); place(c, [lerp(-1.5, 0.5, t / 2.45) + s[0] * 5, 4 + s[1] * 5, lerp(24, 23, t / 2.45)], [0.45, 2.7, 0]); return { bloom: 0.45 }; });
}
// 20 they form a chain
function s20(ctx) {
  const scene = leafWorld(ctx, 9); const as = chain(scene, 4, 3.6, 0); const tag = tagAt(scene, 'RANTAI SEMUT', 1.7, '#ffffff', -0.1, 4.9, 0); const c = cam(46);
  return out(scene, c, (t) => { as.forEach((a, i) => { const p = easeOut(range(t, i * 0.28, 0.5 + i * 0.28)); a.position.x = -i * 2.55 - (1 - p) * 6; a.walk(t * 11 + i, 1 - p + 0.08); a.visible = p > 0; }); tag.material.opacity = range(t, 1.1, 1.4);
    place(c, [lerp(7, 5, t / 1.9), 7.5, 26], [-0.1, 1.3, 0]); return { dof: { focus: 20, aperture: 0.0006, maxblur: 0.005 }, bloom: 0.35 }; });
}
function chainScene(ctx) { const scene = leafWorld(ctx, 9); const as = chain(scene, 3, 2.3, 0); const t0 = twig(scene, 5.0); return { scene, as, t0 }; }
// 21 the front one pulls
function s21(ctx) {
  const { scene, as, t0 } = chainScene(ctx); const ar = arrow(0xffd23c, 2.2); ar.rotation.z = Math.PI / 2; scene.add(ar); const tag = tagAt(scene, 'MENARIK', 1.2, '#ffd23c', 2.0, 4.4, 0); const c = cam(44);
  return out(scene, c, (t) => { as.forEach((a, i) => { a.rotation.y = 0; a.walk(i ? 0 : -t * 12, i ? 0 : 0.8); a.mood(i ? 0.2 : 1); }); const L = 1.4 + 0.25 * Math.sin(t * 9); ar.set(L); ar.position.set(2.4 - L, 3.05, 0.3); t0.position.x = 5.0;
    place(c, [lerp(8, 6.5, t / 1.4), 4.5, lerp(16.5, 15.8, t / 1.4)], [2.1, 1.8, 0]); return { dof: { focus: 13, aperture: 0.001, maxblur: 0.007 }, bloom: 0.4 }; });
}
function anchorIcon() { const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: 0x9fe0ff, toneMapped: false }); const add = (geo, x, y, r = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, 0); o.rotation.z = r; g.add(o); }; add(new THREE.TorusGeometry(0.22, 0.07, 10, 32), 0, 0.75); add(new THREE.BoxGeometry(0.14, 1.1, 0.14), 0, 0); add(new THREE.BoxGeometry(0.7, 0.12, 0.14), 0, 0.32); add(new THREE.TorusGeometry(0.55, 0.08, 10, 40, Math.PI), 0, -0.05, Math.PI); return g; }
// 22 the ones behind hold on like an anchor
function s22(ctx) {
  const { scene, as } = chainScene(ctx); const ic = anchorIcon(); ic.scale.setScalar(1.15); scene.add(ic); const tag = tagAt(scene, 'JANGKAR', 1.3, '#9fe0ff', -2.2, 5.8, 0); const c = cam(44);
  return out(scene, c, (t) => { as.forEach((a, i) => { a.walk(i ? 0 : -t * 12, i ? 0 : 0.7); a.mood(i ? 0.9 : 0.7); a.body.position.y = i ? -0.2 * easeOut(range(t, 0.3, 0.9)) : 0; }); const p = easeOut(range(t, 0.6, 0.9)); ic.visible = p > 0; ic.scale.setScalar(1.15 * lerp(2, 1, p)); ic.position.set(-2.2, 3.7, 0.3); tag.material.opacity = p;
    const k = easeInOut(t / 2.85); place(c, [lerp(5, -6, k), 5.5, lerp(22, 21, k)], [lerp(-0.2, -1.2, k), 2.1, 0]); return { dof: { focus: 18, aperture: 0.0006, maxblur: 0.005 }, bloom: 0.45 }; });
}
// ropes of ant chains pulling the car toward +x
function rig(scene, dx) {
  const cr = auto(scene); const Z = [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5]; const ropes = Z.map(() => { const l = line(V(), V(0, 1, 0), 0.018, 0xf1e2b8); scene.add(l); return l; });
  const a = swarm(Z.length * 26, (i, t, r) => { const k = i % Z.length, j = Math.floor(i / Z.length); return { x: 2.2 + j * 0.21 + dx(t), y: 0, z: Z[k] * (1 + j * 0.025) + (r[0] - 0.5) * 0.05, yaw: 0, s: 0.085 }; }, 23); scene.add(a);
  const extra = carpet(700, -9, 9, -2.9, -1.8, 1.2, 0.11, 24); scene.add(extra);
  return { cr, a, set: (t) => { cr.position.x = dx(t); a.update(t); extra.update(t); ropes.forEach((l, k) => l.set(V(1.75 + dx(t), 0.4, Z[k] * 0.45), V(7.6 + dx(t), 0.09, Z[k] * 1.6))); } };
}
// 23 so by the numbers: ropes are hooked up
function s23(ctx) { const scene = road(ctx); const r = rig(scene, () => 0); const c = cam(44);
  return out(scene, c, (t) => { r.set(t); r.a.count = Math.floor(156 * easeOut(range(t, 0, 1.4))); const k = easeInOut(t / 2.05); place(c, [lerp(9, 8, k), lerp(3, 4.2, k), lerp(9, 10, k)], [2.0, 0.6, 0]); return { bloom: 0.35 }; }); }
// 24 about thirty thousand ants are enough
function s24(ctx) { const scene = road(ctx, 9); const r = rig(scene, () => 0); const tag = tagAt(scene, '± 30.000', 1.5, '#ffd23c', 2.3, 4.3, 0); const sub = tagAt(scene, 'semut', 0.95, '#ffffff', 2.3, 3.3, 0); const c = cam(48);
  return out(scene, c, (t) => { r.set(t); const p = easeOut(range(t, 0.1, 0.4)); pop(tag, 6, 1.5, p); pop(sub, 3.8, 0.95, p); const k = easeInOut(t / 2.35); place(c, [lerp(5, 3.5, k), lerp(7.5, 9, k), lerp(15, 17, k)], [2.3, 1.2, 0]); return { bloom: 0.35 }; }); }
// 25 to make the car... MOVE
function s25(ctx) { const scene = road(ctx); const dx = (t) => 0.9 * Math.max(0, t - 1.4) ** 1.6 + 0.015 * Math.sin(t * 20) * (t > 0.6 && t < 1.4 ? 1 : 0); const r = rig(scene, dx); const dust = smoke(16, 8, { size: 0.5, spread: 2.5, rise: 0.4, life: 1.2, color: 0xd5dbe2, drift: V(-1, 0, 0.3) }); dust.position.set(-1.1, 0.2, 0.9); scene.add(dust); const tag = tagAt(scene, 'BERGERAK!', 0.85, '#ffd23c', 1.0, 2.8, 0.5); const c = cam(44);
  return out(scene, c, (t) => { r.set(t); dust.update(t - 1.45); pop(tag, 3.4, 0.85, easeOut(range(t, 1.5, 1.75))); tag.position.x = 0.8 + dx(t); const s = shake(t, t > 1.45 ? 3 * Math.exp(-(t - 1.45) * 2) + 0.5 : 0.5, 25); place(c, [2.6 + dx(t) * 0.6 + s[0] * 5, 1.6 + s[1] * 5, lerp(10.5, 9.8, t / 2.6)], [0.8 + dx(t) * 0.6, 1.15, 0]); return { bloom: 0.45 }; }); }
function parade(ctx) { const scene = road(ctx, 9); const dx = (t) => 0.7 * t - 1.5; const a = under(380, dx, 0.14); scene.add(a); const r = rig(scene, dx); return { scene, dx, set: (t) => { a.update(t); r.set(t); } }; }
// 26 so can ants steal a car?
function s26(ctx) { const { scene, dx, set } = parade(ctx); const q = tagAt(scene, '?', 1.7, '#ffd23c', 0, 3.5, 0); const c = cam(46);
  return out(scene, c, (t) => { set(t); q.scale.set(6.8, 1.7, 1); q.position.set(dx(t), 3.3 + 0.12 * Math.sin(t * 4), 0); q.material.opacity = range(t, 1.3, 1.6); const k = easeInOut(t / 3.4); place(c, [lerp(8, 4, k), lerp(5, 3.4, k), lerp(14, 13, k)], [0.9 + dx(t) * 0.5, 1.2, 0]); return { bloom: 0.35 }; }); }
// 27 physically, yes
function s27(ctx) { const { scene, dx, set } = parade(ctx); const v = tick(1.8); scene.add(v); const c = cam(46);
  return out(scene, c, (t) => { set(t + 1.5); const p = easeOut(range(t, 1.05, 1.35)); v.visible = p > 0; v.scale.setScalar(lerp(2.2, 1, p)); v.position.set(dx(t + 1.5), 3.4, 0.5); place(c, [dx(t + 1.5) + 4, 2.8, 12.5], [dx(t + 1.5) + 0.3, 1.35, 0]); return { bloom: 0.4 }; }); }
// 28 as long as the owner...
function s28(ctx) { const scene = road(ctx); const h = man(scene, 0, 0, 0.8, 0.1); const dx = (t) => 1.2 + 0.8 * t; const a = under(320, dx, 0.13); a.position.z = -1.9; scene.add(a); const cr = auto(scene, 0, 0.12, -1.9); const c = cam(42);
  return out(scene, c, (t) => { a.update(t); cr.position.x = dx(t); pose(h, t, { lSh: [-0.2, 0, 0.35], rSh: [-2.4, 0, -0.5], rEl: [-1.9, 0, 0], head: [0.05, -0.1, 0.12] }); h.setMouth(0.2); place(c, [lerp(0.2, -0.1, t / 1.35), 2.2, lerp(7.4, 6.9, t / 1.35)], [0.1, 1.45, 0.3]); return { dof: { focus: 6.4, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.35 }; }); }
// 29 ...forgets the handbrake
function s29(ctx) {
  const scene = console_(ctx); const lv = new THREE.Group(); lv.position.set(-0.75, 0.9, 0.2); scene.add(lv); const m = new THREE.MeshStandardMaterial({ color: 0xd6dce3, metalness: 1, roughness: 0.2 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 20), m); rod.rotation.z = Math.PI / 2; rod.position.x = 0.57; lv.add(rod); const grip = slab(0.62, 0.24, 0.24, 0x16181c, [1.12, 0, 0], 0.1); lv.add(grip); const btn = slab(0.13, 0.14, 0.14, 0xe23b34, [1.48, 0, 0], 0.05); lv.add(btn); lv.rotation.z = 0.07;
  const a = ant(); a.scale.setScalar(0.27); scene.add(a); const tag = tagAt(scene, 'REM TANGAN', 0.38, '#ffffff', 0, 2.4, 0.3); const sub = tagAt(scene, 'belum ditarik!', 0.34, '#ff6a5a', 0, 2.06, 0.3); const c = cam(40);
  return out(scene, c, (t) => { a.position.set(0.28, 1.04 + 0.04 * Math.abs(Math.sin(t * 6)), 0.25); a.rotation.y = -1.15; a.mood(0.1); a.walk(t * 6, 0.25); sub.material.opacity = range(t, 0.55, 0.8); const k = easeInOut(t / 1.9); place(c, [lerp(1.2, 0.5, k), 2.2, lerp(5.2, 4.7, k)], [0.1, 1.33, 0]); return { dof: { focus: 4.7, aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24, s25, s26, s27, s28, s29];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
