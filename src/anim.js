// Animasi: tiap aksi = sekumpulan sudut sendi; pergantian aksi dibaurkan halus mengikuti kata dalam narasi.
const { sin, cos, max, min, abs, PI } = Math;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const back = (x) => { x = clamp(x) - 1; return 1 + x * x * (2.7 * x + 1.7); };          // sedikit melewati lalu kembali
// gelombang acak halus
const wob = (t, s) => sin(t * 0.93 + s) * 0.6 + sin(t * 1.71 + s * 2.3) * 0.4;
const pulse = (t, every, len, s) => { const u = ((t + s) % every + every) % every; return u < len ? sin(PI * u / len) : 0; };

const ZERO = () => ({ bx: 0, by: 0, bz: 0, brx: 0, bry: 0, brz: 0, sx: 0, sy: 0, sz: 0, hx: 0, hy: 0, hz: 0,
  a0x: 0, a0z: -0.12, a0e: -0.12, a1x: 0, a1z: 0.12, a1e: -0.12, l0x: 0, l0k: 0, l1x: 0, l1k: 0, open: 0, mood: 0, vis: 1 });

function walkCycle(o, w, amp, knee) {
  o.l0x = sin(w) * amp; o.l1x = -sin(w) * amp;
  o.l0k = max(0, -cos(w)) * knee + 0.05; o.l1k = max(0, cos(w)) * knee + 0.05;
  o.by = abs(cos(w)) * 0.05 * amp * 2 - 0.02; o.brz = sin(w) * 0.035; o.sy = -sin(w) * 0.12; o.hy = sin(w) * 0.07;
}

// k = jenis karakter, act = nama aksi, t = waktu adegan, u = detik sejak aksi mulai, s = benih, ph = fase langkah
export function sample(k, act, t, u, s, ph) {
  const o = ZERO(), br = sin(t * 2.1 + s) * 0.018;
  if (k === 'Z') {
    o.sx = 0.17 + br * 2; o.sz = wob(t * 1.3, s) * 0.09; o.hx = 0.08 + wob(t, s + 1) * 0.1; o.hz = wob(t * 0.8, s + 2) * 0.24 + pulse(t, 3.7, 0.3, s) * 0.3;
    o.hy = wob(t * 0.6, s + 3) * 0.3; o.a0x = -1.2 + wob(t * 1.5, s) * 0.2; o.a1x = -0.95 + wob(t * 1.2, s + 4) * 0.25; o.a0e = -0.2 - abs(wob(t * 2, s)) * 0.2; o.a1e = -0.35 + wob(t * 1.7, s) * 0.2;
    o.brz = wob(t * 0.9, s + 5) * 0.04; o.open = 0.25 + max(0, wob(t * 2.3, s)) * 0.5;
  } else if (k === 'K') {
    o.by = 0.14 + sin(t * 1.6 + s) * 0.09; o.brz = wob(t * 0.8, s) * 0.06; o.bx = wob(t * 0.5, s + 2) * 0.1;
    o.a0z = -0.18 - sin(t * 1.6 + s - 0.6) * 0.1; o.a1z = 0.18 + sin(t * 1.6 + s - 0.9) * 0.1; o.a0x = -0.15 + wob(t, s) * 0.12; o.a1x = -0.15 + wob(t, s + 3) * 0.12; o.a0e = -0.25 + wob(t * 1.3, s) * 0.12; o.a1e = -0.25 + wob(t * 1.1, s + 1) * 0.12;
    o.hz = wob(t * 0.7, s + 1) * 0.16; o.hy = wob(t * 0.55, s + 2) * 0.22; o.hx = 0.05;
  } else {
    o.sx = br; o.brz = wob(t * 0.7, s) * 0.025; o.bx = wob(t * 0.5, s) * 0.03; o.hy = wob(t * 0.9, s) * 0.3; o.hx = br * 2;
    o.a0x = wob(t, s) * 0.1; o.a1x = wob(t, s + 2) * 0.1;
    const g = pulse(t, 3.3, 1.4, s * 1.7); o.a1x -= g * 0.6; o.a1e -= g * 1.1; o.open = g * 0.3 * abs(sin(t * 9));   // isyarat tangan saat bicara
  }
  const walk = () => {
    if (k === 'K') { o.brx = 0.16; o.a0x += 0.35; o.a1x += 0.35; o.by += sin(t * 3 + s) * 0.03; return; }
    walkCycle(o, ph, k === 'Z' ? 0.4 : 0.48, k === 'Z' ? 0.6 : 0.9);
    if (k === 'Z') { o.l1x *= 0.6; o.l1k *= 0.3; o.brz += max(0, sin(ph)) * 0.09; o.sz += sin(ph) * 0.07; }   // pincang
    else { o.a0x = -sin(ph) * 0.45; o.a1x = sin(ph) * 0.45; o.a0e = o.a1e = -0.35; }
  };
  switch (act) {
    case 'walk': walk(); break;
    case 'run':
      walkCycle(o, ph, 0.85, 1.5); o.sx = 0.28; o.a0x = -sin(ph) * 1.1; o.a1x = sin(ph) * 1.1; o.a0e = o.a1e = -1.4; o.by += abs(sin(ph)) * 0.06; o.open = 0.8; o.mood = -1; o.hy = sin(t * 3 + s) * 0.35; break;
    case 'laugh': {
      const j = sin(t * 13 + s);
      o.open = 0.55 + 0.45 * abs(j); o.hx = -0.3 + j * 0.07; o.sx = -0.1 + j * 0.035; o.by += abs(j) * 0.025; o.mood = 0.5;
      o.a0z = -0.55; o.a1z = 0.55; o.a0x = -0.5; o.a1x = -0.5; o.a0e = o.a1e = -0.9 + j * 0.1; break;
    }
    case 'scared': {
      const q = sin(t * 34 + s) * 0.014, r = back(u * 3);
      o.bx = q; o.bz = -0.18 * r; o.sx = -0.22 * r; o.hx = -0.1; o.a0x = o.a1x = -0.7 * r; o.a0z = -0.8 * r; o.a1z = 0.8 * r; o.a0e = o.a1e = -2.0 * r; o.l0x = -0.25 * r; o.l1k = 0.35 * r; o.open = 1; o.mood = -1; break;
    }
    case 'attack': {                                                             // angkat tangan, terjang, sabet (kena pada fase 0.55)
      const n = Math.floor(u), c = u - n, right = n % 2 === 0;
      const sw = c < 0.42 ? -2.8 * ease(c / 0.42) : c < 0.62 ? -2.8 + 2.3 * ease((c - 0.42) / 0.2) : -0.5 * (1 - ease((c - 0.62) / 0.38));
      const tw = c < 0.42 ? -0.45 * ease(c / 0.42) : c < 0.62 ? -0.45 + 1.0 * ease((c - 0.42) / 0.2) : 0.55 * (1 - ease((c - 0.62) / 0.38));
      const z = sin(PI * clamp((c - 0.35) / 0.4)) * 0.55;
      if (right) { o.a1x = sw; o.a1z = 0.25 - z; o.a1e = -0.25; o.a0x = -0.6; o.a0e = -0.7; o.sy = -tw; } else { o.a0x = sw; o.a0z = -0.25 + z; o.a0e = -0.25; o.a1x = -0.6; o.a1e = -0.7; o.sy = tw; }
      o.sx = c < 0.42 ? -0.15 * ease(c / 0.42) : 0.38 * sin(PI * clamp((c - 0.42) / 0.5)); o.open = 0.8; o.mood = 1; break;
    }
    case 'bite': {                                                               // terjang lalu katup
      const c = u % 1, f = c < 0.35 ? -0.35 * ease(c / 0.35) : c < 0.55 ? -0.35 + 1.35 * ease((c - 0.35) / 0.2) : 1 - ease((c - 0.55) / 0.45);
      o.a0x = o.a1x = -1.35 - f * 0.3; o.a0z = 0.18; o.a1z = -0.18; o.a0e = o.a1e = -0.5 + f * 0.4; o.sx = 0.15 + f * 0.38; o.hx = -0.15 + f * 0.25; o.bz = f * 0.22;
      o.l0x = -max(0, f) * 0.5; o.l0k = max(0, f) * 0.5; o.l1x = max(0, f) * 0.3; o.open = c < 0.5 ? 1 : 0.1; o.mood = 1; break;
    }
    case 'angry': { const st = pulse(u, 0.55, 0.3, 0); o.l0x = -st * 0.6; o.l0k = st * 0.9; o.a0z = -1.0; o.a1z = 1.0; o.a0x = o.a1x = -0.4 - st * 0.4; o.a0e = o.a1e = -1.6; o.hz = sin(u * 9 + s) * 0.14; o.bx = sin(t * 27 + s) * 0.014; o.open = 0.7; o.mood = 1; break; }
    case 'sleep': o.hx = 0.38 + br * 3; o.hz = 0.3; o.sx = 0.12 + br * 2; o.a0z = -0.06; o.a1z = 0.06; o.by = k === 'K' ? 0.1 + sin(t * 0.9 + s) * 0.03 : 0; break;
    case 'sit':
      if (k === 'K') { o.by = -0.36 + sin(t * 1.1 + s) * 0.02; o.hx = 0.22 + wob(t * 0.5, s) * 0.12; o.hy = wob(t * 0.4, s + 1) * 0.45; o.a0x = o.a1x = -0.35; }
      else { o.l0x = o.l1x = -1.5; o.l0k = o.l1k = 0.1; o.by = -0.7; o.a0x = o.a1x = -0.3; }
      break;
    case 'awake': {                                                              // bangun duduk: kedut lalu sentak
      const r = back((u - 0.15) * 1.6);
      o.by = -0.7; o.l0x = o.l1x = -1.5; o.brx = -1.2 * (1 - r); o.hx = -0.15 * r + (1 - r) * 0.2; o.hz = sin(u * 22) * 0.2 * clamp(1 - u); o.a1x = -1.3 * r; o.a0x = -0.9 * r; o.open = r; o.mood = 1; break;
    }
    case 'fall': {
      const f = clamp(u * 1.7), q = f * f, hop = u > 0.6 ? max(0, sin((u - 0.6) * 9)) * Math.exp(-(u - 0.6) * 5) : 0;
      o.brx = -1.45 * q + hop * 0.12; o.by = 0.1 * q + hop * 0.12; o.a0x = o.a1x = -2.2 * (1 - q) - 0.3; o.a0z = -0.9; o.a1z = 0.9; o.l0x = -0.5 * (1 - q); o.l1k = 0.5 * (1 - f); o.open = 1; o.mood = -1; o.hx = -0.3 * (1 - q); break;
    }
    case 'getup': {
      const r = ease(u / 1.4);
      o.brx = -1.45 * (1 - r); o.by = 0.1 * (1 - r) - sin(PI * r) * 0.18; o.sx = 0.17 + sin(PI * r) * 0.7; o.l0x = -sin(PI * r) * 1.1; o.l0k = sin(PI * r) * 1.5; o.a0x = -1.2 + sin(PI * r) * 0.9; o.hx = sin(PI * r) * 0.3; break;
    }
    case 'lie': o.brz = PI / 2; o.bx = 0.85; o.by = 0.2; o.a0x = o.a1x = 0; o.a0z = -0.1; o.a1z = 0.1; o.a0e = o.a1e = -0.1; o.sx = br; o.sz = 0; o.hx = o.hy = o.hz = 0; o.open = 0.15 + pulse(t, 4, 0.5, s) * 0.3; break;
    case 'sink': { walkCycle(o, t * 2.2 + s, 0.25, 0.5); o.by = -0.2 - 0.5 * ease(u / 2); o.brz = wob(t * 1.6, s) * 0.14; o.a0x = -2.2 + wob(t * 3, s) * 0.5; o.a1x = -2.0 + wob(t * 2.6, s + 2) * 0.5; o.open = 0.7; break; }
    case 'hurt': walk(); o.l0x *= 0.5; o.l1x *= 0.5; o.sz = 0.2 + wob(t, s) * 0.06; o.hz = -0.25 + wob(t * 1.4, s) * 0.14; o.a1x = -0.3 + wob(t * 1.1, s) * 0.15; o.open = 0.55; break;
    case 'think': o.hz = 0.22; o.hx = -0.08; o.a1x = -0.7; o.a1z = -0.15; o.a1e = -2.1; o.hy = 0.15; break;
    case 'shrug': { const r = back(u * 2.5); o.a0z = -0.75 * r; o.a1z = 0.75 * r; o.a0x = o.a1x = -0.45 * r; o.a0e = o.a1e = -1.2 * r; o.hz = 0.24 * r; o.by += 0.03 * r; break; }
    case 'cheer': { const h = abs(sin(u * 7 + s)); o.a0x = o.a1x = -2.7; o.a0z = -0.35 - h * 0.2; o.a1z = 0.35 + h * 0.2; o.a0e = o.a1e = -0.3; o.by += h * 0.2; o.open = 0.9; o.hx = -0.2; o.mood = 0.5; break; }
    case 'point': { const r = back(u * 2.5); o.a1x = -1.55 * r; o.a1e = -0.1; o.sx += 0.08 * r; o.open = 0.4 * abs(sin(t * 8)); break; }
    case 'throw': { const c = u < 0.45 ? -2.7 * ease(u / 0.45) : -2.7 + 2.4 * ease((u - 0.45) / 0.2); o.a1x = u > 1.2 ? -0.2 : c; o.a1e = -0.4; o.sy = u < 0.45 ? 0.45 * ease(u / 0.45) : 0.45 - 0.9 * ease((u - 0.45) / 0.2); if (u > 1.0) { o.open = abs(sin(t * 12)); o.by += abs(sin(u * 9)) * 0.12; } break; }
    case 'strike': { const c = u < 0.55 ? -2.9 * ease(u / 0.55) : -2.9 + 1.6 * ease((u - 0.55) / 0.14); o.a1x = c; o.a1e = -0.7; o.a0x = -1.4; o.a0e = -0.3; o.sx = u < 0.55 ? -0.18 * ease(u / 0.55) : 0.25; o.l0x = -0.35; o.l0k = 0.35; o.open = 0.8; o.mood = 1; break; }
    case 'stare': o.hy = 0; o.hz = 0.3 * ease(u * 2); o.hx = 0.02; o.a0x = -0.8; o.a1x = -0.7; o.open = 0.45; break;
    case 'human': o.by = 0.14 * (1 - ease(u / 1.2)); o.bx = 0; o.brz = 0; { const g = sin(PI * clamp((u - 1.1) / 2)); o.hx = 0.35 * g; o.a0x = -1.1 * g; o.a1x = -1.1 * g; o.a0e = o.a1e = -0.6 * g; } break;
  }
  return o;
}

export function apply(c, o) {
  const B = c.body; B.position.set(o.bx, o.by, o.bz); B.rotation.set(o.brx, o.bry, o.brz);
  if (c.spine) c.spine.rotation.set(o.sx, o.sy, o.sz);
  if (c.head) c.head.rotation.set(o.hx, o.hy, o.hz);
  const a = c.arms, l = c.legs;
  if (a[0]) { a[0].up.rotation.set(o.a0x, 0, o.a0z); a[0].lo.rotation.set(o.a0e, 0, 0); a[1].up.rotation.set(o.a1x, 0, o.a1z); a[1].lo.rotation.set(o.a1e, 0, 0); }
  if (l[0]) { l[0].up.rotation.set(o.l0x, 0, 0); l[0].lo.rotation.set(o.l0k, 0, 0); l[1].up.rotation.set(o.l1x, 0, 0); l[1].lo.rotation.set(o.l1k, 0, 0); }
}
export function blend(a, b, w) { if (w >= 1) return b; const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * w; return o; }
