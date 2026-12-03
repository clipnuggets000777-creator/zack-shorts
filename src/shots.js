import * as THREE from 'three';
import { makeHuman } from './human.js';
import { bull, tank, truck, crate, ironFence, car, cannon, cannonball, smoke, sparks, glowSprite, streak } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake, ikArm } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[19.5, 19.8, 20.05, 20.4], [77.8, 78.3, 78.45, 78.55]];

// =============== helpers ===============
const mk = (ctx, sh = 10, sun = [-3, 7, 6]) => ctx.makeStage({ shadowSize: sh, sunDir: sun });
const GROUND = new THREE.MeshStandardMaterial({ color: 0xbfae8a, roughness: 1 });
function floor(scene) { const g = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), GROUND); g.rotation.x = -Math.PI / 2; g.position.y = -0.005; g.receiveShadow = true; scene.add(g); return g; }
function mkBull(scene, x = 0, z = 0, yaw = 0) { const b = bull(); b.position.set(x, 0, z); b.rotation.y = yaw; scene.add(b); return b; }
function mkTank(scene, x = 0, z = 0, yaw = 0) { const t = tank(); t.position.set(x, 0, z); t.rotation.y = yaw; scene.add(t); return t; }
function runBull(b, d, speed = 1, amp = 0.7) { const ph = d * 2.4; b.walk(ph, amp); b.position.y = Math.abs(Math.sin(ph)) * 0.06 * speed; b.tail.rotation.z = 0.5 + 0.2 * Math.sin(ph * 2); b.lower(0.22); b.mood(1); }
function idleBull(b, t, m = 0.6) { b.walk(0, 0); b.tail.rotation.z = 0.2 * Math.sin(t * 3); b.mood(m); }
function rings(scene, n = 3, color = 0xff2a2a) {
  const arr = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); scene.add(m); arr.push(m); }
  return { update(pos, nrm, t, speed = 0.8, maxR = 0.9, amp = 0.9) { arr.forEach((m, i) => { const ph = (((t * speed + i / arr.length) % 1) + 1) % 1; m.position.copy(pos); m.quaternion.setFromUnitVectors(V(0, 0, 1), nrm); m.scale.setScalar(0.04 + ph * maxR); m.material.opacity = (1 - ph) * amp; }); } };
}
function dustTrail(scene, xs, seed, axis = 'x') { return xs.map((x, i) => { const s = smoke(8, seed + i, { size: 0.7, rise: 0.4, spread: 1.0, life: 1.8, color: 0xcdb99a, opacity: 0.5 }); if (axis === 'x') s.position.set(x, 0.1, 0); else s.position.set(0, 0.1, x); scene.add(s); return { s, x }; }); }
function lines(scene, n) { const a = []; for (let i = 0; i < n; i++) { const l = streak(0xffffff); scene.add(l); a.push({ l, o: (i * 0.618) % 1, y: 0.2 + (i * 0.37 % 2.6), w: ((i * 0.73) % 6) - 3 }); } return a; }
const STRAW = new THREE.MeshStandardMaterial({ color: 0xd9b45a, roughness: 0.9 });
function person(scene, kind, x, z, yaw) {
  const h = makeHuman(kind); h.root.rotation.order = 'YXZ'; h.root.position.set(x, 0, z); h.root.rotation.y = yaw; scene.add(h.root);
  if (kind === 'vest') {
    const hat = new THREE.Group();
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.018, 28), STRAW); const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.11, 24), STRAW);
    cr.position.y = 0.06; hat.add(br, cr); hat.position.set(0, 0.2, 0.0); hat.rotation.x = -0.08; h.j.head.add(hat);
  }
  return h;
}
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function standPose(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [Math.sin(t * 1.6) * 0.012 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); }
function faceOff(scene, tx = 6, bx = -3.5) { const b = mkBull(scene, bx, 0, 0); const k = mkTank(scene, tx, 0, Math.PI); return { b, k }; }

// =============== shots ===============
// 1  hook: bull in the foreground (from behind), tank waiting ahead
function g1(ctx) {
  const scene = mk(ctx, 14); floor(scene); const { b, k } = faceOff(scene, 8, -3);
  const sm = smoke(8, 3, { size: 0.5, rise: 0.8, spread: 0.3, life: 1.6, color: 0xeeeeee, opacity: 0.4 }); sm.position.set(-1.6, 1.3, 0.2); scene.add(sm);
  const c = cam(46);
  return { scene, camera: c, update(t) {
    idleBull(b, t, 0.9); b.lower(0.1 + 0.08 * Math.sin(t * 5)); k.roll(t * 0.2); k.turret.rotation.y = 0.05 * Math.sin(t);
    sm.update((t % 1.4));
    const kk = easeInOut(range(t, 0, 2.53)), s = shake(t, 0.5, 1);
    place(c, [lerp(-10.5, -9.5, kk) + s[0], lerp(1.8, 2.0, kk) + s[1], lerp(3.2, 2.6, kk)], [3.0, 1.7, 0]);
    return { dof: { focus: 9, aperture: 0.002, maxblur: 0.008 }, bloom: 0.35 };
  } };
}
// 2  close-up on the angry bull
function g2(ctx) {
  const scene = mk(ctx, 5); floor(scene); const b = mkBull(scene, 0, 0, 0);
  const sm = smoke(10, 8, { size: 0.35, rise: 0.4, spread: 0.3, life: 1.0, color: 0xffffff, opacity: 0.5, drift: V(1, 0, 0.1) }); sm.position.set(2.05, 1.22, 0.09); scene.add(sm);
  const sm2 = smoke(10, 9, { size: 0.35, rise: 0.4, spread: 0.3, life: 1.0, color: 0xffffff, opacity: 0.5, drift: V(1, 0, -0.1) }); sm2.position.set(2.05, 1.22, -0.09); scene.add(sm2);
  const c = cam(34);
  return { scene, camera: c, update(t) {
    idleBull(b, t, 1.2); b.lower(0.1 + 0.25 * smooth(range(t, 0.2, 1.4)) - 0.1 * Math.sin(t * 6) * range(t, 1.4, 2.5)); b.legs[0].rotation.z = 0.6 * Math.max(0, Math.sin(t * 5));
    sm.update(t % 1.0); sm2.update((t + 0.5) % 1.0);
    const k = easeInOut(range(t, 0, 2.47)), s = shake(t, 0.7, 2);
    place(c, [lerp(3.6, 3.0, k) + s[0], lerp(1.35, 1.3, k) + s[1], lerp(1.9, 1.3, k)], [1.9, 1.3, 0]);
    return { dof: { focus: 3.2, aperture: 0.004, maxblur: 0.01 }, bloom: 0.4 };
  } };
}
// 3  the charge, side view with dust
function g3(ctx) {
  const scene = mk(ctx, 14); floor(scene); const b = mkBull(scene, -8);
  const xs = [-7, -5, -3, -1, 1, 3, 5]; const trail = dustTrail(scene, xs, 31);
  const c = cam(50);
  return { scene, camera: c, update(t) {
    const x = -8 + 3.6 * t + 1.2 * t * t * 0.5; b.position.x = x; runBull(b, x);
    trail.forEach(({ s, x: tx }) => s.update(Math.max(-1, (x - tx) / 3.4)));
    const s = shake(t, 1.4, 3);
    place(c, [x * 0.9 + 1.0 + s[0], 1.2 + s[1], 8.5], [x * 0.95 + 1.6, 1.2, 0]);
    return { dof: { focus: 8.5, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.45 };
  } };
}
// 4  the horn goes into a car door
function g4(ctx) {
  const scene = mk(ctx, 8); floor(scene); const cr = car(0xd8403a); cr.rotation.y = Math.PI / 2; scene.add(cr); const b = mkBull(scene, -8, 0, 0);
  const sp = sparks(40, { speed: 1.6, spread: 1.2, gravity: -5, life: 0.5, size: 0.025, seed: 5, dir: V(1, 0.4, 0.3) }); sp.position.set(-0.8, 0.9, 0); scene.add(sp);
  const c = cam(44);
  return { scene, camera: c, update(t) {
    const p = easeIn(range(t, 0, 0.9)), q = easeOut(range(t, 0.9, 1.5));
    b.position.x = lerp(-8, -2.9, p); runBull(b, p * 8, 1, 0.7 * (1 - range(t, 0.85, 0.95)));
    cr.position.x = 0.35 * q; cr.rotation.x = t > 0.9 ? 0.05 * q * Math.sin(t * 20) * Math.exp(-(t - 0.9) * 3) : 0; cr.rotation.y = Math.PI / 2 + 0.05 * q;
    sp.update(t - 0.9);
    const s = shake(t, t > 0.9 ? 2 : 0.6, 4);
    place(c, [-6.0 + s[0], 1.7 + s[1], 8.2], [-1.2, 1.0, 0]);
    return { dof: { focus: 9, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.5 };
  } };
}
// 5  head-on run, 40 km/h
function g5(ctx) {
  const scene = mk(ctx, 14); floor(scene); const b = mkBull(scene, 0, -14, -Math.PI / 2); const ln = lines(scene, 16);
  const trail = dustTrail(scene, [-12, -10, -8, -6, -4, -2, 0], 40, 'z');
  const c = cam(46);
  return { scene, camera: c, update(t) {
    const z = -14 + 4.2 * t + 0.9 * t * t * 0.5; b.position.z = z; runBull(b, z, 1.2, 0.75);
    trail.forEach(({ s, x: tz }) => s.update(Math.max(-1, (z - tz) / 4)));
    ln.forEach(({ l, o, y, w }) => { const zz = z + 4 + (((t * 16 + o * 12) % 12)) - 6; l.set(V(w * 0.8, y, zz), V(w * 0.8, y, zz + 4), 0.012, 0.3); });
    const s = shake(t, 1.4, 5);
    place(c, [0.35 + s[0], 0.9 + s[1], 7.5], [0, 1.1, -3]);
    return { dof: { focus: 9, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.5 };
  } };
}
// 6  "Mobil? Penyok." the car is shoved sideways and dented
function g6(ctx) {
  const scene = mk(ctx, 8); floor(scene); const cr = car(0x3b82d6); cr.rotation.y = Math.PI / 2; scene.add(cr); const b = mkBull(scene, -5, 0, 0);
  const sp = sparks(50, { speed: 2, spread: 1.4, gravity: -5, life: 0.6, size: 0.03, seed: 6, dir: V(0.8, 0.6, 0) }); sp.position.set(-0.8, 1.0, 0.3); scene.add(sp);
  const c = cam(46);
  return { scene, camera: c, update(t) {
    const p = easeIn(range(t, 0, 0.6)); b.position.x = lerp(-5, -2.8, p) + 0.7 * easeOut(range(t, 0.6, 2.1)); runBull(b, p * 6, 1, 0.6 * (1 - range(t, 0.55, 0.65)));
    const q = easeOut(range(t, 0.6, 1.4));
    cr.position.x = 1.1 * q; cr.rotation.x = 0.28 * q; cr.scale.set(1 - 0.22 * q, 1 - 0.07 * q, 1); cr.rotation.y = Math.PI / 2 - 0.2 * q;
    sp.update(t - 0.6);
    const s = shake(t, t > 0.6 ? 2.5 * Math.exp(-(t - 0.6) * 1.5) : 0.5, 6);
    place(c, [-5.2 + s[0], 1.8 + s[1], 8.0], [-0.8, 0.9, 0]);
    return { dof: { focus: 8.5, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.5 };
  } };
}
// 7  "Pagar? Roboh." the fence goes down
function g7(ctx) {
  const scene = mk(ctx, 9); floor(scene); const f = ironFence(9); scene.add(f); const b = mkBull(scene, -7);
  const dust = smoke(14, 7, { size: 0.8, rise: 0.6, spread: 2.0, life: 2.0, color: 0xcdb99a, opacity: 0.5 }); dust.position.set(0, 0.1, 0); scene.add(dust);
  const c = cam(46);
  return { scene, camera: c, update(t) {
    const x = lerp(-7, 0.7, easeIn(range(t, 0, 0.95))) + 3.2 * range(t, 0.95, 2.4); b.position.x = x; runBull(b, x, 1, 0.7);
    const p = easeIn(range(t, 0.85, 1.35)); const a = 1.45 * p;
    f.lean([a * 0.6, a * 0.9, a, a * 0.9, a * 0.6]); f.posts.forEach(pp => { pp.position.y = 0.12 * p; });
    dust.update(t - 0.9);
    const s = shake(t, t > 0.9 ? 3 * Math.exp(-(t - 0.9) * 2) : 0.6, 7);
    place(c, [4.8 + s[0], 1.7 + s[1], 6.2], [-0.2, 1.1, 0]);
    return { dof: { focus: 8, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.5 };
  } };
}
// 8  a small truck is pushed along
function g8(ctx) {
  const scene = mk(ctx, 10); floor(scene); const tr = truck(); scene.add(tr); const b = mkBull(scene, -4.8);
  const dust = dustTrail(scene, [-2, -0.5, 1, 2.5], 80);
  const c = cam(48);
  return { scene, camera: c, update(t) {
    const hit = easeIn(range(t, 0, 0.5)); const push = easeInOut(range(t, 0.5, 2.4));
    const x = -4.8 + 2.6 * hit + 2.2 * push; b.position.x = x; runBull(b, x * 1.3, 1, 0.55); tr.position.x = lerp(0, 0.4, hit) + 2.2 * push;
    tr.rotation.y = -0.05 * push; tr.position.z = 0.1 * push;
    dust.forEach(({ s, x: tx }) => s.update(Math.max(-1, (tr.position.x - tx) / 2)));
    const s = shake(t, 1.0, 8);
    place(c, [lerp(2.0, 4.0, easeInOut(range(t, 0, 2.5))) + s[0], 1.6 + s[1], 8.4], [tr.position.x - 0.6, 1.0, 0]);
    return { dof: { focus: 9, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.45 };
  } };
}
// 9  "Tapi..." the tank rolls out of the dark
function g9(ctx) {
  const scene = mk(ctx, 12); floor(scene); const k = mkTank(scene, -6); const trail = dustTrail(scene, [-8, -6, -4, -2], 90);
  const c = cam(50);
  return { scene, camera: c, update(t) {
    const x = -6 + 0.9 * t + 0.1 * t * t; k.position.x = x; k.roll(x); k.turret.rotation.y = 0.12 * Math.sin(t * 0.8);
    trail.forEach(({ s, x: tx }) => s.update(Math.max(-1, (x - 3 - tx) / 2)));
    const kk = easeInOut(range(t, 0, 4.27)), s = shake(t, 0.5, 9);
    place(c, [lerp(13, 11.0, kk) + s[0], lerp(0.8, 1.6, kk) + s[1], lerp(6.6, 7.4, kk)], [x + 0.5, 1.5, 0]);
    return { dof: { focus: 11, aperture: 0.002, maxblur: 0.008 }, bloom: 0.4 };
  } };
}
// 10  "60 ton": weighing scale with a needle going to the red zone
function g10(ctx) {
  const scene = mk(ctx, 12); floor(scene); const k = mkTank(scene, 0, 0, 0);
  const plat = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 4.6), new THREE.MeshStandardMaterial({ color: 0x777c84, metalness: 0.6, roughness: 0.5 })); plat.position.y = -0.1; plat.receiveShadow = true; scene.add(plat); k.position.y = 0.05;
  const dial = new THREE.Group(); dial.position.set(3.4, 3.0, 2.8); dial.scale.setScalar(0.65); scene.add(dial);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 2.4, 16), new THREE.MeshStandardMaterial({ color: 0x3a3d44 })); post.position.y = -1.2; dial.add(post);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.2, 48), new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.4 })); face.rotation.x = Math.PI / 2; dial.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.1, 12, 48), new THREE.MeshStandardMaterial({ color: 0x3a3d44, metalness: 1, roughness: 0.3 })); dial.add(rim);
  const red = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.28, 32, 1, -0.3, 1.1), new THREE.MeshBasicMaterial({ color: 0xe03a2f, side: THREE.DoubleSide })); red.position.z = 0.12; dial.add(red);
  const needle = new THREE.Group(); needle.position.z = 0.16; dial.add(needle);
  const nm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.2, 0.04), new THREE.MeshBasicMaterial({ color: 0x15161a })); nm.position.y = 0.55; needle.add(nm);
  const c = cam(50);
  return { scene, camera: c, update(t) {
    const p = easeOut(range(t, 0.2, 1.4)); needle.rotation.z = lerp(2.3, -1.2, p) + 0.04 * Math.sin(t * 30) * p; k.position.y = 0.05 - 0.04 * Math.exp(-t * 3) * Math.sin(t * 14);
    const kk = easeInOut(range(t, 0, 3.26)), s = shake(t, 0.5, 10);
    place(c, [lerp(13, 12, kk) + s[0], lerp(3.0, 3.4, kk) + s[1], lerp(13, 12, kk)], [lerp(0.4, 1.4, kk), 1.7, 0.9]);
    return { dof: { focus: 12, aperture: 0.002, maxblur: 0.007 }, bloom: 0.4 };
  } };
}
// 11  seesaw: the tank on one end, the bull in the air on the other
function g11(ctx) {
  const scene = mk(ctx, 14); floor(scene);
  const Mp = new THREE.MeshStandardMaterial({ color: 0x9c7a4f, roughness: 0.8 }), Fm = new THREE.MeshStandardMaterial({ color: 0x6b6f78, roughness: 0.6 });
  const ful = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 3.4), Fm); ful.position.y = 0.5; ful.castShadow = true; scene.add(ful);
  const see = new THREE.Group(); see.position.y = 1.0; scene.add(see);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.3, 3.6), Mp); plank.castShadow = plank.receiveShadow = true; see.add(plank);
  const k = tank(); k.position.set(-3.9, 0.15, 0); see.add(k); const b = bull(); b.position.set(5.0, 0.15, 0); b.rotation.y = Math.PI; see.add(b);
  const c = cam(54);
  return { scene, camera: c, update(t) {
    see.rotation.z = lerp(0.04, 0.215, easeOut(range(t, 0, 0.5))) + 0.02 * Math.sin(t * 8) * Math.exp(-t * 1.5);
    b.walk(t * 9, 0.5); b.mood(1); b.lower(0.2); b.tail.rotation.z = 0.3 * Math.sin(t * 8);
    const kk = easeInOut(range(t, 0, 3.19)), s = shake(t, 0.5, 11);
    place(c, [lerp(-0.5, -1.0, kk) + s[0], 3.2 + s[1], lerp(30, 27, kk)], [-0.6, 2.4, 0]);
    return { dof: { focus: 24, aperture: 0.0008, maxblur: 0.004 }, bloom: 0.4 };
  } };
}
// 12  the bull's charge: small red force rings
function g12(ctx) {
  const scene = mk(ctx, 14); floor(scene); const b = mkBull(scene, -9); const rg = rings(scene, 4); const ln = lines(scene, 14);
  const trail = dustTrail(scene, [-8, -6, -4, -2, 0, 2, 4], 120);
  const c = cam(50);
  return { scene, camera: c, update(t) {
    const x = -9 + 3.6 * t + 1.0 * t * t * 0.5; b.position.x = x; runBull(b, x, 1.2, 0.75);
    trail.forEach(({ s, x: tx }) => s.update(Math.max(-1, (x - tx) / 3.6)));
    rg.update(V(x + 1.9, 1.3, 0), V(1, 0, 0), t, 1.2, 1.0, 0.9);
    ln.forEach(({ l, o, y, w }) => { const xx = x + 4 + (((t * 14 + o * 12) % 12)); l.set(V(xx, y, w * 0.9), V(xx + 3, y, w * 0.9), 0.012, 0.25); });
    const s = shake(t, 1.0, 12);
    place(c, [x + 5.5 + s[0], 0.95 + s[1], 7.4], [x + 1.4, 1.3, 0]);
    return { dof: { focus: 8, aperture: 0.002, maxblur: 0.008 }, bloom: 0.7 };
  } };
}
// 13  a car at 30 km/h with the same size rings
function g13(ctx) {
  const scene = mk(ctx, 10); floor(scene); const cr = car(0xd8403a); cr.rotation.y = -Math.PI / 2; scene.add(cr); const rg = rings(scene, 3); const ln = lines(scene, 14);
  const c = cam(42);
  return { scene, camera: c, update(t) {
    const z = lerp(-14, -0.5, easeOut(range(t, 0, 2.2))); cr.position.set(0, 0, z); const sp = 1 - easeOut(range(t, 0, 2.2)) * 0.8;
    rg.update(V(0, 0.8, z + 1.9), V(0, 0, 1), t, 1.0, 1.1, 0.7 * sp + 0.2);
    ln.forEach(({ l, o, y, w }) => { const zz = (((t * 12 + o * 26) % 26) + 26) % 26 - 13 + 2; l.set(V(w * 0.7, y * 0.8, zz), V(w * 0.7, y * 0.8, zz - 3.5 * sp - 0.2), 0.012, 0.35 * sp); });
    const s = shake(t, 0.8 * sp + 0.2, 13);
    place(c, [0.8 + s[0], 1.0 + s[1], 6.6], [0, 0.85, 0]);
    return { dof: { focus: 6, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.6 };
  } };
}
// 14  "Padahal tank yang berjalan pelan saja": the tank crawls past
function g14(ctx) {
  const scene = mk(ctx, 14); floor(scene); const k = mkTank(scene, -5); const trail = dustTrail(scene, [-7, -5, -3, -1], 140);
  const c = cam(52);
  return { scene, camera: c, update(t) {
    const x = -5 + 1.1 * t; k.position.x = x; k.roll(x); k.turret.rotation.y = 0.1 * Math.sin(t);
    trail.forEach(({ s, x: tx }) => s.update(Math.max(-1, (x - 3 - tx) / 2)));
    const s = shake(t, 0.5, 14);
    place(c, [x + 2.0 + s[0], 1.5 + s[1], 16.5], [x + 0.6, 1.4, 0]);
    return { dof: { focus: 16, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.4 };
  } };
}
// 15  huge rings around the slow tank, a small bull ring for comparison
function g15(ctx) {
  const scene = mk(ctx, 14); floor(scene); const k = mkTank(scene, -2, -1.2, 0.3); const b = mkBull(scene, 3.0, 4.2, 0.8);
  const big = rings(scene, 4), small = rings(scene, 3);
  const c = cam(52);
  return { scene, camera: c, update(t) {
    k.position.x = -2 + 0.25 * t; k.roll(t * 1.2); idleBull(b, t, 1); b.lower(0.15);
    big.update(V(k.position.x + 0.2, 0.1, -1.2), V(0, 1, 0), t, 0.7, 7.5, 0.8);
    small.update(V(3.0, 0.1, 4.2), V(0, 1, 0), t, 1.2, 1.2, 0.8);
    const kk = easeInOut(range(t, 0, 3.13)), s = shake(t, 1.2, 15);
    place(c, [lerp(9.5, 10.5, kk) + s[0], lerp(3.0, 5.0, kk) + s[1], lerp(13, 15, kk)], [0.3, 0.8, 0.8]);
    return { dof: { focus: 12, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.7 };
  } };
}
// 16  armor close-up with a glint sweeping over the plates
function g16(ctx) {
  const scene = mk(ctx, 8); floor(scene); const k = mkTank(scene, 0);
  const gl = glowSprite(0xffffff, 0.5); scene.add(gl);
  const c = cam(38);
  return { scene, camera: c, update(t) {
    k.roll(t * 0.5);
    const p = easeInOut(range(t, 0.2, 3.0)); gl.position.set(lerp(-2.4, 2.2, p), 1.35, 1.9); gl.material.opacity = Math.sin(Math.PI * p) * 0.7;
    const kk = easeInOut(range(t, 0, 3.34)), s = shake(t, 0.4, 16);
    place(c, [lerp(-4.0, 2.2, kk) + s[0], lerp(1.6, 1.9, kk) + s[1], 8.4], [lerp(-1.2, 1.4, kk), 1.2, 1.5]);
    return { dof: { focus: 5.2, aperture: 0.003, maxblur: 0.009 }, bloom: 0.8 };
  } };
}
// 17  "Tanduk? Patah." the horn snaps off against the hull
function g17(ctx) {
  const scene = mk(ctx, 8); floor(scene); const k = mkTank(scene, 0, 0, Math.PI / 2); const b = mkBull(scene, -8, 0.4, 0);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.4, 12), new THREE.MeshStandardMaterial({ color: 0xf1e8cf, roughness: 0.4 })); horn.castShadow = true; scene.add(horn); horn.visible = false;
  const sp = sparks(60, { speed: 2.2, spread: 1.4, gravity: -5, life: 0.6, size: 0.03, seed: 17, dir: V(0, 0.6, 0.8) }); sp.position.set(-1.9, 1.35, 0.4); scene.add(sp);
  const fl = glowSprite(0xffffff, 1.2); fl.position.set(-2.1, 1.4, 0.5); scene.add(fl);
  const c = cam(40);
  return { scene, camera: c, update(t) {
    const p = easeIn(range(t, 0, 0.8)); b.position.x = lerp(-8, -3.95, p) - 0.9 * easeOut(range(t, 0.8, 1.9)); runBull(b, p * 7, 1, 0.65 * (1 - range(t, 0.75, 0.85)));
    const hit = t > 0.8; b.hornR.visible = !hit; horn.visible = hit;
    const it = Math.max(0, t - 0.8); horn.position.set(-2.1 - 2.2 * it, 1.5 + 2.2 * it - 4.9 * it * it, 0.9 + 0.4 * it); horn.rotation.set(4 * it, 2 * it, 3 * it);
    sp.update(it); fl.material.opacity = hit ? Math.exp(-it * 7) * 0.8 : 0; fl.scale.setScalar(1.2 + 3 * range(it, 0, 0.3));
    const s = shake(t, hit ? 2.5 * Math.exp(-it * 2) : 0.5, 17);
    place(c, [-6.6 + s[0], 1.8 + s[1], 8.0], [-2.4, 1.3, 0.2]);
    return { dof: { focus: 6.6, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.7 };
  } };
}
// 18  "Seruduk? Memantul." the bull is bounced back
function g18(ctx) {
  const scene = mk(ctx, 10); floor(scene); const k = mkTank(scene, 0, 0, Math.PI / 2); const b = mkBull(scene, -11, 0.4, 0);
  const dust = smoke(14, 18, { size: 0.8, rise: 0.5, spread: 1.6, life: 1.6, color: 0xcdb99a, opacity: 0.5 }); dust.position.set(-2.2, 0.1, 0.4); scene.add(dust);
  const rg = rings(scene, 2);
  const c = cam(46);
  return { scene, camera: c, update(t) {
    const p = easeIn(range(t, 0, 0.7)); const back = easeOut(range(t, 0.7, 1.8));
    b.position.x = lerp(-11, -3.95, p) - 3.4 * back; runBull(b, p * 8, 1, 0.6 * (1 - range(t, 0.65, 0.8)));
    b.rotation.z = 0.6 * Math.sin(Math.PI * range(t, 0.7, 1.6)); b.position.y += 0.6 * Math.sin(Math.PI * range(t, 0.7, 1.4));
    dust.update(t - 0.7); rg.update(V(-1.95, 1.3, 0.4), V(-1, 0, 0), t, 1.4, 1.6, t > 0.7 && t < 1.7 ? 0.8 : 0);
    const s = shake(t, t > 0.7 ? 2.5 * Math.exp(-(t - 0.7) * 1.8) : 0.5, 18);
    place(c, [-6.5 + s[0], 2.2 + s[1], 12.5], [-3.2, 1.1, 0.2]);
    return { dof: { focus: 11, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.6 };
  } };
}
// 19  "Rahasianya ada di massa": the tank presses into the ground, orbiting camera
function g19(ctx) {
  const scene = mk(ctx, 10); floor(scene); const k = mkTank(scene, 0); const rg = rings(scene, 3, 0xffc23a);
  const c = cam(44);
  return { scene, camera: c, update(t) {
    k.roll(t * 0.4); k.position.y = -0.04 * Math.sin(Math.PI * Math.min(1, t / 0.6)); rg.update(V(0, 0.05, 0), V(0, 1, 0), t, 0.8, 4.5, 0.6);
    const a = lerp(0.7, 1.5, easeInOut(range(t, 0, 2.04))); const s = shake(t, 0.4, 19);
    place(c, [Math.cos(a) * 16 + s[0], 2.0 + s[1], Math.sin(a) * 16], [0, 1.2, 0]);
    return { dof: { focus: 11, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.6 };
  } };
}
// 20  pushing a crate (slides away) and then the tank (does not move)
function g20(ctx) {
  const Z = 2.3, scene = mk(ctx, 12); floor(scene); const h = person(scene, 'vest', -3, Z, Math.PI / 2); const cr = crate(0.9); scene.add(cr);
  const k = mkTank(scene, 5.4, 0, 0);
  const c = cam(46);
  return { scene, camera: c, update(t) {
    let px, pz, strain = 0;
    if (t < 2.0) { px = -3 + 3.2 * easeInOut(range(t, 0.2, 2.0)); pz = Z; }
    else { const w = smooth(range(t, 2.0, 2.8)); px = lerp(0.2, 1.23, w); pz = lerp(Z, 0, w); strain = range(t, 2.8, 3.2); }
    const sh = 0.02 * Math.sin(t * 24) * strain; h.root.position.set(px + sh, 0, pz);
    if (t < 2.0) cr.position.set(px + 0.95, 0, Z); else cr.position.set(0.2 + 0.95 + 3.0 * easeOut(range(t, 2.0, 3.2)), 0, Z);
    const step = t < 2.0 || t > 2.0 && t < 2.8 ? Math.sin(t * 9) : 0.3 * Math.sin(t * 24) * strain;
    const lean = t < 2.0 ? 0.25 : (t < 2.8 ? 0.05 : 0.3);
    standPose(h, t, { chest: [-lean, 0, 0], lHip: [-0.5 * step, 0, 0.07], rHip: [0.5 * step, 0, -0.07], lKn: [0.2 + 0.4 * Math.max(0, -step), 0, 0], rKn: [0.2 + 0.4 * Math.max(0, step), 0, 0] });
    h.setMouth(strain > 0 ? 0.5 + 0.1 * Math.sin(t * 8) : 0.1); h.root.updateMatrixWorld(true);
    const tx = t < 2.0 ? px + 0.5 : (strain > 0 ? 2.0 - 0.15 : px + 0.5), ty = (t < 2.0 ? 0.6 : 1.1), tz = t < 2.0 ? Z : pz;
    ikArm(h, 'l', V(tx, ty, tz - 0.2), V(px, 1.0, tz - 0.9), V(0, 0, 1)); ikArm(h, 'r', V(tx, ty, tz + 0.2), V(px, 1.0, tz + 0.9), V(0, 0, 1));
    k.roll(0);
    const camx = t < 2.0 ? lerp(-0.6, 1.0, easeInOut(range(t, 0, 2.0))) : lerp(1.2, 2.6, easeInOut(range(t, 2.0, 4.58)));
    const s = shake(t, 0.5, 20);
    place(c, [camx + s[0], 1.9 + s[1], 12.5], [camx + 1.2, 1.0, 0.8]);
    return { dof: { focus: 9.4, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.4 };
  } };
}
// 21  speed alone: the bull running, speed lines
function g21(ctx) {
  const scene = mk(ctx, 14); floor(scene); const b = mkBull(scene, -9); const ln = lines(scene, 16); const trail = dustTrail(scene, [-8, -6, -4, -2, 0, 2, 4], 210);
  const c = cam(48);
  return { scene, camera: c, update(t) {
    const x = -9 + 5.5 * t; b.position.x = x; runBull(b, x, 1.2, 0.8);
    trail.forEach(({ s, x: tx }) => s.update(Math.max(-1, (x - tx) / 5)));
    ln.forEach(({ l, o, y, w }) => { const xx = x - 4 + (((t * 20 + o * 14) % 14)); l.set(V(xx + 3, y, w * 0.8 - 1), V(xx, y, w * 0.8 - 1), 0.012, 0.3); });
    const s = shake(t, 1.6, 21);
    place(c, [x + 3.0 + s[0], 1.0 + s[1], 6.8], [x + 1.0, 1.2, 0]);
    return { dof: { focus: 7, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.45 };
  } };
}
// 22  "berat yang tak tertandingi": the tank rolls over a car
function g22(ctx) {
  const scene = mk(ctx, 12); floor(scene); const cr = car(0xf2b705); scene.add(cr); const k = mkTank(scene, -9);
  const dust = smoke(16, 22, { size: 0.9, rise: 0.5, spread: 2.0, life: 2.0, color: 0xcdb99a, opacity: 0.5 }); dust.position.set(0, 0.1, 0); scene.add(dust);
  const sp = sparks(60, { speed: 2.5, spread: 1.6, gravity: -5, life: 0.7, size: 0.03, seed: 22, dir: V(0, 0.7, 0.7) }); sp.position.set(0, 0.8, 1.5); scene.add(sp);
  const c = cam(50);
  return { scene, camera: c, update(t) {
    const x = -9 + 4.0 * t; k.position.x = x; k.roll(x);
    const sq = easeOut(range(x + 3.3, -1.8, 0.4));
    cr.scale.set(1 + 0.08 * sq, 1 - 0.78 * sq, 1 + 0.06 * sq);
    dust.update(Math.max(-1, (x + 3.3) / 3 + 0.2)); sp.update(Math.max(-1, (x + 3.3 + 1.6) / 3));
    const s = shake(t, 1.0 + (sq > 0 && sq < 1 ? 1.5 : 0), 22);
    place(c, [x * 0.6 + 4.0 + s[0], 2.2 + s[1], 15.5], [x * 0.7 + 1.2, 1.1, 0]);
    return { dof: { focus: 10.5, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.5 };
  } };
}
// 23  "dibuat berat dan berlapis baja": orbit around the tank, turret turning
function g23(ctx) {
  const scene = mk(ctx, 10); floor(scene); const k = mkTank(scene, 0);
  const gl = glowSprite(0xffffff, 1.4); scene.add(gl);
  const c = cam(42);
  return { scene, camera: c, update(t) {
    k.turret.rotation.y = 0.5 * Math.sin(t * 0.7);
    const a = lerp(-0.4, 1.4, easeInOut(range(t, 0, 3.62))); const s = shake(t, 0.4, 23);
    gl.position.set(Math.cos(a + 0.5) * 3.2, 1.4, Math.sin(a + 0.5) * 1.8); gl.material.opacity = 0.6 + 0.3 * Math.sin(t * 5);
    place(c, [Math.cos(a) * 16 + s[0], lerp(1.6, 3.4, easeInOut(range(t, 0, 3.62))) + s[1], Math.sin(a) * 16 + 0.1], [0, 1.2, 0]);
    return { dof: { focus: 11.5, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.7 };
  } };
}
// 24  a cannonball bounces off the hull
function g24(ctx) {
  const scene = mk(ctx, 14); floor(scene); const k = mkTank(scene, 0); const cn = cannon(); cn.position.set(-0.6, 0, 6.5); cn.rotation.y = Math.PI / 2; scene.add(cn);
  const ball = cannonball(0.16); scene.add(ball);
  const puff = smoke(12, 24, { size: 0.7, rise: 0.4, spread: 0.6, life: 1.6, color: 0xd3d8de, opacity: 0.6 }); puff.position.set(-0.6, 0.6, 5.4); scene.add(puff);
  const sp = sparks(70, { speed: 2.8, spread: 1.6, gravity: -5, life: 0.6, size: 0.035, seed: 25, dir: V(0, 0.6, 0.8) }); sp.position.set(-0.6, 1.3, 1.95); scene.add(sp);
  const fl = glowSprite(0xffd9a0, 2); fl.position.set(-0.6, 1.3, 2.2); scene.add(fl);
  const c = cam(48);
  return { scene, camera: c, update(t) {
    const T1 = 0.6, TH = 0.95, T2 = 2.5, TH2 = 2.85;
    const second = t >= T2 - 0.1, t0 = second ? T2 : T1, th = second ? TH2 : TH;
    let p = null;
    if (t >= t0 && t < th) { const q = (t - t0) / (th - t0); p = V(-0.6, lerp(0.6, 1.3, q), lerp(5.4, 2.0, q)); }
    else if (t >= th) { const it = t - th; p = V(-0.6 + 0.8 * it, 1.3 + 3.2 * it - 4.9 * it * it, 2.0 + 2.6 * it); }
    ball.visible = !!p && p.y > 0.05; if (p) ball.position.set(p.x, Math.max(0.16, p.y), p.z);
    puff.update(t - t0); const itx = t - th; sp.update(itx); fl.material.opacity = itx > 0 ? Math.exp(-itx * 8) * 0.8 : 0; fl.scale.setScalar(2 + 3 * range(itx, 0, 0.3));
    cn.position.z = 6.5 + (t > t0 ? 0.3 * Math.exp(-(t - t0) * 6) : 0);
    k.roll(0);
    const s = shake(t, itx > 0 && itx < 0.8 ? 2.5 * Math.exp(-itx * 3) : 0.5, 24);
    place(c, [-3.8 + s[0], 2.6 + s[1], 12.8], [-0.6, 1.0, 3.2]);
    return { dof: { focus: 9, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.7 };
  } };
}
// 25  "Jadi, bisakah banteng menghentikan tank?" back to the opening frame
function g25(ctx) {
  const scene = mk(ctx, 14); floor(scene); const { b, k } = faceOff(scene, 8, -3);
  const sm = smoke(8, 3, { size: 0.5, rise: 0.8, spread: 0.3, life: 1.6, color: 0xeeeeee, opacity: 0.4 }); sm.position.set(-1.6, 1.3, 0.2); scene.add(sm);
  const c = cam(46);
  return { scene, camera: c, update(t) {
    idleBull(b, t, 0.9); b.lower(0.12 + 0.1 * Math.sin(t * 4)); b.legs[1].rotation.z = 0.5 * Math.max(0, Math.sin(t * 4)); k.roll(t * 0.2); k.turret.rotation.y = 0.04 * Math.sin(t);
    sm.update(t % 1.4);
    const kk = easeInOut(range(t, 0, 3.04)), s = shake(t, 0.5, 25);
    place(c, [lerp(-9.5, -8.7, kk) + s[0], lerp(2.0, 1.8, kk) + s[1], lerp(2.6, 2.0, kk)], [3.0, 1.7, 0]);
    return { dof: { focus: 9, aperture: 0.002, maxblur: 0.008 }, bloom: 0.35 };
  } };
}
// 26  "Tidak." slow-motion hit on the tank's nose
function g26(ctx) {
  const scene = mk(ctx, 10); floor(scene); const k = mkTank(scene, 4.5, 0, Math.PI); const b = mkBull(scene, -4, 0, 0);
  const sp = sparks(90, { speed: 3, spread: 1.6, gravity: -4, life: 0.9, size: 0.04, seed: 26, dir: V(-1, 0.6, 0.3) }); sp.position.set(-0.1, 1.2, 0); scene.add(sp);
  const fl = glowSprite(0xffffff, 3); fl.position.set(-0.1, 1.3, 0.5); scene.add(fl);
  const rg = rings(scene, 3); const dust = smoke(14, 26, { size: 0.9, rise: 0.5, spread: 2.0, life: 1.8, color: 0xcdb99a, opacity: 0.5 }); dust.position.set(-0.4, 0.1, 0); scene.add(dust);
  const c = cam(44);
  return { scene, camera: c, update(t) {
    const tt = t * 0.55; const p = easeIn(range(tt, 0, 0.4)); const hitT = 0.4;
    const x = lerp(-4, -2.15, p) - 0.9 * easeOut(range(tt, hitT, 0.66)); b.position.x = x; runBull(b, x * 1.5, 1, 0.7 * (1 - range(tt, 0.38, 0.45)));
    b.rotation.z = 0.5 * Math.sin(Math.PI * range(tt, hitT, 0.66));
    const it = Math.max(0, tt - hitT) * 1.4; sp.update(it); dust.update(it); fl.material.opacity = it > 0 ? Math.exp(-it * 5) * 0.75 : 0; fl.scale.setScalar(3 + 5 * range(it, 0, 0.4));
    rg.update(V(-0.1, 1.2, 0), V(1, 0, 0), t, 0.9, 2.4, it > 0 && it < 0.7 ? 0.9 : 0); k.roll(0);
    const s = shake(t, it > 0 ? 3.5 * Math.exp(-it * 2) : 0.5, 26);
    place(c, [-2.2 + s[0], 1.7 + s[1], 10.2], [-0.4, 1.2, 0]);
    return { dof: { focus: 6.5, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.9 };
  } };
}
// 27  the bull is dazed, stars circle its head
function g27(ctx) {
  const scene = mk(ctx, 8); floor(scene); const b = mkBull(scene, 0, 0, 0.5); const k = mkTank(scene, 6.5, -4.5, Math.PI + 0.2);
  const stars = []; for (let i = 0; i < 5; i++) { const g = glowSprite(0xffb800, 0.22); scene.add(g); stars.push(g); }
  const c = cam(40);
  return { scene, camera: c, update(t) {
    b.walk(0, 0); b.lower(0.55 + 0.04 * Math.sin(t * 3)); b.mood(-0.6); b.tail.rotation.z = 0.1; b.rotation.z = 0.06 * Math.sin(t * 2.2); b.position.y = 0; k.roll(t * 0.3); k.position.x = 6.5 - 0.5 * t;
    stars.forEach((g, i) => { const a = t * 4 + i * 1.256; g.position.set(1.35 + Math.cos(a) * 0.5, 2.15 + 0.06 * Math.sin(a * 2), Math.sin(a) * 0.5); g.material.opacity = 0.9; });
    const kk = easeInOut(range(t, 0, 1.65)), s = shake(t, 0.5, 27);
    place(c, [lerp(5.0, 4.2, kk) + s[0], 1.5 + s[1], lerp(3.6, 3.0, kk)], [1.0, 1.3, 0]);
    return { dof: { focus: 4.8, aperture: 0.003, maxblur: 0.009 }, bloom: 0.5 };
  } };
}
// 28  the tank carries on, the bull behind it
function g28(ctx) {
  const scene = mk(ctx, 14); floor(scene); const b = mkBull(scene, -3.5, 1.0, 0.3); const k = mkTank(scene, -4, -2.5, 0); const trail = dustTrail(scene, [-6, -3, 0, 3, 6, 9], 280);
  const c = cam(50);
  return { scene, camera: c, update(t) {
    const x = -4 + 1.8 * t; k.position.x = x; k.roll(x); k.turret.rotation.y = 0.1;
    b.walk(0, 0); b.lower(0.5); b.mood(-0.4); b.rotation.z = 0.04 * Math.sin(t * 2);
    trail.forEach(({ s, x: tx }) => s.update(Math.max(-1, (x - 3 - tx) / 2.5)));
    const s = shake(t, 0.4, 28);
    place(c, [lerp(-0.5, 2.5, easeInOut(range(t, 0, 3.0))) + s[0], 1.5 + s[1], 10.5], [lerp(-1.5, 3.5, easeInOut(range(t, 0, 3.0))), 1.3, -0.8]);
    return { dof: { focus: 10.5, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.4 };
  } };
}

const BUILD = [g1, g2, g3, g4, g5, g6, g7, g8, g9, g10, g11, g12, g13, g14, g15, g16, g17, g18, g19, g20, g21, g22, g23, g24, g25, g26, g27, g28];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
