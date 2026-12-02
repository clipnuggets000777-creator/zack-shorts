import * as THREE from 'three';
import { glowSprite, sparks, rippleOverlay } from './props.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake, ikArm, kf } from './anim.js';
import { buildCar, hammer, person, seatPose, seatIn, seatKid, foamRing, lakeWorld, cabinWater } from './world.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';

export { DURATION, CAPTIONS };
export const FADES = [[9.72, 9.86, 9.96, 10.2]]; // dip to black on the "Tapi" turn

const RED = 0xff2a2a;

// ---------------- shared helpers ----------------
function base(makeStage, { y = -0.5, x = 0, pitch = 0, water = 0, fog = null, driver = true, kid = true, sun = [-3, 6, 5], ramp = true } = {}) {
  const scene = makeStage({ shadowSize: 7, sunDir: sun });
  const world = lakeWorld(scene, { level: water, fog, ramp });
  const car = buildCar(); car.position.set(x, y, 0); car.rotation.z = pitch; scene.add(car);
  let man = null;
  if (driver) { man = person(); seatPose(man); seatIn(car, man); }
  let child = null; if (driver && kid) child = seatKid(car);
  if (!fog) foamRing(car);
  scene.userData.car = car;
  return { scene, car, man, child, world, u: car.userData };
}

// both hands on the wheel (human-left is car -z)
function handsWheel(man, car, extra = {}) {
  car.updateMatrixWorld(true);
  for (const [s, k] of [[1, 'l'], [-1, 'r']]) {
    const T = car.localToWorld(V(0.46, 1.0, 0.45 - s * 0.15));
    const P = car.localToWorld(V(0.0, 0.8, 0.45 - s * 0.55));
    ikArm(man, k, T, P, V(0, 1, 0));
  }
}
const reach = (man, car, k, localTarget, localPole) => {
  car.updateMatrixWorld(true);
  ikArm(man, k, car.localToWorld(V(...localTarget)), car.localToWorld(V(...localPole)), V(0, 1, 0));
};
const look = (c, p, l, roll = 0) => place(c, p, l, roll);
const lerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
function move(c, t, d, p0, p1, l0, l1, amp = 0.4, o = [0, 0, 0]) {
  const k = easeInOut(range(t, 0, d)); const s = shake(t, amp);
  const p = lerp3(p0, p1, k), l = lerp3(l0, l1, k);
  look(c, [p[0] + s[0] + o[0], p[1] + s[1] + o[1], p[2] + s[2] + o[2]], [l[0] + o[0], l[1] + o[1], l[2] + o[2]]);
  return p;
}
function arrows(n, { x = [0, 0], y = 0.75, z = 1.2, size = 0.25, dir = 1, color = RED }) {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthTest: false, toneMapped: false });
  for (let i = 0; i < n; i++) {
    const a = new THREE.Group();
    const head = new THREE.Mesh(new THREE.ConeGeometry(size * 0.45, size * 0.9, 16), m); head.rotation.x = -Math.PI / 2; head.position.z = size * 0.45;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.16, size * 0.16, size * 1.6, 12), m); shaft.rotation.x = Math.PI / 2; shaft.position.z = size * 0.9 + size * 0.8;
    a.add(head, shaft);
    const f = n === 1 ? 0.5 : i / (n - 1);
    a.position.set(lerp(x[0], x[1], f), y, z * dir); a.userData.z0 = z * dir; a.userData.dir = dir;
    if (dir < 0) a.rotation.y = Math.PI;
    a.traverse(o => { o.renderOrder = 20; });
    g.add(a);
  }
  return g;
}
function pulseArrows(g, t, travel = 0.12) { g.children.forEach((a, i) => { a.position.z = a.userData.z0 - a.userData.dir * Math.abs(Math.sin(t * 3 + i * 0.7)) * travel; }); }

// ---------------- 1. hook: the car rolls off the ramp into the lake ----------------
function s1({ makeStage }) {
  const { scene, car, man } = base(makeStage, { y: 0.05, x: -9 });
  const splash = sparks(220, { speed: 2.4, spread: 1.2, gravity: -7, life: 1.0, size: 0.07, dir: V(0.3, 1, 0.6), seed: 5, color: [0.8, 0.95, 1] }); scene.add(splash);
  const X = (t) => lerp(-9, 0.4, smooth(range(t, 0, 4.3)));
  let t0 = 0; for (let t = 0; t < 4.3; t += 0.02) { if (X(t) + 1.5 > -4.2) { t0 = t; break; } }
  const c = cam(40);
  return { scene, camera: c, update(t) {
    car.position.x = X(t); car.position.y = lerp(0.08, -0.55, smooth(range(t, t0, 4.3)));
    car.rotation.z = -0.07 * smooth(range(t, t0 - 0.2, t0 + 1.2)) + 0.05 * smooth(range(t, 3.2, 4.4));
    seatPose(man); handsWheel(man, car); man.setMouth(0.15);
    splash.position.set(car.position.x + 1.7, 0, 0.9); splash.update(t - t0);
    const k = easeInOut(range(t, 0, 4.4)); const sh = shake(t, 0.5);
    const cx = car.position.x * 0.8 - 1.0;
    look(c, [cx + 3.4 + sh[0], 1.2 + sh[1], 7.4 - 0.8 * k], [car.position.x + 0.3, 0.7, 0.2]);
    return { dof: { focus: 7.5, aperture: 0.0006, maxblur: 0.005 }, bloom: 0.35 };
  } };
}

// ---------------- 2. "most people think": relaxed driver, car floating ----------------
function s2({ makeStage }) {
  const { scene, car, man } = base(makeStage, { y: -0.6 });
  const c = cam(32);
  return { scene, camera: c, update(t) {
    seatPose(man, { neck: [-0.05, 0.1, 0.12], head: [0, 0, 0.1], spine: [0.0, 0, 0.0] });
    handsWheel(man, car); man.setMouth(0.0);
    car.position.y = -0.6 + Math.sin(t * 1.4) * 0.012;
    move(c, t, 5.4, [1.9, 1.62, 3.9], [1.2, 1.55, 3.1], [-0.15, 1.35, 0.5], [-0.15, 1.35, 0.5], 0.3, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 3.6, aperture: 0.004, maxblur: 0.008 }, bloom: 0.3 };
  } };
}

// ---------------- 3. "But... fatal": panic close-up, red light ----------------
function s3({ makeStage }) {
  const { scene, car, man } = base(makeStage, { y: -0.85 });
  const red = new THREE.PointLight(RED, 0, 4); red.position.set(0.5, 1.6, 1.0); scene.add(red);
  const c = cam(28);
  return { scene, camera: c, update(t) {
    seatPose(man, { neck: [0.0, 0.05, 0], head: [0.0, 0.0, 0], lSh: [-1.3, 0, 0.5], rSh: [-1.3, 0, -0.5] });
    man.setMouth(0.9);
    red.intensity = 8 * (0.5 + 0.5 * Math.sin(t * 9)) * smooth(range(t, 0.3, 1.0));
    move(c, t, 2.8, [1.9, 1.38, 1.0], [1.55, 1.4, 0.85], [-0.12, 1.42, 0.45], [-0.12, 1.42, 0.45], 1.6, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 1.1, aperture: 0.03, maxblur: 0.012 }, bloom: 0.6, exposure: 0.9 };
  } };
}

// ---------------- 4. floats only 1-2 minutes: the car sinks slowly ----------------
function s4({ makeStage }) {
  const { scene, car, man } = base(makeStage, { y: -0.7 });
  const bub = sparks(60, { speed: 0.5, spread: 0.6, gravity: 0.5, life: 1.4, size: 0.05, dir: V(0, 1, 0), seed: 3, color: [0.8, 0.95, 1] }); scene.add(bub);
  const c = cam(34);
  return { scene, camera: c, update(t) {
    car.position.y = lerp(-0.7, -1.15, easeInOut(range(t, 0, 3.8))); car.rotation.z = -0.03 * smooth(range(t, 0, 3.8));
    seatPose(man, { neck: [0, 0.4, 0] }); handsWheel(man, car); man.setMouth(0.4);
    bub.position.set(-2.2, -0.05, 0.5); bub.update((t * 0.8) % 1.6);
    move(c, t, 3.8, [7.8, 1.2, 10.5], [6.6, 1.0, 9.2], [0, 0.35, 0], [0, 0.3, 0], 0.5);
    return { dof: { focus: 7.5, aperture: 0.0006, maxblur: 0.005 }, bloom: 0.3 };
  } };
}

// ---------------- 5. door will not open: view from the inside ----------------
function s5({ makeStage }) {
  const { scene, car, man, u } = base(makeStage, { y: -1.05 });
  const c = cam(58);
  return { scene, camera: c, update(t) {
    const push = Math.sin(t * 5) * 0.5 + 0.5;
    seatPose(man, { spine: [0.1, -0.9 - push * 0.15, 0], chest: [0.0, -0.4, 0], neck: [0.0, 0.8, 0], head: [0.05, 0, 0] });
    man.setMouth(0.7);
    handsWheel(man, car);
    reach(man, car, 'r', [-0.4, 1.2, 0.8], [-0.2, 0.85, 0.45]);
    move(c, t, 4.0, [-0.9, 1.25, 2.3], [-0.7, 1.25, 1.9], [-0.35, 1.15, 0.6], [-0.35, 1.15, 0.6], 0.8, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 1.4, aperture: 0.01, maxblur: 0.01 }, bloom: 0.35 };
  } };
}

// ---------------- 6. the water presses on the door (red ripple + arrows) ----------------
function s6({ makeStage }) {
  const { scene, car, u } = base(makeStage, { y: -0.6, driver: false });
  const rp = rippleOverlay(u.panel);
  const ar = arrows(3, { x: [-1.15, -0.35], y: car.position.y + 0.75, z: 1.3, size: 0.3 }); scene.add(ar);
  const c = cam(34);
  return { scene, camera: c, update(t) {
    const uu = rp.material.uniforms;
    uu.uCenter.value.set(0, 0, 0.03); uu.uRadius.value = 0.2 + easeOut(range(t, 0, 3.6)) * 1.1; uu.uAmp.value = 1;
    uu.uTime.value = t * 0.75; uu.uRings.value = 34; uu.uSpot.value = 0.18; uu.uSpotAmp.value = 0.7; uu.uBlot.value = 0.5 * smooth(range(t, 1.0, 3.0));
    pulseArrows(ar, t, 0.1);
    move(c, t, 4.9, [-3.2, 1.5, 3.6], [-2.5, 1.3, 2.9], [-0.75, 0.85, 1.0], [-0.75, 0.85, 1.0], 0.35, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 2.9, aperture: 0.004, maxblur: 0.008 }, bloom: 0.5 };
  } };
}

// ---------------- 7. while there is air inside, the pressure holds the door shut ----------------
function s7({ makeStage }) {
  const { scene, car, man, u } = base(makeStage, { y: -1.05 });
  const air = glowSprite(0xdff3ff, 3.2); air.position.set(-0.2, 1.1, 0.0); air.material.opacity = 0.55; car.add(air);
  const ar = arrows(4, { x: [-1.4, 0.6], y: car.position.y + 0.55, z: 1.25, size: 0.3 }); scene.add(ar);
  const ar2 = arrows(4, { x: [-1.4, 0.6], y: car.position.y + 0.55, z: 1.25, size: 0.3, dir: -1 }); scene.add(ar2);
  const c = cam(36);
  return { scene, camera: c, update(t) {
    seatPose(man, { neck: [0, 0.3, 0] }); handsWheel(man, car); man.setMouth(0.3);
    air.material.opacity = 0.35 + 0.15 * Math.sin(t * 2.2);
    pulseArrows(ar, t, 0.12); pulseArrows(ar2, t, 0.12);
    move(c, t, 5.0, [-1.0, 3.6, 5.2], [0.2, 3.0, 5.6], [-0.2, 0.6, 0.0], [-0.2, 0.6, 0.0], 0.3, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 6.8, aperture: 0.0008, maxblur: 0.005 }, bloom: 0.4 };
  } };
}

// ---------------- 8. power window works a moment, then the lights die ----------------
function s8({ makeStage }) {
  const { scene, car, man, u } = base(makeStage, { y: -1.1 });
  const sw = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.06), new THREE.MeshStandardMaterial({ color: 0x555a63 }));
  sw.position.set(-0.3, 0.97, 0.78); car.add(sw);
  const lamp = new THREE.PointLight(0xfff0c0, 1.0, 3); lamp.position.set(-0.3, 1.4, 0.0); car.add(lamp);
  const c = cam(44);
  return { scene, camera: c, update(t) {
    seatPose(man, { neck: [0, 0.4, 0], head: [0.15, 0, 0] });
    man.setMouth(0.5); handsWheel(man, car);
    reach(man, car, 'r', [-0.3, 1.0, 0.76], [-0.35, 0.9, 0.35]);
    u.win.position.y = lerp(1.02, 0.78, smooth(range(t, 0.6, 1.8)));
    const on = t < 2.6 ? 1 : (Math.sin(t * 40) > 0.3 && t < 3.2 ? 1 : 0);
    lamp.intensity = 1.2 * on;
    move(c, t, 4.7, [0.1, 1.25, 1.9], [-0.25, 1.22, 1.5], [-0.5, 1.2, 0.75], [-0.5, 1.2, 0.75], 0.6, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 0.8, aperture: 0.02, maxblur: 0.012 }, bloom: 0.35, exposure: lerp(1.0, 0.8, smooth(range(t, 2.4, 3.2))) };
  } };
}

// ---------------- 9. "do this order, fast": urgent look to camera ----------------
function s9({ makeStage }) {
  const { scene, car, man } = base(makeStage, { y: -1.1 });
  const c = cam(40);
  return { scene, camera: c, update(t) {
    seatPose(man, { neck: [0.0, 0.6, 0], head: [0.1, 0.0, 0], lSh: [-1.0, 0, 0.12], rSh: [-1.7, 0.0, -0.9], rEl: [-0.3, 0, 0] });
    man.setMouth(0.6 + 0.3 * Math.sin(t * 12));
    handsWheel(man, car, {});
    reach(man, car, 'r', [-0.3, 1.7, 0.95], [-0.1, 1.2, 0.8]);
    move(c, t, 2.5, [2.2, 1.3, 0.9], [1.8, 1.32, 0.8], [-0.12, 1.4, 0.45], [-0.12, 1.4, 0.45], 0.9, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 1.3, aperture: 0.02, maxblur: 0.01 }, bloom: 0.4 };
  } };
}

// ---------------- 10. step one: release the seat belt ----------------
function s10({ makeStage }) {
  const { scene, car, man, u } = base(makeStage, { y: -1.15 });
  const c = cam(42);
  return { scene, camera: c, update(t) {
    seatPose(man, { neck: [0.2, 0, 0], head: [0.2, 0, 0] });
    reach(man, car, 'l', [0.12, 0.66, 0.23], [0.2, 0.8, -0.1]);
    reach(man, car, 'r', [0.3, 0.9, 0.7], [0.0, 0.9, 0.9]);
    const rel = smooth(range(t, 0.9, 1.3));
    u.belt.visible = t < 1.2; u.buckle.material.emissiveIntensity = 1 + 3 * (t > 0.9 && t < 1.3 ? 1 : 0);
    man.setMouth(0.2);
    move(c, t, 2.1, [0.75, 1.2, -0.05], [0.55, 1.1, 0.0], [0.02, 0.64, 0.24], [0.02, 0.64, 0.24], 0.4, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 0.55, aperture: 0.03, maxblur: 0.014 }, bloom: 0.45 };
  } };
}

// ---------------- 11. step two: break the side window ----------------
function s11({ makeStage }) {
  const { scene, car, man, u } = base(makeStage, { y: -1.1 });
  const h = hammer(); man.j.rWr.add(h); h.position.set(0, -0.08, 0.02); h.rotation.set(-Math.PI / 2, 0, 0);
  const shards = sparks(140, { speed: 1.4, spread: 1.5, gravity: -3, life: 0.8, size: 0.04, dir: V(0, 0, -1), seed: 8, color: [0.8, 0.95, 1] }); car.add(shards); shards.position.set(-1.05, 1.3, 0.86);
  const flash = glowSprite(0xffffff, 0.35); flash.position.set(-1.05, 1.3, 0.8); flash.material.opacity = 0; car.add(flash);
  const c = cam(46);
  return { scene, camera: c, update(t) {
    const hit = 1.15;
    const k = easeIn(range(t, 0.2, hit)) - 0.15 * easeOut(range(t, hit, hit + 0.4));
    seatPose(man, { spine: [0.05, -0.5 - 0.3 * k, 0], neck: [0, 0.7, 0] });
    handsWheel(man, car); man.setMouth(0.6);
    const from = [-0.5, 1.75, 0.55], to = [-1.0, 1.3, 0.88];
    const p = lerp3(from, to, k);
    reach(man, car, 'r', p, [-0.5, 1.0, 0.3]);
    u.winGlass.visible = t < hit; flash.material.opacity = Math.max(0, 1 - Math.abs(t - hit) * 6);
    shards.update(t - hit);
    move(c, t, 3.0, [-0.2, 1.4, -0.1], [-0.5, 1.4, 0.05], [-0.85, 1.35, 0.85], [-0.85, 1.35, 0.85], 0.7, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 1.2, aperture: 0.012, maxblur: 0.01 }, bloom: 0.5 };
  } };
}

// ---------------- 12. step three: climb out through the window ----------------
function s12({ makeStage }) {
  const { scene, car, man, u } = base(makeStage, { y: -1.1 });
  u.winGlass.visible = false;
  const c = cam(40);
  return { scene, camera: c, update(t) {
    const k = easeInOut(range(t, 0, 1.8));
    man.root.position.set(lerp(-0.12, -0.7, k), lerp(0.05, 0.25, k), lerp(0.45, 0.78, k)); man.root.rotation.y = lerp(Math.PI / 2, 0.0, k);
    man.setPose({ drop: lerp(-0.27, -0.5, k), spine: [lerp(0.04, 1.15, k), 0, 0], chest: [0.3 * k, 0, 0], neck: [lerp(-0.04, -0.7, k), 0, 0],
      lSh: [lerp(-1.0, -2.6, k), 0, 0.2], rSh: [lerp(-1.0, -2.6, k), 0, -0.2], lEl: [-0.2, 0, 0], rEl: [-0.2, 0, 0],
      lHip: [lerp(-1.45, -1.2, k), 0, 0.06], rHip: [lerp(-1.45, -1.0, k), 0, -0.06], lKn: [lerp(1.5, 1.8, k), 0, 0], rKn: [lerp(1.5, 1.6, k), 0, 0] });
    man.setMouth(0.5);
    move(c, t, 2.0, [-1.6, 1.5, 3.4], [-1.2, 1.45, 2.9], [-0.7, 1.35, 0.9], [-0.7, 1.4, 1.0], 0.5, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 3.4, aperture: 0.002, maxblur: 0.006 }, bloom: 0.4 };
  } };
}

// ---------------- 13. step four: help the child out ----------------
function s13({ makeStage }) {
  const { scene, car, man, u } = base(makeStage, { y: -1.1, kid: false });
  u.winGlass.visible = false;
  const kid = person({ shirt: 0xf2c230, pants: 0x7a3b8c, scale: 0.6 }); kid.root.rotation.y = 0; car.add(kid.root);
  const c = cam(40);
  return { scene, camera: c, update(t) {
    const k = easeInOut(range(t, 0, 1.8));
    man.root.position.set(-0.75, 0.05, 0.42); man.root.rotation.y = 0.3;
    man.setPose({ drop: -0.27, spine: [0.5, 0, 0], neck: [-0.4, 0, 0], lHip: [-1.45, 0, 0.06], rHip: [-1.45, 0, -0.06], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0],
      lSh: [-1.6, 0, 0.25], rSh: [-1.6, 0, -0.25], lEl: [-0.4, 0, 0], rEl: [-0.4, 0, 0] });
    man.setMouth(0.4);
    kid.root.position.set(-0.75, lerp(0.55, 0.8, k), lerp(0.55, 0.95, k));
    kid.setPose({ drop: -0.25, lSh: [-2.4, 0, 0.3], rSh: [-2.4, 0, -0.3], lHip: [-0.2, 0, 0.1], rHip: [-0.2, 0, -0.1], lKn: [0.6, 0, 0], rKn: [0.6, 0, 0], spine: [0.3, 0, 0] });
    kid.setMouth(0.7);
    move(c, t, 1.95, [-0.2, 1.7, 3.2], [-0.4, 1.6, 2.7], [-0.75, 1.3, 0.75], [-0.75, 1.4, 0.8], 0.5, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 3.0, aperture: 0.003, maxblur: 0.007 }, bloom: 0.4 };
  } };
}

// ---------------- 14. the windshield is too strong, aim at the side window ----------------
function s14({ makeStage }) {
  const { scene, car, man, u } = base(makeStage, { y: -1.05 });
  const h = hammer(); man.j.rWr.add(h); h.position.set(0, -0.08, 0.02); h.rotation.set(-Math.PI / 2, 0, 0);
  const rp = rippleOverlay(u.windshield);
  const sp = sparks(60, { speed: 1.2, spread: 1.4, gravity: -3, life: 0.6, size: 0.03, dir: V(1, 0.3, 0), seed: 11, color: [1, 0.9, 0.6] }); sp.position.set(0.9, 1.2, 0.1); car.add(sp);
  const shards = sparks(140, { speed: 1.3, spread: 1.5, gravity: -3, life: 0.8, size: 0.04, dir: V(0, 0, 1), seed: 12, color: [0.8, 0.95, 1] }); shards.position.set(-1.05, 1.3, 0.86); car.add(shards);
  const c = cam(42);
  return { scene, camera: c, update(t) {
    const hit1 = 1.3, hit2 = 3.5;
    const sw = (a) => easeIn(range(t, a - 0.8, a)) - 0.2 * easeOut(range(t, a, a + 0.35));
    const k1 = sw(hit1), k2 = sw(hit2), on2 = smooth(range(t, 2.3, 3.0));
    seatPose(man, { spine: [0.05, -0.2 * (1 - on2) - 0.45 * on2, 0], neck: [0, 0.5, 0] }); handsWheel(man, car); man.setMouth(0.5);
    const p1 = lerp3([0.2, 1.5, 0.3], [0.85, 1.2, 0.2], k1), p2 = lerp3([-0.4, 1.7, 0.6], [-1.0, 1.3, 0.88], k2);
    reach(man, car, 'r', lerp3(p1, p2, on2), [-0.2, 1.0, 0.3]);
    const uu = rp.material.uniforms; uu.uCenter.value.set(0, 0.0, 0); uu.uRadius.value = 0.05 + 0.7 * easeOut(range(t, hit1, hit1 + 1.0));
    uu.uAmp.value = 1 - smooth(range(t, hit1 + 0.8, hit1 + 1.4)); uu.uTime.value = t * 0.8; uu.uRings.value = 30; uu.uSpot.value = 0.12; uu.uSpotAmp.value = 0.8; uu.uBlot.value = 0;
    sp.update(t - hit1); u.winGlass.visible = t < hit2; shards.update(t - hit2);
    const kk = smooth(range(t, 1.8, 3.0));
    const p = lerp3([3.0, 1.35, 2.4], [0.5, 1.4, 3.2], kk), l = lerp3([0.9, 1.15, 0.1], [-0.6, 1.2, 0.9], kk);
    const s = shake(t, 0.5), O = [car.position.x, car.position.y, 0]; look(c, [p[0] + s[0] + O[0], p[1] + s[1] + O[1], p[2] + O[2]], [l[0] + O[0], l[1] + O[1], l[2] + O[2]]);
    return { dof: { focus: 3.2, aperture: 0.004, maxblur: 0.008 }, bloom: 0.5 };
  } };
}

// ---------------- 15. keep a window breaker in the car ----------------
function s15({ makeStage }) {
  const { scene, car, man } = base(makeStage, { y: -0.45, driver: false });
  const h = hammer(); h.position.set(0.5, 0.68, 0.0); h.rotation.set(0, 0, 0.0); car.add(h);
  const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0x1b1c20 })); holder.position.set(0.5, 0.55, 0.0); car.add(holder);
  const g = glowSprite(0xffd27a, 0.5); g.position.copy(h.position); car.add(g);
  const c = cam(40);
  return { scene, camera: c, update(t) {
    g.material.opacity = 0.35 + 0.25 * Math.sin(t * 5); g.scale.setScalar(0.4 + 0.1 * Math.sin(t * 5));
    h.position.y = 0.68 + 0.01 * Math.sin(t * 2);
    move(c, t, 2.3, [-0.1, 1.15, -0.5], [0.15, 0.95, -0.3], [0.5, 0.7, 0.0], [0.5, 0.7, 0.0], 0.3, [car.position.x, car.position.y, 0]);
    return { dof: { focus: 0.7, aperture: 0.05, maxblur: 0.014 }, bloom: 0.6 };
  } };
}

// ---------------- 16. can the door open? only when the cabin is almost full ----------------
function s16({ makeStage }) {
  const { scene, car, man, u } = base(makeStage, { y: -1.45 });
  const cw = cabinWater(car, 0.4);
  const bub = sparks(80, { speed: 0.6, spread: 0.5, gravity: 0.6, life: 1.6, size: 0.05, dir: V(0, 1, 0), seed: 21, color: [0.8, 0.95, 1] }); scene.add(bub);
  const c = cam(38);
  return { scene, camera: c, update(t) {
    const fill = smooth(range(t, 0.6, 4.2));
    cw.userData.set(lerp(0.4, 1.45, fill));
    u.door.rotation.y = -1.0 * smooth(range(t, 4.2, 5.6));
    seatPose(man, { neck: [0, 0.3, 0] }); handsWheel(man, car); man.setMouth(0.3);
    car.position.y = lerp(-1.45, -1.7, smooth(range(t, 0, 5.9)));
    bub.position.set(-0.5, car.position.y + 1.4, 0.5); bub.update((t * 0.7) % 1.6);
    move(c, t, 5.9, [0.8, 0.5, 5.6], [0.5, 0.2, 4.6], [-0.3, car.position.y + 0.9, 0.4], [-0.3, car.position.y + 0.9, 0.4], 0.4);
    return { dof: { focus: 5, aperture: 0.002, maxblur: 0.006 }, bloom: 0.35 };
  } };
}

// ---------------- 17. by then the air may be gone ----------------
function s17({ makeStage }) {
  const { scene, car, man, u } = base(makeStage, { y: -1.75, fog: { color: 0x2a78a8, density: 0.18 } });
  cabinWater(car, 1.6);
  const bub = sparks(50, { speed: 0.6, spread: 0.4, gravity: 0.7, life: 1.4, size: 0.04, dir: V(0, 1, 0), seed: 31, color: [0.9, 1, 1] }); scene.add(bub);
  const c = cam(30);
  return { scene, camera: c, update(t) {
    seatPose(man, { neck: [-0.15, 0.0, 0], head: [-0.05, 0, 0.05] }); handsWheel(man, car); man.setMouth(0.15 + 0.1 * Math.sin(t * 6));
    car.updateMatrixWorld(true);
    bub.position.copy(car.localToWorld(V(0.05, 1.4, 0.5))); bub.update((t * 0.9) % 1.4);
    move(c, t, 3.2, [0.9, car.position.y + 1.2, 1.35], [0.6, car.position.y + 1.2, 1.0], [-0.12, car.position.y + 1.42, 0.45], [-0.12, car.position.y + 1.42, 0.45], 1.1);
    return { dof: { focus: 1.0, aperture: 0.03, maxblur: 0.012 }, bloom: 0.5, exposure: 0.85 };
  } };
}

// ---------------- 18. do not wait: out through the window, now ----------------
function s18({ makeStage }) {
  const { scene, car, man, child, u } = base(makeStage, { y: -2.2, fog: { color: 0x2a78a8, density: 0.1 }, kid: true });
  u.winGlass.visible = false; cabinWater(car, 1.6);
  const sun = glowSprite(0xfff6d0, 6); sun.position.set(-0.8, 3.5, 1.5); scene.add(sun);
  const bub = sparks(90, { speed: 0.7, spread: 0.6, gravity: 0.8, life: 1.6, size: 0.05, dir: V(0, 1, 0), seed: 41, color: [0.9, 1, 1] }); scene.add(bub);
  const c = cam(44);
  return { scene, camera: c, update(t) {
    const k = easeInOut(range(t, 0.2, 3.0));
    man.root.parent.remove(man.root); scene.add(man.root);
    man.root.position.set(-0.8, lerp(-0.9, 0.5, k), lerp(0.7, 1.4, k)); man.root.rotation.set(0.1, 0.0, 0);
    const kick = Math.sin(t * 7);
    man.setPose({ drop: -0.3, spine: [0.5, 0, 0], neck: [-0.5, 0, 0], lSh: [-2.8, 0, 0.2], rSh: [-2.8, 0, -0.2], lEl: [-0.2, 0, 0], rEl: [-0.2, 0, 0],
      lHip: [0.3 * kick, 0, 0.06], rHip: [-0.3 * kick, 0, -0.06], lKn: [0.4 + 0.3 * kick, 0, 0], rKn: [0.4 - 0.3 * kick, 0, 0] });
    man.setMouth(0.1);
    child.root.parent.remove(child.root); scene.add(child.root);
    child.root.position.set(-0.2, lerp(-0.85, 0.55, k), lerp(0.75, 1.45, k)); child.root.rotation.set(0.1, 0.0, 0);
    child.setPose({ drop: -0.3, spine: [0.4, 0, 0], neck: [-0.4, 0, 0], lSh: [-2.7, 0, 0.3], rSh: [-2.7, 0, -0.3], lHip: [0.3 * -kick, 0, 0.06], rHip: [0.3 * kick, 0, -0.06], lKn: [0.4 - 0.3 * kick, 0, 0], rKn: [0.4 + 0.3 * kick, 0, 0] });
    child.setMouth(0.2);
    bub.position.copy(man.root.position).add(V(0, 1.4, 0)); bub.update((t * 0.9) % 1.6);
    move(c, t, 3.9, [-0.2, -1.6, 3.4], [-0.5, -0.9, 3.0], [-0.8, 0.0, 1.2], [-0.8, 0.8, 1.3], 0.7);
    return { dof: { focus: 3.6, aperture: 0.002, maxblur: 0.006 }, bloom: 0.5 + 0.8 * smooth(range(t, 2.5, 3.8)), exposure: 1.0 + 0.4 * smooth(range(t, 2.8, 3.9)) };
  } };
}

const foamSync = (fn) => (args) => {
  const sh = fn(args); const u0 = sh.update; const car = sh.scene.userData.car;
  sh.update = (t, T) => { const r = u0(t, T); const f = car.userData.foam; if (f) { f.position.y = -car.position.y + 0.01; f.rotation.z = -car.rotation.z; } return r; };
  return sh;
};
const BUILD0 = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18];
const BUILD = BUILD0.map(foamSync);
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BUILD.length ? BOUNDS[i + 1] : DURATION + 1, build }));
