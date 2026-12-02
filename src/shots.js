import * as THREE from 'three';
import { makeHuman, standArmor } from './human.js';
import { cannon, cannonball, smoke, car, woodShield, steelShield, shield, scatterPieces, fortWall, glowSprite, sparks, arrow, sword, mace, stand, rippleOverlay, streak } from './props.js';
import { materials } from './materials.js';
import { DURATION, CAPTIONS } from './timing.js';
export { DURATION, CAPTIONS };
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, V, cam, place, shake, ikArm } from './anim.js';


// dips to black on the "Tapi" twist and at the very end
export const FADES = [[16.98, 17.14, 17.3, 17.52], [69.5, 70.3, 70.5, 70.6]];

// ---------------------------------------------------------------- staging
// Knight at the origin facing +x, cannon at x=CX facing -x. HIT = front of the knight's shield.
const CX = 3.4, HZ = -0.12;
const HIT = V(0.55, 1.25, HZ);
const Y = V(0, 1, 0);

function idle(t, k = 1) { return Math.sin(t * 1.6) * 0.012 * k; }
const STAND = {
  lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0],
  lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07],
};
function standPose(h, t, extra = {}) {
  const p = { ...STAND, ...extra };
  p.chest = [idle(t) + (extra.chest?.[0] || 0), extra.chest?.[1] || 0, extra.chest?.[2] || 0];
  h.setPose(p);
}

// a knight holding a shield in front of the chest. kind of shield: 'steel' (pieces) | 'wood' (planks) | 'one' (single mesh, for the red ripple)
function knightRig(scene, { kind = 'plate', yaw = Math.PI / 2, shield: sk = 'steel', x = 0, z = 0, y = 1.28 } = {}) {
  const kn = makeHuman(kind);
  kn.root.rotation.order = 'YXZ'; kn.root.rotation.y = yaw; kn.root.position.set(x, 0, z); scene.add(kn.root);
  const sh = sk === 'wood' ? woodShield() : sk === 'one' ? shield() : steelShield();
  sh.position.set(0.12, y, 0.5); kn.root.add(sh);
  return {
    kn, sh,
    pose(t, extra = {}) {
      standPose(kn, t, extra);
      kn.root.updateMatrixWorld(true);
      ikArm(kn, 'l', kn.root.localToWorld(V(0.2, y - 0.1, 0.44)), kn.root.localToWorld(V(0.85, 1.0, 0.0)), V(0, 0, 1).transformDirection(kn.root.matrixWorld));
    },
  };
}

function cannonRig(scene, { x = CX, z = HZ, y = 0.6, yaw = Math.PI } = {}) {
  const c = cannon(); c.position.set(x, y, z); c.rotation.y = yaw; scene.add(c); c.updateMatrixWorld(true);
  return { c, muzzle: c.localToWorld(c.muzzle.clone()), fuse: c.localToWorld(c.fuse.clone()), dir: V(1, 0, 0).applyAxisAngle(Y, yaw) };
}

// muzzle flash + smoke + sparks; update(seconds since the shot)
function blast(scene, muzzle, dir, { size = 1, seed = 3 } = {}) {
  const f1 = glowSprite(0xffe6b0, 1), f2 = glowSprite(0xff7a30, 1);
  const light = new THREE.PointLight(0xffa466, 0, 9);
  const sm = smoke(18, seed, { size: 0.5 * size, rise: 0.45, spread: 0.6, life: 3.2, drift: dir.clone().multiplyScalar(1.6) });
  const sp = sparks(70, { speed: 4, spread: 0.45, gravity: -3, life: 0.7, size: 0.035, seed, dir });
  for (const o of [f1, f2, light, sm, sp]) { o.position.copy(muzzle).addScaledVector(dir, 0.05); scene.add(o); }
  return {
    update(it) {
      const k = it < 0 ? 0 : Math.exp(-it * 7), g = clamp(it, 0, 1);
      f1.material.opacity = k; f1.scale.setScalar((0.5 + g * 1.4) * size);
      f2.material.opacity = k * 0.8; f2.scale.setScalar((1.0 + g * 2.4) * size);
      light.intensity = 40 * k * size; sm.update(it); sp.update(it);
    },
  };
}

// red energy rings around a point, facing the camera
function rings(scene, n = 3, color = 0xff2a2a) {
  const arr = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 72), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    scene.add(m); arr.push(m);
  }
  return {
    update(pos, nrm, t, speed = 0.8, maxR = 0.9, amp = 0.9) {
      arr.forEach((m, i) => {
        const ph = (((t * speed + i / arr.length) % 1) + 1) % 1;
        m.position.copy(pos); m.quaternion.setFromUnitVectors(V(0, 0, 1), nrm);
        m.scale.setScalar(0.04 + ph * maxR); m.material.opacity = (1 - ph) * amp;
      });
    },
  };
}

function ballFly(b, t, p0, p1, t0, t1, ease = x => x) { // linear-ish flight between two points
  b.position.lerpVectors(p0, p1, ease(range(t, t0, t1)));
}

// loose scattered pieces on the ground (aftermath)
function debris(scene, mk, x, z, seed) {
  const g = mk(); g.position.set(x, 0.5, z); g.rotation.y = seed; scene.add(g);
  scatterPieces(g, 2.6, { dir: V(0, 0, 0), power: 0, seed, floorY: -0.47, spin: 2 });
  return g;
}

// ================================================================ SHOTS
// 1  "Bisakah tameng ksatria menahan meriam?"  wide face-off from behind the knight
function s1({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-2, 6, 5] });
  const K = knightRig(scene); const C = cannonRig(scene);
  const c = cam(40);
  return { scene, camera: c, update(t) {
    K.pose(t); K.kn.setMouth(0);
    const k = easeInOut(range(t, 0, 2.72)), s = shake(t, 0.5, 1);
    place(c, [lerp(-2.6, -1.9, k) + s[0], lerp(1.85, 1.65, k) + s[1], lerp(1.0, 0.7, k)], [3.0, 0.95, HZ]);
    return { dof: { focus: 5.2, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.35 };
  } };
}

// 2  "Banyak orang mengira tameng ksatria itu hampir tak terkalahkan"  confident knight
function s2({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 6, 5] });
  const K = knightRig(scene, { yaw: 0.5 });
  const c = cam(34);
  return { scene, camera: c, update(t) {
    K.pose(t, { neck: [0, lerp(0.1, -0.2, smooth(range(t, 0, 3.9))), 0], head: [-0.05, 0, 0] });
    K.kn.setMouth(0.12 + 0.1 * Math.sin(t * 1.4));
    const a = lerp(-0.35, 0.3, easeInOut(range(t, 0, 3.9)));
    const s = shake(t, 0.5, 2);
    place(c, [Math.sin(a) * 3.1 + s[0], lerp(1.5, 1.42, range(t, 0, 3.9)) + s[1], Math.cos(a) * 3.1], [0, 1.28, 0]);
    return { dof: { focus: 3.1, aperture: 0.003, maxblur: 0.008 }, bloom: 0.4 };
  } };
}

// 3  "Selama berabad-abad, tameng ini melindungi mereka di medan perang"  helmeted knight, arrows stuck in the shield, low hero angle
function s3({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 6, 4] });
  const K = knightRig(scene, { kind: 'knight', yaw: 0.3, shield: 'one' });
  for (const [x, y, rx, ry] of [[-0.09, 0.14, 0.3, 0.1], [0.1, -0.02, -0.25, -0.1], [-0.02, -0.2, 0.15, 0.3]]) {
    const a = arrow(); a.rotation.set(rx, Math.PI + ry, 0); a.position.set(x, y, 0.06 - x * x * 0.5); K.sh.add(a);
  }
  const c = cam(38);
  return { scene, camera: c, update(t) {
    K.pose(t, { chest: [-0.04, 0, 0], neck: [-0.05, 0, 0] });
    const k = easeInOut(range(t, 0, 4.0)), s = shake(t, 0.5, 5);
    place(c, [lerp(1.2, 0.5, k) + s[0], lerp(0.9, 1.2, k) + s[1], lerp(4.3, 3.6, k)], [0, lerp(1.35, 1.4, k), 0]);
    return { dof: { focus: lerp(4.4, 3.7, k), aperture: 0.002, maxblur: 0.007 }, bloom: 0.45 };
  } };
}

// 4  "Panah? Terpental."  arrow bounces off the shield
function s4({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 6, 5] });
  const K = knightRig(scene, { shield: 'one' });
  const arw = arrow(); scene.add(arw);
  const sp = sparks(40, { speed: 1.2, spread: 1.2, gravity: -4, life: 0.4, size: 0.02, seed: 4, dir: V(1, 0.3, 0.3) }); sp.position.copy(HIT); scene.add(sp);
  const dir = V(-1, 0, 0), c = cam(34), TH = 0.4;
  const q0 = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir);
  return { scene, camera: c, update(t) {
    const it = t - TH;
    K.pose(t, { chest: [it > 0 ? -0.05 : 0, 0, 0] }); K.kn.setMouth(0);
    if (it < 0) { arw.position.copy(HIT).addScaledVector(dir, it * 7); arw.quaternion.copy(q0); }
    else {
      arw.position.copy(HIT).addScaledVector(V(1, 0, 0), 0.01).addScaledVector(V(0.9, 1.8, 0.6), it * 1.2); arw.position.y += -4.9 * it * it;
      arw.quaternion.copy(q0).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0.3, 0).normalize(), it * 14));
    }
    sp.update(it);
    const k = easeInOut(range(t, 0, 1.54));
    place(c, [lerp(2.3, 2.05, k), 1.42, lerp(0.9, 0.7, k)], [0.55, 1.27, HZ]);
    return { dof: { focus: 1.9, aperture: 0.004, maxblur: 0.008 }, bloom: 0.5 };
  } };
}

// 5  "Tebasan pedang? Cuma goresan."  sword scrapes across the shield
function s5({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 6, 5] });
  const K = knightRig(scene, { shield: 'one' });
  const sw = sword(); scene.add(sw);
  const spA = sparks(70, { speed: 1.8, spread: 1.2, gravity: -5, life: 0.5, size: 0.022, seed: 21, dir: V(1, 0.3, 0.3) });
  const spB = sparks(70, { speed: 2.0, spread: 1.3, gravity: -5, life: 0.6, size: 0.022, seed: 33, dir: V(1, 0.4, -0.2) });
  scene.add(spA, spB);
  const ax = V(0, 0.3, 0.95).normalize(), c = cam(32);
  return { scene, camera: c, update(t) {
    K.pose(t); K.kn.setMouth(0);
    const k = easeOut(range(t, 0.2, 1.8));
    const contact = V(0.62, lerp(1.62, 1.0, k), lerp(0.4, -0.55, k));
    sw.rotation.set(1.27, 0, 0); sw.position.copy(contact).addScaledVector(ax, -0.42);
    if (t < 1.1) spA.position.copy(contact);
    if (t < 1.5) spB.position.copy(contact);
    spA.update(t - 0.9); spB.update(t - 1.2);
    const kk = easeInOut(range(t, 0, 2.35)), s = shake(t, 0.6, 8);
    place(c, [lerp(2.2, 2.0, kk) + s[0], 1.38 + s[1], lerp(0.55, 0.35, kk)], [0.55, 1.28, HZ]);
    return { dof: { focus: 2.0, aperture: 0.004, maxblur: 0.008 }, bloom: 0.5 };
  } };
}

// 6  "Palu godam? Paling banter penyok."  mace + red force ripple
function s6({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 6, 5] });
  const K = knightRig(scene, { shield: 'one' });
  const mc = mace(); scene.add(mc);
  const mesh = K.sh.children[0], rp = rippleOverlay(mesh);
  const sp = sparks(40, { speed: 1.4, spread: 1.2, gravity: -4, life: 0.4, size: 0.02, seed: 61, dir: V(1, 0.3, 0.2) }); sp.position.copy(HIT); scene.add(sp);
  const G = V(1.26, 1.25, HZ), c = cam(34), TH = 1.15;
  return { scene, camera: c, update(t) {
    scene.updateMatrixWorld(true);
    const it = t - TH, rec = it > 0 ? Math.sin(Math.min(it, 0.5) / 0.5 * Math.PI * 0.5) : 0;
    K.pose(t, { chest: [-0.1 * rec, 0, 0], neck: [-0.15 * rec, 0, 0] }); K.kn.setMouth(it > 0 ? smooth(range(it, 0.05, 0.35)) * 0.6 : 0);
    const phi = it < 0 ? lerp(-0.5, Math.PI / 2, easeIn(range(t, 0.2, TH))) : Math.PI / 2 - 0.3 * Math.sin(Math.min(it, 0.6) / 0.6 * Math.PI * 0.6);
    mc.position.copy(G); mc.rotation.set(0, 0, phi);
    const u = rp.material.uniforms;
    u.uCenter.value.copy(mesh.worldToLocal(HIT.clone()));
    u.uAmp.value = it > 0 ? Math.min(1, it * 6) : 0; u.uRadius.value = it > 0 ? 0.03 + easeOut(range(it, 0, 1.6)) * 0.3 : 0;
    u.uSpot.value = 0.04; u.uTime.value = t; u.uRings.value = 200;
    sp.update(it);
    const k = easeInOut(range(t, 0, 2.8)), s = shake(t, it > 0 ? 3 * Math.exp(-it * 3) + 0.5 : 0.5, 3);
    place(c, [lerp(2.2, 1.9, k) + s[0], 1.4 + s[1], lerp(0.6, 0.45, k)], [0.55, 1.27, HZ]);
    return { dof: { focus: 1.8, aperture: 0.004, maxblur: 0.01 }, bloom: 0.5 };
  } };
}

// 7  "Tapi... meriam adalah cerita yang sama sekali berbeda."  the cannon reveal, a fuse glowing
function s7({ makeStage }) {
  const scene = makeStage({ shadowSize: 5, sunDir: [-3, 6, 3] });
  const C = cannonRig(scene);
  const fg = glowSprite(0xff9a40, 0.25); fg.position.copy(C.fuse); scene.add(fg);
  const sp = sparks(30, { speed: 0.6, spread: 1.0, gravity: -1.5, life: 0.5, size: 0.02, seed: 71, dir: V(0, 1, 0) }); sp.position.copy(C.fuse); scene.add(sp);
  const sm = smoke(6, 71, { size: 0.12, rise: 0.4, spread: 0.1, life: 1.6, opacity: 0.35 }); sm.position.copy(C.fuse); scene.add(sm);
  const c = cam(38);
  return { scene, camera: c, update(t) {
    fg.material.opacity = 0.75 + 0.25 * Math.sin(t * 17); fg.scale.setScalar(0.2 + 0.05 * Math.sin(t * 13));
    sp.update(t % 0.5); sm.update(t % 1.6);
    const k = easeInOut(range(t, 0, 4.1)), s = shake(t, 0.5, 9);
    place(c, [lerp(0.7, 1.4, k) + s[0], lerp(1.15, 1.3, k) + s[1], lerp(1.7, 0.9, k)], [lerp(2.8, 2.5, k), lerp(1.05, 1.18, k), HZ]);
    return { dof: { focus: lerp(2.5, 1.3, k), aperture: 0.004, maxblur: 0.01 }, bloom: 0.55 };
  } };
}

// 8  "Sebuah bola besi ... melesat ratusan meter per detik"  the cannon fires, the ball crawls out in slow motion
function s8({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-2, 6, 5] });
  const K = knightRig(scene); const C = cannonRig(scene);
  const b = cannonball(0.1); scene.add(b);
  const bg = glowSprite(0xff8a40, 0.5); scene.add(bg);
  const bl = blast(scene, C.muzzle, C.dir, { seed: 8 });
  const tr = streak(0xffd9a0); scene.add(tr);
  const c = cam(40), TF = 1.2;
  return { scene, camera: c, update(t) {
    const it = t - TF;
    K.pose(t); K.kn.setMouth(0.1);
    b.position.copy(C.muzzle).addScaledVector(C.dir, 1.75 * easeOut(range(it, 0, 3.4))); b.visible = it > -0.02;
    bg.position.copy(b.position); bg.material.opacity = it > 0 ? 0.5 * Math.exp(-it * 0.5) : 0;
    tr.set(b.position.clone().addScaledVector(C.dir, -0.9 * Math.min(1, it * 2)), b.position, 0.012, it > 0 ? 0.35 : 0);
    bl.update(it);
    const f = easeInOut(range(t, 0.3, 5.3)), s = shake(t, 0.6, 12);
    const fx = lerp(C.muzzle.x, C.muzzle.x + C.dir.x * 1.75, easeOut(range(it, 0, 3.4)));
    place(c, [fx + 0.4 + s[0], lerp(1.5, 1.05, f) + s[1], lerp(4.4, 2.6, f)], [fx - 0.35, 0.82, HZ]);
    return { dof: { focus: lerp(4.4, 2.8, f), aperture: 0.002, maxblur: 0.007 }, bloom: 0.5 };
  } };
}

// 9  "Energinya ribuan kali lipat dari tebasan pedang terkuat"  a sword on the ground next to a glowing ball
function s9({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 5, 5] });
  const w = new THREE.Group(); const sw = sword(); sw.rotation.x = Math.PI / 2; w.add(sw); w.position.set(-0.16, 0.018, -0.45); scene.add(w);
  const b = cannonball(0.1); b.position.set(0.3, 0.1, 0.15); scene.add(b);
  const gl = glowSprite(0xff3a1a, 0.9); gl.position.set(0.3, 0.15, 0.15); scene.add(gl);
  const rg = rings(scene, 4); const sp = sparks(50, { speed: 0.8, spread: 1.0, gravity: -1.5, life: 0.8, size: 0.02, seed: 91, dir: V(0, 1, 0) }); sp.position.copy(b.position); scene.add(sp);
  const c = cam(36);
  return { scene, camera: c, update(t) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 5);
    b.material.emissiveIntensity = 0.6 + 0.5 * pulse; gl.material.opacity = 0.5 + 0.3 * pulse; gl.scale.setScalar(0.8 + 0.2 * pulse);
    rg.update(V(0.3, 0.012, 0.15), V(0, 1, 0), t, 0.55, 1.3, 0.75); sp.update(t % 0.9);
    const k = easeInOut(range(t, 0, 3.5)), s = shake(t, 0.4, 14);
    place(c, [lerp(-0.3, 0.3, k) + s[0], lerp(1.2, 0.8, k) + s[1], lerp(2.3, 1.9, k)], [0.08, 0.1, -0.1]);
    return { dof: { focus: 2.2, aperture: 0.004, maxblur: 0.008 }, bloom: 0.8 };
  } };
}

// 10  "Kira-kira setara mobil kecil yang menabrak dengan kecepatan 70 kilometer per jam"
function s10({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-3, 6, 4] });
  const car1 = car(); car1.rotation.y = -Math.PI / 2; scene.add(car1);
  const lines = []; for (let i = 0; i < 16; i++) { const l = streak(0xffffff); scene.add(l); lines.push({ l, x: (Math.sin(i * 12.9898) * 43758.5) % 1 * 6, y: 0.2 + Math.abs(Math.sin(i * 7.13)) * 2.4, o: (i * 0.618) % 1 }); }
  const c = cam(40);
  return { scene, camera: c, update(t) {
    const z = lerp(-18, -0.5, easeOut(range(t, 0, 3.8)));
    car1.position.set(0, 0, z);
    const sp = 1 - easeOut(range(t, 0, 3.8)) * 0.85;
    for (const { l, x, y, o } of lines) { const zz = (((t * 12 + o * 26) % 26) + 26) % 26 - 13 + 2; l.set(V(x, y, zz), V(x, y, zz - 3.5 * sp - 0.2), 0.012, 0.35 * sp); }
    const k = easeInOut(range(t, 0, 5.25)), s = shake(t, 0.8 * sp + 0.2, 15);
    place(c, [0.8 + s[0], lerp(0.9, 1.1, k) + s[1], lerp(6.2, 5.2, k)], [0, 0.85, 0]);
    return { dof: { focus: 6.0 - z * 0.0 + Math.min(0, z) * 0, aperture: 0.0015, maxblur: 0.006 }, bloom: 0.45 };
  } };
}

// 11  "Tameng kayu berlapis kulit?"  nervous knight, wooden shield
function s11({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-2, 6, 5] });
  const K = knightRig(scene, { shield: 'wood' });
  const c = cam(30);
  return { scene, camera: c, update(t) {
    K.pose(t, { neck: [0.05, 0.1, 0], head: [0.05, 0.1, 0] }); K.kn.setMouth(0.15);
    const k = easeInOut(range(t, 0, 1.55)), s = shake(t, 0.5, 17);
    place(c, [lerp(2.1, 1.8, k) + s[0], 1.38 + s[1], lerp(0.5, 0.3, k)], [0.45, 1.27, HZ]);
    return { dof: { focus: 1.8, aperture: 0.004, maxblur: 0.008 }, bloom: 0.4 };
  } };
}

// shared: a ball hitting a held shield from the side (used by 12, 14, 17, 18)
function hitScene({ makeStage }, { shieldKind, TI, speed, camFn, seed, dofF = 2.3, wood = false }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-2, 6, 5] });
  const K = knightRig(scene, { shield: shieldKind });
  const b = cannonball(0.1); scene.add(b);
  const bg = glowSprite(0xff8a40, 0.4); scene.add(bg);
  const sp = sparks(wood ? 60 : 90, { speed: wood ? 1.6 : 2.4, spread: 1.3, gravity: -3.5, life: 0.7, size: wood ? 0.026 : 0.03, seed, dir: V(0.3, 0.4, 0.8), color: wood ? [0.75, 0.5, 0.25] : [1, 0.6, 0.2] }); sp.position.copy(HIT); scene.add(sp);
  const fl = glowSprite(wood ? 0xffd9a0 : 0xff4030, 0.3); fl.position.copy(HIT).add(V(0.05, 0, 0.1)); scene.add(fl);
  const dust = smoke(10, seed, { size: 0.16, rise: 0.5, spread: 0.5, life: 1.4, color: wood ? 0xb89a70 : 0xcfd3d8, opacity: 0.5 }); dust.position.copy(HIT); scene.add(dust);
  const c = cam(34);
  return { scene, camera: c, K, b, bg, sp, fl, dust, c, TI, speed, camFn };
}
function hitUpdate(S, t, { push = 0.5, drift = 0.8 } = {}) {
  const { K, b, bg, sp, fl, dust, TI, speed } = S, it = t - TI;
  const front = 0.66;                                  // ball centre when touching the shield
  const x = it < 0 ? front - it * speed : Math.max(front - it * speed * drift, 0.25);
  b.position.set(x, 1.25, HZ); b.rotation.set(t * 3, t * 2, 0);
  bg.position.copy(b.position); bg.material.opacity = 0.35;
  const k = it > 0 ? Math.exp(-it * 6) : 0; fl.material.opacity = k; fl.scale.setScalar(0.25 + 0.7 * range(it, 0, 0.3));
  sp.update(it); dust.update(it);
  return it;
}

// 12  "Pecah berkeping-keping."  the wooden shield bursts into planks
function s12(ctx) {
  const S = hitScene(ctx, { shieldKind: 'wood', TI: 0.55, speed: 1.3, seed: 12, wood: true });
  const { K, c, scene } = S;
  return { scene, camera: c, update(t) {
    const it = hitUpdate(S, t, { drift: 0.8 });
    scatterPieces(K.sh, it, { dir: V(0, 0, -1), power: 1.2, seed: 12, floorY: -1.25, spin: 5 });
    const rec = easeOut(range(it, 0, 0.9));
    K.kn.root.position.x = -0.3 * rec; K.pose(t, { chest: [-0.12 * rec, 0, 0], neck: [-0.3 * rec, 0, 0], head: [-0.3 * rec, 0, 0] });
    K.kn.setMouth(smooth(range(it, 0.05, 0.4)));
    const k = easeInOut(range(t, 0, 1.59)), s = shake(t, it > 0 ? 2 * Math.exp(-it * 3) : 0.3, 18);
    place(c, [lerp(1.2, 1.0, k) + s[0], 1.45 + s[1], 3.4], [lerp(0.5, 0.25, k), 1.3, HZ]);
    return { dof: { focus: 3.4, aperture: 0.003, maxblur: 0.008 }, bloom: 0.5 };
  } };
}

// 13  "Tameng baja?"  the steel shield, held up tight
function s13({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 6, 5] });
  const K = knightRig(scene, { shield: 'steel' });
  const c = cam(30);
  return { scene, camera: c, update(t) {
    K.pose(t, { neck: [0.05, 0.05, 0], head: [0.05, 0.05, 0] }); K.kn.setMouth(0.05);
    const k = easeInOut(range(t, 0, 1.08)), s = shake(t, 0.4, 19);
    place(c, [lerp(1.7, 1.45, k) + s[0], lerp(1.45, 1.35, k) + s[1], lerp(0.9, 0.45, k)], [0.5, 1.25, HZ]);
    return { dof: { focus: 1.5, aperture: 0.004, maxblur: 0.008 }, bloom: 0.55 };
  } };
}

// 14  "Tetap remuk."  the steel shield crumples, the knight goes flying
function s14(ctx) {
  const S = hitScene(ctx, { shieldKind: 'steel', TI: 0.3, speed: 7, seed: 14 });
  const { K, c, scene } = S;
  return { scene, camera: c, update(t) {
    const it = hitUpdate(S, t, { drift: 0.2 });
    scatterPieces(K.sh, it, { dir: V(0, 0, -1), power: 2.0, seed: 14, floorY: -1.25, spin: 7 });
    const rec = easeOut(range(it, 0, 0.8));
    K.kn.root.position.x = -0.5 * rec; K.pose(t, { chest: [-0.2 * rec, 0, 0], neck: [-0.4 * rec, 0, 0], head: [-0.3 * rec, 0, 0], rSh: [-0.8 * rec, 0, -0.4 * rec] });
    K.kn.setMouth(smooth(range(it, 0.0, 0.2)));
    const s = shake(t, it > 0 ? 4 * Math.exp(-it * 3) : 0.3, 20);
    place(c, [0.9 + s[0], 1.45 + s[1], 3.6], [0.2, 1.25, HZ]);
    return { dof: { focus: 3.6, aperture: 0.003, maxblur: 0.009 }, bloom: 0.7 };
  } };
}

// 15  "Rahasianya ada di tenaga."  the ball, radiating
function s15({ makeStage }) {
  const scene = makeStage({ shadowSize: 2, sunDir: [-3, 5, 4] });
  const b = cannonball(0.17); b.position.set(0, 1.3, 0); scene.add(b);
  const g1 = glowSprite(0xff2a10, 1.3); g1.position.copy(b.position); scene.add(g1);
  const rg = rings(scene, 4); const sp = sparks(80, { speed: 1.2, spread: 1.6, gravity: -1.2, life: 0.9, size: 0.025, seed: 15, dir: V(0, 1, 0), color: [1, 0.35, 0.12] }); sp.position.copy(b.position); scene.add(sp);
  const c = cam(30);
  return { scene, camera: c, update(t) {
    const p = 0.5 + 0.5 * Math.sin(t * 6);
    b.rotation.set(t * 0.8, t * 1.1, 0); b.material.emissiveIntensity = 0.5 + 0.9 * p; g1.material.opacity = 0.35 + 0.3 * p;
    const a = lerp(-0.5, 0.5, easeInOut(range(t, 0, 2.04))), cp = V(Math.sin(a) * 1.6, 1.35, Math.cos(a) * 1.6);
    rg.update(b.position, cp.clone().sub(b.position).normalize(), t, 0.7, 1.3, 0.85); sp.update(t % 1.0);
    place(c, [cp.x, cp.y, cp.z], [0, 1.3, 0]);
    return { dof: { focus: 1.6, aperture: 0.004, maxblur: 0.008 }, bloom: 0.9 };
  } };
}

// 16  "Tameng hanya berguna kalau bisa menyerap pukulan lawan."  the shield spreads the blow out and holds
function s16({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-3, 5, 5] });
  const K = knightRig(scene, { shield: 'one' });
  const mc = mace(); scene.add(mc);
  const mesh = K.sh.children[0], rp = rippleOverlay(mesh);
  const G = V(1.26, 1.25, HZ), c = cam(32), TH = 0.5;
  return { scene, camera: c, update(t) {
    scene.updateMatrixWorld(true);
    const it = t - TH, rec = it > 0 ? Math.sin(Math.min(it, 0.5) / 0.5 * Math.PI * 0.5) * Math.exp(-it * 1.5) : 0;
    K.pose(t, { chest: [-0.05 * rec, 0, 0] }); K.kn.setMouth(0.2 * smooth(range(it, 0.2, 1.2)));
    const phi = it < 0 ? lerp(-0.5, Math.PI / 2, easeIn(range(t, 0.0, TH))) : Math.PI / 2 - 0.3 * Math.sin(Math.min(it, 0.4) / 0.4 * Math.PI * 0.5) - 1.2 * smooth(range(it, 0.5, 1.2));
    mc.position.copy(G).add(V(0, 0, 0)); mc.rotation.set(0, 0, phi); mc.visible = it < 1.4;
    const u = rp.material.uniforms;
    u.uCenter.value.copy(mesh.worldToLocal(HIT.clone()));
    u.uRadius.value = it > 0 ? 0.04 + easeOut(range(it, 0, 2.6)) * 0.55 : 0;
    u.uAmp.value = it > 0 ? Math.min(1, it * 8) * (1 - 0.75 * smooth(range(it, 1.6, 3.0))) : 0;
    u.uSpot.value = 0.05; u.uSpotAmp.value = 0.8; u.uTime.value = t * 0.8; u.uRings.value = 300; u.uBlot.value = 0.5 * smooth(range(it, 0.8, 2.0)) * (1 - 0.6 * smooth(range(it, 2.2, 3.2)));
    const k = easeInOut(range(t, 0, 3.31)), s = shake(t, it > 0 ? 2 * Math.exp(-it * 3) + 0.4 : 0.4, 21);
    place(c, [lerp(1.9, 1.5, k) + s[0], 1.38 + s[1], lerp(0.5, 0.3, k)], [0.55, 1.26, HZ]);
    return { dof: { focus: 1.5, aperture: 0.004, maxblur: 0.009 }, bloom: 0.5 };
  } };
}

// 17  "Tapi bola meriam membawa tenaga jauh di atas batas itu"  the ball creeps in, crackling with energy
function s17({ makeStage }) {
  const scene = makeStage({ shadowSize: 4, sunDir: [-2, 6, 5] });
  const K = knightRig(scene, { shield: 'steel' });
  const b = cannonball(0.1); scene.add(b);
  const gl = glowSprite(0xff3a1a, 0.7); scene.add(gl);
  const rg = rings(scene, 3); const tr = streak(0xff6a40); scene.add(tr);
  const c = cam(34);
  return { scene, camera: c, update(t) {
    const k = easeInOut(range(t, 0, 3.38)); const bx = lerp(2.0, 0.7, k);
    b.position.set(bx, 1.25, HZ); b.rotation.set(t * 4, t * 3, 0); b.material.emissiveIntensity = 0.4 + 0.8 * k;
    gl.position.copy(b.position); gl.material.opacity = 0.3 + 0.4 * k; gl.scale.setScalar(0.5 + 0.4 * k);
    const cp = V(bx + 0.45, 1.3, 1.3); rg.update(b.position, cp.clone().sub(b.position).normalize(), t, 0.9, 0.6, 0.8);
    tr.set(b.position.clone().add(V(1.2, 0, 0)), b.position, 0.01, 0.4 * k);
    K.pose(t, { neck: [0, 0, 0] }); K.kn.setMouth(lerp(0.0, 0.6, k));
    const s = shake(t, 0.5 + k, 22);
    place(c, [cp.x + s[0], cp.y + s[1], cp.z], [bx - 0.35, 1.22, HZ]);
    return { dof: { focus: 1.4, aperture: 0.005, maxblur: 0.01 }, bloom: 0.8 };
  } };
}

// 18  "jadi bukan cuma tameng yang hancur"  the steel shield bursts, the ball drives into the knight
function s18(ctx) {
  const S = hitScene(ctx, { shieldKind: 'steel', TI: 0.15, speed: 2.6, seed: 18 });
  const { K, c, scene } = S;
  return { scene, camera: c, update(t) {
    const it = hitUpdate(S, t, { drift: 0.9 });
    scatterPieces(K.sh, it, { dir: V(0, 0, -1), power: 2.2, seed: 18, floorY: -1.25, spin: 7 });
    const rec = easeIn(range(it, 0.1, 1.0));
    K.kn.root.position.x = -0.45 * rec;
    K.pose(t, { chest: [-0.2 * rec, 0, 0], neck: [-0.4 * rec, 0, 0], head: [-0.3 * rec, 0, 0] }); K.kn.setMouth(smooth(range(it, 0, 0.2)));
    const s = shake(t, it > 0 ? 3 * Math.exp(-it * 2) : 0.3, 23);
    place(c, [0.8 + s[0], 1.4 + s[1], 3.8], [0.1, 1.2, HZ]);
    return { dof: { focus: 3.8, aperture: 0.003, maxblur: 0.009 }, bloom: 0.75 };
  } };
}

// 19  "tapi juga orang di belakangnya"  the knight is thrown back
function s19({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-2, 6, 5] });
  const kn = makeHuman('plate'); kn.root.rotation.order = 'YXZ'; kn.root.rotation.y = Math.PI / 2; scene.add(kn.root);
  const d = steelShield(); d.position.set(0.62, 1.28, HZ); d.rotation.y = Math.PI / 2; scene.add(d);
  const dust = smoke(12, 19, { size: 0.4, rise: 0.6, spread: 1.2, life: 3, color: 0xcfd3d8, opacity: 0.45 }); dust.position.set(0.3, 1.0, HZ); scene.add(dust);
  const c = cam(46);
  return { scene, camera: c, update(t) {
    const it = 1.84 + t;
    scatterPieces(d, it * 0.8, { dir: V(0, 0, -1), power: 2.2, seed: 18, floorY: -1.25, spin: 7 });
    const f = easeOut(range(t, 0, 1.84)), a = easeOut(range(t, 0, 1.4));
    const kx = -0.45 - 1.3 * f;
    kn.root.position.set(kx, 0.45 * Math.sin(Math.PI * range(t, 0, 1.1)), HZ + 0.12);
    kn.root.rotation.x = -1.2 * a;
    kn.setPose({
      ...STAND, chest: [0, 0, 0], lSh: [-1.4, 0, 0.5], rSh: [-1.2, 0, -0.5], lEl: [-0.3, 0, 0], rEl: [-0.3, 0, 0],
      neck: [-0.35, 0, 0], head: [-0.3, 0, 0], lHip: [-0.5, 0, 0.1], lKn: [0.7, 0, 0], rHip: [-0.15, 0, -0.1], rKn: [0.35, 0, 0],
    });
    kn.setMouth(0.9);
    dust.update(it - 1.84 + 0.1);
    const s = shake(t, 0.6, 24);
    place(c, [kx + 0.5 + s[0], 1.0 + s[1], 5.0], [kx, 0.9, 0]);
    return { dof: { focus: 5.0, aperture: 0.0012, maxblur: 0.006 }, bloom: 0.55 };
  } };
}

// 20  "begitu meriam menguasai medan perang"  a battery of cannons
function s20({ makeStage }) {
  const scene = makeStage({ shadowSize: 8, sunDir: [-3, 6, 4] });
  const rig = [[3.4, 2.4], [4.2, -0.4], [5.0, -3.2]].map(([x, z], i) => {
    const C = cannonRig(scene, { x, z }); const bl = blast(scene, C.muzzle, C.dir, { size: 1.2, seed: 20 + i }); const b = cannonball(0.1); scene.add(b);
    return { C, bl, b, tf: 0.5 + i * 0.85 };
  });
  const c = cam(44);
  return { scene, camera: c, update(t) {
    for (const { C, bl, b, tf } of rig) { const it = t - tf; bl.update(it); b.visible = it > 0; b.position.copy(C.muzzle).addScaledVector(C.dir, Math.max(0, it) * 14); }
    const k = easeInOut(range(t, 0, 3.52)), s = shake(t, 0.8, 25);
    place(c, [lerp(-1.6, -0.6, k) + s[0], lerp(1.15, 1.3, k) + s[1], lerp(5.2, 4.6, k)], [lerp(3.6, 3.9, k), 1.2, lerp(-0.2, -0.8, k)]);
    return { dof: { focus: 6, aperture: 0.0012, maxblur: 0.006 }, bloom: 0.6 };
  } };
}

// 21  "benteng dibangun rendah, tebal, dan miring"  a ball glances off a thick sloped wall
function s21({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-3, 6, 5] });
  const w = fortWall(8); scene.add(w);
  const b = cannonball(0.12); scene.add(b);
  const HP = V(0.95, 0.72, 0);
  const sp = sparks(60, { speed: 1.6, spread: 1.2, gravity: -4, life: 0.6, size: 0.03, seed: 21, dir: V(1, 0.6, 0.6), color: [1, 0.8, 0.5] }); sp.position.copy(HP); scene.add(sp);
  const dust = smoke(14, 21, { size: 0.3, rise: 0.6, spread: 0.8, life: 2.2, color: 0xcdb999, opacity: 0.6 }); dust.position.copy(HP); scene.add(dust);
  const c = cam(40), TI = 1.9;
  return { scene, camera: c, update(t) {
    const it = t - TI;
    if (it < 0) b.position.set(HP.x + 0.12 - it * 1.5, HP.y + 0.05, 0);
    else b.position.set(HP.x + 0.12 + 1.0 * it, HP.y + 0.05 + 2.6 * it - 2.45 * it * it, 0);
    b.rotation.set(t * 3, 0, t * 2);
    sp.update(it); dust.update(it);
    const k = easeInOut(range(t, 0, 3.79)), s = shake(t, it > 0 ? 2 * Math.exp(-it * 3) + 0.4 : 0.4, 26);
    place(c, [lerp(1.4, 0.8, k) + s[0], lerp(1.2, 1.5, k) + s[1], lerp(8.4, 7.4, k)], [0.7, 0.95, 0]);
    return { dof: { focus: lerp(8.4, 7.4, k), aperture: 0.0015, maxblur: 0.006 }, bloom: 0.5 };
  } };
}

// 22  "dan zirah perlahan ditinggalkan"  armour left on its stand, dusty
function s22({ makeStage }) {
  const scene = makeStage({ shadowSize: 3, sunDir: [-4, 4, 3], sun: 1.6 });
  const st = stand(); st.rotation.y = -0.6; scene.add(st);
  const a = standArmor('plate'); a.group.position.y = 0.93; st.add(a.group);
  const dust = sparks(60, { speed: 0.05, spread: 3, gravity: 0.0, life: 4, size: 0.012, seed: 22, dir: V(0, 1, 0), color: [0.5, 0.5, 0.45] }); dust.position.set(-0.6, 1.0, 0.2); scene.add(dust);
  const c = cam(32);
  return { scene, camera: c, update(t) {
    dust.update(t * 0.5 + 0.2);
    const k = easeInOut(range(t, 0, 1.75));
    place(c, [lerp(0.8, 0.5, k), 1.45, lerp(2.5, 1.9, k)], [0, 1.45, 0]);
    return { dof: { focus: lerp(2.5, 1.9, k), aperture: 0.004, maxblur: 0.008 }, bloom: 0.35, exposure: 0.85 };
  } };
}

// 23  "Jadi, bisakah tameng ksatria menahan meriam?"  over the barrel at a worried knight
function s23({ makeStage }) {
  const scene = makeStage({ shadowSize: 5, sunDir: [-3, 6, 4] });
  const K = knightRig(scene, { shield: 'steel' }); const C = cannonRig(scene);
  const c = cam(32);
  return { scene, camera: c, update(t) {
    const w = smooth(range(t, 0.5, 3));
    K.pose(t, { neck: [0.1, 0.05, 0], head: [0.1, 0.05 + 0.04 * Math.sin(t * 9) * w, 0.04 * Math.sin(t * 7) * w] });
    K.kn.setMouth(0.2 + 0.2 * Math.sin(t * 6) * w);
    const k = easeInOut(range(t, 0, 3.32)), s = shake(t, 0.6, 27);
    place(c, [lerp(3.5, 3.0, k) + s[0], lerp(1.75, 1.6, k) + s[1], lerp(0.7, 0.45, k)], [0.1, lerp(1.35, 1.4, k), HZ]);
    return { dof: { focus: lerp(3.4, 2.9, k), aperture: 0.006, maxblur: 0.012 }, bloom: 0.45 };
  } };
}

// 24  "Tidak."  the shot, straight down the barrel
function s24({ makeStage }) {
  const scene = makeStage({ shadowSize: 5, sunDir: [-3, 6, 3] });
  const C = cannonRig(scene); const bl = blast(scene, C.muzzle, C.dir, { size: 2.2, seed: 24 });
  const b = cannonball(0.1); scene.add(b);
  const fl = glowSprite(0xffffff, 6); fl.position.copy(C.muzzle).addScaledVector(C.dir, 0.4); scene.add(fl);
  const c = cam(40), TF = 0.14;
  return { scene, camera: c, update(t) {
    const it = t - TF; bl.update(it);
    b.visible = it > 0; b.position.copy(C.muzzle).addScaledVector(C.dir, 0.15 + Math.max(0, it) * 12);
    fl.material.opacity = it < 0 ? 0 : Math.exp(-it * 9) * 0.9;
    const s = shake(t, it > 0 ? 6 * Math.exp(-it * 5) : 0.3, 28);
    place(c, [0.9 + s[0], 1.3 + s[1], 0.6], [2.4, 1.18, HZ]);
    return { dof: { focus: 1.6, aperture: 0.004, maxblur: 0.01 }, bloom: 1.2, exposure: 1 + 0.9 * (it > 0 ? Math.exp(-it * 8) : 0) };
  } };
}

// 25  "Dan di situlah era ksatria mulai berakhir."  wreckage, drifting smoke, the cannon in the distance
function s25({ makeStage }) {
  const scene = makeStage({ shadowSize: 6, sunDir: [-3, 5, 4] });
  const kn = makeHuman('plate'); kn.root.rotation.x = -Math.PI / 2 + 0.05; kn.root.position.set(0, 0.2, 0);
  const lay = new THREE.Group(); lay.rotation.y = -Math.PI / 2 + 0.25; lay.position.set(0.2, 0, 0.1); lay.add(kn.root); scene.add(lay);
  kn.setPose({ ...STAND, lSh: [0.3, 0, 0.7], rSh: [0.2, 0, -0.9], lEl: [-0.15, 0, 0], rEl: [-0.15, 0, 0], neck: [0, 0.5, 0], head: [0, 0.3, 0.3] }); kn.setMouth(0.1);
  debris(scene, steelShield, 0.7, 0.8, 3.1); debris(scene, woodShield, -1.0, 0.7, 5.3);
  const C = cannonRig(scene, { x: 4.8, z: -0.5 });
  const sm = smoke(16, 25, { size: 0.6, rise: 0.5, spread: 1.0, life: 9, opacity: 0.3, drift: V(-0.4, 0.1, 0) }); sm.position.copy(C.muzzle); scene.add(sm);
  const sm2 = smoke(12, 26, { size: 0.5, rise: 0.4, spread: 1.4, life: 9, opacity: 0.25, drift: V(-0.3, 0.1, 0) }); sm2.position.set(0.2, 0.2, 0); scene.add(sm2);
  const c = cam(40);
  return { scene, camera: c, update(t) {
    sm.update(t + 1.5); sm2.update(t + 1.0);
    const k = easeInOut(range(t, 0, 3.22));
    place(c, [lerp(0.4, 1.1, k), lerp(1.4, 1.7, k), lerp(3.4, 4.4, k)], [lerp(0.9, 1.1, k), 0.25, 0]);
    return { dof: { focus: lerp(3.3, 4.7, k), aperture: 0.002, maxblur: 0.008 }, bloom: 0.4 };
  } };
}

export const SHOTS = [
  { start: 0.0, end: 2.72, build: s1 }, { start: 2.72, end: 6.62, build: s2 }, { start: 6.62, end: 10.62, build: s3 },
  { start: 10.62, end: 12.16, build: s4 }, { start: 12.16, end: 14.51, build: s5 }, { start: 14.51, end: 17.31, build: s6 },
  { start: 17.31, end: 21.42, build: s7 }, { start: 21.42, end: 26.91, build: s8 }, { start: 26.91, end: 30.41, build: s9 },
  { start: 30.41, end: 35.66, build: s10 }, { start: 35.66, end: 37.21, build: s11 }, { start: 37.21, end: 38.80, build: s12 },
  { start: 38.80, end: 39.88, build: s13 }, { start: 39.88, end: 41.03, build: s14 }, { start: 41.03, end: 43.07, build: s15 },
  { start: 43.07, end: 46.38, build: s16 }, { start: 46.38, end: 49.76, build: s17 }, { start: 49.76, end: 51.60, build: s18 },
  { start: 51.60, end: 54.08, build: s19 }, { start: 54.08, end: 57.60, build: s20 }, { start: 57.60, end: 61.39, build: s21 },
  { start: 61.39, end: 63.14, build: s22 }, { start: 63.14, end: 66.46, build: s23 }, { start: 66.46, end: 67.20, build: s24 },
  { start: 67.20, end: DURATION + 1, build: s25 },
];
