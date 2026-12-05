// walkable cumulus, droplets and a giant shoe for the "walking on a cloud with zero weight" short
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './space.js';
import { V } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
// a cumulus whose walkable top sits near y = 0; w x d footprint, hangs down by about h
export function cumulus(w = 8, d = 5, h = 2.4, seed = 1, { n = 150, tint = 0xffffff, glow = 0x7f99bb } = {}) {
  const R = rng(seed); const mat = new THREE.MeshStandardMaterial({ color: tint, roughness: 1, emissive: glow, emissiveIntensity: 0.3 });
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), mat, n); const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, k = Math.sqrt(R()); const x = Math.cos(a) * k * w / 2, z = Math.sin(a) * k * d / 2; const edge = 1 - k * k * 0.6;
    const r = (0.28 + R() * 0.42) * Math.min(w, d) / 5 * (0.55 + edge * 0.6); const top = i % 3 !== 0;
    const y = top ? -r * 0.9 - R() * 0.12 + (k > 0.8 ? R() * 0.2 : 0) : -r - R() * h * edge * 0.8;
    o.position.set(x, y, z); o.scale.set(r, r * (top ? 0.85 : 0.75), r); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  }
  m.receiveShadow = true; m.frustumCulled = false; return m;
}
export function droplets(n = 700, box = [9, 14, 7], seed = 5, r = 0.07) {
  const R = rng(seed); const mat = new THREE.MeshPhysicalMaterial({ color: 0xcfeaff, roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85, emissive: 0x4f9fe0, emissiveIntensity: 0.35 });
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), mat, n); m.frustumCulled = false; const o = new THREE.Object3D();
  const d = Array.from({ length: n }, () => [(R() - 0.5) * box[0], (R() - 0.5) * box[1], (R() - 0.5) * box[2], r * (0.4 + R() * R() * 2), R() * 6.3]);
  m.update = (t) => { d.forEach(([x, y, z, s, p], i) => { o.position.set(x + Math.sin(t * 0.8 + p) * 0.15, y + Math.sin(t * 0.6 + p * 2) * 0.2, z + Math.cos(t * 0.7 + p) * 0.15); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; };
  m.update(0); return m;
}
export function drop(s = 1) {
  const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI; const y = -Math.cos(a); pts.push(new THREE.Vector2(Math.sin(a) * (y > 0 ? 1 - y * y * 0.35 * y : 1) * 0.62 * (y > 0.3 ? 1 - (y - 0.3) * 0.45 : 1), y > 0 ? y * 1.35 : y * 0.62)); }
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshPhysicalMaterial({ color: 0x3fb0ff, roughness: 0.06, clearcoat: 1, emissive: 0x0a5fa8, emissiveIntensity: 0.55 })); m.scale.setScalar(s); return m;
}
// big sneaker with a leg, sole bottom at y = 0, toe to +x
export function shoe() {
  const g = new THREE.Group(); const white = std(0xf4f4f0), red = std(0xe2573b), pants = std(0x2c3a5e, { roughness: 0.85 });
  const box = (w, h, d, m, x, y, r = 0.2) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), m); b.position.set(x, y, 0); g.add(b); return b; };
  box(3.5, 0.42, 1.6, white, 0.35, 0.21); box(3.2, 0.7, 1.45, red, 0.3, 0.74, 0.34); box(1.55, 0.95, 1.4, red, -0.5, 1.2, 0.45); box(0.95, 0.5, 1.5, white, 1.65, 0.62, 0.24);
  for (let i = 0; i < 3; i++) { const l = box(0.13, 0.1, 1.2, white, 0.42 + i * 0.34, 1.2 - i * 0.07, 0.04); l.rotation.z = -0.25; }
  const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.66, 6, 8, 24), pants); leg.position.set(-0.6, 5.0, 0); g.add(leg);
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g;
}
export function wireCube(s, color = 0xffd23c, th = 0.05) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  for (const axis of [0, 1, 2]) for (const a of [-1, 1]) for (const b of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(axis === 0 ? s + th : th, axis === 1 ? s + th : th, axis === 2 ? s + th : th), m); const p = [0, 0, 0]; p[(axis + 1) % 3] = a * s / 2; p[(axis + 2) % 3] = b * s / 2; e.position.set(...p); g.add(e); }
  return g;
}
