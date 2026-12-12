import * as THREE from 'three';
import { glowSprite, sparks, smoke } from './props.js';
import { label, noGround, setSky, rng, stars, earth } from './space.js';
import { cross, ruler, arrow } from './fall.js';
import { slab, line, puffClouds, tick, balloon } from './whale.js';
import { droplets } from './cloud.js';
import { gauge } from './space.js';
import { crowd } from './crowd.js';
import { hero, SUPER, FLAIL } from './ketapel.js';
import { chili, thumb, button, bubble, cursor, thermo } from './sambal.js';
import { rush } from './kerupuk.js';
import { rope } from './hippo.js';
import { house } from './petir.js';
import { pane, shock, tower, skyline, airdots, tnt } from './kaca.js';
import { cannon, tank } from './props.js';
import { bulb } from './hamster.js';
import { track, posts } from './kura.js';
import { acacia, car } from './props.js';
import { building } from './fall.js';
import { lerp, smooth, easeOut, easeIn, easeInOut, range, V, cam, place, shake } from './anim.js';
import { DURATION, CAPTIONS, BOUNDS } from './timing.js';
export { DURATION, CAPTIONS };
export const FADES = [[11.66, 11.99, 12.16, 12.43]];

// =============== helpers ===============
const mk = (ctx, sh = 14, sun = [-8, 14, 11], I = 2.1) => ctx.makeStage({ shadowSize: sh, sunDir: sun, sun: I });
const tagAt = (scene, text, h, color, x, y, z) => { const s = label(text, h, color); s.position.set(x, y, z); scene.add(s); return s; };
const out = (scene, camera, update) => ({ scene, camera, update });
const popH = (s, h, p) => { const k = lerp(1.6, 1, p); s.visible = p > 0; s.scale.set(h * 4 * k, h * k, 1); };
const popO = (o, p, s = 1) => { o.visible = p > 0; o.scale.setScalar(s * lerp(1.7, 1, p)); };
const add = (scene, o, x, y, z, s = 1) => { o.position.set(x, y, z); o.scale.setScalar(s); scene.add(o); return o; };
function studio(ctx, c, floor, sh = 14) { const scene = mk(ctx, sh); setSky(scene, c[0], c[1], c[2], floor); scene.add(slab(90, 0.4, 90, floor, [0, -0.21, 0], 0.1, { roughness: 1 })); return scene; }
const BLUE = [0x1a2c4c, 0x2f4d7c, 0x6a8ab8], WARM = [0x6e2f14, 0xc4702a, 0xffd59a], SKY = [0x1f63c0, 0x62a8ec, 0xd9f0ff], RED = [0x2a0508, 0x7a1612, 0xe0663a];
const warn = (scene) => { const sign = new THREE.Group(); const tri = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.18, 3), new THREE.MeshStandardMaterial({ color: 0xffc21f, emissive: 0xff9a00, emissiveIntensity: 0.8 })); tri.rotation.x = Math.PI / 2; tri.rotation.y = Math.PI; sign.add(tri); scene.add(sign); const ex = tagAt(scene, '!', 1, '#2a1400', 0, 0, 0); return (y, s) => { sign.visible = ex.visible = s > 0; sign.scale.setScalar(s); sign.position.set(0, y, 0); ex.position.set(0, y - 0.15 * s, 0.6); ex.scale.set(4.6 * s, 1.15 * s, 1); }; };

// put a sprite at a fixed screen spot (ny: -1 bottom .. 1 top), d units in front of the camera
const pin = (c, sp, ny, d = 16) => { c.updateMatrixWorld(true); sp.position.copy(V(0, ny, 0.5).unproject(c).sub(c.position).normalize().multiplyScalar(d).add(c.position)); };



// =============== scene helpers ===============
const day = (ctx, sh = 22) => studio(ctx, SKY, 0x8fcf6a, sh);
const put = (scene, o, x, y, z, s = 1, ry = 0) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = ry; o.userData.y0 = y; scene.add(o); return o; };
const startLine = (scene, x) => { const l = slab(0.25, 0.03, 5, 0xffffff, [x, 0.07, 0], 0); l.castShadow = false; scene.add(l); return l; };
const sweat = (scene) => glowSprite(0x8fd8ff, 1);

// =============== kaca helpers ===============
const NIGHT = [0x0c1630, 0x1b2c52, 0x3c5688];
const camX = (c, t, T, x0, x1, d, y = 5, ty = 4.5, lz = -3) => { const x = lerp(x0, x1, t / T); place(c, [x, y, d], [x, ty, lz]); };
function cannonAt(scene, x, z, K) { const c = cannon(); c.scale.setScalar(K); c.position.set(x, 0.2, z); scene.add(c); c.x0 = x; c.mz = [x + 1.05 * K, 0.2 + 0.58 * K, z]; return c; }
const recoil = (c, t, K) => { c.position.x = c.x0 - (t > 0 && t < 0.6 ? 0.3 * K * Math.sin(Math.PI * t / 0.6) : 0); };
function fx(scene, x, y, z, k = 1) {
  const fl = glowSprite(0xffd27a, 3.2 * k); fl.position.set(x, y, z); scene.add(fl);
  const sp = sparks(80, { speed: 7 * k, spread: 0.7, gravity: -2, life: 0.8, size: 0.12, seed: 4, dir: V(1, 0.1, 0), color: [1, 0.8, 0.35] }); sp.position.set(x, y, z); scene.add(sp);
  const sm = smoke(12, 5, { size: 0.9 * k, rise: 0.4, spread: 1.0 * k, life: 2.4, drift: V(0.8, 0.3, 0) }); sm.position.set(x, y, z); scene.add(sm);
  const sh = shock(); sh.position.set(x, y, z + 0.2); scene.add(sh);
  return { sh, upd(t, speed = 4.0, R = 14) { const on = t > 0; fl.visible = on && t < 0.22; fl.material.opacity = 1 - range(t, 0, 0.22); sp.visible = sm.visible = on; if (on) { sp.update(t); sm.update(t); } const r = speed * Math.max(t, 0); sh.visible = on; sh.set(r, 0.9 * (1 - range(r, R * 0.3, R))); return r; } };
}
const dist2 = (x, y, px, py) => Math.hypot(x - px, y - py);

// 1 hook
function s1(ctx) { const scene = day(ctx, 26); const sky = skyline({ x0: -16, x1: 18, z: -18 }); scene.add(sky); const K = 2.2; const cn = cannonAt(scene, -2.6, 0, K); const f = fx(scene, ...cn.mz, 1.2); const tag = tagAt(scene, 'SEMUA KACA?', 1.7, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { recoil(cn, t - 0.9, K); f.upd(t - 0.9, 4.2, 16); popH(tag, 1.7, easeOut(range(t, 1.5, 1.75))); camX(c, t, 3.9, -1, 0.5, 27, 5.5, 5, -3); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 2 many people think one boom breaks the city windows
function s2(ctx) { const scene = day(ctx, 18); const cr = crowd(60, (i, t, r) => ({ x: (i % 10 - 4.5) * 1.0 + (r[0] - 0.5) * 0.5, y: Math.max(0, Math.sin(t * 8 + r[1] * 6)) * 0.2, z: 2 - Math.floor(i / 10) * 1.05, yaw: (r[2] - 0.5) * 0.7, s: 1.1 }), 22); scene.add(cr);
  const bb = add(scene, bubble(7.4, 5.2, 0x1d4a8a), 0, 8.2, -4); const cn = cannon(); cn.scale.setScalar(1.2); cn.position.set(-2.4, 6.9, -3.4); scene.add(cn); const sh = shock(); sh.position.set(-1.2, 7.4, -3.3); scene.add(sh); const tag = tagAt(scene, 'SEMUA PECAH?', 1.7, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { cr.update(t); const q = easeOut(range(t, 0.2, 0.45)); popO(bb, q); cn.visible = sh.visible = q > 0.5; const r = range(t, 0.7, 2.6) * 3.4; sh.set(r, 0.9 * (1 - r / 3.6)); popH(tag, 1.7, easeOut(range(t, 1.0, 1.25))); place(c, [lerp(1, 0, t / 3.1), 7.0, 28], [lerp(1, 0, t / 3.1), 5.0, -2]); pin(c, tag, 0.72); return { bloom: 0.3 }; }); }
// 3 imagined: every window in the city cracks
function s3(ctx) { const scene = studio(ctx, NIGHT, 0x26344e, 26); const sky = skyline({ x0: -16, x1: 18, z: -16 }); scene.add(sky); const tag = tagAt(scene, 'SELURUH KOTA?', 1.7, '#ff9a8a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const fr = lerp(-16, 18, range(t, 0.3, 2.3)); sky.set((x) => x < fr); popH(tag, 1.7, easeOut(range(t, 1.0, 1.25))); camX(c, t, 2.6, -3, 3, 30, 7, 6, -6); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 4 so loud!
function s4(ctx) { const scene = day(ctx, 22); const K = 2.2; const cn = cannonAt(scene, -3.6, 0, K); const f = fx(scene, ...cn.mz, 1.2); const h = hero(1.5); h.position.set(3.4, 1.35, 1.2); h.rotation.y = -0.4; scene.add(h); const tag = tagAt(scene, 'KERAS SEKALI!', 1.8, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { recoil(cn, t - 0.4, K); const r = f.upd(t - 0.4, 6.0, 14); const sc = t > 0.4 ? 1 : 0; h.pose({ rSh: [-2.7, 0, -0.55], lSh: [-2.7, 0, 0.55], rEl: [-0.9, 0, 0], lEl: [-0.9, 0, 0] }); popH(tag, 1.8, easeOut(range(t, 0.55, 0.8))); camX(c, t, 2.5, -1.2, -0.6, 27, 5.5, 4.2, -1); pin(c, tag, 0.84); return { bloom: 0.35 }; }); }
// 5 Tapi: the shock wave fades fast
function s5(ctx) { const scene = studio(ctx, NIGHT, 0x26344e, 24); const K = 1.8; const cn = cannonAt(scene, -5.2, 0, K); const f = fx(scene, ...cn.mz, 1.0); const tag = tagAt(scene, 'MELEMAH CEPAT', 1.6, '#ff9a8a', 0, 0, 0); const dn = arrow(0xff5a4a, 1.4); dn.position.set(3.0, 7.2, 0.5); dn.rotation.z = Math.PI; scene.add(dn); const c = cam(46);
  return out(scene, c, (t) => { recoil(cn, t - 0.15, K); f.upd(t - 0.15, 3.0, 12); const k = easeOut(range(t, 1.0, 1.9)); dn.visible = k > 0.02; dn.set(2.6 * k); popH(tag, 1.6, easeOut(range(t, 0.9, 1.15))); camX(c, t, 3.4, -2, -1, 29, 5.5, 4.4, -1); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 6 an explosion squeezes the air around it
function s6(ctx) { const scene = studio(ctx, NIGHT, 0x26344e, 24); const dots = airdots(240, 6.0); dots.position.set(0, 5.0, 0); scene.add(dots); const fl = glowSprite(0xffd27a, 3.0); fl.position.set(0, 5.0, 0.4); scene.add(fl); const tag = tagAt(scene, 'UDARA TERTEKAN', 1.6, '#8fe4ff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const Rf = easeOut(range(t, 0.3, 2.2)) * 5.4; dots.update(Rf); fl.material.opacity = 1 - range(t, 0.3, 0.9); fl.visible = t > 0.25 && t < 0.9; popH(tag, 1.6, easeOut(range(t, 0.9, 1.15))); camX(c, t, 2.5, -0.5, 0.5, 31, 5.2, 5, 0); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 7 the pressure, not the sound, breaks the glass
function s7(ctx) { const scene = studio(ctx, NIGHT, 0x26344e, 24); const p = pane(3.4, 4.2); p.position.set(0.8, 4.6, 0); p.rotation.y = -0.35; scene.add(p); const as = []; for (let i = 0; i < 3; i++) { const a = arrow(0xff5a4a, 1.2); a.rotation.z = -Math.PI / 2; a.position.set(-5.0, 3.4 + i * 1.2, 0.6); scene.add(a); as.push(a); } const t1 = tagAt(scene, 'TEKANAN', 1.7, '#ff9a8a', 0, 0, 0), t2 = tagAt(scene, 'BUKAN SUARA', 1.6, '#8fe4ff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = easeOut(range(t, 0.3, 1.0)); as.forEach((a, i) => { a.visible = k > 0.02; a.set(2.4 * k); a.position.x = -4.6 + 0.5 * Math.sin(t * 8 + i) * k; }); p.position.x = 0.8 + 0.06 * Math.sin(t * 40) * range(t, 1.2, 2.9) * (t < 3.05 ? 1 : 0); p.crack(range(t, 2.5, 3.0)); p.shatter(t - 3.05); popH(t1, 1.7, easeOut(range(t, 0.2, 0.45)) * (t < 1.2 ? 1 : 0)); popH(t2, 1.6, easeOut(range(t, 1.2, 1.45))); camX(c, t, 3.7, -1.8, -1.2, 26, 5.2, 4.4, 0); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 8 normal window breaks at about 0.5 - 1 psi
function s8(ctx) { const scene = studio(ctx, NIGHT, 0x26344e, 24); const col = slab(0.9, 7, 0.5, 0x1a2640, [-3.6, 3.5, 0], 0.1); scene.add(col); const fill = slab(0.7, 7, 0.4, 0xff5a4a, [-3.6, 0, 0.1], 0.05); scene.add(fill); const marks = [['0,5 PSI', 0.5], ['1 PSI', 1.0]].map(([tx, v]) => { const l = label(tx, 0.7, '#ffffff'); l.position.set(-0.9, v * 6.4 + 0.3, 0.5); scene.add(l); const tk = slab(1.2, 0.08, 0.2, 0xffffff, [-3.6, v * 6.4 + 0.3, 0.3], 0); scene.add(tk); return l; });
  const p = pane(3.0, 3.8); p.position.set(3.4, 4.8, 0); scene.add(p); const tag = tagAt(scene, 'PECAH DI ±1 PSI', 1.5, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const v = easeInOut(range(t, 0.6, 2.2)) * 0.8; const h = Math.max(0.01, v * 6.4); fill.scale.y = h / 7; fill.position.y = h / 2 + 0.3 - 0.0; p.crack(range(t, 1.2, 1.55)); p.shatter(t - 1.6); popH(tag, 1.5, easeOut(range(t, 2.5, 2.75))); camX(c, t, 4.5, -0.2, 0.8, 26, 5.2, 4.6, 0); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 9 farther away, the pressure drops sharply
function s9(ctx) { const scene = studio(ctx, NIGHT, 0x26344e, 26); const K = 1.8; const cn = cannonAt(scene, -4.6, 0, K); const f = fx(scene, ...cn.mz, 1.0); const xs = [-0.4, 1.9, 4.2, 6.4], hs = [3.0, 1.8, 1.0, 0.55], ps = xs.map(x => { const p = pane(1.4, 1.8); p.position.set(x, 1.1, 0); scene.add(p); return p; }); const bars = xs.map((x, i) => { const b = slab(0.7, hs[i], 0.4, 0xff5a4a, [x, 3.6 + hs[i] / 2, 0], 0.05); scene.add(b); return b; }); const th = slab(8.5, 0.07, 0.1, 0xffffff, [3, 3.6 + 1.4, 0.3], 0); scene.add(th);
  const t1 = tagAt(scene, 'MAKIN JAUH', 1.6, '#ffe27a', 0, 0, 0), t2 = tagAt(scene, 'TURUN DRASTIS', 1.6, '#ff9a8a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { recoil(cn, t - 0.2, K); const r = f.upd(t - 0.2, 4.4, 13); ps.forEach((p, i) => { const d = xs[i] - cn.mz[0]; p.shatter(i < 2 && r > d ? t - 0.2 - d / 4.4 : 0); }); bars.forEach((b, i) => { const k = easeOut(range(t, 0.5 + i * 0.35, 0.9 + i * 0.35)); b.scale.y = Math.max(0.001, k); b.position.y = 3.6 + hs[i] * k / 2; }); popH(t1, 1.6, easeOut(range(t, 1.0, 1.25)) * (t < 2.6 ? 1 : 0)); popH(t2, 1.6, easeOut(range(t, 2.6, 2.85))); camX(c, t, 4.3, 0, 0.5, 33, 5.5, 3.4, 0); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 10 a study of explosions on the ground
function s10(ctx) { const scene = day(ctx, 22); const tn = add(scene, tnt(1), -5.2, 0.1, 0, 1.0); const g = glowSprite(0xffa040, 5); g.position.set(-5.2, 1.6, 0.8); scene.add(g); const sp = sparks(90, { speed: 6, spread: 1.2, gravity: -5, life: 1.0, size: 0.14, seed: 6, dir: V(0.3, 1, 0), color: [1, 0.8, 0.35] }); sp.position.set(-5.2, 1.4, 0); scene.add(sp); const posts = [[-1.2, 'D'], [3.0, '2D']].map(([x, tx]) => { const p = slab(0.18, 4.2, 0.18, 0xffffff, [x, 2.1, -0.5], 0); scene.add(p); const l = label(tx, 1.0, '#ffe27a'); l.position.set(x, 4.9, -0.5); scene.add(l); return l; });
  const sc = slab(3.0, 0.04, 2.2, 0x2a2a2a, [-5.2, 0.05, 0.3], 0.05); sc.visible = false; scene.add(sc); const sm = smoke(16, 5, { size: 1.9, rise: 0.8, spread: 1.8, life: 6.0, drift: V(0.3, 0.4, 0), opacity: 0.75 }); sm.position.set(-5.2, 1.0, 0.3); scene.add(sm); const bar = slab(8.2, 0.1, 0.1, 0xffffff, [-1.1, 0.3, 1.2], 0); scene.add(bar); const t1 = tagAt(scene, 'STUDI LEDAKAN', 1.5, '#ffe27a', 0, 0, 0), t2 = tagAt(scene, 'JARAK 2 KALI LIPAT', 1.3, '#8fe4ff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const s = t - 0.7; g.visible = s > 0 && s < 0.4; g.material.opacity = 1 - range(s, 0, 0.4); sp.visible = s > 0; if (s > 0) { sp.update(s); sm.update(s); } else sm.update(-1); tn.visible = s < 0.1; sc.visible = s > 0.1; posts.forEach((l, i) => { l.visible = t > 0.4 + i * 0.5; }); bar.scale.x = Math.max(0.01, easeOut(range(t, 0.5, 1.4))); popH(t1, 1.5, easeOut(range(t, 0.2, 0.45)) * (t < 2.8 ? 1 : 0)); popH(t2, 1.3, easeOut(range(t, 3.0, 3.25))); camX(c, t, 4.5, -1.5, -0.5, 34, 6, 2.6, 0); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 11 pressure left: about a third
function s11(ctx) { const scene = studio(ctx, NIGHT, 0x26344e, 24); const b1 = slab(1.8, 6, 0.8, 0xff5a4a, [-2.6, 3.3, 0], 0.08); const b2 = slab(1.8, 6, 0.8, 0xffa040, [2.6, 3.3, 0], 0.08); scene.add(b1, b2); const l1 = tagAt(scene, '100%', 1.3, '#ffffff', -2.6, 7.0, 0.6), l2 = tagAt(scene, '33%', 1.3, '#ffffff', 2.6, 3.4, 0.6); const tag = tagAt(scene, 'SEPERTIGA!', 1.8, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const k = easeInOut(range(t, 0.6, 2.2)); const h = lerp(6, 2, k); b2.scale.y = h / 6; b2.position.y = 0.3 + h / 2; l2.position.y = 0.3 + h + 0.9; popH(tag, 1.8, easeOut(range(t, 1.9, 2.15))); camX(c, t, 3.2, -0.5, 0.5, 24, 5.2, 4.2, 0); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 12 real example: about 30 lb (14 kg) of TNT
function s12(ctx) { const scene = studio(ctx, RED, 0x6a3428); const tn = add(scene, tnt(1.6), 0, 3.6, 0, 1.6); const pad = slab(5, 0.6, 3, 0x5a3b22, [0, 3.0, 0], 0.1); scene.add(pad); const t0 = tagAt(scene, 'CONTOH NYATA', 1.4, '#ffe27a', 0, 0, 0), t1 = tagAt(scene, '30 PON TNT', 1.7, '#ffe27a', 0, 0, 0), t2 = tagAt(scene, '± 14 KG', 1.8, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { tn.rotation.y = 0.5 * Math.sin(t * 0.8); popH(t0, 1.4, easeOut(range(t, 0.15, 0.4)) * (t < 1.7 ? 1 : 0)); popH(t1, 1.7, easeOut(range(t, 1.9, 2.15)) * (t < 3.7 ? 1 : 0)); popH(t2, 1.8, easeOut(range(t, 3.8, 4.05))); place(c, [lerp(1.0, 0, t / 5.0), 5.4, 23], [lerp(1.0, 0, t / 5.0), 4.2, 0]); pin(c, t0, 0.84); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.35 }; }); }
// 13 near an apartment block with 738 windows
function s13(ctx) { const scene = day(ctx, 40); const tw = tower(18, 10, { cw: 1.15, ch: 1.5, color: 0xd9a577, seed: 11 }); tw.position.set(0, 0, 0); scene.add(tw); const t0 = tagAt(scene, 'APARTEMEN', 1.4, '#ffe27a', 0, 0, 0), t1 = tagAt(scene, '738 JENDELA', 1.7, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { popH(t0, 1.4, easeOut(range(t, 0.3, 0.55)) * (t < 1.6 ? 1 : 0)); popH(t1, 1.7, easeOut(range(t, 1.7, 1.95))); place(c, [lerp(-1.5, 1.5, t / 3.8), 9.5, 54], [lerp(-1.5, 1.5, t / 3.8), 8.2, 0]); pin(c, t0, 0.88, 16); pin(c, t1, 0.88, 16); return { bloom: 0.2 }; }); }
// 14 only 53 broke
function s14(ctx) { const scene = day(ctx, 40); const tw = tower(18, 10, { cw: 1.15, ch: 1.5, color: 0xd9a577, seed: 11 }); scene.add(tw); const rr = rng(21); const order = tw.pos.map((p, i) => [rr() + (p[0] > 0 ? 0.6 : 0), i]).sort((a, b) => a[0] - b[0]).map(a => a[1]); const rank = []; order.forEach((idx, k) => { rank[idx] = k; }); const tag = tagAt(scene, '53 DARI 738', 1.7, '#ff9a8a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const nb = Math.floor(easeOut(range(t, 0.4, 1.7)) * 13); tw.set((i) => rank[i] < nb); popH(tag, 1.7, easeOut(range(t, 0.45, 0.7))); place(c, [lerp(-1.5, 1.5, t / 2.1), 9.5, 54], [lerp(-1.5, 1.5, t / 2.1), 8.2, 0]); pin(c, tag, 0.88, 16); return { bloom: 0.2 }; }); }
// 15 most were the windows facing the blast
function s15(ctx) { const scene = day(ctx, 40); const A = tower(8, 9, { cw: 1.15, ch: 1.5, color: 0xd9a577, seed: 4 }), B = tower(8, 9, { cw: 1.15, ch: 1.5, color: 0xcf9a70, seed: 5 }); A.rotation.y = -0.75; B.rotation.y = 0.75; A.position.set(-3.4, 0, 0); B.position.set(3.4, 0, 0); scene.add(A, B); const rr = rng(8); const fl = glowSprite(0xffa040, 9); fl.position.set(-14, 4, 3); scene.add(fl); const sh = shock(); sh.position.set(-14, 4, 3); scene.add(sh); const tag = tagAt(scene, 'MENGHADAP LEDAKAN', 1.4, '#ffe27a', 0, 0, 0); const c = cam(46); const ra = A.pos.map(() => rr()), rb = B.pos.map(() => rr());
  return out(scene, c, (t) => { const k = range(t, 0.3, 1.6); A.set((i) => ra[i] < 0.85 * k); B.set((i) => rb[i] < 0.05 * k); const r = easeOut(range(t, 0.1, 1.5)) * 12; sh.set(r, 0.9 * (1 - r / 13)); fl.material.opacity = 1 - range(t, 0.1, 0.9); popH(tag, 1.4, easeOut(range(t, 0.9, 1.15))); place(c, [lerp(-1, 1, t / 2.9), 10.5, 40], [lerp(-1, 1, t / 2.9), 7.0, 0]); pin(c, tag, 0.86, 16); return { bloom: 0.3 }; }); }
// 16 so, can it break every window in the city?
function s16(ctx) { const scene = day(ctx, 26); const sky = skyline({ x0: -16, x1: 18, z: -12 }); scene.add(sky); const K = 2.4; const cn = cannonAt(scene, -3.4, 0, K); const q = tagAt(scene, '?', 5.0, '#ffd23c', 3.0, 10.5, 0); const tag = tagAt(scene, 'SEMUA KACA DI KOTA?', 1.4, '#ffe27a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const p = easeOut(range(t, 0.4, 0.7)); q.scale.set(5.0 * 4 * lerp(1.6, 1, p), 5.0 * lerp(1.6, 1, p), 1); q.visible = p > 0; popH(tag, 1.4, easeOut(range(t, 1.2, 1.45))); camX(c, t, 4.5, -1.5, -0.5, 27, 5.8, 5, -3); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 17 no, not all of them
function s17(ctx) { const scene = day(ctx, 26); const sky = skyline({ x0: -16, x1: 18, z: -12 }); scene.add(sky); const K = 2.4; const cn = cannonAt(scene, -3.4, 0, K); const x = cross(9); x.position.set(1.0, 6.0, 4); x.visible = false; scene.add(x); const tag = tagAt(scene, 'TIDAK SEMUANYA!', 1.7, '#ff9a8a', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { const q = easeOut(range(t, 0.1, 0.4)); x.visible = q > 0; x.scale.setScalar(lerp(1.8, 1, q)); popH(tag, 1.7, easeOut(range(t, 0.3, 0.55))); camX(c, t, 1.7, -1.1, -0.7, 27, 5.8, 5, -3); pin(c, tag, 0.84); return { bloom: 0.3 }; }); }
// 18 only the near windows, facing the boom
function s18(ctx) { const scene = day(ctx, 28); const sky = skyline({ x0: -16, x1: 18, z: -12 }); scene.add(sky); const K = 2.4; const cn = cannonAt(scene, -3.4, 0, K); const f = fx(scene, ...cn.mz, 1.2); const t1 = tagAt(scene, 'YANG DEKAT', 1.7, '#ffe27a', 0, 0, 0), t2 = tagAt(scene, 'MENGHADAP DENTUMAN', 1.3, '#8fe4ff', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { recoil(cn, t - 0.1, K); const r = f.upd(t - 0.1, 4.6, 16); sky.set((x, y) => { const d = dist2(x, y, cn.mz[0], cn.mz[1]); return d < Math.min(r, 8.5); }); popH(t1, 1.7, easeOut(range(t, 0.5, 0.75)) * (t < 1.5 ? 1 : 0)); popH(t2, 1.3, easeOut(range(t, 1.5, 1.75))); camX(c, t, 3.0, -1.5, -0.5, 27, 5.8, 5, -3); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 19 how far is your own window safe?
function s19(ctx) { const scene = day(ctx, 24); const h = house(1.5); h.position.set(3.2, 0, -1); scene.add(h); h.lights(1); const cn = cannonAt(scene, -6.4, 0, 1.4); const bar = slab(9.6, 0.1, 0.1, 0xffffff, [-0.2, 0.3, 2.0], 0); scene.add(bar); const bb = add(scene, bubble(3.0, 2.6), 1.0, 7.6, 1); const q = label('? M', 1.4, '#2a1008'); q.position.set(1.0, 7.6, 1.7); scene.add(q); const t1 = tagAt(scene, 'MENURUTMU?', 1.5, '#ffe27a', 0, 0, 0), t2 = tagAt(scene, 'AMAN SEJAUH?', 1.5, '#7dffa0', 0, 0, 0); const c = cam(46);
  return out(scene, c, (t) => { bar.scale.x = Math.max(0.01, easeOut(range(t, 0.4, 1.6))); const k = easeOut(range(t, 1.1, 1.4)); popO(bb, k); q.visible = k > 0; popH(t1, 1.5, easeOut(range(t, 0.2, 0.45)) * (t < 1.0 ? 1 : 0)); popH(t2, 1.5, easeOut(range(t, 1.1, 1.35))); camX(c, t, 4.0, -0.4, 0.4, 35, 6.5, 3.6, 0); pin(c, t1, 0.84); pin(c, t2, 0.84); return { bloom: 0.3 }; }); }
// 20 CTA
function s20(ctx) {
  const scene = studio(ctx, [0x14103a, 0x3a2a8a, 0xb060c0], 0x2a2250); const th = add(scene, thumb(1), 0, 8.0, 0, 1.4); const sb = add(scene, button('SUBSCRIBE', 0xe81c1c, 6, 1.5), 0, 5.4, 0); const fw = add(scene, button('+ FOLLOW', 0x1f8fff, 4.6, 1.3), 0, 3.4, 0); const cm = add(scene, bubble(5.6, 1.5, 0xffffff), 0, 1.4, 0); const ct = label('KOMEN', 1.1, '#2a1008'); ct.position.set(0, 1.4, 0.5); scene.add(ct);
  const cur = add(scene, cursor(1), 3.5, 2, 1.5); const sp = sparks(150, { speed: 8, spread: 3, gravity: -4, life: 1.2, size: 0.2, seed: 18, dir: V(0, 0.4, 1), color: [1, 0.85, 0.35] }); sp.position.set(0, 6, 0.5); scene.add(sp); const dec = pane(1.6, 2.0); dec.position.set(-3.4, 4.6, 0); scene.add(dec); const c = cam(46);
  return out(scene, c, (t) => { dec.rotation.y = Math.sin(t * 1.5) * 0.5; dec.crack(range(t, 0.6, 1.0)); dec.shatter(t - 1.2); popO(th, easeOut(range(t, 1.65, 1.9)), 1.4 * (1 + 0.05 * Math.sin(t * 9))); popO(sb, easeOut(range(t, 2.05, 2.3)), 1 - 0.1 * Math.sin(Math.PI * range(t, 2.45, 2.7))); popO(fw, easeOut(range(t, 3.0, 3.25)), 1 - 0.1 * Math.sin(Math.PI * range(t, 3.4, 3.65))); const q = easeOut(range(t, 0.1, 0.35)); popO(cm, q); ct.visible = q > 0; const m = easeInOut(range(t, 2.05, 2.4)), n = easeInOut(range(t, 3.0, 3.4)); cur.position.set(lerp(lerp(4, 1.6, m), 1.3, n), lerp(lerp(1.5, 5.3, m), 3.3, n), 1.2); sp.update(t - 2.05); place(c, [lerp(1.5, 0, t / 4.6), 5.3, 22], [lerp(1.5, 0, t / 4.6), 4.6, 0]); return { bloom: 0.4 }; });
}

const BUILD = [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, s13, s14, s15, s16, s17, s18, s19, s20];
export const SHOTS = BUILD.map((build, i) => ({ start: BOUNDS[i], end: i + 1 < BOUNDS.length ? BOUNDS[i + 1] : DURATION + 1, build }));
