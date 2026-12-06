// giant kerupuk (cracker), pieces, cracks, a balance scale and streaks for the "kerupuk parachute" short
import * as THREE from 'three';
import { rng } from './space.js';
import { V, lerp } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

// flat puffy disc, lies in the xz plane. g.warp(a): a>0 dome / droop, a<0 bowl. g.tint(k): 0 crisp .. 1 soggy
export function kerupuk(r = 2, th = 0.14, { seed = 3, color = 0xf3c96a } = {}) {
  const g = new THREE.Group(); const geo = new THREE.SphereGeometry(1, 64, 32); const p = geo.attributes.position; const n = p.count;
  const R = rng(seed); const ph = [R() * 6, R() * 6, R() * 6, R() * 6]; const bp = new Float32Array(n * 3); const rho = new Float32Array(n);
  const col = new Float32Array(n * 3); const c1 = new THREE.Color(color), c2 = new THREE.Color(color).multiplyScalar(0.78), c3 = new THREE.Color(0xfff2c4), tmp = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const a = Math.atan2(z, x); const e = 1 + 0.05 * Math.sin(a * 7 + ph[0]) + 0.03 * Math.sin(a * 13 + ph[1]);
    const X = x * r * e, Z = z * r * e; const top = Math.sign(y) * Math.pow(Math.abs(y), 0.35) * th / 2;
    const bump = th * 0.22 * Math.sin(X * 2.9 / Math.max(0.5, r) * 2 + ph[2]) * Math.sin(Z * 2.6 / Math.max(0.5, r) * 2 + ph[3]);
    bp[i * 3] = X; bp[i * 3 + 1] = top + bump * Math.abs(y); bp[i * 3 + 2] = Z; rho[i] = Math.hypot(X, Z) / r;
    const nz = Math.sin(X * 4.1 / Math.max(0.5, r) + ph[0]) * Math.sin(Z * 3.7 / Math.max(0.5, r) + ph[1]);
    tmp.copy(c1).lerp(c2, Math.max(0, nz) * 0.9).lerp(c3, Math.max(0, -nz) * 0.45 + Math.max(0, rho[i] - 0.8) * 0.6);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = std(0xffffff, { vertexColors: true, roughness: 0.55 }); const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m);
  g.warp = (a) => { for (let i = 0; i < n; i++) { p.setXYZ(i, bp[i * 3], bp[i * 3 + 1] + a * r * 0.5 * (1 - rho[i] * rho[i]), bp[i * 3 + 2]); } p.needsUpdate = true; geo.computeVertexNormals(); };
  g.tint = (k) => { mat.color.set(0xffffff).lerp(new THREE.Color(0x8a8f72), k * 0.8); mat.roughness = lerp(0.55, 0.2, k); };
  g.r = r; g.warp(0); return g;
}

// wedge pieces of a kerupuk for the snap. g.set(k, t): k 0 together .. 1 flown apart
export function pieces(r = 2, th = 0.14, n = 7, { seed = 5, color = 0xf3c96a } = {}) {
  const g = new THREE.Group(); const R = rng(seed); const items = [];
  const a0 = R() * 6; const cuts = Array.from({ length: n }, (_, i) => i / n * Math.PI * 2 + (R() - 0.5) * 0.5).sort((a, b) => a - b);
  for (let i = 0; i < n; i++) {
    const s = cuts[i], e = i + 1 < n ? cuts[i + 1] : cuts[0] + Math.PI * 2; const sh = new THREE.Shape(); sh.moveTo(0, 0); const steps = 6;
    for (let k = 0; k <= steps; k++) { const a = lerp(s, e, k / steps); const rr = r * (1 + 0.04 * Math.sin(a * 7 + a0)); sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * (k > 0 && k < steps ? 0.98 + R() * 0.04 : 1)); }
    sh.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: true, bevelSize: th * 0.3, bevelThickness: th * 0.3, bevelSegments: 2 }); geo.rotateX(-Math.PI / 2); geo.computeBoundingBox(); const ctr = new THREE.Vector3(); geo.boundingBox.getCenter(ctr); geo.translate(-ctr.x, -ctr.y, -ctr.z);
    const mesh = new THREE.Mesh(geo, std(new THREE.Color(color).multiplyScalar(0.9 + R() * 0.2), { roughness: 0.6 })); mesh.castShadow = true; const piv = new THREE.Group(); piv.add(mesh); piv.position.copy(ctr); g.add(piv);
    const mid = (s + e) / 2; items.push({ piv, home: ctr.clone(), dir: V(Math.cos(mid), 0.5 + R() * 0.8, -Math.sin(mid)), spin: V((R() - 0.5) * 9, (R() - 0.5) * 9, (R() - 0.5) * 9), sp: 3 + R() * 3 });
  }
  g.set = (q) => { items.forEach(({ piv, home, dir, spin, sp }) => { piv.position.set(home.x + dir.x * q * sp, home.y + dir.y * q * sp * 0.6 - 9 * q * q, home.z + dir.z * q * sp); piv.rotation.set(spin.x * q, spin.y * q, spin.z * q); }); };
  g.set(0); return g;
}

// dark zig-zag cracks across a disc (xz plane). g.set(k) reveals them
export function cracks(r = 2, seed = 8, n = 5) {
  const g = new THREE.Group(); const R = rng(seed); const segs = []; const mat = new THREE.MeshBasicMaterial({ color: 0x4a2a0a, toneMapped: false });
  for (let i = 0; i < n; i++) {
    let a = R() * Math.PI * 2; let x = Math.cos(a) * r * 0.1, z = Math.sin(a) * r * 0.1; const steps = 7;
    for (let k = 0; k < steps; k++) { a += (R() - 0.5) * 1.1; const L = r * 0.17; const nx = x + Math.cos(a) * L, nz = z + Math.sin(a) * L; const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.03 + r * 0.01, 1), mat); const d = V(nx - x, 0, nz - z); m.position.set((x + nx) / 2, 0.14, (z + nz) / 2); m.scale.set(r * 0.035, 1, d.length()); m.rotation.y = Math.atan2(d.x, d.z); g.add(m); segs.push({ m, at: (i * 0.1 + k / steps * 0.9) / (1 + n * 0.1), rho: Math.hypot(m.position.x, m.position.z) / r }); x = nx; z = nz; }
  }
  g.set = (q) => segs.forEach(({ m, at }) => { m.visible = q > at; }); g.warp = (a) => segs.forEach(({ m, rho }) => { m.position.y = 0.14 + a * r * 0.5 * (1 - rho * rho); }); g.set(0); return g;
}

// balance scale, lies facing +z. g.set(a): beam angle (positive = left side down). g.left / g.right are pan anchors
export function scale(w = 3.6) {
  const g = new THREE.Group(); const metal = std(0x8b95a5, { metalness: 0.6, roughness: 0.35 }); const gold = std(0xe3b13a, { metalness: 0.5, roughness: 0.35 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 7.4, 20), metal); post.position.y = 3.7; const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 0.45, 32), metal); base.position.y = 0.22; g.add(post, base);
  const top = 7.4; const beam = new THREE.Group(); beam.position.y = top; g.add(beam); const bar = new THREE.Mesh(new THREE.BoxGeometry(w * 2 + 0.6, 0.28, 0.4), gold); beam.add(bar); const hub = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 14), gold); beam.add(hub);
  const mkPan = (sx) => { const pg = new THREE.Group(); const dish = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.62, w * 0.5, 0.22, 40), gold); dish.position.y = 0; const rim = new THREE.Mesh(new THREE.TorusGeometry(w * 0.62, 0.06, 8, 48), gold); rim.rotation.x = Math.PI / 2; pg.add(dish, rim); for (const k of [-1, 1]) { const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6), metal); rope.userData.k = k; pg.add(rope); } g.add(pg); return pg; };
  const L = mkPan(-1), Rr = mkPan(1); g.left = L; g.right = Rr; const drop = 2.6;
  g.set = (a) => { beam.rotation.z = a; for (const [pg, sx] of [[L, -1], [Rr, 1]]) { pg.position.set(sx * w * Math.cos(a), top + sx * w * Math.sin(a) - drop, 0); const len = Math.hypot(w * 0.5, drop); pg.children.forEach(c => { if (c.userData.k) { const k = c.userData.k; c.position.set(k * w * 0.25, drop / 2, 0); c.scale.set(1, len, 1); c.rotation.z = Math.atan2(k * w * 0.5, drop); } }); } };
  g.set(0); return g;
}

// vertical white speed streaks. update(distance, stretch) moves them up (the diver falls)
export function rush(scene, n = 60, seed = 4, box = [-9, 9, -10, 10, -4, 6], len = 2.2) {
  const R = rng(seed); const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, toneMapped: false });
  const a = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.05), mat); scene.add(m); return { m, x: lerp(box[0], box[1], R()), u: R(), z: lerp(box[4], box[5], R()), l: len * (0.5 + R()) }; });
  return (d, str = 1, k = 1) => a.forEach(({ m, x, u, z, l }) => { const H = box[3] - box[2]; const y = box[2] + ((u * H + d) % H); m.position.set(x, y, z); m.scale.set(1, l * str, 1); m.visible = k > 0.02; });
}

// a plate-like sheet of paper facing +z
export function paper(w = 8, h = 10) {
  const g = new THREE.Group(); const sheet = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), std(0xfffdf4, { roughness: 0.9 })); sheet.castShadow = sheet.receiveShadow = true; g.add(sheet);
  const ink = new THREE.MeshBasicMaterial({ color: 0x1f5fbf, toneMapped: false }); const ln = new THREE.MeshBasicMaterial({ color: 0xbcd3ee, toneMapped: false });
  for (let i = 0; i < 9; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.04, 0.01), ln); l.position.set(0, h / 2 - 0.9 - i * (h - 1.6) / 8, 0.07); g.add(l); }
  g.ink = ink; return g;
}

// a plastic snack bag
export function bag(s = 1) {
  const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.7, 0.45, 1, 1, 1), std(0xe8423a, { roughness: 0.35 })); m.castShadow = true; g.add(m);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.2, 0.2), std(0xffd23c)); top.position.y = 0.9; g.add(top); g.scale.setScalar(s); return g;
}
