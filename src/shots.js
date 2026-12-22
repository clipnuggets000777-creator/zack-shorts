import * as THREE from 'three';
import { makeActor, skeleton, mesh, sph, cyl, capsule } from './cast.js';
import { buildEnv, ship, rng } from './env.js';
import { sample, apply, blend, ease } from './anim.js';
import { wordTime, cueFor, HIT, charge } from './words.js';
import { impactFx, orchard } from './fx.js';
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
      const ghost = a === 'ghost';
      if (a === 'ghost') c.root.traverse(o => { if (o.isMesh && o.material.transparent !== true) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; } });
      // saling berhadapan bila ada dua kubu
      const face = Math.abs(px) < 0.2 ? 0 : -Math.sign(px) * (row.cast.split(' ').length > 1 ? 0.75 : 0.12);
      actors.push({ c, a, px, pz, up, face, ghost });
      const h = c.kind === 'M' ? 1.35 : c.kind === 'K' ? 2.05 : c.kind === 'P' ? 2.2 : 1.9;
      const low = a === 'lie' || a === 'fall', wide = low ? 1.1 : 0.45;
      grow(px - wide, up, pz - 0.3); grow(px + wide, up + (a === 'lie' ? 0.8 : a === 'sink' || a === 'sit' || a === 'awake' ? h * 0.75 : h), pz + 0.3);
    });
  }

  // properti
  if (fx.includes('bones')) { const n = place === 'beach' ? 7 : 1; for (let i = 0; i < n; i++) { const s = skeleton(i); s.position.set((i - (n - 1) / 2) * 2.1, 0.02, (i % 2) * -1.4); s.rotation.y = i * 0.9 - 0.2; scene.add(s); } const w = n > 1 ? 7 : 1.3; grow(-w, 0, -1); grow(w, 0.8, 0.8); }
  if (fx.includes('gown')) { const g = mesh(new THREE.SphereGeometry(0.45, 24, 12), mat(0xf2f4f6), [0.3, 0.05, -0.6], [1.6, 0.18, 0.8]); scene.add(g); grow(1.1, 0.3, -0.6); }
  let shake = () => 0;
  const crashing = fx.includes('fallen') && row.text.includes('merobohkan');
  if (fx.includes('fallen')) { const o = orchard(scene, crashing ? charge(row).trees : null); ups.push(o.update); shake = o.shake; if (crashing) { box.makeEmpty(); grow(-3.6, 0, 0.4); grow(3.9, 2.6, -1.1); } }
  if (fx.includes('lizard')) { const g = new THREE.Group(), m = mat(0x5d6b3a); g.add(capsule(0.17, 0.75, m, [0, 0.22, 0], [1, 1, 1], [0, 0, Math.PI / 2])); g.add(sph(0.17, m, [-0.66, 0.3, 0], [1.4, 0.8, 0.9])); g.add(mesh(new THREE.ConeGeometry(0.13, 1.1, 10), m, [1.05, 0.2, 0], [1, 1, 1], [0, 0, -Math.PI / 2])); for (const x of [-0.3, 0.35]) for (const z of [-0.2, 0.2]) g.add(capsule(0.045, 0.14, m, [x, 0.09, z])); g.position.set(1.75, 0, 0.1); g.rotation.y = 0.1; scene.add(g); ups.push(t => { g.position.x = 1.75 + t * 0.3; for (const a of actors) a.c.root.position.x = a.px + t * 0.3; }); grow(3.6, 0.7, 0.4); }
  if (fx.includes('peel')) { const g = new THREE.Group(), y = mat(0xf2cf2e); for (let i = 0; i < 3; i++) g.add(capsule(0.035, 0.2, y, [Math.cos(i * 2.1) * 0.08, Math.sin(i * 2.1) * 0.08, 0], [1, 1, 0.4], [0, 0, i * 2.1 - Math.PI / 2])); scene.add(g); const t0 = wordTime(row, 'melempar') + 0.5; ups.push(t => { const k = Math.min(1, Math.max(0, (t - t0) / 0.8)); g.visible = t >= t0 - 0.05; g.position.set(0.8 - 1.7 * k, 1.2 + Math.sin(k * Math.PI) * 0.8 + 0.3 * k, 0.25); g.rotation.z = t * 9; }); }
  if (fx.includes('nail')) {
    const g = new THREE.Group(), m = mat(0xb9bec6, { metalness: 1, roughness: 0.3, emissive: 0x333840 });
    g.add(cyl(0.02, 0.02, 0.34, m, [0, 0.17, 0])); g.add(mesh(new THREE.ConeGeometry(0.02, 0.1, 10), m, [0, -0.05, 0], [1, 1, 1], [Math.PI, 0, 0])); g.add(cyl(0.07, 0.07, 0.025, m, [0, 0.35, 0])); scene.add(g);
    const k = actors.find(a => a.c.kind === 'K'); const tn = row.text.includes('memaku') ? wordTime(row, 'memaku') + 0.65 : 1.1; ups.push(t => { const p = Math.min(1, Math.max(0, (t - tn + 0.5) / 0.5)); g.visible = t > tn - 0.55; g.scale.setScalar(1.7); g.position.set(k.px, 2.0 + (1 - p * p) * 0.5, k.pz + 0.05); }); grow(k.px, 2.9, k.pz);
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

  // jadwal aksi tiap karakter
  const seen = {};
  for (const a of actors) {
    const k = a.c.kind, n = (seen[k] = (seen[k] ?? -1) + 1), kind = k === 'H' && row.cast.includes('S') ? 'S' : k;
    a.n = n; a.seed = a.c.phase * 1.9 + idx * 0.37;
    a.tl = [[-1, a.a === 'float' || a.a === 'ghost' ? 'idle' : a.a]];
    for (const [word, who, act] of cueFor(row)) {
      if (who[0] !== kind || (who.length > 1 && +who[1] !== n)) continue;
      a.tl.push([wordTime(row, word) + (who.length > 1 ? 0 : (n % 5) * 0.09), act]);
    }
    // aksi yang dipicu kata tidak boleh sudah berjalan sejak awal adegan
    if (a.tl.slice(1).some(x => x[1] === a.tl[0][1])) a.tl[0][1] = 'idle';
    a.tl.sort((x, y) => x[0] - y[0]);
    if (a.tl[1] && a.tl[1][1] === 'getup' && a.tl[1][0] < 0.5) a.tl.splice(0, 2, [-0.01, 'getup']);
  }
  if (crashing) { const c = charge(row); for (const a of actors) if (a.c.kind === 'Z') { a.tl = [[-1, 'walk']]; a.charge = c.v; a.px -= 3.4; a.face = 1.25; } }
  // pasangan serang: penyerang mendekat sampai tangannya benar-benar kena
  const foes = { Z: ['K', 'H', 'S'], K: ['Z', 'M', 'H'], H: ['Z'], S: ['K'], M: ['K'] };
  const kindOf = (a) => a.c.kind === 'H' && row.cast.includes('S') ? 'S' : a.c.kind;
  const hits = impactFx(scene);
  for (const a of actors) {
    a.strikes = [];
    for (let i = 0; i < a.tl.length; i++) {
      const [at, act] = a.tl[i], h = HIT[act]; if (!h) continue;
      const list = actors.filter(b => b !== a && foes[kindOf(a)].includes(kindOf(b)));
      if (!list.length) continue;
      const tgt = list.reduce((m, b) => Math.hypot(b.px - a.px, b.pz - a.pz) < Math.hypot(m.px - a.px, m.pz - a.pz) ? b : m);
      const s0 = Math.max(0, at), end = i + 1 < a.tl.length ? a.tl[i + 1][0] : T;
      const times = []; for (let n = 0; n < 8; n++) { const t = s0 + (act === 'strike' ? 0.66 : (n + h.at) * h.period); if (t < end + 0.05 && t < T) times.push(t); if (act === 'strike') break; }
      a.strikes.push({ from: s0, end, tgt, act, times, miss: tgt.ghost || (a.c.kind === 'Z' && tgt.c.kind === 'K' && !tgt.c.noFloat && act === 'bite') });
    }
  }
  // korban jatuh tepat pada sabetan terdekat dengan kata "terjatuh", lalu penyerang berhenti
  for (const a of actors) for (const st of a.strikes) {
    const fall = st.tgt.tl.findIndex(x => x[1] === 'fall' && x[0] > st.from);
    if (fall < 0 || !st.times.length || st.miss) continue;
    const want = st.tgt.tl[fall][0], best = st.times.reduce((m, t) => Math.abs(t - want) < Math.abs(m - want) ? t : m);
    st.tgt.tl[fall][0] = best + 0.02; st.times = st.times.filter(t => t <= best); st.end = best + 0.45; a.tl.push([best + 0.45, 'idle']); a.tl.sort((x, y) => x[0] - y[0]);
  }
  for (const a of actors) for (const st of a.strikes) if (!st.miss) for (const t of st.times) { (st.tgt.hurtAt ||= []).push({ t, by: a }); hits.add(t, st.tgt, st.act); }
  ups.push(hits.update);
  if (globalThis.__events) {
    for (const a of actors) for (const st of a.strikes) for (const t of st.times) __events.push([row.start + t, st.miss ? 'miss' : st.act]);
    for (const a of actors) for (const [at, act] of a.tl) if (act === 'fall' && a.n === 0) __events.push([row.start + Math.max(0, at) + 0.55, 'fall']);
    if (crashing) for (const h of charge(row).trees) __events.push([row.start + h.t, 'tree']);
  }
  const SPEED = { walk: 0.42, run: 1.25, hurt: 0.12 };
  function travel(a, t) {           // jarak yang sudah ditempuh sampai waktu t
    let d = 0;
    for (let i = 0; i < a.tl.length; i++) {
      const [s, act] = a.tl[i], e = i + 1 < a.tl.length ? a.tl[i + 1][0] : T + 1, v = SPEED[act];
      if (v && a.c.kind !== 'K') d += Math.max(0, Math.min(t, e) - Math.max(0, s)) * v;
    }
    return d;
  }
  function animate(a, t) {
    const c = a.c, total = a.charge ? 0 : travel(a, T), d = a.charge ? t * a.charge : travel(a, t);
    const ph = a.seed + (d + 0) * (c.kind === 'Z' ? 5.2 : 4.6);
    let i = 0; while (i + 1 < a.tl.length && a.tl[i + 1][0] <= t) i++;
    const [since, act] = a.tl[i], prev = i ? a.tl[i - 1][1] : act;
    const real = (x) => x === 'vanish' || x === 'appear' ? 'idle' : x;
    let o = sample(c.kind, real(act), t, Math.max(0, t - Math.max(0, since)), a.seed, ph);
    const fade = act === 'fall' || act === 'getup' ? 0.15 : 0.45;
    if (i && t - since < fade) o = blend(sample(c.kind, real(prev), t, t - Math.max(0, a.tl[i - 1][0]), a.seed, ph), o, ease((t - since) / fade));
    let vis = 1, pop = 0;
    if (act === 'vanish') vis = 1 - ease((t - since) / 0.5);
    if (act === 'appear') { vis = ease((t - since) / 0.35); pop = (1 - vis) * 0.5; }
    if (a.tl.length > i + 1 && a.tl[i + 1][1] === 'appear') vis = 0;
    // penekanan kecil mengikuti awal tiap potongan caption
    for (const [cs] of CAPTIONS) { const u = t - (cs - row.start); if (u > 0 && u < 0.5 && cs >= row.start && a.n % 3 === 0) { const e = Math.sin(Math.PI * u / 0.5); o.hx += e * 0.09; o.sx += e * 0.03; } }
    // lirik ke kubu lawan / ke depan
    const gaze = Math.sin(t * 0.9 + a.seed) > 0.55 ? (a.seed % 2 < 1 ? 1 : -1) : 0;
    apply(c, o);
    const blink = Math.max(0, 1 - Math.abs(((t + a.seed * 1.3) % 3.1) - 0.08) / 0.08);
    c.set(o.open, o.mood, act === 'sleep' ? 1 : blink, gaze);
    let dx = 0;
    if (total > 0.01) dx = (a.px > 1 ? -1 : 1) * (d - total / 2);
    if (a.charge) dx = d;
    c.root.position.set(a.px + dx, a.up, a.pz - pop);
    const moving = act === 'walk' || act === 'run';
    const turn = (x) => a.charge ? a.face : a.face + (x === 'walk' && c.kind !== 'K' ? 0.45 * (a.px > 1 ? -1 : 1) : x === 'run' ? 1.05 * (a.px > 1 ? -1 : 1) : 0);
    c.root.rotation.y = turn(prev) + (turn(act) - turn(prev)) * ease((t - since) / 0.5);
    if (c.kind === 'M') c.root.scale.setScalar(0.68);
    if (c.noFloat) c.body.position.y = 0;
    // terjang menuju lawan
    for (const st of a.strikes) {
      const w = ease((t - st.from) / 0.4) * (1 - ease((t - st.end) / 0.45)); if (w <= 0) continue;
      const vx = st.tgt.px - c.root.position.x, vz = st.tgt.pz - c.root.position.z, len = Math.hypot(vx, vz) || 1;
      const jab = st.times.reduce((m, h) => Math.max(m, Math.max(0, 1 - Math.abs(t - h) / 0.2)), 0);
      const reach = (st.act === 'bite' ? 0.5 : st.act === 'strike' ? 0.7 : 1.08) - (st.miss ? 0.3 : 0);
      const go = Math.max(0, len - reach - 0.14 * (1 - jab)) * w;
      c.root.position.x += vx / len * go; c.root.position.z += vz / len * go;
      const aim = Math.atan2(vx, vz); c.root.rotation.y += Math.atan2(Math.sin(aim - c.root.rotation.y), Math.cos(aim - c.root.rotation.y)) * w;
    }
    // korban tersentak saat kena
    for (const h of a.hurtAt || []) {
      const u = t - h.t; if (u < 0 || u > 0.6) continue;
      const k = u < 0.06 ? u / 0.06 : Math.exp(-(u - 0.06) * 8);
      const vx = c.root.position.x - h.by.c.root.position.x, vz = c.root.position.z - h.by.c.root.position.z, len = Math.hypot(vx, vz) || 1;
      c.root.position.x += vx / len * 0.28 * k; c.root.position.z += vz / len * 0.28 * k;
      if (c.head) { c.head.rotation.x -= 0.6 * k; c.head.rotation.z += 0.5 * k; } if (c.spine) c.spine.rotation.x -= 0.38 * k;
      c.set(1, -1);
    }
    if (c.locks) {                  // rambut dan gaun mengikuti gerak
      const fast = act === 'attack' || act === 'laugh' || act === 'cheer' || act === 'angry' ? 2.2 : 1;
      for (const l of c.locks) { l.g.rotation.z = l.z + Math.sin(t * 2.1 * fast + a.seed + l.k) * 0.07 * fast - o.brz * 0.8; l.g.rotation.x = -o.hx * 0.8 + Math.sin(t * 1.7 * fast + l.k) * 0.05 * fast; }
      c.back.rotation.z = Math.sin(t * 1.8 * fast + a.seed) * 0.05 * fast; c.back.rotation.x = -o.hx * 0.5;
      const P = c.gownGeo.attributes.position, B = c.gownBase;
      for (let k = 0; k < P.count; k++) {
        const y = B[k * 3 + 1], f = Math.max(0, 1 - y / 1.25), w = f * f;
        P.setX(k, B[k * 3] + (Math.sin(t * 2.3 * fast + y * 5 + a.seed) * 0.07 - o.brz * 0.9) * w);
        P.setZ(k, B[k * 3 + 2] + (Math.cos(t * 1.8 * fast + y * 4 + a.seed) * 0.06 - (moving ? 0.22 : 0) - o.brx * 0.3) * w);
      }
      P.needsUpdate = true;
    }
    if (a.shown !== vis) { a.shown = vis; c.root.visible = vis > 0.02; c.root.traverse(m => { if (m.isMesh) { const base = m.userData.op ?? (m.userData.op = m.material.opacity); m.material.transparent = vis < 0.999 || base < 1; m.material.opacity = base * vis; } }); }
  }
  // lebarkan bingkai untuk jarak tempuh
  for (const a of actors) { const d = travel(a, T) / 2; if (d > 0.01) { grow(a.px - d, 0, a.pz); grow(a.px + d, 1.9, a.pz); } }
  ctr.copy(box.getCenter(new THREE.Vector3())); size.copy(box.getSize(new THREE.Vector3()));
  return {
    scene, camera,
    update(t) {
      for (const a of actors) animate(a, t);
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
      const q_ = shake(t) + hits.shake(t);
      camera.position.x += Math.sin(t * 71) * q_; camera.position.y += Math.sin(t * 93) * q_;
      camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
      for (const o of ov) { const p = Math.min(1, Math.max(0, (t - o.delay) / 0.25)); o.s.visible = p > 0; pin(camera, o.s, o.x, o.y, 1 + (1 - p) * 0.5); }
      return { bloom: time === 'night' ? 0.45 : 0.15, exposure: time === 'night' ? 1.12 : 1 };
    },
  };
}

export const SHOTS = ROWS.map((row, i) => ({ start: row.start, end: row.end, build: (ctx) => build(row, i, ctx) }));
