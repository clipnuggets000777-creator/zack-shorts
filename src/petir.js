// lightning bolt, storm cloud, phones, battery, meter and house for the "one lightning bolt vs millions of phones" short
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { rng } from './space.js';
import { glowSprite } from './props.js';
import { V, lerp, clamp } from './anim.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const rbox = (w, h, d, mat, x, y, z, r = 0.08) => mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat, x, y, z);

// zig-zag lightning from (0,h,0) down to (0,0,0). g.set(t, k): redraw (flickers), k = brightness 0..1
export function bolt(h = 20, width = 0.18) {
  const g = new THREE.Group(); const mat = new THREE.MeshBasicMaterial({ color: 0xe8f0ff, toneMapped: false, transparent: true }); const N = 40; const segs = Array.from({ length: N }, () => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat); m.frustumCulled = false; g.add(m); return m; });
  const glowTop = glowSprite(0x9ec4ff, h * 0.5), glowBot = glowSprite(0xcfe0ff, h * 0.4); g.add(glowTop, glowBot);
  g.set = (t, k = 1) => {
    const R = rng(Math.floor(t * 14) + 3); let n = 0; const pts = [V(0, h, 0)]; const steps = 14; for (let i = 1; i <= steps; i++) pts.push(V((R() - 0.5) * h * 0.14 * (i < steps ? 1 : 0), h - i * h / steps, (R() - 0.5) * 0.4));
    for (let i = 0; i < steps; i++) { const a = pts[i], b = pts[i + 1]; const m = segs[n++]; const d = b.clone().sub(a); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); m.scale.set(width * 2.2, d.length() * 1.05, width * 2.2); m.visible = true; }
    for (let b = 0; b < 3 && n < N - 6; b++) { let p = pts[3 + b * 3].clone(); let dir = (b % 2 ? 1 : -1); for (let i = 0; i < 4 && n < N; i++) { const q = p.clone().add(V(dir * (0.5 + R() * 0.9) * h * 0.05, -(h * 0.045 + R() * h * 0.03), 0)); const m = segs[n++]; const d = q.clone().sub(p); m.position.copy(p).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); m.scale.set(width, d.length() * 1.05, width); m.visible = true; p = q; } }
    for (; n < N; n++) segs[n].visible = false; mat.opacity = k; glowTop.position.y = h; glowBot.position.y = 0.3; glowTop.material.opacity = k; glowBot.material.opacity = k; g.visible = k > 0.01;
  };
  g.set(0, 1); return g;
}

// dark storm cloud. g.flash(k) lights it up
export function storm(w = 14, seed = 5) {
  const g = new THREE.Group(); const mat = std(0x4a5068, { roughness: 1, emissive: 0x8fa8ff, emissiveIntensity: 0 }); const R = rng(seed);
  for (let i = 0; i < 26; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat); s.position.set((R() - 0.5) * w, (R() - 0.3) * 1.6, (R() - 0.5) * w * 0.5); const r = 1.6 + R() * 2.0; s.scale.set(r * 1.3, r * 0.85, r); g.add(s); }
  g.flash = (k) => { mat.emissiveIntensity = k * 1.2; }; return g;
}

// smartphone standing upright facing +z, bottom on y = 0. g.set(k) charge 0..1 (screen colour), g.burn(k) 0..1
export function phone(s = 1) {
  const g = new THREE.Group(); const body = std(0x1a1d24, { roughness: 0.35, metalness: 0.4 }); const scr = new THREE.MeshBasicMaterial({ color: 0x1e6b3a, toneMapped: false });
  g.add(rbox(1.3, 2.6, 0.18, body, 0, 1.3, 0, 0.16)); const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.3), scr); sc.position.set(0, 1.3, 0.1); g.add(sc);
  const bat = new THREE.Group(); bat.position.set(0, 1.3, 0.11); g.add(bat); const outl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.0), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); bat.add(outl); const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.88), new THREE.MeshBasicMaterial({ color: 0x0f1a14, toneMapped: false })); inner.position.z = 0.002; bat.add(inner); const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.88), new THREE.MeshBasicMaterial({ color: 0x4cff7a, toneMapped: false })); fill.position.z = 0.004; bat.add(fill); const nub = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })); nub.position.set(0, 0.55, 0); bat.add(nub);
  g.set = (k) => { k = clamp(k); fill.scale.y = Math.max(0.001, k); fill.position.y = -0.44 + 0.44 * k; fill.material.color.set(k < 0.25 ? 0xff4a3a : 0x4cff7a); scr.color.set(0x1e6b3a); };
  g.burn = (k) => { const c = new THREE.Color(0x1a1d24).lerp(new THREE.Color(0x050505), k); body.color.copy(c); scr.color.set(0x1e6b3a).lerp(new THREE.Color(0x050505), k); bat.visible = k < 0.5; };
  g.scale.setScalar(s); g.set(0.5); return g;
}

// field of rows x cols phones lying on the ground (screens up). f.update(litFraction, t, burn)
export function phoneField(rows = 14, cols = 16, sp = 1.2) {
  const g = new THREE.Group(); const n = rows * cols; const bodyG = new RoundedBoxGeometry(0.55, 0.08, 1.0, 2, 0.04); const body = new THREE.InstancedMesh(bodyG, std(0x1a1d24, { roughness: 0.4 }), n); const scrG = new THREE.PlaneGeometry(0.46, 0.9); scrG.rotateX(-Math.PI / 2); const scr = new THREE.InstancedMesh(scrG, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), n);
  const o = new THREE.Object3D(); const R = rng(8); const order = Array.from({ length: n }, (_, i) => i).sort(() => R() - 0.5); const rank = new Array(n); order.forEach((id, r) => { rank[id] = r; });
  for (let i = 0; i < n; i++) { const r = Math.floor(i / cols), c = i % cols; o.position.set((c - (cols - 1) / 2) * sp, 0.05, (r - (rows - 1) / 2) * sp * 1.25); o.updateMatrix(); body.setMatrixAt(i, o.matrix); o.position.y = 0.1; o.updateMatrix(); scr.setMatrixAt(i, o.matrix); }
  g.add(body, scr); const col = new THREE.Color(); const dark = new THREE.Color(0x0e1a14), green = new THREE.Color(0x4cff7a), burnt = new THREE.Color(0x070707);
  g.update = (lit, t, burn = 0) => { for (let i = 0; i < n; i++) { const on = rank[i] / n < lit; col.copy(dark); if (on) col.copy(green).multiplyScalar(0.75 + 0.25 * Math.sin(t * 6 + rank[i])); if (burn > 0) col.lerp(burnt, clamp(burn * 1.4 - rank[i] / n * 0.4)); scr.setColorAt(i, col); } scr.instanceColor.needsUpdate = true; };
  g.n = n; g.update(0, 0, 0); return g;
}

// round dial meter facing +z. g.set(k) 0..1
export function meter(r = 2, color = 0xff9a2a) {
  const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(r, r, 0.4, 48), std(0xe9edf2, { roughness: 0.4 }), 0, 0, 0)).children[0].rotation.x = Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CircleGeometry(r * 0.9, 48), new THREE.MeshBasicMaterial({ color: 0x14202e, toneMapped: false })); face.position.z = 0.21; g.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.06, 10, 48), std(0x222833)); rim.position.z = 0.1; g.add(rim);
  const tk = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }); for (let i = 0; i <= 10; i++) { const a = -2.3 + i * 0.46; const t = new THREE.Mesh(new THREE.BoxGeometry(r * 0.04, r * (i % 5 ? 0.1 : 0.18), 0.02), tk); t.position.set(Math.sin(a) * r * 0.78, Math.cos(a) * r * 0.78, 0.23); t.rotation.z = -a; g.add(t); }
  const needle = new THREE.Group(); needle.position.z = 0.26; g.add(needle); const nd = new THREE.Mesh(new THREE.BoxGeometry(r * 0.07, r * 0.8, 0.03), new THREE.MeshBasicMaterial({ color, toneMapped: false })); nd.position.y = r * 0.36; needle.add(nd); const hub = new THREE.Mesh(new THREE.SphereGeometry(r * 0.1, 14, 10), std(0xe9edf2)); hub.position.z = 0.28; g.add(hub);
  g.set = (k) => { needle.rotation.z = lerp(2.3, -2.3, clamp(k)); }; g.set(0); return g;
}

// simple house with glowing windows. g.lights(k) 0..1
export function house(s = 1) {
  const g = new THREE.Group(); g.add(rbox(6, 3.4, 4.6, std(0xf1e3c4), 0, 1.7, 0, 0.1)); const roof = mesh(new THREE.ConeGeometry(4.6, 2.2, 4), std(0xb9503a), 0, 4.5, 0); roof.rotation.y = Math.PI / 4; roof.scale.set(1.12, 1, 0.8); g.add(roof); g.add(rbox(1.0, 2.0, 0.12, std(0x7a4a2a), 0, 1.0, 2.34, 0.04));
  const win = new THREE.MeshBasicMaterial({ color: 0x3a3f4a, toneMapped: false }); const ws = [[-1.9, 2.0], [1.9, 2.0]].map(([x, y]) => { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.1), win); w.position.set(x, y, 2.32); g.add(w); return w; });
  g.lights = (k) => { win.color.set(0x3a3f4a).lerp(new THREE.Color(0xffe27a), clamp(k)); }; g.scale.setScalar(s); g.lights(0); return g;
}

// wall socket facing +z
export function socket(s = 1) {
  const g = new THREE.Group(); g.add(rbox(3.2, 3.2, 0.3, std(0xf4f4f4, { roughness: 0.4 }), 0, 0, 0, 0.15)); for (const x of [-0.55, 0.55]) g.add(rbox(0.18, 0.8, 0.12, std(0x15171c), x, 0, 0.17, 0.03)); g.scale.setScalar(s); return g;
}
