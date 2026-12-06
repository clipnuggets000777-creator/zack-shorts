// giant tortoise, cheetah, running track and passing posts for the "tortoise vs cheetah" short
import * as THREE from 'three';
import { rng } from './space.js';
import { V, lerp } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = mesh(new THREE.SphereGeometry(r, 24, 16), mat, x, y, z); m.scale.set(sx, sy, sz); return m; };
const cap = (r, l, mat, x, y, z) => mesh(new THREE.CapsuleGeometry(r, l, 6, 14), mat, x, y, z);


// painted spots (a canvas map), so the spots sit in the fur instead of floating on it
function spotTex(seed = 5, n = 150, rep = [3, 1]) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#e8b04a'; x.fillRect(0, 0, 1024, 512);
  const R = rng(seed); for (let i = 0; i < n; i++) { const px = R() * 1024, py = R() * 512, r = 6 + R() * 9; const gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(38,22,10,1)'); gr.addColorStop(0.75, 'rgba(38,22,10,0.95)'); gr.addColorStop(1, 'rgba(38,22,10,0)'); x.fillStyle = gr; x.beginPath(); x.ellipse(px, py, r, r * (0.8 + R() * 0.4), R() * 3, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = 4; return t;
}

// tortoise facing +x, feet on y = 0. g.walk(t, f, k), g.sleepy(k)
export function tortoise(s = 1) {
  const g = new THREE.Group(); const skin = std(0x8fa64a, { roughness: 0.7 });
  const geo = new THREE.SphereGeometry(1, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2); const p = geo.attributes.position; const col = new Float32Array(p.count * 3); const c1 = new THREE.Color(0x6e8a2e), c2 = new THREE.Color(0xb7a05a), c3 = new THREE.Color(0x4d6320), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const th = Math.atan2(z, x), ph = Math.acos(Math.min(1, y)); const a = Math.abs(Math.sin(th * 3.5)), b = Math.abs(Math.sin(ph * 5.5 + Math.sin(th * 3.5) * 0.4)); const ridge = Math.min(a, b) < 0.09 ? 1 : 0; tmp.copy(c1).lerp(c2, y * 0.4 + 0.1 * Math.sin(th * 7)).lerp(c3, ridge * 0.85); col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); const shell = mesh(geo, std(0xffffff, { vertexColors: true, roughness: 0.55 }), 0, 0.55, 0); shell.scale.set(1.35, 0.95, 1.05); g.add(shell);
  const belly = mesh(new THREE.CylinderGeometry(1, 1, 0.2, 40), std(0xd9c58a), 0, 0.5, 0); belly.scale.set(1.36, 1, 1.06); g.add(belly);
  const legs = [[0.75, 0.62], [0.75, -0.62], [-0.8, 0.62], [-0.8, -0.62]].map(([x, z], i) => { const pv = new THREE.Group(); pv.position.set(x, 0.58, z); const l = cap(0.2, 0.28, skin, 0, -0.3, 0); pv.add(l); const foot = sph(0.24, skin, 0, -0.52, 0.0, 1.3, 0.55, 1); pv.add(foot); g.add(pv); return pv; });
  const neck = new THREE.Group(); neck.position.set(1.3, 0.75, 0); g.add(neck); const nk = cap(0.22, 0.4, skin, 0.25, 0.1, 0); nk.rotation.z = -1.1; neck.add(nk); const head = new THREE.Group(); head.position.set(0.62, 0.3, 0); neck.add(head); head.add(sph(0.34, skin, 0, 0, 0, 1.2, 1, 1));
  const eyeW = std(0xffffff, { roughness: 0.3 }), eyeB = std(0x111111, { roughness: 0.3 }); const lids = [];
  for (const z of [-0.2, 0.2]) { head.add(sph(0.13, eyeW, 0.2, 0.12, z)); head.add(sph(0.065, eyeB, 0.31, 0.12, z * 1.05)); const lid = sph(0.14, skin, 0.2, 0.12, z, 1, 0.01, 1); head.add(lid); lids.push(lid); }
  const smile = mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 16, Math.PI), std(0x4a3320), 0.38, -0.08, 0); smile.rotation.set(0, Math.PI / 2, Math.PI); head.add(smile);
  const tailM = mesh(new THREE.ConeGeometry(0.16, 0.5, 12), skin, -1.65, 0.5, 0); tailM.rotation.z = Math.PI / 2 + 0.2; g.add(tailM);
  g.walk = (t, f = 2, k = 1) => { legs.forEach((l, i) => { l.rotation.z = Math.sin(t * f * Math.PI + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.45 * k; }); head.rotation.z = Math.sin(t * f * Math.PI * 0.5) * 0.08 * k; neck.rotation.z = Math.sin(t * f * Math.PI) * 0.04 * k; shell.position.y = 0.55 + Math.abs(Math.sin(t * f * Math.PI)) * 0.03 * k; };
  g.sleepy = (k) => lids.forEach(l => { l.scale.y = 0.01 + 0.9 * k; });
  g.head = head; g.scale.setScalar(s); g.walk(0, 2, 0); return g;
}

// cheetah facing +x, feet on y = 0. g.run(t, f, k), g.pant(k)
export function cheetah(s = 1) {
  const g = new THREE.Group(); const fur = std(0xe8b04a, { roughness: 0.75 }), dark = std(0x2a1a0c, { roughness: 0.8 }), belly = std(0xf6e2b0);
  const sp = (rep, seed, n) => std(0xffffff, { roughness: 0.75, map: spotTex(seed, n, rep) }); const mBody = sp([1, 4], 5, 190), mBulge = sp([1, 1], 7, 120), mLeg = sp([1, 2], 9, 70);
  const body = mesh(new THREE.SphereGeometry(1, 48, 28), mBody, 0, 1.15, 0); body.scale.set(0.36, 1.5, 0.36); body.rotation.z = Math.PI / 2; g.add(body); g.add(sph(0.4, mBulge, 0.55, 1.18, 0, 1, 0.95, 0.95)); g.add(sph(0.38, mBulge, -0.55, 1.16, 0, 1, 0.95, 0.95));
  const head = new THREE.Group(); head.position.set(1.12, 1.6, 0); g.add(head); const nk = cap(0.2, 0.35, fur, -0.1, -0.2, 0); nk.rotation.z = -0.5; head.add(nk); head.add(sph(0.3, sp([1, 1], 11, 55), 0.1, 0, 0, 1, 0.95, 0.95)); head.add(sph(0.17, fur, 0.33, -0.08, 0, 1.2, 0.8, 0.85)); head.add(sph(0.055, dark, 0.52, -0.02, 0));
  for (const z of [-0.2, 0.2]) { head.add(sph(0.08, fur, 0.0, 0.27, z * 1.1)); head.add(sph(0.075, std(0xffffff, { roughness: 0.3 }), 0.28, 0.1, z * 0.85)); head.add(sph(0.04, dark, 0.34, 0.1, z * 0.9)); const t = mesh(new THREE.BoxGeometry(0.03, 0.22, 0.03), dark, 0.33, -0.05, z * 0.95); head.add(t); }
  const tongue = sph(0.1, std(0xff6f8a), 0.46, -0.2, 0, 1.4, 0.4, 0.7); head.add(tongue); tongue.visible = false;
  const mkLeg = (x, z) => { const pv = new THREE.Group(); pv.position.set(x, 1.0, z); const up = cap(0.1, 0.4, fur, 0, -0.28, 0); pv.add(up); const kn = new THREE.Group(); kn.position.y = -0.55; pv.add(kn); kn.add(cap(0.075, 0.4, fur, 0, -0.27, 0)); kn.add(sph(0.12, dark, 0.06, -0.55, 0, 1.4, 0.6, 1)); g.add(pv); return { pv, kn }; };
  const legs = [mkLeg(0.62, 0.22), mkLeg(0.62, -0.22), mkLeg(-0.62, 0.24), mkLeg(-0.62, -0.24)];
  const tail = new THREE.Group(); tail.position.set(-0.95, 1.2, 0); g.add(tail); for (let i = 0; i < 6; i++) { const seg = cap(0.07 - i * 0.004, 0.2, i % 2 ? dark : fur, -0.12 * i - 0.08, 0.04 * i * i * 0.35, 0); seg.rotation.z = Math.PI / 2 + 0.2 + i * 0.08; tail.add(seg); }
  g.run = (t, f = 10, k = 1) => { const ph = t * f; const a = [0, 0.5, Math.PI * 0.95, Math.PI * 1.45]; legs.forEach(({ pv, kn }, i) => { const q = Math.sin(ph + a[i]); pv.rotation.z = (i < 2 ? 1.0 : 0.9) * q * k + (i < 2 ? 0 : -0.1) * (1 - k); kn.rotation.z = Math.max(0, -q) * 1.3 * k + 0.2 * (1 - k); }); g.position.y = (g.userData.y0 || 0) + Math.abs(Math.sin(ph * 0.5 + 0.6)) * 0.14 * k; body.rotation.z = Math.PI / 2 + Math.sin(ph) * 0.05 * k; head.rotation.z = Math.sin(ph + 1) * 0.08 * k; tail.rotation.z = Math.sin(ph * 0.5) * 0.25 * k; };
  g.pant = (k) => { tongue.visible = k > 0.02; tongue.scale.set(1.4, 0.4 + 0.5 * k, 0.7); tongue.position.y = -0.2 - 0.1 * k; };
  g.scale.setScalar(s); g.run(0, 10, 0); return g;
}

// lane with edge lines. g.length is the lane length
export function track(scene, len = 80, floor = 0xb8512a) {
  const g = new THREE.Group(); const w = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 });
  const lane = mesh(new THREE.BoxGeometry(len, 0.08, 5), std(floor, { roughness: 0.95 }), 0, 0.0, 0); lane.castShadow = false; g.add(lane);
  for (const z of [-2.45, 2.45]) { const ln = mesh(new THREE.BoxGeometry(len, 0.02, 0.12), w, 0, 0.05, z); ln.castShadow = false; g.add(ln); }
  scene.add(g); return g;
}
export function finish(x = 0) {
  const g = new THREE.Group(); const poleM = std(0xe9edf2); for (const z of [-2.8, 2.8]) g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.2, 10), poleM, 0, 2.1, z));
  const kM = [std(0x151515), std(0xffffff)]; for (let i = 0; i < 24; i++) for (let j = 0; j < 2; j++) g.add(mesh(new THREE.BoxGeometry(0.2, 0.25, 0.22), kM[(i + j) % 2], 0, 4.4 - j * 0.25, -2.8 + 0.2333 * i));
  const line = mesh(new THREE.BoxGeometry(0.4, 0.03, 5), std(0xffffff), 0, 0.06, 0); line.castShadow = false; g.add(line); g.position.x = x; return g;
}
// poles that slide past. update(distance)
export function posts(scene, n = 12, spacing = 4, z = -4, h = 1.6) {
  const a = Array.from({ length: n }, (_, i) => { const m = mesh(new THREE.BoxGeometry(0.22, h, 0.22), std(i % 2 ? 0xffffff : 0xe03a2a)); m.position.z = z; scene.add(m); return m; });
  return (d) => a.forEach((m, i) => { const L = n * spacing; let x = ((i * spacing - d) % L + L) % L - L / 2; m.position.set(x, h / 2, z); });
}
