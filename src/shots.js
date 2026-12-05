import * as THREE from 'three';
import { glowSprite, smoke, sparks } from './props.js';
import { person } from './world.js';
import { label, noGround, setSky, spaceSky, rng } from './space.js';
import { ruler, arrow, cross } from './fall.js';
import { slab } from './whale.js';
import { cat, toba, mountain, bone, galaxy } from './cat.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake, ikArm } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[29.9, 30.25, 30.4, 30.7]];

// =============== helpers ===============
const mk = (ctx, sh = 30, sun = [-14, 26, 20], I = 2.3) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function pose(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [Math.sin(t * 1.8) * 0.014 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); h.root.updateMatrixWorld(true); }
function man(scene, x, y, z, yaw, s = 1.2) { const h = person({ shirt: 0x2fb36a, pants: 0x2c3a5e, scale: s }); h.root.position.set(x, y, z); h.root.rotation.y = yaw; scene.add(h.root); return h; }
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
const pop = (s, w, h, p) => { const k = lerp(1.6, 1, p); s.visible = p > 0; s.scale.set(w * k, h * k, 1); };
function land(ctx, sh = 34, sky = [0x2c6fc0, 0x63aae8, 0xd6eefc]) { const scene = mk(ctx, sh); noGround(scene); setSky(scene, sky[0], sky[1], sky[2], 0x6f9f4c); const lake = toba(scene); return { scene, lake }; }
// the giant cat standing on the far shore, turned toward the camera by yaw
function giant(scene, x, z, s, yaw) { const c = cat(); c.position.set(x, -0.2, z); c.scale.setScalar(s); c.rotation.y = yaw; scene.add(c); return c; }
// close-up world: a patch of shore with water in front
function shore(ctx, sky = [0x2c6fc0, 0x63aae8, 0xd6eefc]) {
  const scene = mk(ctx, 9, [-5, 10, 8]); noGround(scene); setSky(scene, sky[0], sky[1], sky[2], 0x1a7fc4);
  const water = new THREE.Mesh(new THREE.CircleGeometry(120, 64), new THREE.MeshPhysicalMaterial({ color: 0x0f6fb8, roughness: 0.45, clearcoat: 0.25, envMapIntensity: 0.35 })); water.rotation.x = -Math.PI / 2; water.position.y = -0.12; water.receiveShadow = true; scene.add(water);
  scene.add(slab(14, 0.6, 9, 0xd8c48e, [-5.2, -0.3, -0.6], 0.25, { roughness: 1 }));
  const R = rng(41); for (let i = 0; i < 70; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.04 + R() * 0.13, 0), new THREE.MeshStandardMaterial({ color: 0x9a8a6a, roughness: 1, flatShading: true })); p.position.set(-11 + R() * 12.6, 0.02, -4.8 + R() * 8.6); scene.add(p); }
  for (let i = 0; i < 18; i++) { const m = mountain(7 + R() * 5, 5 + R() * 8, 300 + i); m.position.set(-62 + i * 7.4, -0.3, -48 - R() * 12); scene.add(m); }
  return scene;
}
const ripple = (scene, x, z) => { const rs = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.025, 8, 48), new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, toneMapped: false })); r.rotation.x = Math.PI / 2; scene.add(r); return r; }); return (t, a = 1) => rs.forEach((r, i) => { const q = (t * 1.5 + i / 3) % 1; r.position.set(x, -0.08, z); r.scale.setScalar(0.4 + q * 2.4); r.material.opacity = (1 - q) * a; }); };
const lapping = (c, t) => { const q = Math.abs(Math.sin(t * 12)); c.mouth(0.2, 0.25 + 0.75 * q); };
function space(ctx) { const scene = mk(ctx, 10, [-8, 9, 9], 2.5); spaceSky(scene); return scene; }

// =============== shots ===============
// 1 hook: a gigantic cat rises behind the mountains
function s1(ctx) {
  const { scene } = land(ctx); const k = giant(scene, -3, -22, 4.6, -1.35); const c = cam(48);
  return out(scene, c, (t) => { const u = easeOut(range(t, 0, 1.5)); k.position.y = lerp(-17, -1, u); k.wag(t); k.eyes(false); k.mouth(0); k.look(-0.15 + 0.1 * Math.sin(t * 3)); const s = shake(t, 2.5 * (1 - u) + 0.3, 1);
    place(c, [lerp(3, 0, t / 2.05) + s[0] * 14, 11 + s[1] * 14, lerp(52, 47, t / 2.05)], [-1, 6.5, -8]); return { bloom: 0.35 }; });
}
// 2 drink up Lake Toba?!
function s2(ctx) {
  const { scene, lake } = land(ctx); const k = giant(scene, -16.5, 1, 4.0, -0.12); const q = tagAt(scene, '?!', 5, '#ffd23c', -3, 17, 0); const c = cam(48);
  const sp = sparks(120, { speed: 9, spread: 2.4, gravity: -9, life: 1.3, size: 0.28, seed: 22, dir: V(0.4, 1, 0.3), color: [0.7, 0.9, 1] }); scene.add(sp);
  return out(scene, c, (t) => { const d = easeInOut(range(t, 0.1, 0.9)); k.drink(d); k.wag(t); k.mood(0); k.eyes(t > 1.1); lapping(k, t); if (t < 0.8) k.mouth(0.4); lake.drain(0.18 * range(t, 0.9, 2.25)); k.updateMatrixWorld(true); sp.position.copy(k.localToWorld(V(3.6, 0.1, 0.4))); sp.update(t - 0.95); pop(q, 18, 4.6, easeOut(range(t, 1.0, 1.3)));
    place(c, [lerp(-1, -5, t / 2.25), 17, lerp(60, 55, t / 2.25)], [-9.5, 5, 0]); return { bloom: 0.35 }; });
}
// 3 many think it is only a matter of time: a normal cat by the shore, a man chuckles
function s3(ctx) {
  const scene = shore(ctx); const k = giant(scene, -0.7, 0.5, 0.36, -0.55); k.position.y = 0; const h = man(scene, -2.45, 0, -0.1, 0.55); const tag = tagAt(scene, 'soal waktu?', 0.62, '#ffffff', -0.8, 3.75, 0); const c = cam(44);
  return out(scene, c, (t) => { const q = Math.abs(Math.sin(t * 10)) * range(t, 0.2, 0.5); pose(h, t, { chest: [-0.05 + 0.05 * q, 0, 0], head: [0.2 - 0.1 * q, 0.4, 0] }); h.setMouth(0.25 + 0.45 * q); ikArm(h, 'l', V(-1.25, 1.25, 0.65), V(-1.4, 0.8, -0.3), V(0, 0, 1), 0.36, 0.4);
    k.drink(0); k.wag(t); k.look(-0.5, 0.18 * Math.sin(t * 2)); k.mood(0); k.mouth(0.05); pop(tag, 2.48, 0.62, easeOut(range(t, 1.4, 1.7)));
    place(c, [lerp(0.4, 0, t / 3.05), 2.7, lerp(8.8, 8.0, t / 3.05)], [-1.05, 1.5, 0]); return { dof: { focus: 8, aperture: 0.0006, maxblur: 0.005 }, bloom: 0.35 }; });
}
// 4 Lake Toba holds...
function s4(ctx) {
  const { scene } = land(ctx); const tag = tagAt(scene, 'DANAU TOBA', 4.6, '#ffffff', 0, 12, -3); const sub = tagAt(scene, 'Pulau Samosir', 2.4, '#ffd23c', 1, 3.6, -1); const c = cam(48);
  return out(scene, c, (t) => { const k = easeInOut(t / 1.95); pop(tag, 18.4, 4.6, easeOut(range(t, 0.15, 0.45))); sub.material.opacity = range(t, 0.8, 1.1);
    place(c, [lerp(-12, -3, k), lerp(34, 38, k), lerp(44, 41, k)], [0, 2, -2]); return { bloom: 0.3 }; });
}
// 5 about 240 cubic kilometres of water
function s5(ctx) {
  const { scene, lake } = land(ctx); const m = new THREE.MeshPhysicalMaterial({ color: 0x2f9fe8, transparent: true, opacity: 0.72, roughness: 0.08, clearcoat: 1, emissive: 0x0a3a66, emissiveIntensity: 0.5 }); const cube = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), m); scene.add(cube); const edge = new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry), new THREE.LineBasicMaterial({ color: 0xffffff })); cube.add(edge);
  const tag = tagAt(scene, '± 240 km³', 4.2, '#ffd23c', 0, 20.5, 0); const sub = tagAt(scene, 'air', 2.6, '#ffffff', 0, 17.2, 0); const c = cam(48);
  return out(scene, c, (t) => { const k = easeOut(range(t, 0, 1.2)); cube.scale.setScalar(lerp(0.15, 1, k)); cube.position.set(0, lerp(0, 9, k), 0); cube.rotation.y = 0.65 + t * 0.12; lake.drain(0.75 * k); const p = easeOut(range(t, 0.7, 1.0)); pop(tag, 16.8, 4.2, p); pop(sub, 10.4, 2.6, p);
    place(c, [0, lerp(22, 25, t / 2.45), lerp(54, 51, t / 2.45)], [0, 8.5, 0]); return { bloom: 0.4 }; });
}
// 6 an ordinary cat drinking non-stop
function s6(ctx) {
  const scene = shore(ctx); const k = giant(scene, -0.35, 0.3, 0.55, -0.22); k.position.y = 0; const rip = ripple(scene, 1.35, 0.65); const c = cam(40);
  return out(scene, c, (t) => { k.drink(1); k.wag(t, 0.7); k.eyes(t > 1.2); lapping(k, t); rip(t);
    const u = easeInOut(t / 2.25); place(c, [lerp(5.2, 3.2, u), lerp(2.4, 2.0, u), lerp(7.8, 7.2, u)], [0.3, 0.85, 0.2]); return { dof: { focus: 7.4, aperture: 0.0012, maxblur: 0.007 }, bloom: 0.35 }; });
}
// 7 nineteen billion years: days race by while the cat keeps lapping
function s7(ctx) {
  const scene = shore(ctx); const k = giant(scene, -0.6, 0.3, 0.42, -0.4); k.position.y = 0; const rip = ripple(scene, 0.75, 0.75); const sun = glowSprite(0xffe9a0, 6); scene.add(sun);
  const t1 = tagAt(scene, '19 MILIAR', 1.15, '#ffd23c', 0, 4.6, 0); const t2 = tagAt(scene, 'TAHUN', 0.95, '#ffffff', 0, 3.55, 0); const c = cam(46);
  const A = [new THREE.Color(0x63aae8), new THREE.Color(0x0b1230), new THREE.Color(0xf09a60)];
  return out(scene, c, (t) => { const ph = (t * (0.6 + t * 0.35)) % 1; const i = Math.floor(ph * 3), f = ph * 3 - i; const col = A[i].clone().lerp(A[(i + 1) % 3], f); setSky(scene, col.clone().multiplyScalar(0.55).getHex(), col.getHex(), col.clone().lerp(new THREE.Color(0xffffff), 0.4).getHex(), 0x1a7fc4);
    sun.position.set(Math.cos(Math.PI * (1 - ph)) * 7, Math.sin(Math.PI * ph) * 4.5 + 1, -9); k.drink(1); lapping(k, t * 1.8); rip(t * 1.8); k.wag(t * 2); k.eyes(t > 2.2); const p = easeOut(range(t, 1.0, 1.35)); pop(t1, 4.6, 1.15, p); pop(t2, 3.8, 0.95, p);
    place(c, [lerp(1, 0.2, t / 3.45), 2.8, lerp(10.8, 10, t / 3.45)], [0, 2.2, 0]); return { bloom: 0.45 }; });
}
// 8 older than the universe
function s8(ctx) {
  const scene = space(ctx); const gx = galaxy(1400, 3, 6); gx.position.set(-1, 6.2, -8); gx.rotation.x = 1.0; scene.add(gx); const g2 = galaxy(500, 9, 2.6, 0xffc9a0); g2.position.set(4, -2.5, -6); g2.rotation.x = 1.3; scene.add(g2);
  const bar = (x, color) => { const b = slab(1.5, 1, 1.2, color, [x, 0, 0], 0.12, { emissive: color, emissiveIntensity: 0.25 }); scene.add(b); return b; }; const b1 = bar(-1.5, 0x6fa8ff), b2 = bar(1.5, 0xf2902e);
  const a1 = tagAt(scene, '13,8 M', 0.75, '#bfe2ff', -1.5, 0, 1), a2 = tagAt(scene, '19 M', 0.85, '#ffd23c', 1.5, 0, 1); const n1 = tagAt(scene, 'alam semesta', 0.66, '#ffffff', -1.55, 0, 1), n2 = tagAt(scene, 'si kucing', 0.7, '#ffffff', 1.55, 0, 1);
  const k = cat(); k.scale.setScalar(0.34); k.rotation.y = -1.0; scene.add(k); const c = cam(46);
  return out(scene, c, (t) => { gx.rotation.y = t * 0.15; g2.rotation.y = -t * 0.2; const u = easeOut(range(t, 0.1, 0.9)), v = easeOut(range(t, 0.3, 1.5)); const h1 = 0.05 + 3.0 * u, h2 = 0.05 + 4.15 * v; b1.scale.y = h1; b1.position.y = -0.5 + h1 / 2; b2.scale.y = h2; b2.position.y = -0.5 + h2 / 2; a1.position.y = -0.5 + h1 + 0.55; a2.position.y = h2 - 0.5 + 2.0; n1.position.y = a1.position.y + 0.8; n2.position.y = a2.position.y + 0.85; k.position.set(1.35, -0.5 + h2, 0); k.drink(0); k.wag(t * 2); k.eyes(t > 1.4); k.mouth(0.25);
    place(c, [lerp(-1.5, 0, t / 2.3), 2.8, lerp(14.5, 13.6, t / 2.3)], [0, 2.1, 0]); return { bloom: 0.6 }; });
}
// 9 so let's make the cat bigger
function s9(ctx) {
  const scene = shore(ctx); const k = giant(scene, -0.9, -0.4, 0.4, -0.75); k.position.y = 0; const h = man(scene, 1.15, 0, 1.5, -0.45, 1.0); const fl = glowSprite(0xfff2c0, 8); fl.position.set(-0.9, 2, 1.5); scene.add(fl); const ar = arrow(0xffd23c, 1.5); scene.add(ar); const c = cam(48);
  return out(scene, c, (t) => { const u = easeInOut(range(t, 0.7, 2.0)); const s = lerp(0.4, 1.75, u) + 0.07 * Math.sin(u * 20) * (u < 1 ? 1 : 0); k.scale.setScalar(s); k.position.x = lerp(-0.9, -2.2, u); k.position.z = lerp(-0.4, -2.6, u); k.drink(0); k.wag(t); k.look(-0.45); k.eyes(false); k.mouth(0.1);
    fl.material.opacity = Math.max(0, 1 - Math.abs(t - 0.75) * 3) * 0.85; ar.visible = t > 0.8; ar.set(0.4 + 2.4 * u); ar.position.set(2.2, 3 + 2 * u, -1);
    pose(h, t, { neck: [-0.3 * u, 0, 0], head: [-0.25 * u, -0.3, 0], lSh: [-1.9 * u, 0, 0.5], rSh: [-1.9 * u, 0, -0.5], lEl: [-1.1 * u, 0, 0], rEl: [-1.1 * u, 0, 0] }); h.setMouth(0.2 + 0.55 * u);
    const sk = shake(t, u > 0 && u < 1 ? 2.5 : 0.3, 9); place(c, [sk[0] * 5, lerp(2.2, 3.4, u) + sk[1] * 5, lerp(9, 17, u)], [-0.4, lerp(1.5, 3.9, u), -0.6]); return { bloom: 0.55 }; });
}
// 10 so the lake is gone in a single day
function s10(ctx) {
  const { scene, lake } = land(ctx); const k = giant(scene, -16.5, 1, 4.0, -0.12); const tag = tagAt(scene, '1 HARI', 4.4, '#ffd23c', -8, 18, 0); const c = cam(48);
  return out(scene, c, (t) => { k.drink(1); k.wag(t); k.eyes(true); lapping(k, t * 1.4); lake.drain(0.85 * easeInOut(range(t, 0.15, 2.0))); pop(tag, 16.8, 4.2, easeOut(range(t, 0.6, 0.9)));
    place(c, [lerp(-12, -6, t / 2.05), lerp(25, 28, t / 2.05), 56], [-9, 4.5, 0]); return { bloom: 0.35 }; });
}
// 11 it must be about 25 km tall
function s11(ctx) {
  const { scene, lake } = land(ctx, 40, [0x10285c, 0x3f7fd0, 0xcfeafc]); const k = giant(scene, -3, -3, 4.2, -1.05); const r = ruler(0, 18, 0xffd23c, 0.35); r.position.set(10, 0, 3); scene.add(r); const tag = tagAt(scene, '± 25 km', 3.8, '#ffd23c', 7, 22, 4); const c = cam(48);
  return out(scene, c, (t) => { lake.drain(1); k.drink(0); k.wag(t); k.look(-0.2); k.eyes(false); k.mouth(0.12); const u = easeInOut(range(t, 0.3, 1.7)); r.set(u); pop(tag, 15.2, 3.8, easeOut(range(t, 1.4, 1.7)));
    const v = easeInOut(t / 3.15); place(c, [lerp(8, 2, v), lerp(4, 12, v), lerp(50, 56, v)], [0.5, 9.5, -2]); return { bloom: 0.35 }; });
}
// 12 almost three Everests
function s12(ctx) {
  const scene = mk(ctx, 34); noGround(scene); setSky(scene, 0x0c1c48, 0x3a78c8, 0xcfeafc, 0xdfeaf4); const g = new THREE.Mesh(new THREE.CircleGeometry(140, 64), new THREE.MeshStandardMaterial({ color: 0xdbe6f0, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.position.y = -0.3; g.receiveShadow = true; scene.add(g);
  const k = giant(scene, -6.2, -1, 3.4, -0.85); const ms = [0, 1, 2].map(i => { const m = mountain(4.6 - i * 0.5, 5.25, 500 + i, { snow: true }); scene.add(m); return m; }); const tags = [1, 2, 3].map(n => tagAt(scene, `${n}×`, 2.4, '#ffd23c', 8.6, (n - 0.5) * 5, 5)); const name = tagAt(scene, 'EVEREST', 2.5, '#ffffff', 3.6, 18.5, 2); const c = cam(48);
  return out(scene, c, (t) => { k.drink(0); k.wag(t); k.look(-0.45); k.eyes(t > 1.9); k.mouth(0.2);
    ms.forEach((m, i) => { const u = easeIn(range(t, 0.1 + i * 0.45, 0.45 + i * 0.45)); m.visible = t > 0.1 + i * 0.45; m.position.set(3.6, i * 5 + (1 - u) * 9, 0); tags[i].visible = u >= 1; }); name.material.opacity = range(t, 0.4, 0.7);
    let hit = 0; for (let i = 0; i < 3; i++) if (t > 0.45 + i * 0.45) hit = Math.max(hit, Math.exp(-(t - 0.45 - i * 0.45) * 7)); const s = shake(t, 0.3 + 4 * hit, 12); place(c, [s[0] * 14, 9 + s[1] * 14, lerp(50, 47, t / 2.55)], [0.5, 8.8, 0]); return { bloom: 0.35 }; });
}
// 13 but there is a big problem
function s13(ctx) {
  const scene = mk(ctx, 8, [-5, 8, 7], 1.7); noGround(scene); setSky(scene, 0x090a16, 0x22192e, 0x6a3540, 0x150e18); scene.environmentIntensity = 0.55; const k = cat(); k.rotation.y = -1.3; scene.add(k);
  const sign = new THREE.Group(); const tri = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 3), new THREE.MeshStandardMaterial({ color: 0xffc21f, emissive: 0xff9a00, emissiveIntensity: 0.8 })); tri.rotation.x = Math.PI / 2; tri.rotation.y = Math.PI; sign.add(tri); const ex = tagAt(scene, '!', 1.0, '#2a1400', 0, 0, 0); scene.add(sign); const c = cam(42);
  return out(scene, c, (t) => { k.drink(0); k.wag(t * 0.4, 0.4); k.look(-0.22); const w = range(t, 0.7, 1.1); k.eyes(false); k.mood(-w); k.mouth(0.35 * w); const p = easeOut(range(t, 1.5, 1.8)); sign.visible = ex.visible = p > 0; sign.scale.setScalar(0.75 * lerp(2, 1, p)); sign.position.set(0, 5.75, 0.6); ex.position.set(0, 5.62, 1.0); ex.scale.set(3.6, 0.9, 1);
    const u = easeInOut(t / 3.0); place(c, [lerp(2.2, 0.9, u), lerp(2.6, 3.0, u), lerp(17, 14, u)], [0.4, 3.3, 0]); return { dof: { focus: 13, aperture: 0.0006, maxblur: 0.005 }, bloom: 0.5 }; });
}
function weightBlock(text) { const g = new THREE.Group(); g.add(slab(4.2, 2.1, 2.4, 0x2e333d, [0, 0, 0], 0.18, { metalness: 0.7, roughness: 0.35 })); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.14, 12, 40), new THREE.MeshStandardMaterial({ color: 0x2e333d, metalness: 0.7, roughness: 0.35 })); ring.position.y = 1.4; g.add(ring); const l = label(text, 0.95, '#ff6a5a'); l.position.set(0, 0, 1.3); g.add(l); g.userData.l = l; return g; }
function studio(ctx) { const scene = mk(ctx, 9, [-5, 10, 8]); setSky(scene, 0x1a2c4c, 0x2f4d7c, 0x6a8ab8, 0x2a3a52); scene.add(slab(60, 0.4, 60, 0x46587a, [0, -0.21, 0], 0.1, { roughness: 1 })); return scene; }
// 14 its weight goes up a thousand trillion times
function s14(ctx) {
  const scene = studio(ctx); const k = cat(); k.rotation.y = -0.75; scene.add(k); const w = weightBlock('BERAT'); scene.add(w); const t1 = tagAt(scene, '1.000 TRILIUN ×', 1.6, '#ffd23c', 0, 9.5, 0); const c = cam(46);
  return out(scene, c, (t) => { const T = 0.9; const u = easeIn(range(t, 0.25, T)); const sq = range(t, T, T + 0.25); w.visible = t > 0.25; w.position.set(0, lerp(11, 5.45, u) - 0.9 * easeOut(sq), 0); k.flop(0.38 * easeOut(sq)); k.wag(t); k.eyes(false); k.mood(t > T ? -1 : -0.3); k.mouth(t > T ? 0.8 : 0.15); k.look(-0.5); pop(t1, 6.4, 1.6, easeOut(range(t, 1.2, 1.5)));
    const s = shake(t, t > T ? 6 * Math.exp(-(t - T) * 3.5) + 0.3 : 0.3, 14); place(c, [lerp(2, 1, t / 2.75) + s[0] * 5, 4.6 + s[1] * 5, lerp(20, 18.5, t / 2.75)], [0, 4.4, 0]); return { bloom: 0.4 }; });
}
// 15 the bones only get ten billion times stronger
function s15(ctx) {
  const scene = studio(ctx); const b = bone(); b.scale.setScalar(1.35); scene.add(b); const w = weightBlock('BERAT'); scene.add(w); const t0 = tagAt(scene, 'kekuatan tulang', 0.95, '#ffffff', 0, 10.2, 0.5); const t1 = tagAt(scene, '10 MILIAR ×', 1.5, '#9fe0ff', 0, 9.0, 0.5); const t2 = tagAt(scene, '1.000 TRILIUN ×', 1.4, '#ff6a5a', 0, 7.2, 0.5);
  const cr = Array.from({ length: 7 }, (_, i) => { const m = slab(0.06, 0.42, 0.03, 0x2a1a12, [((i % 2) - 0.5) * 0.2, 0.9 - i * 0.28, 0.32], 0.01); m.rotation.z = (i % 2 ? 0.7 : -0.7); scene.add(m); return m; }); const c = cam(46);
  return out(scene, c, (t) => { const u = easeIn(range(t, 1.0, 1.7)); w.position.set(0, lerp(10.5, 4.2, u), 0); w.visible = t > 1.0; const press = easeOut(range(t, 1.7, 3.4)); const sy = 1.35 * (1 - 0.1 * press); b.scale.set(1.35, sy, 1.35); b.position.set(Math.sin(t * 40) * 0.05 * press, 1.32 * sy, 0); w.position.y -= 0.25 * press; w.rotation.z = Math.sin(t * 17) * 0.03 * press;
    cr.forEach((m, i) => { m.visible = t > 1.85 + i * 0.22; m.position.y = 2.75 - i * 0.28; }); t0.material.opacity = t1.material.opacity = range(t, 0.2, 0.5); t2.material.opacity = range(t, 1.5, 1.8);
    const s = shake(t, t > 1.7 && t < 2.3 ? 5 : 0.3 + press, 15); place(c, [lerp(-2, 0, t / 3.75) + s[0] * 5, 4.2 + s[1] * 5, lerp(19, 17.5, t / 3.75)], [0, 4.2, 0]); return { bloom: 0.4 }; });
}
// 16 the moment it stands up...
function s16(ctx) {
  const { scene, lake } = land(ctx, 40); const k = giant(scene, -2, -3, 4.2, -1.05); const c = cam(48);
  return out(scene, c, (t) => { lake.drain(1); const up = easeInOut(range(t, 0, 0.8)); k.flop(0.5 * (1 - up)); if (t > 0.75) k.wobble(t, range(t, 0.75, 1.6)); k.wag(t); k.look(-0.2); k.eyes(false); k.mood(-range(t, 0.8, 1.1)); k.mouth(0.1 + 0.5 * range(t, 1.0, 1.5)); const s = shake(t, 0.3 + 3 * range(t, 0.8, 1.7), 16);
    place(c, [lerp(5, 3, t / 1.75) + s[0] * 14, 8 + s[1] * 14, lerp(54, 49, t / 1.75)], [0, 8.2, -2]); return { bloom: 0.35 }; });
}
// 17 ...it collapses
function s17(ctx) {
  const { scene, lake } = land(ctx, 40); const k = giant(scene, -2, -3, 4.2, -1.05); const dust = smoke(34, 17, { size: 5, spread: 22, rise: 3, life: 2.2, color: 0xd8c8a0 }); dust.position.set(0, 0.6, 5); scene.add(dust); const tag = tagAt(scene, 'AMBRUK!', 4.4, '#ffd23c', 0, 17, 4); const c = cam(48);
  return out(scene, c, (t) => { lake.drain(1); const u = easeIn(range(t, 0.0, 0.32)); k.flop(u + 0.06 * Math.sin(Math.PI * range(t, 0.32, 0.55))); k.wag(t); k.look(-0.2); k.eyes(t > 0.35); k.mood(-1); k.mouth(0.5); dust.update(t - 0.3); pop(tag, 17.6, 4.4, easeOut(range(t, 0.35, 0.55)));
    const s = shake(t, t > 0.3 ? 9 * Math.exp(-(t - 0.3) * 3) + 0.3 : 0.3, 17); place(c, [3 + s[0] * 14, 11 + s[1] * 14, 50], [0, 7, -2]); return { bloom: 0.35 }; });
}
function flat(ctx) { const { scene, lake } = land(ctx, 40, [0x35508a, 0x9a82b4, 0xffbd86]); const k = giant(scene, -3, 0, 4.0, -0.9); k.flop(1); return { scene, lake, k }; }
// 18 so, can a giant cat...
function s18(ctx) {
  const { scene, k } = flat(ctx); const q = tagAt(scene, '?', 6, '#ffd23c', 3, 15, 2); const c = cam(48);
  return out(scene, c, (t) => { k.flop(1); k.wag(t * 0.5, 0.5); k.eyes(false); k.mood(-0.6); k.mouth(0.1); k.look(-0.2, 0.05 * Math.sin(t * 2)); q.scale.set(24, 6, 1); q.position.y = 14.5 + 0.5 * Math.sin(t * 4); q.material.opacity = range(t, 0.6, 0.9);
    const u = easeInOut(t / 2.5); place(c, [lerp(-10, -2, u), lerp(20, 16, u), lerp(52, 45, u)], [0, 5, 0]); return { bloom: 0.4 }; });
}
// 19 ...drink Lake Toba dry?
function s19(ctx) {
  const { scene, k } = flat(ctx); const c = cam(44);
  return out(scene, c, (t) => { k.flop(1); k.wag(t * 0.5, 0.4); k.eyes(false); k.mood(-0.7); k.look(-0.25); k.mouth(0.15, t > 0.4 ? 0.5 + 0.3 * Math.sin(t * 5) : 0); k.updateMatrixWorld(true); const hp = k.head.getWorldPosition(new THREE.Vector3());
    const u = easeInOut(t / 1.4); place(c, [hp.x + lerp(11, 8, u), hp.y + 5, hp.z + lerp(23, 20, u)], [hp.x - 0.5, hp.y + 0.2, hp.z]); return { dof: { focus: 22, aperture: 0.0004, maxblur: 0.004 }, bloom: 0.4 }; });
}
// 20 no.
function s20(ctx) {
  const { scene, k } = flat(ctx); const x = cross(7); x.position.set(0, 15, 3); scene.add(x); const no = tagAt(scene, 'TIDAK.', 4, '#ff6a5a', 0, 21, 3); const c = cam(48);
  return out(scene, c, (t) => { k.flop(1); k.wag(t * 0.3, 0.3); k.eyes(true); k.mood(-0.5); k.mouth(0); const p = easeOut(range(t, 0.1, 0.35)); x.visible = p > 0; x.scale.setScalar(lerp(2, 1, p)); pop(no, 16, 4, p); const s = shake(t, t > 0.3 && t < 0.8 ? 6 : 0.3, 20);
    place(c, [-2 + s[0] * 14, 15 + s[1] * 14, 49], [0, 9, 0]); return { bloom: 0.45 }; });
}
// 21 it cannot even stand: the cat dozes off, the man shrugs
function s21(ctx) {
  const scene = shore(ctx, [0x35508a, 0x9a82b4, 0xffbd86]); const k = giant(scene, -1.6, -1.6, 1.15, -0.8); k.position.y = 0; const h = man(scene, 1.9, 0, 2.6, -0.3, 1.0); const zs = [0, 1, 2].map(i => tagAt(scene, 'z', 0.5 + i * 0.18, '#ffffff', 0, 0, 0)); const c = cam(46);
  return out(scene, c, (t) => { k.flop(1); k.wag(t * 0.6, 0.5); k.eyes(true); k.mood(0); k.mouth(t > 0.2 && t < 1.0 ? Math.sin(Math.PI * range(t, 0.2, 1.0)) : 0); k.look(-0.35);
    k.updateMatrixWorld(true); const hp = k.head.getWorldPosition(new THREE.Vector3()); zs.forEach((z, i) => { const q = (t * 0.55 + i / 3) % 1; z.position.set(hp.x + 0.7 + q * 1.6, hp.y + 1.2 + q * 2.4, hp.z + 0.6); z.material.opacity = t > 0.8 ? Math.sin(Math.PI * q) : 0; });
    const u = easeOut(range(t, 0.5, 1.0)); pose(h, t, { head: [0.05, -0.15, 0.14 * u], lSh: [-0.35 * u, 0, 0.16 + 0.7 * u], rSh: [-0.35 * u, 0, -0.16 - 0.7 * u], lEl: [-0.25 - 1.2 * u, 0, 0], rEl: [-0.25 - 1.2 * u, 0, 0] }); h.setMouth(0.2);
    const v = easeInOut(t / 2.4); place(c, [lerp(1.2, 0.4, v), lerp(2.8, 3.4, v), lerp(11, 13, v)], [-0.2, 2.0, 0]); return { dof: { focus: 11, aperture: 0.0005, maxblur: 0.004 }, bloom: 0.4 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
