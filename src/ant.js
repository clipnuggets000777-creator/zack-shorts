// weaver ants for the "can ants steal a car" short
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './space.js';
import { V } from './anim.js';

const SKIN = 0xe0671c, DARK = 0x9c3d10;
const up = V(0, 1, 0);
function seg(a, b, r0, r1, n = 8) { const d = b.clone().sub(a); const L = d.length(); const g = new THREE.CylinderGeometry(r1, r0, L, n); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())); const m = a.clone().add(b).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return g; }
function ball(x, y, z, rx, ry, rz, n = 24) { const g = new THREE.SphereGeometry(1, n, Math.max(8, n * 0.7 | 0)); g.scale(rx, ry, rz); g.translate(x, y, z); return g; }
// legs: [hip x, knee, foot] mirrored on z
const LEGS = [[0.35, [0.85, 1.0, 0.6], [1.25, 0, 0.85]], [0.1, [0.12, 1.05, 0.8], [0.05, 0, 1.2]], [-0.12, [-0.75, 1.1, 0.7], [-1.35, 0, 0.95]]];
function legGeo(i, s, n) { const [x, k, f] = LEGS[i]; const h = V(x, 0.6, s * 0.18), K = V(k[0], k[1], s * k[2]), F = V(f[0], f[1], s * f[2]); return [seg(h, K, 0.085, 0.065, n), seg(K, F, 0.065, 0.035, n), ball(K.x, K.y, K.z, 0.075, 0.075, 0.075, 8)]; }
function bodyGeos(n) {
  return [ball(-1.0, 0.82, 0, 0.6, 0.45, 0.45, n), ball(-0.42, 0.68, 0, 0.14, 0.17, 0.13, n / 2), seg(V(-0.38, 0.65, 0), V(0.5, 0.7, 0), 0.16, 0.22, 10), ball(-0.18, 0.66, 0, 0.26, 0.23, 0.22, n / 2), ball(0.4, 0.72, 0, 0.3, 0.27, 0.25, n / 2), ball(0.98, 0.92, 0, 0.45, 0.42, 0.45, n)];
}
function headBits(n) {
  const a = [];
  for (const s of [1, -1]) a.push(seg(V(1.2, 1.25, s * 0.15), V(1.5, 1.85, s * 0.42), 0.04, 0.035, n), seg(V(1.5, 1.85, s * 0.42), V(2.1, 1.72, s * 0.6), 0.035, 0.025, n), seg(V(1.3, 0.72, s * 0.22), V(1.68, 0.58, s * 0.04), 0.09, 0.02, n));
  return a;
}
// detailed hero ant: faces +x, feet at y=0, about 3.5 long
export function ant({ color = SKIN } = {}) {
  const g = new THREE.Group(); const skin = new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, clearcoat: 0.7, clearcoatRoughness: 0.2 }); const dk = new THREE.MeshPhysicalMaterial({ color: DARK, roughness: 0.4, clearcoat: 0.5 });
  const body = new THREE.Group(); g.add(body);
  body.add(new THREE.Mesh(mergeGeometries(bodyGeos(32)), skin)); body.add(new THREE.Mesh(mergeGeometries(headBits(10)), dk));
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }), black = new THREE.MeshStandardMaterial({ color: 0x120c0a, roughness: 0.1 });
  g.pupils = []; g.brows = [];
  for (const s of [1, -1]) {
    const e = new THREE.Mesh(ball(0, 0, 0, 0.19, 0.22, 0.19), white); e.position.set(1.26, 1.08, s * 0.24); body.add(e);
    const p = new THREE.Mesh(ball(0, 0, 0, 0.1, 0.12, 0.1), black); p.position.set(1.4, 1.08, s * 0.28); body.add(p); g.pupils.push(p);
    const h = new THREE.Mesh(ball(0, 0, 0, 0.03, 0.03, 0.03, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); h.position.set(1.49, 1.14, s * 0.29); body.add(h);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.3), black); b.position.set(1.37, 1.36, s * 0.24); body.add(b); g.brows.push(b);
  }
  const legs = []; for (let i = 0; i < 3; i++) for (const s of [1, -1]) { const p = new THREE.Group(); p.position.set(LEGS[i][0], 0.6, s * 0.18); const m = new THREE.Mesh(mergeGeometries(legGeo(i, s, 10)), dk); m.position.set(-LEGS[i][0], -0.6, -s * 0.18); p.add(m); g.add(p); legs.push({ p, s, ph: (i % 2 === (s > 0 ? 0 : 1)) ? 0 : Math.PI }); }
  g.walk = (t, a = 1) => { legs.forEach(({ p, s, ph }) => { p.rotation.y = Math.sin(t + ph) * 0.28 * a; p.rotation.x = -s * Math.max(0, Math.cos(t + ph)) * 0.14 * a; }); body.position.y = Math.abs(Math.sin(t)) * 0.04 * a; };
  g.mood = (k) => g.brows.forEach((b, i) => { b.rotation.x = (i ? -1 : 1) * k * 0.5; }); // k>0 effort, k<0 worried
  g.body = body; g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}
let LOW;
function lowGeo() {
  if (LOW) return LOW;
  const parts = [...bodyGeos(10), ...headBits(4)]; for (let i = 0; i < 3; i++) for (const s of [1, -1]) parts.push(...legGeo(i, s, 4));
  for (const s of [1, -1]) parts.push(ball(1.34, 1.1, s * 0.27, 0.15, 0.17, 0.15, 8));
  const eyeStart = parts.length - 2;
  const colored = parts.map((g, i) => { const n = g.attributes.position.count; const c = new THREE.Color(i >= eyeStart ? 0x140c08 : i < 6 ? SKIN : DARK); const a = new Float32Array(n * 3); for (let k = 0; k < n; k++) a.set([c.r, c.g, c.b], k * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; });
  LOW = mergeGeometries(colored); return LOW;
}
// many ants. fn(i, t, R-values) returns {x,y,z,yaw,s}. call .update(t)
export function swarm(n, fn, seed = 2) {
  const m = new THREE.InstancedMesh(lowGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.1 }), n);
  const R = rng(seed); const rs = Array.from({ length: n }, () => [R(), R(), R(), R()]); const o = new THREE.Object3D();
  m.frustumCulled = false; m.castShadow = n < 1500; m.receiveShadow = false;
  m.update = (t) => { for (let i = 0; i < n; i++) { const a = fn(i, t, rs[i]); o.position.set(a.x, a.y + Math.abs(Math.sin(t * 11 + i)) * a.s * 0.12, a.z); o.rotation.set(Math.sin(t * 13 + i) * 0.06, a.yaw + Math.sin(t * 9 + i * 1.7) * 0.12, Math.sin(t * 11 + i) * 0.05); o.scale.setScalar(Math.max(0.0001, a.s)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; };
  m.update(0); return m;
}
