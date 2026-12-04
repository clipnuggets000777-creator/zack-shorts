// props for the "can a mattress save you from the tenth floor" short (1 unit = 1 m)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeHuman } from './human.js';
import { materials } from './materials.js';
import { person } from './world.js';
import { rng } from './space.js';
import { V } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const sm = (o) => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
export const box = (w, h, d, mat, pos, r = 0) => { const m = new THREE.Mesh(r ? new RoundedBoxGeometry(w, h, d, 4, r) : new THREE.BoxGeometry(w, h, d), mat); if (pos) m.position.set(...pos); m.castShadow = m.receiveShadow = true; return m; };

function targetTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#111' : '#ffd21f'; x.beginPath(); x.moveTo(64, 64); x.arc(64, 64, 62, i * Math.PI / 2, (i + 1) * Math.PI / 2); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// faceless crash-test dummy
export function dummy() {
  const M = materials(); const h = makeHuman('casual');
  const body = std(0xf4b41a, { roughness: 0.45 }), joint = std(0x24262c, { roughness: 0.6 });
  h.root.traverse(o => { if (o.isMesh) o.material = o.material === M.skin || o.material === M.cloth ? body : joint; });
  h.j.head.traverse(o => { if (o.isMesh) o.visible = false; });
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.115, 40, 30), body); hd.scale.set(0.95, 1.15, 1); hd.position.y = 0.09; hd.castShadow = true; h.j.head.add(hd);
  const tm = new THREE.MeshBasicMaterial({ map: targetTexture(), transparent: true, toneMapped: false });
  const mk = (parent, r, pos, ry = 0) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), tm); m.position.set(...pos); m.rotation.y = ry; parent.add(m); };
  mk(h.j.head, 0.045, [0.113, 0.1, 0.002], Math.PI / 2); mk(h.j.head, 0.045, [-0.113, 0.1, 0.002], -Math.PI / 2); mk(h.j.head, 0.04, [0, 0.12, 0.118]);
  mk(h.j.chest, 0.08, [0, 0.1, 0.15]);
  for (const k of ['lKn', 'rKn', 'lEl', 'rEl']) { const s = new THREE.Mesh(new THREE.SphereGeometry(k.endsWith('Kn') ? 0.07 : 0.055, 20, 16), joint); h.j[k].add(s); }
  return h;
}

// mattress, origin at the bottom centre; set(k, dip) squashes it (k = remaining thickness fraction)
export function mattress(w = 2.0, d = 1.5, th = 0.24) {
  const g = new THREE.Group();
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#f3f1ea'; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#7ea6d8'; x.lineWidth = 12; for (let i = 16; i < 256; i += 44) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const geo = new RoundedBoxGeometry(w, th, d, 14, th * 0.35);
  const base = geo.attributes.position.array.slice();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 })); m.castShadow = m.receiveShadow = true; g.add(m);
  const pipe = std(0x3f6fb0); const p1 = box(w * 0.99, 0.018, d * 1.004, pipe); const p2 = box(w * 0.99, 0.018, d * 1.004, pipe); g.add(p1, p2);
  g.set = (k = 1, dip = 0) => {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const px = base[i * 3], py = base[i * 3 + 1], pz = base[i * 3 + 2]; const top = (py + th / 2) / th; const f = Math.max(0, 1 - (px / (w * 0.36)) ** 2) * Math.max(0, 1 - (pz / (d * 0.42)) ** 2); p.setXYZ(i, px * (1 + 0.06 * (1 - k)), (py + th / 2) * k - dip * f * top * th, pz * (1 + 0.06 * (1 - k))); }
    p.needsUpdate = true; geo.computeVertexNormals(); p1.position.y = th * k * 0.86; p2.position.y = th * k * 0.14; p1.visible = dip < 0.2;
  };
  g.set(1, 0); return g;
}

// ten-floor apartment block, front face at z = 0, 3 m per floor
export function building({ floors = 10, w = 9, mark = 0, color = 0xd9a577 } = {}) {
  const g = new THREE.Group(); const H = floors * 3;
  g.add(box(w, H, 4, std(color, { roughness: 0.9 }), [0, H / 2, -2]));
  g.add(box(w + 0.3, 0.35, 4.3, std(0x8a5a40), [0, H + 0.17, -2]));
  const frame = std(0xf6efe2), glass = new THREE.MeshPhysicalMaterial({ color: 0x4f86b8, metalness: 0.4, roughness: 0.12, clearcoat: 1 }), lit = std(0xffd23c, { emissive: 0xffa810, emissiveIntensity: 1.1 }), ledge = std(0xbfc4cc);
  const cols = [-3, 0, 3]; g.userData.glass = [];
  for (let f = 1; f <= floors; f++) { const y = (f - 1) * 3 + 1.6; g.add(box(w + 0.1, 0.14, 0.12, ledge, [0, f * 3 - 0.05, 0.03]));
    for (const x of cols) { if (f === 1 && x === 0) { g.add(box(1.7, 2.4, 0.1, std(0x6a4630), [0, 1.2, 0.03])); continue; } g.add(box(1.55, 1.75, 0.1, frame, [x, y, 0.02])); const gl = box(1.35, 1.55, 0.1, f === mark ? lit : glass, [x, y, 0.05]); g.add(gl); g.add(box(0.07, 1.55, 0.04, frame, [x, y, 0.11])); g.add(box(1.7, 0.1, 0.3, ledge, [x, y - 0.9, 0.12])); } }
  return g;
}

export function street(scene) {
  const f = box(140, 0.2, 140, std(0xaab0b8, { roughness: 1 }), [0, -0.11, 0]); f.castShadow = false; scene.add(f);
  const R = rng(31); const cs = [0x8fb4cf, 0xa9c4d8, 0x9bb8c8];
  for (let i = 0; i < 16; i++) { const h = 6 + R() * 18; const side = i % 2 ? 1 : -1; scene.add(box(4 + R() * 4, h, 4, std(cs[i % 3], { roughness: 1 }), [side * (10 + R() * 26), h / 2, -14 - R() * 18])); }
  for (let i = 0; i < 8; i++) { const t = new THREE.Group(); t.add(box(0.25, 1.4, 0.25, std(0x6b4a2c), [0, 0.7, 0])); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), std(0x4a9a4c, { flatShading: true })); c.position.y = 2; t.add(c); t.position.set((i % 2 ? 1 : -1) * (7 + (i >> 1) * 2.4), 0, -1.5 - (i >> 1)); scene.add(sm(t)); }
}

// vertical measuring bar from y0 to y1
export function ruler(y0, y1, color = 0xffd23c, th = 0.1) {
  const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const bar = new THREE.Mesh(new THREE.BoxGeometry(th, 1, th), m), a = new THREE.Mesh(new THREE.BoxGeometry(th * 7, th, th), m), b = a.clone(); g.add(bar, a, b);
  g.set = (k) => { const top = y0 + (y1 - y0) * Math.max(0.001, k); bar.scale.y = top - y0; bar.position.y = (y0 + top) / 2; a.position.y = y0; b.position.y = top; };
  g.set(1); return g;
}

export function arrow(color = 0xff3b30, s = 1) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.5 });
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * s, 0.07 * s, 1, 18), m), tip = new THREE.Mesh(new THREE.ConeGeometry(0.19 * s, 0.34 * s, 22), m); g.add(sh, tip);
  g.set = (len) => { const L = Math.max(0.02, len); sh.scale.y = L; sh.position.y = L / 2; tip.position.y = L + 0.17 * s; };
  g.set(1); return g;
}

// inflatable stunt / rescue cushion, origin at floor centre; set(k) = height fraction
export function airbag(w = 3.4, h = 1.7, d = 3.4, color = 0xf0641e) {
  const g = new THREE.Group(); const skin = new THREE.MeshPhysicalMaterial({ color, roughness: 0.5, clearcoat: 0.4 });
  const geo = new RoundedBoxGeometry(w, h, d, 16, h * 0.28); const base = geo.attributes.position.array.slice();
  const m = new THREE.Mesh(geo, skin); m.castShadow = m.receiveShadow = true; g.add(m);
  const mark = new THREE.Group(); const white = std(0xffffff); mark.add(box(w * 0.34, 0.02, w * 0.07, white), box(w * 0.07, 0.02, w * 0.34, white)); g.add(mark);
  const hole = std(0x1b1d22), vents = []; for (const x of [-w * 0.27, 0, w * 0.27]) { const v = new THREE.Mesh(new THREE.CircleGeometry(h * 0.11, 24), hole); v.position.set(x, h * 0.3, d / 2 + 0.012); g.add(v); vents.push(v); }
  g.vents = vents;
  g.set = (k = 1, dip = 0) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const px = base[i * 3], py = base[i * 3 + 1], pz = base[i * 3 + 2]; const top = (py + h / 2) / h; const f = Math.max(0, 1 - (px / (w * 0.42)) ** 2) * Math.max(0, 1 - (pz / (d * 0.42)) ** 2); const bul = 1 + 0.1 * (1 - k) * Math.sin(top * Math.PI); p.setXYZ(i, px * bul, (py + h / 2) * k - dip * f * top * h, pz * bul); } p.needsUpdate = true; geo.computeVertexNormals(); mark.position.y = h * k - dip * h + 0.015; vents.forEach(v => { v.position.y = h * 0.3 * k; }); };
  g.set(1, 0); return g;
}

export function firefighter() {
  const h = person({ shirt: 0x2b3140, pants: 0x2b3140 });
  const yellow = std(0xffd11a, { roughness: 0.4, metalness: 0.2 }), stripe = std(0xd8ff3a, { emissive: 0x6a8000, emissiveIntensity: 0.6 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.13, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), yellow); dome.scale.set(1, 1.1, 1.12); dome.position.y = 0.145; h.j.head.add(dome);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.133, 0.012, 10, 48), yellow); lip.rotation.x = Math.PI / 2; lip.scale.y = 1.12; lip.position.y = 0.145; h.j.head.add(lip);
  for (const y of [0.02, 0.13]) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.014, 8, 48), stripe); s.rotation.x = Math.PI / 2; s.scale.set(1.08, 0.7, 1); s.position.y = y; h.j.chest.add(s); }
  return h;
}

export function ladderTruck() {
  const g = new THREE.Group(); const red = new THREE.MeshPhysicalMaterial({ color: 0xd62b22, roughness: 0.3, metalness: 0.4, clearcoat: 1 }), dark = std(0x1b1c20), chrome = std(0xdde2e8, { metalness: 1, roughness: 0.25 });
  g.add(box(4.6, 1.2, 2.0, red, [-0.5, 1.15, 0], 0.15), box(1.6, 1.8, 2.0, red, [2.7, 1.45, 0], 0.25), box(0.9, 0.7, 2.04, std(0x8fc8f5, { metalness: 0.4, roughness: 0.1 }), [3.1, 1.85, 0], 0.05), box(4.6, 0.14, 2.04, chrome, [-0.5, 1.0, 0]), box(0.5, 0.18, 1.2, std(0x3d8bff, { emissive: 0x1d5cff, emissiveIntensity: 2 }), [2.6, 2.45, 0], 0.05));
  for (const x of [-2.0, -0.6, 2.6]) for (const z of [1.0, -1.0]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.35, 28), dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.52, z); g.add(w); }
  return sm(g);
}
export function ladder(len = 10, w = 0.8) {
  const g = new THREE.Group(); const m = std(0xe4e8ee, { metalness: 0.8, roughness: 0.3 });
  for (const x of [-w / 2, w / 2]) g.add(box(0.1, len, 0.1, m, [x, len / 2, 0]));
  for (let y = 0.2; y < len; y += 0.35) g.add(box(w, 0.06, 0.06, m, [0, y, 0]));
  return g;
}
export function filmCamera() {
  const g = new THREE.Group(); const d = std(0x22242a, { metalness: 0.5, roughness: 0.4 });
  g.add(box(0.55, 0.34, 0.3, d, [0, 1.35, 0], 0.04));
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.24, 24), d); lens.rotation.z = -Math.PI / 2; lens.position.set(0.38, 1.35, 0); g.add(lens);
  for (const x of [-0.14, 0.16]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 28), d); r.rotation.x = Math.PI / 2; r.position.set(x, 1.65, 0); g.add(r); }
  for (let i = 0; i < 3; i++) { const l = box(0.05, 1.3, 0.05, d); const a = i * 2.094; l.position.set(Math.cos(a) * 0.2, 0.6, Math.sin(a) * 0.2); l.rotation.set(-Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3); g.add(l); }
  return sm(g);
}
export function stairs(n = 12, w = 2) {
  const g = new THREE.Group(); const c = std(0xb9bec6), rail = std(0x2fae62, { emissive: 0x0d4a26, emissiveIntensity: 0.5 });
  for (let i = 0; i < n; i++) { g.add(box(0.36, 0.22 * (i + 1), w, c, [i * 0.36, 0.11 * (i + 1), 0])); if (i % 3 === 0) g.add(box(0.06, 0.95, 0.06, rail, [i * 0.36, 0.22 * (i + 1) + 0.47, -w / 2 + 0.08])); }
  const r = box(Math.hypot(n * 0.36, n * 0.22), 0.09, 0.09, rail, [n * 0.18 - 0.18, n * 0.11 + 1.06, -w / 2 + 0.08]); r.rotation.z = Math.atan2(0.22, 0.36); g.add(r);
  return g;
}
export function exitSign(s = 1) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#0e9a4a'; x.fillRect(0, 0, 768, 256); x.fillStyle = '#fff'; x.font = '700 80px Cap, sans-serif'; x.textAlign = 'center'; x.fillText('TANGGA', 384, 108); x.fillText('DARURAT ↘', 384, 208);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(1.5 * s, 0.5 * s), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
}
export function cross(size = 1) {
  const g = new THREE.Group(); const red = new THREE.MeshBasicMaterial({ color: 0xff2d2d, toneMapped: false, depthTest: false, transparent: true });
  for (const a of [0.78, -0.78]) { const b = new THREE.Mesh(new THREE.BoxGeometry(size, size * 0.14, 0.01), red); b.rotation.z = a; b.renderOrder = 15; g.add(b); }
  return g;
}
