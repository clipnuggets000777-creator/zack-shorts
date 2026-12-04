import * as THREE from 'three';
import { elephant, sparks, glowSprite } from './props.js';
import { person } from './world.js';
import { label, noGround, setSky, lab, rng, stars } from './space.js';
import { building, ruler, arrow } from './fall.js';
import { whale, balloon, line, cloud, lift, HOOKS, ocean, puffClouds, slab, tick, spout } from './whale.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake, ikArm } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[7.35, 7.75, 7.95, 8.25]];

// =============== helpers ===============
const mk = (ctx, sh = 20, sun = [-10, 30, 22], I = 2.3) => { const s = ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I }); noGround(s); return s; };
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function pose(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [Math.sin(t * 1.8) * 0.014 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); h.root.updateMatrixWorld(true); }
function man(scene, x, y, z, yaw) { const h = person({ shirt: 0xff7a2f, pants: 0x2c3a5e }); h.root.position.set(x, y, z); h.root.rotation.y = yaw; scene.add(h.root); return h; }
const hand = (h, s) => h.j[s + 'El'].getWorldPosition(new THREE.Vector3());
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
function sea(ctx, sh, o) { const scene = mk(ctx, sh); const w = ocean(scene, o); return { scene, w }; }
function dock(scene) { scene.add(slab(7, 0.6, 5, 0xb98a58, [0, 0.55, 0], 0.08)); for (let x = -3; x <= 3; x += 0.7) scene.add(slab(0.04, 0.03, 4.9, 0x80592f, [x, 0.87, 0], 0.01)); for (const x of [-3.2, 3.2]) for (const z of [-2.2, 2.2]) scene.add(slab(0.35, 2, 0.35, 0x6b4a2a, [x, -0.2, z])); return 0.86; }
function beach(scene) { const s = slab(300, 1, 300, 0xe9d3a0, [0, -0.5, 0], 0.2, { roughness: 1 }); scene.add(s); const w = ocean(scene, { y: 0.15, size: 200 }); w.position.z = -128; const R = rng(5); for (let i = 0; i < 90; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 + R() * 0.14, 0), new THREE.MeshStandardMaterial({ color: 0xb9a075, roughness: 1 })); p.position.set((R() - 0.5) * 50, 0.02, (R() - 0.5) * 30); scene.add(p); } return w; }
function bench(ctx) { const scene = mk(ctx, 3, [-2, 6, 5], 2.4); lab(scene); scene.add(slab(2.6, 0.8, 1.4, 0x56657a, [0, 0.4, 0])); return scene; }
// whale hanging under its balloons
function flying(scene, o) { const b = whale(); scene.add(b); const up = lift(scene, HOOKS, o); return { b, up: (x, y, z, t, h = 11) => { b.position.set(x, y, z); b.rotation.z = Math.sin(t * 0.9) * 0.03; b.swim(t, 0.7); up(V(x - 1 + Math.sin(t * 0.8) * 0.4, y + h, z), b); } }; }

// =============== shots ===============
// 1 hook: a man on the dock with a few balloons looks out; the giant shadow rises
function s1(ctx) {
  const { scene, w } = sea(ctx, 6); const top = dock(scene); const h = man(scene, 0, top, 0.4, 0.15);
  const bs = [[-0.35, 2.9, 0xff3b4e], [0.15, 3.15, 0xffe23a], [0.55, 2.8, 0x2f9bff]].map(([x, y, c]) => { const b = balloon(0.27, c); scene.add(b); const l = line(V(), V(0, 1, 0), 0.006); scene.add(l); return { b, l, x, y }; });
  const c = cam(44);
  return out(scene, c, (t) => {
    pose(h, t, { head: [-0.12, 0.1 * Math.sin(t), 0] }); h.setMouth(0.15 + 0.2 * smooth(range(t, 1.2, 2)));
    ikArm(h, 'r', V(-0.38, top + 1.3, 0.75), V(-1, top + 0.8, 0.3), V(0, 0, 1)); const hp = V(-0.36, top + 1.3, 0.78);
    bs.forEach(({ b, l, x, y }, i) => { b.position.set(x + 0.05 * Math.sin(t * 2 + i), y + top - 0.2 + 0.05 * Math.sin(t * 2.6 + i), 0.6); l.set(hp, b.position.clone().add(V(0, -0.34, 0))); });
    w.wave(t, 0.12);
    const k = easeInOut(range(t, 0, 2.7)); place(c, [lerp(0.5, 0.2, k), lerp(2.7, 2.85, k), lerp(6.8, 6.2, k)], [0, 2.35, 0]);
    return { dof: { focus: 6, aperture: 0.0012, maxblur: 0.006 }, bloom: 0.35 };
  });
}
// 2 "a WHALE?!": the camera reveals a blue whale hanging from hundreds of balloons
function s2(ctx) {
  const { scene, w } = sea(ctx, 22); const f = flying(scene); const c = cam(50);
  return out(scene, c, (t) => {
    f.up(0, lerp(5, 7, easeOut(range(t, 0, 2.4))), 0, t); f.b.rotation.y = -0.35; f.up(0, f.b.position.y, 0, t); f.b.lid(0); w.wave(t);
    const p = easeOut(range(t, 0, 0.7)); const s = shake(t, 2.5 * Math.exp(-t * 2.5) + 0.3, 2);
    place(c, [lerp(14, 6, p) + s[0] * 8, 6 + s[1] * 8, lerp(24, 50, p)], [lerp(7, 0, p), lerp(7, 10.5, p), 0]);
    return { bloom: 0.4 };
  });
}
// 3 "many think it is impossible": the man laughs, the whale floats in the sea behind him
function s3(ctx) {
  const { scene, w } = sea(ctx, 8); const top = dock(scene); const h = man(scene, -0.5, top, 0.6, 0.25); const b = whale(); b.scale.setScalar(0.62); b.rotation.y = -0.3; scene.add(b); const c = cam(40);
  return out(scene, c, (t) => {
    pose(h, t, { chest: [-0.08 + 0.05 * Math.abs(Math.sin(t * 11)), 0, 0], head: [-0.12 * Math.abs(Math.sin(t * 11)), 0.15, 0.05] }); h.setMouth(0.3 + 0.5 * Math.abs(Math.sin(t * 11)));
    ikArm(h, 'l', V(0.35, top + 1.35, 0.5), V(0.8, top + 0.8, 0.2), V(0, 0, 1));
    b.position.set(1.5, 0.35 + 0.1 * Math.sin(t * 1.5), -9); b.swim(t, 0.4); b.lid(0.55); w.wave(t, 0.14);
    place(c, [lerp(0.2, -0.1, t / 2.6), 2.7, lerp(6.6, 6.0, t / 2.6)], [0, 2.0, 0]);
    return { dof: { focus: 5.6, aperture: 0.0008, maxblur: 0.005 }, bloom: 0.35 };
  });
}
// 4 "but physics says... YES!": lift off with a splash
function s4(ctx) {
  const { scene, w } = sea(ctx, 26); const f = flying(scene); const sp = spout(160); sp.scale.set(2.2, 0.8, 1.4); scene.add(sp);
  const dr = sparks(130, { speed: 7, spread: 2.2, gravity: -9, life: 1.6, size: 0.22, seed: 4, dir: V(0, 1, 0.3) }); dr.position.set(0, 0.5, 2); scene.add(dr);
  const c = cam(50);
  return out(scene, c, (t) => {
    const k = easeInOut(range(t, 0.3, 3.2)); const y = lerp(0.4, 9.5, k); f.up(0, y, 0, t); f.b.lid(0); w.wave(t, 0.45); sp.position.set(0, 0.3, 1); sp.update(t - 0.7); dr.update(t - 0.7);
    const s = shake(t, t > 0.6 ? 1.6 * Math.exp(-(t - 0.6)) + 0.3 : 0.3, 4); place(c, [9 + s[0] * 10, 5.5 + s[1] * 10, 47], [0, lerp(7, 13, k), 0]);
    return { bloom: 0.45 };
  });
}
// 5 one litre of helium lifts about one gram
function s5(ctx) {
  const scene = bench(ctx); const b = balloon(0.27, 0x2f9bff); scene.add(b);
  const loop = [[0.02, -0.05], [0.02, 0.08], [-0.02, 0.1], [-0.05, 0.07], [-0.05, -0.11], [0, -0.14], [0.06, -0.11], [0.06, 0.1], [0, 0.14], [-0.085, 0.1], [-0.085, -0.06]].map(([x, y]) => V(x, y, 0)); const clip = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, false, 'catmullrom', 0.25), 120, 0.012, 10), new THREE.MeshStandardMaterial({ color: 0xdfe6ee, metalness: 1, roughness: 0.25 })); clip.scale.setScalar(1.15); scene.add(clip); const l = line(V(), V(0, 1, 0), 0.005); scene.add(l);
  const t1 = tagAt(scene, '1 liter helium', 0.17, '#9fe0ff', 0, 2.27, 0), t2 = tagAt(scene, '≈ 1 gram', 0.2, '#ffd23c', 0.4, 1.25, 0.4); const c = cam(40);
  return out(scene, c, (t) => {
    const up = easeInOut(range(t, 1.5, 3.0)); const y = 1.5 + 0.3 * up + 0.015 * Math.sin(t * 3); b.position.set(0, y, 0.2); const cy = 0.93 + 0.28 * up; clip.position.set(0, cy, 0.2); clip.rotation.y = Math.sin(t * 1.4) * 0.5; l.set(V(0, y - 0.33, 0.2), V(0, cy + 0.13, 0.2));
    t2.material.opacity = range(t, 2.0, 2.4);
    place(c, [lerp(0.6, -0.2, t / 3.6), 1.9, lerp(4.4, 3.9, t / 3.6)], [0, 1.25, 0]);
    return { dof: { focus: 3.9, aperture: 0.004, maxblur: 0.008 }, bloom: 0.45 };
  });
}
// 6 one party balloon, 30 cm
function s6(ctx) {
  const scene = bench(ctx); const b = balloon(0.34, 0xff3b4e); scene.add(b); const r = ruler(-0.34, 0.34, 0xffd23c, 0.016); r.rotation.z = Math.PI / 2; scene.add(r);
  const tag = tagAt(scene, '30 cm', 0.2, '#ffd23c', 0, 2.22, 0.3); const l = line(V(0, 0.8, 0.2), V(0, 1.2, 0.2), 0.005); scene.add(l); const c = cam(40);
  return out(scene, c, (t) => {
    const p = easeOut(range(t, 0, 0.8)); b.scale.setScalar(lerp(0.35, 1, p) + 0.02 * Math.sin(t * 14) * (1 - p)); b.position.set(0, 1.5 + 0.015 * Math.sin(t * 3), 0.2); l.set(V(0, 0.8, 0.2), b.position.clone().add(V(0, -0.42 * b.scale.x, 0)));
    r.set(easeOut(range(t, 0.9, 1.6))); r.position.set(0, 1.98, 0.2); tag.material.opacity = range(t, 1.3, 1.6);
    place(c, [lerp(-0.5, 0.2, t / 2.9), 1.85, lerp(4.2, 3.8, t / 2.9)], [0, 1.4, 0]);
    return { dof: { focus: 3.8, aperture: 0.003, maxblur: 0.007 }, bloom: 0.4 };
  });
}
// 7 it only carries about ten grams
function s7(ctx) {
  const scene = bench(ctx); const b = balloon(0.34, 0xff3b4e); scene.add(b); const w = slab(0.2, 0.17, 0.2, 0xd5a021, [0, 0.9, 0.2], 0.04, { metalness: 0.9, roughness: 0.3 }); scene.add(w); const l = line(V(), V(0, 1, 0), 0.005); scene.add(l);
  const tag = tagAt(scene, '≈ 10 gram', 0.23, '#ffd23c', 0, 2.27, 0.2); const c = cam(40);
  return out(scene, c, (t) => {
    const wob = Math.sin(t * 7) * Math.exp(-t * 0.8) * 0.06; const y = 1.62 + wob; b.position.set(0, y, 0.2); w.position.y = 0.9 + Math.max(0, wob + 0.02 * Math.sin(t * 5)); l.set(V(0, y - 0.43, 0.2), w.position.clone().add(V(0, 0.09, 0))); tag.material.opacity = range(t, 0.4, 0.8);
    place(c, [lerp(0.4, 0.1, t / 2.6), 1.75, lerp(4.0, 3.7, t / 2.6)], [0.05, 1.28, 0]);
    return { dof: { focus: 3.7, aperture: 0.003, maxblur: 0.007 }, bloom: 0.4 };
  });
}
// 8 "barely anything": one balloon tied to a beached-calm whale; nothing happens, the man sighs
function s8(ctx) {
  const scene = mk(ctx, 12); const wv = beach(scene); const b = whale(); b.scale.setScalar(0.55); b.position.set(-1.4, 1.45, -4); b.rotation.y = -0.25; scene.add(b);
  const bl = balloon(0.4, 0xff3b4e); scene.add(bl); const l = line(V(), V(0, 1, 0), 0.015); scene.add(l); const h = man(scene, 1.7, 0, 1.2, -0.35); const c = cam(44);
  return out(scene, c, (t) => {
    const sg = smooth(range(t, 0.6, 1.3)); pose(h, t, { chest: [0.16 * sg, 0, 0], head: [0.28 * sg, -0.2, 0], neck: [0.1 * sg, 0, 0] }); h.setMouth(0.1);
    b.lid(0.62); b.updateMatrixWorld(true); const a = b.localToWorld(V(5.5, 2.5, 0)); bl.position.set(a.x + 0.2 * Math.sin(t * 1.7), a.y + 1.9 + 0.07 * Math.sin(t * 2.3), a.z + 0.4); l.set(a, bl.position.clone().add(V(0, -0.5, 0))); wv.wave(t, 0.15);
    place(c, [lerp(1.6, 1.0, t / 2.6), 3.4, lerp(13, 12, t / 2.6)], [0, 1.9, -1]);
    return { dof: { focus: 12, aperture: 0.0005, maxblur: 0.004 }, bloom: 0.35 };
  });
}
function underwater(ctx) {
  const scene = mk(ctx, 22, [-4, 30, 10], 2.2); setSky(scene, 0x62d3ee, 0x1479b0, 0x0a4a7c, 0x041d3a); scene.environmentIntensity = 0.55; scene.fog = new THREE.Fog(0x0c5486, 35, 95);
  const R = rng(44); const bub = Array.from({ length: 110 }, () => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.06 + R() * 0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.45 })); s.position.set((R() - 0.5) * 36, (R() - 0.5) * 30, (R() - 0.5) * 22); scene.add(s); return { s, y: s.position.y }; });
  return { scene, bub: (t) => bub.forEach(({ s, y }) => { s.position.y = ((y + t * 1.6 + 15) % 30) - 15; }) };
}
// 9 the biggest blue whale
function s9(ctx) {
  const { scene, bub } = underwater(ctx); const b = whale(); scene.add(b); const tag = tagAt(scene, 'PAUS BIRU', 2.2, '#ffffff', 0, 9.5, 2); const c = cam(46);
  return out(scene, c, (t) => {
    b.position.set(lerp(-9, 0.5, easeOut(range(t, 0, 2.4))), 0.4 * Math.sin(t), 0); b.rotation.y = -0.65 + 0.08 * t; b.swim(t, 1); b.lid(0.25); bub(t); tag.material.opacity = range(t, 0.7, 1.1);
    place(c, [lerp(13, 9, t / 2.35), 1.5, lerp(31, 29, t / 2.35)], [1.5, 0.8, 0]);
    return { bloom: 0.45 };
  });
}
// 10 about 150 tonnes on a giant scale
function s10(ctx) {
  const scene = mk(ctx, 22); setSky(scene, 0x3c86d8, 0x8cc4f4, 0xdcefff, 0xb8bec8);
  scene.add(slab(200, 1, 200, 0xaab2bd, [0, -0.5, 0], 0.2, { roughness: 1 })); const plat = slab(27, 1.1, 8, 0x3d4755, [0, 1.1, 0], 0.2, { metalness: 0.6, roughness: 0.4 }); scene.add(plat); scene.add(slab(22, 0.6, 6, 0xd64535, [0, 0.3, 0]));
  const b = whale(); scene.add(b);
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 256; const x = cv.getContext('2d'); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const sc = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, toneMapped: false })); sc.scale.set(13.5, 4.5, 1); sc.position.set(0, 11.6, 0); scene.add(sc);
  const draw = (v) => { x.fillStyle = '#0c1626'; x.fillRect(0, 0, 768, 256); x.fillStyle = '#ffd23c'; x.textAlign = 'center'; x.font = '700 150px Cap, sans-serif'; x.fillText(`${Math.round(v)} ton`, 384, 180); tx.needsUpdate = true; };
  const h = man(scene, 7.5, 0, 6.5, -0.5); const c = cam(50);
  return out(scene, c, (t) => {
    const T = 0.5; const d = t < T ? lerp(9, 0, easeIn(range(t, 0, T))) : -0.35 * Math.sin(Math.PI * range(t, T, T + 0.35)); b.position.set(0, 4.45 + d, 0); b.rotation.y = -0.18; plat.position.y = 1.1 + Math.min(0, d) * 0.6; b.lid(t > T && t < T + 0.8 ? 0.05 : 0.45); b.swim(t * 0.5, 0.3);
    draw(150 * easeOut(range(t, T, 2.0))); pose(h, t, { neck: [-0.25, 0, 0], head: [-0.15, 0, 0] }); h.setMouth(t > T ? 0.5 : 0.1);
    const s = shake(t, t > T ? 4 * Math.exp(-(t - T) * 3) + 0.3 : 0.3, 10); place(c, [5 + s[0] * 14, 7.5 + s[1] * 14, lerp(38, 35, t / 3.9)], [0, 4.8, 0]);
    return { bloom: 0.4 };
  });
}
// 11 about twenty-five elephants
function s11(ctx) {
  const scene = mk(ctx, 22); setSky(scene, 0x2c6fc0, 0x5ea6e6, 0x9ccbf0, 0x5d8040); scene.add(slab(300, 1, 300, 0x739c45, [0, -0.5, 0], 0.2, { roughness: 1 }));
  const es = []; for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++) { const e = elephant(); e.rotation.y = -Math.PI / 2 + 0.35; e.position.set((k - 2) * 4.1 + (r % 2) * 0.8, 0, (r - 2) * -5.2); e.blink(0); scene.add(e); es.push(e); }
  const tag = tagAt(scene, '25 gajah', 4.2, '#ffffff', 0, 9.5, -8); const c = cam(46);
  return out(scene, c, (t) => {
    es.forEach((e, i) => { const p = easeOut(range(t, 0.05 + i * 0.065, 0.35 + i * 0.065)); e.visible = p > 0; e.position.y = (1 - p) * 5; e.flap(0.25 * Math.sin(t * 5 + i)); });
    tag.material.opacity = range(t, 1.9, 2.2); const k = easeInOut(t / 3.4);
    place(c, [lerp(5, 1, k), lerp(14, 20, k), lerp(30, 40, k)], [0, -0.8, -3]);
    return { bloom: 0.35 };
  });
}
// 12 so you need... balloons start multiplying
function s12(ctx) {
  const { scene, w } = sea(ctx, 8); const top = dock(scene); const h = man(scene, 0, top, 0.8, 0.1); const cl = cloud(420, 4.5, 2.6, 3, 0.3, 12); cl.position.set(0, 5.1, -1.6); scene.add(cl); const c = cam(46);
  return out(scene, c, (t) => {
    cl.count = Math.max(1, Math.floor(420 * easeIn(range(t, 0.1, 1.8)))); pose(h, t, { neck: [-0.2, 0, 0], head: [-0.15, 0, 0] }); h.setMouth(0.15 + 0.4 * range(t, 0.8, 1.6)); w.wave(t, 0.12);
    place(c, [0.4, 2.9, lerp(7.2, 9.2, easeInOut(t / 2.1))], [0, 3.1, 0]);
    return { dof: { focus: 8, aperture: 0.0006, maxblur: 0.004 }, bloom: 0.4 };
  });
}
// 13 fifteen million balloons
function s13(ctx) {
  const { scene, w } = sea(ctx, 40, { size: 900 }); const cl = cloud(9000, 30, 18, 20, 0.85, 13); cl.position.set(0, 30, 0); scene.add(cl); const b = whale(); b.position.set(0, 4, 0); scene.add(b);
  for (let i = 0; i < 12; i++) scene.add(line(V((i % 4) * 5 - 8, 6, 0), V((i - 5.5) * 3.4, 17, 0), 0.06));
  const tag = tagAt(scene, '± 15.000.000', 10, '#ffd23c', 0, 57, 8); const sub = tagAt(scene, 'balon', 7, '#ffffff', 0, 50.5, 12); const c = cam(52);
  return out(scene, c, (t) => {
    cl.count = Math.floor(lerp(1200, 9000, easeOut(range(t, 0, 1.4)))); const p = easeOut(range(t, 0.5, 0.85)); tag.visible = sub.visible = p > 0; tag.scale.set(40 * lerp(1.4, 1, p), 10 * lerp(1.4, 1, p), 1); w.wave(t, 0.5); b.swim(t); b.lid(0.1);
    const k = easeOut(t / 2.7); const s = shake(t, 0.6, 13); place(c, [lerp(8, 3, k) + s[0] * 20, 18 + s[1] * 20, lerp(75, 102, k)], [0, 28, 0]);
    return { bloom: 0.4 };
  });
}
function giant(ctx, hasWhale = true) {
  const scene = mk(ctx, 70, [-30, 90, 60]); const w = ocean(scene, { size: 900 }); const g = balloon(33, 0xff5a3c); scene.add(g); const b = whale(); if (hasWhale) scene.add(b); const ls = [0, 1, 2, 3].map(() => { const l = line(V(), V(0, 1, 0), 0.18); scene.add(l); return l; });
  return { scene, w, g, b, tie: (y, by) => { g.position.set(0, y, 0); ls.forEach((l, i) => l.set(V(HOOKS[i].x, by + HOOKS[i].y, 0), V(HOOKS[i].x * 0.4, y - 39, 0))); } };
}
// 14 merged into one giant balloon
function s14(ctx) {
  const { scene, w, g, b, tie } = giant(ctx); const cl = cloud(4000, 36, 40, 36, 1.4, 14); scene.add(cl); const fl = glowSprite(0xfff2d0, 60); scene.add(fl); const c = cam(52);
  return out(scene, c, (t) => {
    const k = easeIn(range(t, 0.2, 1.3)); const y = 56; cl.position.set(0, y, 0); cl.scale.setScalar(lerp(1.25, 0.2, k)); cl.visible = t < 1.35; const p = easeOut(range(t, 1.2, 1.8)); g.visible = p > 0; tie(y, 8); g.scale.setScalar(Math.max(0.01, p + 0.08 * Math.sin(Math.PI * range(t, 1.7, 2.1)))); fl.position.set(0, y, 36); fl.material.opacity = Math.max(0, 1 - Math.abs(t - 1.3) * 3.5) * 0.9;
    b.position.set(0, 8, 0); b.swim(t); b.lid(0.1); w.wave(t, 0.6); place(c, [12, 24, lerp(165, 158, t / 2.6)], [0, 44, 0]);
    return { bloom: 0.45 };
  });
}
// 15 at least 66 m across
function s15(ctx) {
  const { scene, w, b, tie } = giant(ctx); const r = ruler(-33, 33, 0xffd23c, 0.7); r.rotation.z = -Math.PI / 2; scene.add(r); const tag = tagAt(scene, '≥ 66 meter', 16, '#ffd23c', 0, 112, 20); const c = cam(52);
  return out(scene, c, (t) => {
    tie(56, 8); b.position.set(0, 8, 0); b.swim(t); b.lid(0.1); w.wave(t, 0.6); const p = easeInOut(range(t, 0.2, 1.4)); r.position.set(0, 101, 0); r.rotation.z = -Math.PI / 2; r.set(p); tag.material.opacity = range(t, 1.0, 1.4); tag.position.set(0, 112, 0);
    place(c, [lerp(-14, 0, t / 3.0), 30, lerp(178, 170, t / 3.0)], [0, 52, 0]);
    return { bloom: 0.4 };
  });
}
// 16 taller than a twenty storey building
function s16(ctx) {
  const scene = mk(ctx, 70, [-30, 90, 60]); scene.add(slab(600, 1, 600, 0xaab0b8, [0, -0.5, 0], 0.2, { roughness: 1 }));
  const bd = building({ floors: 22, w: 9 }); bd.position.set(-26, 0, 0); scene.add(bd); const g = balloon(30, 0xff5a3c); g.position.set(18, 37, -3); scene.add(g);
  const t1 = tagAt(scene, '20+ lantai', 10, '#ffffff', -17, 79, 6); const R = rng(16); for (let i = 0; i < 30; i++) { const x = -75 + i * 5.2; const tr = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + R(), 1), new THREE.MeshStandardMaterial({ color: 0x4a9a4c, flatShading: true })); tr.position.set(x, 2, 9 + R() * 6); scene.add(tr); }
  const c = cam(52);
  return out(scene, c, (t) => {
    g.position.y = 37 + 0.8 * Math.sin(t * 1.6); t1.material.opacity = range(t, 0.6, 1.0);
    const k = easeInOut(t / 3.2); place(c, [lerp(-12, 6, k), lerp(16, 28, k), lerp(132, 148, k)], [-3, 29, 0]);
    return { bloom: 0.4 };
  });
}
// 17 the higher it goes...
function s17(ctx) {
  const scene = mk(ctx, 26); const cl = puffClouds(scene, 16, 17, [-60, 60, -40, 60, -70, -18], 2.2); const f = flying(scene); const c = cam(50);
  return out(scene, c, (t) => {
    f.up(0, 0, 0, t); f.b.lid(0.05); cl.forEach(({ g, y }) => { g.position.y = ((y - t * 22 + 50) % 100) - 50; });
    place(c, [lerp(12, 6, t / 1.9), -3, 48], [0, 6.5, 0]);
    return { bloom: 0.4 };
  });
}
// 18 ...the thinner the air
function s18(ctx) {
  const scene = mk(ctx, 26); setSky(scene, 0x040a22, 0x12306c, 0x78b8f0, 0xcfe6ff); const st = stars(350, 18, 0.28); st.position.y = 25; scene.add(st); const f = flying(scene); puffClouds(scene, 14, 18, [-70, 70, -34, -18, -80, 10], 2.6);
  const tag = tagAt(scene, 'udara menipis', 5, '#bfeaff', 0, 24, 4); const c = cam(50);
  return out(scene, c, (t) => {
    f.up(0, lerp(-2, 1.5, t / 2.1), 0, t); f.b.lid(0.0); tag.material.opacity = range(t, 0.4, 0.8);
    place(c, [-6, 1, lerp(48, 54, t / 2.1)], [0, 8.5, 0]);
    return { bloom: 0.45 };
  });
}
function highBalloons(ctx) {
  const scene = mk(ctx, 8, [-4, 8, 8], 2.5); setSky(scene, 0x050c28, 0x1a4388, 0x8cc6f4, 0xd8ecff); const st = stars(300, 19, 0.28); st.position.y = 28; scene.add(st);
  const P = [[0, 0, 0, 0], [-1.7, 1.5, -1.2, 4], [1.8, 1.2, -1.6, 2], [-1.4, -1.5, -0.6, 3], [1.5, -1.6, -0.4, 5], [0.1, 2.9, -2.6, 1], [-0.2, -3.0, -2, 6]]; const C = [0xff3b4e, 0xffb01f, 0xffe23a, 0x37c96b, 0x2f9bff, 0xa86bff, 0xff6fb5];
  const bs = P.map(([x, y, z, k]) => { const b = balloon(0.9, C[k]); b.position.set(x, y, z); scene.add(b); return { b, x, y, z, c: C[k] }; });
  return { scene, bs };
}
const swell = (bs, t, s) => bs.forEach(({ b, x, y }, i) => { b.position.x = x + 0.08 * Math.sin(t * 2 + i); b.position.y = y + 0.1 * Math.sin(t * 2.4 + i * 2); b.scale.setScalar(s * (1 + 0.015 * Math.sin(t * 30 + i))); });
// 19 the balloons swell
function s19(ctx) { const { scene, bs } = highBalloons(ctx); const c = cam(42);
  return out(scene, c, (t) => { swell(bs, t, lerp(0.7, 1.0, easeOut(range(t, 0.1, 1.1)))); place(c, [0.3, 0, lerp(13.5, 12.6, t / 1.7)], [0, 0, 0]); return { dof: { focus: 12.6, aperture: 0.0008, maxblur: 0.005 }, bloom: 0.4 }; }); }
// 20 ...and swell
function s20(ctx) { const { scene, bs } = highBalloons(ctx); const c = cam(42);
  return out(scene, c, (t) => { swell(bs, t * 1.4, lerp(1.05, 1.4, easeOut(range(t, 0.05, 1.0)))); const s = shake(t, 0.6 + t, 20); place(c, [-0.4 + s[0], s[1], lerp(10.8, 9.6, t / 1.5)], [0, 0, 0]); return { dof: { focus: 10, aperture: 0.001, maxblur: 0.006 }, bloom: 0.45 }; }); }
// 21 then they pop, one by one
function s21(ctx) {
  const { scene, bs } = highBalloons(ctx); const times = [0.7, 1.25, 1.75, 2.2, 2.55, 2.85, 3.05];
  const fx = bs.map(({ x, y, z, c }, i) => { const sp = sparks(60, { speed: 5, spread: 3.2, gravity: -3, life: 0.8, size: 0.17, seed: 60 + i, dir: V(0, 0.2, 0.8) }); sp.position.set(x, y, z); sp.traverse(o => { if (o.material?.color) { o.material = o.material.clone(); o.material.color.set(c); } }); scene.add(sp); const fl = glowSprite(0xffffff, 3); fl.position.set(x, y, z + 1); scene.add(fl); return { sp, fl }; });
  const word = tagAt(scene, 'POP!', 1.2, '#ffd23c', 0, 0, 2); const c = cam(42);
  return out(scene, c, (t) => {
    swell(bs, t * 1.5, 1.3); fx.forEach(({ sp, fl }, i) => { const q = t - times[i]; bs[i].b.visible = q < 0; sp.update(q); fl.material.opacity = q > 0 ? Math.exp(-q * 10) * 0.8 : 0; });
    word.visible = t > 0.7 && t < 1.2; word.position.set(0.7, 1.0, 2);
    let hit = 0; for (const T of times) if (t > T) hit = Math.max(hit, Math.exp(-(t - T) * 6)); const s = shake(t, 0.5 + 5 * hit, 21);
    place(c, [s[0] * 3, s[1] * 3, lerp(12, 13.5, t / 3.4)], [0, 0, 0]); return { bloom: 0.6 };
  });
}
// 22 a whale out of water is in danger: lying on the beach, a worried man
function s22(ctx) {
  const scene = mk(ctx, 14); const wv = beach(scene); const b = whale(); b.scale.setScalar(0.6); b.position.set(-1, 1.55, -3); b.rotation.y = -0.3; scene.add(b); const h = man(scene, 2.2, 0, 3.4, -0.5);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 16), new THREE.MeshStandardMaterial({ color: 0x7fd4ff, roughness: 0.15, emissive: 0x1d6fa0, emissiveIntensity: 0.5 })); drop.scale.y = 1.45; scene.add(drop); const c = cam(44);
  return out(scene, c, (t) => {
    pose(h, t, { head: [0.05, -0.35 + 0.1 * Math.sin(t * 4), 0] }); h.setMouth(0.35); ikArm(h, 'l', h.j.head.getWorldPosition(new THREE.Vector3()).add(V(0.17, 0.05, 0.06)), V(2.9, 1.2, 3.2), V(0, 0, 1));
    b.lid(0.5 + 0.1 * Math.sin(t * 2)); b.swim(t * 0.3, 0.2); const e = h.j.head.getWorldPosition(new THREE.Vector3()); drop.position.set(e.x - 0.3, e.y + 0.25 - ((t * 0.9) % 1) * 0.35, e.z + 0.15); wv.wave(t, 0.18);
    const k = easeInOut(t / 3.3); place(c, [lerp(3.5, 5, k), 3.8, lerp(17, 14.5, k)], [0.8, 1.9, -1]);
    return { dof: { focus: 14, aperture: 0.0005, maxblur: 0.004 }, bloom: 0.35 };
  });
}
// 23 its own weight presses down on its organs: weight arrows (no injury shown)
function s23(ctx) {
  const scene = mk(ctx, 18); const wv = beach(scene); const b = whale(); scene.add(b);
  const as = [-5, 0, 5].map(x => { const a = arrow(0xff3b30, 5); a.rotation.z = Math.PI; scene.add(a); return { a, x }; });
  const tag = tagAt(scene, 'berat sendiri', 2.1, '#ff6a5a', 0, 13.6, 2); const c = cam(48);
  return out(scene, c, (t) => {
    const sq = easeInOut(range(t, 0.7, 2.6)); b.scale.y = 1 - 0.14 * sq; b.position.set(0, 2.55 - 0.3 * sq, 0); b.lid(0.55 + 0.2 * sq); b.swim(t * 0.2, 0.15);
    as.forEach(({ a, x }, i) => { const L = 1.2 + 2.4 * easeOut(range(t, 0.3 + i * 0.2, 1.3 + i * 0.2)); a.set(L); a.position.set(x, 6.3 - 0.4 * sq + L + 0.4 * Math.sin(t * 5 + i) * 0.5, 0); });
    tag.material.opacity = range(t, 1.1, 1.5); wv.wave(t, 0.18);
    place(c, [lerp(-6, 3, t / 3.7), 7.5, lerp(37, 34, t / 3.7)], [0, 5.4, 0]);
    return { bloom: 0.4 };
  });
}
// 24 so, can balloons lift a whale?
function s24(ctx) {
  const { scene, w } = sea(ctx, 26); const f = flying(scene); const q = tagAt(scene, '?', 9, '#ffd23c', 0, 25, 6); q.scale.set(32, 8, 1); const c = cam(50);
  return out(scene, c, (t) => {
    f.up(0, 6 + 0.4 * Math.sin(t * 1.4), 0, t); f.b.lid(0.15); w.wave(t); q.position.set(0, 25.5 + 0.6 * Math.sin(t * 4), 6); q.material.opacity = range(t, 0.7, 1.1);
    place(c, [lerp(-14, -5, t / 3.1), 8, lerp(52, 47, t / 3.1)], [0, 11, 0]);
    return { bloom: 0.4 };
  });
}
// 25 physically, yes: big green tick
function s25(ctx) {
  const { scene, w } = sea(ctx, 26); const f = flying(scene); const v = tick(7); v.position.set(0, 22, 8); scene.add(v); const c = cam(50);
  return out(scene, c, (t) => {
    f.up(0, 5.5 + 0.6 * t, 0, t); f.b.lid(0.3); w.wave(t); const p = easeOut(range(t, 0.5, 0.85)); v.visible = p > 0; v.scale.setScalar(lerp(2.2, 1, p));
    const s = shake(t, t > 0.8 && t < 1.2 ? 2 : 0.3, 25); place(c, [4 + s[0] * 8, 8 + s[1] * 8, 49], [0, 12.5, 0]);
    return { bloom: 0.45 };
  });
}
function sunset(scene) { setSky(scene, 0x34508f, 0x9a82b4, 0xffbd86, 0x2a5578); scene.environmentIntensity = 0.85; }
// 26 but the whale... is lowered back to the water
function s26(ctx) {
  const { scene, w } = sea(ctx, 26); sunset(scene); const f = flying(scene); const c = cam(50);
  return out(scene, c, (t) => {
    f.up(0, lerp(6, 1.6, easeInOut(range(t, 0, 1.75))), 0, t); f.b.lid(0.4); w.wave(t);
    place(c, [10, 7, lerp(48, 44, t / 1.75)], [0, lerp(11, 8, t / 1.75), 0]);
    return { bloom: 0.45 };
  });
}
// 27 ...is far happier in the sea
function s27(ctx) {
  const { scene, w } = sea(ctx, 22); sunset(scene); const b = whale(); scene.add(b); const sp = spout(); scene.add(sp);
  const sun = glowSprite(0xffd9a0, 40); sun.position.set(-30, 8, -70); scene.add(sun); const c = cam(46);
  return out(scene, c, (t) => {
    b.position.set(0.2 * t, 0.55 + 0.25 * Math.sin(t * 1.6), 0); b.rotation.y = -0.75; b.rotation.z = 0.05 * Math.sin(t * 1.3); b.swim(t, 1.2); b.lid(t > 1.9 && t < 2.6 ? 0.95 : 0.5); w.wave(t, 0.4);
    b.updateMatrixWorld(true); sp.position.copy(b.localToWorld(V(6, 2.5, 0))); sp.update(t - 0.5);
    const k = easeInOut(range(t, 0, 3.4)); place(c, [lerp(15, 18, k), lerp(5, 9, k), lerp(25, 34, k)], [1, lerp(2.8, 2.2, k), 0]);
    return { bloom: 0.5 };
  });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24, s25, s26, s27];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
