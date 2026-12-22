// Karakter asli buatan sendiri: zombi, kuntilanak, manusia, pocong, monyet, tulang.
import * as THREE from 'three';
const mat = (color, rough = 0.8, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
export function mesh(geo, m, p = [0, 0, 0], s = [1, 1, 1], r = [0, 0, 0]) {
  const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r);
  o.castShadow = o.receiveShadow = true; return o;
}
export const sph = (r, m, p, s, seg = 20) => mesh(new THREE.SphereGeometry(r, seg, seg - 4), m, p, s);
export const capsule = (r, len, m, p, s, rot) => mesh(new THREE.CapsuleGeometry(r, len, 6, 14), m, p, s, rot);
export const cyl = (a, b, h, m, p, s, rot, seg = 20) => mesh(new THREE.CylinderGeometry(a, b, h, seg), m, p, s, rot);

const G = (p = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...p); return g; };
function limb(parent, x, y, len, r, m, tip, tipM) {
  const up = G([x, y, 0]); parent.add(up);
  up.add(capsule(r, len - r, m, [0, -len / 2, 0]));
  const lo = G([0, -len, 0]); up.add(lo);
  lo.add(capsule(r * 0.85, len - r, tipM, [0, -len / 2, 0]));
  if (tip) { const e = G([0, -len, 0]); lo.add(e); tip(e); }
  return { up, lo };
}
function face(head, o) {
  const eyeW = mat(o.eyeW ?? 0xf6f2ea, 0.2, o.glow ? { emissive: o.glow, emissiveIntensity: 0.9 } : {});
  const dark = mat(0x140b0a, 0.5);
  const eyes = [];
  for (const s of [-1, 1]) {
    if (o.socket) head.add(sph(0.052, mat(o.socket, 1), [s * 0.066, 0.02, 0.165], [1, 0.9, 0.35]));
    const e = sph(0.034, eyeW, [s * 0.066, 0.022, 0.176], [1, o.droop ? 0.72 : 1, 0.6]); head.add(e);
    const p = sph(0.014, dark, [s * 0.066, 0.02, 0.199], [1, 1, 0.5]); head.add(p);
    const b = capsule(0.009, 0.06, o.brow ?? dark, [s * 0.068, 0.078, 0.19], [1, 1, 0.6], [0, 0, Math.PI / 2 - s * 0.16]); head.add(b);
    eyes.push({ e, p, b, s });
  }
  head.add(sph(0.026, o.skin, [0, -0.025, 0.2], [0.85, 1.2, 1]));
  const mouth = sph(0.05, mat(0x3a0a0c, 0.9), [0, -0.092, 0.172], [1, 0.2, 0.4]); head.add(mouth);
  const teeth = mesh(new THREE.BoxGeometry(0.06, 0.016, 0.012), mat(0xe8e0c4, 0.4), [0, -0.078, 0.19]); head.add(teeth);
  return (open, mood = 0) => {
    mouth.scale.set(1 + open * 0.2, 0.18 + open * 0.8, 0.4); teeth.visible = open > 0.3; teeth.position.y = -0.092 + open * 0.034;
    for (const { b, s } of eyes) { b.rotation.z = Math.PI / 2 - s * (0.16 - mood * 0.55); b.position.y = 0.078 + (mood < 0 ? 0.015 : 0); }
  };
}
// kerangka dasar berkaki
function biped({ skin, shirt, pants, shoe, sleeve }) {
  const root = G(), body = G(); root.add(body);
  const hips = G([0, 0.86, 0]); body.add(hips);
  const spine = G(); hips.add(spine);
  spine.add(capsule(0.17, 0.3, shirt, [0, 0.27, 0], [1.12, 1, 0.74]));
  hips.add(capsule(0.15, 0.04, pants, [0, 0.01, 0], [1.1, 1, 0.78]));
  spine.add(cyl(0.055, 0.065, 0.12, skin, [0, 0.6, 0]));
  const head = G([0, 0.8, 0]); spine.add(head);
  head.add(sph(0.19, skin, [0, 0.005, 0], [0.92, 1.04, 0.95], 28));
  head.add(sph(0.11, skin, [0, -0.082, 0.05], [1.05, 0.78, 1], 24));
  for (const s of [-1, 1]) head.add(sph(0.042, skin, [s * 0.178, 0, 0], [0.5, 1, 0.8]));
  const hand = (e) => { e.add(sph(0.05, skin, [0, -0.02, 0], [0.9, 1.15, 0.6])); for (let i = -1; i <= 1; i++) e.add(capsule(0.012, 0.05, skin, [i * 0.025, -0.085, 0.01])); };
  const foot = (e) => e.add(capsule(0.06, 0.12, shoe, [0, -0.005, 0.055], [1, 1, 0.8], [Math.PI / 2, 0, 0]));
  const arms = [-1, 1].map(s => limb(spine, s * 0.25, 0.46, 0.29, 0.052, sleeve, hand, skin));
  const legs = [-1, 1].map(s => limb(hips, s * 0.1, -0.02, 0.41, 0.077, pants, foot, pants));
  return { root, body, hips, spine, head, arms, legs };
}

const SHIRTS = [0x7a4b3a, 0x3f5a6e, 0x6e6a45, 0x5b4668, 0x8a3b33, 0x2f6b5c, 0x55585f, 0x9a7a35, 0x46638f, 0x6b3b4e];
export function zombie(i = 0, num = null) {
  const skin = mat([0x8fae86, 0x9bb08f, 0x83a48e][i % 3], 0.75);
  const shirt = mat(SHIRTS[i % 10], 0.95);
  const b = biped({ skin, shirt, sleeve: shirt, pants: mat([0x3b3a36, 0x2e3a4a, 0x4a3d2c][i % 3], 0.95), shoe: mat(0x241d18, 0.9) });
  const set = face(b.head, { skin, glow: 0x6b6420, eyeW: 0xf4ee9a, socket: 0x54664a, droop: i % 2 });
  const hair = mat([0x1c1712, 0x3a2b1c, 0x55524c][i % 3], 1);
  for (let k = 0; k < 9; k++) { const a = k * 2.4 + i; b.head.add(sph(0.075 - (k % 3) * 0.01, hair, [Math.sin(a) * 0.11, 0.13 + Math.cos(k * 1.7) * 0.03, Math.cos(a) * 0.09 - 0.04], [1, 0.6, 1], 12)); }
  for (let k = 0; k < 4; k++) b.spine.add(mesh(new THREE.ConeGeometry(0.03, 0.1, 4), shirt, [-0.12 + k * 0.08, 0.04, 0.11], [1, 1, 0.4], [Math.PI, 0, 0]));
  b.spine.add(sph(0.05, mat(0x5f1d1a, 0.6), [0.07 - 0.02 * (i % 4), 0.33, 0.12], [1, 0.7, 0.25]));
  if (num != null) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.fillStyle = '#b3261e'; x.font = 'bold 92px sans-serif'; x.textAlign = 'center'; x.fillText(num, 64, 96);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    b.spine.add(mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: t, transparent: true }), [0, 0.3, 0.15]));
  }
  return { ...b, kind: 'Z', set, skin, phase: i * 1.73 };
}

export function human(i = 0, old = false) {
  const skin = mat([0xd8a27a, 0xc08a62, 0xe2b08a, 0xb67d57][i % 4], 0.6);
  const shirt = mat(old ? 0x1f3d6b : [0xf2b134, 0xe0573e, 0x3d8bd4, 0x4caf6d, 0xd96aa7, 0xf0ede4][i % 6], 0.9);
  const b = biped({ skin, shirt, sleeve: shirt, pants: mat(old ? 0x2b2b30 : [0x2f3b52, 0x6b5a43, 0x3c3c42][i % 3]), shoe: mat(0x3a2b20) });
  const set = face(b.head, { skin });
  const hair = mat(old ? 0xe8e8e8 : [0x17120f, 0x2b1c12, 0x0f0f10][i % 3], 0.9);
  const cap = mesh(new THREE.SphereGeometry(0.2, 28, 16, 0, Math.PI * 2, 0, 1.35), hair, [0, 0.022, -0.012], [0.96, 1.05, 1.02], [-0.3, 0, 0]); b.head.add(cap);
  if (old) {
    b.head.add(sph(0.09, hair, [0, -0.15, 0.1], [1.1, 1, 0.7]));
    b.head.add(cyl(0.16, 0.17, 0.09, mat(0x172c52), [0, 0.2, 0])); b.head.add(cyl(0.2, 0.2, 0.015, mat(0x111111), [0, 0.165, 0.06]));
  } else if (i % 2) b.head.add(sph(0.12, hair, [0, -0.02, -0.12], [1.2, 1.5, 0.8]));
  return { ...b, kind: 'H', set, skin, phase: i * 2.1 };
}

export function kunti(i = 0) {
  const skin = mat(0xe4ebe6, 0.55, { emissive: 0x2c3a40, emissiveIntensity: 0.5 });
  const gown = mat(0xf2f4f6, 0.85, { emissive: 0x56606e, emissiveIntensity: 0.45, side: THREE.DoubleSide });
  const hair = mat(0x0d0b10, 0.75);
  const root = G(), body = G(); root.add(body);
  const pts = [[0.4, 0.14], [0.34, 0.3], [0.24, 0.55], [0.17, 0.82], [0.14, 0.98], [0.17, 1.16], [0.2, 1.3], [0.12, 1.4], [0.06, 1.43]].map(p => new THREE.Vector2(...p));
  const lg = new THREE.LatheGeometry(pts, 48);
  const P = lg.attributes.position;
  for (let k = 0; k < P.count; k++) { const y = P.getY(k); const a = Math.atan2(P.getZ(k), P.getX(k)); const f = Math.max(0, 1 - (y - 0.14) / 0.85); const w = 1 + Math.sin(a * 11 + i) * 0.11 * f; P.setX(k, P.getX(k) * w); P.setZ(k, P.getZ(k) * w * 0.85); if (y < 0.2) P.setY(k, y + Math.sin(a * 7 + i * 2) * 0.09 + Math.sin(a * 17) * 0.04); }
  lg.computeVertexNormals(); body.add(mesh(lg, gown));
  const spine = G(); body.add(spine);
  const hand = (e) => { e.add(sph(0.04, skin, [0, -0.02, 0], [0.9, 1.2, 0.6])); for (let k = -1.5; k <= 1.5; k++) e.add(capsule(0.008, 0.09, skin, [k * 0.02, -0.095, 0.01])); };
  const arms = [-1, 1].map(s => limb(spine, s * 0.2, 1.27, 0.27, 0.05, gown, hand, gown));
  const head = G([0, 1.6, 0]); spine.add(head);
  head.add(cyl(0.05, 0.06, 0.12, skin, [0, -0.17, 0]));
  head.add(sph(0.175, skin, [0, 0, 0], [0.9, 1.08, 0.94], 28));
  const set = face(head, { skin, socket: 0x6d7480, eyeW: 0xffffff });
  head.add(mesh(new THREE.SphereGeometry(0.2, 32, 16, 0, Math.PI * 2, 0, 1.12), hair, [0, 0.014, -0.012], [0.96, 1.08, 1], [-0.22, 0, 0]));
  head.add(sph(0.18, hair, [0, -0.04, -0.075], [1.08, 1.3, 0.8]));
  const back = mesh(new THREE.CylinderGeometry(0.17, 0.27, 0.85, 32, 8, true, Math.PI * 0.6, Math.PI * 0.8), mat(0x0d0b10, 0.75, { side: THREE.DoubleSide }), [0, -0.36, -0.01]); head.add(back);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) head.add(capsule(0.03 - k * 0.005, 0.55 - k * 0.1, hair, [s * (0.16 - k * 0.012), -0.22 + k * 0.04, 0.04 + k * 0.035], [1, 1, 0.7], [0, 0, s * (0.07 + k * 0.02)]));
  return { root, body, spine, head, arms, legs: [], kind: 'K', set, skin, gown, phase: i * 1.31 };
}

export function pocong(i = 0) {
  const cloth = mat(0xece7da, 0.95), skin = mat(0xaeb9ac, 0.7);
  const root = G(), body = G(); root.add(body);
  body.add(capsule(0.22, 1.1, cloth, [0, 0.82, 0], [1, 1, 0.75]));
  const head = G([0, 1.63, 0]); body.add(head);
  head.add(sph(0.2, cloth, [0, 0.02, -0.04], [1, 1.1, 1])); head.add(sph(0.15, skin, [0, 0, 0.05], [0.9, 1, 0.9]));
  const knot = mesh(new THREE.ConeGeometry(0.09, 0.2, 10), cloth, [0, 0.3, -0.04]); head.add(knot);
  for (const y of [0.35, 0.95, 1.42]) body.add(mesh(new THREE.TorusGeometry(0.21, 0.018, 8, 32), mat(0xb9b09a), [0, y, 0], [1.03, 0.78, 1], [Math.PI / 2, 0, 0]));
  const set = face(head, { skin: mat(0xaeb9ac), socket: 0x394039 }); head.children.slice(-9).forEach(o => { o.position.z -= 0.012; });
  return { root, body, head, arms: [], legs: [], kind: 'P', set, phase: i };
}

export function monkey(i = 0) {
  const fur = mat(0x7b5230, 1), skin = mat(0xd9a877, 0.7);
  const b = biped({ skin, shirt: fur, sleeve: fur, pants: fur, shoe: skin });
  const set = face(b.head, { skin });
  b.head.add(mesh(new THREE.SphereGeometry(0.21, 24, 16, 0, Math.PI * 2, 0, 1.25), fur, [0, 0.015, -0.02], [1, 1.05, 1], [-0.35, 0, 0]));
  for (const s of [-1, 1]) b.head.add(sph(0.09, fur, [s * 0.21, 0.02, -0.02], [0.45, 1, 1]));
  b.hips.add(mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 32, 4.2), fur, [0, 0.12, -0.34], [1, 1, 1], [0, Math.PI / 2, 0]));
  b.root.scale.setScalar(0.68);
  return { ...b, kind: 'M', set, phase: i };
}

export function skeleton(i = 0) {
  const bone = mat(0xe9e2cc, 0.7), dark = mat(0x151210, 1), g = G();
  g.add(sph(0.17, bone, [-0.62, 0.15, 0], [1, 0.95, 0.95]));
  for (const s of [-1, 1]) g.add(sph(0.045, dark, [-0.62 + 0.02, 0.19, 0.14 * 1 + 0.0], [1, 1, 0.6]).translateX(s * 0.06));
  g.add(capsule(0.028, 0.62, bone, [-0.1, 0.06, 0], [1, 1, 1], [0, 0, Math.PI / 2]));
  for (let k = 0; k < 6; k++) g.add(mesh(new THREE.TorusGeometry(0.16 - k * 0.008, 0.017, 6, 24, Math.PI), bone, [-0.36 + k * 0.085, 0.04, 0], [1, 1, 1], [0, Math.PI / 2, 0]));
  const long = (x, z, a, l) => { const o = G([x, 0.04, z]); o.rotation.y = a; o.add(capsule(0.027, l, bone, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2])); for (const s of [-1, 1]) o.add(sph(0.045, bone, [s * (l / 2 + 0.02), 0, 0])); g.add(o); };
  long(0.48, 0.14, 0.25 + i, 0.4); long(0.5, -0.16, -0.3, 0.4); long(0.92, 0.2, -0.2, 0.36); long(-0.2, 0.34, 0.6 + i, 0.28); long(-0.1, -0.36, -0.5, 0.28);
  return g;
}

const FACTORY = { Z: zombie, H: human, S: (i) => human(i, true), K: kunti, P: pocong, M: monkey };
export function makeActor(type, i, num) { return type === 'Z' ? zombie(num != null ? num - 1 : i, num) : FACTORY[type](i); }

// pose tiap karakter: hanya bergantung pada t
export function pose(c, act, t) {
  const p = t * 1.0 + c.phase, walk = (act === 'walk' || act === 'run') ? 1 : 0, sp = act === 'run' ? 9 : 3.6;
  const B = c.body; B.position.set(0, 0, 0); B.rotation.set(0, 0, 0);
  if (c.kind === 'M') c.root.scale.setScalar(0.68);
  let open = 0, mood = 0;
  const arm = (s, x, z, bend) => { const a = c.arms[s]; if (!a) return; a.up.rotation.set(x, 0, z); a.lo.rotation.set(bend, 0, 0); };
  for (const l of c.legs) { l.up.rotation.set(0, 0, 0); l.lo.rotation.set(0, 0, 0); }
  if (c.kind === 'Z') { arm(0, -1.25 + Math.sin(p * 2) * 0.1, -0.08, -0.15); arm(1, -1.05 + Math.cos(p * 1.7) * 0.12, 0.08, -0.3); c.head.rotation.set(0.1, Math.sin(p * 0.7) * 0.15, Math.sin(p * 0.9) * 0.22); c.spine.rotation.set(0.14, 0, Math.sin(p * 1.3) * 0.05); open = 0.3 + 0.2 * Math.sin(p * 2.2); }
  else if (c.kind === 'K') { arm(0, -0.12, -0.14 - Math.sin(p) * 0.04, -0.1); arm(1, -0.12, 0.14 + Math.sin(p) * 0.04, -0.1); c.head.rotation.set(0.05, 0, Math.sin(p * 0.6) * 0.1); c.spine.rotation.set(0, 0, 0); B.position.y = 0.12 + Math.sin(p * 1.8) * 0.07; }
  else if (c.arms.length) { arm(0, Math.sin(p) * 0.05, -0.12, -0.1); arm(1, -Math.sin(p) * 0.05, 0.12, -0.1); c.head.rotation.set(0, Math.sin(p * 0.8) * 0.2, 0); c.spine.rotation.set(0, 0, 0); }
  if (walk && c.kind !== 'K') {
    const w = t * sp + c.phase;
    c.legs.forEach((l, k) => { const q = w + k * Math.PI; l.up.rotation.x = Math.sin(q) * (act === 'run' ? 0.8 : 0.4); l.lo.rotation.x = Math.max(0, -Math.cos(q)) * (act === 'run' ? 1.2 : 0.55); });
    if (c.kind === 'H' || c.kind === 'M') { arm(0, -Math.sin(w) * 0.9, -0.15, -1.1); arm(1, Math.sin(w) * 0.9, 0.15, -1.1); c.spine.rotation.x = 0.2; open = 0.7; mood = -1; }
    B.position.y = Math.abs(Math.cos(w)) * 0.045;
  }
  if (c.kind === 'P') B.position.y = Math.abs(Math.sin(p * 2.4)) * 0.18;
  switch (act) {
    case 'laugh': open = 0.55 + 0.45 * Math.abs(Math.sin(p * 11)); c.head.rotation.x = -0.22 + Math.sin(p * 11) * 0.05; mood = 0.5; break;
    case 'scared': arm(0, -0.5, -0.9, -2.0); arm(1, -0.5, 0.9, -2.0); open = 1; mood = -1; B.position.x = Math.sin(t * 30 + c.phase) * 0.012; break;
    case 'attack': arm(0, -2.0 + Math.sin(p * 7) * 0.5, -0.2, -0.5); arm(1, -1.6 - Math.sin(p * 7) * 0.5, 0.2, -0.5); c.spine.rotation.x = 0.25; open = 0.7; mood = 1; break;
    case 'bite': arm(0, -1.5, 0.15, -0.3); arm(1, -1.5, -0.15, -0.3); open = Math.abs(Math.sin(p * 6)); c.spine.rotation.x = 0.3; mood = 1; break;
    case 'angry': mood = 1; open = 0.6; arm(0, -0.3, -1.1, -1.4); arm(1, -0.3, 1.1, -1.4); B.position.x = Math.sin(t * 26 + c.phase) * 0.015; break;
    case 'sleep': c.head.rotation.set(0.35, 0, 0.3); open = 0; break;
    case 'sit': if (c.kind === 'Z') { c.legs.forEach(l => { l.up.rotation.x = -1.5; l.lo.rotation.x = 0.1; }); B.position.y = -0.7; arm(0, -0.3, -0.2, -0.3); arm(1, -0.3, 0.2, -0.3); } else { B.position.y = -0.38; c.head.rotation.x = 0.28; } break;
    case 'awake': c.legs.forEach(l => { l.up.rotation.x = -1.5; }); B.position.y = -0.7; open = 0.8; mood = 1; c.head.rotation.set(-0.1, 0, 0); break;
    case 'fall': B.rotation.x = -Math.min(1.45, t * t * 3); B.position.y = 0.1; open = 1; mood = -1; break;
    case 'lie': B.rotation.z = Math.PI / 2; B.position.set(0.85, 0.2, 0); arm(0, 0, -0.1, 0); arm(1, 0, 0.1, 0); c.head.rotation.set(0, 0, 0); open = 0.2; break;
    case 'sink': B.position.y = -0.55 - Math.min(0.12, t * 0.03); break;
    case 'hurt': if (c.arms[0]) c.arms[0].lo.visible = false; c.spine.rotation.z = 0.18; open = 0.6; break;
    case 'ghost': break;
  }
  c.set(open, mood);
}
