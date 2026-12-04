// props and worlds for the "steel helmet vs marble-sized meteor" short
import * as THREE from 'three';
import { materials } from './materials.js';
import { glowSprite } from './props.js';
import { V } from './anim.js';

export function rng(seed) { let s = seed * 9973 + 17; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const sm = (o) => { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };

// steel helmet, origin at the centre of the brim; sits at y = 0.142 on a head
export function helmet({ hole = false } = {}) {
  const M = materials();
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x8b9382, metalness: 0.9, roughness: 0.38, map: M.steel.map, roughnessMap: M.steel.roughnessMap, clearcoat: 0.3, side: THREE.DoubleSide });
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.128, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), mat); dome.scale.set(1, 1.08, 1.1); g.add(dome);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.131, 0.009, 12, 72), mat); lip.rotation.x = Math.PI / 2; lip.scale.set(1, 1.1, 1); g.add(lip);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.124, 0.004, 8, 72), M.leather); band.rotation.x = Math.PI / 2; band.position.y = 0.035; band.scale.set(1, 1.1, 1); g.add(band);
  if (hole) {
    const d = V(0.25, 0.75, 0.62).normalize(); const p = V(d.x * 0.128, d.y * 0.138, d.z * 0.141);
    const h = new THREE.Mesh(new THREE.CircleGeometry(0.022, 14), new THREE.MeshBasicMaterial({ color: 0x050505 })); h.position.copy(p).multiplyScalar(1.025); h.quaternion.setFromUnitVectors(V(0, 0, 1), d); g.add(h);
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0055, 8, 12), new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff5a10, emissiveIntensity: 2.5 })); r.position.copy(h.position); r.quaternion.copy(h.quaternion); g.add(r); g.userData.rim = r;
  }
  return sm(g);
}

// lumpy space rock, radius r
export function rock(r = 0.1, seed = 3, { hot = false } = {}) {
  const geo = new THREE.IcosahedronGeometry(r, 5); const p = geo.attributes.position; const R = rng(seed);
  const dirs = Array.from({ length: 14 }, () => [V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(), (R() - 0.45) * 0.34]);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(); let k = 1; for (const [d, a] of dirs) k += a * Math.max(0, n.dot(d)) ** 6; k += 0.035 * Math.sin(n.x * 17 + n.y * 11) * Math.sin(n.z * 19); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6a5a4e, roughness: 0.85, metalness: 0.2, flatShading: true, emissive: hot ? 0xff4a0a : 0x000000, emissiveIntensity: hot ? 0.8 : 0 }));
  m.castShadow = true; return m;
}

// fiery tail pointing along -dir
export function tail(n = 26, size = 0.5, len = 3, dir = V(1, 0, 0), colors = [0xfff2c0, 0xffa030, 0xe0441a]) {
  const g = new THREE.Group(); const d = dir.clone().normalize(); const a = [];
  for (let i = 0; i < n; i++) { const k = i / n; const s = glowSprite(colors[Math.min(colors.length - 1, Math.floor(k * colors.length))], 1); g.add(s); a.push({ s, k }); }
  g.update = (t, amp = 1) => a.forEach(({ s, k }, i) => { const f = 1 + 0.18 * Math.sin(t * 31 + i * 2.7); s.position.copy(d).multiplyScalar(-k * len); s.position.y += Math.sin(t * 23 + i * 1.9) * 0.05 * size * k; s.scale.setScalar(Math.max(0.001, size * (1 - 0.75 * k) * f * amp)); s.material.opacity = (1 - k) * 0.9 * Math.min(1, amp); });
  g.update(0); return g;
}

export function stars(n = 700, seed = 5, size = 0.35) {
  const R = rng(seed); const pos = [];
  for (let i = 0; i < n; i++) { const v = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize().multiplyScalar(70); pos.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size, sizeAttenuation: true, toneMapped: false })); m.frustumCulled = false; return m;
}

export function noGround(scene) { scene.children.filter(o => o.material?.isShadowMaterial).forEach(o => { o.visible = false; }); }
export function setSky(scene, top, mid, horizon, floorC = horizon) {
  const u = scene.userData.sky.material.uniforms; u.top.value.set(top); u.mid.value.set(mid); u.horizon.value.set(horizon); u.floorC.value.set(floorC);
}
export function spaceSky(scene) { noGround(scene); setSky(scene, 0x01020a, 0x030718, 0x070d22, 0x01020a); scene.add(stars()); scene.environmentIntensity = 0.45; scene.children.filter(o => o.isHemisphereLight).forEach(h => { h.intensity = 0.28; }); }

function earthTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); const R = rng(11);
  x.fillStyle = '#1a5fb4'; x.fillRect(0, 0, 1024, 512);
  const blob = (cx, cy, r, col, n) => { x.fillStyle = col; for (let i = 0; i < n; i++) { x.beginPath(); x.ellipse(cx + (R() - 0.5) * r * 2, cy + (R() - 0.5) * r * 1.3, r * (0.15 + R() * 0.3), r * (0.1 + R() * 0.22), R() * 3, 0, 7); x.fill(); } };
  for (let i = 0; i < 16; i++) { const cx = R() * 1024, cy = 90 + R() * 330, r = 30 + R() * 70; blob(cx, cy, r, '#3f9a4c', 26); blob(cx, cy, r * 0.5, '#b09a5c', 8); }
  x.globalAlpha = 0.5; for (let i = 0; i < 60; i++) blob(R() * 1024, R() * 512, 14 + R() * 40, '#ffffff', 8);
  x.globalAlpha = 1; x.fillStyle = '#eef6ff'; x.fillRect(0, 0, 1024, 26); x.fillRect(0, 486, 1024, 26);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function earth(r = 3) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), new THREE.MeshStandardMaterial({ map: earthTexture(), roughness: 0.8 })); g.add(m); g.userData.ball = m;
  const atm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.07, 96, 64), new THREE.ShaderMaterial({
    uniforms: { amp: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); n = normalize(normalMatrix*normal); v = -mv.xyz; gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform float amp; varying vec3 n; varying vec3 v; void main(){ float f = dot(normalize(n), normalize(v)); float a = pow(1.0 - f, 2.2) * smoothstep(0.0, 0.34, f) * 3.2; gl_FragColor = vec4(vec3(0.3,0.68,1.0)*a*amp, 1.0); }',
  })); g.add(atm); g.userData.atm = atm;
  return g;
}

function groundMat(color) { return new THREE.MeshStandardMaterial({ color, roughness: 1 }); }
export function field(scene, color = 0x6fae4f) {
  const g = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), groundMat(color)); g.rotation.x = -Math.PI / 2; g.position.y = -0.006; g.receiveShadow = true; scene.add(g);
  const R = rng(4); const tuft = groundMat(0x4f8f3a); const hill = new THREE.MeshStandardMaterial({ color: 0x5b9a6d, roughness: 1, flatShading: true });
  for (let i = 0; i < 160; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 5), tuft); c.position.set((R() - 0.5) * 16, 0.05, (R() - 0.5) * 16 - 3); c.rotation.z = (R() - 0.5) * 0.5; scene.add(c); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const h = new THREE.Mesh(new THREE.ConeGeometry(9 + R() * 6, 3 + R() * 4, 9), hill); h.position.set(Math.cos(a) * 42, 1, Math.sin(a) * 42); scene.add(h); }
}
export function moonGround(scene) {
  const geo = new THREE.PlaneGeometry(90, 90, 180, 180); const p = geo.attributes.position; const R = rng(8);
  const cr = Array.from({ length: 70 }, () => [(R() - 0.5) * 50, (R() - 0.5) * 50, 0.4 + R() * R() * 3]);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); let h = 0.03 * Math.sin(x * 2.1) * Math.cos(y * 1.7); for (const [cx, cy, r] of cr) { const d = Math.hypot(x - cx, y - cy) / r; if (d < 1.5 && Math.hypot(cx, cy) > 3) h += r * 0.14 * (Math.exp(-((d - 1) ** 2) * 18) - 0.7 * Math.max(0, 1 - d * d)); } p.setZ(i, h - 0.03); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, groundMat(0x9a9a9e)); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
  for (let i = 0; i < 60; i++) { const s = rock(0.03 + R() * R() * 0.2, i + 40); s.material.color.set(0x86868a); const x = (R() - 0.5) * 18, z = (R() - 0.5) * 18 - 4; if (Math.hypot(x, z) < 1.6) continue; s.position.set(x, 0.02, z); scene.add(s); }
}

// test-lab aluminium plate (faces +x) with a ragged hole that opens with set(k)
export function plate() {
  const g = new THREE.Group();
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xd5dae0, metalness: 1, roughness: 0.32, map: materials().steel.map, side: THREE.DoubleSide });
  const make = (hr) => { const s = new THREE.Shape(); s.moveTo(-0.5, -0.5); s.lineTo(0.5, -0.5); s.lineTo(0.5, 0.5); s.lineTo(-0.5, 0.5); s.closePath();
    if (hr > 0) { const h = new THREE.Path(); for (let i = 0; i <= 18; i++) { const a = -i / 18 * Math.PI * 2; const r = hr * (i % 2 ? 0.74 : 1.12); const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.8; i ? h.lineTo(x, y) : h.moveTo(x, y); } s.holes.push(h); }
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: false }), alu); m.position.z = -0.008; m.castShadow = true; return m; };
  const whole = make(0), holed = make(0.14); g.add(whole, holed);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.012, 8, 18), new THREE.MeshStandardMaterial({ color: 0xffb060, emissive: 0xff5a10, emissiveIntensity: 2 })); rim.scale.y = 0.8; g.add(rim);
  const frame = groundMat(0x2f343c);
  for (const [w, h, x, y] of [[1.16, 0.08, 0, 0.54], [1.16, 0.08, 0, -0.54], [0.08, 1.16, 0.54, 0], [0.08, 1.16, -0.54, 0], [0.12, 0.8, -0.4, -0.98], [0.12, 0.8, 0.4, -0.98]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.09), frame); b.position.set(x, y, 0); g.add(b); }
  g.set = (on, glow = 1) => { whole.visible = !on; holed.visible = on; rim.visible = on; rim.material.emissiveIntensity = 2.5 * glow; };
  g.set(false); return g;
}

export function lab(scene) {
  setSky(scene, 0x0d1420, 0x172335, 0x24354d, 0x0c1119); scene.environmentIntensity = 0.8;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), groundMat(0x39424f)); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; scene.add(f);
  const grid = new THREE.GridHelper(40, 40, 0x5d6d82, 0x4a586b); grid.position.y = 0.003; scene.add(grid);
  const wall = groundMat(0x2b3544), lamp = new THREE.MeshBasicMaterial({ color: 0x9fd6ff, toneMapped: false });
  for (let i = -4; i <= 4; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.9, 6, 0.3), wall); w.position.set(i * 2, 3, -5); scene.add(w); const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.2, 0.06), lamp); l.position.set(i * 2 + 1, 2.4, -4.8); scene.add(l); }
}

// speed gauge drawn on a canvas, set(kmh)
export function gauge() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false }));
  s.renderOrder = 20;
  s.set = (v) => { x.clearRect(0, 0, 512, 512); x.fillStyle = 'rgba(12,22,38,0.86)'; x.beginPath(); x.arc(256, 256, 246, 0, 7); x.fill(); x.lineWidth = 30; x.strokeStyle = '#ffffff33'; x.beginPath(); x.arc(256, 256, 196, 2.36, 7.07); x.stroke(); x.strokeStyle = '#ffb020'; x.beginPath(); x.arc(256, 256, 196, 2.36, 2.36 + 4.71 * Math.min(1, v / 400) + 0.001); x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 150px Cap, sans-serif'; x.fillText(Math.round(v), 256, 292); x.font = '700 54px Cap, sans-serif'; x.fillText('km/jam', 256, 376); tex.needsUpdate = true; };
  s.set(0); return s;
}

// flat text label
export function label(text, h = 0.3, color = '#ffffff') {
  const c = document.createElement('canvas'); c.width = 768; c.height = 192; const x = c.getContext('2d');
  x.font = '700 120px Cap, sans-serif'; const fs = Math.min(120, 120 * 720 / x.measureText(text).width); x.font = `700 ${fs}px Cap, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = 'rgba(0,0,0,0.65)'; x.strokeText(text, 384, 100); x.fillStyle = color; x.fillText(text, 384, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, toneMapped: false })); s.scale.set(h * 4, h, 1); s.renderOrder = 20; return s;
}
