// Efek benturan: goresan cakar, percikan, serpihan, debu, dan pohon pisang yang patah.
import * as THREE from 'three';
import { mesh, sph, cyl } from './cast.js';
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
const flat = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
const clamp = (x) => Math.min(1, Math.max(0, x));
const rnd = (i) => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };

export function impactFx(scene) {
  const list = [];
  return {
    add(t, target, act) {
      const g = new THREE.Group(); g.visible = false; scene.add(g);
      const claw = act === 'attack', m = flat(claw ? 0xfff2c0 : 0xffffff), red = flat(0xff3b30);
      if (claw) for (let i = -1; i <= 1; i++) { const a = mesh(new THREE.TorusGeometry(0.42, 0.028 - Math.abs(i) * 0.006, 6, 24, 1.5), i ? m : red, [i * 0.11, -i * 0.05, 0], [1, 1, 1], [0, 0, 0.5]); a.renderOrder = 15; a.castShadow = false; g.add(a); }
      const sparks = []; for (let i = 0; i < 14; i++) { const s = sph(0.03, i % 3 ? m : red, [0, 0, 0], [1, 1, 1], 8); s.renderOrder = 15; s.castShadow = false; g.add(s); sparks.push(s); }
      list.push({ t, target, g, sparks, m, red });
    },
    update(t) {
      for (const h of list) {
        const u = t - h.t; h.g.visible = u >= -0.04 && u < 0.34; if (!h.g.visible) continue;
        const p = h.target.c.root.position; h.g.position.set(p.x, p.y + 1.35, p.z + 0.3);
        const k = clamp((u + 0.04) / 0.34); h.g.scale.setScalar(0.8 + k * 0.5); h.m.opacity = h.red.opacity = 1 - k * k;
        h.sparks.forEach((s, i) => { const a = rnd(i) * 6.28, r = 0.15 + k * (0.5 + rnd(i + 5) * 0.5); s.position.set(Math.cos(a) * r, Math.sin(a) * r - k * k * 0.4, 0.05); s.scale.setScalar(1 - k * 0.8); });
      }
    },
    shake: (t) => list.reduce((m, h) => Math.max(m, t >= h.t && t < h.t + 0.25 ? 0.035 * (1 - (t - h.t) / 0.25) : 0), 0),
  };
}

export function bananaTree(seed) {
  const trunk = mat(0x93a84e), leaf = mat(0x4f9b3e, { side: THREE.DoubleSide }), core = mat(0xe9e2b0);
  const g = new THREE.Group(), top = new THREE.Group();
  g.add(cyl(0.15, 0.18, 0.5, trunk, [0, 0.25, 0]));
  top.position.y = 0.5; g.add(top);
  top.add(cyl(0.12, 0.15, 1.35, trunk, [0, 0.68, 0]));
  for (let i = 0; i < 7; i++) { const l = new THREE.Group(); l.position.y = 1.35; l.rotation.y = i / 7 * 6.28 + seed; const b = sph(0.42, leaf, [0.44, 0.1, 0], [1.3, 0.06, 0.45]); b.rotation.z = 0.35 - rnd(seed * 7 + i) * 0.7; l.add(b); top.add(l); }
  top.add(sph(0.14, mat(0xe8c33a), [0.16, 1.05, 0.1], [0.7, 1.3, 0.7]));
  const jag = new THREE.Group(); for (let i = 0; i < 8; i++) jag.add(mesh(new THREE.ConeGeometry(0.035, 0.16, 5), core, [Math.cos(i * 0.8) * 0.1, 0.55, Math.sin(i * 0.8) * 0.1])); g.add(jag);
  return { g, top, jag };
}
// hits = null: pohon sudah patah
export function orchard(scene, hits) {
  const spots = hits || [-3.4, -2, -0.4, 1.2, 2.6, 4].map((x, i) => ({ t: -9, x, z: [0.6, -1.9, -0.9, 0.9, -1.7, -0.5][i] }));
  const parts = [];
  const trees = spots.map((h, i) => {
    const t = bananaTree(i + 1); t.g.position.set(h.x, 0, h.z); t.g.scale.setScalar(1.3); scene.add(t.g);
    const chips = []; if (hits) for (let k = 0; k < 26; k++) { const kind = k % 3, c = kind === 0 ? mesh(new THREE.BoxGeometry(0.14, 0.03, 0.05), mat(0xe9e2b0)) : kind === 1 ? sph(0.1, mat(0x4f9b3e), [0, 0, 0], [1.4, 0.08, 0.7], 8) : sph(0.13, new THREE.MeshStandardMaterial({ color: 0xc9b98a, transparent: true, opacity: 0.65, roughness: 1 }), [0, 0, 0], [1, 0.8, 1], 10); c.visible = false; scene.add(c); chips.push({ c, kind, k: i * 31 + k }); }
    parts.push(chips); return { ...t, h, i };
  });
  return {
    update(t) {
      trees.forEach(({ top, jag, h, i }) => {
        const u = t - h.t, f = clamp(u / 0.6), bounce = u > 0.6 ? Math.max(0, Math.sin((u - 0.6) * 14)) * Math.exp(-(u - 0.6) * 7) * 0.14 : 0;
        jag.visible = u >= 0;
        const ang = u < 0 ? 0 : 1.55 * f * f - bounce;
        top.rotation.z = -ang; top.rotation.x = (i % 2 ? 0.25 : -0.25) * f;
        top.position.set(u > 0 ? f * 0.45 : 0, 0.5 - f * f * 0.34, 0);
        for (const { c, kind, k } of parts[i] || []) {
          const life = kind === 2 ? 0.8 : 1.2; c.visible = u >= 0 && u < life; if (!c.visible) continue;
          const vx = 0.4 + rnd(k) * 2.2, vy = 0.8 + rnd(k + 1) * 2.4, vz = (rnd(k + 2) - 0.5) * 2.4;
          if (kind === 2) { c.position.set(h.x + (rnd(k) - 0.4) * 1.6 * u, 0.1 + u * 0.5 * rnd(k + 1), h.z + vz * u * 0.4); c.scale.setScalar(0.6 + u * 2.4); c.material.opacity = 0.65 * (1 - u / life); }
          else { c.position.set(h.x + vx * u, Math.max(0.04, (kind ? 1.6 : 0.55) + vy * u - 4.9 * u * u), h.z + vz * u); c.rotation.set(u * 9 * rnd(k + 3), u * 7, u * 8 * rnd(k + 4)); }
        }
      });
    },
    shake: (t) => hits ? hits.reduce((m, h) => Math.max(m, t >= h.t && t < h.t + 0.3 ? 0.06 * (1 - (t - h.t) / 0.3) : 0), 0) : 0,
  };
}
