// giant slingshot, flying man, moon, capsule, parachute and the "dadar" man for the "catapult to the moon" short
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { person } from './world.js';
import { rng } from './space.js';
import { glowSprite } from './props.js';
import { line } from './whale.js';
import { V, lerp, clamp } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.65, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const cyl = (a, b, h, mat, x, y, z, n = 24) => mesh(new THREE.CylinderGeometry(a, b, h, n), mat, x, y, z);
const bx = (w, h, d, mat, x, y, z, r = 0.1) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);

// slingshot: posts at z = ±w, height h, launches toward +x. g.set(pocketPoint) in local space
export function sling(h = 8, w = 2.8) {
  const g = new THREE.Group(); const wood = std(0x9a6232, { roughness: 0.8 }), steel = std(0x4a5566, { metalness: 0.7, roughness: 0.4 }), yellow = std(0xf5b82e, { roughness: 0.45 });
  for (const s of [1, -1]) { g.add(cyl(0.42, 0.62, h, wood, 0, h / 2, s * w)); for (let i = 1; i < 5; i++) g.add(cyl(0.6 - i * 0.03, 0.62 - i * 0.03, 0.22, yellow, 0, i * h / 5, s * w)); g.add(mesh(new THREE.SphereGeometry(0.62, 24, 16), yellow, 0, h + 0.15, s * w)); g.add(bx(2.4, 0.6, 1.9, steel, 0, 0.3, s * w)); }
  const rubberM = std(0xd9603c, { roughness: 0.55 });
  const bands = [0, 1, 2, 3].map(() => { const m = line(V(0, 0, 0), V(0, 1, 0), 0.16, 0xd9603c); m.material = rubberM; m.castShadow = true; g.add(m); return m; });
  const pocket = new THREE.Group(); pocket.add(bx(0.35, 1.5, 1.9, std(0x6a3b22), 0, 0, 0, 0.15)); g.add(pocket);
  g.set = (p) => { pocket.position.copy(p); [1, -1].forEach((s, i) => { bands[i * 2].set(V(0, h - 0.1, s * w), p.clone().add(V(0, 0.5, s * 0.9))); bands[i * 2 + 1].set(V(0, h - 1.0, s * w), p.clone().add(V(0, -0.4, s * 0.9))); }); };
  g.set(V(0, h - 0.5, 0)); return g;
}

// the traveller: group origin at the body's centre. g.fly(angle) lays him along a direction in the x-y plane
export function hero(scale = 1.5, { helmet = false } = {}) {
  const g = new THREE.Group(); const h = person({ shirt: 0xff7a1f, pants: 0x2c3a5e, scale }); h.root.position.y = -0.9 * scale; g.add(h.root);
  if (helmet) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.165, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), std(0xf2f4f8, { roughness: 0.25, metalness: 0.3 })); m.position.y = 0.12; m.scale.set(1, 1.05, 1.1); h.j.head.add(m); }
  g.h = h;
  g.pose = (p) => { h.setPose({ lSh: [0.05, 0, 0.16], rSh: [0.05, 0, -0.16], lEl: [-0.25, 0, 0], rEl: [-0.25, 0, 0], lHip: [0, 0, 0.07], rHip: [0, 0, -0.07], lAn: [0, 0, -0.07], rAn: [0, 0, 0.07], ...p }); g.updateMatrixWorld(true); };
  g.pose({}); return g;
}
export const SUPER = (t) => ({ lSh: [-2.95, 0, 0.28], rSh: [-2.95, 0, -0.28], lEl: [-0.12, 0, 0], rEl: [-0.12, 0, 0], lHip: [0.08 + Math.sin(t * 13) * 0.06, 0, 0.1], rHip: [0.08 - Math.sin(t * 13) * 0.06, 0, -0.1], lKn: [0.15, 0, 0], rKn: [0.15, 0, 0], head: [-0.5, 0, 0] });
export const FLAIL = (t) => ({ lSh: [-1.6 + Math.sin(t * 11) * 0.9, 0, 0.9], rSh: [-1.6 - Math.sin(t * 11) * 0.9, 0, -0.9], lEl: [-0.5, 0, 0], rEl: [-0.5, 0, 0], lHip: [-0.5 + Math.sin(t * 9) * 0.5, 0, 0.2], rHip: [-0.5 - Math.sin(t * 9) * 0.5, 0, -0.2], lKn: [0.8, 0, 0], rKn: [0.8, 0, 0] });
export const SIT = { lSh: [-0.7, 0, 0.3], rSh: [-0.7, 0, -0.3], lEl: [-0.7, 0, 0], rEl: [-0.7, 0, 0], lHip: [-1.45, 0, 0.12], rHip: [-1.45, 0, -0.12], lKn: [1.35, 0, 0], rKn: [1.35, 0, 0] };

// flattened man: an omelette with a face. faces up (+y), g.face(k) tilts toward camera
export function dadar(r = 1.6) {
  const g = new THREE.Group(); const R = rng(41);
  const blob = (rad, th, color, y) => { const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2; const k = rad * (1 + 0.09 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 9)); i ? s.lineTo(Math.cos(a) * k, Math.sin(a) * k) : s.moveTo(k, 0); } const geo = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.06, bevelSegments: 3 }); const m = mesh(geo, std(color, { roughness: 0.55 }), 0, y, 0); m.rotation.x = -Math.PI / 2; return m; };
  g.add(blob(r, 0.12, 0xd9962e, 0.05)); g.add(blob(r * 0.82, 0.1, 0xffd04a, 0.14));
  for (let i = 0; i < 16; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * r * 0.75; const s = mesh(new THREE.SphereGeometry(0.07, 8, 6), std([0xff8a2a, 0x5fae3f, 0xffb340][i % 3]), Math.cos(a) * d, 0.3, Math.sin(a) * d); s.scale.y = 0.4; g.add(s); }
  const white = std(0xffffff, { roughness: 0.3 }), black = std(0x1a1210, { roughness: 0.2 });
  for (const s of [1, -1]) { const e = mesh(new THREE.SphereGeometry(r * 0.17, 20, 14), white, s * r * 0.28, 0.36, -r * 0.12); e.scale.y = 0.7; g.add(e); const p = mesh(new THREE.SphereGeometry(r * 0.075, 14, 10), black, s * r * 0.28 + s * r * 0.03, 0.48, -r * 0.1); g.add(p); }
  const mouth = mesh(new THREE.TorusGeometry(r * 0.2, r * 0.035, 8, 24, Math.PI), black, 0, 0.33, r * 0.36); mouth.rotation.x = -Math.PI / 2; g.add(mouth);
  const shoe = std(0x2a2f3a); for (const s of [1, -1]) { g.add(bx(r * 0.26, 0.2, r * 0.46, shoe, s * r * 0.45, 0.12, r * 1.12)); g.add(bx(r * 0.5, 0.16, r * 0.22, std(0xff7a1f), s * r * 1.12, 0.12, 0)); g.add(mesh(new THREE.SphereGeometry(r * 0.12, 14, 10), std(0xe8b08c), s * r * 1.42, 0.14, 0)); }
  return g;
}

function moonTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); const R = rng(31);
  x.fillStyle = '#c9c9c6'; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(105,108,115,0.28)'; x.beginPath(); x.ellipse(R() * 1024, R() * 512, 25 + R() * 80, 18 + R() * 55, R() * 3, 0, 7); x.fill(); }
  for (let i = 0; i < 260; i++) { const cx = R() * 1024, cy = R() * 512, r = 2 + R() * R() * 24; x.fillStyle = 'rgba(90,92,98,0.45)'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 1 + r * 0.12; x.beginPath(); x.arc(cx, cy, r, 0.6, 3.6); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function moon(r = 2) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.MeshStandardMaterial({ map: moonTexture(), roughness: 0.95, emissive: 0x333338, emissiveIntensity: 0.35 })); return m; }

// Apollo-like capsule, heat shield on the -y side. g.set(heat)
export function capsule() {
  const g = new THREE.Group(); const hull = std(0xd7dce4, { metalness: 0.8, roughness: 0.3 }), dark = std(0x15202e, { metalness: 0.6, roughness: 0.15 });
  g.add(cyl(0.55, 1.7, 2.1, hull, 0, 0.55, 0, 40)); g.add(cyl(0.3, 0.55, 0.4, std(0x8b95a5, { metalness: 0.7 }), 0, 1.8, 0, 30));
  for (let i = -1; i <= 1; i++) { const w = mesh(new THREE.SphereGeometry(0.2, 16, 12), dark, i * 0.55, 0.45, 1.2 - Math.abs(i) * 0.12); w.scale.z = 0.35; g.add(w); }
  const sm = std(0x6a4026, { roughness: 0.8, emissive: 0xff5a10, emissiveIntensity: 0 }); const s = mesh(new THREE.SphereGeometry(2.4, 40, 16, 0, Math.PI * 2, Math.PI - 0.8, 0.8), sm, 0, 1.17, 0); g.add(s);
  const glows = Array.from({ length: 14 }, (_, i) => { const q = glowSprite(i % 2 ? 0xff8a20 : 0xffd060, 1.7); const a = i / 14 * 6.283; q.position.set(Math.cos(a) * 1.35, -1.05 - (i % 3) * 0.18, Math.sin(a) * 1.35); g.add(q); return q; });
  g.set = (k, t = 0) => { sm.emissiveIntensity = 2.2 * k; glows.forEach((q, i) => { q.material.opacity = 0.85 * k; q.scale.setScalar(1.5 + 0.5 * Math.sin(t * 27 + i * 2.1)); q.visible = k > 0.02; }); };
  g.set(0); return g;
}

// parachute canopy that stays limp in vacuum. origin at the harness
export function chute() {
  const g = new THREE.Group(); const cols = [0xff4a3c, 0xffffff];
  const top = new THREE.Group(); g.add(top);
  for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 14, i / 10 * 6.283, 0.6283, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: cols[i % 2], roughness: 0.8, side: THREE.DoubleSide })); top.add(m); }
  const ls = Array.from({ length: 6 }, () => { const l = line(V(0, 0, 0), V(0, 1, 0), 0.015, 0xf0f2f6); g.add(l); return l; });
  // k = 0 open, 1 limp and crumpled above the jumper
  g.set = (k, t = 0) => { const y = lerp(4.0, 2.6, k); top.position.set(lerp(0, 1.4, k) + Math.sin(t * 2) * 0.05, y, 0); top.scale.set(lerp(1, 0.42, k), lerp(0.75, 1.5, k), lerp(1, 0.42, k)); top.rotation.z = lerp(0, -0.9, k) + Math.sin(t * 1.6) * 0.06; top.updateMatrixWorld(true); g.updateMatrixWorld(true); ls.forEach((l, i) => { const a = i / 6 * 6.283; const e = V(Math.cos(a) * 1.48, 0, Math.sin(a) * 1.48).applyMatrix4(top.matrix); l.set(V((i % 2 ? 0.25 : -0.25), 0, 0), e); }); };
  g.set(0); return g;
}

// outline of Sumatra, [lon, lat]
const SUM = [[95.3, 5.6], [96.3, 5.25], [97.5, 5.2], [98.3, 4.4], [98.8, 3.8], [99.8, 3.1], [100.6, 2.3], [101.2, 2.2], [101.5, 1.7], [102.3, 1.3], [103.1, 0.6], [102.8, 0.1], [103.5, -0.2], [103.4, -0.8], [104.4, -1.1], [104.9, -2.0], [105.0, -2.4], [105.8, -2.9], [106.0, -3.3], [105.9, -4.2], [105.9, -5.0], [105.8, -5.85], [105.3, -5.55], [104.6, -5.95], [104.4, -5.45], [103.6, -4.95], [102.3, -4.0], [101.4, -2.9], [100.8, -2.0], [100.3, -0.9], [99.7, -0.1], [99.1, 0.35], [98.8, 1.55], [98.2, 2.2], [97.7, 2.4], [97.3, 3.1], [96.4, 3.8], [95.7, 4.6], [95.2, 5.3]];
export const geoXZ = (lon, lat, k = 1) => V((lon - 100.6) * k, 0, -(lat + 0.2) * k);
export function sumatra(k = 1.4) {
  const g = new THREE.Group(); const s = new THREE.Shape(); SUM.forEach(([lo, la], i) => { const p = geoXZ(lo, la, k); i ? s.lineTo(p.x, -p.z) : s.moveTo(p.x, -p.z); });
  const m = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }), std(0x57a85a, { roughness: 0.9 })); m.rotation.x = -Math.PI / 2; g.add(m);
  const R = rng(66); const hill = std(0x3d7f45, { roughness: 1, flatShading: true });
  const spine = [[96.4, 4.6], [97.4, 3.8], [98.5, 2.6], [99.4, 1.4], [100.2, 0.2], [101.0, -1.1], [101.8, -2.2], [102.7, -3.2], [103.6, -4.2], [104.5, -4.9]];
  for (let i = 0; i < spine.length - 1; i++) for (let j = 0; j < 4; j++) { const u = j / 4; const p = geoXZ(lerp(spine[i][0], spine[i + 1][0], u), lerp(spine[i][1], spine[i + 1][1], u), k); const h = 0.35 + R() * 0.55; g.add(mesh(new THREE.ConeGeometry(0.3 + R() * 0.2, h, 6), hill, p.x + (R() - 0.5) * 0.25, 0.62 + h / 2, p.z + (R() - 0.5) * 0.25)); }
  return g;
}

// the long launch rail: a track from point a to point b with pylons. g.set(k) grows it
export function rail(a, b, w = 0.9) {
  const g = new THREE.Group(); const d = b.clone().sub(a); const L = d.length(); const u = d.clone().normalize(); const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), u);
  const steel = std(0xdfe6f0, { metalness: 0.65, roughness: 0.3 }), red = std(0xff5a3c, { emissive: 0xff3a14, emissiveIntensity: 0.7 });
  const bed = new THREE.Group(); bed.quaternion.copy(q); bed.position.copy(a); g.add(bed);
  const deck = bx(1, 0.2, w, steel, 0.5, 0, 0, 0.03); const strip = bx(1, 0.09, w * 0.25, red, 0.5, 0.16, 0, 0.02); bed.add(deck, strip);
  const ties = []; for (let x = 0.2; x < L; x += 0.8) { const t = bx(0.16, 0.5, w * 1.25, std(0x4a5566), x, -0.3, 0, 0.03); bed.add(t); ties.push([t, x]); }
  g.set = (k) => { const l = Math.max(0.01, L * clamp(k)); for (const m of [deck, strip]) { m.scale.x = l; m.position.x = l / 2; } ties.forEach(([t, x]) => { t.visible = x <= l; }); };
  g.set(1); return g;
}
