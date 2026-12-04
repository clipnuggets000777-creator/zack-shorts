// blue whale, balloons and ocean for the "can helium balloons lift a whale" short (1 unit = 1 m)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './space.js';
import { V } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

// cartoon blue whale, 24 long, head at +x, body centre at the origin
export function whale() {
  const g = new THREE.Group();
  // [x, half height, half width, centre y]
  const K = [[-12, 0.28, 0.35, 0.5], [-10, 0.65, 0.7, 0.3], [-7, 1.35, 1.35, 0.1], [-3, 2.3, 2.25, 0], [1, 2.75, 2.7, 0], [5, 2.65, 2.65, -0.05], [8, 2.25, 2.35, -0.15], [10.3, 1.55, 1.75, -0.3], [11.6, 0.75, 0.95, -0.4], [12, 0.05, 0.08, -0.42]];
  const at = (x) => { let i = 0; while (i < K.length - 2 && x > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[i - 1] || a, n = K[i + 2] || b; const t = (x - a[0]) / (b[0] - a[0]); return [1, 2, 3].map(j => 0.5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - n[j]) * t * t + (3 * a[j] - p[j] - 3 * b[j] + n[j]) * t * t * t)); };
  const NX = 120, NA = 72, pos = [], col = [], idx = [];
  const top = new THREE.Color(0x3f6f9f), belly = new THREE.Color(0xcfe0ea), groove = new THREE.Color(0x8fa9bd), spot = new THREE.Color(0x5d8bb5), R = rng(3);
  for (let i = 0; i <= NX; i++) { const x = -12 + 24 * i / NX; const [h, w, cy] = at(x);
    for (let j = 0; j <= NA; j++) { const a = j / NA * Math.PI * 2; const s = Math.sin(a), c = Math.cos(a); pos.push(x, cy + s * Math.max(0.02, h), c * Math.max(0.02, w));
      let k = top; if (s < -0.28 && x > -5) k = (x > 0 && j % 3 === 0) ? groove : belly; else if (R() > 0.94) k = spot; col.push(k.r, k.g, k.b); } }
  for (let i = 0; i < NX; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 0.35, side: THREE.DoubleSide }); g.add(new THREE.Mesh(geo, skin));
  const dark = std(0x3f6f9f);
  const fin = (pts, depth) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i += 2) s.quadraticCurveTo(...pts[i], ...pts[i + 1]); const e = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.08, bevelSegments: 3 }); return new THREE.Mesh(e, dark); };
  const fluke = new THREE.Group(); fluke.position.set(-11.7, 0.5, 0); g.add(fluke); const f = fin([[0.4, 0], [-0.6, 1.6], [-2.8, 3.6], [-2.2, 1.4], [-1.9, 0], [-2.2, -1.4], [-2.8, -3.6], [-0.6, -1.6], [0.4, 0]], 0.18); f.rotation.x = Math.PI / 2; f.position.y = 0.09; fluke.add(f); g.fluke = fluke;
  g.fins = [1, -1].map(s => { const p = new THREE.Group(); p.position.set(4.2, -1.5, s * 2.15); const m = fin([[0.8, 0], [0.2, 1.8], [-2.4, 3.4], [-1.2, 1.6], [-1.0, 0]], 0.16); m.rotation.x = s * Math.PI / 2; m.position.y = s * 0.08; p.add(m); p.rotation.x = s * 0.45; g.add(p); return p; });
  const d = fin([[-5.6, 1.5], [-6.6, 2.3], [-7.6, 2.4], [-7.2, 1.8], [-7.4, 1.1]], 0.12); d.position.z = -0.06; g.add(d);
  const white = std(0xffffff, { roughness: 0.2 }), black = std(0x0d0f12, { roughness: 0.15 });
  g.eyes = []; g.lids = [];
  for (const s of [1, -1]) { const [, w] = at(8.2); const z = s * w * 0.93;
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.52, 32, 24), white); e.position.set(8.2, 0.25, z); g.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.29, 24, 18), black); p.position.set(8.33, 0.22, z + s * 0.34); g.add(p); const hl = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(8.45, 0.36, z + s * 0.6); g.add(hl); g.eyes.push(p);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), dark); lid.position.copy(e.position); g.add(lid); g.lids.push(lid);
    const pts = []; for (let i = 0; i <= 30; i++) { const x = 6.4 + 5.3 * i / 30; const [h, ww, cy] = at(x); const yy = -0.95 + 0.42 * (i / 30) ** 2 - 0.25 * Math.sin(Math.PI * i / 30); const sn = Math.max(-0.97, Math.min(0.97, (yy - cy) / h)); pts.push(V(x, cy + sn * h, s * ww * Math.sqrt(1 - sn * sn) * 1.012)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.08, 8), std(0x223a55))); }
  // k: 0 wide open, 0.55 relaxed, 1 shut. happy tilts the lids
  g.lid = (k = 0.2) => g.lids.forEach((l, i) => { l.rotation.x = (i ? -1 : 1) * lerpA(-0.55, 1.45, k); });
  g.swim = (t, a = 1) => { fluke.rotation.z = Math.sin(t * 3) * 0.22 * a; g.fins.forEach((p, i) => { p.rotation.x = (i ? -1 : 1) * (0.45 + Math.sin(t * 2.2) * 0.12 * a); }); };
  g.lid(0.2); g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
const lerpA = (a, b, k) => a + (b - a) * k;

const COLS = [0xff3b4e, 0xffb01f, 0xffe23a, 0x37c96b, 0x2f9bff, 0xa86bff, 0xff6fb5];
// one big glossy balloon with a knot, centre at the origin
export function balloon(r = 1, color = COLS[0]) {
  const g = new THREE.Group(); const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.15 });
  const s = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 36), m); s.scale.y = 1.18; s.castShadow = true; g.add(s);
  const k = new THREE.Mesh(new THREE.ConeGeometry(r * 0.12, r * 0.18, 16), m); k.position.y = -r * 1.24; g.add(k); g.body = s; return g;
}
export function line(a, b, r = 0.02, color = 0xe9edf2) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
  m.set = (p, q) => { const d = q.clone().sub(p); const L = Math.max(0.001, d.length()); m.position.copy(p).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(r, L, r); };
  m.set(a, b); return m;
}
// thousands of balloons in an ellipsoid. userData.count controls how many show
export function cloud(n, rx, ry, rz, br, seed = 1) {
  const R = rng(seed); const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(br, 14, 10), new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 0.8 }), n);
  const o = new THREE.Object3D(); const c = new THREE.Color();
  for (let i = 0; i < n; i++) { let v; do { v = V(R() * 2 - 1, R() * 2 - 1, R() * 2 - 1); } while (v.lengthSq() > 1); o.position.set(v.x * rx, v.y * ry, v.z * rz); o.scale.set(1, 1.18, 1).multiplyScalar(0.8 + R() * 0.4); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.set(COLS[Math.floor(R() * COLS.length)])); }
  mesh.frustumCulled = false; return mesh;
}
// a bunch of balloons tied to anchor points: group origin = bunch centre
export function lift(scene, anchors, opts = {}) {
  const { n = 700, rx = 11, ry = 5.5, rz = 6, br = 0.85, seed = 4 } = opts;
  const c = cloud(n, rx, ry, rz, br, seed); scene.add(c); const R = rng(seed + 9);
  const ls = []; for (const a of anchors) for (let i = 0; i < 5; i++) { const off = V((R() - 0.5) * rx * 1.3, -ry * 0.6, (R() - 0.5) * rz); const l = line(V(), V(0, 1, 0), 0.03); scene.add(l); ls.push([l, a, off]); }
  return (bunch, body) => { c.position.copy(bunch); body.updateMatrixWorld(true); ls.forEach(([l, a, off]) => l.set(body.localToWorld(a.clone()), bunch.clone().add(off))); };
}
export const HOOKS = [V(6, 2.4, 0), V(1, 2.7, 0), V(-4, 2.0, 0), V(-9, 0.8, 0)];

export function ocean(scene, { color = 0x1677b8, y = 0, size = 600 } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, 220, 220); const base = geo.attributes.position.array.slice();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, metalness: 0.15, clearcoat: 0.6, flatShading: true })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m);
  m.wave = (t, a = 0.35) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = base[i * 3], yy = base[i * 3 + 1]; p.setZ(i, a * (Math.sin(x * 0.55 + t * 1.8) * 0.6 + Math.sin(yy * 0.43 - t * 1.3 + x * 0.2) * 0.7 + Math.sin((x + yy) * 1.3 + t * 3) * 0.2)); } p.needsUpdate = true; };
  m.wave(0); return m;
}
export function puffClouds(scene, n, seed, box, s = 1) {
  const R = rng(seed); const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0x8aa4c0, emissiveIntensity: 0.35 });
  return Array.from({ length: n }, () => { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry((1 + R()) * s, 18, 12), m); b.position.set((i - 2.5) * 1.3 * s, R() * 0.6 * s, R() * s); b.scale.y = 0.6; g.add(b); } g.position.set(box[0] + R() * (box[1] - box[0]), box[2] + R() * (box[3] - box[2]), box[4] + R() * (box[5] - box[4])); scene.add(g); return { g, y: g.position.y }; });
}
export function slab(w, h, d, color, pos, r = 0.05, o = {}) { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), std(color, o)); m.position.set(...pos); m.castShadow = m.receiveShadow = true; return m; }
export function tick(size = 1) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: 0x2ee36a, toneMapped: false, depthTest: false, transparent: true });
  const bar = (w, x, y, a) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, size * 0.17, 0.01), m); b.position.set(x, y, 0); b.rotation.z = a; b.renderOrder = 15; g.add(b); };
  bar(size * 0.5, -size * 0.27, -size * 0.06, -0.8); bar(size * 0.95, size * 0.17, size * 0.08, 0.8); return g;
}
export function spout(n = 90) {
  const g = new THREE.Group(); const R = rng(12); const m = new THREE.MeshBasicMaterial({ color: 0xeaf8ff, transparent: true, opacity: 0.85 });
  const a = Array.from({ length: n }, () => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.12 + R() * 0.2, 10, 8), m); g.add(s); return { s, vx: (R() - 0.5) * 3, vz: (R() - 0.5) * 3, vy: 7 + R() * 4, o: R() }; });
  g.update = (t) => a.forEach(({ s, vx, vy, vz, o }) => { const q = t - o * 0.7; s.visible = q > 0 && q < 1.7; s.position.set(vx * q, vy * q - 5 * q * q, vz * q); });
  return g;
}
