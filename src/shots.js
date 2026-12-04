import * as THREE from 'three';
import { car, crate, sparks, smoke, glowSprite, streak } from './props.js';
import { person } from './world.js';
import { helmet, gauge, label, noGround, setSky, lab, rng } from './space.js';
import { box, dummy, mattress, building, street, ruler, arrow, airbag, firefighter, ladderTruck, ladder, filmCamera, stairs, exitSign, cross } from './fall.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake, ikArm } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[5.8, 6.25, 6.45, 6.75]];

// =============== helpers ===============
const mk = (ctx, sh = 5, sun = [-4, 8, 7], I = 2.3) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function pose(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [Math.sin(t * 1.8) * 0.014 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); h.root.updateMatrixWorld(true); }
function who(scene, h, x = 0, z = 0, yaw = 0, y = 0) { h.root.rotation.order = 'YXZ'; h.root.position.set(x, y, z); h.root.rotation.y = yaw; scene.add(h.root); return h; }
const man = (scene, x, z, yaw, y) => who(scene, person({ shirt: 0x2f7fd0, pants: 0x34405e }), x, z, yaw, y);
// dummy lying flat on its back, centred on pivot g
function flatDummy(scene) { const g = new THREE.Group(); const h = dummy(); h.root.rotation.set(-Math.PI / 2, 0, 0); h.root.position.set(0, 0, 0.95); const yawG = new THREE.Group(); yawG.rotation.y = Math.PI / 2; yawG.add(h.root); g.add(yawG); scene.add(g); return { g, h }; }
const FLAIL = (t) => ({ lSh: [-0.5, 0, 1.2 + 0.25 * Math.sin(t * 9)], rSh: [-0.5, 0, -1.2 - 0.25 * Math.sin(t * 9 + 1)], lEl: [-0.5, 0, 0], rEl: [-0.5, 0, 0], lHip: [-0.4 + 0.2 * Math.sin(t * 7), 0, 0.2], rHip: [-0.4 - 0.2 * Math.sin(t * 7), 0, -0.2], lKn: [0.6, 0, 0], rKn: [0.5, 0, 0] });
function rings(scene, n = 3, color = 0xff2a2a) {
  const a = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 72), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false })); scene.add(m); a.push(m); }
  return (pos, camera, t, speed, maxR, amp) => a.forEach((m, i) => { const ph = (((t * speed + i / n) % 1) + 1) % 1; m.position.copy(pos); m.quaternion.copy(camera.quaternion); m.scale.setScalar(0.03 + ph * maxR); m.material.opacity = (1 - ph) * amp; });
}
function vlines(scene, n, w = 4, z = 0) { const R = rng(9); return Array.from({ length: n }, () => { const l = streak(0xffffff); scene.add(l); return { l, o: R(), x: (R() - 0.5) * w, z: z + (R() - 0.5) }; }); }
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
function city(ctx, opts = {}) { const scene = mk(ctx, 22, [-8, 30, 20]); noGround(scene); street(scene); const b = building(opts); scene.add(b); return { scene, b }; }
function yard(ctx, sh = 4) { const scene = mk(ctx, sh); noGround(scene); street(scene); const wall = building({ floors: 4, w: 12 }); wall.position.z = -6; scene.add(wall); return scene; }
// plain test bench for explanations
function bench(ctx) { const scene = mk(ctx, 4, [-2, 6, 5], 2.4); noGround(scene); lab(scene); return scene; }

// =============== shots ===============
// 1 hook: from the mattress on the pavement the camera tilts up to the tenth floor
function s1(ctx) {
  const { scene } = city(ctx, { mark: 10 }); const m = mattress(2.4, 1.7, 0.3); m.position.set(0, 0, 3.2); scene.add(m);
  const d = who(scene, dummy(), 0, 0.45, 0, 27.7); const tag = tagAt(scene, 'lantai 10', 1.3, '#ffd23c', 0, 32.4, 0.5);
  const c = cam(50);
  return out(scene, c, (t) => {
    pose(d, t, { neck: [0.35, 0, 0], head: [0.25, 0, 0] });
    const k = easeInOut(range(t, 0.7, 2.6)); const s = shake(t, 0.8, 1); tag.material.opacity = range(t, 2.0, 2.5);
    place(c, [lerp(2.2, 5, k) + s[0] * 5, lerp(2.6, 25, k) + s[1] * 5, lerp(8.4, 17, k)], [0, lerp(0.8, 27.5, k), 0.5]);
    return { dof: { focus: lerp(5.8, 17, k), aperture: 0.0006, maxblur: 0.004 }, bloom: 0.35 };
  });
}
// 2 a cheerful man shows off the mattress
function s2(ctx) {
  const scene = yard(ctx); const m = mattress(); m.position.set(0.15, 0, 0); scene.add(m); const h = man(scene, -0.55, -1.05, 0.2); const c = cam(40);
  return out(scene, c, (t) => {
    pose(h, t, { head: [0.05, 0.1, 0.07] }); h.setMouth(0.12 + 0.12 * Math.abs(Math.sin(t * 9)));
    ikArm(h, 'l', V(0.15, 1.12 + 0.03 * Math.sin(t * 8), -0.65), V(0.8, 0.9, -1.2), V(0, 0, 1));
    place(c, [lerp(0.9, 0.55, t / 1.84), 1.95, lerp(5.4, 5.0, t / 1.84)], [-0.1, 0.55, -0.4]);
    return { dof: { focus: 4.8, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.35 };
  });
}
// 3 "kan empuk": the dummy bounces on it
function s3(ctx) {
  const scene = yard(ctx); const m = mattress(2.2, 1.6, 0.34); scene.add(m); const d = who(scene, dummy(), 0, 0, 0.35); const c = cam(40);
  return out(scene, c, (t) => {
    const ph = (t * 1.9) % 1; const up = 4 * ph * (1 - ph); const sq = Math.max(0, 1 - Math.min(ph, 1 - ph) * 8);
    m.set(1, 0.55 * sq); d.root.position.y = 0.3 - 0.16 * sq + 0.55 * up;
    pose(d, t, { lSh: [0, 0, 0.5 + 0.9 * up], rSh: [0, 0, -0.5 - 0.9 * up], lKn: [0.5 * sq, 0, 0], rKn: [0.5 * sq, 0, 0], lHip: [-0.25 * sq, 0, 0.07], rHip: [-0.25 * sq, 0, -0.07] });
    place(c, [0.8, 1.8, 6.0], [0, 0.8, 0]);
    return { dof: { focus: 5.4, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.35 };
  });
}
// 4 "tapi empuk saja tidak cukup": a heavy crate slams it flat, red cross
function s4(ctx) {
  const scene = yard(ctx); const m = mattress(2.2, 1.6, 0.34); scene.add(m); const cr = crate(0.8); scene.add(cr);
  const dust = smoke(14, 4, { size: 0.5, rise: 0.3, spread: 2.2, life: 1.4, color: 0xe8e4dc, opacity: 0.6 }); dust.position.set(0, 0.1, 0.5); scene.add(dust);
  const x = cross(0.95); x.position.set(0, 1.75, 0); scene.add(x); const c = cam(40);
  return out(scene, c, (t) => {
    const T = 0.9; const k = range(t, 0.2, T); cr.position.y = t < T ? lerp(3.6, 0.34, k * k) : lerp(0.34, 0.2, easeOut(range(t, T, T + 0.15)));
    const q = easeOut(range(t, T, T + 0.15)); m.set(1 - 0.25 * q, 0.75 * q); dust.update(t - T);
    const p = easeOut(range(t, 1.75, 2.05)); x.visible = p > 0; x.scale.setScalar(lerp(2.2, 1, p));
    const s = shake(t, t > T ? 4 * Math.exp(-(t - T) * 3) : 0.4, 4);
    place(c, [0.6 + s[0] * 3, 2.1 + s[1] * 3, 5.6], [0, 0.45, 0]);
    return { dof: { focus: 5.2, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.4 };
  });
}
// 5 ten floors, about thirty metres
function s5(ctx) {
  const { scene } = city(ctx); const r = ruler(0, 30, 0xffd23c, 0.22); r.position.set(5.6, 0, 0.6); scene.add(r);
  const h = man(scene, 3.4, 2, -0.2); const tag = tagAt(scene, '± 30 m', 2.7, '#ffd23c', 1.0, 33.6, 1);
  const c = cam(52);
  return out(scene, c, (t) => {
    pose(h, t, { neck: [-0.35, 0, 0], head: [-0.2, 0, 0] }); r.set(easeInOut(range(t, 0.3, 2.0))); tag.material.opacity = range(t, 1.6, 2.0);
    const k = easeInOut(t / 2.9); place(c, [lerp(9, 6, k), lerp(11, 13, k), lerp(43, 40, k)], [1, 15.2, 0]);
    return { bloom: 0.35 };
  });
}
// 6 falling past the windows (the dummy)
function s6(ctx) {
  const { scene } = city(ctx); const d = dummy(); const g = new THREE.Group(); d.root.position.y = -0.95; g.add(d.root); scene.add(g);
  const ln = vlines(scene, 18, 5, 2.2); const c = cam(46);
  return out(scene, c, (t) => {
    const y = 27 - 2.2 * t - 1.35 * t * t; g.position.set(0, y, 2.4); g.rotation.set(-0.35 - 0.12 * t, 0.4 + 0.1 * t, 0.18 * Math.sin(t * 2)); pose(d, t, FLAIL(t));
    ln.forEach(({ l, o, x, z }) => { const yy = y - 4 + ((o * 9 + t * 7) % 9); l.set(V(x, yy, z), V(x, yy + 0.25 + 0.5 * range(t, 0, 2.5), z), 0.012, 0.65); });
    const s = shake(t, 1 + t, 6); place(c, [2.2 + s[0] * 3, y + 1.6 + s[1] * 3, 8.6], [0, y + 0.2, 1.5]);
    return { dof: { focus: 6.8, aperture: 0.002, maxblur: 0.008 }, bloom: 0.35 };
  });
}
// 7 nearly 85 km/h
function s7(ctx) {
  const { scene } = city(ctx); const d = dummy(); const g = new THREE.Group(); d.root.position.y = -0.95; g.add(d.root); scene.add(g);
  const ln = vlines(scene, 22, 5, 2.2); const ga = gauge(); ga.scale.setScalar(1.8); scene.add(ga); const c = cam(46);
  return out(scene, c, (t) => {
    const y = 16 - 3.6 * t; g.position.set(0, y, 2.4); g.rotation.set(-0.75, 0.6, 0.15); pose(d, t, FLAIL(t * 1.3));
    ln.forEach(({ l, o, x, z }) => { const yy = y - 4 + ((o * 9 + t * 13) % 9); l.set(V(x, yy, z), V(x, yy + 1.0, z), 0.012, 0.7); });
    ga.set(lerp(40, 85, easeOut(range(t, 0, 1.5)))); ga.position.set(0.1, y + 2.45, 2.4);
    const s = shake(t, 2, 7); place(c, [1.0 + s[0] * 3, y + 1.3 + s[1] * 3, 10], [0, y + 0.75, 2]);
    return { dof: { focus: 8, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.35 };
  });
}
// 8 like a car on an intercity road
function s8(ctx) {
  const scene = mk(ctx, 12); const g = box(200, 0.2, 200, new THREE.MeshStandardMaterial({ color: 0x6fae4f, roughness: 1 }), [0, -0.1, 0]); scene.add(g);
  scene.add(box(200, 0.06, 5, new THREE.MeshStandardMaterial({ color: 0x4a4d54, roughness: 0.95 }), [0, 0.03, 0]));
  for (let i = -30; i < 40; i++) { scene.add(box(1.1, 0.012, 0.12, new THREE.MeshStandardMaterial({ color: 0xf4f1e4 }), [i * 2.4, 0.07, 0])); }
  const R = rng(8); for (let i = 0; i < 40; i++) { const x = -40 + i * 2.7 + R(); const tr = new THREE.Mesh(new THREE.ConeGeometry(0.8 + R() * 0.4, 2.4 + R(), 8), new THREE.MeshStandardMaterial({ color: 0x3f8a48, roughness: 1, flatShading: true })); tr.position.set(x, 1.4, -5 - R() * 7); tr.castShadow = true; scene.add(tr); }
  const cr = car(0xf2b705); scene.add(cr); const ga = gauge(); ga.scale.setScalar(1.9); scene.add(ga); const ln = vlines(scene, 10, 1, 1.2); const c = cam(46);
  return out(scene, c, (t) => {
    const x = -10 + 7 * t; cr.position.set(x, 0.07 + 0.012 * Math.sin(t * 40), 1.1);
    ln.forEach(({ l, o, x: ox }, i) => { const xx = x - 2 - ((t * 9 + o * 4) % 4); const y = 0.4 + (i % 5) * 0.24; l.set(V(xx, y, 1.3), V(xx - 1.3, y, 1.3), 0.012, 0.55); });
    ga.set(85); ga.position.set(x + 0.2, 3.6, 0);
    const s = shake(t, 1.4, 8); place(c, [x + 0.9 + s[0], 1.9 + s[1], 12], [x + 0.2, 1.6, 0]);
    return { dof: { focus: 11, aperture: 0.001, maxblur: 0.004 }, bloom: 0.35 };
  });
}
// 9 "masalahnya": freeze frame just above the pavement
function s9(ctx) {
  const scene = yard(ctx); const d = dummy(); const g = new THREE.Group(); d.root.position.y = -0.95; g.add(d.root); scene.add(g);
  const q = tagAt(scene, 'MASALAHNYA...', 0.34, '#ffd23c', 0, 3.2, 0.5); const c = cam(40);
  return out(scene, c, (t) => {
    const k = easeOut(range(t, 0, 0.45)); g.position.set(0, lerp(3.6, 1.75, k) - 0.03 * t, 0); g.rotation.set(-0.7, 0.55, 0.15); pose(d, 0.4, FLAIL(0.4));
    q.material.opacity = range(t, 0.2, 0.45); const s = shake(t, 0.4, 9);
    place(c, [lerp(1.6, 0.9, t / 1.2) + s[0], 1.9 + s[1], lerp(6.2, 5.4, t / 1.2)], [0, 1.75, 0]);
    return { dof: { focus: 5.6, aperture: 0.003, maxblur: 0.009 }, bloom: 0.35 };
  });
}
// 10 the body has to lose all that speed: downward speed arrow against the ground
function s10(ctx) {
  const scene = yard(ctx); const d = dummy(); const g = new THREE.Group(); d.root.position.y = -0.95; g.add(d.root); scene.add(g);
  const a = arrow(0xff3b30, 1.3); a.rotation.z = Math.PI; scene.add(a); const line = box(3.4, 0.07, 0.07, new THREE.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false }), [0, 0.07, 0.9]); scene.add(line);
  const tag = tagAt(scene, 'harus jadi 0', 0.4, '#ff6a5a', -0.1, 2.72, 0.5); const c = cam(40);
  return out(scene, c, (t) => {
    g.position.set(0, 2.0 - 0.1 * t, 0); g.rotation.set(-0.5, 0.45, 0.12); pose(d, 0.5, FLAIL(0.5));
    a.position.set(1.1, 2.7 - 0.1 * t, 0.2); a.set(0.4 + 1.3 * easeOut(range(t, 0, 0.8)) + 0.05 * Math.sin(t * 14));
    tag.material.opacity = range(t, 0.9, 1.2); line.visible = t > 0.9;
    place(c, [0.5, 2.2, lerp(7.4, 6.8, t / 2.1)], [0.1, 1.0, 0]);
    return { dof: { focus: 6.4, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.4 };
  });
}
// 11 an ordinary mattress is only about 20 cm
function s11(ctx) {
  const scene = bench(ctx); const m = mattress(2.0, 1.4, 0.22); m.position.set(0, 0.75, 0); scene.add(m); scene.add(box(2.4, 0.75, 1.7, new THREE.MeshStandardMaterial({ color: 0x56657a, roughness: 0.8 }), [0, 0.375, 0], 0.05));
  const r = ruler(0.75, 0.97, 0xffd23c, 0.026); r.position.set(1.2, 0, 0.55); scene.add(r); const tag = tagAt(scene, '± 20 cm', 0.24, '#ffd23c', 0.35, 1.5, 0.8); const c = cam(40);
  return out(scene, c, (t) => {
    r.set(easeOut(range(t, 0.9, 1.7))); tag.material.opacity = range(t, 1.5, 1.9);
    const k = easeInOut(t / 4.2); place(c, [lerp(-1.6, 0.9, k), lerp(2.4, 1.9, k), lerp(7.0, 6.2, k)], [0.08, 0.5, 0]);
    return { dof: { focus: 6.2, aperture: 0.002, maxblur: 0.008 }, bloom: 0.4 };
  });
}
// 12 slow motion: it goes flat in an instant
function s12(ctx) {
  const scene = bench(ctx); const m = mattress(2.4, 1.5, 0.26); scene.add(m); const d = flatDummy(scene); const rg = rings(scene, 3);
  const c = cam(38);
  return out(scene, c, (t) => {
    const T = 0.6; const q = easeOut(range(t, T, T + 0.45)); d.g.position.y = t < T ? lerp(1.5, 0.38, range(t, 0, T)) : lerp(0.38, 0.17, q); pose(d.h, 0, { lSh: [-0.5 - 0.3 * q, 0, 0.5], rSh: [-0.5 - 0.3 * q, 0, -0.5], lKn: [0.2, 0, 0], rKn: [0.2, 0, 0] });
    d.g.updateMatrixWorld(true); m.set(1 - 0.72 * q, 0.1 * q);
    const s = shake(t, t > T ? 3 * Math.exp(-(t - T) * 2.5) : 0.3, 12); place(c, [0.5 + s[0] * 2, 0.95 + s[1] * 2, lerp(4.6, 4.0, t / 1.9)], [0, 0.5, 0]);
    rg(V(0, 0.15, 0.8), c, t, 1.3, 1.3, t > T ? 0.8 * Math.exp(-(t - T) * 1.4) : 0);
    return { dof: { focus: 4.1, aperture: 0.003, maxblur: 0.008 }, bloom: 0.5 };
  });
}
// 13 ...and you still hit the ground (dummy, no injury shown)
function s13(ctx) {
  const scene = yard(ctx); const m = mattress(2.4, 1.5, 0.26); scene.add(m); const d = flatDummy(scene);
  const dust = smoke(18, 13, { size: 0.8, rise: 0.5, spread: 3.0, life: 2.2, color: 0xd8d2c6, opacity: 0.65 }); dust.position.set(0, 0.12, 0.4); scene.add(dust);
  const rg = rings(scene, 3); const fl = glowSprite(0xfff0c8, 1); fl.position.set(0, 0.25, 0.9); scene.add(fl); const c = cam(42);
  return out(scene, c, (t) => {
    const T = 0.75; const q = easeOut(range(t, T, T + 0.12)); const reb = Math.sin(Math.PI * range(t, T + 0.1, T + 0.8)) * 0.22;
    d.g.position.y = t < T ? lerp(2.6, 0.3, range(t, 0.15, T)) : 0.14 + reb; d.g.rotation.z = 0.09 * reb * 4;
    pose(d.h, 0, { lSh: [-0.6 - reb * 2, 0, 0.8], rSh: [-0.4, 0, -0.9 - reb], lHip: [-0.3 - reb, 0, 0.15], rHip: [-reb * 2, 0, -0.15], lKn: [0.4, 0, 0], rKn: [0.2, 0, 0] });
    m.set(1 - 0.75 * q, 0.1 * q); const it = t - T; dust.update(it); fl.material.opacity = it > 0 ? Math.exp(-it * 6) * 0.85 : 0; fl.scale.setScalar(1 + 4 * range(it, 0, 0.3));
    const s = shake(t, it > 0 ? 6 * Math.exp(-it * 2.5) : 0.5, 13); place(c, [1.0 + s[0] * 4, 2.5 + s[1] * 4, 5.8], [0, -0.05, 0]);
    rg(V(0, 0.2, 0.9), c, t, 1.1, 1.9, it > 0 ? 0.9 * Math.exp(-it * 1.5) : 0);
    return { dof: { focus: 5.4, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.65 };
  });
}
// two test balls, a thin pad (left) and a deep one (right)
function compare(ctx) {
  const scene = bench(ctx); const steel = new THREE.MeshStandardMaterial({ color: 0xcfd5dd, metalness: 1, roughness: 0.25 });
  const a = mattress(0.8, 0.8, 0.14); a.position.x = -0.62; scene.add(a); const b = airbag(0.85, 0.95, 0.85, 0x2fae62); b.position.x = 0.62; b.vents.forEach(v => { v.visible = false; }); scene.add(b);
  const ball = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 40, 28), steel); m.castShadow = true; scene.add(m); return m; };
  return { scene, a, b, p: ball(), q: ball() };
}
// 14 the secret is the stopping distance
function s14(ctx) {
  const { scene, a, b, p, q } = compare(ctx); const r1 = ruler(0.02, 0.14, 0xff4a3c, 0.022), r2 = ruler(0.02, 0.95, 0x6dff9a, 0.022); r1.position.set(-1.13, 0, 0.4); r2.position.set(1.13, 0, 0.4); scene.add(r1, r2);
  const tag = tagAt(scene, 'jarak berhenti', 0.2, '#ffd23c', 0, 2.05, 0); const c = cam(40);
  return out(scene, c, (t) => {
    const T = 0.9; const k = range(t, 0.15, T); const y = lerp(1.75, 0, k * k);
    p.position.set(-0.62, Math.max(0.31 - 0.1 * range(t, T - 0.04, T + 0.04), y + 0.14), 0); a.set(1 - 0.6 * range(t, T - 0.04, T + 0.04), 0);
    const sink = easeOut(range(t, T - 0.1, T + 1.4)); q.position.set(0.62, t < T - 0.1 ? Math.max(1.12, y + 0.95) : lerp(1.12, 0.52, sink), 0); b.set(1 - 0.08 * sink, t < T - 0.1 ? 0 : 0.5 * sink);
    r1.visible = r2.visible = t > 1.3; r2.set(easeOut(range(t, 1.3, 2.0))); tag.material.opacity = range(t, 1.3, 1.7);
    const s = shake(t, t > T && t < T + 0.4 ? 2 : 0.3, 14); place(c, [s[0], 1.6 + s[1], lerp(5.4, 5.0, t / 2.6)], [0, 0.45, 0]);
    return { dof: { focus: 4.7, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.45 };
  });
}
// 15 longer distance, smaller force: force arrows
function s15(ctx) {
  const { scene, a, b, p, q } = compare(ctx); a.set(0.4, 0); b.set(0.92, 0.4);
  const f1 = arrow(0xff3b30, 1), f2 = arrow(0x35d56a, 0.7); f1.position.set(-0.62, 0.4, 0); f2.position.set(0.62, 0.74, 0); scene.add(f1, f2);
  const t1 = tagAt(scene, 'gaya BESAR', 0.2, '#ff6a5a', -0.62, 2.28, 0), t2 = tagAt(scene, 'gaya kecil', 0.2, '#7dffab', 0.62, 1.5, 0); const rg = rings(scene, 2); const c = cam(40);
  return out(scene, c, (t) => {
    p.position.set(-0.62, 0.21, 0); q.position.set(0.62, 0.57, 0);
    const k = easeOut(range(t, 0.9, 2.2)); f1.set(lerp(0.15, 1.35, k) + 0.04 * Math.sin(t * 16)); f2.set(lerp(0.15, 0.3, k)); t1.material.opacity = t2.material.opacity = range(t, 1.9, 2.4);
    const s = shake(t, 0.4, 15); place(c, [lerp(0.5, -0.2, t / 4.2) + s[0], 1.7 + s[1], lerp(6.0, 5.6, t / 4.2)], [0, 0.6, 0]);
    rg(V(-0.62, 0.2, 0.45), c, t, 1.1, 0.6, 0.75);
    return { dof: { focus: 5.2, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.45 };
  });
}
function filmSet(ctx) {
  const scene = yard(ctx, 6); const bag = airbag(3.0, 1.5, 3.0); scene.add(bag); return { scene, bag };
}
// 16 stunt performers: a performer and the film camera
function s16(ctx) {
  const { scene, bag } = filmSet(ctx); bag.position.set(0.9, 0, -1.4); const h = man(scene, -0.55, 1.1, 0.25); const hm = helmet(); hm.position.set(0, 0.145, 0); h.j.head.add(hm);
  const fc = filmCamera(); fc.position.set(-1.55, 0, 1.5); fc.rotation.y = -0.25; scene.add(fc); const c = cam(42);
  return out(scene, c, (t) => {
    pose(h, t, { head: [0, 0.08, 0.05] }); h.setMouth(0.15);
    ikArm(h, 'l', V(0.15, 1.55 + 0.02 * Math.sin(t * 6), 1.35), V(0.7, 0.9, 0.6), V(0, 0, 1));
    const k = easeInOut(t / 2.3); place(c, [lerp(-1.4, 0.1, k), 2.1, lerp(6.8, 6.4, k)], [-0.3, 0.75, 0]);
    return { dof: { focus: 4.9, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.35 };
  });
}
// 17 the giant air bag inflates
function s17(ctx) {
  const scene = yard(ctx, 8); const bag = airbag(4.2, 2.2, 3.6); scene.add(bag); const h = man(scene, -2.6, 1.9, 0.5);
  const tag = tagAt(scene, 'kantong udara', 0.75, '#ffd23c', 0, 3.8, 0.5); const c = cam(44);
  return out(scene, c, (t) => {
    const k = easeOut(range(t, 0, 1.3)); bag.set(0.15 + 0.85 * k + 0.04 * Math.sin(t * 9) * (1 - k * 0.7), 0); pose(h, t, { neck: [-0.1, 0, 0] }); h.setMouth(0.4 * k); tag.material.opacity = range(t, 0.7, 1.1);
    const s = shake(t, 0.8, 17); place(c, [lerp(2.6, 1.4, t / 2) + s[0], 3.0 + s[1], lerp(8.6, 9.4, t / 2)], [-0.3, 0.9, 0]);
    return { dof: { focus: 8.8, aperture: 0.001, maxblur: 0.004 }, bloom: 0.35 };
  });
}
// 18 air escapes through the vents
function s18(ctx) {
  const scene = yard(ctx, 7); const bag = airbag(3.4, 1.7, 3.0); scene.add(bag); const d = flatDummy(scene);
  const puffs = bag.vents.map((v, i) => { const s = smoke(16, 50 + i, { size: 0.32, rise: 0.25, spread: 0.35, life: 1.3, color: 0xffffff, opacity: 0.75, drift: V((i - 1) * 0.25, 0, 1.3) }); scene.add(s); return s; });
  const c = cam(42);
  return out(scene, c, (t) => {
    const T = 0.55; const k = easeOut(range(t, T, 3.0)); d.g.position.y = t < T ? lerp(3.6, 2.0, range(t, 0, T)) : lerp(2.0, 1.45, k); pose(d.h, 0, { lSh: [-0.7, 0, 0.6], rSh: [-0.7, 0, -0.6], lKn: [0.3, 0, 0], rKn: [0.3, 0, 0] });
    bag.set(1 - 0.22 * k, 0.2 * k);
    puffs.forEach((s, i) => { const v = bag.vents[i]; s.position.set(v.position.x, v.position.y, 1.62); s.update(t > T ? ((t - T + i * 0.2) % 1.0) : -1); });
    place(c, [lerp(2.4, 1.7, t / 3.1), 4.3, lerp(8.0, 7.4, t / 3.1)], [0, 0.75, 0]);
    return { dof: { focus: 6.7, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.4 };
  });
}
// 19 slowed little by little: gauge winding down
function s19(ctx) {
  const scene = yard(ctx, 7); const bag = airbag(3.4, 1.7, 3.0); scene.add(bag); const d = flatDummy(scene); const ga = gauge(); ga.scale.setScalar(1.05); ga.position.set(0, 3.2, 0); scene.add(ga); const c = cam(42);
  return out(scene, c, (t) => {
    const k = easeOut(range(t, 0, 2.2)); d.g.position.y = lerp(1.98, 1.42, k); pose(d.h, 0, { lSh: [-0.7, 0, 0.6], rSh: [-0.7, 0, -0.6], lKn: [0.3, 0, 0], rKn: [0.3, 0, 0] });
    bag.set(1 - 0.22 * k, 0.06 + 0.14 * k); ga.set(85 * (1 - range(t, 0, 2.2)));
    place(c, [lerp(0.9, 0.3, t / 2.5), 4.2, 7.8], [0, 1.2, 0]);
    return { dof: { focus: 7.2, aperture: 0.001, maxblur: 0.004 }, bloom: 0.4 };
  });
}
// 20 German standard rescue cushion held ready by firefighters
function s20(ctx) {
  const { scene } = city(ctx); const bag = airbag(3.5, 1.7, 3.5, 0xd93025); bag.position.set(0, 0, 3.4); scene.add(bag);
  const crew = [[-2.65, 4.6, 0.6], [2.6, 4.4, -0.6]].map(([x, z, y]) => who(scene, firefighter(), x, z, y));
  const tr = ladderTruck(); tr.position.set(-6.5, 0, 2); tr.rotation.y = 0.5; scene.add(tr);
  const tag = tagAt(scene, 'standar DIN 14151-3', 1.0, '#ffd23c', 0, 5.0, 3.4); const c = cam(46);
  return out(scene, c, (t) => {
    bag.set(0.55 + 0.45 * easeOut(range(t, 0, 1.4)), 0); crew.forEach((h, i) => { pose(h, t + i, { lSh: [-0.3, 0, 0.2], rSh: [-0.3, 0, -0.2] }); }); tag.material.opacity = range(t, 1.5, 2.0);
    const k = easeInOut(t / 3.6); place(c, [lerp(4.5, 1.5, k), lerp(4.2, 3.7, k), lerp(18, 16.5, k)], [0, 1.2, 2]);
    return { dof: { focus: 11.5, aperture: 0.0008, maxblur: 0.004 }, bloom: 0.35 };
  });
}
function heights(ctx) {
  const o = city(ctx, { mark: 5 }); const bag = airbag(3.5, 1.7, 3.5, 0xd93025); bag.position.set(0, 0, 3); o.scene.add(bag);
  const r = ruler(0, 16, 0x6dff9a, 0.22); r.position.set(5.6, 0, 0.8); o.scene.add(r); return { ...o, r };
}
// 21 only about sixteen metres
function s21(ctx) {
  const { scene, r } = heights(ctx); const tag = tagAt(scene, '± 16 m', 2.3, '#7dffab', 3.0, 19.0, 3); const c = cam(52);
  return out(scene, c, (t) => {
    r.set(easeInOut(range(t, 0.1, 1.2))); tag.material.opacity = range(t, 0.8, 1.1);
    place(c, [lerp(8, 7, t / 2), 9, lerp(37, 34, t / 2)], [1, 10.5, 0]); return { bloom: 0.45 };
  });
}
// 22 about the fifth floor, only half way up
function s22(ctx) {
  const { scene, r } = heights(ctx); const r2 = ruler(0, 30, 0xff4a3c, 0.22); r2.position.set(-5.6, 0, 0.8); scene.add(r2);
  tagAt(scene, 'lantai 5', 2.2, '#7dffab', 4.0, 18.0, 4); const t10 = tagAt(scene, 'lantai 10', 2.2, '#ff6a5a', -3.2, 32.8, 4); const c = cam(52);
  return out(scene, c, (t) => {
    r.set(1); r2.set(easeInOut(range(t, 0.2, 1.2))); t10.material.opacity = range(t, 0.9, 1.2);
    place(c, [lerp(3, 0.5, t / 2), 13, lerp(40, 43, t / 2)], [0, 15.5, 0]); return { bloom: 0.45 };
  });
}
// 23 never rely on a mattress
function s23(ctx) {
  const scene = yard(ctx); const m = mattress(); m.position.set(0.55, 0, 0.1); scene.add(m); const h = man(scene, -0.65, -0.2, 0.25);
  const x = cross(1.0); x.position.set(0.4, 0.95, 0.9); scene.add(x); const c = cam(40);
  return out(scene, c, (t) => {
    pose(h, t, { head: [0, 0.32 * Math.sin(t * 8) * (1 - range(t, 1.8, 2.4)), 0] }); h.setMouth(0.12);
    ikArm(h, 'r', V(-0.95 + 0.12 * Math.sin(t * 8), 1.45, 0.35), V(-1.4, 0.9, 0), V(0, 0, 1));
    const p = easeOut(range(t, 0.9, 1.2)); x.visible = p > 0; x.scale.setScalar(lerp(2.2, 1, p));
    const s = shake(t, t > 1.15 && t < 1.5 ? 2 : 0.3, 23); place(c, [0.35 + s[0], 1.95 + s[1], lerp(6.0, 5.6, t / 2.9)], [-0.05, 0.65, 0]);
    return { dof: { focus: 4.9, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.35 };
  });
}
// 24 in a fire: take the emergency stairs
function s24(ctx) {
  const scene = mk(ctx, 6); noGround(scene); setSky(scene, 0x1c2733, 0x2a3848, 0x3a4a5c, 0x161d27); scene.environmentIntensity = 0.75;
  scene.add(box(30, 0.2, 30, new THREE.MeshStandardMaterial({ color: 0x4a525e, roughness: 1 }), [0, -0.1, 0])); scene.add(box(30, 14, 0.3, new THREE.MeshStandardMaterial({ color: 0x8d97a5, roughness: 1 }), [0, 7, -1.6]));
  const st = stairs(14, 1.8); st.rotation.y = Math.PI; st.position.set(2.5, 0, 0); scene.add(st);
  const sign = exitSign(1.15); sign.position.set(0.15, 3.9, -1.4); scene.add(sign);
  const h = man(scene, 0, 0.2, -Math.PI / 2 + 0.55); const sm1 = smoke(22, 24, { size: 1.1, rise: 0.25, spread: 2.6, life: 6, color: 0x59606a, opacity: 0.45, drift: V(-0.35, 0, 0) }); sm1.position.set(2.2, 3.9, -0.8); scene.add(sm1);
  const glow = new THREE.PointLight(0xff7a30, 14, 12); glow.position.set(3.5, 3.5, 1); scene.add(glow); const c = cam(44);
  return out(scene, c, (t) => {
    const x = 1.25 - 0.62 * t; const step = Math.sin(t * 8.5); const idx = Math.max(0, Math.min(13, Math.floor((2.5 - x + 0.18) / 0.36))); const y = 0.22 * (idx + 1) - 0.22 * (((2.5 - x + 0.18) / 0.36) % 1) * 0;
    h.root.position.set(x, Math.max(0, (2.5 - x) * 0.611 + 0.12), 0.2);
    pose(h, t, { chest: [0.22, 0, 0], lHip: [-0.55 * step, 0, 0.07], rHip: [0.55 * step, 0, -0.07], lKn: [0.35 + 0.35 * Math.max(0, step), 0, 0], rKn: [0.35 + 0.35 * Math.max(0, -step), 0, 0] }); h.setMouth(0.1);
    ikArm(h, 'r', h.j.head.getWorldPosition(new THREE.Vector3()).add(V(-0.1, 0.04, 0.1)), V(x - 0.6, 1.4, 1), V(0, 0, 1));
    sm1.update(t + 2.2); glow.intensity = 12 + 4 * Math.sin(t * 17) * Math.sin(t * 7);
    place(c, [x - 0.9, 2.5, 7.2], [x + 0.15, 1.7, 0]);
    return { dof: { focus: 6.6, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.5 };
  });
}
// 25 or wait for the firefighters at the window
function s25(ctx) {
  const { scene } = city(ctx, { floors: 6 }); const h = who(scene, person({ shirt: 0x2f7fd0, pants: 0x34405e }), 0, 0.5, 0, 8.65);
  const rail = box(1.9, 0.1, 0.1, new THREE.MeshStandardMaterial({ color: 0x3a404a }), [0, 9.75, 0.85]); scene.add(box(1.9, 0.14, 0.9, new THREE.MeshStandardMaterial({ color: 0xbfc4cc }), [0, 8.7, 0.45]), rail); for (let i = 0; i < 8; i++) scene.add(box(0.05, 1.0, 0.05, rail.material, [-0.9 + i * 0.257, 9.25, 0.85]));
  const flag = box(0.55, 0.38, 0.03, new THREE.MeshStandardMaterial({ color: 0xff3b30, roughness: 0.8 })); scene.add(flag);
  const tr = ladderTruck(); tr.position.set(4.2, 0, 4.2); tr.rotation.y = Math.PI - 0.35; scene.add(tr);
  const base = V(3.6, 2.0, 4.0), tip = V(0.75, 9.3, 1.1); const dir = tip.clone().sub(base); const L = dir.length(); const lad = ladder(L, 0.75); lad.position.copy(base); lad.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); scene.add(lad);
  const ff = who(scene, firefighter(), 0, 0, -0.9); const sm1 = smoke(18, 25, { size: 1.4, rise: 0.9, spread: 1.2, life: 5, color: 0x6a7078, opacity: 0.5 }); sm1.position.set(-3, 14.5, 0.4); scene.add(sm1); const c = cam(46);
  return out(scene, c, (t) => {
    pose(h, t, {}); h.setMouth(0.4); const wx = -0.55 + 0.22 * Math.sin(t * 9); ikArm(h, 'r', V(wx, 10.75, 0.8), V(-1.3, 9.6, 0.6), V(0, 0, 1)); flag.position.set(wx - 0.12, 10.98, 0.82); flag.rotation.z = 0.25 * Math.sin(t * 9);
    const k = lerp(0.42, 0.68, t / 2); const p = base.clone().addScaledVector(dir, k); ff.root.position.set(p.x, p.y - 0.35, p.z + 0.35); const s = Math.sin(t * 8); pose(ff, t, { lSh: [-2.1 - 0.3 * s, 0, 0.1], rSh: [-2.1 + 0.3 * s, 0, -0.1], lHip: [-0.5 - 0.4 * s, 0, 0.07], rHip: [-0.5 + 0.4 * s, 0, -0.07], lKn: [0.9, 0, 0], rKn: [0.9, 0, 0] });
    sm1.update(t + 2.5); place(c, [lerp(-1.2, -0.4, t / 2), 8.4, 13.5], [0.9, 8.7, 0]);
    return { dof: { focus: 13, aperture: 0.0007, maxblur: 0.004 }, bloom: 0.35 };
  });
}
// 26 payoff: soft is not the same as safe
function s26(ctx) {
  const { scene } = city(ctx, { mark: 10 }); setSky(scene, 0x2b4f8f, 0x8a7fb0, 0xf2b184, 0x9a7a70); const m = mattress(2.4, 1.7, 0.3); m.position.set(0.7, 0, 5); scene.add(m);
  const d = who(scene, dummy(), -0.75, 5.2, 0.25); const c = cam(44);
  return out(scene, c, (t) => {
    pose(d, t, { head: [0.08, 0.3 * Math.sin(t * 3.4) * (1 - range(t, 1.8, 2.4)), 0], rSh: [-0.2, 0, -0.5], rEl: [-1.2, 0, 0] });
    const k = easeInOut(range(t, 0, 2.88)); place(c, [lerp(0.8, 1.4, k), lerp(2.0, 3.4, k), lerp(11, 15, k)], [0, lerp(-0.15, 2.2, k), 3]);
    return { dof: { focus: lerp(5.2, 9, k), aperture: 0.001, maxblur: 0.005 }, bloom: 0.45 };
  });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24, s25, s26];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
