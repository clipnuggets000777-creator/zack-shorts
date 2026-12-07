import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, ...o });
const rb = (w, h, d, c, x, y, z, r = 0.2) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), std(c)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };

// fan standing on a post, blowing toward +x; g.spin(t,k)
export function fan(s = 1) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.3, 12), std(0x8a93a0, { metalness: 0.6, roughness: 0.3 })); post.position.y = -0.75; g.add(post);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.07, 10, 36), std(0xdfe5ec, { metalness: 0.7, roughness: 0.25 })); rim.rotation.y = Math.PI / 2; g.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 16), std(0xe84a3a)); hub.rotation.z = Math.PI / 2; g.add(hub);
  const rotor = new THREE.Group();
  for (let i = 0; i < 4; i++) { const h = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.3), std(0x6ec6ff)); b.position.y = 0.5; b.rotation.y = 0.5; h.add(b); h.rotation.x = i * Math.PI / 2; rotor.add(h); }
  g.add(rotor); g.spin = (t, k = 1) => { rotor.rotation.x = -t * 20 * k; }; g.scale.setScalar(s); return g;
}
// boat pointing +x. fan at the stern (blows forward), sail at the front of the deck.
export function boat(s = 1) {
  const g = new THREE.Group();
  g.add(rb(5.4, 0.55, 1.9, 0xc8742a, 0, 0.3, 0, 0.25)); g.add(rb(5.8, 0.4, 2.2, 0xf0e8d8, 0, 0.78, 0, 0.18));
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.6, 10), std(0x7a5a3a)); mast.position.set(0.7, 2.8, 0); g.add(mast);
  const fp = new THREE.Group(); fp.position.set(-1.9, 2.3, 0); const f = fan(1); fp.add(f); g.add(fp);
  const sm = std(0xfff4e0, { emissive: 0xfff4e0, emissiveIntensity: 0.15, side: THREE.DoubleSide, roughness: 0.9 });
  const flat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 2.2), sm); flat.position.set(1.0, 2.7, 0);
  const R = 2.2; const curved = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 2.8, 28, 1, true, Math.PI / 2 - 1.0, 2.0), sm); curved.position.set(1.0 - R, 2.7, 0); curved.visible = false;
  g.add(flat, curved);
  g.fan = f; g.fanPivot = fp; g.flat = flat; g.curved = curved;
  g.sailMode = (m) => { flat.visible = m === 'flat'; curved.visible = m === 'curved'; mast.visible = m !== 'none'; };
  g.scale.setScalar(s); return g;
}
// streaks of moving air between x0 and x1 (x0>x1 flows backward)
export function airflow(n = 30) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.75, toneMapped: false });
  const a = Array.from({ length: n }, (_, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.06), m); g.add(b); return { b, ph: i / n, y: ((i * 37) % 11) / 11 - 0.5, z: ((i * 53) % 13) / 13 - 0.5 }; });
  g.cfg = { x0: -1, x1: 1, y: 2.3, sp: 1.0, speed: 1.4, dy: 0 };
  g.update = (t, on = 1) => { const c = g.cfg; g.visible = on > 0.01; a.forEach(({ b, ph, y, z }) => { const p = (ph + t * c.speed) % 1; b.position.set(c.x0 + (c.x1 - c.x0) * p, c.y + y * c.sp + c.dy * p, z * c.sp * 2.2); b.scale.set(Math.sin(p * Math.PI) + 0.05, 1, 1); b.rotation.z = Math.atan2(c.dy, c.x1 - c.x0); }); };
  return g;
}
// floating buoys scrolling past to show speed (v>0 boat goes right)
export function buoys(n = 14) {
  const g = new THREE.Group(); const items = Array.from({ length: n }, (_, i) => { const b = new THREE.Group(); const m1 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10), std(i % 2 ? 0xff4a3a : 0xffffff)); m1.position.y = 0.2; b.add(m1); g.add(b); return { b, x: i * 3.1, z: -(4.5 + (i % 3) * 2.2) }; });
  g.update = (t, v) => { const span = n * 3.1; items.forEach(({ b, x, z }) => { let px = (((x - v * t) % span) + span) % span - span / 2; b.position.set(px, 0.05 * Math.sin(t * 2 + x), z); }); };
  return g;
}
