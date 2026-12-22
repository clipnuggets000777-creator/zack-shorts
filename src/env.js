// Lokasi pulau: langit, tanah, tumbuhan, air, gua, tebing, kapal.
import * as THREE from 'three';
import { mesh, sph, cyl, capsule } from './cast.js';
const mat = (color, rough = 0.95, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
export const rng = (s) => () => (s = (s * 16807 + 11) % 2147483647) / 2147483647;
const SKY = { day: [0x2f7fd8, 0x72b4f0, 0xd6eeff], dusk: [0x2c2b66, 0xb0567a, 0xffb066], night: [0x040a1e, 0x10224a, 0x2c4a7a] };

function tree(r, banana) {
  const g = new THREE.Group(), h = banana ? 1.9 + r() * 0.6 : 2.6 + r() * 1.6;
  g.add(cyl(banana ? 0.1 : 0.13, banana ? 0.15 : 0.22, h, mat(banana ? 0x8a9a52 : 0x5e4630), [0, h / 2, 0]));
  const leaf = mat(banana ? 0x4f9b3e : 0x2f7040, 0.9, { side: THREE.DoubleSide });
  if (banana) for (let i = 0; i < 7; i++) {
    const a = i / 7 * 6.28 + r(), l = new THREE.Group(); l.position.y = h - 0.05; l.rotation.y = a;
    l.add(sph(0.5, leaf, [0.55, 0.18 - (i % 2) * 0.12, 0], [1.35, 0.06, 0.45])); l.rotation.z = 0; g.add(l);
    l.children[0].rotation.z = 0.25 - r() * 0.7;
  } else for (let i = 0; i < 4; i++) g.add(mesh(new THREE.IcosahedronGeometry(0.75 - i * 0.07, 1), leaf, [(r() - 0.5) * 1.1, h + (r() - 0.3) * 0.7, (r() - 0.5) * 0.9], [1.15, 0.85, 1.1]));
  if (banana) g.add(sph(0.16, mat(0xe8c33a), [0.17, h - 0.35, 0.1], [0.7, 1.3, 0.7]));
  return g;
}
export function ship(wreck) {
  const g = new THREE.Group(), hull = mat(0x6a2f22), white = mat(0xe8e2d4);
  g.add(mesh(new THREE.BoxGeometry(3.4, 0.7, 1.1), hull, [0, 0.35, 0]));
  g.add(mesh(new THREE.ConeGeometry(0.62, 1.1, 4), hull, [2.2, 0.35, 0], [0.8, 1, 1], [0, 0, -Math.PI / 2]));
  g.add(mesh(new THREE.BoxGeometry(1.3, 0.6, 0.85), white, [-0.6, 1.0, 0]));
  g.add(cyl(0.06, 0.06, 1.8, mat(0x3a2b1f), [0.8, 1.6, 0]));
  for (let i = 0; i < 4; i++) g.add(sph(0.07, mat(0xffe9a0, 0.4, { emissive: 0xffd060, emissiveIntensity: 3 }), [-1.05 + i * 0.3, 1.05, 0.45]));
  g.add(sph(0.11, mat(0xffffff, 0.4, { emissive: 0xfff2b0, emissiveIntensity: 5 }), [0.8, 2.55, 0]));
  if (wreck) g.rotation.set(0.12, -0.25, -0.2);
  return g;
}

function island(scene) {
  scene.add(cyl(9, 10.5, 0.7, mat(0xe6cf8e), [0, -0.1, 0], [1.35, 1, 1], [0, 0, 0], 64));
  scene.add(cyl(7.6, 8.2, 0.7, mat(0x3f8a3c), [0, 0.15, 0], [1.35, 1, 1], [0, 0, 0], 48));
  const r = rng(77);
  for (let i = 0; i < 170; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 7; const t = tree(r, r() < 0.25); t.position.set(Math.cos(a) * d * 1.35, 0.4, Math.sin(a) * d); t.scale.setScalar(0.55 + r() * 0.25); scene.add(t); }
  for (let i = 0; i < 3; i++) scene.add(mesh(new THREE.ConeGeometry(2.2 - i * 0.4, 2.6 - i * 0.4, 7), mat(0x55705a, 1, { flatShading: true }), [-3 + i * 1.9, 1.4, -2 - (i % 2)]));
}

export function buildEnv(scene, place, time, seed) {
  const r = rng(1000 + seed * 13), night = time === 'night';
  const u = scene.userData.sky.material.uniforms, C = SKY[time];
  u.top.value.set(C[0]); u.mid.value.set(C[1]); u.horizon.value.set(C[2]); u.floorC.value.set(C[2]);
  const key = scene.userData.key;
  if (night) { key.color.set(0x9db8ff); key.intensity = 1.5; } else if (time === 'dusk') { key.color.set(0xffb27a); key.intensity = 2.0; }
  scene.environmentIntensity = night ? 0.35 : time === 'dusk' ? 0.7 : 1;
  scene.traverse(o => { if (o.isHemisphereLight) o.intensity = night ? 0.55 : 0.75; });
  if (night) {
    scene.add(sph(1.6, new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false }), [-16, 17, -52]));
    const pos = []; for (let i = 0; i < 260; i++) { const a = r() * 6.28, h = 0.08 + r() * 0.9; pos.push(Math.cos(a) * 60, h * 45, Math.sin(a) * 60); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })));
  }
  const G = { beach: 0xe2c98a, forest: 0x4c7a3a, banana: 0x6c8f3e, swamp: 0x55603a, cave: 0x6b5d52, cliff: 0x8f8a74, village: 0x9a8768, arena: 0x8aa854, studio: night ? 0x2b3350 : 0x9fb4cc, sea: 0x1c5f8c, island: 0x1f6f9e };
  const floor = mesh(new THREE.PlaneGeometry(260, 260), mat(night ? new THREE.Color(G[place]).multiplyScalar(0.6) : G[place], place === 'sea' || place === 'island' ? 0.25 : 1), [0, -0.02, 0], [1, 1, 1], [-Math.PI / 2, 0, 0]);
  floor.castShadow = false; scene.add(floor);
  const put = (o, x, z, s = 1, y = 0) => { o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); return o; };
  const scatter = (n, make, zMin, zMax, xHalf, clear = 0) => { for (let i = 0; i < n; i++) { let x = (r() - 0.5) * 2 * xHalf; const z = zMin + r() * (zMax - zMin); if (Math.abs(x) < clear && z > -4) x += Math.sign(x || 1) * clear; put(make(i), x, z, 0.85 + r() * 0.4); } };
  const tuft = () => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) g.add(mesh(new THREE.ConeGeometry(0.03, 0.25 + r() * 0.2, 4), mat(0x4f8a35), [(r() - 0.5) * 0.2, 0.12, (r() - 0.5) * 0.2], [1, 1, 1], [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5])); return g; };
  const rock = () => mesh(new THREE.DodecahedronGeometry(0.25 + r() * 0.3, 0), mat(0x777169, 1, { flatShading: true }), [0, 0.1, 0]);
  const fog = (near, far) => { scene.fog = new THREE.Fog(C[2], near, far); };
  if (place === 'forest') { scatter(70, () => tree(r, false), -30, -5, 24); scatter(60, tuft, -6, 2, 9, 1); scatter(6, rock, -6, -2, 8, 3); fog(14, 48); }
  if (place === 'banana') { scatter(46, () => tree(r, true), -18, -3.2, 14); scatter(20, () => tree(r, false), -34, -18, 26); scatter(50, tuft, -4, 2, 8, 1); fog(16, 50); }
  if (place === 'swamp') { const w = mesh(new THREE.CircleGeometry(9, 48), mat(night ? 0x14261f : 0x3d5138, 0.12, { transparent: true, opacity: 0.9 }), [0, 0.04, -2], [1.6, 1, 1], [-Math.PI / 2, 0, 0]); scene.add(w); scatter(30, () => tree(r, false), -30, -10, 24); scatter(70, tuft, -9, 3, 10, 3.5); fog(10, 40); }
  if (place === 'beach') { const w = mesh(new THREE.PlaneGeometry(200, 60), mat(night ? 0x0d2d4d : 0x2596c4, 0.15), [0, 0.01, -37], [1, 1, 1], [-Math.PI / 2, 0, 0]); scene.add(w); scene.add(mesh(new THREE.BoxGeometry(200, 0.04, 0.5), mat(0xf4fbff), [0, 0.02, -7])); scatter(14, rock, -6, -2, 12, 4); for (const x of [-9, -7, 8, 10]) put(tree(r, true), x, -3 - r() * 2, 1.3); }
  if (place === 'sea') { for (let i = 0; i < 150; i++) scene.add(sph(0.5, mat(night ? 0x1d4a70 : 0x3b8fbd, 0.2), [(r() - 0.5) * 50, -0.1, -r() * 40 + 5], [1 + r() * 2, 0.18 + r() * 0.12, 0.5])); }
  if (place === 'island') { island(scene); fog(45, 120); }
  if (place === 'cave') {
    const rk = () => mat(0x5a4c46, 1, { flatShading: true });
    for (let i = 0; i < 90; i++) { const a = r() * Math.PI, d = 5.2 + r() * 1.5; put(mesh(new THREE.DodecahedronGeometry(0.9 + r() * 0.9, 0), rk()), Math.cos(a) * d * 1.3, -2.8 - r() * 2.2, 1, Math.sin(a) * d * 0.8); }
    scene.add(mesh(new THREE.PlaneGeometry(40, 20), mat(0x2a211f), [0, 8, -6.5]));
    for (let i = 0; i < 40; i++) put(mesh(new THREE.OctahedronGeometry(0.1 + r() * 0.22), mat(0xf2f6ff, 0.25, { emissive: 0x8fa8c8, emissiveIntensity: 0.35, flatShading: true })), (r() < 0.5 ? -1 : 1) * (2 + r() * 3.5), -2.5 + r() * 3, 1, 0.1);
    const pl = new THREE.PointLight(0xffc88a, 14, 14, 1.6); pl.position.set(1.5, 3, 2); scene.add(pl);
    u.top.value.set(0x140e0d); u.mid.value.set(0x241a17); u.horizon.value.set(0x33241e);
  }
  if (place === 'cliff') { scatter(30, rock, -7, -2.5, 12); const w = mesh(new THREE.PlaneGeometry(200, 100), mat(night ? 0x0d2d4d : 0x2580b4, 0.2), [0, 0.0, -60], [1, 1, 1], [-Math.PI / 2, 0, 0]); scene.add(w); for (let i = 0; i < 16; i++) put(mesh(new THREE.DodecahedronGeometry(0.8 + r(), 0), mat(0x7c7462, 1, { flatShading: true })), -14 + i * 1.9, -9.5, 1, 0); scatter(40, tuft, -5, 2, 9, 1.5); }
  if (place === 'village') {
    const house = () => { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(2.2, 1.6, 1.6), mat(0x9a7652), [0, 0.95, 0])); g.add(mesh(new THREE.ConeGeometry(1.9, 1.1, 4), mat(0x6e3a2a), [0, 2.3, 0], [1, 1, 0.8], [0, Math.PI / 4, 0])); g.add(mesh(new THREE.BoxGeometry(0.45, 0.9, 0.05), mat(0x3a281c), [0, 0.6, 0.82])); g.add(mesh(new THREE.BoxGeometry(0.4, 0.35, 0.05), mat(0xffd978, 0.5, { emissive: 0xffb830, emissiveIntensity: night ? 1.6 : 0 }), [0.65, 1.05, 0.82])); return g; };
    for (const [x, z] of [[-7, -7], [-3, -9], [2.5, -8], [7, -6.5], [-10, -3], [11, -3]]) put(house(), x, z);
    scatter(16, () => tree(r, r() < 0.5), -22, -12, 20); fog(16, 48);
  }
  if (place === 'arena') { scatter(50, () => tree(r, r() < 0.3), -28, -9, 24); scatter(40, tuft, -7, 3, 11, 6); fog(18, 55); }
}
