import * as THREE from 'three';
import { makeActor, pose, skeleton, mesh, sph, cyl, capsule } from './cast.js';
import { buildEnv, ship, rng } from './env.js';
import { DURATION, CAPTIONS, ROWS } from './timing.js';
export { DURATION, CAPTIONS };
const big = ROWS.find(r => r.text.startsWith('Tapi... di suatu')).start;
export const FADES = [[big - 0.3, big - 0.05, big + 0.05, big + 0.35]];

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });
// teks 3D menempel ke kamera (nx, ny = posisi layar -1..1)
function sprite(text, { color = '#fff', bg = 'rgba(12,18,34,.78)', size = 0.085 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), font = "bold 88px 'Cap', sans-serif";
  x.font = font; const w = Math.ceil(x.measureText(text).width) + 80; c.width = w; c.height = 140;
  x.font = font; x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, w, 140, 36); x.fill();
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, w / 2, 76);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, depthWrite: false, toneMapped: false, fog: false }));
  s.renderOrder = 20; s.userData = { ar: w / 140, size }; return s;
}
function pin(camera, s, nx, ny, k) {
  const d = 2, hh = Math.tan(camera.fov * Math.PI / 360) * d, hw = hh * 16 / 9;
  const maxW = 0.92 * 2 * hw; let h = s.userData.size * 2 * hh; if (h * s.userData.ar > maxW) h = maxW / s.userData.ar;
  s.position.set(nx * hw, ny * hh, -d).applyMatrix4(camera.matrixWorld); s.scale.set(h * s.userData.ar * k, h * k, 1);
}

// susun kelompok karakter di sekitar (x, z)
function formation(n, x, z) {
  if (n === 1) return [[x, z]];
  const perRow = n <= 4 ? n : Math.ceil(n / 2), out = [];
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / perRow), col = i % perRow, cnt = Math.min(perRow, n - row * perRow);
    out.push([x + (col - (cnt - 1) / 2) * (n >= 8 ? 0.82 : 0.95) + row * 0.35, z - row * 1.15 + (col % 2) * 0.12]);
  }
  return out;
}

const VIEW = { // yaw, pitch, ruang tambahan
  wide: [0.0, 0.13, 1.14], med: [0.32, 0.08, 1.12], front: [0.0, 0.05, 1.18], low: [-0.28, -0.03, 1.18],
  high: [0.2, 0.55, 1.15], side: [0.62, 0.11, 1.1], pan: [0, 0.12, 1.0], aerial: [0.35, 0.55, 1], aerial2: [-0.7, 0.8, 1],
};

function build(row, idx, { makeStage }) {
  const [place, time] = row.env.split('-');
  const scene = makeStage({ shadowSize: place === 'island' ? 16 : 9, sunDir: [-4, 8, 6] });
  buildEnv(scene, place, time, idx);
  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.05, 300);
  const extra = row.extra, get = (k) => (new RegExp(k + '=(.*?)(?= \\w+=|$)').exec(extra) || [])[1];
  const fx = (get('fx') || '').split(',');
  const actors = [], box = new THREE.Box3(), ups = [];
  const grow = (x, y, z) => box.expandByPoint(new THREE.Vector3(x, y, z));

  let counts = {};
  for (const tok of row.cast.split(' ').filter(Boolean)) {
    const [, type, n, x, z, rest] = /^([ZKHSPM])(\d+)@(-?[\d.]+),(-?[\d.]+)(.*)$/.exec(tok);
    const [, act = 'idle', arg] = rest.split(':');
    const num = type === 'Z' && arg && !arg.startsWith('y') ? Number(arg) : null;
    const up = arg && arg.startsWith('y') ? Number(arg.slice(1)) : 0;
    formation(Number(n), Number(x), Number(z)).forEach(([px, pz]) => {
      const i = (counts[type] = (counts[type] ?? -1) + 1);
      const c = makeActor(type, i, num); scene.add(c.root);
      let a = act;
      if (a === 'human') { c.gown.emissiveIntensity = 0.1; c.skin.color.set(0xd8a580); c.skin.emissive.set(0); a = 'idle'; c.noFloat = true; }
      if (a === 'zk') { c.skin.color.set(0x8fae86); c.skin.emissive.set(0x1c2a10); a = 'attack'; }
      if (a === 'ghost') c.root.traverse(o => { if (o.isMesh && o.material.transparent !== true) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; } });
      // saling berhadapan bila ada dua kubu
      const face = Math.abs(px) < 0.2 ? 0 : -Math.sign(px) * (row.cast.split(' ').length > 1 ? 0.75 : 0.12);
      actors.push({ c, a, px, pz, up, face });
      const h = c.kind === 'M' ? 1.35 : c.kind === 'K' ? 2.05 : c.kind === 'P' ? 2.2 : 1.9;
      const low = a === 'lie' || a === 'fall', wide = low ? 1.1 : 0.45;
      grow(px - wide, up, pz - 0.3); grow(px + wide, up + (a === 'lie' ? 0.8 : a === 'sink' || a === 'sit' || a === 'awake' ? h * 0.75 : h), pz + 0.3);
    });
  }

  // properti
  if (fx.includes('bones')) { const n = place === 'beach' ? 7 : 1; for (let i = 0; i < n; i++) { const s = skeleton(i); s.position.set((i - (n - 1) / 2) * 2.1, 0.02, (i % 2) * -1.4); s.rotation.y = i * 0.9 - 0.2; scene.add(s); } const w = n > 1 ? 7 : 1.3; grow(-w, 0, -1); grow(w, 0.8, 0.8); }
  if (fx.includes('gown')) { const g = mesh(new THREE.SphereGeometry(0.45, 24, 12), mat(0xf2f4f6), [0.3, 0.05, -0.6], [1.6, 0.18, 0.8]); scene.add(g); grow(1.1, 0.3, -0.6); }
  if (fx.includes('fallen')) for (let i = 0; i < 9; i++) { const g = new THREE.Group(); g.add(cyl(0.11, 0.14, 2, mat(0x8a9a52), [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2])); g.add(sph(0.6, mat(0x4f9b3e), [1.3, 0.02, 0], [1.3, 0.1, 0.5])); g.position.set((i - 4) * 1.6, 0.14, -2 - (i % 3) * 0.7); g.rotation.y = i * 1.3; scene.add(g); }
  if (fx.includes('lizard')) { const g = new THREE.Group(), m = mat(0x5d6b3a); g.add(capsule(0.17, 0.75, m, [0, 0.22, 0], [1, 1, 1], [0, 0, Math.PI / 2])); g.add(sph(0.17, m, [-0.66, 0.3, 0], [1.4, 0.8, 0.9])); g.add(mesh(new THREE.ConeGeometry(0.13, 1.1, 10), m, [1.05, 0.2, 0], [1, 1, 1], [0, 0, -Math.PI / 2])); for (const x of [-0.3, 0.35]) for (const z of [-0.2, 0.2]) g.add(capsule(0.045, 0.14, m, [x, 0.09, z])); g.position.set(1.75, 0, 0.1); g.rotation.y = 0.1; scene.add(g); ups.push(t => { g.position.x = 1.75 + t * 0.12; }); grow(3.6, 0.7, 0.4); }
  if (fx.includes('peel')) { const g = new THREE.Group(), y = mat(0xf2cf2e); for (let i = 0; i < 3; i++) g.add(capsule(0.035, 0.2, y, [Math.cos(i * 2.1) * 0.08, Math.sin(i * 2.1) * 0.08, 0], [1, 1, 0.4], [0, 0, i * 2.1 - Math.PI / 2])); scene.add(g); ups.push(t => { const k = Math.min(1, (t % 1.6) / 1.0); g.position.set(0.8 - 1.7 * k, 1.2 + Math.sin(k * Math.PI) * 0.8 + 0.3 * k, 0.25); g.rotation.z = t * 9; }); }
  if (fx.includes('nail')) {
    const g = new THREE.Group(), m = mat(0xb9bec6, { metalness: 1, roughness: 0.3, emissive: 0x333840 });
    g.add(cyl(0.02, 0.02, 0.34, m, [0, 0.17, 0])); g.add(mesh(new THREE.ConeGeometry(0.02, 0.1, 10), m, [0, -0.05, 0], [1, 1, 1], [Math.PI, 0, 0])); g.add(cyl(0.07, 0.07, 0.025, m, [0, 0.35, 0])); scene.add(g);
    const k = actors.find(a => a.c.kind === 'K'); ups.push(t => { const p = Math.min(1, t / 1.1); g.scale.setScalar(1.7); g.position.set(k.px, 2.0 + (1 - p * p) * 0.5, k.pz + 0.05); }); grow(k.px, 2.9, k.pz);
  }
  if (fx.includes('tooth')) { const g = new THREE.Group(), m = mat(0xf3e9c6, { roughness: 0.25, emissive: 0x4a4020 }); g.add(sph(0.22, m, [0, 0, 0], [1.25, 0.72, 0.9])); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(sph(0.09, m, [x * 0.13, 0.13, z * 0.08])); for (const s of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(0.085, 0.5, 14), m, [s * 0.19, -0.31, 0], [1, 1, 1], [Math.PI, 0, s * 0.3])); g.position.set(0, 1.05, 0); g.scale.setScalar(1.25); scene.add(g); ups.push(t => { g.rotation.y = t * 1.6; }); grow(-0.9, 0.3, 0); grow(0.9, 1.7, 0); }
  if (fx.includes('splash')) { const w = mesh(new THREE.BoxGeometry(5, 0.05, 2.5), mat(0x2b86c0, { roughness: 0.15 }), [-5, 0.03, 0]); scene.add(w); for (let i = 0; i < 26; i++) { const d = sph(0.05, mat(0xdff4ff), [0, 0, 0]); scene.add(d); ups.push(t => { const q = (t * 1.3 + i * 0.077) % 1; d.position.set(-4.3 + Math.cos(i) * q * 0.9, Math.sin(q * Math.PI) * (0.5 + (i % 4) * 0.2), Math.sin(i * 2) * q * 0.7); }); } grow(-5, 0, 0); }
  if (fx.includes('rain')) { const rr = rng(5), P = []; for (let i = 0; i < 700; i++) P.push([(rr() - 0.5) * 22, rr() * 8, (rr() - 0.5) * 12]); const g = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.3, 0.012), new THREE.MeshBasicMaterial({ color: time === 'night' ? 0xbcd6f0 : 0x4f6f94, transparent: true, opacity: 0.75 }), 700), d = new THREE.Object3D(); g.frustumCulled = false; scene.add(g); ups.push(t => { P.forEach(([x, y, z], i) => { d.position.set(x, (y - t * 9 % 8 + 8) % 8, z); d.rotation.z = 0.15; d.updateMatrix(); g.setMatrixAt(i, d.matrix); }); g.instanceMatrix.needsUpdate = true; }); }
  if (fx.includes('sunhot')) scene.add(sph(1.4, new THREE.MeshBasicMaterial({ color: 0xfff0a0, fog: false }), [9, 9, -38]));
  const sh = get('ship');
  if (sh) { const s = ship(sh === 'wreck'); const far = sh === 'far'; s.position.set(far ? 3 : -0.5, 0, far ? -9 : -2.5); s.scale.setScalar(far ? 0.9 : 1.2); scene.add(s); ups.push(t => { s.position.y = Math.sin(t * 1.7) * 0.08 - (sh === 'wreck' ? 0.15 : 0); }); if (far) { grow(0, 0, -6); grow(5.5, 3, -9); grow(-3, 0, 0); } else { grow(-2.8, 0, -2.5); grow(3, 3.2, -2.5); } }

  if (box.isEmpty()) { const w = place === 'sea' ? 5 : 3.2; grow(-w, 0, -2); grow(w, 2.6, 0); }
  // minimal tinggi/lebar supaya karakter tidak terlalu dekat
  const ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());

  // overlay
  const ov = [];
  const addOv = (s, x, y, delay = 0.15) => { scene.add(s); ov.push({ s, x, y, delay }); };
  const label = get('label'), score = get('score'), q = get('q'), icon = get('icon'), sound = get('sound');
  if (label) addOv(sprite(label), 0, 0.82);
  if (score) { const [a, b, ...n] = score.split(':'); addOv(sprite('Zombi ' + a, { bg: 'rgba(46,110,52,.92)' }), -0.7, 0.62); addOv(sprite('Kunti ' + b, { bg: 'rgba(96,52,150,.92)' }), 0.7, 0.62, 0.3); addOv(sprite(n.join(':'), { color: '#ffd23f' }), 0, 0.82, 0.5); }
  if (q) addOv(sprite(q, { color: '#ffd23f', bg: 'rgba(0,0,0,0)', size: 0.22 }), 0.55, 0.55, 0.3);
  if (sound) addOv(sprite(sound, { color: '#ff8b8b', bg: 'rgba(30,0,10,.55)' }), 0.45, 0.6, 0.35);
  if (icon) {
    if (icon.startsWith('no:')) addOv(sprite('✕  ' + icon.slice(3), { bg: 'rgba(190,32,32,.92)' }), 0, label ? 0.6 : 0.8, 0.4);
    else if (icon === 'subscribe') addOv(sprite('SUBSCRIBE ▶', { bg: 'rgba(215,30,30,.95)' }), 0, label ? 0.6 : 0.8, 0.8);
    else addOv(sprite(icon === 'flower' ? '✿ WANGI KAMBOJA' : '☠ BAU BUSUK', { color: icon === 'flower' ? '#fff3b0' : '#c8f08a' }), 0, 0.8);
  }

  const [yaw, pitch, pad] = VIEW[row.cam];
  const T = row.end - row.start;
  return {
    scene, camera,
    update(t) {
      for (const a of actors) {
        pose(a.c, a.a, t);
        let dx = 0;
        if (a.a === 'walk') dx = (a.px > 1 ? -1 : 1) * (t - T / 2) * 0.12;
        if (a.a === 'run') dx = (t - T / 2) * 0.32;
        if (a.c.noFloat) a.c.body.position.y = 0;
        a.c.root.position.set(a.px + dx, a.up, a.pz);
        a.c.root.rotation.y = a.face + (a.a === 'walk' ? 0.35 : a.a === 'run' ? 1.0 : 0);
      }
      for (const u of ups) u(t);
      const k = t / T, dir = idx % 2 ? -1 : 1;
      if (place === 'island') {
        const a = yaw + k * 0.22 * dir, d = 34 - k * 2.5;
        camera.fov = 34; camera.position.set(Math.sin(a) * d * Math.cos(pitch), d * Math.sin(pitch), Math.cos(a) * d * Math.cos(pitch)); camera.lookAt(0, -1, 0);
      } else {
        const a = yaw * (idx % 4 < 2 ? 1 : -1) + (k - 0.5) * 0.09 * dir;
        camera.fov = 30;
        const tv = Math.tan(camera.fov * Math.PI / 360), th = tv * 16 / 9;
        const wx = Math.abs(Math.cos(a)) * size.x + Math.abs(Math.sin(a)) * size.z;
        // tinggi isi hanya boleh memakai 64% layar: atas untuk label, bawah untuk caption
        let d = Math.max(wx / 2 / th / 0.86, size.y / 2 / tv / 0.64, 4.6) * pad + size.z / 2;
        const lift = 0.02 * d * tv; // isi sedikit di atas pita caption
        const look = new THREE.Vector3(ctr.x + (row.cam === 'pan' ? (k - 0.5) * 3 : 0), ctr.y - lift, ctr.z);
        camera.position.set(look.x + Math.sin(a) * d * Math.cos(pitch), Math.max(0.35, look.y + d * Math.sin(pitch)), look.z + Math.cos(a) * d * Math.cos(pitch));
        camera.lookAt(look);
      }
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      for (const o of ov) { const p = Math.min(1, Math.max(0, (t - o.delay) / 0.25)); o.s.visible = p > 0; pin(camera, o.s, o.x, o.y, 1 + (1 - p) * 0.5); }
      return { bloom: time === 'night' ? 0.45 : 0.15, exposure: time === 'night' ? 1.12 : 1 };
    },
  };
}

export const SHOTS = ROWS.map((row, i) => ({ start: row.start, end: row.end, build: (ctx) => build(row, i, ctx) }));
