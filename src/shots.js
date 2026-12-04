import * as THREE from 'three';
import { car, sparks, smoke, glowSprite, streak } from './props.js';
import { person } from './world.js';
import { helmet, rock, tail, stars, setSky, noGround, spaceSky, earth, field, moonGround, plate, lab, gauge, label, rng } from './space.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake, ikArm } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[6.55, 6.95, 7.15, 7.4]];

// =============== helpers ===============
const mk = (ctx, sh = 5, sun = [-3, 7, 6], I = 2.3) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
function hero(scene, { x = 0, z = 0, yaw = 0, hat = true, shirt = 0x2f8f6a, pants = 0x34405e } = {}) {
  const h = person({ shirt, pants }); h.root.position.set(x, 0, z); h.root.rotation.y = yaw; scene.add(h.root);
  if (hat) { const m = helmet(); m.position.set(0, 0.145, -0.002); m.rotation.x = -0.07; h.j.head.add(m); h.hat = m; }
  return h;
}
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function pose(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [Math.sin(t * 1.8) * 0.014 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); h.root.updateMatrixWorld(true); }
const LOOKUP = { neck: [-0.3, 0, 0], head: [-0.22, 0, 0] };
function rings(scene, n = 3, color = 0xff2a2a) {
  const a = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 72), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); scene.add(m); a.push(m); }
  return (pos, camera, t, speed, maxR, amp) => a.forEach((m, i) => { const ph = (((t * speed + i / n) % 1) + 1) % 1; m.position.copy(pos); m.quaternion.copy(camera.quaternion); m.scale.setScalar(0.02 + ph * maxR); m.material.opacity = (1 - ph) * amp; });
}
function speedLines(scene, n, spread = 3) { const R = rng(9); return Array.from({ length: n }, () => { const l = streak(0xffffff); scene.add(l); return { l, o: R(), y: (R() - 0.5) * spread * 2, z: -R() * spread }; }); }
const flash = (scene, p, s = 1, c = 0xfff0c8) => { const f = glowSprite(c, s); f.position.copy(p); f.material.opacity = 0; scene.add(f); return (it, amp = 0.9) => { f.material.opacity = it > 0 ? Math.exp(-it * 6) * amp : 0; f.scale.setScalar(s * (1 + 3 * range(it, 0, 0.35))); }; };
const out = (scene, camera, update) => ({ scene, camera, update });

// =============== shots ===============
// 1 hook: man in a steel helmet looks up at an incoming fiery marble
function s1(ctx) {
  const scene = mk(ctx); field(scene); const h = hero(scene, { yaw: 0.3 });
  const r = rock(0.075, 3, { hot: true }); scene.add(r); const dir = V(-0.7, -0.7, 0.1).normalize(); const tl = tail(30, 0.26, 1.1, dir); scene.add(tl);
  const c = cam(36);
  return out(scene, c, (t) => {
    pose(h, t, LOOKUP); h.setMouth(0.15 + 0.5 * smooth(range(t, 1.2, 2.2)));
    const k = range(t, 0, 3.47); const p = V(lerp(0.72, 0.36, k), lerp(2.55, 2.19, k), 0.45); r.position.copy(p); r.rotation.set(t * 7, t * 5, 0); tl.position.copy(p); tl.update(t);
    const s = shake(t, 0.8, 1);
    place(c, [0.5 + s[0], 1.55 + s[1], lerp(4.3, 3.5, easeInOut(k))], [0.1, 1.75, 0]);
    return { dof: { focus: 3.6, aperture: 0.002, maxblur: 0.006 }, bloom: 0.55 };
  });
}
// 2 "banyak orang mengira bisa": he knocks on the helmet, confident
function s2(ctx) {
  const scene = mk(ctx, 3); field(scene); const h = hero(scene, { yaw: 0.15 }); const rg = rings(scene, 2, 0xffffff);
  const c = cam(30);
  return out(scene, c, (t) => {
    pose(h, t, { head: [0, 0, 0.08] }); h.setMouth(0.12);
    const knock = Math.max(0, Math.sin(t * 11));
    ikArm(h, 'r', V(-0.2 - 0.05 * knock, 1.82 - 0.03 * (1 - knock), 0.14), V(-0.8, 1.2, 0.1), V(0, 0, 1));
    const s = shake(t, 0.5, 2);
    place(c, [0.25 + s[0], 1.7 + s[1], lerp(2.55, 2.3, t / 1.7)], [-0.04, 1.54, 0]);
    rg(V(-0.12, 1.8, 0.2), c, t, 1.75, 0.2, 0.45);
    return { dof: { focus: 2.35, aperture: 0.004, maxblur: 0.008 }, bloom: 0.35 };
  });
}
// 3 "cuma batu kecil": the marble-sized stone held up between his fingers
function s3(ctx) {
  const scene = mk(ctx, 3); field(scene); const h = hero(scene, { x: -0.1, z: -0.35, yaw: 0.1 });
  const r = rock(0.034, 3); scene.add(r); const c = cam(30);
  const tag = label('1,6 cm', 0.05, '#ffd23c'); scene.add(tag);
  return out(scene, c, (t) => {
    pose(h, t, { head: [0.05, 0.12, -0.06] }); h.setMouth(0.12 + 0.08 * Math.sin(t * 12));
    const hp = V(0.1, 1.45, 0.14); ikArm(h, 'l', hp, V(0.7, 1.0, -0.2), V(0, 0, 1));
    r.position.set(0.1, 1.38, 0.2); r.rotation.y = t * 1.4; tag.position.set(0.1, 1.27, 0.25);
    const k = easeInOut(range(t, 0, 2.0)), s = shake(t, 0.4, 3);
    place(c, [0.15 + s[0], 1.58 + s[1], lerp(2.05, 1.65, k)], [0.01, 1.4, 0]);
    return { dof: { focus: lerp(1.85, 1.45, k), aperture: 0.006, maxblur: 0.01 }, bloom: 0.3 };
  });
}
// 4 "Tapi meteor tidak jatuh seperti kerikil": an ordinary pebble bounces off... then it is crossed out
function s4(ctx) {
  const scene = mk(ctx, 3); field(scene); const h = hero(scene, { yaw: 0.25 });
  const r = rock(0.034, 7); r.material.color.set(0xb9b2a4); scene.add(r);
  const x1 = new THREE.Group(); const red = new THREE.MeshBasicMaterial({ color: 0xff2d2d, toneMapped: false, depthTest: false });
  for (const a of [0.78, -0.78]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.02), red); b.rotation.z = a; b.renderOrder = 15; x1.add(b); } x1.position.set(0, 2.18, 0.1); scene.add(x1);
  const c = cam(34);
  return out(scene, c, (t) => {
    pose(h, t, {}); h.setMouth(0.2);
    const T = 1.05; if (t < T) r.position.set(0.04, 1.93 + 0.9 * (1 - (t / T) ** 2), 0.05); else { const q = t - T; r.position.set(0.04 + 0.5 * q, Math.max(0.03, 1.93 + 1.1 * q - 3.5 * q * q), 0.05 + 0.2 * q); }
    r.rotation.set(t * 3, 0, t * 2);
    const p = easeOut(range(t, 2.1, 2.4)); x1.visible = p > 0; x1.scale.setScalar(lerp(2.2, 1, p));
    const s = shake(t, t > 2.1 ? 1.6 : 0.4, 4);
    place(c, [0.3 + s[0], 1.75 + s[1], 3.5], [0, 1.72, 0]);
    return { dof: { focus: 3.4, aperture: 0.002, maxblur: 0.006 }, bloom: 0.35 };
  });
}
// 5 space: the meteoroid at ~20 km/s above Earth
function s5(ctx) {
  const scene = mk(ctx, 4, [-5, 4, 5], 3.0); spaceSky(scene); const e = earth(9); e.position.set(4, -12.5, -9); scene.add(e);
  const r = rock(0.42, 3); scene.add(r); const tl = tail(24, 0.6, 3.4, V(1, -0.18, 0), [0x9fd8ff, 0x4f8cff, 0x27408f]); scene.add(tl);
  const ln = speedLines(scene, 24, 3.2); const tag = label('± 20 km/detik', 0.34, '#ffd23c'); scene.add(tag);
  const c = cam(42);
  return out(scene, c, (t) => {
    const x = lerp(-1.7, 0.15, easeOut(range(t, 0, 1.4))) + 0.07 * t; const p = V(x, 0.3 - 0.04 * t, 0); r.position.copy(p); r.rotation.set(t * 3.1, t * 2.3, t); tl.position.copy(p).add(V(-0.25, 0.03, -0.1)); tl.update(t, 0.8);
    ln.forEach(({ l, o, y, z }) => { const xx = 7 - ((t * 13 + o * 14) % 14); l.set(V(xx, y, z), V(xx + 1.3, y - 0.2, z), 0.006, 0.35); });
    tag.position.set(0, 1.55, 0); tag.material.opacity = smooth(range(t, 1.5, 1.9));
    const s = shake(t, 1.2, 5);
    place(c, [lerp(0.9, 0.2, easeInOut(t / 4.5)) + s[0], 0.5 + s[1], 6.2], [0, 0.25, 0]);
    return { dof: { focus: 6.2, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.6 };
  });
}
function road(scene) {
  field(scene); const a = new THREE.Mesh(new THREE.PlaneGeometry(120, 5), new THREE.MeshStandardMaterial({ color: 0x4a4d54, roughness: 0.95 })); a.rotation.x = -Math.PI / 2; a.position.y = 0.1; a.receiveShadow = true; scene.add(a);
  for (let i = -20; i < 20; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.012, 0.12), new THREE.MeshStandardMaterial({ color: 0xf4f1e4 })); l.position.set(i * 2.4, 0.11, 0); scene.add(l); }
}
// 6 a car at speed
function s6(ctx) {
  const scene = mk(ctx, 12); road(scene); const cr = car(0xd8403a); cr.position.set(-7, 0.1, 1.1); scene.add(cr);
  const g = gauge(); g.scale.setScalar(1.7); scene.add(g); const ln = speedLines(scene, 12, 1.4);
  const c = cam(46);
  return out(scene, c, (t) => {
    const x = -7 + 5.2 * t; cr.position.x = x; cr.position.y = 0.1 + 0.012 * Math.sin(t * 40);
    ln.forEach(({ l, o, y }) => { const xx = x - 2 - ((t * 9 + o * 4) % 4); l.set(V(xx, 0.8 + y * 0.35, 1.2), V(xx - 1.2, 0.8 + y * 0.35, 1.2), 0.012, 0.5); });
    g.set(150 * easeOut(range(t, 0, 1.6))); g.position.set(x + 0.2, 3.5, 0);
    const s = shake(t, 1.4, 6);
    place(c, [x + 0.7 + s[0], 1.7 + s[1], 12], [x + 0.2, 1.5, 0]);
    return { dof: { focus: 9.8, aperture: 0.001, maxblur: 0.004 }, bloom: 0.45 };
  });
}
// 7 the same car hits a concrete wall in slow motion
function s7(ctx) {
  const scene = mk(ctx, 9); road(scene); const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, 4), new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.95 })); wall.position.set(1.8, 1.2, 0); wall.castShadow = wall.receiveShadow = true; scene.add(wall);
  const cr = car(0xd8403a); scene.add(cr); const sp = sparks(90, { speed: 3.2, spread: 1.6, gravity: -5, life: 1.0, size: 0.06, seed: 7, dir: V(-0.7, 0.8, 0.6) }); sp.position.set(1.2, 0.9, 0.7); scene.add(sp);
  const fl = flash(scene, V(1.1, 0.9, 1.1), 1.4); const dust = smoke(14, 7, { size: 0.9, rise: 0.7, spread: 2.0, life: 2.4, color: 0xd8d4cc, opacity: 0.6 }); dust.position.set(1, 0.4, 0.6); scene.add(dust);
  const c = cam(44);
  return out(scene, c, (t) => {
    const T = 0.8; const q = easeOut(range(t, T, T + 0.9)); cr.position.x = lerp(-5.2, -0.52, range(t, 0, T)) + 0.24 * q; cr.position.y = 0.1 + 0.22 * Math.sin(Math.PI * range(t, T, 2.6)); cr.scale.x = 1 - 0.24 * q; cr.rotation.z = -0.16 * Math.sin(Math.PI * range(t, T, 2.6));
    const it = (t - T) * 0.6; sp.update(it); dust.update(it); fl(it);
    const s = shake(t, t > T ? 3 * Math.exp(-(t - T) * 1.8) : 0.5, 7);
    place(c, [-2.2 + s[0], 1.9 + s[1], lerp(9.4, 8.4, t / 3)], [-0.1, 1.2, 0]);
    return { dof: { focus: 8.4, aperture: 0.001, maxblur: 0.004 }, bloom: 0.7 };
  });
}
// 8 all of it into one marble-sized point
function s8(ctx) {
  const scene = mk(ctx, 4, [-5, 4, 5], 2.8); spaceSky(scene); const r = rock(0.24, 3, { hot: true }); scene.add(r);
  const gl = glowSprite(0xff7a20, 1.5); scene.add(gl); const R = rng(88);
  const beams = Array.from({ length: 46 }, () => { const l = streak(R() > 0.5 ? 0xffb040 : 0xff5522); scene.add(l); return { l, d: V(R() - 0.5, R() - 0.5, (R() - 0.5) * 0.5).normalize(), o: R() }; });
  const rg = rings(scene, 4); const c = cam(40);
  return out(scene, c, (t) => {
    r.rotation.set(t, t * 1.7, 0); r.scale.setScalar(1 + 0.05 * Math.sin(t * 25));
    beams.forEach(({ l, d, o }) => { const k = 1 - ((t * 1.1 + o) % 1); const a = 0.28 + k * 2.4; l.set(d.clone().multiplyScalar(a), d.clone().multiplyScalar(a + 0.45 * k + 0.05), 0.008, 0.85 * (1 - k * 0.6)); });
    gl.scale.setScalar(0.9 + 1.0 * smooth(t / 2.9) + 0.08 * Math.sin(t * 20)); gl.material.opacity = 0.55;
    const s = shake(t, 0.5 + t * 0.6, 8);
    place(c, [s[0], s[1], lerp(5.4, 3.9, easeInOut(t / 2.9))], [0, 0, 0]);
    rg(V(0, 0, 0), c, -t, 0.9, 1.7, 0.55);
    return { dof: { focus: 4.5, aperture: 0.001, maxblur: 0.004 }, bloom: 0.75 };
  });
}
// 9 "sekecil kelereng": macro, the glowing stone a hair above the helmet
function s9(ctx) {
  const scene = mk(ctx, 1.5); field(scene); setSky(scene, 0x1d5fb8, 0x4c8fe0, 0x8ab9ec); const h = hero(scene, { yaw: 0.25 });
  const r = rock(0.017, 3, { hot: true }); scene.add(r); const dir = V(-0.35, -0.9, -0.1).normalize(); const tl = tail(22, 0.055, 0.26, dir); scene.add(tl); const rg = rings(scene, 3);
  const c = cam(30);
  return out(scene, c, (t) => {
    pose(h, t, {}); h.setMouth(0.55);
    const k = easeOut(t / 2.0); const p = V(0.03, 1.935, 0.06).addScaledVector(dir, -lerp(0.34, 0.045, k)); r.position.copy(p); r.rotation.set(t * 4, t * 3, 0); tl.position.copy(p); tl.update(t, 0.9);
    const s = shake(t, 0.6, 9);
    place(c, [0.32 + s[0], 1.99 + s[1], 1.55], [0.02, 1.87, 0]);
    rg(V(0.03, 1.935, 0.08), c, t, 1.2, 0.17, 0.8 * smooth(range(t, 0.8, 1.4)));
    return { dof: { focus: 1.52, aperture: 0.012, maxblur: 0.01 }, bloom: 0.65 };
  });
}
function labScene(ctx) {
  const scene = mk(ctx, 4, [-2, 6, 5], 2.4); lab(scene); const p = plate(); p.position.set(0.35, 1.45, 0); p.rotation.y = -Math.PI / 2 + 0.72; scene.add(p);
  return { scene, p };
}
// 10 lab test: a sand grain flies at an aluminium plate
function s10(ctx) {
  const { scene, p } = labScene(ctx); const g = glowSprite(0xfff0c0, 0.09); scene.add(g); const l = streak(0xffd890); scene.add(l);
  const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.6, 32), materials_gun()); gun.rotation.z = Math.PI / 2; gun.position.set(-2.3, 1.45, 0.25); gun.castShadow = true; scene.add(gun);
  const tag = label('butir pasir', 0.15, '#ffd23c'); scene.add(tag);
  const c = cam(42);
  return out(scene, c, (t) => {
    const k = range(t, 0.5, 3.1); const x = lerp(-1.45, 0.2, k), z = lerp(0.25, 0.02, k); g.position.set(x, 1.45, z); g.visible = t > 0.5; l.set(V(Math.max(-1.45, x - 0.6), 1.45, z + 0.08 * k), V(x, 1.45, z), 0.006, t > 0.5 ? 0.8 : 0);
    tag.position.set(x, 1.72, z);
    const s = shake(t, 0.5, 10);
    place(c, [lerp(-0.2, 0.1, t / 3.1) + s[0], 1.75 + s[1], 6.0], [-0.3, 1.3, 0]);
    return { dof: { focus: 6.0, aperture: 0.001, maxblur: 0.004 }, bloom: 0.7 };
  });
}
function materials_gun() { return new THREE.MeshStandardMaterial({ color: 0x8a929e, metalness: 0.9, roughness: 0.35 }); }
// 11 the plate is punched through
function s11(ctx) {
  const { scene, p } = labScene(ctx); const sp = sparks(120, { speed: 2.4, spread: 1.4, gravity: -3, life: 1.2, size: 0.045, seed: 11, dir: V(0.8, 0.2, 0.6) }); sp.position.set(0.35, 1.45, 0.05); scene.add(sp);
  const sp2 = sparks(60, { speed: 1.8, spread: 1.2, gravity: -3, life: 0.8, size: 0.035, seed: 12, dir: V(-0.8, 0.3, 0.5) }); sp2.position.set(0.3, 1.45, 0.05); scene.add(sp2);
  const fl = flash(scene, V(0.35, 1.45, 0.15), 0.6);
  const c = cam(40);
  return out(scene, c, (t) => {
    const T = 0.25; p.set(t > T, 1 - 0.7 * range(t, 1.0, 2.9)); const it = (t - T) * 0.55; sp.update(it); sp2.update(it); fl(it);
    const k = easeInOut(range(t, 0.8, 2.9)), s = shake(t, t > T ? 2.5 * Math.exp(-(t - T) * 2) : 0.4, 11);
    place(c, [lerp(1.0, 1.15, k) + s[0], lerp(1.7, 1.52, k) + s[1], lerp(3.5, 2.05, k)], [0.35, lerp(1.38, 1.44, k), 0]);
    return { dof: { focus: lerp(3.4, 2.0, k), aperture: 0.003, maxblur: 0.008 }, bloom: 0.8 };
  });
}
function moonScene(ctx) {
  const scene = mk(ctx, 6, [-6, 5, 4], 3.2); spaceSky(scene); setSky(scene, 0x010104, 0x02030a, 0x05060d, 0x333338); moonGround(scene);
  const e = earth(2.1); e.position.set(-5.5, 11.5, -24); scene.add(e); return { scene, e };
}
// 12 on the Moon, almost no air
function s12(ctx) {
  const { scene, e } = moonScene(ctx); const h = hero(scene, { yaw: 0.2, shirt: 0xe8e8ee, pants: 0xb9bcc6 });
  const tag = label('hampir tanpa udara', 0.27, '#ffd23c'); scene.add(tag);
  const c = cam(44);
  return out(scene, c, (t) => {
    const up = smooth(range(t, 1.3, 2.2)); pose(h, t, { neck: [-0.28 * up, 0, 0], head: [-0.2 * up, 0.1 * Math.sin(t * 2) * (1 - up), 0] }); h.setMouth(0.1 + 0.3 * up);
    e.userData.ball.rotation.y = 2 + t * 0.03;
    tag.position.set(0, 2.17, 0.5); tag.material.opacity = smooth(range(t, 1.3, 1.7));
    const k = easeInOut(range(t, 0, 3.15)), s = shake(t, 0.4, 12);
    place(c, [lerp(1.3, 0.55, k) + s[0], lerp(1.25, 1.35, k) + s[1], lerp(5.2, 4.2, k)], [0, 1.75, 0]);
    return { dof: { focus: 4.4, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.45 };
  });
}
// 13 the helmet (on a test post, nobody inside) is holed
function s13(ctx) {
  const { scene } = moonScene(ctx); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.0, 20), new THREE.MeshStandardMaterial({ color: 0x6d7078, metalness: 0.7, roughness: 0.4 })); post.position.y = 0.5; post.castShadow = true; scene.add(post);
  const a = helmet(), b = helmet({ hole: true }); const g = new THREE.Group(); g.add(a, b); g.scale.setScalar(2); scene.add(g);
  const r = rock(0.034, 3, { hot: true }); scene.add(r); const dir = V(-0.62, -0.76, -0.2).normalize(); const tl = tail(22, 0.13, 0.9, dir); scene.add(tl);
  const hit = V(0.07, 1.22, 0.18); const sp = sparks(110, { speed: 2.0, spread: 1.6, gravity: -1.4, life: 1.5, size: 0.04, seed: 13, dir: V(0.3, 1, 0.5) }); sp.position.copy(hit); scene.add(sp); const fl = flash(scene, hit, 0.6);
  const c = cam(38);
  return out(scene, c, (t) => {
    const T = 0.7; const k = range(t, 0, T); const p = hit.clone().addScaledVector(dir, -(1 - k) * 2.2); r.position.copy(p); tl.position.copy(p); r.visible = tl.visible = t < T; tl.update(t);
    const q = Math.max(0, t - T); a.visible = t < T; b.visible = t >= T;
    g.position.set(-0.12 * q, 1.0 + 0.34 * q - 0.07 * q * q, -0.05 * q); g.rotation.set(-0.12 * Math.min(1, q * 2), 0, 0.28 * q);
    const it = (t - T) * 0.6; sp.update(it); fl(it);
    const s = shake(t, t > T ? 3 * Math.exp(-(t - T) * 2) : 0.4, 13);
    place(c, [0.45 + s[0], 1.5 + s[1], lerp(2.7, 2.35, t / 2.7)], [-0.02, 1.2, 0]);
    return { dof: { focus: 2.4, aperture: 0.004, maxblur: 0.008 }, bloom: 0.8 };
  });
}
// 14 Earth and its blanket of air
function s14(ctx) {
  const scene = mk(ctx, 4, [-5, 3, 6], 2.8); spaceSky(scene); const e = earth(2.1); scene.add(e); const c = cam(40);
  return out(scene, c, (t) => {
    e.userData.ball.rotation.y = 3.4 + t * 0.16; e.userData.atm.material.uniforms.amp.value = 0.8 + 0.5 * smooth(range(t, 0.6, 1.5));
    place(c, [0, 0.5, lerp(12.5, 9.2, easeInOut(t / 2))], [0, -0.1, 0]);
    return { bloom: 0.5 };
  });
}
// high-altitude stage: curved Earth far below
function highSky(ctx) {
  const scene = mk(ctx, 4, [-5, 4, 5], 2.8); spaceSky(scene); const e = earth(30); e.position.set(0, -33.5, -8); e.userData.ball.rotation.set(0.5, 2.2, 0); scene.add(e); return { scene, e };
}
// 15 ~100 km above your head
function s15(ctx) {
  const { scene } = highSky(ctx); const r = rock(0.19, 3); scene.add(r);
  const line = []; for (let i = -9; i <= 9; i++) { const l = streak(0x7fd4ff); scene.add(l); line.push([l, i]); }
  const tag = label('± 100 km', 0.34, '#ffd23c'); scene.add(tag); const c = cam(42);
  return out(scene, c, (t) => {
    const k = range(t, 0, 2.54); const p = V(lerp(-1.0, 0.1, k), lerp(2.0, 0.35, k), 0); r.position.copy(p); r.rotation.set(t * 2, t * 1.5, 0);
    line.forEach(([l, i]) => l.set(V(i * 0.34 - 0.11, 0.0, -0.4), V(i * 0.34 + 0.11, 0.0, -0.4), 0.012, 0.8));
    tag.position.set(0.5, 0.3, 0);
    place(c, [0, 0.8, 6.3], [0, 0.3, 0]);
    return { dof: { focus: 6.3, aperture: 0.001, maxblur: 0.004 }, bloom: 0.55 };
  });
}
// 16 it slams into the air and heats up
function s16(ctx) {
  const { scene } = highSky(ctx); const dir = V(0.35, -1, 0).normalize(); const r = rock(0.34, 3, { hot: true }); scene.add(r); const tl = tail(34, 0.95, 2.8, dir); scene.add(tl);
  const front = glowSprite(0xff7a20, 1); scene.add(front);
  const sp = sparks(90, { speed: 2.6, spread: 0.6, gravity: 0, life: 0.7, size: 0.05, seed: 16, dir: dir.clone().negate() }); scene.add(sp);
  const c = cam(42);
  return out(scene, c, (t) => {
    const heat = smooth(range(t, 0.2, 2.2)); const p = V(-0.2 + 0.1 * t, 0.7 - 0.17 * t, 0); r.position.copy(p); r.rotation.set(t * 3, t * 2, 0); r.material.emissiveIntensity = 0.15 + 1.5 * heat;
    tl.position.copy(p).addScaledVector(dir, -0.2).add(V(0, 0, -0.25)); tl.update(t, 0.2 + 0.85 * heat); front.position.copy(p).addScaledVector(dir, 0.3); front.position.z += 0.1; front.scale.setScalar(0.7 + 0.8 * heat + 0.05 * Math.sin(t * 40)); front.material.opacity = 0.15 + 0.4 * heat;
    sp.position.copy(p); sp.update((t % 0.7));
    const s = shake(t, 0.6 + 2 * heat, 16);
    place(c, [s[0], 0.6 + s[1], lerp(5.4, 4.3, t / 2.9)], [0, 0.55, 0]);
    return { dof: { focus: 4.8, aperture: 0.001, maxblur: 0.004 }, bloom: 0.55 };
  });
}
function night(ctx) {
  const scene = mk(ctx, 5, [4, 6, 5], 0.8); setSky(scene, 0x050b22, 0x102050, 0x2a4078, 0x0a1228); scene.add(stars(600, 21, 0.3)); scene.environmentIntensity = 0.3; field(scene, 0x24452f);
  scene.children.filter(o => o.isHemisphereLight).forEach(h => { h.intensity = 0.65; }); return scene;
}
// 17 blazing bright
function s17(ctx) {
  const scene = night(ctx); const dir = V(0.8, -0.6, 0).normalize(); const r = rock(0.2, 3, { hot: true }); scene.add(r); const tl = tail(46, 0.85, 4.2, dir); scene.add(tl);
  const gl = glowSprite(0xfff4d8, 1.6); scene.add(gl); const c = cam(46);
  return out(scene, c, (t) => {
    const p = V(-1.5 + 1.25 * t, 7.4 - 0.9 * t, -2); r.position.copy(p); tl.position.copy(p); tl.update(t); gl.position.copy(p); const f = Math.sin(Math.PI * range(t, 0.5, 1.7)); gl.scale.setScalar(1.1 + 2.0 * f); gl.material.opacity = 0.35 + 0.4 * f;
    const s = shake(t, 0.8, 17);
    place(c, [s[0], 1.5 + s[1], 9], [0, 6.0, -2]);
    return { bloom: 0.8 };
  });
}
// 18 what we call a shooting star
function s18(ctx) {
  const scene = night(ctx); const h = hero(scene, { x: -0.45, z: 0, yaw: Math.PI - 0.75, hat: true }); const k2 = person({ shirt: 0xf2b632, pants: 0x394a6e, scale: 0.66 }); k2.root.position.set(0.45, 0, 0.15); k2.root.rotation.y = Math.PI + 0.7; scene.add(k2.root);
  const lamp = new THREE.PointLight(0xffc880, 5, 8); lamp.position.set(1.5, 1.6, 2.5); scene.add(lamp);
  const st = streak(0xfff4d0); scene.add(st); const hd = glowSprite(0xffffff, 0.45); scene.add(hd); const c = cam(46);
  return out(scene, c, (t) => {
    pose(h, t, { ...LOOKUP, head: [-0.2, 0.55, 0] }); pose(k2, t, { ...LOOKUP, head: [-0.25, -0.5, 0] });
    ikArm(h, 'r', V(0.0, 1.95, -0.4), V(0.5, 1.2, 0), V(0, 0, 1));
    const k = range(t, 0.15, 2.4); const a = V(-2.6, 5.1, -5), b = V(2.4, 3.2, -5); const p = a.clone().lerp(b, k); const q = a.clone().lerp(b, Math.max(0, k - 0.4));
    st.set(q, p, 0.028, 0.95 * (1 - range(t, 2.4, 2.9))); hd.position.copy(p); hd.material.opacity = 1 - range(t, 2.35, 2.7);
    const s = shake(t, 0.3, 18);
    place(c, [0.8 + s[0], 1.5 + s[1], 4.4], [0, 2.15, -0.5]);
    return { dof: { focus: 4.5, aperture: 0.0008, maxblur: 0.004 }, bloom: 0.75 };
  });
}
// 19 usually nothing is left before it reaches the ground
function s19(ctx) {
  const scene = night(ctx); const dir = V(0.45, -1, 0).normalize(); const r = rock(0.34, 3, { hot: true }); scene.add(r); const tl = tail(34, 0.8, 2.6, dir); scene.add(tl);
  const sp = sparks(110, { speed: 1.4, spread: 2.5, gravity: -0.8, life: 1.8, size: 0.06, seed: 19, dir }); scene.add(sp); const ash = smoke(12, 19, { size: 0.5, rise: 0.2, spread: 0.7, life: 2.4, color: 0x8a90a8, opacity: 0.4 }); scene.add(ash);
  const c = cam(42);
  return out(scene, c, (t) => {
    const k = range(t, 0, 2.3); const p = V(-0.8 + 1.0 * k, 5.6 - 1.7 * k, 0); const sz = 1 - 0.97 * easeIn(range(t, 0.4, 2.35)) - 0.75 * range(t, 0.4, 2.0) * (1 - easeIn(range(t, 0.4, 2.35)));
    r.position.copy(p); r.scale.setScalar(Math.max(0.001, sz)); r.visible = t < 2.35; r.rotation.set(t * 5, t * 4, 0); tl.position.copy(p); tl.update(t, Math.max(0, sz) * (t < 2.35 ? 1 : 0));
    sp.position.set(0.15, 4.0, 0); sp.update(t - 2.15); ash.position.copy(p); ash.update(t - 2.2);
    const s = shake(t, 0.5, 19);
    place(c, [s[0], 2.2 + s[1], 7.2], [0, 3.8, 0]);
    return { dof: { focus: 7.3, aperture: 0.0008, maxblur: 0.004 }, bloom: 0.7 };
  });
}
function clouds(scene, n, seed, y0, y1) { const R = rng(seed); return Array.from({ length: n }, () => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x8aa4c0, emissiveIntensity: 0.35 }); for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3 + R() * 0.35, 20, 14), m); s.position.set((i - 2.5) * 0.35, R() * 0.2, R() * 0.3); s.scale.y = 0.65; g.add(s); } g.position.set((R() - 0.5) * 11, y0 + R() * (y1 - y0), -4 - R() * 8); scene.add(g); return { g, y: g.position.y }; }); }
// 20 if a fragment survives, the air has already braked it
function s20(ctx) {
  const scene = mk(ctx, 4); noGround(scene); const cl = clouds(scene, 11, 20, -4, 6); const r = rock(0.2, 9); scene.add(r); const ln = speedLines(scene, 14, 2); const c = cam(40);
  return out(scene, c, (t) => {
    const sl = easeOut(range(t, 0, 2.8)); r.position.set(0.08 * Math.sin(t * 2), 1.0 - 0.1 * t, 0); r.rotation.set(t * lerp(9, 2, sl), t * 2, 0);
    const d = 9 * t - 1.1 * t * t; cl.forEach(({ g, y }) => { g.position.y = ((y + d * 0.8 + 6) % 14) - 6; });
    ln.forEach(({ l, o, y, z }) => { const yy = ((o * 8 + d) % 8) - 3; l.set(V(y * 0.6, yy, z * 0.4), V(y * 0.6, yy + lerp(1.2, 0.15, sl), z * 0.4), 0.006, 0.55 * (1 - 0.8 * sl)); });
    const s = shake(t, 2 * (1 - sl) + 0.3, 20);
    place(c, [0.3 + s[0], 1.25 + s[1], 4.6], [0, 0.95, 0]);
    return { dof: { focus: 4.6, aperture: 0.002, maxblur: 0.007 }, bloom: 0.35 };
  });
}
// 21 down to about 100 km/h
function s21(ctx) {
  const scene = mk(ctx, 4); noGround(scene); const cl = clouds(scene, 8, 21, -3, 5); const r = rock(0.19, 9); scene.add(r); const g = gauge(); g.scale.setScalar(1.15); scene.add(g); const c = cam(40);
  return out(scene, c, (t) => {
    r.position.set(0.06 * Math.sin(t * 2.4), 0.72 - 0.06 * t, 0); r.rotation.set(t * 2, t * 1.3, 0); cl.forEach(({ g: q, y }) => { q.position.y = y + t * 1.3; });
    const v = Math.exp(Math.log(2000) + (Math.log(100) - Math.log(2000)) * easeOut(range(t, 0, 2.0))); g.set(v); g.position.set(0, 2.2, 0);
    place(c, [0, 1.4, 5.2], [0, 1.2, 0]);
    return { dof: { focus: 5.2, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.35 };
  });
}
// 22 tink: the helmet takes it
function s22(ctx) {
  const scene = mk(ctx, 3); field(scene); const h = hero(scene, { yaw: 0.3 }); const r = rock(0.03, 9); scene.add(r);
  const hit = V(0.045, 1.925, 0.06); const sp = sparks(30, { speed: 0.8, spread: 1.6, gravity: -3, life: 0.45, size: 0.025, seed: 22, dir: V(0, 1, 0.4) }); sp.position.copy(hit); scene.add(sp); const rg = rings(scene, 2, 0xffffff);
  const word = label('TING!', 0.14, '#ffd23c'); scene.add(word); const c = cam(32);
  return out(scene, c, (t) => {
    const T = 0.75; const q = t - T; pose(h, t, { head: [q > 0 ? 0.1 * Math.exp(-q * 5) : 0, 0, 0] }); h.setMouth(q > 0 && q < 0.8 ? 0.5 : 0.25);
    if (q < 0) r.position.set(hit.x, hit.y - q * 1.1, hit.z); else r.position.set(hit.x + 0.45 * q, Math.max(0.03, hit.y + 0.9 * q - 2.8 * q * q), hit.z + 0.2 * q);
    r.rotation.set(t * 3, 0, t * 4); sp.update(q * 0.8); word.position.set(0.28, 2.08, 0.1); word.material.opacity = q > 0 ? 1 - range(q, 0.9, 1.4) : 0;
    const s = shake(t, q > 0 && q < 0.4 ? 1.8 : 0.4, 22);
    place(c, [0.3 + s[0], 1.85 + s[1], lerp(2.9, 2.55, t / 2.6)], [0.04, 1.72, 0]);
    rg(hit, c, t, 1.3, 0.28, q > 0 && q < 0.7 ? 0.8 : 0);
    return { dof: { focus: 2.7, aperture: 0.003, maxblur: 0.008 }, bloom: 0.45 };
  });
}
// 23 "pelindung sejatimu bukan helm itu": he takes the helmet off
function s23(ctx) {
  const scene = mk(ctx, 3); field(scene); const h = hero(scene, { yaw: 0.2, hat: false }); const hm = helmet(); scene.add(hm); const c = cam(36);
  return out(scene, c, (t) => {
    const k = easeInOut(range(t, 0.3, 1.8)); const look = smooth(range(t, 2.0, 2.8)); pose(h, t, { neck: [-0.26 * look, 0, 0], head: [-0.18 * look, 0, 0] }); h.setMouth(0.15 + 0.25 * look);
    const head = h.j.head.getWorldPosition(new THREE.Vector3()); const on = head.clone().add(V(0, 0.145, 0)), off = V(0.2, 1.12, 0.3);
    const p = on.clone().lerp(off, k); p.z += 0.22 * Math.sin(Math.PI * k); hm.position.copy(p); hm.rotation.set(-0.07 - 0.2 * k, 0.2, -0.15 * k);
    ikArm(h, 'l', p.clone().add(V(0.14, -0.01, 0)), V(0.9, 1.0, -0.2), V(0, 0, 1));
    ikArm(h, 'r', p.clone().add(V(-0.14, -0.01, 0)).lerp(V(-0.3, 0.92, 0.05), smooth(range(t, 1.5, 2.3))), V(-0.9, 1.0, -0.2), V(0, 0, 1));
    const s = shake(t, 0.35, 23);
    place(c, [0.45 + s[0], 1.65 + s[1], lerp(3.3, 2.9, t / 3.5)], [0.02, 1.52, 0]);
    return { dof: { focus: 3.0, aperture: 0.003, maxblur: 0.008 }, bloom: 0.35 };
  });
}
// 24 payoff: pull away to Earth, its air glowing like a shield, a meteor burns up in it
function s24(ctx) {
  const scene = mk(ctx, 4, [-5, 3, 6], 2.8); spaceSky(scene); const e = earth(2.1); scene.add(e);
  const dir = V(-0.75, -0.66, 0).normalize(); const r = rock(0.07, 3, { hot: true }); scene.add(r); const tl = tail(30, 0.3, 1.5, dir); scene.add(tl); const hit = V(1.05, 1.62, 1.05); const sp = sparks(70, { speed: 0.9, spread: 2, gravity: 0, life: 0.9, size: 0.05, seed: 24, dir: V(0.6, 0.7, 0.3) }); sp.position.copy(hit); scene.add(sp); const fl = flash(scene, hit, 0.5);
  const c = cam(40);
  return out(scene, c, (t) => {
    e.userData.ball.rotation.y = 3.9 + t * 0.12; const T = 1.25; const k = range(t, 0.2, T); const p = hit.clone().addScaledVector(dir, -(1 - k) * 2.4); r.position.copy(p); tl.position.copy(p); r.visible = tl.visible = t > 0.2 && t < T; tl.update(t);
    sp.update(t - T); fl(t - T); const q = t - T; e.userData.atm.material.uniforms.amp.value = 1 + 0.9 * (q > 0 ? Math.exp(-q * 1.4) : 0) + 0.12 * Math.sin(t * 4);
    place(c, [0, 0.5, lerp(7.6, 11.5, easeInOut(range(t, 0, 2.7)))], [0, 0.1, 0]);
    return { bloom: 0.6 };
  });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20, s21, s22, s23, s24];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
