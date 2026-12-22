// Pementasan khusus per adegan (nomor baris 1..144): setiap kejadian di narasi harus terlihat dan terdengar.
// Semua gerak di sini fungsi murni dari t (render boleh mulai dari detik mana pun).
import * as THREE from 'three';
import { mesh, sph, cyl, capsule } from './cast.js';
import { rng } from './env.js';
import { ease } from './anim.js';
import { wordTime } from './words.js';
import { bananaTree } from './fx.js';

const M = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
const B = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false });
const clamp = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, k) => a + (b - a) * k;
const V = () => new THREE.Vector3();
const fade = (obj, v) => { obj.visible = v > 0.02; obj.traverse(o => { if (!o.isMesh) return; const m = o.material, base = m.userData.op ?? (m.userData.op = m.opacity); m.transparent = v < 0.999 || base < 1; m.opacity = base * v; }); };
const hsl = (hex) => new THREE.Color(hex);

export function stage(n, S) {
  const { scene, actors, row, T, grow, ups, camBox, props } = S;
  const at = (w) => wordTime(row, w);
  const k = (t, t0, d) => ease((t - t0) / d);
  const up = (f) => ups.push(f);
  const ev = (t, kind) => { if (globalThis.__events) __events.push([row.start + Math.max(0, t), kind]); };
  const of = (kind) => actors.filter(a => a.c.kind === kind);
  const Z = of('Z'), K = of('K'), H = of('H'), Mk = of('M');
  const add = (o, p) => { if (p) o.position.set(...p); scene.add(o); return o; };
  const R = rng(n * 31 + 7);
  const headPos = (a, v = V()) => { a.c.root.updateMatrixWorld(true); return a.c.head.getWorldPosition(v); };
  const tl = (a, ...list) => { a.tl = list; };

  // ---------- perkakas efek ----------
  // cipratan air/lumpur
  const splashAt = (x, z, t0, color = 0xe4f6ff, big = 1, sound = true) => {
    const m = M(color), drops = Array.from({ length: 18 }, () => add(sph(0.05 * big, m, [0, 0, 0], [1, 1, 1], 8)));
    const ring = add(mesh(new THREE.TorusGeometry(0.35, 0.025, 6, 32), B(color, 0.8), [x, 0.07, z], [1, 1, 1], [Math.PI / 2, 0, 0])); ring.castShadow = false;
    if (sound) ev(t0, 'splash');
    up(t => { const u = t - t0; ring.visible = u > 0 && u < 0.9; ring.scale.setScalar((0.4 + u * 2) * big); ring.material.opacity = 0.8 * clamp(1 - u / 0.9);
      drops.forEach((d, i) => { const q = u * (1 + (i % 3) * 0.15); d.visible = u > 0 && q < 0.7; const a = i * 2.4; d.position.set(x + Math.cos(a) * q * 0.9 * big, Math.max(0.03, (2.2 + (i % 4) * 0.4) * q * big - 4.9 * q * q), z + Math.sin(a) * q * 0.9 * big); }); });
  };
  // debu saat menghantam tanah
  const dustAt = (x, z, t0, big = 1) => {
    const puffs = Array.from({ length: 10 }, () => add(sph(0.14 * big, M(0xcbbd97, { transparent: true, opacity: 0.6 }), [0, 0, 0], [1, 0.7, 1], 10)));
    up(t => { const u = t - t0; puffs.forEach((p, i) => { p.visible = u > 0 && u < 0.8; const a = i * 0.628; p.position.set(x + Math.cos(a) * u * 1.3 * big, 0.1 + u * 0.35, z + Math.sin(a) * u * 0.9 * big); p.scale.setScalar(0.6 + u * 1.8); p.material.opacity = 0.6 * clamp(1 - u / 0.8); }); });
  };
  // benda lepas lalu jatuh dengan gravitasi dan memantul kecil
  const drop = (obj, from, t0, vx = 0.5, floor = 0.06, sound = 'drop') => {
    add(obj); const start = V(); ev(t0 + 0.45, sound);
    up(t => { const u = t - t0; obj.visible = u >= 0; if (u < 0) return; start.copy(from()); const fall = Math.sqrt(Math.max(0, (start.y - floor) / 4.9)), q = Math.min(u, fall);
      const hop = u > fall ? Math.max(0, Math.sin((u - fall) * 14)) * Math.exp(-(u - fall) * 8) * 0.12 : 0;
      obj.position.set(start.x + vx * Math.min(u, fall + 0.25), Math.max(floor, start.y - 4.9 * q * q) + hop, start.z + 0.15 * q); obj.rotation.set(q * 7, q * 4, q * 9); });
  };
  // gelombang suara tawa dari mulut
  const rings = (a, t0, dir = 1) => {
    const rs = [0, 1, 2, 3].map(() => { const r = add(mesh(new THREE.TorusGeometry(0.22, 0.014, 6, 24, 1.7), B(0xff9d9d, 0.9), [0, 0, 0])); r.castShadow = false; return r; });
    const h = V();
    up(t => { headPos(a, h); rs.forEach((r, i) => { const q = ((t - t0) * 1.5 - i * 0.25) % 1; r.visible = t > t0 + i * 0.16; const s = dir * (Math.sign(Math.sin(a.c.root.rotation.y)) || 1); r.position.set(h.x + s * (0.25 + q * 1.1), h.y, h.z + 0.1); r.rotation.z = s > 0 ? -0.85 : Math.PI - 0.85; r.scale.setScalar(0.6 + q * 1.8); r.material.opacity = 0.9 * (1 - q); }); });
  };
  // goresan / bercak busuk menumpuk di tubuh
  const wound = (a, i, t0, scratch = true) => {
    const g = new THREE.Group(), m = M(scratch ? 0x7a1712 : [0x3c3a22, 0x4d3f2a, 0x2f3b26][i % 3], { roughness: 1 });
    if (scratch) for (let j = -1; j <= 1; j++) g.add(capsule(0.008, 0.11, m, [j * 0.028, 0, 0], [1, 1, 0.5], [0, 0, 0.7]));
    else for (let j = 0; j < 3; j++) g.add(sph(0.017 + ((i + j) % 3) * 0.006, m, [(j - 1) * 0.028, ((j * 7 + i) % 3 - 1) * 0.022, 0], [1.3, 0.9, 0.3], 10));
    const spot = [[-0.08, 0.34, 0.14], [0.09, 0.22, 0.14], [0, 0.45, 0.15], [-0.1, 0.12, 0.13], [0.11, 0.4, 0.14], [-0.02, 0.04, 0.14], [0.07, 0.09, 0.13], [-0.12, 0.44, 0.12]][i % 8];
    const onHead = i % 4 === 3 && a.c.head;
    if (onHead) g.position.set((i % 8 === 3 ? -1 : 1) * 0.09, 0.09, 0.168); else g.position.set(...spot);
    (onHead ? a.c.head : a.c.spine).add(g); g.scale.setScalar(1.25);
    up(t => { const u = t - t0; g.visible = u >= 0; g.scale.setScalar(1.25 * (1 + Math.max(0, 1 - u * 4) * 1.2)); });
  };
  // ubah warna kulit (manusia tergigit -> zombi)
  const turn = (a, t0, green = 0x8fae86, dur = 1.1) => {
    const c0 = a.c.skin.color.clone(), c1 = hsl(green);
    up(t => { const q = k(t, t0, dur); a.c.skin.color.copy(c0).lerp(c1, q); if (q > 0 && q < 1) { a.c.root.position.x += Math.sin(t * 46) * 0.025 * (1 - q); a.c.set(1, -1); } });
    ev(t0 + 0.25, 'turn');
  };
  const flies = (a, num = 9) => {
    const fs = Array.from({ length: num }, () => add(sph(0.018, M(0x141414), [0, 0, 0], [1.3, 0.9, 1], 8))), h = V();
    up(t => { headPos(a, h); fs.forEach((f, i) => { const w = 3 + (i % 4); f.position.set(h.x + Math.sin(t * w + i * 2.1) * (0.3 + (i % 3) * 0.1), h.y - 0.15 + Math.sin(t * (w + 1.7) + i) * 0.3, h.z + 0.2 + Math.cos(t * w + i) * 0.25); }); });
    ev(0.2, 'flies');
  };
  const pond = (x, z, r, color, y = 0.05) => { const w = mesh(new THREE.CircleGeometry(r, 48), M(color, { roughness: 0.25 }), [x, y, z], [1.35, 1, 1], [-Math.PI / 2, 0, 0]); w.castShadow = false; return add(w); };
  const nail = () => { const g = new THREE.Group(), m = M(0xc9ced6, { metalness: 0.9, roughness: 0.3, emissive: 0x3a4048 }); g.add(cyl(0.022, 0.022, 0.3, m, [0, 0.15, 0])); g.add(mesh(new THREE.ConeGeometry(0.022, 0.1, 10), m, [0, -0.05, 0], [1, 1, 1], [Math.PI, 0, 0])); g.add(cyl(0.075, 0.075, 0.03, m, [0, 0.31, 0])); return g; };
  // tulang menggantikan tubuh
  const rot = (a, bones, t0, dur = 1.0) => {
    up(t => { const q = k(t, t0, dur); fade(a.c.root, 1 - q); a.c.root.position.y -= q * 0.25; if (bones) fade(bones, clamp(q * 1.6)); });
    ev(t0 + 0.1, 'bones'); dustAt(a.px, a.pz, t0 + 0.2, 0.7);
  };

  switch (n) {
    case 8: {                                             // "penuh hutan, rawa,"
      pond(2.3, -0.4, 1.7, 0x22382a); for (let i = 0; i < 26; i++) add(cyl(0.012, 0.02, 0.5 + R() * 0.4, M(0x6f8a3a), [1 + R() * 3.4, 0.25, -1.6 + R() * 2]));
      for (let i = 0; i < 10; i++) { const b = add(sph(0.05, M(0xbcd6b0), [1.5 + R() * 2, 0.06, -1.2 + R() * 1.4])); const o = R(); up(t => { const q = (t * 0.9 + o) % 1; b.scale.setScalar(q < 0.8 ? q * 1.6 : 0.01); }); }
      ev(at('rawa'), 'bubbles'); break;
    }
    case 12: {                                            // berjalan ke tepi air, mentok, lalu angkat bahu
      const stop = Math.min(T * 0.62, 1.5);
      for (const a of Z) { tl(a, [-1, 'walk'], [stop, 'shrug']); up(t => { const q = clamp(t / stop); a.c.root.position.z = a.pz - 5.6 * q; a.c.root.rotation.y = lerp(Math.PI, 0, k(t, stop, 0.4)); }); splashAt(a.px, a.pz - 6.1, stop - 0.1, 0xe4f6ff, 0.8); grow(a.px, 0, a.pz - 5.6); }
      break;
    }
    case 15: turn(H[0], at('gigitan') + 0.55, 0x8fae86, 0.6); break;
    case 16: for (let i = 0; i < 7; i++) wound(Z[0], i, 0.6 + i * (T - 1) / 7, false); break;
    case 21: {                                            // dari jauh mendadak sudah dekat
      const a = K[0], d = at('dekat'); ev(d - 0.35, 'whoosh');
      up(t => { const q = k(t, d - 0.45, 0.45); a.c.root.position.x = lerp(a.px + 3, a.c.root.position.x, q); a.c.root.position.z = lerp(a.pz - 7, a.c.root.position.z, q); });
      break;
    }
    case 22: {                                            // zombi muncul dari laut ke pantai
      for (const a of Z) { const d = (a.n % 5) * 0.12; tl(a, [-1, 'walk']); up(t => { const q = clamp((t - d) / (T - 0.6)); a.c.root.position.z = a.pz - 7.2 * (1 - q); a.c.root.position.y = -1.15 * clamp(1 - q * 1.7); a.c.root.rotation.y = 0; }); if (a.n % 2 === 0) splashAt(a.px, a.pz - 5.6, d + 0.3, 0xe4f6ff, 1, a.n < 4); }
      grow(0, 0, -5); break;
    }
    case 24: { const petals = Array.from({ length: 46 }, () => ({ o: add(sph(0.05, M(R() < 0.5 ? 0xfff6d0 : 0xffffff, { emissive: 0x665a30 }), [0, 0, 0], [1.3, 0.25, 0.8], 8)), x: (R() - 0.5) * 9, y: R() * 3.2, z: -1.5 + R() * 3 }));
      up(t => { for (const p of petals) p.o.position.set(p.x + Math.sin(t * 2 + p.y * 5) * 0.2 + t * 0.35, (p.y - t * 0.45 + 6.4) % 3.2, p.z), p.o.rotation.set(t * 2 + p.x, t + p.y, t * 1.4); });
      for (const a of Z) up(t => { if (t > at('wangi')) a.c.head.rotation.x -= 0.3 * Math.sin(Math.min(Math.PI, (t - at('wangi')) * 2.4)); }); ev(at('wangi'), 'chime'); break; }
    case 25: { for (const a of Z) for (let i = 0; i < 5; i++) { const p = add(sph(0.055, B(0x9fd04a, 0.45), [0, 0, 0], [1, 1, 1], 10)); up(t => { const q = (t * 0.7 + i / 5 + a.n * 0.13) % 1; p.position.set(a.c.root.position.x + Math.sin(q * 7 + i) * 0.18 + (i - 2) * 0.09, 0.8 + q * 1.5, a.c.root.position.z + 0.25); p.scale.setScalar(0.5 + q * 1.6); p.material.opacity = 0.5 * Math.sin(Math.PI * q); }); } ev(at('bau'), 'flies'); break; }
    case 28: {                                            // zombi cuma menoleh
      const t0 = at('menoleh'); ev(t0, 'creak');
      for (const a of Z) up(t => { const c = a.c, tgt = K[0].c.root.position, aim = Math.atan2(tgt.x - c.root.position.x, tgt.z - c.root.position.z) - c.root.rotation.y; c.head.rotation.y = lerp(c.head.rotation.y, Math.max(-1.3, Math.min(1.3, Math.atan2(Math.sin(aim), Math.cos(aim)))), k(t, t0 + a.n * 0.12, 0.35)); });
      break;
    }
    case 42: {                                            // terpeleset dari bibir gua, jatuh ke bawah
      const a = Z[0], s = Math.max(0.6, at('terpeleset')), h = 2.3;
      for (let i = 0; i < 7; i++) add(mesh(new THREE.DodecahedronGeometry(0.55, 0), M(0x5a4c46, { flatShading: true }), [-3.5 + i * 0.42, h - 0.55 - (i % 2) * 0.12, -0.2], [1, 0.9, 1.3]));
      add(mesh(new THREE.BoxGeometry(2.4, h - 0.9, 1), M(0x4a3d38), [-2.6, (h - 0.9) / 2, -0.6]));
      tl(a, [-1, 'walk'], [s, 'fall']);
      up(t => { const q = clamp((t - s) / 0.55); a.c.root.position.x = t < s ? a.px - 2.7 + 2 * (t / s) : a.px - 0.7 + q * 0.7; a.c.root.position.y = h * (1 - q * q); if (t < s) a.c.root.rotation.y = 1.35; });
      for (let i = 0; i < 9; i++) drop(mesh(new THREE.DodecahedronGeometry(0.06, 0), M(0x8a7a6c)), () => V().set(a.px - 0.8 + i * 0.07, h, (i % 3) * 0.1), s + i * 0.03, 0.4 + (i % 3) * 0.3, 0.05);
      dustAt(a.px, a.pz, s + 0.55, 1.3); splashAt(a.px - 0.3, a.pz + 0.2, s + 0.56, 0xffffff, 0.8, false);
      grow(-3, h + 1.7, 0); break;
    }
    case 47: {                                            // siang dan malam silih berganti
      const sun = add(sph(0.7, B(0xfff0a0))), moon = add(sph(0.55, B(0xe8efff))), u = scene.userData.sky.material.uniforms;
      const day = [0x4f9be0, 0x9fd0f5, 0xe8f4ff].map(hsl), night = ['top', 'mid', 'horizon'].map(x => u[x].value.clone());
      up(t => { const a = t / T * Math.PI * 4 + Math.PI; const d = clamp(0.5 + Math.sin(a) * 1.2); ['top', 'mid', 'horizon'].forEach((x, i) => u[x].value.copy(night[i]).lerp(day[i], d)); u.floorC.value.copy(u.horizon.value);
        sun.position.set(-Math.cos(a) * 9, Math.sin(a) * 7, -30); moon.position.set(Math.cos(a) * 9, -Math.sin(a) * 7, -30); scene.userData.key.intensity = 1.2 + d * 1.6; scene.userData.key.color.set(0x9db8ff).lerp(hsl(0xffffff), d); });
      for (const w of ['siang', 'malam']) ev(at(w), 'chime'); break;
    }
    case 49: {                                            // menguap seperti baru bangun tidur
      const a = Z[0], t0 = at('bangun') - 0.3; ev(t0, 'yawn');
      up(t => { const q = Math.sin(Math.PI * clamp((t - t0) / 1.8)); if (q <= 0) return; const c = a.c; c.arms.forEach((m, i) => { m.up.rotation.x = lerp(m.up.rotation.x, -2.9, q); m.up.rotation.z = lerp(m.up.rotation.z, i ? 0.6 : -0.6, q); }); c.head.rotation.x = lerp(c.head.rotation.x, -0.45, q); c.set(q, 0, q); });
      break;
    }
    case 50: {                                            // ada dahan sungguhan
      const x = K[0].px, wood = M(0x6a4a30); add(cyl(0.14, 0.2, 3.4, wood, [x - 1.1, 1.7, -0.45])); add(cyl(0.08, 0.11, 1.9, wood, [x - 0.2, 1.58, -0.2], [1, 1, 1], [0, 0.25, Math.PI / 2 - 0.05]));
      for (let i = 0; i < 9; i++) add(sph(0.42, M(0x2f6a36), [x - 1.1 + Math.cos(i * 2.3) * 0.7, 3.4 + Math.sin(i * 1.9) * 0.35, -0.6], [1.2, 0.8, 1]));
      grow(x - 1.4, 3.3, 0); ev(at('muncul'), 'appear'); ev(at('menghilang'), 'vanish'); break;
    }
    case 51: ev(at('muncul'), 'appear'); break;
    case 54: {                                            // tidur bersandar di pohon pisang
      for (const a of K) { const p = bananaTree(a.n + 3); p.g.position.set(a.px - 0.12, 0, a.pz - 0.42); p.g.scale.setScalar(1.55); add(p.g); p.jag.visible = false; up(t => { a.c.root.position.y = 0.32 + Math.sin(t * 1.2 + a.n) * 0.04; a.c.root.rotation.z = (a.n % 2 ? -1 : 1) * 0.2; }); }
      for (const a of K) { const h = V(); for (let i = 0; i < 2; i++) { const z = add(sph(0.05, B(0xcfe4ff, 0.8))); up(t => { const q = (t * 0.6 + i * 0.5 + a.n * 0.2) % 1; headPos(a, h); z.position.set(h.x + 0.25 + q * 0.4, h.y + 0.1 + q * 0.6, h.z); z.scale.setScalar(0.6 + q * 1.5); z.material.opacity = 0.8 * (1 - q); }); } }
      ev(at('beristirahat'), 'snore'); grow(0, 3.1, 0); break;
    }
    case 58: { const t0 = at('suara'); K.forEach((a, i) => rings(a, t0 + i * 0.12, -1)); ev(t0, 'giggle'); break; }
    case 59: rings(K[0], at('tertawa'), -1); ev(at('tertawa'), 'giggle'); break;
    case 61: case 62: {                                   // lumpur sampai pinggang
      pond(n === 61 ? 0.7 : 0, -0.4, n === 61 ? 1.9 : 2.2, 0x3b2c1c, 0.09);
      if (n === 61) {
        const s = at('masuk') - 0.15; rings(K[0], at('lurus'), -1);
        for (const a of Z) { tl(a, [-1, 'walk'], [s + (a.n % 3) * 0.12, 'sink']); const s1 = s + (a.n % 3) * 0.12; up(t => { a.c.root.position.x = a.px - 1.2 + 1.6 * clamp(t / (s1 + 0.3)); a.c.root.position.y = -0.3 * k(t, s1, 1); a.c.root.rotation.y = 1.3; }); splashAt(a.px + 0.4, a.pz, s1, 0x5a4326, 0.9, a.n < 2); }
        ev(s + 0.4, 'bubbles'); grow(-2.6, 0, 0);
      } else {                                            // tiga minggu berjuang, satu per satu memanjat keluar
        for (const a of Z) { tl(a, [-1, 'sink']); const s = T * 0.25 + a.n * 0.22; up(t => { const q = k(t, s, 0.8); a.c.root.position.y = lerp(-0.3, 0.75, q); a.c.root.position.z = a.pz + 1.5 * q; a.c.root.position.y -= q * 0.04; }); splashAt(a.px, a.pz + 0.3, s + 0.2, 0x5a4326, 0.8, a.n < 2); }
        ev(0.2, 'bubbles'); grow(0, 0, 1.6);
      }
      break;
    }
    case 63: case 34: {                                   // batu menembus tubuhnya
      const a = K[0], t0 = Math.max(0.7, at(n === 63 ? 'terluka' : 'darah') - 0.5);
      for (let i = 0; i < 3; i++) { const r = add(mesh(new THREE.DodecahedronGeometry(0.13, 0), M(0x9a948a, { flatShading: true }))); const s = t0 + i * 0.4; ev(s, 'throwmiss'); up(t => { const u = (t - s) / 0.7; r.visible = u > 0 && u < 1; r.position.set(lerp(-3, 3, u), 1.15 + i * 0.2 + Math.sin(u * Math.PI) * 0.35, a.pz); r.rotation.set(u * 9, u * 5, 0); }); }
      up(t => { const m = [0, 1, 2].reduce((v, i) => Math.max(v, 1 - Math.abs(t - t0 - 0.35 - i * 0.4) / 0.2), 0); a.c.root.traverse(o => { if (o.isMesh) { o.material.transparent = true; o.material.opacity = 1 - 0.55 * clamp(m); } }); });
      grow(-2.2, 1, 0); grow(2.2, 1, 0); break;
    }
    case 64: {                                            // jari, telinga, rahang lepas — tetap berjalan
      const a = Z[0], skin = a.c.skin, hand = () => { const v = V(); a.c.root.updateMatrixWorld(true); a.c.arms[1].lo.children[1].getWorldPosition(v); return v; };
      tl(a, [-1, 'walk']);
      const fingers = new THREE.Group(); for (let i = -1; i <= 1; i++) fingers.add(capsule(0.022, 0.09, skin, [i * 0.06, 0, 0]));
      drop(fingers, hand, at('jari'), -0.6);
      const ear = sph(0.085, skin, [0, 0, 0], [0.55, 1, 0.8]); drop(ear, () => headPos(a).add(V().set(0.2, 0, 0)), at('telinga'), 0.7);
      const jaw = new THREE.Group(); jaw.add(sph(0.11, skin, [0, 0, 0], [1.1, 0.5, 0.9])); jaw.add(mesh(new THREE.BoxGeometry(0.09, 0.03, 0.03), M(0xe8e0c4), [0, 0.06, 0.07]));
      drop(jaw, () => headPos(a).add(V().set(0, -0.12, 0.18)), at('rahang'), -0.3, 0.07);
      const gap = sph(0.09, M(0x2a0c0c), [0, -0.12, 0.13], [1.1, 0.75, 0.6]); a.c.head.add(gap);
      up(t => { gap.visible = t > at('rahang'); });
      break;
    }
    case 66: {                                            // dicakar, lukanya tidak hilang
      const s = at('Luka') - 0.4; K[0].tl.push([s, 'attack']); K[0].tl.sort((x, y) => x[0] - y[0]);
      for (let i = 0; i < 3; i++) wound(Z[0], i, s + 0.56 + i); break;
    }
    case 67: for (let i = 0; i < 8; i++) { const s = 0.15 + i * (T - 0.6) / 8; wound(Z[0], i, s); ev(s, 'scratch'); } break;
    case 69: {                                            // diterpa hujan badai
      for (const a of Z) { for (let i = 0; i < 4; i++) wound(a, i + a.n, T * 0.3 + i * T * 0.15, false); up(t => { const g = k(t, at('cuaca') - 0.2, 0.3) * (0.7 + 0.3 * Math.sin(t * 5 + a.n)); a.c.root.rotation.z = -0.22 * g; a.c.root.position.x += 0.18 * g; a.c.head.rotation.x += 0.35 * g; }); }
      ev(at('cuaca'), 'wind'); break;
    }
    case 70: rot(Z[0], props.bones[0], at('tulang') - 0.4, 1.2); break;
    case 71: for (const a of Z) { flies(a, 12); for (let i = 0; i < 5; i++) wound(a, i, 0.5 + i * T * 0.16, false); } break;
    case 72: case 73: for (let i = 0; i < 8; i++) wound(Z[0], i, n === 72 ? 0.3 + i * T / 9 : i * 0.08, false); if (n === 73) flies(Z[0], 6); break;
    case 74: {                                            // lengannya copot
      const a = Z[0], s = at('lengan'), arm = a.c.arms[1], piece = new THREE.Group();
      piece.add(capsule(0.05, 0.3, a.c.skin, [0, 0, 0])); piece.add(sph(0.06, a.c.skin, [0, -0.22, 0])); piece.add(sph(0.05, M(0x5f1d1a), [0, 0.19, 0], [1, 0.5, 1])); piece.scale.setScalar(1.2);
      drop(piece, () => { const v = V(); a.c.root.updateMatrixWorld(true); arm.lo.getWorldPosition(v); return v; }, s, 0.55, 0.08);
      up(t => { arm.lo.visible = t < s; if (t > s) { a.c.head.rotation.x += 0.45 * k(t, s + 0.3, 0.3); a.c.head.rotation.y = lerp(a.c.head.rotation.y, 0.7, k(t, s + 0.3, 0.3)); a.c.set(1, -1); } });
      break;
    }
    case 75: {                                            // tenggelam sampai habis
      const a = Z[0], s = Math.max(0.3, at('tenggelam') - 0.3); pond(a.px, a.pz, 1.25, 0x2f3d28, 0.09);
      up(t => { a.c.root.position.y = -1.9 * k(t, s, Math.max(0.9, T - s - 0.35)); });
      for (let i = 0; i < 3; i++) splashAt(a.px, a.pz + 0.1, s + i * 0.45, 0x9fb890, 0.8, i === 0); ev(s + 0.2, 'bubbles'); break;
    }
    case 76: {                                            // biawak menggigit kaki lalu menyeret
      const a = Z[0], g = props.lizard, s = Math.max(0.55, at('diseret') - 0.1), feet = a.px + 0.95; tl(a, [-1, 'lie']); ev(s, 'bite'); ev(s + 0.15, 'drag');
      dustAt(feet, a.pz, s, 0.8);
      up(t => { const come = clamp(t / s), drag = Math.max(0, t - s - 0.15) * 0.75, sh = t > s ? Math.sin(t * 17) * 0.09 : 0;
        g.position.set(lerp(feet + 3.2, feet + 0.62, come) + drag, 0, a.pz + 0.05 + sh); g.rotation.y = t > s ? sh : Math.sin(t * 11) * 0.12;
        a.c.root.position.x = a.px + drag; a.c.root.position.z = a.pz + sh * 0.6; if (t > s) { a.c.set(1, -1); a.c.arms.forEach((m, i) => { m.up.rotation.x = -2.4 + Math.sin(t * 9 + i * 3) * 0.5; }); } });
      for (let i = 1; i < 4; i++) dustAt(feet + 0.3 + i * 0.3, a.pz, s + i * 0.45, 0.6);
      grow(a.px - 1.2, 0, 0); grow(feet + 3.4, 0.8, 0); break;
    }
    case 82: { const a = Z[0]; rot(a, props.bones[0], Math.max(0.3, at('habis') - 0.8), 0.9); break; }
    case 83: {                                            // tulang cuma bergetar, tidak bisa berjalan
      const b = props.bones[0]; const s = at('berjalan') - 0.6; ev(at('tulang'), 'bones');
      up(t => { const q = t > s && t < s + 1.2 ? Math.sin((t - s) * 30) * 0.05 : 0; b.rotation.z = q; b.position.y = 0.02 + Math.abs(q); });
      break;
    }
    case 84: case 137: {                                  // pesta: konfeti
      const s = n === 84 ? at('Pesta') : 0.05, cols = [0xff5d5d, 0xffd23f, 0x5dd0ff, 0x7dff8a, 0xd98bff];
      const cf = Array.from({ length: 160 }, (_, i) => ({ o: add(mesh(new THREE.BoxGeometry(0.09, 0.015, 0.06), B(cols[i % 5]))), x: (R() - 0.5) * 9, y: R() * 3.5, z: -2 + R() * 3.5 }));
      up(t => { for (const p of cf) { p.o.visible = t > s; p.o.position.set(p.x + Math.sin(t * 3 + p.y * 7) * 0.15, 3.6 - (p.y + (t - s) * 1.3) % 3.5, p.z); p.o.rotation.set(t * 5 + p.x, t * 3, p.y); } });
      ev(s, 'party'); break;
    }
    case 87: {                                            // menakuti monyet: muncul mendadak, monyet lompat kabur
      const s = at('menakuti'), a = K[0], m = Mk[0]; tl(a, [-1, 'idle'], [s, 'laugh']); tl(m, [-1, 'idle'], [s + 0.2, 'scared']);
      up(t => { a.c.root.position.x += 1.25 * k(t, s, 0.25); const q = t - s - 0.2; if (q > 0) { m.c.root.position.y = Math.max(0, Math.sin(Math.min(Math.PI, q * 4))) * 0.75; m.c.root.position.x += 1.3 * k(t, s + 0.3, 0.8); } });
      dustAt(m.px + 0.8, m.pz, s + 1.0, 0.6); ev(s, 'whoosh'); ev(s + 0.2, 'monkey'); grow(m.px + 1.7, 0, 0); break;
    }
    case 88: {                                            // kulit pisang kena wajah kuntilanak
      const g = props.peel, a = K[0], s = at('melempar') + 0.4, hit = s + 0.6, h = V(); ev(s, 'monkey'); ev(s + 0.05, 'whoosh'); ev(hit, 'splat');
      up(t => { headPos(a, h); const q = clamp((t - s) / 0.6); g.visible = t >= s; const from = V().set(Mk[0].px - 0.2, 1.0, 0.3);
        g.position.set(lerp(from.x, h.x + 0.1, q), lerp(from.y, h.y + 0.06, q) + Math.sin(q * Math.PI) * 0.6, lerp(from.z, h.z + 0.24, q)); g.rotation.z = q < 1 ? t * 12 : 0.5; g.scale.setScalar(1.35);
        const r = t - hit; if (r > 0) { const e = Math.exp(-r * 4); a.c.head.rotation.x -= 0.6 * e; a.c.root.position.x -= 0.35 * e; a.c.set(1, -1); g.position.y -= Math.max(0, r - 0.5) * 0.35; } });
      break;
    }
    case 89: K.forEach((a, i) => { if (i % 2 === 0) rings(a, at('lomba') + i * 0.1); }); ev(at('lomba'), 'giggle'); break;
    case 94: { const moon = add(sph(0.32, B(0xfff2c0))); up(t => { const q = (t * 2.2) % 1; moon.position.set(lerp(-2, 2, q), 1.5 + Math.sin(q * Math.PI) * 0.7, -0.8); }); for (let i = 0; i < 8; i++) ev(0.2 + i * 0.45, 'tick'); grow(-2, 2.4, -0.8); grow(2, 2.4, -0.8); break; }
    case 100: {                                           // kapal menghantam pantai
      const sp = props.ship, s = Math.min(T - 1, Math.max(1.2, at('kandas') - 0.3)); ev(0.05, 'creak'); ev(s, 'crash');
      up(t => { const q = clamp(t / s); sp.position.x = lerp(-7, -0.5, q * q); sp.position.z = lerp(-7, -2.5, q); sp.rotation.set(lerp(0, 0.12, k(t, s, 0.2)), -0.25, lerp(0, -0.2, k(t, s, 0.25))); if (t > s) sp.position.x += Math.sin(t * 40) * 0.12 * Math.exp(-(t - s) * 5); });
      for (let i = 0; i < 5; i++) splashAt(-2.5 + i * 1.1, -2, s + i * 0.04, 0xe4f6ff, 1.5, i === 0);
      for (const a of H) up(t => { const q = t > s ? Math.exp(-(t - s) * 3) * Math.sin(Math.min(Math.PI, (t - s) * 6)) : 0; a.c.root.position.y += q * 0.35; a.c.body.rotation.z += q * 0.5; a.c.root.visible = t > s + 0.35; if (t > s + 0.35) a.c.root.position.z = lerp(-2.2, a.pz, k(t, s + 0.35, 0.7)); });
      break;
    }
    case 101: {                                           // berenang lalu naik ke pantai
      for (const a of H) { const d = (a.n % 5) * 0.08; tl(a, [-1, 'run']); up(t => { const q = clamp((t - d) / (T - 0.3)), wet = clamp(1 - q * 1.5); a.c.root.position.set(a.px, -1.05 * wet, a.pz - 7.4 * (1 - q)); a.c.root.rotation.y = 0;
        if (wet > 0.15) { a.c.body.rotation.x = 0.35; a.c.arms.forEach((m, i) => { m.up.rotation.x = -((t * 7 + i * Math.PI) % (Math.PI * 2)); }); } }); if (a.n % 2 === 0) { splashAt(a.px, a.pz - 6.5, d + 0.15, 0xe4f6ff, 0.9, a.n < 4); splashAt(a.px, a.pz - 4.6, d + 0.75, 0xe4f6ff, 0.8, false); } }
      grow(0, 0, -5); break;
    }
    case 104: {                                           // lari berpencar
      const dirs = [[-1.6, 0.6], [-1.1, -1.4], [0.1, 1.1], [1.2, -1.3], [1.7, 0.5]];
      for (const a of H) { const [dx, dz] = dirs[a.n % 5]; tl(a, [-1, 'idle'], [at('lari') - 0.3, 'run']); up(t => { const u = Math.max(0, t - at('lari') + 0.3) * 1.15; a.c.root.position.set(a.px * 0.35 + dx * u, 0, a.pz * 0.35 + dz * u * 0.6); a.c.root.rotation.y = u > 0 ? Math.atan2(dx, dz) : 0; }); }
      grow(-3.6, 0, 0); grow(3.6, 1.9, 0); break;
    }
    case 105: {                                           // lari lalu jongkok bersembunyi di balik batu
      const a = H[0], s = Math.max(0.9, at('bersembunyi')); tl(a, [-1, 'run'], [s, 'scared']);
      add(mesh(new THREE.DodecahedronGeometry(0.8, 0), M(0x6a5a52, { flatShading: true }), [-1.7, 0.45, 0.75], [1.15, 0.95, 0.8])); ev(s + 0.3, 'gasp');
      up(t => { const q = clamp(t / s); a.c.root.position.set(lerp(3, -1.7, q), -0.5 * k(t, s, 0.35), lerp(0.2, 0, q)); a.c.root.rotation.y = t < s ? -1.45 : lerp(-1.45, 0.2, k(t, s, 0.3)); });
      grow(-2.8, 0, 0); grow(2.8, 2, 0); break;
    }
    case 108: case 109: case 107: case 44: {
      if (n !== 44) Z[0].c.skin.color.set(0x8d7a55);       // kering seperti mumi
      if (n === 108) tl(Z[0], [-1, 'sit']);
      if (n === 109) { const h = V(); for (let i = 0; i < 3; i++) { const z = add(sph(0.06, B(0xcfe4ff, 0.8))); up(t => { const q = (t * 0.5 + i / 3) % 1; headPos(Z[0], h); z.position.set(h.x + q * 0.6, h.y + 0.25 + q * 0.9, h.z); z.scale.setScalar(0.6 + q * 1.4); z.material.opacity = 0.8 * (1 - q); }); } ev(at('tertidur'), 'snore'); }
      break;
    }
    case 110: {                                           // tangan hangat menyentuh bahunya
      const a = H[0], z = Z[0], s = at('menyentuhnya'); z.c.skin.color.set(0x8d7a55); tl(a, [-1, 'idle']); ev(s, 'touch');
      up(t => { const q = k(t, s - 0.8, 0.8), c = a.c; c.root.position.set(lerp(a.px - 0.5, z.px - 0.72, q), -0.3 * q, z.pz + 0.3); c.root.rotation.y = Math.PI / 2; c.spine.rotation.x = 0.35 * q; c.arms[1].up.rotation.set(-1.35 * q, 0, 0); c.arms[1].lo.rotation.set(-0.15, 0, 0);
        if (t > s) z.c.head.rotation.y += Math.sin((t - s) * 30) * 0.12 * Math.exp(-(t - s) * 3); });
      const glow = add(sph(0.11, B(0xffc070, 0.7))); up(t => { const u = t - s; glow.visible = u > 0; glow.position.set(z.px - 0.12, 0.98, z.pz + 0.18); glow.scale.setScalar(1 + (u * 2 % 1)); glow.material.opacity = 0.7 * (1 - (u * 2 % 1)); });
      break;
    }
    case 111: Z[0].c.skin.color.set(0x8d7a55); ev(at('terbuka'), 'sting'); break;
    case 112: turn(H[0], at('gigitan') + 0.75); break;
    case 113: {                                           // dua menggigit dua -> empat
      const s = at('jadi') - 0.1;
      [[0, 2], [1, 3]].forEach(([i, j]) => { const a = Z[i], b = Z[j]; b.c.skin.color.set(0xd8a27a); tl(a, [-1, 'walk'], [s - 0.5, 'bite']); tl(b, [-1, 'scared']); turn(b, s + 0.25, 0x8fae86, 0.6); ev(s + 0.13, 'bite');
        up(t => { const q = k(t, s - 0.5, 0.45) * (1 - k(t, s + 0.6, 0.4)); const vx = b.px - a.px, vz = b.pz - a.pz, len = Math.hypot(vx, vz) || 1; a.c.root.position.x += vx / len * (len - 0.5) * q; a.c.root.position.z += vz / len * (len - 0.5) * q; if (q > 0.01) a.c.root.rotation.y = lerp(a.c.root.rotation.y, Math.atan2(vx, vz), q); }); });
      break;
    }
    case 114: {                                           // dua penumpang digigit dan berubah
      const s = at('separuh'), zs = [...Z].sort((a, b) => b.px - a.px).slice(0, 2), hs = [...H].sort((a, b) => a.px - b.px).slice(0, 2);
      for (const a of H) a.px -= 2.2; camBox(-3.9, 3.6, 0, 2.3);
      zs.forEach((a, i) => { const b = hs[i]; const h0 = s + 0.15 + i * 0.9; up(t => { const q = k(t, h0 + 0.9, 0.5); if (q > 0) b.c.arms.forEach(m => { m.up.rotation.x = lerp(m.up.rotation.x, -1.35, q); m.up.rotation.z *= 1 - q; }); }); tl(a, [-1, 'walk'], [s - 0.5 + i * 0.9, 'bite'], [s + 0.9 + i * 0.9, 'walk']); const hit = s + 0.15 + i * 0.9;
        up(t => { const q = k(t, hit - 0.9, 0.85) * (1 - k(t, hit + 0.5, 0.5)); const x = b.c.root.position.x - 0.5, z = b.c.root.position.z; a.c.root.position.x = lerp(a.c.root.position.x, x, q); a.c.root.position.z = lerp(a.c.root.position.z, z, q); });
        turn(b, hit + 0.1, 0x8fae86, 1.2); ev(hit, 'bite'); });
      break;
    }
    case 117: { const z = Z[0]; tl(z, [-1, 'idle'], [at('manusia'), 'fall']); break; }
    case 118: {                                           // tebing tinggi: zombi melangkah keluar tepi dan jatuh ke laut
      const h = 2.2, edge = -1.7;
      add(mesh(new THREE.BoxGeometry(7, h, 2.6), M(0x8a7a5c, { flatShading: true }), [edge + 3.5, h / 2 - 0.01, -0.6]));
      add(mesh(new THREE.BoxGeometry(7, 0.1, 2.7), M(0x5d7a3c), [edge + 3.5, h - 0.04, -0.6]));
      for (let i = 0; i < 40; i++) add(mesh(new THREE.DodecahedronGeometry(0.22 + R() * 0.2, 0), M(i % 2 ? 0x7c6e54 : 0x9a8a6a, { flatShading: true }), [edge + 0.3 + R() * 6.6, 0.15 + R() * (h - 0.55), 0.68 + R() * 0.08], [1.3, 0.9, 0.4]));
      for (let i = 0; i < 7; i++) add(mesh(new THREE.DodecahedronGeometry(0.4, 0), M(0x7c7462, { flatShading: true }), [edge + 0.2, 0.2 + i * 0.3, 0.5 - (i % 3) * 0.6]));
      const sea = add(mesh(new THREE.PlaneGeometry(30, 14), M(0x12395c, { roughness: 0.15 }), [edge - 15, 0.04, -1], [1, 1, 1], [-Math.PI / 2, 0, 0])); sea.castShadow = false;
      for (const a of Z) { tl(a, [-1, 'walk']); const s = 0.55 + a.n * 0.55, x0 = edge + 0.1 + 1.25 * s; let fell = false;
        up(t => { const u = t - s, c = a.c; if (u < 0) { c.root.position.set(x0 - 1.25 * t, h, 0); c.root.rotation.set(0, -Math.PI / 2, 0); } else { c.root.position.set(edge + 0.1 - 0.8 * u, h - 4.9 * u * u * 0.8, 0); c.root.rotation.set(0, -Math.PI / 2, 0); c.body.rotation.x = u * 3.5; c.arms.forEach((m, i) => { m.up.rotation.x = -2.6 + Math.sin(t * 20 + i * 3); }); c.set(1, -1); } });
        ev(s + 0.05, 'scream'); splashAt(edge - 0.45, 0, s + 0.75, 0xe4f6ff, 1.4); }
      K.forEach((a, i) => { up(t => { a.c.root.position.set(edge - 1.3 - i * 1.0, h - 0.2 + Math.sin(t * 2 + i) * 0.12, -0.4 - i * 0.3); a.c.root.rotation.y = 0.9; }); rings(a, 0.2 + i * 0.2); });
      ev(0.2, 'giggle'); camBox(-4.2, 4, 0, 4.3); break;
    }
    case 120: {                                           // paku turun dan tertancap di ubun-ubun
      const g = add(nail()), a = K[0], s = at('ditancapkan') + 0.2, h = V(); ev(s, 'nail'); up(() => { props.nail.visible = false; });
      up(t => { headPos(a, h); const q = clamp((t - s + 0.5) / 0.5); g.scale.setScalar(1.8); g.position.set(h.x, h.y + 0.17 + (1 - q * q) * 0.7, h.z); if (t > s) { a.c.head.rotation.x += 0.35 * Math.exp(-(t - s) * 5); a.c.set(0.8, -0.5); } });
      camBox(-1.2, 1.2, 0.2, 3.1); break;
    }
    case 121: {                                           // paku di tengkuk -> wanita biasa
      const g = add(nail()), a = K[0], m = H[0], s = Math.max(0.9, at('tengkuk') + 0.2), h = V(); ev(s, 'nail'); tl(m, [-1, 'walk'], [s + 0.6, 'idle']);
      up(t => { headPos(a, h); const q = clamp(t / (s - 0.25)), r = a.c.root.position;
        m.c.root.position.set(lerp(m.px, r.x + 0.64, q), 0, lerp(m.pz, r.z - 0.2, q)); m.c.root.rotation.y = -Math.PI / 2; if (t > s - 0.35) { const j = clamp((t - s + 0.35) / 0.35); m.c.arms[0].up.rotation.set(-2.3 + 0.7 * j, 0, 0); m.c.arms[0].lo.rotation.set(-0.3, 0, 0); }
        g.visible = t > s - 0.35; g.scale.setScalar(1.5); g.position.set(h.x + 0.17 + Math.max(0, s - t) * 0.7, h.y - 0.12, h.z - 0.03); g.rotation.z = -Math.PI / 2; });
      turn(a, at('wanita'), 0xd8a580, 0.5); up(t => { a.c.gown.emissiveIntensity = lerp(0.45, 0.1, k(t, at('wanita'), 0.5)); a.c.skin.emissive.setHex(t > at('wanita') ? 0 : 0x2c3a40); });
      break;
    }
    case 123: {                                           // paku menempel di kepala sesudah dipukul
      const g = props.nail, a = K[0], h = V(), s = at('memaku') + 0.66;
      up(t => { headPos(a, h); const q = clamp((t - s + 0.3) / 0.3); g.visible = t > s - 0.45; g.position.set(h.x, h.y + 0.17 + (1 - q) * 0.45, h.z); }); break;
    }
    case 124: {                                           // turun dari melayang, kaki menyentuh tanah
      const a = K[0], s = at('menyentuh'); for (const x of [-0.1, 0.1]) a.c.root.add(capsule(0.055, 0.14, a.c.skin, [x, 0.05, 0.42], [1, 0.8, 1], [Math.PI / 2, 0, 0]));
      up(t => { a.c.root.position.y = 0.55 * (1 - k(t, s - 0.9, 0.9)); }); dustAt(a.px, a.pz + 0.2, s, 0.8); ev(s, 'land'); ev(0.1, 'vanish'); grow(a.px, 2.7, a.pz); break;
    }
    case 129: { const a = K[0], s = at('membusuk') - 0.3; for (let i = 0; i < 6; i++) wound(a, i, s + i * 0.18, false); flies(a, 8); break; }
    case 130: {                                           // tinggal tulang dan gaun
      const a = K[0], s = Math.max(0.5, at('tulang') - 0.8); rot(a, props.bones[0], s, 1.2); up(t => { fade(props.gown, k(t, s + 0.3, 1)); }); break;
    }
    case 131: {                                           // bertahan di atas tebing, zombi mentok di bawah
      const h = 1.7, edge = -0.6; add(mesh(new THREE.BoxGeometry(5.8, h, 3.2), M(0x6f6656, { flatShading: true }), [edge + 2.9, h / 2 - 0.01, -0.7]));
      for (const a of H) up(() => { a.c.root.position.x = a.px + 0.1; a.c.root.position.y = h; });
      for (const a of Z) { tl(a, [-1, 'walk'], [1.1, 'idle']); up(t => { const q = clamp(t / 1.1), x = lerp(edge - 2.6 - a.n * 0.5, edge - 0.4 - a.n * 0.55, q); a.c.root.position.set(x, 0, 0.5 - a.n * 0.55); a.c.root.rotation.y = Math.PI / 2; if (t > 1.1) a.c.arms.forEach((m, i) => { m.up.rotation.x = -2.6 + Math.sin(t * 6 + i * 3 + a.n) * 0.35; }); }); }
      ev(1.1, 'thud'); ev(1.3, 'groan'); camBox(-3.6, 4.4, 0, 3.7); break;
    }
    case 132: {                                           // cuaca menghabisi zombi satu per satu
      for (const a of Z) { const i = a.n; a.px = (i - 3) * 2.1; a.pz = (i % 2) * -1.4; tl(a, [-1, 'hurt']); const s = 0.25 + ((i * 3) % 7) * 0.2; up(() => { a.c.root.position.set(a.px, 0, a.pz); }); rot(a, props.bones[i], s, 0.6); }
      break;
    }
    case 134: {                                           // kapal penyelamat datang, mereka menghampiri
      const sp = props.ship; up(t => { sp.position.x = lerp(9, 2.6, k(t, 0, T * 0.75)); sp.position.z = -8; });
      for (const a of H) up(t => { a.c.root.position.z = a.pz - 1.6 * k(t, at('diselamatkan'), 1.2); }); ev(0.3, 'horn'); ev(at('diselamatkan'), 'party'); break;
    }
    case 139: rot(Z[0], props.bones[0], Math.max(1.5, at('batas') - 1.2), 1.4); break;
    case 140: {                                           // pelaut membawa pulang sebuah gigi
      const a = of('H')[0] || of('S')[0], tooth = new THREE.Group(), m = M(0xfff2c0, { emissive: 0xaa9030 });
      tooth.add(sph(0.07, m, [0, 0, 0], [1.2, 0.8, 0.9])); for (const s of [-1, 1]) tooth.add(mesh(new THREE.ConeGeometry(0.03, 0.14, 10), m, [s * 0.04, -0.09, 0], [1, 1, 1], [Math.PI, 0, s * 0.3])); add(tooth);
      const s = at('oleh') - 0.6, h = V(); camBox(-1.7, 1.7, 0, 2.4);
      up(t => { const q = k(t, s, 0.6), c = a.c; c.arms[1].up.rotation.set(-1.5 * q, 0, -0.15 * q); c.arms[1].lo.rotation.set(-1.2 * q, 0, 0); c.root.updateMatrixWorld(true); c.arms[1].lo.children[1].getWorldPosition(h); tooth.position.set(h.x, h.y + 0.02, h.z + 0.06); tooth.visible = q > 0.3; tooth.scale.setScalar(1.3 + Math.sin(t * 6) * 0.15); });
      ev(s + 0.5, 'chime'); ev(at('garam'), 'sting'); break;
    }
    case 142: {                                           // pocong melompat
      for (const a of of('P')) { up(t => { const q = (t * 1.5 + a.n * 0.18) % 1; a.c.root.position.y = Math.sin(Math.PI * Math.min(1, q / 0.7)) * (q < 0.7 ? 0.45 : 0); a.c.body.scale.y = q >= 0.7 ? 1 - 0.1 * Math.sin((q - 0.7) / 0.3 * Math.PI) : 1; }); }
      for (let i = 0; i < T * 1.5; i++) ev((i + 0.7) / 1.5, 'hop'); break;
    }
  }
}
