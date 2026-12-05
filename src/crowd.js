// crowds, atoms and small props for the "can a billion people jump the Earth away" short
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './space.js';
import { glowSprite } from './props.js';
import { V } from './anim.js';

const SHIRTS = [0xff5a4e, 0xffb01f, 0xffe23a, 0x37c96b, 0x2f9bff, 0xa86bff, 0xff6fb5, 0xf2f2f2, 0x23b5c4];
const SKINS = [0xf2c29a, 0xd9a074, 0xb07a50, 0x8a5a38];
const cap = (r, l, x, y, z, rz = 0) => { const g = new THREE.CapsuleGeometry(r, l, 3, 8); g.rotateZ(rz); g.translate(x, y, z); return g; };
let G;
function parts() {
  if (G) return G;
  const torso = cap(0.2, 0.32, 0, 1.02, 0);
  const arms = mergeGeometries([cap(0.065, 0.42, 0.34, 1.37, 0, -0.62), cap(0.065, 0.42, -0.34, 1.37, 0, 0.62)]); // raised, cheering
  const shirt = mergeGeometries([torso, arms]);
  const legs = mergeGeometries([cap(0.09, 0.52, 0.11, 0.37, 0), cap(0.09, 0.52, -0.11, 0.37, 0)]);
  const head = new THREE.SphereGeometry(0.19, 14, 10); head.translate(0, 1.57, 0);
  const hair = new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42); hair.translate(0, 1.59, -0.015);
  const eyes = mergeGeometries([-1, 1].map(s => { const e = new THREE.SphereGeometry(0.032, 6, 5); e.translate(s * 0.07, 1.6, 0.175); return e; }));
  return (G = { shirt, legs, head, hair, eyes });
}
// n cheering people facing +z. fn(i, t, r) -> {x,y,z,s,sy,yaw}; call .update(t)
export function crowd(n, fn, seed = 4) {
  const P = parts(); const R = rng(seed); const rs = Array.from({ length: n }, () => [R(), R(), R(), R()]);
  const g = new THREE.Group(); const mk = (geo, color) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.65 }), n); m.frustumCulled = false; m.castShadow = n < 900; g.add(m); return m; };
  const list = [mk(P.shirt, 0xffffff), mk(P.legs, 0x2c3a5e), mk(P.head, 0xffffff), mk(P.hair, 0x2a1c14), mk(P.eyes, 0x15100e)];
  const c = new THREE.Color(); for (let i = 0; i < n; i++) { list[0].setColorAt(i, c.set(SHIRTS[Math.floor(rs[i][0] * SHIRTS.length)])); list[2].setColorAt(i, c.set(SKINS[Math.floor(rs[i][1] * SKINS.length)])); }
  const o = new THREE.Object3D();
  g.update = (t) => { for (let i = 0; i < n; i++) { const a = fn(i, t, rs[i]); const s = Math.max(0.0001, a.s ?? 1); o.position.set(a.x, a.y, a.z); o.rotation.set(0, a.yaw ?? 0, 0); o.scale.set(s, s * (a.sy ?? 1) * (0.9 + rs[i][3] * 0.2), s); o.updateMatrix(); list.forEach(m => m.setMatrixAt(i, o.matrix)); } list.forEach(m => { m.instanceMatrix.needsUpdate = true; }); };
  g.setCount = (k) => list.forEach(m => { m.count = Math.max(0, Math.min(n, Math.floor(k))); });
  g.update(0); return g;
}
// grid positions with jitter
export const grid = (i, cols, dx, dz, r, j = 0.3) => ({ x: ((i % cols) - (cols - 1) / 2) * dx + (r[2] - 0.5) * dx * j, z: -Math.floor(i / cols) * dz + (r[3] - 0.5) * dz * j });

export function proton(r = 1) {
  const g = new THREE.Group(); const R = rng(21); const cols = [0xff5a4e, 0xff8a4e, 0x4ea8ff];
  g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0xff5a4e, roughness: 0.25, clearcoat: 1, emissive: 0x7a1a10, emissiveIntensity: 0.7, transparent: true, opacity: 0.9 })));
  const gl = glowSprite(0xff8060, r * 3.6); gl.material.opacity = 0.45; g.add(gl);
  for (let i = 0; i < 3; i++) { const v = V(R() - 0.5, R() - 0.5, 0.9).normalize(); const q = new THREE.Mesh(new THREE.SphereGeometry(r * 0.16, 16, 12), new THREE.MeshBasicMaterial({ color: cols[i] === 0xff5a4e ? 0xffe0a0 : cols[i], toneMapped: false })); q.position.copy(v.multiplyScalar(r * 1.02)); g.add(q); }
  return g;
}
export function atom(r = 3) {
  const g = new THREE.Group();
  const nuc = new THREE.Group(); const R = rng(8); for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(r * 0.085, 20, 14), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xff5a4e : 0x9aa7b8, emissive: i % 2 ? 0x601008 : 0x111820, roughness: 0.35 })); s.position.set(R() - 0.5, R() - 0.5, R() - 0.5).multiplyScalar(r * 0.22); nuc.add(s); } g.add(nuc);
  const orbits = [[0.3, 0], [1.35, 0.7], [-1.2, -0.8]].map(([a, b], i) => { const o = new THREE.Group(); o.rotation.set(a + 0.9, b, i * 1.05); const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.008, 8, 120), new THREE.MeshBasicMaterial({ color: 0x7fd0ff, transparent: true, opacity: 0.75, toneMapped: false })); o.add(ring); const e = new THREE.Mesh(new THREE.SphereGeometry(r * 0.065, 16, 12), new THREE.MeshBasicMaterial({ color: 0xdff6ff, toneMapped: false })); o.add(e); const gl = glowSprite(0x7fd0ff, r * 0.4); e.add(gl); g.add(o); return { e, k: i }; });
  const halo = glowSprite(0x2a6aa8, r * 2.8); halo.material.opacity = 0.35; g.add(halo);
  g.update = (t) => { orbits.forEach(({ e, k }) => { const a = t * (3 + k) + k * 2; e.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); }); nuc.rotation.set(t * 0.7, t, 0); };
  g.update(0); return g;
}
export function megaphone() {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.35 });
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.08, 0.55, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.35, side: THREE.DoubleSide })); horn.rotation.x = Math.PI / 2; horn.position.z = 0.27; g.add(horn);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 10, 36), new THREE.MeshStandardMaterial({ color: 0xffffff })); rim.position.z = 0.55; g.add(rim);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 20), m); back.rotation.x = Math.PI / 2; back.position.z = -0.08; g.add(back);
  g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g;
}
