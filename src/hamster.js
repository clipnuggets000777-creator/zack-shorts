// hamsters, exercise wheel, night city, village and props for the "million hamsters power a city" short
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './space.js';
import { glowSprite } from './props.js';
import { V, lerp, clamp } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const sph = (rx, ry, rz, mat, x = 0, y = 0, z = 0, n = 26) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, n, Math.round(n * 0.75)), mat); m.scale.set(rx, ry, rz); m.position.set(x, y, z); return m; };
const bx = (w, h, d, mat, x = 0, y = 0, z = 0, r = 0.05) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat); m.position.set(x, y, z); return m; };
const FUR = 0xe6a04e, CREAM = 0xfff0dc, PINK = 0xff93a8;

// faces +x, paws on y = 0, about 1.7 long
export function hamster() {
  const g = new THREE.Group(); const fur = std(FUR), cream = std(CREAM), pink = std(PINK, { roughness: 0.45 }), black = std(0x140d0a, { roughness: 0.12 }), white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const body = new THREE.Group(); g.add(body);
  body.add(sph(0.74, 0.58, 0.6, fur, -0.12, 0.72, 0)); body.add(sph(0.56, 0.4, 0.52, cream, 0.06, 0.56, 0)); body.add(sph(0.13, 0.12, 0.12, cream, -0.86, 0.72, 0));
  const head = new THREE.Group(); head.position.set(0.5, 0.98, 0); body.add(head);
  head.add(sph(0.47, 0.45, 0.5, fur)); const cheeks = [1, -1].map(s => { const c = sph(0.25, 0.22, 0.24, cream, 0.22, -0.14, s * 0.23); head.add(c); return c; }); head.add(sph(0.2, 0.15, 0.18, cream, 0.38, -0.08, 0)); head.add(sph(0.065, 0.055, 0.075, pink, 0.57, -0.03, 0));
  const open = [], shut = [];
  for (const s of [1, -1]) { const ear = sph(0.08, 0.2, 0.17, fur, -0.1, 0.43, s * 0.3); ear.rotation.x = s * 0.35; head.add(ear); const inner = sph(0.05, 0.13, 0.11, pink, -0.04, 0.43, s * 0.3); inner.rotation.x = s * 0.35; head.add(inner);
    const e = new THREE.Group(); e.position.set(0.36, 0.11, s * 0.27); e.add(sph(0.09, 0.12, 0.1, black)); e.add(sph(0.025, 0.03, 0.028, white, 0.08, 0.04, s * 0.02, 8)); head.add(e); open.push(e);
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 8, 18, Math.PI), black); c.rotation.y = Math.PI / 2 - s * 0.55; c.position.set(0.43, 0.09, s * 0.28); head.add(c); shut.push(c);
    for (let k = 0; k < 2; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.55, 5), white); w.position.set(0.5, -0.1 - k * 0.07, s * 0.46); w.rotation.set(Math.PI / 2 + s * (k * 0.28 - 0.1), 0, 0); head.add(w); } }
  const mouth = sph(0.05, 0.07, 0.08, std(0x5a1a20), 0.48, -0.22, 0); head.add(mouth);
  const legs = [[0.38, 0.3], [0.38, -0.3], [-0.45, 0.33], [-0.45, -0.33]].map(([x, z]) => { const p = new THREE.Group(); p.position.set(x, 0.38, z); const l = sph(0.12, 0.22, 0.12, fur, 0, -0.12, 0); p.add(l); p.add(sph(0.17, 0.07, 0.11, pink, 0.06, -0.31, 0)); g.add(p); return p; });
  g.eyes = (closed) => { open.forEach(e => { e.visible = !closed; }); shut.forEach(c => { c.visible = !!closed; }); };
  g.mouth = (v) => { mouth.visible = v > 0.03; mouth.scale.set(0.05, 0.1 * v, 0.1 * Math.min(1, v + 0.3)); };
  g.cheeks = (k) => cheeks.forEach((c, i) => c.scale.set(0.25 * (1 + 0.3 * k), 0.22 * (1 + 0.35 * k), 0.24 * (1 + 0.45 * k)));
  g.run = (t, a = 1) => { legs.forEach((p, i) => { p.rotation.z = Math.sin(t * 17 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.8 * a; }); body.position.y = Math.abs(Math.sin(t * 17)) * 0.06 * a; };
  g.sleep = (k) => { body.position.y = -0.2 * k; head.position.set(lerp(0.5, 0.6, k), lerp(0.98, 0.7, k), 0); head.rotation.z = -0.3 * k; legs.forEach((p, i) => { p.rotation.z = (i < 2 ? 1.25 : -1.25) * k; p.position.y = 0.38 - 0.06 * k; }); };
  g.head = head; g.eyes(false); g.mouth(0);
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

// exercise wheel: hub at origin, radius r, spins about z. g.spin(a)
export function wheel(r = 1.7, color = 0x3f9be8) {
  const g = new THREE.Group(); const m = std(color, { roughness: 0.35, metalness: 0.3 }), steel = std(0xc3ccd8, { metalness: 0.75, roughness: 0.3 });
  const rim = new THREE.Group(); g.add(rim);
  for (const z of [0.72, -0.72]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 12, 64), m); t.position.z = z; rim.add(t); }
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.44, 8), steel); b.rotation.x = Math.PI / 2; b.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); rim.add(b); }
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, r * 2, 8), m); s.position.z = -0.72; s.rotation.z = i / 4 * Math.PI; rim.add(s); }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.35, 20), steel); hub.rotation.x = Math.PI / 2; hub.position.z = -0.85; g.add(hub);
  for (const s of [1, -1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, r * 1.55, 10), steel); leg.position.set(s * r * 0.34, -r * 0.65, -0.98); leg.rotation.z = s * 0.46; g.add(leg); }
  g.add(bx(r * 1.9, 0.22, 1.1, m, 0, -r * 1.34, -0.7, 0.08));
  g.spin = (a) => { rim.rotation.z = a; }; g.r = r;
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
// hamster running inside a wheel; group origin on the floor
export function runner(r = 1.7) {
  const g = new THREE.Group(); const w = wheel(r); w.position.y = r * 1.45; g.add(w); const h = hamster(); h.position.set(-0.05, r * 0.46, 0); g.add(h);
  g.update = (t, a = 1, speed = 4) => { w.spin(t * speed * a); h.run(t, a); }; g.h = h; g.w = w; return g;
}

// many hamsters as instanced meshes. fn(i, t, rnd) -> {x,y,z,yaw,s,roll}
export function horde(n, fn, seed = 4) {
  const ball = (rx, ry, rz, x, y, z, k = 10) => { const g = new THREE.SphereGeometry(1, k, Math.round(k * 0.75)); g.scale(rx, ry, rz); g.translate(x, y, z); return g; };
  const fur = mergeGeometries([ball(0.74, 0.58, 0.6, -0.12, 0.62, 0, 14), ball(0.47, 0.45, 0.5, 0.5, 0.9, 0, 14), ball(0.08, 0.2, 0.17, 0.4, 1.33, 0.3, 7), ball(0.08, 0.2, 0.17, 0.4, 1.33, -0.3, 7)]);
  const cream = mergeGeometries([ball(0.56, 0.4, 0.52, 0.08, 0.46, 0), ball(0.3, 0.24, 0.42, 0.75, 0.76, 0), ball(0.2, 0.12, 0.13, 0.4, 0.07, 0.3, 7), ball(0.2, 0.12, 0.13, 0.4, 0.07, -0.3, 7), ball(0.2, 0.12, 0.13, -0.45, 0.07, 0.33, 7), ball(0.2, 0.12, 0.13, -0.45, 0.07, -0.33, 7)]);
  const dark = mergeGeometries([ball(0.09, 0.12, 0.1, 0.87, 1.01, 0.25, 7), ball(0.09, 0.12, 0.1, 0.87, 1.01, -0.25, 7), ball(0.075, 0.065, 0.085, 1.06, 0.86, 0, 7)]);
  const R = rng(seed); const rs = Array.from({ length: n }, () => [R(), R(), R(), R()]); const g = new THREE.Group();
  const mk = (geo, color) => { const m = new THREE.InstancedMesh(geo, std(color), n); m.frustumCulled = false; m.castShadow = n < 400; g.add(m); return m; };
  const list = [mk(fur, 0xffffff), mk(cream, CREAM), mk(dark, 0x1d120e)]; const cols = [FUR, 0xd58a3c, 0xf2bd74, 0xb9773a, 0xcfcac2]; const c = new THREE.Color(); for (let i = 0; i < n; i++) list[0].setColorAt(i, c.set(cols[Math.floor(rs[i][0] * cols.length)]));
  const o = new THREE.Object3D();
  g.update = (t) => { for (let i = 0; i < n; i++) { const a = fn(i, t, rs[i]); o.position.set(a.x, a.y, a.z); o.rotation.set(0, a.yaw ?? 0, a.roll ?? 0); o.scale.setScalar(Math.max(0.0001, a.s ?? 1)); o.updateMatrix(); list.forEach(m => m.setMatrixAt(i, o.matrix)); } list.forEach(m => { m.instanceMatrix.needsUpdate = true; }); };
  g.setCount = (k) => list.forEach(m => { m.count = Math.max(0, Math.min(n, Math.floor(k))); });
  g.update(0); return g;
}

// night city: set(k) = share of windows lit
export function city(scene, { n = 70, w = 40, depth = 24, seed = 9, hMin = 3, hMax = 11, z0 = 0 } = {}) {
  const R = rng(seed); const g = new THREE.Group(); scene.add(g); const wins = [];
  const walls = [0x2c3a58, 0x34476a, 0x273352, 0x3d4f73].map(c => std(c, { roughness: 0.85 }));
  const cols = Math.ceil(Math.sqrt(n * w / depth)), rows = Math.ceil(n / cols);
  for (let i = 0; i < n; i++) { const cx = (i % cols + 0.5) / cols * w - w / 2 + (R() - 0.5) * 0.7, cz = z0 - Math.floor(i / cols) / rows * depth + (R() - 0.5) * 0.7; const bw = w / cols * (0.62 + R() * 0.22), bh = hMin + R() * (hMax - hMin) * (0.5 + Math.floor(i / cols) / rows * 0.7), bd = 1.4 + R() * 0.6;
    g.add(bx(bw, bh, bd, walls[i % 4], cx, bh / 2, cz, 0.08));
    for (let y = 0.6; y < bh - 0.4; y += 0.75) for (let x = -bw / 2 + 0.35; x <= bw / 2 - 0.25; x += 0.55) wins.push([cx + x, y, cz + bd / 2 + 0.03, R()]); }
  wins.sort((a, b) => a[3] - b[3]);
  const geo = new THREE.BoxGeometry(0.3, 0.42, 0.04); const off = new THREE.InstancedMesh(geo, std(0x131b2c, { roughness: 0.3, metalness: 0.4 }), wins.length), on = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffd76a, emissive: 0xffb423, emissiveIntensity: 1.35 }), wins.length);
  const o = new THREE.Object3D(); wins.forEach(([x, y, z], i) => { o.position.set(x, y, z); o.updateMatrix(); off.setMatrixAt(i, o.matrix); o.position.z += 0.012; o.updateMatrix(); on.setMatrixAt(i, o.matrix); }); on.frustumCulled = off.frustumCulled = false; g.add(off, on);
  g.set = (k) => { on.count = Math.floor(wins.length * clamp(k, 0, 1)); }; g.set(1); return g;
}
export function village(scene, { seed = 12 } = {}) {
  const R = rng(seed); const g = new THREE.Group(); scene.add(g); const lit = new THREE.MeshStandardMaterial({ color: 0xffd76a, emissive: 0xffb423, emissiveIntensity: 1.5 }), dim = std(0x16203a, { roughness: 0.3 }); const wins = [];
  const spots = [[-4.2, 0.5], [0, 1.4], [4.2, 0.3], [-2.2, -3.2], [2.4, -3.6], [-5.6, -6], [0.2, -7], [5.8, -6.4], [-3, -10.5], [3.4, -11]];
  spots.forEach(([x, z], i) => { const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = (R() - 0.5) * 0.45; h.add(bx(2.1, 1.5, 1.8, std([0xf1e3cc, 0xd9b48f, 0xcfd9e0, 0xe8c9a0][i % 4]), 0, 0.75, 0, 0.06)); const roof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.15, 4), std([0xc4503a, 0x8a4636, 0x4f6f96][i % 3], { flatShading: true })); roof.rotation.y = Math.PI / 4; roof.position.y = 2.05; roof.scale.z = 0.88; h.add(roof); h.add(bx(0.42, 0.8, 0.06, std(0x6a4630), 0, 0.4, 0.91, 0.02)); for (const s of [-0.65, 0.65]) { const w = bx(0.46, 0.46, 0.06, lit, s, 0.82, 0.91, 0.02); h.add(w); const gl = glowSprite(0xffb54a, 1.5); gl.position.set(s, 0.82, 1.15); h.add(gl); wins.push([w, gl]); } h.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); g.add(h); });
  g.set = (k) => wins.forEach(([w, gl], i) => { const on = (i * 7 % wins.length) / wins.length < k; w.material = on ? lit : dim; gl.visible = on; gl.material.opacity = 0.55; }); g.set(1); return g;
}
export function bulb(s = 1) {
  const g = new THREE.Group(); const glass = new THREE.MeshPhysicalMaterial({ color: 0xfff3c4, roughness: 0.08, transparent: true, opacity: 0.75, emissive: 0xffb11f, emissiveIntensity: 0.1, clearcoat: 1 });
  g.add(sph(0.8, 0.8, 0.8, glass, 0, 0.55, 0, 40)); const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.36, 0.55, 28), glass); neck.position.y = -0.2; g.add(neck); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.6, 28), std(0xaab3c0, { metalness: 0.85, roughness: 0.3 })); base.position.y = -0.76; g.add(base); for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.04, 8, 28), base.material); t.rotation.x = Math.PI / 2; t.position.y = -0.6 - i * 0.17; g.add(t); }
  const glow = glowSprite(0xffc85a, 4.5); glow.position.y = 0.5; g.add(glow);
  g.set = (k) => { glass.emissiveIntensity = 0.04 + 1.7 * k; glow.material.opacity = 0.75 * k; }; g.set(1); g.scale.setScalar(s); return g;
}
// heap of seeds and pellets, radius r, height h
export function foodPile(r = 5, h = 4, n = 1500, seed = 14) {
  const R = rng(seed); const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), std(0xffffff, { roughness: 0.75 }), n); const o = new THREE.Object3D(), c = new THREE.Color(); const cols = [0xd9b060, 0xb9873c, 0xf0d28a, 0x8a5a2c, 0xc8a050, 0x7a9a3c];
  const d = Array.from({ length: n }, (_, i) => { const u = Math.pow(R(), 0.55), a = R() * 6.283; const y = (1 - u) * h * (0.85 + R() * 0.2); return [Math.cos(a) * u * r, y, Math.sin(a) * u * r * 0.7, R() * 6, R() * 6, 0.12 + R() * 0.1, y / h + R() * 0.2]; });
  d.sort((a, b) => a[6] - b[6]); d.forEach(([x, y, z, rx, ry, s], i) => { o.position.set(x, y + s * 0.6, z); o.rotation.set(rx, ry, 0); o.scale.set(s * 1.5, s * 0.8, s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(cols[i % cols.length])); });
  m.castShadow = n < 2500; m.receiveShadow = true; m.frustumCulled = false; m.set = (k) => { m.count = Math.floor(n * clamp(k, 0, 1)); }; return m;
}
