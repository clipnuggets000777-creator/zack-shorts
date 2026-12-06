// giant horseshoe magnet, cutaway Earth with a hot core, iron props for the "giant magnet" short
import * as THREE from 'three';
import { rng, earth } from './space.js';
import { glowSprite } from './props.js';
import { V, lerp, clamp } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const steel = () => std(0xaab4c4, { metalness: 0.85, roughness: 0.3 });

// horseshoe magnet, opening down, tips at y = 0. g.tipW = half gap
export function magnet(s = 1) {
  const g = new THREE.Group(); const red = std(0xd9262c, { roughness: 0.35, metalness: 0.2 }), tip = std(0xe9edf2, { metalness: 0.9, roughness: 0.2 });
  const R = 1.6, r = 0.55, L = 2.2, T = 0.8;
  const arc = mesh(new THREE.TorusGeometry(R, r, 20, 48, Math.PI), red, 0, L + T, 0); g.add(arc);
  for (const sx of [-1, 1]) { g.add(mesh(new THREE.CylinderGeometry(r, r, L, 24), red, sx * R, T + L / 2, 0)); g.add(mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, T, 24), tip, sx * R, T / 2, 0)); }
  g.tipW = R; g.scale.setScalar(s); return g;
}

// iron nail, tip down, centre at origin
export function nail(s = 1) {
  const g = new THREE.Group(); const m = steel();
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.3, 10), m, 0, 0.1, 0)); g.add(mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 16), m, 0, 0.78, 0)); g.add(mesh(new THREE.ConeGeometry(0.07, 0.3, 10), m, 0, -0.7, 0).rotateZ(Math.PI)); g.scale.setScalar(s); return g;
}

// small cargo ship, bow toward +x
export function ship(s = 1) {
  const g = new THREE.Group(); const sh = new THREE.Shape(); sh.moveTo(-3.4, 0.7); sh.lineTo(-3.4, -0.7); sh.lineTo(2.6, -0.7); sh.lineTo(3.9, 0.7); sh.lineTo(-3.4, 0.7);
  const hullG = new THREE.ExtrudeGeometry(sh, { depth: 2.2, bevelEnabled: false }); hullG.translate(0, 0, -1.1); g.add(mesh(hullG, std(0x2f5f9e, { roughness: 0.6 })));
  g.add(mesh(new THREE.BoxGeometry(6.8, 0.25, 2.25), std(0xb73a2c), 0.15, -0.5, 0)); g.add(mesh(new THREE.BoxGeometry(1.5, 1.3, 1.9), std(0xf2f4f8), -2.3, 1.35, 0)); g.add(mesh(new THREE.BoxGeometry(0.2, 0.35, 2.0), std(0x1d2a3c), -1.9, 1.7, 0)); g.add(mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.9, 12), std(0xe9a42c), -2.5, 2.4, 0));
  const cols = [0xe0553a, 0x3a8fe0, 0xf2b632, 0x4cb26a]; for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.add(mesh(new THREE.BoxGeometry(1.0, 0.7, 0.95), std(cols[(i + j * 2) % 4]), -0.7 + i * 1.15, 1.05, -0.5 + j * 1.0));
  g.scale.setScalar(s); return g;
}

// suspension bridge along x
export function bridge(s = 1) {
  const g = new THREE.Group(); const red = std(0xd8472b, { roughness: 0.4 }), deck = std(0x6c7480);
  g.add(mesh(new THREE.BoxGeometry(14, 0.5, 2.6), deck, 0, 0, 0));
  for (const x of [-3.8, 3.8]) for (const z of [-1.1, 1.1]) g.add(mesh(new THREE.BoxGeometry(0.45, 5.4, 0.45), red, x, 2.7, z));
  for (const x of [-3.8, 3.8]) g.add(mesh(new THREE.BoxGeometry(0.4, 0.4, 2.7), red, x, 4.6, 0));
  for (const z of [-1.1, 1.1]) {
    const pts = [[-7, 0.4], [-5.4, 1.5], [-3.8, 5.4], [-1.9, 2.0], [0, 1.1], [1.9, 2.0], [3.8, 5.4], [5.4, 1.5], [7, 0.4]];
    for (let i = 0; i < pts.length - 1; i++) { const a = V(pts[i][0], pts[i][1], z), b = V(pts[i + 1][0], pts[i + 1][1], z); const l = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6), red); l.castShadow = true; const d = b.clone().sub(a); l.position.copy(a).addScaledVector(d, 0.5); l.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); l.scale.set(0.07, d.length(), 0.07); g.add(l); }
    for (const x of [-1.9, 0, 1.9]) { const y = x === 0 ? 1.1 : 2.0; g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, y, 6), red, x, y / 2, z)); }
  }
  g.scale.setScalar(s); return g;
}

// iron bar that glows when hot. g.heat(k) 0 cold .. 1 white hot
export function ironBar(l = 3, s = 1) {
  const g = new THREE.Group(); const m = std(0xaab4c4, { metalness: 0.85, roughness: 0.3 }); const b = mesh(new THREE.BoxGeometry(l, 0.5, 0.5), m); g.add(b);
  const cold = new THREE.Color(0xaab4c4), red = new THREE.Color(0xff3a10), hot = new THREE.Color(0xff9a3a);
  g.heat = (k) => { const c = k < 0.6 ? cold.clone().lerp(red, k / 0.6) : red.clone().lerp(hot, (k - 0.6) / 0.4); m.color.copy(k > 0 ? c : cold); m.emissive.copy(red).lerp(hot, clamp((k - 0.6) / 0.4)); m.emissiveIntensity = k * 0.9; m.metalness = lerp(0.85, 0.1, k); };
  g.scale.setScalar(s); g.heat(0); return g;
}

// Earth with a quarter cut out. The cut faces toward +z. g.core (hot ball), g.face (cartoon face), g.deep / g.crust (iron flecks), g.pulse(t, k)
export function earthCut(r = 5) {
  const g = new THREE.Group(); const e = earth(r); const map = e.userData.ball.material.map;
  const shell = mesh(new THREE.SphereGeometry(r, 72, 44, 0, Math.PI * 1.5), std(0xffffff, { map, roughness: 0.8 })); shell.castShadow = false; g.add(shell);
  const L = [[1.0, 0x6b4a2a], [0.96, 0xd2551f], [0.56, 0xffa21f]];
  const deckeys = []; const R = rng(21);
  const mkFace = () => {
    const f = new THREE.Group();
    L.forEach(([k, col], i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r * k, 64, Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: col, roughness: 0.8, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -i - 1, polygonOffsetUnits: -1 })); m.position.z = -0.004 * i; f.add(m); });
    const deep = new THREE.Group(), crust = new THREE.Group(); const fm = steel();
    for (let i = 0; i < 46; i++) { const rho = (0.1 + R() * 0.8) * r, a = Math.PI / 2 + R() * Math.PI; const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.05, r * 0.028, r * 0.02), fm); b.position.set(Math.cos(a) * rho, Math.sin(a) * rho, -r * 0.012); b.rotation.z = R() * 6; deep.add(b); }
    for (let i = 0; i < 4; i++) { const rho = r * (0.975 + R() * 0.015), a = Math.PI / 2 + (i + 0.5) / 4 * Math.PI; const b = new THREE.Mesh(new THREE.BoxGeometry(r * 0.035, r * 0.015, r * 0.02), fm); b.position.set(Math.cos(a) * rho, Math.sin(a) * rho, -r * 0.012); b.rotation.z = R() * 6; crust.add(b); }
    f.add(deep, crust); f.deep = deep; f.crust = crust; return f;
  };
  const A = mkFace(), B = mkFace(); B.rotation.y = -Math.PI / 2; g.add(A, B); g.deep = [A.deep, B.deep]; g.crust = [A.crust, B.crust];
  const core = new THREE.Group(); const cm = new THREE.MeshStandardMaterial({ color: 0xffd05a, emissive: 0xff8a1a, emissiveIntensity: 1.6, roughness: 0.4 }); core.add(new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 40, 24), cm));
  const gl = glowSprite(0xffa030, r * 1.8); gl.position.set(-r * 0.08, 0, -r * 0.08); core.add(gl); g.core = core; g.add(core);
  const face = new THREE.Group(); face.rotation.y = -3 * Math.PI / 4; const fr = r * 0.22; const eyeW = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), eyeB = new THREE.MeshBasicMaterial({ color: 0x111111, toneMapped: false });
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.SphereGeometry(fr * 0.2, 16, 12), eyeW); w.position.set(sx * fr * 0.36, fr * 0.2, fr * 0.9); w.scale.z = 0.5; face.add(w); const p = new THREE.Mesh(new THREE.SphereGeometry(fr * 0.1, 12, 10), eyeB); p.position.set(sx * fr * 0.36, fr * 0.2, fr * 0.97); p.scale.z = 0.5; face.add(p); }
  const sm = new THREE.Mesh(new THREE.TorusGeometry(fr * 0.32, fr * 0.04, 8, 20, Math.PI), new THREE.MeshBasicMaterial({ color: 0x4a1a08, toneMapped: false })); sm.position.set(0, -fr * 0.12, fr * 0.93); sm.rotation.z = Math.PI; face.add(sm); face.visible = false; core.add(face); g.face = face;
  g.rotation.y = 3 * Math.PI / 4; g.r = r;
  g.pulse = (t, k = 1) => { core.scale.setScalar(1 + 0.05 * Math.sin(t * 9) * k); cm.emissiveIntensity = 1.2 + 1.2 * k * (0.5 + 0.5 * Math.sin(t * 7)); gl.material.opacity = 0.7 + 0.3 * Math.sin(t * 6); };
  g.pulse(0, 0); return g;
}
