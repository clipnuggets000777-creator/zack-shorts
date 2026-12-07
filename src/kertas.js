import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
export const U = 0.45; // world units per inch

let _tex;
function stripes() {
  if (_tex) return _tex; const c = document.createElement('canvas'); c.width = 16; c.height = 8; const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 16, 8); x.fillStyle = '#c9d2de'; x.fillRect(0, 0, 3, 8); x.fillRect(8, 0, 2, 8);
  _tex = new THREE.CanvasTexture(c); _tex.wrapS = _tex.wrapT = THREE.RepeatWrapping; _tex.colorSpace = THREE.SRGBColorSpace; return _tex;
}
// stack of paper lying along +x from x=0..len (layers are perpendicular to x). g.tun(depth) draws the bullet tunnel.
export function stack(len = 2, h = 2.4, w = 2.4, opacity = 0.55) {
  const g = new THREE.Group(); const tx = stripes().clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(len / 0.12)), 1);
  const side = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9, transparent: true, opacity, depthWrite: false });
  const plain = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.9, transparent: true, opacity, depthWrite: false });
  const box = new THREE.Mesh(new THREE.BoxGeometry(len, h, w), [plain, plain, plain, plain, side, side]); box.position.x = len / 2; box.renderOrder = 3; g.add(box);
  const ed = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(len, h, w)), new THREE.LineBasicMaterial({ color: 0xbcd0f0 })); ed.position.x = len / 2; g.add(ed);
  const tm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1, 14), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); tm.rotation.z = Math.PI / 2; tm.visible = false; tm.renderOrder = 1; g.add(tm);
  g.tun = (d, r = 0.2) => { d = Math.max(0, Math.min(len, d)); tm.visible = d > 0.02; tm.scale.set(r / 0.2, Math.max(d, 0.001), r / 0.2); tm.position.x = d / 2; };
  g.len = len; g.h = h; return g;
}
// bullet, tip at origin, flying toward +x. r = radius, L = body length
export function bullet(r = 0.2, L = 0.7, color = 0xd8a84a) {
  const g = new THREE.Group(); const m = std(color, { metalness: 0.85, roughness: 0.25 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 18), m); body.rotation.z = Math.PI / 2; body.position.x = -0.45 * r * 2 - L / 2; g.add(body);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(r, r * 2.2, 18), m); tip.rotation.z = -Math.PI / 2; tip.position.x = -r * 1.1; g.add(tip);
  const tr = new THREE.Mesh(new THREE.BoxGeometry(2.6, r * 0.5, r * 0.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, toneMapped: false })); tr.position.x = -L - 1.3 - r; g.add(tr); g.trail = tr;
  return g;
}
// ruler along +x, one tick per inch (U)
export function ruler(inches = 8) {
  const g = new THREE.Group(); const bar = new THREE.Mesh(new THREE.BoxGeometry(inches * U + 0.1, 0.22, 0.12), std(0xf2c230, { roughness: 0.6 })); bar.position.x = inches * U / 2; g.add(bar);
  for (let i = 0; i <= inches; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.04, i % 5 === 0 ? 0.42 : 0.3, 0.14), std(0x2a2a2a)); t.position.set(i * U, i % 5 === 0 ? 0.1 : 0.05, 0.02); g.add(t); }
  return g;
}
