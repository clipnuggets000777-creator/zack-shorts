// hippo, semi truck, weighing scale and a rope for the "hippo vs truck tug of war" short
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { V, lerp } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 28, 18), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
const rbox = (w, h, d, mat, x, y, z, r = 0.1) => mesh(new RoundedBoxGeometry(w, h, d, 4, r), mat, x, y, z);

// hippo facing +x, feet on y = 0, nose tip near x = 3.4. g.walk(t,f,k) g.run(t,f,k) g.mouth(k) g.skid(k) g.nose = rope attach point (local)
export function hippo(s = 1) {
  const g = new THREE.Group(); const skin = std(0x9a8aa6, { roughness: 0.55 }), belly = std(0xd9b3c0, { roughness: 0.6 }), dark = std(0x2a2030, { roughness: 0.5 }), white = std(0xf6f2ea, { roughness: 0.4 });
  const body = new THREE.Group(); g.add(body); body.add(sph(1, skin, 0, 1.45, 0, 2.0, 1.05, 1.3)); body.add(sph(1, belly, 0, 1.0, 0, 1.75, 0.55, 1.05));
  const legs = [[1.05, 0.68], [1.05, -0.68], [-1.1, 0.68], [-1.1, -0.68]].map(([x, z]) => { const pv = new THREE.Group(); pv.position.set(x, 1.0, z); const l = mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.85, 16), skin, 0, -0.42, 0); pv.add(l); pv.add(sph(0.4, dark, 0.04, -0.88, 0, 1.15, 0.38, 1.0)); g.add(pv); return pv; });
  const head = new THREE.Group(); head.position.set(1.95, 1.5, 0); body.add(head);
  head.add(sph(0.95, skin, 0.2, 0.15, 0, 1.15, 0.85, 1.0)); head.add(sph(0.85, skin, 1.05, -0.05, 0, 1.2, 0.72, 1.12));
  for (const z of [-0.45, 0.45]) { head.add(sph(0.22, skin, 0.35, 0.72, z * 1.0)); head.add(sph(0.12, std(0xffffff, { roughness: 0.3 }), 0.5, 0.78, z * 1.05)); head.add(sph(0.065, dark, 0.58, 0.78, z * 1.05)); head.add(sph(0.08, dark, 1.85, 0.32, z * 0.45)); const ear = mesh(new THREE.ConeGeometry(0.17, 0.35, 10), skin, -0.3, 0.88, z * 1.35); ear.rotation.x = z > 0 ? 0.3 : -0.3; head.add(ear); }
  for (const z of [-0.45, 0.45]) { const tu = mesh(new THREE.ConeGeometry(0.1, 0.65, 10), white, 1.78, -0.42, z * 0.85); tu.rotation.z = Math.PI; head.add(tu); }
  const jaw = new THREE.Group(); jaw.position.set(0.2, -0.28, 0); head.add(jaw); jaw.add(sph(0.62, skin, 0.7, -0.22, 0, 1.55, 0.42, 1.05)); jaw.add(sph(0.5, std(0xe0657a, { roughness: 0.5 }), 0.8, -0.05, 0, 1.4, 0.22, 0.8));
  for (const z of [-0.5, 0.5]) { const tu = mesh(new THREE.ConeGeometry(0.11, 0.7, 10), white, 1.55, 0.12, z * 0.82); jaw.add(tu); g.tusk = tu; }
  const tail = mesh(new THREE.ConeGeometry(0.12, 0.5, 8), skin, -2.25, 1.5, 0); tail.rotation.z = Math.PI / 2 + 0.3; body.add(tail);
  g.walk = (t, f = 1.5, k = 1) => { legs.forEach((l, i) => { l.rotation.z = Math.sin(t * f * Math.PI + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.4 * k; }); body.position.y = Math.abs(Math.sin(t * f * Math.PI)) * 0.05 * k; head.rotation.z = Math.sin(t * f * Math.PI * 0.5) * 0.05 * k; };
  g.run = (t, f = 3, k = 1) => { legs.forEach((l, i) => { l.rotation.z = Math.sin(t * f * Math.PI * 2 + (i < 2 ? 0 : 1.2) + (i % 2) * 0.5) * 0.75 * k; }); body.position.y = Math.abs(Math.sin(t * f * Math.PI * 2)) * 0.22 * k; head.rotation.z = Math.sin(t * f * Math.PI * 2 + 1) * 0.08 * k; };
  g.mouth = (k) => { jaw.rotation.z = -k * 0.75; head.rotation.z = k * 0.12; };
  g.skid = (k) => { legs.forEach((l, i) => { l.rotation.z = (i < 2 ? -0.7 : 0.5) * k + Math.sin(g.userData.t * 22 + i * 1.7) * 0.3 * k; }); body.rotation.z = 0.06 * k; };
  g.puff = (k) => { body.scale.set(1 + 0.04 * k, 1 + 0.08 * k, 1 + 0.06 * k); };
  g.body = body; g.head = head; g.scale.setScalar(s); g.walk(0, 1, 0); g.userData.t = 0; return g;
}

// semi truck facing +x, wheels on y = 0, front bumper at x = 5.2. g.roll(d)
export function semi(color = 0xd83a2e, s = 1) {
  const g = new THREE.Group(); const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.5, roughness: 0.35, clearcoat: 0.8 }), glass = new THREE.MeshPhysicalMaterial({ color: 0x8fc8f5, metalness: 0.2, roughness: 0.06, clearcoat: 1 });
  const rubber = std(0x1c1d20, { roughness: 0.9 }), chrome = std(0xdfe3e8, { metalness: 1, roughness: 0.18 }), white = std(0xf1f3f6, { roughness: 0.5 }), lamp = std(0xfff3c8, { emissive: 0xffe8a0, emissiveIntensity: 2.2 });
  g.add(rbox(10.2, 0.4, 1.7, rubber, 0.2, 0.95, 0));
  g.add(rbox(2.2, 2.3, 2.4, paint, 3.9, 2.15, 0, 0.25)); g.add(rbox(0.25, 0.95, 2.2, glass, 5.02, 2.7, 0, 0.1)); g.add(rbox(1.1, 1.2, 2.3, paint, 5.0, 1.55, 0, 0.18));
  g.add(rbox(7.0, 2.9, 2.5, white, -1.2, 2.65, 0, 0.12)); g.add(rbox(7.04, 0.5, 2.54, paint, -1.2, 1.45, 0, 0.1)); g.add(rbox(0.3, 0.3, 2.4, chrome, 5.3, 0.95, 0, 0.1));
  for (const z of [0.55, -0.55]) { const l = sph(0.15, lamp, 5.58, 1.55, z, 0.5, 1, 1.4); g.add(l); }
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.6, 10), chrome, 3.5, 3.9, 0.95)); g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.6, 10), chrome, 3.5, 3.9, -0.95));
  const wheels = []; for (const x of [4.3, -0.8, -2.0, -3.9, -5.1]) for (const z of [1.05, -1.05]) { const w = new THREE.Group(); w.position.set(x, 0.62, z); const tire = mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.55, 28), rubber); tire.rotation.x = Math.PI / 2; w.add(tire); const hub = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.58, 16), chrome); hub.rotation.x = Math.PI / 2; w.add(hub); g.add(w); wheels.push(w); }
  g.wheels = wheels; g.roll = (d) => wheels.forEach(w => { w.rotation.z = -d / 0.62; }); g.front = 5.6 * s; g.scale.setScalar(s); return g;
}

// platform scale with a dial on the front face (+z). g.set(k) 0..1, g.top = platform surface y
export function weighScale(w = 7, d = 3.6) {
  const g = new THREE.Group(); const body = std(0x7c8591, { metalness: 0.5, roughness: 0.4 }), top = std(0xb8c0cc, { metalness: 0.4, roughness: 0.5 });
  g.add(rbox(w, 1.6, d, body, 0, 0.8, 0, 0.12)); g.add(rbox(w + 0.3, 0.25, d + 0.3, top, 0, 1.72, 0, 0.08));
  const dial = new THREE.Group(); dial.position.set(0, 0.85, d / 2 + 0.03); g.add(dial); dial.add(mesh(new THREE.CircleGeometry(0.72, 40), std(0xffffff, { roughness: 0.4 }), 0, 0, 0)); dial.add(mesh(new THREE.TorusGeometry(0.72, 0.07, 10, 40), std(0x222833), 0, 0, 0.01));
  const tk = std(0x222833); for (let i = 0; i <= 10; i++) { const a = -2.3 + i * 0.46; const t = mesh(new THREE.BoxGeometry(0.04, i % 5 ? 0.1 : 0.17, 0.02), tk, Math.sin(a) * 0.58, Math.cos(a) * 0.58, 0.02); t.rotation.z = -a; dial.add(t); }
  const needle = new THREE.Group(); needle.position.z = 0.04; dial.add(needle); const nd = mesh(new THREE.BoxGeometry(0.05, 0.6, 0.03), std(0xe02a1a), 0, 0.28, 0); needle.add(nd); dial.add(mesh(new THREE.SphereGeometry(0.07, 12, 8), tk, 0, 0, 0.05));
  g.set = (k) => { needle.rotation.z = lerp(2.3, -2.3, Math.min(1, Math.max(0, k))); }; g.top = 1.85; g.set(0); return g;
}

// rope between two points. r.set(a, b)
export function rope(a, b, r = 0.1, color = 0xc8a060) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.9 })); m.castShadow = true;
  m.set = (p, q) => { const d = q.clone().sub(p); const L = Math.max(0.001, d.length()); m.position.copy(p).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.scale.set(r, L, r); }; m.set(a, b); return m;
}

// big truck tyre, axis along z, standing on y = 0
export function tire(r = 1.2) {
  const g = new THREE.Group(); const rubber = std(0x1c1d20, { roughness: 0.9 }); const t = mesh(new THREE.CylinderGeometry(r, r, r * 0.8, 36), rubber, 0, r, 0); t.rotation.x = Math.PI / 2; g.add(t);
  for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const k = mesh(new THREE.BoxGeometry(r * 0.16, r * 0.1, r * 0.82), std(0x2c2e33, { roughness: 0.9 }), Math.cos(a) * r * 1.0, r + Math.sin(a) * r * 1.0, 0); k.rotation.z = a; g.add(k); }
  const hub = mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, r * 0.84, 24), std(0xdfe3e8, { metalness: 1, roughness: 0.2 }), 0, r, 0); hub.rotation.x = Math.PI / 2; g.add(hub); return g;
}
