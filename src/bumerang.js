import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });

// boomerang lying in the XY plane (normal = z). g.spin(t, k) spins it about z.
export function boomerang(span = 2) {
  const g = new THREE.Group(); const s = new THREE.Group(); g.add(s); const L = span * 0.55, W = span * 0.17, T = span * 0.05;
  const wood = std(0xd9923a, { roughness: 0.55 }), red = std(0xe8452f, { roughness: 0.5 });
  for (const sgn of [1, -1]) {
    const a = new THREE.Group(); a.rotation.z = sgn * 0.78 + Math.PI / 2 * 0; // arms form a V pointing down
    const arm = new THREE.Mesh(new RoundedBoxGeometry(L, W, T, 3, T * 0.4), wood); arm.position.x = L / 2; arm.castShadow = true;
    const tipc = new THREE.Mesh(new RoundedBoxGeometry(L * 0.22, W * 1.02, T * 1.1, 3, T * 0.4), red); tipc.position.x = L * 0.89;
    a.add(arm, tipc); a.rotation.z = Math.PI / 2 + sgn * 0.8; s.add(a);
  }
  g.spin = (t, k = 1) => { s.rotation.z = -t * 14 * k; };
  g.span = span; return g;
}
// frisbee
export function frisbee(r = 1) { const g = new THREE.Group(); const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, r * 0.16, 28), std(0x26b6c4, { roughness: 0.35 })); const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.96, r * 0.07, 8, 28), std(0x1a8e9a)); rim.rotation.x = Math.PI / 2; rim.position.y = -r * 0.05; g.add(d, rim); return g; }
// wing cross-section (airfoil), extruded along z
export function airfoil(len = 6, depth = 3) {
  const sh = new THREE.Shape(); sh.moveTo(-len / 2, 0); sh.bezierCurveTo(-len / 2, 0.9, -len / 6, 1.0, len / 5, 0.55); sh.lineTo(len / 2, 0.02); sh.lineTo(len / 2, -0.04); sh.lineTo(-len / 2, -0.08); sh.lineTo(-len / 2, 0);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }), std(0xd9923a, { roughness: 0.5 })); m.position.z = -depth / 2; const g = new THREE.Group(); g.add(m); return g;
}
// little airplane pointing +x
export function plane(s = 1) {
  const g = new THREE.Group(); const w = std(0xf2f4f8, { roughness: 0.35 }), r = std(0xe8452f);
  const f = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 2.4, 14), w); f.rotation.z = Math.PI / 2; g.add(f);
  const n = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), r); n.position.x = 1.2; g.add(n);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 2.8), r); wing.position.set(0.1, 0, 0); g.add(wing);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 1.0), r); tail.position.set(-1.05, 0.05, 0); g.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.06), r); fin.position.set(-1.05, 0.28, 0); g.add(fin);
  g.scale.setScalar(s); return g;
}
// streaks of air flowing along +x at height y (speed k)
export function streaks(n = 12, x0 = -4, x1 = 4, y = 0, spread = 0.2, speed = 1, len = 0.9) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.8, toneMapped: false });
  const a = Array.from({ length: n }, (_, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), m); g.add(b); return { b, ph: i / n, z: ((i * 37) % 13) / 13 - 0.5 }; });
  g.update = (t) => a.forEach(({ b, ph, z }) => { const p = (ph + t * speed * 0.5) % 1; b.position.set(x0 + (x1 - x0) * p, y, z * spread * 6); b.scale.x = Math.sin(p * Math.PI) + 0.05; });
  return g;
}
// boomerang loop: leaves the hand at p0, curves round, returns (u 0..1)
export function loop(u, p0 = [0, 3.4, 1.5], R = 4.2, H = 4.5) { const f = 2 * Math.PI * u; return [p0[0] + 0.9 * R * Math.sin(f), p0[1] + H * Math.sin(Math.PI * u), p0[2] - R * (1 - Math.cos(f))]; }
