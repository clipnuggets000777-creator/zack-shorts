// chilies, sambal, ice and the closing like / subscribe props for the "sambal vs iceberg" short
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, label } from './space.js';
import { V, lerp, clamp } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const sph = (r, mat, x, y, z) => mesh(new THREE.SphereGeometry(r, 22, 16), mat, x, y, z);
const bx = (w, h, d, mat, x, y, z, r = 0.1) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);

function chiliGeo(seg = 18, rings = 22) {
  const pts = Array.from({ length: rings + 1 }, (_, i) => { const u = i / rings; const r = u < 0.82 ? 0.36 * Math.pow(Math.sin(Math.min(1, u / 0.55) * Math.PI / 2), 0.8) + 0.012 : 0.37 * Math.cos((u - 0.82) / 0.18 * Math.PI / 2 * 0.92); return new THREE.Vector2(r, u * 2.2); });
  const g = new THREE.LatheGeometry(pts, seg); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + 0.17 * (2.2 - y) ** 2 * 0.65); } g.computeVertexNormals(); return g;
}
// a cartoon rawit chili, tip at y = 0, cap at y = 2.2, face looks toward +z
export function chili({ color = 0xe8261c, face = true, shades = false } = {}) {
  const g = new THREE.Group(); const skin = new THREE.MeshPhysicalMaterial({ color, roughness: 0.28, clearcoat: 0.9 }); g.add(mesh(chiliGeo(40, 44), skin));
  const green = std(0x3f8f34); const cap = sph(0.27, green, 0, 2.2, 0); cap.scale.y = 0.55; g.add(cap); const st = mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.55, 10), green, 0.1, 2.52, 0); st.rotation.z = -0.4; g.add(st);
  const white = std(0xffffff, { roughness: 0.2 }), black = std(0x160c0a, { roughness: 0.2 });
  if (face) { const f = new THREE.Group(); f.position.set(0.03, 1.55, 0.33); g.add(f);
    if (shades) { for (const s of [1, -1]) f.add(bx(0.25, 0.16, 0.08, black, s * 0.15, 0.08, 0.06, 0.04)); f.add(bx(0.12, 0.035, 0.05, black, 0, 0.12, 0.07, 0.01)); }
    else for (const s of [1, -1]) { const e = sph(0.11, white, s * 0.13, 0.08, 0); e.scale.z = 0.6; f.add(e); f.add(sph(0.05, black, s * 0.12, 0.07, 0.08)); const b = bx(0.2, 0.045, 0.05, black, s * 0.13, 0.23, 0.06, 0.015); b.rotation.z = s * 0.4; f.add(b); }
    const m = mesh(new THREE.TorusGeometry(0.12, 0.028, 8, 22, Math.PI), black, 0, -0.17, 0.03); m.rotation.z = Math.PI; f.add(m); g.userData.mouth = m; }
  return g;
}
// pile or rain of small chilies; fn(i, t, rnd) -> {x,y,z,rx,rz,s}
export function chilies(n, fn, seed = 3) {
  const geo = chiliGeo(9, 10); geo.translate(0, -1.1, 0); const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }), n); const R = rng(seed); const rs = Array.from({ length: n }, () => [R(), R(), R(), R()]); const c = new THREE.Color(); const cols = [0xe8261c, 0xd11f16, 0xff4a22, 0xf07a1e, 0x57a63a];
  rs.forEach((r, i) => m.setColorAt(i, c.set(cols[r[3] < 0.1 ? 4 : Math.floor(r[2] * 4)]))); const o = new THREE.Object3D();
  m.update = (t) => { rs.forEach((r, i) => { const a = fn(i, t, r); o.position.set(a.x, a.y, a.z); o.rotation.set(a.rx ?? 0, r[1] * 6, a.rz ?? 0); o.scale.setScalar(Math.max(0.0001, a.s ?? 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; };
  m.setCount = (k) => { m.count = Math.floor(clamp(k, 0, 1) * n); }; m.update(0); m.castShadow = n < 1500; m.receiveShadow = true; m.frustumCulled = false; return m;
}
// heap positions for chilies(): radius r, height h
export const heap = (n, r, h, s) => (i, t, q) => { const u = Math.pow(i / n, 0.6); const a = q[0] * 6.283; const d = Math.sqrt(q[1]) * r * (1 - u * 0.92); return { x: Math.cos(a) * d, y: u * h + 0.2 * s, z: Math.sin(a) * d * 0.75, rx: 1.57 + (q[2] - 0.5) * 1.2, rz: (q[3] - 0.5) * 2, s }; };

// a lumpy heap of red sambal with seeds and chili bits; unit radius 1, height set by sy
export function sambal(r = 2, h = 1, seed = 6) {
  const g = new THREE.Group(); const geo = new THREE.SphereGeometry(1, 72, 36, 0, Math.PI * 2, 0, Math.PI / 2); const p = geo.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.07 * Math.sin(v.x * 11 + v.z * 7) + 0.05 * Math.sin(v.z * 17 - v.y * 13) + 0.035 * Math.sin(v.x * 29 + v.y * 23); v.multiplyScalar(k); p.setXYZ(i, v.x * r, v.y * h, v.z * r); } geo.computeVertexNormals();
  g.add(mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xc8230f, roughness: 0.3, clearcoat: 0.8 })));
  const R = rng(seed); const seedM = std(0xf6dc8a), bitM = std(0x7a1608), leaf = std(0x4f9a38); const u = Math.min(r, h * 1.6);
  for (let i = 0; i < 130; i++) { const a = R() * 6.283, t = Math.acos(R()); const x = Math.sin(t) * Math.cos(a) * r * 1.03, y = Math.cos(t) * h * 1.03, z = Math.sin(t) * Math.sin(a) * r * 1.03; const q = i % 3 === 0 ? sph(u * 0.055, bitM, x, y, z) : i % 17 === 0 ? sph(u * 0.045, leaf, x, y, z) : sph(u * 0.033, seedM, x, y, z); q.scale.y = 0.55; g.add(q); }
  return g;
}
// stone cobek with sambal in it
export function cobek(r = 2) {
  const g = new THREE.Group(); const stone = std(0x6c6a68, { roughness: 0.95, flatShading: true });
  const prof = [[0.02, 0], [r * 0.7, 0], [r * 0.95, r * 0.18], [r * 1.12, r * 0.42], [r * 0.98, r * 0.45], [r * 0.78, r * 0.26], [0.02, r * 0.2]].map(a => new THREE.Vector2(...a));
  const bowl = mesh(new THREE.LatheGeometry(prof, 36), stone); bowl.material.side = THREE.DoubleSide; g.add(bowl);
  const s = sambal(r * 0.82, r * 0.34, 12); s.position.y = r * 0.24; g.add(s); g.userData.sambal = s;
  const pestle = mesh(new THREE.CapsuleGeometry(r * 0.13, r * 0.75, 6, 16), stone, r * 0.55, r * 0.82, -r * 0.1); pestle.rotation.z = -0.75; g.add(pestle);
  return g;
}
// big ladle, bowl at the origin
export function ladle(r = 1.6) {
  const g = new THREE.Group(); const steel = std(0xd5dce6, { metalness: 0.85, roughness: 0.28, side: THREE.DoubleSide });
  g.add(mesh(new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), steel)); const rim = mesh(new THREE.TorusGeometry(r, r * 0.06, 10, 48), steel); rim.rotation.x = Math.PI / 2; g.add(rim);
  const h = bx(r * 3, r * 0.17, r * 0.3, steel, r * 2.35, r * 0.55, 0, 0.05); h.rotation.z = 0.36; g.add(h); const s = sambal(r * 0.93, r * 0.55, 8); g.add(s); g.userData.sambal = s; return g;
}
// stream of sambal blobs from a point down to height y1
export function pour(scene, n = 90, seed = 18) {
  const R = rng(seed); const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 9), new THREE.MeshPhysicalMaterial({ color: 0xc8230f, roughness: 0.28, clearcoat: 0.8 }), n); m.frustumCulled = false; scene.add(m); const o = new THREE.Object3D(); const rs = Array.from({ length: n }, () => [R(), R(), R()]);
  return (t, from, y1, w = 0.35, k = 1) => { rs.forEach((r, i) => { const q = (i / n + t * 0.9) % 1; o.position.set(from.x + (r[0] - 0.5) * w * (0.6 + q) - q * 0.5, lerp(from.y, y1, q * (0.35 + 0.65 * q)), from.z + (r[1] - 0.5) * w); const s = w * (0.45 + r[2] * 0.5) * (i < n * k ? 1 : 0.0001); o.scale.set(Math.max(0.0001, s), Math.max(0.0001, s * 1.7), Math.max(0.0001, s)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; };
}

const iceMat = () => new THREE.MeshPhysicalMaterial({ color: 0xd8f1ff, roughness: 0.16, clearcoat: 1, flatShading: true, emissive: 0x2a5a80, emissiveIntensity: 0.22 });
// jagged iceberg, waterline at y = 0
export function iceberg(r = 4, h = 5, seed = 9) {
  const geo = new THREE.IcosahedronGeometry(1, 3); const p = geo.attributes.position; const R = rng(seed); const peaks = Array.from({ length: 16 }, () => [V(R() - 0.5, R() * 0.9, R() - 0.5).normalize(), (R() - 0.35) * 0.55]); const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); let k = 1; for (const [d, a] of peaks) k += a * Math.max(0, n.dot(d)) ** 7; v.multiplyScalar(k); p.setXYZ(i, v.x * r, v.y > 0 ? v.y * h : v.y * h * 0.35, v.z * r * 0.8); } geo.computeVertexNormals();
  return mesh(geo, iceMat());
}
// ice block with an unimpressed face (front = +z), bottom at y = 0
export function iceCube(s = 2, face = true) {
  const g = new THREE.Group(); g.add(bx(s, s, s, new THREE.MeshPhysicalMaterial({ color: 0xcdeeff, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.93, emissive: 0x2a5a80, emissiveIntensity: 0.25 }), 0, s / 2, 0, s * 0.12));
  if (face) { const black = std(0x13222e, { roughness: 0.3 }), white = std(0xffffff); for (const d of [1, -1]) { const e = sph(s * 0.12, white, d * s * 0.2, s * 0.6, s * 0.5); e.scale.z = 0.35; g.add(e); g.add(sph(s * 0.05, black, d * s * 0.2, s * 0.58, s * 0.545)); g.add(bx(s * 0.28, s * 0.09, s * 0.05, std(0xcdeeff), d * s * 0.2, s * 0.675, s * 0.56, 0.01)); g.add(bx(s * 0.24, s * 0.025, s * 0.03, black, d * s * 0.2, s * 0.655, s * 0.59, 0.008)); } g.add(bx(s * 0.28, s * 0.035, s * 0.04, black, 0, s * 0.33, s * 0.52, 0.01)); }
  return g;
}
export function puddle(r = 2, color = 0x7cc8f0) { const m = mesh(new THREE.CylinderGeometry(r, r * 1.05, 0.06, 48), new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.85 })); m.scale.z = 0.7; return m; }
// thermometer, bulb at y = 0, g.set(0..1)
export function thermo(h = 5) {
  const g = new THREE.Group(); const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.38, clearcoat: 1 }); const red = std(0xff2a1a, { emissive: 0xb01000, emissiveIntensity: 0.6 });
  g.add(mesh(new THREE.CapsuleGeometry(0.34, h, 8, 20), glass, 0, h / 2 + 0.3, 0)); g.add(sph(0.62, glass, 0, 0, 0)); g.add(sph(0.47, red, 0, 0, 0)); const col = mesh(new THREE.CylinderGeometry(0.18, 0.18, 1, 16), red); g.add(col);
  for (let i = 1; i < 10; i++) g.add(bx(i % 3 ? 0.2 : 0.34, 0.055, 0.05, std(0x1d2733), 0.34, 0.5 + i * (h - 0.4) / 10, 0.3, 0.01));
  g.set = (k) => { const L = Math.max(0.05, clamp(k) * h); col.scale.y = L; col.position.y = 0.2 + L / 2; }; g.set(0.4); return g;
}
// like / subscribe / follow / comment props, all facing +z, centred
export function thumb(s = 1) {
  const g = new THREE.Group(); const skin = std(0x2f9bff, { roughness: 0.35 }); g.add(bx(1.5, 1.3, 0.8, skin, 0.2, -0.1, 0, 0.3)); for (let i = 0; i < 3; i++) g.add(bx(0.5, 0.06, 0.85, std(0x1c6fc4), 0.7, -0.4 + i * 0.32, 0, 0.02)); const t = mesh(new THREE.CapsuleGeometry(0.27, 0.85, 8, 18), skin, -0.18, 0.85, 0); t.rotation.z = -0.28; g.add(t); g.add(bx(0.42, 1.4, 0.9, std(0xffffff), -0.8, -0.18, 0, 0.12)); g.scale.setScalar(s); return g;
}
export function button(text, color = 0xff2222, w = 5, h = 1.4) {
  const g = new THREE.Group(); g.add(bx(w, h, 0.5, std(color, { roughness: 0.3, emissive: color, emissiveIntensity: 0.35 }), 0, 0, 0, h * 0.28)); const l = label(text, h * 0.78, '#ffffff'); l.position.set(0, 0, 0.45); g.add(l); return g;
}
export function bubble(w = 4, h = 2.4, color = 0xffffff) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.4, emissive: color, emissiveIntensity: 0.25 }); g.add(bx(w, h, 0.4, m, 0, 0, 0, 0.19)); const tail = mesh(new THREE.ConeGeometry(0.42, 0.9, 3), m, -w * 0.28, -h / 2 - 0.3, 0); tail.rotation.z = Math.PI; g.add(tail); return g;
}
export function cursor(s = 1) {
  const sh = new THREE.Shape(); [[0, 0], [0, -1.5], [0.38, -1.16], [0.62, -1.7], [0.92, -1.56], [0.68, -1.04], [1.16, -1.0]].forEach(([x, y], i) => i ? sh.lineTo(x, y) : sh.moveTo(x, y));
  const m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 2 }), std(0xffffff, { emissive: 0x555555 })); m.scale.setScalar(s); return m;
}
// a tongue-side heat sensor: channel in a membrane
export function receptor() {
  const g = new THREE.Group(); const mem = std(0xe8707a, { roughness: 0.6 });
  const R = rng(5); for (let x = -7; x <= 7; x += 0.75) for (let z = -2.2; z <= 0.8; z += 0.75) { if (Math.abs(x) < 1.9 && z > -1.4) continue; g.add(sph(0.42, mem, x + (R() - 0.5) * 0.2, (R() - 0.5) * 0.2, z)); }
  g.add(bx(15, 1.5, 3, std(0xb8465a), 0, -1.0, -0.8, 0.3));
  const prot = std(0x7b52d6, { roughness: 0.35, emissive: 0x3a1a8a, emissiveIntensity: 0.4 });
  const parts = [-1, 1].map(s => { const p = mesh(new THREE.CapsuleGeometry(0.62, 2.1, 8, 22), prot, s * 0.9, 0.55, 0); p.rotation.z = -s * 0.16; g.add(p); return p; });
  g.add(mesh(new THREE.CapsuleGeometry(0.5, 2.0, 8, 18), prot, 0, 0.3, -0.9));
  g.set = (k) => { prot.emissive.setRGB(lerp(0.2, 1, k), lerp(0.1, 0.2, k), lerp(0.55, 0.05, k)); parts.forEach((p, i) => { p.position.x = (i ? 1 : -1) * (0.9 + 0.22 * k); }); };
  return g;
}
export function molecule(s = 1) {
  const g = new THREE.Group(); const a = std(0xff4a22, { emissive: 0xa01a00, emissiveIntensity: 0.5, roughness: 0.3 }), b = std(0xffc24a, { roughness: 0.3 });
  [[0, 0, 0], [0.42, 0.2, 0], [0.82, -0.02, 0.1], [-0.4, -0.18, 0.05], [1.2, 0.2, 0]].forEach((p, i) => g.add(sph(i % 2 ? 0.24 : 0.3, i % 2 ? b : a, ...p))); g.scale.setScalar(s); return g;
}
