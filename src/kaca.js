import * as THREE from 'three';
import { rng, label } from './space.js';

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
const bx = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };

// one window pane: .crack(k 0..1), .shatter(t since break; <=0 = intact)
export function pane(w = 1.8, h = 2.4) {
  const g = new THREE.Group(); const frame = std(0xf6efe2);
  for (const [bw, bh, x, y] of [[w + 0.24, 0.12, 0, h / 2], [w + 0.24, 0.12, 0, -h / 2], [0.12, h, -w / 2, 0], [0.12, h, w / 2, 0]]) g.add(bx(bw, bh, 0.14, frame, x, y, 0));
  const glass = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), new THREE.MeshPhysicalMaterial({ color: 0x86c8f4, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.7, clearcoat: 1 }));
  g.add(glass);
  const R = rng(7); const cr = new THREE.Group(); const cm = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  for (let i = 0; i < 9; i++) { let a = i / 9 * Math.PI * 2 + R() * 0.5, x = 0, y = 0; const len = Math.max(w, h) * 0.34; for (let k = 0; k < 3; k++) { a += (R() - 0.5) * 0.7; const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len; const s = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(nx - x, ny - y), 0.05, 0.02), cm); s.position.set((x + nx) / 2, (y + ny) / 2, 0.05); s.rotation.z = Math.atan2(ny - y, nx - x); cr.add(s); x = nx; y = ny; } }
  cr.visible = false; g.add(cr);
  const SG = new THREE.Group(); g.add(SG); const shards = [];
  for (let i = 0; i < 34; i++) { const s = 0.2 + R() * 0.3; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, s, 0, 0, s * 0.3, s * 0.9, 0], 3)); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xdff2ff, side: THREE.DoubleSide, transparent: true, opacity: 0.95, toneMapped: false })); m.userData = { p: [(R() - 0.5) * w, (R() - 0.5) * h], v: [(R() - 0.5) * 3, (R() - 0.2) * 2.5, 2 + R() * 4], r: [(R() - 0.5) * 12, (R() - 0.5) * 12, (R() - 0.5) * 12] }; m.visible = false; SG.add(m); shards.push(m); }
  g.crack = (k) => { cr.visible = k > 0 && glass.visible; cr.scale.setScalar(0.3 + 0.7 * Math.min(1, k)); };
  g.shatter = (t) => { glass.visible = t <= 0; if (t > 0) cr.visible = false; shards.forEach(m => { const u = m.userData; m.visible = t > 0 && t < 1.6; if (!m.visible) return; m.position.set(u.p[0] + u.v[0] * t, u.p[1] + u.v[1] * t - 5 * t * t, u.v[2] * t); m.rotation.set(u.r[0] * t, u.r[1] * t, u.r[2] * t); m.material.opacity = 1 - Math.max(0, (t - 1.0) / 0.6); }); };
  g.shatter(0); return g;
}

// expanding shock ring (flat disc + ring, faces +z): .set(radius, opacity)
export function shock(color = 0xff7a5a) {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.15, depthWrite: false, toneMapped: false }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1, 96), new THREE.MeshBasicMaterial({ color: 0xffd0b8, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
  g.add(disc, ring); g.set = (R, op) => { g.scale.setScalar(Math.max(R, 0.01)); ring.material.opacity = Math.max(0, op); disc.material.opacity = Math.max(0, op) * 0.17; }; g.set(0.01, 0); return g;
}

// building wall with a grid of windows facing +z. .set((i,x,y)=>broken?)
export function tower(cols = 6, rows = 8, { cw = 1.5, ch = 1.9, color = 0x8a93a8, seed = 1, lit = 0.3 } = {}) {
  const g = new THREE.Group(); const W = cols * cw + 0.6, H = rows * ch + 0.8;
  g.add(bx(W, H, 3, std(color, { roughness: 1 }), 0, H / 2, 0)); g.add(bx(W + 0.3, 0.3, 3.3, std(0x59627a), 0, H + 0.15, 0));
  const n = cols * rows; const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(cw * 0.62, ch * 0.64), new THREE.MeshBasicMaterial({ toneMapped: false }), n);
  const R = rng(seed); const pos = []; const isLit = []; const m = new THREE.Matrix4();
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = (i - (cols - 1) / 2) * cw, y = 0.4 + (j + 0.5) * ch; m.makeTranslation(x, y, 1.53); inst.setMatrixAt(j * cols + i, m); pos.push([x, y]); isLit.push(R() < lit); }
  g.add(inst); const col = new THREE.Color(); g.n = n; g.pos = pos; g.W = W; g.H = H; g.cols = cols; g.rows = rows;
  g.set = (fn) => { for (let i = 0; i < n; i++) { col.set(fn(i, pos[i][0], pos[i][1]) ? 0x141b28 : (isLit[i] ? 0xffe39a : 0x8fd0ff)); inst.setColorAt(i, col); } inst.instanceColor.needsUpdate = true; };
  g.set(() => false); return g;
}

// row of towers. .set((worldX, y)=>broken?)
export function skyline({ x0 = -18, x1 = 18, z = -12, seed = 3 } = {}) {
  const g = new THREE.Group(); const R = rng(seed); const ts = []; let x = x0; const cs = [0x6d7a96, 0x8a93a8, 0x7c8aa0, 0x9aa3b5];
  while (x < x1) { const cols = 2 + Math.floor(R() * 3), rows = 4 + Math.floor(R() * 8); const t = tower(cols, rows, { color: cs[ts.length % 4], seed: ts.length + seed }); t.position.set(x + t.W / 2, 0, z); g.add(t); ts.push(t); x += t.W + 0.5; }
  g.towers = ts; g.set = (fn) => ts.forEach(t => t.set((i, lx, ly) => fn(t.position.x + lx, ly))); return g;
}

// air molecules that bunch up at the front of a ring of radius Rf
export function airdots(n = 220, R0 = 5.2, seed = 2) {
  const R = rng(seed); const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: 0xcfe8ff, toneMapped: false }), n);
  const base = []; for (let i = 0; i < n; i++) base.push([R() * 6.283, Math.sqrt(R()) * R0]);
  const m = new THREE.Matrix4(), s = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3();
  inst.update = (Rf) => { for (let i = 0; i < n; i++) { const [a, r0] = base[i]; const d = r0 - Rf; const pull = Math.exp(-(d * d) / 1.1); const r = r0 + (Rf - r0) * 0.6 * pull; p.set(Math.cos(a) * r, Math.sin(a) * r, 0); s.setScalar(1 + 1.4 * pull); m.compose(p, q, s); inst.setMatrixAt(i, m); } inst.instanceMatrix.needsUpdate = true; };
  inst.update(0); return inst;
}

export function tnt(s = 1) {
  const g = new THREE.Group(); g.add(bx(2.0, 1.4, 1.4, std(0xc8261c, { roughness: 0.6 }), 0, 0.7, 0));
  g.add(bx(2.05, 0.12, 1.45, std(0x7a1410), 0, 1.0, 0)); g.add(bx(2.05, 0.12, 1.45, std(0x7a1410), 0, 0.4, 0));
  const l = label('TNT', 0.62, '#ffffff'); l.position.set(0, 0.72, 0.8); l.renderOrder = 5; l.material.depthTest = true; g.add(l);
  g.scale.setScalar(s); return g;
}
