// jet airliner, giant rubber band, carrier and props for the "rubber band vs falling plane" short
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng, label } from './space.js';
import { V, lerp, clamp } from './anim.js';
import { mountain } from './cat.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
const box = (w, h, d, mat, x = 0, y = 0, z = 0, r = 0.04) => { const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat); m.position.set(x, y, z); return m; };
const cyl = (r0, r1, h, mat, x = 0, y = 0, z = 0, n = 28) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), mat); m.position.set(x, y, z); return m; };
const ball = (r, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), mat); m.position.set(x, y, z); return m; };
const shadowAll = (g) => g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
// flat swept surface from an outline in the x/z plane
const flat = (pts, th, mat) => { const s = new THREE.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, z) : s.moveTo(x, z)); const g = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); g.rotateX(Math.PI / 2); g.translate(0, th / 2, 0); return new THREE.Mesh(g, mat); };

// airliner, nose to +x, about 8.4 long, centred. userData.wings flex with g.flex(k)
export function jetliner({ body = 0xf4f6f8, accent = 0xe23b34 } = {}) {
  const g = new THREE.Group(); const white = std(body, { roughness: 0.32, metalness: 0.2 }), red = std(accent, { roughness: 0.35 }), grey = std(0xaab2bd, { metalness: 0.6, roughness: 0.35 }), dark = std(0x16222f, { roughness: 0.12, metalness: 0.5 });
  const R = 0.56; const f = cyl(R, R, 5.4, white); f.rotation.z = -Math.PI / 2; g.add(f);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(R, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), white); nose.rotation.z = -Math.PI / 2; nose.scale.y = 2.0; nose.position.x = 2.7; g.add(nose);
  const tc = cyl(0.12, R, 2.0, white); tc.rotation.z = Math.PI / 2; tc.position.set(-3.7, 0, 0); g.add(tc);
  for (const s of [1, -1]) {
    for (let i = 0; i < 17; i++) { const w = ball(0.075, dark, 2.2 - i * 0.28, 0.14, s * (R - 0.03)); w.scale.set(0.85, 1.2, 0.5); g.add(w); }
    const c = box(0.34, 0.2, 0.34, dark, 3.2, 0.27, s * 0.2, 0.08); c.rotation.set(0, s * 0.45, -0.45); g.add(c);
    g.add(box(5.4, 0.1, 0.04, red, 0, -0.1, s * (R - 0.002)));
  }
  const wings = [1, -1].map(s => { const p = new THREE.Group(); p.position.set(0, -0.2, s * 0.4); const w = flat([[1.0, 0], [-1.0, s * 4.2], [-1.65, s * 4.2], [-0.9, 0]], 0.1, grey); p.add(w); const e = cyl(0.29, 0.24, 0.95, white, 0.35, -0.34, s * 1.45); e.rotation.z = -Math.PI / 2; p.add(e); const lip = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.05, 10, 28), grey); lip.rotation.y = Math.PI / 2; lip.position.set(0.83, -0.34, s * 1.45); p.add(lip); const fan = new THREE.Mesh(new THREE.CircleGeometry(0.26, 24), dark); fan.rotation.y = Math.PI / 2; fan.position.set(0.82, -0.34, s * 1.45); p.add(fan); p.add(box(0.06, 0.5, 0.06, red, -1.4, 0.24, s * 4.2)); g.add(p); return { p, s }; });
  for (const s of [1, -1]) { const h = flat([[-3.3, 0], [-4.35, s * 1.7], [-4.75, s * 1.7], [-4.3, 0]], 0.08, grey); h.position.y = 0.1; g.add(h); }
  const fin = flat([[-2.9, 0], [-4.25, 1.85], [-4.85, 1.85], [-4.4, 0]], 0.12, red); fin.rotation.x = -Math.PI / 2; fin.position.y = 0.3; g.add(fin);
  g.flex = (k) => wings.forEach(({ p, s }) => { p.rotation.x = -s * k * 0.4; });
  shadowAll(g); return g;
}

// the giant rubber band: two thick strands between x = -w and x = +w at height 0
export function rubber(scene, { w = 9, r = 0.28, color = 0xd99a4e } = {}) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.65, emissive: 0xff5a14, emissiveIntensity: 0 });
  const g = new THREE.Group(); scene.add(g); const meshes = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.castShadow = true; m.frustumCulled = false; g.add(m); return m; });
  g.mat = mat;
  // mid = lowest point of the band, spread = width of the pocket around it
  g.set = (mx, my, spread = 1.0, th = 1) => meshes.forEach((m, k) => {
    const z = (k - 1) * 0.62; const A = V(-w, 0, z), B = V(w, 0, z), M = V(mx, my, z);
    const L = V(mx - spread, my + Math.abs(my) * 0.025 + 0.12, z), Rr = V(mx + spread, my + Math.abs(my) * 0.025 + 0.12, z);
    const path = new THREE.CurvePath(); path.add(new THREE.LineCurve3(A, L)); path.add(new THREE.QuadraticBezierCurve3(L, V(mx, my - 0.28, z), Rr)); path.add(new THREE.LineCurve3(Rr, B));
    m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(path, 120, r * th, 12, false); });
  g.glow = (k) => { mat.emissiveIntensity = k; };
  g.set(0, -0.01); return g;
}
export function pylons(scene, { w = 9, h = 20 } = {}) {
  const steel = std(0x4a5566, { metalness: 0.7, roughness: 0.4 }), yellow = std(0xf5b82e, { roughness: 0.45 });
  for (const s of [1, -1]) { const g = new THREE.Group(); g.add(cyl(0.75, 1.05, h, steel, 0, -h / 2, 0, 20)); for (let i = 0; i < 6; i++) g.add(cyl(1.07 - i * 0.01, 1.08 - i * 0.01, 0.3, yellow, 0, -2 - i * 3.2, 0, 20)); g.add(ball(1.0, yellow, 0, 0.35, 0)); g.add(box(1.2, 0.6, 2.4, steel, 0, 0, 0, 0.2)); g.position.x = s * w; shadowAll(g); scene.add(g); const m = mountain(7, 7, 60 + s, { color: 0x4f8a45 }); m.position.set(s * (w + 1.5), -h - 3, -1); scene.add(m); }
}
export function countryside(scene, y = -23) {
  const ground = new THREE.Mesh(new THREE.CircleGeometry(150, 64), std(0x6f9f4c, { roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = y; ground.receiveShadow = true; scene.add(ground);
  const R = rng(23); const cols = [0x8ab552, 0x5d8f42, 0xc9b35e, 0x77a84a, 0xa98d58];
  for (let i = 0; i < 110; i++) { const p = box(3 + R() * 5, 0.1, 3 + R() * 5, std(cols[i % 5], { roughness: 1 }), (R() - 0.5) * 100, y + 0.06 + R() * 0.05, 14 - R() * 80); p.rotation.y = R() * 0.5; p.receiveShadow = true; scene.add(p); }
  for (let i = 0; i < 12; i++) { const m = mountain(9 + R() * 8, 6 + R() * 9, 700 + i); m.position.set(-75 + i * 14, y, -70 - R() * 12); scene.add(m); }
}
// vertical streaks that rush past to show speed; dir +1 streaks move up (object falling)
export function wind(scene, n = 46, seed = 8, box_ = [9, 22]) {
  const R = rng(seed); const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, toneMapped: false, depthWrite: false });
  const ls = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1, 0.05), mat); const x = (R() - 0.5) * 2 * box_[0]; m.position.set(x, 0, (R() - 0.5) * 10 - 2); scene.add(m); return { m, y: R(), v: 0.7 + R() * 0.8, l: 1 + R() * 2.5 }; });
  return (t, cy, dir = 1, speed = 1.6, k = 1) => ls.forEach(o => { const q = ((o.y + dir * t * o.v * speed) % 1 + 1) % 1; o.m.position.y = cy - box_[1] + q * box_[1] * 2; o.m.scale.y = o.l * k; o.m.visible = k > 0.02; });
}
export function tnt(s = 1) {
  const g = new THREE.Group(); const red = std(0xd8342a, { roughness: 0.55 }), wood = std(0x7a3a22);
  for (let i = -2; i <= 2; i++) g.add(cyl(0.17, 0.17, 1.5, red, i * 0.34, 0, 0.12 - Math.abs(i) * 0.03));
  for (const y of [0.45, -0.45]) g.add(box(1.85, 0.14, 0.5, wood, 0, y, 0.1));
  const l = label('TNT', 0.46, '#ffffff'); l.material.depthTest = true; l.renderOrder = 1; l.position.set(0, 0, 0.55); g.add(l); g.scale.setScalar(s); shadowAll(g); return g;
}
// a big tangled ball of rubber bands
export function bandBall(r = 2.2, seed = 5) {
  const g = new THREE.Group(); const R = rng(seed); const cols = [0xd99a4e, 0xc9823c, 0xe5b065, 0xb86f33];
  g.add(ball(r * 0.9, std(0xa86a34, { roughness: 0.8 })));
  for (let i = 0; i < 90; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(r * (0.9 + R() * 0.1), r * 0.04, 8, 56), std(cols[i % 4], { roughness: 0.6 })); t.rotation.set(R() * 6.3, R() * 6.3, R() * 6.3); g.add(t); }
  shadowAll(g); return g;
}
export function fighter() {
  const g = new THREE.Group(); const grey = std(0x8793a3, { metalness: 0.45, roughness: 0.4 }), dark = std(0x1a2633, { metalness: 0.5, roughness: 0.15 }), red = std(0xe23b34);
  const f = cyl(0.34, 0.4, 3.0, grey); f.rotation.z = -Math.PI / 2; g.add(f); const n = cyl(0.02, 0.34, 1.2, grey, 2.1, 0, 0); n.rotation.z = -Math.PI / 2; g.add(n);
  const c = ball(0.28, dark, 0.75, 0.28, 0); c.scale.set(2.0, 0.9, 0.9); g.add(c); const nz = cyl(0.3, 0.24, 0.35, dark, -1.65, 0, 0); nz.rotation.z = -Math.PI / 2; g.add(nz);
  for (const s of [1, -1]) { g.add(flat([[0.6, 0], [-0.9, s * 2.1], [-1.35, s * 2.1], [-1.2, 0]], 0.08, grey)); g.add(flat([[-1.0, 0], [-1.6, s * 1.05], [-1.95, s * 1.05], [-1.7, 0]], 0.06, grey)); const fin = flat([[-0.7, 0], [-1.55, 1.0], [-1.95, 1.0], [-1.6, 0]], 0.07, red); fin.rotation.x = -Math.PI / 2 + s * 0.28; fin.position.set(0, 0.2, s * 0.25); g.add(fin); g.add(box(0.06, 0.7, 0.06, dark, 0.9, -0.6, s * 0.35)); const w = cyl(0.17, 0.17, 0.12, dark, 0.9, -0.95, s * 0.35); w.rotation.x = Math.PI / 2; g.add(w); const w2 = w.clone(); w2.position.x = -0.8; g.add(w2); g.add(box(0.06, 0.7, 0.06, dark, -0.8, -0.6, s * 0.35)); }
  shadowAll(g); return g;
}
// carrier deck along x, top surface at y = 0
export function carrier() {
  const g = new THREE.Group(); const hull = std(0x5b6573, { metalness: 0.3 }), deck = std(0x33383f, { roughness: 0.9 }), white = std(0xe8ecef), yellow = std(0xf5c22e);
  g.add(box(30, 0.5, 9, deck, 0, -0.25, 0)); g.add(box(27, 2.6, 7.4, hull, -0.5, -1.8, 0, 0.8)); const bow = cyl(0.1, 3.6, 4, hull, 15.5, -1.8, 0, 4); bow.rotation.z = -Math.PI / 2; bow.scale.x = 0.4; g.add(bow);
  for (let i = -6; i <= 6; i++) g.add(box(1.2, 0.02, 0.14, white, i * 2.2, 0.02, 0)); for (const z of [3.9, -3.9]) g.add(box(29, 0.02, 0.12, yellow, 0, 0.02, z));
  const isl = new THREE.Group(); isl.add(box(4, 2.6, 1.6, hull, 0, 1.3, 0, 0.2)); isl.add(box(3, 1, 1.4, hull, 0.2, 3.1, 0, 0.15)); isl.add(box(3.05, 0.35, 1.45, std(0x10202e, { metalness: 0.6, roughness: 0.1 }), 0.2, 3.2, 0)); isl.add(cyl(0.08, 0.12, 2.6, white, 0, 4.9, 0)); isl.add(box(1.6, 0.1, 0.1, white, 0, 5.4, 0)); isl.position.set(-3, 0, -3.4); g.add(isl);
  shadowAll(g); return g;
}
// hydraulic arresting engine: set(k) pushes the piston into the cylinder, heat(k) glows
export function hydraulic() {
  const g = new THREE.Group(); const steel = std(0x8b96a8, { metalness: 0.75, roughness: 0.3 }), chrome = std(0xe6ebf2, { metalness: 0.9, roughness: 0.12 }), oil = new THREE.MeshPhysicalMaterial({ color: 0xffa21f, transparent: true, opacity: 0.85, roughness: 0.2, emissive: 0xff4a00, emissiveIntensity: 0.1 }), glass = new THREE.MeshPhysicalMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false });
  const tubeG = cyl(1.1, 1.1, 5, glass); tubeG.rotation.z = Math.PI / 2; g.add(tubeG); for (const x of [-2.6, 2.6]) { const c = cyl(1.25, 1.25, 0.35, steel, x, 0, 0); c.rotation.z = Math.PI / 2; g.add(c); }
  const fluid = cyl(1.0, 1.0, 1, oil); fluid.rotation.z = Math.PI / 2; g.add(fluid); const head = cyl(1.06, 1.06, 0.32, steel); head.rotation.z = Math.PI / 2; g.add(head); const rod = cyl(0.28, 0.28, 5.4, chrome); rod.rotation.z = Math.PI / 2; g.add(rod);
  const wheel = new THREE.Group(); const tw = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 12, 32), steel); wheel.add(tw); wheel.add(box(1.0, 0.14, 0.14, steel)); wheel.add(box(0.14, 1.0, 0.14, steel)); g.add(wheel);
  g.set = (k) => { const x = lerp(1.9, -0.9, k); head.position.x = x; rod.position.x = x + 2.8; wheel.position.x = x + 5.6; wheel.rotation.z = -k * 14; const L = x + 2.4; fluid.scale.y = Math.max(0.05, L); fluid.position.x = -2.4 + L / 2; };
  g.heat = (k) => { oil.emissiveIntensity = 0.1 + 1.3 * k; };
  g.set(0); return g;
}
