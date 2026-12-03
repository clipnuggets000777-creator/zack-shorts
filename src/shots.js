import * as THREE from 'three';
import { makeHuman } from './human.js';
import { elephant, ironFence, electricFence, log, cow, acacia, beehive, bees, trenchField, car, smoke, sparks, glowSprite, streak } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake, ikArm } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[11.98, 12.12, 12.30, 12.52], [65.8, 66.3, 66.45, 66.55]];

// =============== helpers ===============
const mk = (ctx, sh = 8, sun = [-3, 7, 6]) => ctx.makeStage({ shadowSize: sh, sunDir: sun });
const STAND = { lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07] };
function standPose(h, t, extra = {}) { const p = { ...STAND, ...extra }; p.chest = [Math.sin(t * 1.6) * 0.012 + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0]; h.setPose(p); }
function runPose(h, ph, lean = 0.15) {
  const s = Math.sin(ph), c = Math.cos(ph);
  h.setPose({ chest: [-lean, 0, 0], lSh: [0.9 * s, 0, 0.1], rSh: [-0.9 * s, 0, -0.1], lEl: [-1.0, 0, 0], rEl: [-1.0, 0, 0],
    lHip: [-0.9 * s, 0, 0.07], rHip: [0.9 * s, 0, -0.07], lKn: [0.25 + 0.9 * Math.max(0, -s), 0, 0], rKn: [0.25 + 0.9 * Math.max(0, s), 0, 0], drop: -0.04 * Math.abs(c) });
}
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
function ele(scene, x = 0, z = 0, yaw = 0) { const e = elephant(); e.position.set(x, 0, z); e.rotation.y = yaw; scene.add(e); return e; }
function eRun(e, x, speed = 1, amp = 0.55) { e.position.x = x; const ph = x * 2.1; e.walk(ph, amp); e.position.y = Math.abs(Math.sin(ph)) * 0.05 * speed; }
function trees(scene, spots) { for (const [x, z, h] of spots) { const t = acacia(h); t.position.set(x, 0, z); scene.add(t); } }
function rings(scene, n = 3, color = 0xff2a2a) {
  const arr = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); scene.add(m); arr.push(m); }
  return { update(pos, nrm, t, speed = 0.8, maxR = 0.9, amp = 0.9) { arr.forEach((m, i) => { const ph = (((t * speed + i / arr.length) % 1) + 1) % 1; m.position.copy(pos); m.quaternion.setFromUnitVectors(V(0, 0, 1), nrm); m.scale.setScalar(0.04 + ph * maxR); m.material.opacity = (1 - ph) * amp; }); } };
}
function dustTrail(scene, xs, seed) { return xs.map((x, i) => { const s = smoke(8, seed + i, { size: 0.55, rise: 0.35, spread: 0.9, life: 1.8, color: 0xcdb99a, opacity: 0.5 }); s.position.set(x, 0.1, 0); scene.add(s); return { s, x }; }); }
const DUST = new THREE.Color(0.55, 0.4, 0.22);

// =============== shots ===============
// 1  hook: bars in the foreground, an elephant ambling toward the fence
function g1(ctx) {
  const scene = mk(ctx, 12); const f = ironFence(9); scene.add(f); const e = ele(scene, -9); trees(scene, [[-14, -5, 3.4], [-12, 5, 3]]);
  const c = cam(40);
  return { scene, camera: c, update(t) {
    eRun(e, -9 + t * 1.1, 0.5, 0.4); e.flap(0.12 * Math.sin(t * 2)); e.tail.rotation.z = 0.2 * Math.sin(t * 3);
    const k = easeInOut(range(t, 0, 2.47)), s = shake(t, 0.5, 1);
    place(c, [lerp(3.6, 3.0, k) + s[0], lerp(1.2, 1.3, k) + s[1], lerp(0.8, 0.5, k)], [-5, 1.5, 0]);
    return { dof: { focus: 10, aperture: 0.002, maxblur: 0.008 }, bloom: 0.35 };
  } };
}
// 2  farmer pats the fence
function g2(ctx) {
  const scene = mk(ctx, 5); const f = ironFence(9); scene.add(f); const fm = person(scene, 'vest', 0.95, 0, -Math.PI / 2); const e = ele(scene, -8); e.flap(0.1);
  const c = cam(38);
  return { scene, camera: c, update(t) {
    const hit = Math.max(0, Math.sin(t * 7.5)) * 0.04;
    standPose(fm, t, { rSh: [-0.2, 0, -0.3], rEl: [-1.4, 0, 0], neck: [0, 0.25 * Math.sin(t * 2), 0] }); fm.setMouth(0.15 + 0.1 * Math.sin(t * 6));
    fm.root.updateMatrixWorld(true);
    ikArm(fm, 'l', V(0.18 + hit, 1.18 + 0.03 * Math.sin(t * 7.5), -0.15), V(1.2, 1.0, 0.6), V(0, 0, 1).transformDirection(fm.root.matrixWorld));
    const k = easeInOut(range(t, 0, 2.04)), s = shake(t, 0.5, 2);
    place(c, [lerp(3.4, 2.8, k) + s[0], 1.45 + s[1], lerp(3.6, 3.0, k)], [0.5, 1.2, -0.1]);
    return { dof: { focus: 4.5, aperture: 0.003, maxblur: 0.008 }, bloom: 0.4 };
  } };
}
// 3  close-up of the bars, glinting
function g3(ctx) {
  const scene = mk(ctx, 5); const f = ironFence(9); scene.add(f); const e = ele(scene, -6, 0.4); e.walk(0, 0);
  const c = cam(34);
  return { scene, camera: c, update(t) {
    const k = easeInOut(range(t, 0, 1.83));
    place(c, [lerp(1.7, 1.5, k), lerp(0.7, 1.4, k), lerp(-2.6, 1.2, k)], [0, lerp(1.0, 1.35, k), lerp(-1.6, 2.1, k)]);
    return { dof: { focus: 2.8, aperture: 0.004, maxblur: 0.01 }, bloom: 0.6 };
  } };
}
// 4  a man runs into the fence and bounces off
function g4(ctx) {
  const scene = mk(ctx, 6); const f = ironFence(9); scene.add(f); const h = person(scene, 'archer', -5, 0, Math.PI / 2);
  const sp = sparks(30, { speed: 1.2, spread: 1.2, gravity: -4, life: 0.4, size: 0.02, seed: 4, dir: V(-1, 0.5, 0.2) }); sp.position.set(-0.1, 1.2, 0); scene.add(sp);
  const c = cam(44), TH = 1.45;
  return { scene, camera: c, update(t) {
    const it = t - TH;
    if (it < 0) { h.root.position.x = -4.6 + t * 3.0; h.root.rotation.x = 0; runPose(h, t * 12); h.setMouth(0.3); }
    else {
      const b = easeOut(range(it, 0, 0.7)); h.root.position.x = -0.35 - 1.0 * b; h.root.position.y = 0.3 * Math.sin(Math.PI * Math.min(1, it / 0.9));
      h.root.rotation.x = -1.3 * easeOut(range(it, 0, 0.9));
      h.setPose({ ...STAND, lSh: [-1.2, 0, 0.5], rSh: [-1.0, 0, -0.5], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0], neck: [-0.3, 0, 0], lHip: [-0.4, 0, 0.1], rHip: [-0.1, 0, -0.1], lKn: [0.6, 0, 0] }); h.setMouth(0.9);
    }
    f.lean([0, 0, 0.03 * Math.exp(-Math.max(0, it) * 2) * (it > 0 ? 1 : 0), 0, 0]); sp.update(it);
    const s = shake(t, it > 0 ? 3 * Math.exp(-it * 3) : 0.4, 5);
    place(c, [-4.8 + s[0], 1.5 + s[1], 6.6], [-0.7, 1.0, 0]);
    return { dof: { focus: 8.5, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.4 };
  } };
}
// 5  a cow bumps the fence
function g5(ctx) {
  const scene = mk(ctx, 5); const f = ironFence(9); scene.add(f); const cw = cow(); scene.add(cw);
  const c = cam(42), TH = 0.5;
  return { scene, camera: c, update(t) {
    const it = t - TH;
    cw.position.x = it < 0 ? -2.6 + t * 2.6 : -1.3 - 0.8 * easeOut(range(it, 0, 0.45)); cw.walk(it < 0 ? t * 14 : 0, 0.6); cw.position.y = it < 0 ? Math.abs(Math.sin(t * 14)) * 0.03 : 0;
    cw.rotation.z = it > 0 ? 0.12 * Math.exp(-it * 4) * Math.sin(it * 25) : 0;
    f.lean([0, 0, 0.02 * (it > 0 ? Math.exp(-it * 3) : 0), 0, 0]);
    const s = shake(t, it > 0 ? 3 * Math.exp(-it * 3) : 0.4, 6);
    place(c, [-4.0 + s[0], 1.2 + s[1], 5.2], [-1.0, 0.8, 0]);
    return { dof: { focus: 6.0, aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 };
  } };
}
// 6  a car rolls up and stops against the fence
function g6(ctx) {
  const scene = mk(ctx, 8); const f = ironFence(9); scene.add(f); const cr = car(0x3b82d6); cr.rotation.y = 0; scene.add(cr);
  const c = cam(42);
  return { scene, camera: c, update(t) {
    const x = -6.4 + 4.2 * easeOut(range(t, 0, 1.9)) + 0.0; cr.position.set(Math.min(x, -1.95 + 0.0) - (x > -1.95 ? 0 : 0), 0, 0);
    cr.position.x = -6.4 + 4.35 * easeOut(range(t, 0, 1.9)); cr.rotation.z = 0.02 * Math.exp(-Math.max(0, t - 1.9) * 4) * Math.sin(t * 20);
    f.lean([0, 0, 0.01, 0, 0]);
    const k = easeInOut(range(t, 0, 2.21)), s = shake(t, 0.5, 7);
    place(c, [lerp(-5.5, -5.0, k) + s[0], 1.6 + s[1], lerp(9.2, 8.6, k)], [-1.8, 0.9, 0]);
    return { dof: { focus: 10.5, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.4 };
  } };
}
// 7  "Tapi..." the elephant, low and big, behind the fence
function g7(ctx) {
  const scene = mk(ctx, 9); const f = ironFence(9); scene.add(f); const e = ele(scene, -3.9); trees(scene, [[-9, 6, 3.4], [-10, -6, 3]]);
  const c = cam(46);
  return { scene, camera: c, update(t) {
    e.walk(Math.sin(t * 1.2) * 0.4, 0.1); e.flap(0.15 + 0.12 * Math.sin(t * 3)); e.mood(0.45); e.trunk([-0.1, -0.05, -0.05, 0, 0, 0.05, 0.05]); e.tail.rotation.z = 0.25 * Math.sin(t * 3); e.blink(Math.max(0, Math.sin(t * 2.2) - 0.92) * 12);
    const k = easeInOut(range(t, 0, 3.34)), s = shake(t, 0.5, 8);
    place(c, [lerp(6.8, 5.6, k) + s[0], lerp(0.5, 0.9, k) + s[1], lerp(0.8, 0.4, k)], [-3.9, lerp(1.5, 1.9, k), 0]);
    return { dof: { focus: lerp(9.4, 8.2, k), aperture: 0.0025, maxblur: 0.01 }, bloom: 0.4 };
  } };
}
// 8  scale: a farmer next to the elephant
function g8(ctx) {
  const scene = mk(ctx, 8); const e = ele(scene, 0); const fm = person(scene, 'vest', 3.0, 0.3, -Math.PI / 2 + 0.3);
  const c = cam(56);
  return { scene, camera: c, update(t) {
    e.walk(0, 0); e.flap(0.08 * Math.sin(t * 2)); e.trunk([0.12, 0.1, 0.1, 0.14, 0.18, 0.2, 0.24]); e.tail.rotation.z = 0.2 * Math.sin(t * 2.5);
    standPose(fm, t, { neck: [-0.5, 0, 0], head: [-0.2, 0, 0], rSh: [-0.5, 0, -0.5], rEl: [-1.2, 0, 0] }); fm.setMouth(0.4);
    const k = easeInOut(range(t, 0, 4.47)), s = shake(t, 0.4, 9);
    place(c, [lerp(0.2, 0.8, k) + s[0], lerp(1.0, 2.0, k) + s[1], 13.5], [0.7, lerp(1.1, 2.0, k), 0]);
    return { dof: { focus: 13.5, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.4 };
  } };
}
// 9  a seesaw: the elephant balances four cars
function g9(ctx) {
  const scene = mk(ctx, 9); const M = new THREE.MeshStandardMaterial({ color: 0x9c7a4f, roughness: 0.8 }), Fm = new THREE.MeshStandardMaterial({ color: 0x6b6f78, roughness: 0.6 });
  const plank = new THREE.Mesh(new THREE.BoxGeometry(7, 0.2, 3.4), M); plank.position.y = 1.0; plank.castShadow = plank.receiveShadow = true; scene.add(plank);
  const ful = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.9, 3.4), Fm); ful.position.y = 0.45; ful.castShadow = true; scene.add(ful);
  const e = ele(scene, -2.1, 0); e.position.y = 1.1; const cols = [0xd8403a, 0x3b82d6, 0xf2b705, 0xf4f4f4]; const cars = [];
  cols.forEach((col, i) => { const cr = car(col); cr.position.set(2.0, 1.1 + (i < 2 ? 0 : 1.45), i % 2 ? -0.85 : 0.85); cr.rotation.y = Math.PI; scene.add(cr); cars.push(cr); });
  const c = cam(52);
  return { scene, camera: c, update(t) {
    const tilt = 0.12 * Math.sin(t * 5) * Math.exp(-t * 1.2); plank.rotation.z = tilt; e.rotation.z = tilt * 0.0; e.walk(0, 0); e.flap(0.1); e.tail.rotation.z = 0.25 * Math.sin(t * 3);
    cars.forEach((cr, i) => { cr.rotation.z = tilt * 0.4; }); 
    const k = easeInOut(range(t, 0, 2.2)), s = shake(t, 0.5, 10);
    place(c, [lerp(1.0, -0.4, k) + s[0], 3.0 + s[1], lerp(19, 17.5, k)], [0, 2.3, 0]);
    return { dof: { focus: 18, aperture: 0.001, maxblur: 0.005 }, bloom: 0.4 };
  } };
}
// 10  "saat menyerbu": the elephant winds up, trumpets, stomps
function g10(ctx) {
  const scene = mk(ctx, 8); const e = ele(scene, -4.8); const dust = smoke(14, 10, { size: 0.5, rise: 0.4, spread: 1.4, life: 1.7, color: 0xcdb99a, opacity: 0.5 }); dust.position.set(-3.5, 0.1, 0); scene.add(dust);
  trees(scene, [[-12, -5, 3.2]]);
  const c = cam(50);
  return { scene, camera: c, update(t) {
    const k = easeOut(range(t, 0, 0.9)); e.trunk([0.45 * k + 0.1, 0.45 * k, 0.4 * k, 0.4 * k, 0.3 * k, 0.2 * k, 0.1]); e.flap(0.5 * k + 0.1 * Math.sin(t * 12)); e.mood(0.6 * k);
    e.position.y = 0.12 * Math.sin(range(t, 0.9, 1.2) * Math.PI); e.legs[0].rotation.z = -0.3 * k; e.walk(t > 1.2 ? (t - 1.2) * 9 : 0, t > 1.2 ? 0.5 : 0.01); e.position.x = -4.8 + Math.max(0, t - 1.2) * 1.5;
    dust.update(Math.max(0, t - 1.0));
    const s = shake(t, t > 1.0 ? 3 : 0.5, 11);
    place(c, [lerp(-1.0, -1.6, k) + s[0], 1.0 + s[1], 9.6], [-4.2, 1.6, 0]);
    return { dof: { focus: 9.6, aperture: 0.003, maxblur: 0.01 }, bloom: 0.4 };
  } };
}
// 11  the charge, tracked from the side
function g11(ctx) {
  const scene = mk(ctx, 12); const e = ele(scene, -5); const xs = [-3.5, -1.5, 0.5, 2.5, 4.5, 6.5]; const trail = dustTrail(scene, xs, 30);
  const c = cam(54);
  return { scene, camera: c, update(t) {
    const x = -5 + 3.4 * t + 0.9 * t * t * 0.5; eRun(e, x, 1.3, 0.75); e.trunk([0.35, 0.3, 0.3, 0.3, 0.25, 0.2, 0.15]); e.flap(0.45 + 0.2 * Math.sin(t * 14)); e.mood(0.6); e.tail.rotation.z = 0.5 + 0.2 * Math.sin(t * 10);
    trail.forEach(({ s, x: tx }) => s.update(Math.max(-1, (x - tx) / 3.4)));
    const s = shake(t, 1.5, 12);
    place(c, [x * 0.85 + 1.5 + s[0], 1.3 + s[1], 12.5], [x * 0.9 + 1.2, 1.5, 0]);
    return { dof: { focus: 12.5, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.45 };
  } };
}
// 12  energy: head-on charge with red force rings
function g12(ctx) {
  const scene = mk(ctx, 9); const e = ele(scene, -14); e.rotation.y = 0; const rg = rings(scene, 4);
  const c = cam(42); const lines = []; for (let i = 0; i < 14; i++) { const l = streak(0xffffff); scene.add(l); lines.push({ l, z: (i * 0.73 % 6) - 3, y: 0.2 + (i * 0.37 % 2.8), o: (i * 0.618) % 1 }); }
  return { scene, camera: c, update(t) {
    const x = -13 + 8 * easeIn(range(t, 0, 2.55)) + 2 * t; eRun(e, x, 1.3, 0.7); e.trunk([0.3, 0.25, 0.25, 0.25, 0.2, 0.2, 0.15]); e.flap(0.5 + 0.2 * Math.sin(t * 14)); e.mood(0.6);
    rg.update(V(x + 3.2, 1.4, 0), V(1, 0, 0), t, 1.2, 1.8, 0.8);
    lines.forEach(({ l, z, y, o }) => { const xx = x + 4 + (((t * 14 + o * 12) % 12)); l.set(V(xx, y, z), V(xx + 3, y, z), 0.012, 0.3); });
    const s = shake(t, 1.0, 13);
    place(c, [3.5 + s[0], 0.9 + s[1], 0.6], [-4, 1.5, 0]);
    return { dof: { focus: 8, aperture: 0.002, maxblur: 0.008 }, bloom: 0.7 };
  } };
}
// 13  the small car at 50 km/h
function g13(ctx) {
  const scene = mk(ctx, 9); const cr = car(0xd8403a); cr.rotation.y = -Math.PI / 2; scene.add(cr); const rg = rings(scene, 3);
  const lines = []; for (let i = 0; i < 16; i++) { const l = streak(0xffffff); scene.add(l); lines.push({ l, x: ((i * 0.73) % 5) - 2.5, y: 0.2 + (i * 0.37 % 2.4), o: (i * 0.618) % 1 }); }
  const c = cam(40);
  return { scene, camera: c, update(t) {
    const z = lerp(-16, -0.5, easeOut(range(t, 0, 3.0))); cr.position.set(0, 0, z); const sp = 1 - easeOut(range(t, 0, 3.0)) * 0.85;
    rg.update(V(0, 0.8, z + 1.9), V(0, 0, 1), t, 1.0, 1.4, 0.7 * sp + 0.2);
    lines.forEach(({ l, x, y, o }) => { const zz = (((t * 12 + o * 26) % 26) + 26) % 26 - 13 + 2; l.set(V(x, y, zz), V(x, y, zz - 3.5 * sp - 0.2), 0.012, 0.35 * sp); });
    const s = shake(t, 0.8 * sp + 0.2, 14);
    place(c, [0.8 + s[0], lerp(0.9, 1.1, easeInOut(range(t, 0, 3.0))) + s[1], 6.2], [0, 0.85, 0]);
    return { dof: { focus: 6, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.6 };
  } };
}
// 14  the weak part is not the iron: camera slides from the bars down to the post foot
function g14(ctx) {
  const scene = mk(ctx, 5); const f = ironFence(9); scene.add(f);
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 16), new THREE.MeshStandardMaterial({ color: 0x7a5636, roughness: 1 })); mound.scale.set(1.3, 0.22, 1.3); mound.position.set(0, 0.03, 0); scene.add(mound);
  const gl = glowSprite(0xff2a2a, 0.5); gl.position.set(0, 0.12, 0.2); scene.add(gl);
  const c = cam(34);
  return { scene, camera: c, update(t) {
    const k = easeInOut(range(t, 0, 2.42)); gl.material.opacity = smooth(range(t, 0.9, 1.4)) * (0.55 + 0.35 * Math.sin(t * 9)); gl.scale.setScalar(0.5 + 0.1 * Math.sin(t * 9));
    place(c, [lerp(2.2, 1.5, k), lerp(1.5, 0.4, k), lerp(1.5, 0.9, k)], [0, lerp(1.3, 0.2, k), 0]);
    return { dof: { focus: lerp(2.7, 1.8, k), aperture: 0.004, maxblur: 0.01 }, bloom: 0.5 };
  } };
}
// 15  the post is torn out of the ground
function g15(ctx) {
  const scene = mk(ctx, 6); const f = ironFence(9); scene.add(f); const e = ele(scene, -2.55);
  const sp = sparks(60, { speed: 1.8, spread: 1.4, gravity: -5, life: 0.8, size: 0.04, seed: 15, dir: V(0.2, 1, 0.3), color: [0.5, 0.35, 0.2] }); sp.position.set(0, 0.05, 0); scene.add(sp);
  const dust = smoke(10, 15, { size: 0.35, rise: 0.4, spread: 0.8, life: 1.6, color: 0xb59972, opacity: 0.55 }); dust.position.set(0, 0.1, 0); scene.add(dust);
  const c = cam(38);
  return { scene, camera: c, update(t) {
    const p = easeIn(range(t, 0.2, 1.5)); e.walk(Math.sin(t * 10) * 0.3, 0.12); e.mood(0.6); e.flap(0.2); e.trunk([-0.35, -0.4, -0.45, -0.45, -0.35, -0.25, -0.15]);
    e.position.x = -2.55 + 0.25 * p; const ang = 0.55 * p;
    f.lean([0.05 * p, 0.2 * p, ang, 0.2 * p, 0.05 * p]); f.posts[2].position.y = 0.2 * p; f.posts[2].position.x = 0.1 * p;
    sp.update(t - 0.9); dust.update(t - 0.9);
    const s = shake(t, t > 0.9 ? 3 : 0.5, 16);
    place(c, [3.0 + s[0], 1.2 + s[1], 3.6], [-0.4, 0.6, 0]);
    return { dof: { focus: 4.6, aperture: 0.003, maxblur: 0.01 }, bloom: 0.5 };
  } };
}
// 16  the rail joint pops
function g16(ctx) {
  const scene = mk(ctx, 6); const f = ironFence(9); scene.add(f); const e = ele(scene, -2.2);
  const sp = sparks(50, { speed: 2.4, spread: 1.2, gravity: -5, life: 0.6, size: 0.03, seed: 16, dir: V(0.3, 0.7, 0.8), color: [1, 0.75, 0.25] }); sp.position.set(0, 1.35, 0.3); scene.add(sp);
  const c = cam(36);
  return { scene, camera: c, update(t) {
    const pop = easeIn(range(t, 0.3, 0.7)), fall = easeIn(range(t, 0.7, 1.22)); e.walk(Math.sin(t * 9) * 0.25, 0.1); e.mood(0.6); e.flap(0.25); e.trunk([-0.35, -0.4, -0.45, -0.45, -0.35, -0.25, -0.15]);
    f.lean([0.05, 0.3, 0.7, 0.3, 0.05]); f.posts[2].position.set(0.15, 0.25, 0);
    f.posts[2].section.rotation.set(-0.6 * pop - 0.8 * fall, 0.25 * pop, 0.15 * pop); f.posts[2].section.position.y = -0.1 * fall;
    sp.update(t - 0.35);
    const s = shake(t, t > 0.35 ? 3 * Math.exp(-(t - 0.35) * 2) : 0.5, 17);
    place(c, [3.2 + s[0], 1.6 + s[1], 2.8], [0, 1.2, 0.3]);
    return { dof: { focus: 4.2, aperture: 0.004, maxblur: 0.01 }, bloom: 0.6 };
  } };
}
// 17  the whole fence goes down, the elephant walks over it
function g17(ctx) {
  const scene = mk(ctx, 10); const f = ironFence(9); scene.add(f); const e = ele(scene, -2.6);
  const dust = smoke(16, 17, { size: 0.7, rise: 0.5, spread: 2.4, life: 2.2, color: 0xcdb99a, opacity: 0.5 }); dust.position.set(0.5, 0.1, 0); scene.add(dust);
  const c = cam(48);
  return { scene, camera: c, update(t) {
    const p = easeIn(range(t, 0, 1.0)); const a = 1.5 * p;
    f.lean([a, a * 0.97, a, a * 0.97, a]); f.posts.forEach((q, i) => { q.position.y = 0.05 * p; }); 
    const x = -2.6 + 3.8 * easeInOut(range(t, 0.3, 1.72)); eRun(e, x, 0.6, 0.5); e.mood(0.3); e.flap(0.2 + 0.1 * Math.sin(t * 8)); { const q = smooth(range(t, 0.7, 1.4)); e.trunk([-0.35, -0.4, -0.45, -0.45, -0.35, -0.25, -0.15].map((a, i) => lerp(a, [0.12, 0.1, 0.1, 0.14, 0.18, 0.2, 0.24][i], q))); }
    dust.update(t - 0.5);
    const k = easeInOut(range(t, 0, 1.72)), s = shake(t, 1.2 * (1 - k) + 0.5, 18);
    place(c, [lerp(4.2, 5.2, k) + s[0], lerp(1.8, 2.0, k) + s[1], 8.5], [0.4, 1.2, 0]);
    return { dof: { focus: 9, aperture: 0.0012, maxblur: 0.005 }, bloom: 0.45 };
  } };
}
// 18  "Gajah juga pintar": a thinking elephant with an idea
function g18(ctx) {
  const scene = mk(ctx, 5); const e = ele(scene, 0, 0, 0.5);
  const bulb = new THREE.Group(); const gl = glowSprite(0xffe27a, 0.6); bulb.add(gl);
  const bb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 16), new THREE.MeshStandardMaterial({ color: 0xfff1a8, emissive: 0xffd23a, emissiveIntensity: 2 })); bulb.add(bb);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.07, 12), new THREE.MeshStandardMaterial({ color: 0x777c88, metalness: 0.8, roughness: 0.3 })); base.position.y = -0.12; bulb.add(base);
  bulb.position.set(1.7, 3.35, 0.4); scene.add(bulb);
  const c = cam(32);
  return { scene, camera: c, update(t) {
    e.walk(0, 0); e.mood(-0.35); e.flap(0.05); e.trunk([0.4, 0.5, 0.6, 0.7, 0.7, 0.6, 0.5]); e.blink(t < 0.4 ? 0.7 : 0);
    const on = smooth(range(t, 0.45, 0.6)); bb.material.emissiveIntensity = 2.5 * on; gl.material.opacity = 0.85 * on; gl.scale.setScalar(0.8 + 0.2 * Math.sin(t * 14)); bulb.scale.setScalar(0.4 + 0.6 * easeOut(range(t, 0.4, 0.8))); bulb.visible = t > 0.4;
    const s = shake(t, 0.5, 19);
    place(c, [lerp(8.0, 7.2, range(t, 0, 0.98)) + s[0], 2.6 + s[1], 5.0], [1.6, 2.5, 0.2]);
    return { dof: { focus: 9.0, aperture: 0.004, maxblur: 0.01 }, bloom: 0.6 };
  } };
}
// 19  "Ia tidak hanya menabrak": calm, head tilted, just looking at the fence
function g19(ctx) {
  const scene = mk(ctx, 8); const f = ironFence(9); scene.add(f); const e = ele(scene, -2.9);
  const c = cam(56);
  return { scene, camera: c, update(t) {
    e.walk(0, 0); e.rotation.y = 0.1 * Math.sin(t * 3); e.mood(0.1); e.flap(0.12 + 0.08 * Math.sin(t * 4)); e.trunk([0.1, 0.05, 0.05, 0.1, 0.12, 0.14, 0.16]); e.tail.rotation.z = 0.2 * Math.sin(t * 2.5);
    const s = shake(t, 0.5, 20);
    place(c, [lerp(-2.4, -1.9, range(t, 0, 1.01)) + s[0], 1.6 + s[1], 10.6], [-2.0, 1.4, 0]);
    return { dof: { focus: 10.6, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.4 };
  } };
}
// 20  pushing with the forehead until the fence gives up
function g20(ctx) {
  const scene = mk(ctx, 8); const f = ironFence(9); scene.add(f); const e = ele(scene, -2.55);
  const dust = smoke(10, 20, { size: 0.5, rise: 0.4, spread: 1.2, life: 1.8, color: 0xcdb99a, opacity: 0.45 }); dust.position.set(0, 0.1, 0); scene.add(dust);
  const c = cam(56);
  return { scene, camera: c, update(t) {
    const p = easeIn(range(t, 0.3, 2.9)), jolt = Math.sin(t * 18) * 0.01 * (1 - p * 0.5);
    e.walk(Math.sin(t * 6) * 0.5, 0.2 + 0.15 * p); e.position.x = -2.55 + 0.35 * p + jolt; e.position.y = 0.03 * Math.abs(Math.sin(t * 6)); e.rotation.z = 0.05 * p; e.mood(0.5); e.flap(0.2 + 0.05 * Math.sin(t * 6)); e.trunk([0.3, 0.3, 0.3, 0.3, 0.25, 0.2, 0.2]);
    const a = 0.7 * p + (t > 2.9 ? 0.8 * easeIn(range(t, 2.9, 3.4)) : 0);
    f.lean([a * 0.15, a * 0.55, a, a * 0.55, a * 0.15]); f.posts[2].position.y = 0.1 * p;
    dust.update(t - 2.9);
    const s = shake(t, 0.8 + 2 * p, 21);
    place(c, [-1.8 + s[0], 1.5 + s[1], 10.0], [-1.8, 1.3, 0]);
    return { dof: { focus: 10.0, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.4 };
  } };
}
// 21  the elephant picks up a log
function g21(ctx) {
  const scene = mk(ctx, 8); const ef = electricFence(9); scene.add(ef); const e = ele(scene, -4.4); const lg = log(); scene.add(lg); lg.position.set(-2.6, 0.13, 0.2);
  const sp = sparks(24, { speed: 0.8, spread: 0.8, gravity: -1, life: 0.3, size: 0.02, seed: 21, dir: V(0, 1, 0), color: [0.6, 0.85, 1] }); scene.add(sp);
  const c = cam(56);
  return { scene, camera: c, update(t) {
    const reach = easeInOut(range(t, 0, 0.7)), lift = easeInOut(range(t, 0.9, 1.7));
    e.walk(0, 0); e.mood(-0.1); e.flap(0.12);
    e.trunk([0.55 * reach + 0.3 * lift, 0.35 * reach + 0.2 * lift, 0.3 * reach + 0.35 * lift, 0.35 * reach + 0.3 * lift, 0.3 * reach + 0.1 * lift, 0.2, 0.1]);
    e.updateMatrixWorld(true); const tp = e.tip.getWorldPosition(new THREE.Vector3());
    if (t < 0.75) lg.position.set(-2.6, 0.13, 0.2); else { lg.position.copy(tp).add(V(0.05, -0.05, 0)); lg.rotation.set(0, 0, 0.0); }
    sp.position.set(0, 1.0 + 0.5 * Math.sin(t * 30), -1 + (t * 7) % 2); sp.update((t * 6) % 0.3);
    const s = shake(t, 0.6, 22);
    place(c, [lerp(-2.0, -2.8, range(t, 0, 1.77)) + s[0], 1.6 + s[1], 10.6], [-2.8, 1.2, 0]);
    return { dof: { focus: 10.6, aperture: 0.002, maxblur: 0.007 }, bloom: 0.4 };
  } };
}
// 22  the log goes across the wires, the wires sag, the elephant steps through
function g22(ctx) {
  const scene = mk(ctx, 8); const ef = electricFence(9); scene.add(ef); const e = ele(scene, -3.2); const lg = log(); scene.add(lg);
  const zap = glowSprite(0x9fd4ff, 0.7); zap.position.set(0, 1.4, 0); scene.add(zap);
  const sp = sparks(60, { speed: 2.2, spread: 1.2, gravity: -3, life: 0.5, size: 0.025, seed: 22, dir: V(0, 1, 0.3), color: [0.6, 0.85, 1] }); sp.position.set(0, 1.45, 0); scene.add(sp);
  const c = cam(52);
  return { scene, camera: c, update(t) {
    const th = easeIn(range(t, 0, 0.55)), land = t > 0.7;
    e.walk(t > 1.1 ? (t - 1.1) * 8 : 0, 0.4); e.position.x = -3.2 + (t > 1.1 ? (t - 1.1) * 1.8 : 0); e.mood(0.2); e.flap(0.2);
    e.trunk([0.55 - 0.45 * th, 0.35 - 0.3 * th, 0.35 - 0.3 * th, 0.3 - 0.2 * th, 0.2, 0.1, 0.1]);
    e.updateMatrixWorld(true); const tp = e.tip.getWorldPosition(new THREE.Vector3());
    if (!land) lg.position.copy(tp).add(V(0.1 + 1.0 * th, 0.1 * th, 0)); else lg.position.set(0, 1.35 - 0.12 * easeOut(range(t, 0.7, 1.0)), 0);
    const dip = easeOut(range(t, 0.7, 1.0));
    ef.posts.forEach(p => { if (p.section) p.section.wires.forEach((w, i) => { w.position.y = w.userData.y0 - dip * 0.12 * Math.exp(-i * 0.2); }); });
    zap.material.opacity = t > 0.7 ? Math.exp(-(t - 0.7) * 3) * (0.6 + 0.4 * Math.sin(t * 50)) : 0; sp.update(t - 0.7);
    const s = shake(t, 0.8, 23);
    place(c, [2.2 + s[0], 1.6 + s[1], 7.6], [-1.0, 1.2, 0]);
    return { dof: { focus: 7.8, aperture: 0.002, maxblur: 0.008 }, bloom: 0.6 };
  } };
}
// 23  the farmer thinks
function g23(ctx) {
  const scene = mk(ctx, 6); const fm = person(scene, 'vest', 0, 0, 0.35); trees(scene, [[-4, -5, 3.2], [5, -6, 3]]);
  const c = cam(34);
  return { scene, camera: c, update(t) {
    standPose(fm, t, { rSh: [-0.8, 0, -0.3], rEl: [-2.0, 0, 0], neck: [0.05, 0.25 * Math.sin(t * 1.5), 0], head: [0, 0.1, 0] }); fm.setMouth(0.2 * smooth(range(t, 0.2, 1.0)));
    fm.root.updateMatrixWorld(true); ikArm(fm, 'r', fm.root.localToWorld(V(0.05, 1.45, 0.17)), fm.root.localToWorld(V(-0.4, 1.2, 0.2)), V(0, 0, 1).transformDirection(fm.root.matrixWorld), 0.3, 0.335);
    const k = easeInOut(range(t, 0, 2.07)), s = shake(t, 0.5, 24);
    place(c, [lerp(1.6, 1.1, k) + s[0], lerp(1.4, 1.5, k) + s[1], lerp(3.6, 2.8, k)], [0, 1.45, 0]);
    return { dof: { focus: 3.5, aperture: 0.004, maxblur: 0.01 }, bloom: 0.4 };
  } };
}
// 24  a wide trench: the elephant can't cross
function g24(ctx) {
  const scene = mk(ctx, 10); const tf = trenchField(12, 8, 2.2, 1.6); scene.add(tf); const e = ele(scene, -2.6);
  const c = cam(46);
  return { scene, camera: c, update(t) {
    e.walk(0, 0); e.mood(0.2); e.flap(0.12 + 0.08 * Math.sin(t * 4)); e.trunk([0.4 + 0.1 * Math.sin(t * 5), 0.4, 0.35, 0.3, 0.25, 0.2, 0.15]); e.rotation.y = 0.12 * Math.sin(t * 3);
    const k = easeInOut(range(t, 0, 1.03)), s = shake(t, 0.5, 25);
    place(c, [lerp(6.5, 5.5, k) + s[0], lerp(4.5, 3.8, k) + s[1], 10.5], [-0.8, 0.3, 0]);
    return { dof: { focus: 11.5, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.4 };
  } };
}
// 25  a layered electric fence zaps the trunk
function g25(ctx) {
  const scene = mk(ctx, 8); const a = electricFence(9, 1.5, 5, 4); scene.add(a); const b = electricFence(9, 1.5, 5, 4); b.position.x = 1.0; scene.add(b); const e = ele(scene, -3.2);
  const zap = glowSprite(0x9fd4ff, 0.9); zap.position.set(0.05, 1.0, 0); scene.add(zap);
  const sp = sparks(70, { speed: 2.4, spread: 1.4, gravity: -3, life: 0.5, size: 0.025, seed: 25, dir: V(-1, 0.4, 0.3), color: [0.6, 0.85, 1] }); sp.position.set(0.05, 1.0, 0); scene.add(sp);
  const c = cam(52);
  return { scene, camera: c, update(t) {
    const reach = easeInOut(range(t, 0, 0.6)), hit = t > 0.6, rec = hit ? easeOut(range(t, 0.6, 1.2)) : 0;
    e.walk(hit ? (t - 0.6) * -8 : 0, hit ? 0.3 : 0); e.position.x = -3.2 + 0.4 * reach - 0.8 * rec; e.mood(hit ? -0.5 : 0.2); e.flap(hit ? 0.7 : 0.2); e.blink(hit && t < 0.9 ? 1 : 0);
    e.trunk(hit ? [0.1, 0.3, 0.5, 0.7, 0.7, 0.5, 0.3] : [0.2 + 0.2 * reach, 0.2 * reach, 0.2 * reach, 0.2 * reach, 0.15, 0.1, 0.1]);
    zap.material.opacity = hit ? Math.exp(-(t - 0.6) * 5) : 0; zap.scale.setScalar(0.9 + 0.3 * Math.sin(t * 60)); sp.update(t - 0.6);
    const s = shake(t, hit ? 4 * Math.exp(-(t - 0.6) * 4) : 0.5, 26);
    place(c, [4.5 + s[0], 1.6 + s[1], 8.4], [-1.2, 1.2, 0]);
    return { dof: { focus: 9.0, aperture: 0.002, maxblur: 0.008 }, bloom: 0.7 };
  } };
}
// 26  beehive fence: hives hanging on a wire, bees buzzing
function g26(ctx) {
  const scene = mk(ctx, 8); const ef = electricFence(9, 1.5, 5, 2); scene.add(ef); const hv = []; const sw = [];
  for (const z of [-3, -1.5, 0, 1.5, 3]) { const h = beehive(); h.position.set(0.1, 1.1, z); scene.add(h); hv.push(h); const b = bees(10, 0.5, 40 + z); b.position.set(0.1, 1.2, z); scene.add(b); sw.push(b); }
  const c = cam(36);
  return { scene, camera: c, update(t) {
    hv.forEach((h, i) => { h.rotation.z = 0.05 * Math.sin(t * 2 + i); }); sw.forEach(b => b.update(t));
    const k = easeInOut(range(t, 0, 1.71)), s = shake(t, 0.5, 27);
    place(c, [lerp(3.2, 2.4, k) + s[0], 1.4 + s[1], lerp(2.4, 0.9, k)], [0, 1.1, lerp(-0.5, 0.2, k)]);
    return { dof: { focus: 3.0, aperture: 0.004, maxblur: 0.01 }, bloom: 0.5 };
  } };
}
// 27  the elephant is afraid of bees: backs off, ears flapping, swatting
function g27(ctx) {
  const scene = mk(ctx, 8); const ef = electricFence(9, 1.5, 5, 2); scene.add(ef); const h = beehive(); h.position.set(0.1, 1.15, 0.0); scene.add(h);
  const e = ele(scene, -3.3); const sw = bees(34, 1.0, 51); scene.add(sw);
  const c = cam(44);
  return { scene, camera: c, update(t) {
    const flee = easeOut(range(t, 0.2, 2.0)); e.position.x = -3.3 - 2.2 * flee; e.walk(-t * 9 * (flee < 0.99 ? 1 : 0), 0.5); e.position.y = 0.05 * Math.abs(Math.sin(t * 9));
    e.rotation.y = 0.4 * Math.sin(t * 5) * (1 - flee * 0.5); e.mood(-0.55); e.flap(0.7 + 0.35 * Math.sin(t * 16)); e.trunk([0.4, 0.5, 0.6, 0.6, 0.5, 0.4, 0.3].map((v, i) => v + 0.3 * Math.sin(t * 9 + i)));
    e.updateMatrixWorld(true); const hp = e.localToWorld(V(2.1, 2.3, 0)); sw.position.copy(hp); sw.update(t * 1.3);
    h.rotation.z = 0.06 * Math.sin(t * 3);
    const s = shake(t, 1.2, 28);
    place(c, [-0.5 + s[0], 1.5 + s[1], 7.4], [-3.0, 1.5, 0]);
    return { dof: { focus: 7.5, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.4 };
  } };
}
// 28  back to the opening frame, the elephant stares at the fence
function g28(ctx) {
  const scene = mk(ctx, 10); const f = ironFence(9); scene.add(f); const e = ele(scene, -6.4); trees(scene, [[-14, -5, 3.4], [-13, 5, 3]]);
  const c = cam(40);
  return { scene, camera: c, update(t) {
    e.walk(0, 0); e.mood(0.35 * smooth(range(t, 0, 2.5))); e.flap(0.1 + 0.05 * Math.sin(t * 3)); e.tail.rotation.z = 0.2 * Math.sin(t * 3); e.trunk([0.1, 0.06, 0.08, 0.12, 0.16, 0.2, 0.24]);
    const k = easeInOut(range(t, 0, 3.12)), s = shake(t, 0.4, 29);
    place(c, [lerp(3.4, 2.6, k) + s[0], lerp(1.2, 1.3, k) + s[1], lerp(0.8, 0.4, k)], [-6.4, 1.5, 0]);
    return { dof: { focus: lerp(10.0, 9.0, k), aperture: 0.003, maxblur: 0.01 }, bloom: 0.35 };
  } };
}
// 29  "Tidak.": the elephant smashes through in slow motion
function g29(ctx) {
  const scene = mk(ctx, 9); const f = ironFence(9); scene.add(f); const e = ele(scene, -1.9);
  const dust = smoke(18, 29, { size: 0.8, rise: 0.6, spread: 2.0, life: 2.0, color: 0xcdb99a, opacity: 0.55 }); dust.position.set(0, 0.1, 0); scene.add(dust);
  const sp = sparks(90, { speed: 3.0, spread: 1.6, gravity: -4, life: 0.8, size: 0.04, seed: 29, dir: V(1, 0.5, 0), color: [1, 0.8, 0.4] }); sp.position.set(0, 1.0, 0); scene.add(sp);
  const fl = glowSprite(0xffffff, 3); fl.position.set(0, 1.2, 0.2); scene.add(fl);
  const c = cam(46);
  return { scene, camera: c, update(t) {
    const p = easeIn(range(t, 0.05, 0.55)), q = easeOut(range(t, 0.5, 1.04)); const a = 1.5 * p;
    f.lean([a * 0.6, a * 0.9, a, a * 0.9, a * 0.6]); f.posts.forEach(pp => { pp.position.y = 0.15 * p; });
    f.posts.forEach((pp, i) => { if (pp.section) pp.section.rotation.x = (i % 2 ? 1 : -1) * 0.5 * q; });
    e.position.x = -1.9 + 0.9 * easeInOut(range(t, 0, 1.04)); e.walk(t * 6, 0.5); e.mood(0.7); e.flap(0.6); e.trunk([-0.35, -0.4, -0.45, -0.45, -0.35, -0.25, -0.15]);
    dust.update(t - 0.45); sp.update(t - 0.45); fl.material.opacity = t < 0.45 ? 0 : Math.exp(-(t - 0.45) * 6) * 0.7; fl.scale.setScalar(3 + 5 * range(t, 0.45, 0.85));
    const s = shake(t, 4 * Math.exp(-t * 2), 30);
    place(c, [5.4 + s[0], 1.6 + s[1], 6.0], [-0.4, 1.3, 0]);
    return { dof: { focus: 8, aperture: 0, maxblur: 0 }, bloom: 0.9 };
  } };
}
// 30  the elephant strolls away over the flattened fence into the savanna
function g30(ctx) {
  const scene = mk(ctx, 14, [-3, 7, 4]); const f = ironFence(9); f.lean([1.5, 1.5, 1.5, 1.5, 1.5]); f.posts.forEach((p, i) => { p.position.y = 0.12; p.rotation.x = 0.1 * ((i % 2) ? 1 : -1); }); scene.add(f); const e = ele(scene, 0.5);
  trees(scene, [[13, -5, 3.6], [16, 4, 3.2], [20, -2, 4], [24, 6, 3.4]]);
  const dust = smoke(10, 30, { size: 0.5, rise: 0.4, spread: 1.0, life: 2.2, color: 0xcdb99a, opacity: 0.4 }); dust.position.set(0.2, 0.1, 0); scene.add(dust);
  const c = cam(44);
  return { scene, camera: c, update(t) {
    const x = 0.5 + 1.4 * t; eRun(e, x, 0.4, 0.35); e.position.y = 0.0; e.mood(0); e.flap(0.1 + 0.08 * Math.sin(t * 4)); e.tail.rotation.z = 0.3 * Math.sin(t * 3); e.trunk([0.1, 0.08, 0.1, 0.14, 0.18, 0.22, 0.26]);
    dust.update(t);
    const k = easeInOut(range(t, 0, 3.79)), s = shake(t, 0.4, 31);
    place(c, [lerp(-3.8, -7.5, k) + s[0], lerp(1.5, 2.3, k) + s[1], lerp(2.2, 3.6, k)], [lerp(4, 7, k), 1.4, 0]);
    return { dof: { focus: lerp(9, 14, k), aperture: 0.0015, maxblur: 0.006 }, bloom: 0.45 };
  } };
}

const BUILD = [g1, g2, g3, g4, g5, g6, g7, g8, g9, g10, g11, g12, g13, g14, g15, g16, g17, g18, g19, g20, g21, g22, g23, g24, g25, g26, g27, g28, g29, g30];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BUILD.length ? BOUNDS[i + 1] : DURATION + 1, build }));
