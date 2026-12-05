// cartoon cat, Lake Toba landscape and props for the "giant cat drinks Lake Toba" short
import * as THREE from 'three';
import { rng } from './space.js';
import { glowSprite } from './props.js';
import { V, lerp, clamp } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
const ell = (rx, ry, rz, mat, x = 0, y = 0, z = 0, n = 32) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, n, Math.round(n * 0.75)), mat); m.scale.set(rx, ry, rz); m.position.set(x, y, z); return m; };
const cap = (r, l, mat) => new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 6, 18), mat);
const tube = (pts, r, mat) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 24, r, 8), mat);

// faces +x, paws on y=0, about 4.4 tall with ears
export function cat() {
  const fur = std(0xf2902e), dark = std(0xc4621a), cream = std(0xfdecd2), pink = std(0xff7f9c, { roughness: 0.45 });
  const white = std(0xffffff, { roughness: 0.2 }), iris = std(0x7ac943, { roughness: 0.15 }), black = std(0x120c08, { roughness: 0.15 });
  const g = new THREE.Group(); const body = new THREE.Group(); g.add(body);
  body.add(ell(1.75, 1.0, 0.95, fur, -0.15, 1.95, 0)); body.add(ell(0.85, 0.95, 0.82, cream, 0.75, 1.72, 0)); body.add(ell(1.1, 0.5, 0.8, cream, -0.2, 1.4, 0));
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.TorusGeometry(1, 0.075, 8, 40, Math.PI * 0.8), dark); const x = -1.25 + i * 0.55; const k = Math.sqrt(Math.max(0.05, 1 - ((x + 0.15) / 1.75) ** 2)); s.rotation.set(0, Math.PI / 2, Math.PI * 0.1); s.scale.set(0.955 * k, 1.005 * k, 1); s.position.set(x, 1.95, 0); body.add(s); }
  const legs = [[0.95, 0.52], [0.95, -0.52], [-1.15, 0.55], [-1.15, -0.55]].map(([x, z], i) => { const p = new THREE.Group(); p.position.set(x, 1.55, z); const u = cap(i < 2 ? 0.27 : 0.32, 0.9, fur); u.position.y = -0.7; p.add(u); p.add(ell(0.38, 0.22, 0.31, cream, 0.12, -1.35, 0)); g.add(p); return p; });
  const tail = Array.from({ length: 16 }, (_, i) => { const s = ell(1, 1, 1, i > 12 ? cream : (i % 4 === 2 ? dark : fur), 0, 0, 0, 16); s.scale.setScalar(0.27 - i * 0.006); body.add(s); return s; });
  const head = new THREE.Group(); head.position.set(1.65, 3.05, 0); g.add(head);
  head.add(ell(0.98, 0.9, 1.02, fur)); head.add(ell(0.4, 0.3, 0.34, cream, 0.78, -0.3, 0.22)); head.add(ell(0.4, 0.3, 0.34, cream, 0.78, -0.3, -0.22)); head.add(ell(0.32, 0.2, 0.3, cream, 0.72, -0.52, 0));
  head.add(ell(0.1, 0.085, 0.14, pink, 1.16, -0.16, 0));
  for (const s of [1, -1]) {
    const ear = new THREE.Group(); ear.position.set(-0.05, 0.72, s * 0.58); ear.rotation.x = s * 0.42; const o = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 20), fur); o.position.y = 0.22; ear.add(o); const inner = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.55, 20), pink); inner.position.set(0.14, 0.19, 0); ear.add(inner); head.add(ear);
    for (let k = 0; k < 3; k++) head.add(tube([[0.98, -0.28 - k * 0.07, s * 0.42], [1.05, -0.24 - k * 0.14, s * 0.95], [0.85, -0.3 - k * 0.22, s * 1.45]], 0.012, white));
  }
  for (let k = -1; k <= 1; k++) head.add(tube([[0.55, 0.74, k * 0.22], [0.8, 0.55, k * 0.2], [0.93, 0.4, k * 0.17]], 0.05, dark));
  const open = [], shut = [], pupils = [], brows = [];
  for (const s of [1, -1]) {
    const e = new THREE.Group(); e.position.set(0.76, 0.1, s * 0.4); e.rotation.y = -s * 0.35; head.add(e); open.push(e);
    e.add(ell(0.17, 0.3, 0.27, white)); e.add(ell(0.08, 0.22, 0.2, iris, 0.12, -0.01, 0)); const p = ell(0.05, 0.17, 0.1, black, 0.18, -0.01, 0); e.add(p); pupils.push(p); e.add(ell(0.02, 0.05, 0.05, new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.23, 0.08, 0.05));
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 24, Math.PI), black); c.rotation.y = Math.PI / 2 - s * 0.35; c.position.set(0.92, 0.04, s * 0.4); head.add(c); shut.push(c);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.42), black); b.position.set(0.9, 0.5, s * 0.4); head.add(b); brows.push(b);
  }
  const mouth = ell(0.12, 0.17, 0.2, std(0x5a1a20), 0.93, -0.55, 0); head.add(mouth);
  const tongue = ell(0.14, 0.3, 0.17, pink, 1.02, -0.72, 0); head.add(tongue);
  // 0 open, 1 happy shut. mood > 0 happy brows hidden, < 0 worried
  g.eyes = (closed) => { open.forEach(e => { e.visible = !closed; }); shut.forEach(c => { c.visible = !!closed; }); };
  g.mood = (k) => brows.forEach((b, i) => { b.visible = Math.abs(k) > 0.05; b.rotation.x = (i ? 1 : -1) * k * 0.45; b.position.y = 0.5 + 0.04 * Math.abs(k); });
  g.mouth = (v, lick = 0) => { mouth.visible = v > 0.03; mouth.scale.set(0.12, 0.2 * v, 0.2 * Math.min(1, v + 0.3)); tongue.visible = lick > 0.03; tongue.scale.set(0.14, 0.3 * lick, 0.17); tongue.position.y = -0.55 - 0.24 * lick; };
  g.wag = (t, a = 1) => tail.forEach((s, i) => { const u = i / 15; s.position.set(-1.75 - Math.sin(u * 1.9) * 0.95, 2.15 + u * 1.75 - Math.sin(u * 3) * 0.1, Math.sin(t * 2.4 - u * 3) * 0.45 * u * a); });
  // k: 0 standing, 1 head down drinking
  let H = V(1.65, 3.05, 0);
  g.drink = (k) => { head.position.set(lerp(1.65, 2.45, k), lerp(3.05, 1.12, k), 0); head.rotation.z = lerp(0, -0.55, k); legs.forEach((p, i) => { p.rotation.set(0, 0, i < 2 ? 0.12 * k : 0); p.position.y = 1.55; }); body.rotation.z = -0.12 * k; body.position.set(0, -0.08 * k, 0); };
  // k: 0 standing, 1 flat on the ground with legs splayed
  g.flop = (k) => { const d = 1.1 * k; body.position.y = -d; body.rotation.z = 0; body.scale.set(1 + 0.06 * k, 1 - 0.08 * k, 1 + 0.1 * k); head.position.set(lerp(1.65, 2.2, k), lerp(3.05, 0.98, k), 0); head.rotation.z = -0.08 * k; legs.forEach((p, i) => { const s = i % 2 ? -1 : 1; p.position.y = 1.55 - d; p.rotation.set(-s * 1.15 * k, 0, (i < 2 ? 1.35 : -1.35) * k); }); };
  g.wobble = (t, a) => legs.forEach((p, i) => { p.rotation.x = Math.sin(t * 23 + i * 2) * 0.13 * a; p.rotation.z = Math.sin(t * 19 + i) * 0.08 * a; });
  g.head = head; g.look = (y, z = 0) => { head.rotation.y = y; head.rotation.x = z; };
  g.wag(0); g.eyes(false); g.mood(0); g.mouth(0);
  g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return g;
}

export function mountain(r, h, seed, { snow = false, color = 0x4f8a45 } = {}) {
  const g = new THREE.Group(); const R = rng(seed); const ph = [R() * 6.3, R() * 6.3, R() * 6.3];
  const NA = 48, NY = 18; const vs = [], ix = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NA; i++) { const a = i / NA * Math.PI * 2, u = j / NY, q = r * (1 - u) + r * 0.015; vs.push(Math.cos(a) * q, u * h - h / 2, Math.sin(a) * q); }
  for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const A = j * (NA + 1) + i, B = A + NA + 1; ix.push(A, B, A + 1, B, B + 1, A + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3)); geo.setIndex(ix); const p = geo.attributes.position; const col = []; const base = new THREE.Color(color), top = new THREE.Color(snow ? 0xf4f8ff : 0x76a352), rock = new THREE.Color(0x70747e), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const u = (y + h / 2) / h; const a = Math.atan2(z, x); const amp = snow ? 0.17 : 0.1; const k = 1 + amp * (Math.sin(a * 3 + ph[0] + u * 3) + 0.6 * Math.sin(a * 7 + ph[1] - u * 7) + 0.35 * Math.sin(a * 13 + ph[2] + u * 11)) + (snow ? 0 : 0.3 * Math.sin(u * Math.PI)); p.setXYZ(i, x * k, y, z * k);
    if (snow) c.copy(rock).lerp(top, clamp((u - 0.5 + 0.09 * Math.sin(a * 9 + ph[1])) * 14, 0, 1)); else c.copy(base).lerp(top, clamp(u * u + 0.12 * Math.sin(a * 5 + ph[2] + u * 9), 0, 1)); col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, flatShading: snow })); m.position.y = h / 2 - 0.3; m.receiveShadow = false; m.castShadow = false; m.userData.noShadow = true; g.add(m); return g;
}
// Lake Toba: caldera lake with Samosir island, ringed by hills. g.drain(k) lowers the water
export function toba(scene, { trees = true } = {}) {
  const ground = new THREE.Mesh(new THREE.CircleGeometry(140, 64), std(0x6f9f4c, { roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.35; ground.receiveShadow = true; scene.add(ground);
  const disc = (color, y, rx, rz, o = {}) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 90), new THREE.MeshPhysicalMaterial({ color, roughness: 0.9, ...o })); m.rotation.x = -Math.PI / 2; m.scale.set(rx, rz, 1); m.position.y = y; m.receiveShadow = true; scene.add(m); return m; };
  disc(0xd8c48e, -0.3, 20.5, 13.5); disc(0x9a7a52, -0.26, 19.6, 12.8);
  const water = disc(0x0f6fb8, 0.02, 19.4, 12.6, { roughness: 0.42, clearcoat: 0.25, envMapIntensity: 0.35 });
  const isl = new THREE.Group(); scene.add(isl); isl.add(ell(5.6, 0.75, 2.9, std(0x5d9440), 0, 0, 0)); isl.add(ell(2.8, 1.15, 1.6, std(0x4c8238), -0.9, 0.05, 0.1)); isl.position.set(1.0, -0.05, -1.0); isl.rotation.y = 0.35;
  const R = rng(17);
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; const front = Math.sin(a) > 0.45; const m = mountain(3.6 + R() * 3, front ? 0.8 + R() * 0.6 : 3 + R() * 3.8, 100 + i, { color: [0x4f8a45, 0x5b9650, 0x3f7a42][i % 3] }); m.position.set(Math.cos(a) * (25 + R() * 4), front ? -0.1 : 0, Math.sin(a) * (18 + R() * 4)); if (front) m.position.z += 8; scene.add(m); }
  if (trees) { const geo = new THREE.ConeGeometry(0.17, 0.55, 7); const t = new THREE.InstancedMesh(geo, std(0x2f6e38, { flatShading: true }), 900); const o = new THREE.Object3D(); for (let i = 0; i < 900; i++) { const a = R() * Math.PI * 2, k = 1.09 + R() * 0.22; o.position.set(Math.cos(a) * 19.4 * k, -0.08, Math.sin(a) * 12.6 * k + (Math.sin(a) > 0.5 ? R() * 5 : 0)); o.scale.setScalar(0.6 + R()); o.updateMatrix(); t.setMatrixAt(i, o.matrix); } t.castShadow = false; scene.add(t); }
  return { water, island: isl, drain: (k) => { water.scale.set(19.4 * lerp(1, 0.04, k), 12.6 * lerp(1, 0.04, k), 1); water.position.y = lerp(0.02, -0.2, k); water.visible = k < 0.995; } };
}
export function bone(mat) {
  const g = new THREE.Group(); const m = mat || std(0xf7f1df, { roughness: 0.4 }); const s = cap(0.2, 1.6, m); g.add(s);
  for (const y of [1.02, -1.02]) for (const x of [0.22, -0.22]) g.add(ell(0.3, 0.3, 0.3, m, x, y, 0, 24));
  return g;
}
export function galaxy(n = 900, seed = 3, r = 5, color = 0xbfd8ff) {
  const R = rng(seed); const pos = []; for (let i = 0; i < n; i++) { const k = Math.pow(R(), 0.7); const a = k * 7 + (i % 3) * 2.1 + (R() - 0.5) * 0.7; pos.push(Math.cos(a) * k * r, (R() - 0.5) * 0.3 * (1 - k), Math.sin(a) * k * r); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const g = new THREE.Group(); g.add(new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.09, toneMapped: false }))); const c = glowSprite(0xfff0d0, r * 0.8); g.add(c); return g;
}
