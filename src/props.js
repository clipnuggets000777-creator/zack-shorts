import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { materials } from './materials.js';
import { glowTexture, rng } from './textures.js';

const shadow = o => { o.traverse(c => { if (c.isMesh) { c.castShadow = true; c.receiveShadow = true; } }); return o; };
const box = (w, h, d, mat, p = [0, 0, 0], r = [0, 0, 0]) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(...p); m.rotation.set(...r); return m;
};

// ---------- pistol (barrel along +x, muzzle at .muzzle) ----------
export function pistol() {
  const M = materials();
  const g = new THREE.Group();
  g.add(box(0.19, 0.036, 0.03, M.gun, [0, 0.03, 0]));
  for (let i = 0; i < 7; i++) g.add(box(0.003, 0.03, 0.031, M.gunDark, [-0.085 + i * 0.007, 0.032, 0]));
  g.add(box(0.05, 0.012, 0.031, M.gunDark, [0.02, 0.03, 0])); // ejection port
  g.add(box(0.17, 0.022, 0.026, M.gunDark, [0.005, 0.003, 0]));
  const grip = box(0.04, 0.115, 0.03, M.gunDark, [-0.065, -0.052, 0], [0, 0, 0.22]); g.add(grip);
  const tg = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.004, 8, 20, Math.PI), M.gunDark);
  tg.rotation.z = Math.PI; tg.position.set(-0.012, -0.008, 0); g.add(tg);
  g.add(box(0.004, 0.018, 0.006, M.gunDark, [-0.014, -0.015, 0], [0, 0, 0.3]));
  g.add(box(0.008, 0.008, 0.006, M.gunDark, [0.088, 0.052, 0]));
  g.add(box(0.012, 0.008, 0.02, M.gunDark, [-0.088, 0.052, 0]));
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.004, 16), M.mouth);
  bore.rotation.z = Math.PI / 2; bore.position.set(0.0955, 0.03, 0); g.add(bore);
  g.muzzle = new THREE.Vector3(0.1, 0.03, 0);
  return shadow(g);
}

// first person arm holding the pistol (pistol frame = arm frame)
export function gunArm() {
  const M = materials();
  const g = new THREE.Group();
  const gun = pistol(); g.add(gun);
  const hand = new THREE.Group(); g.add(hand);
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.05, 32, 24), M.skin);
  palm.scale.set(0.95, 1.1, 0.8); palm.position.set(-0.075, -0.06, 0); hand.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0115, 0.035, 4, 10), M.skin);
    f.rotation.x = Math.PI / 2; f.position.set(-0.045 - i * 0.004, -0.03 - i * 0.022, 0.026); hand.add(f);
  }
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.05, 4, 10), M.skin);
  th.rotation.set(0, 0, -1.2); th.position.set(-0.04, 0.0, -0.022); hand.add(th);
  const fa = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.45, 8, 20), M.skin);
  fa.rotation.z = 1.05; fa.position.set(-0.29, -0.2, 0); hand.add(fa);
  g.muzzle = gun.muzzle;
  return shadow(g);
}

// ---------- bullet (nose along +y) with mushroom morph ----------
export function bullet(scale = 1) {
  const M = materials();
  const A = [[0, 0], [0.0052, 0], [0.0057, 0.0015], [0.0057, 0.006], [0.0057, 0.0105], [0.0052, 0.0135], [0.0042, 0.016], [0.0026, 0.0178], [0, 0.0186]];
  const B = [[0, 0.001], [0.0052, 0.001], [0.006, 0.0025], [0.0068, 0.006], [0.0095, 0.0085], [0.0125, 0.0098], [0.0118, 0.0108], [0.006, 0.0112], [0, 0.0112]];
  const smoothP = (P) => { const c = new THREE.SplineCurve(P.map(([r, y]) => new THREE.Vector2(r, y))); return c.getPoints(28); };
  const mk = (P) => new THREE.LatheGeometry(smoothP(P), 64);
  const ga = mk(A), gb = mk(B);
  // jagged splatter on the mushroom
  const p = gb.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
    const rad = Math.hypot(x, z);
    if (rad > 0.0065) { const a = Math.atan2(z, x); const k = 1 + (Math.sin(a * 6) * 0.09 + Math.sin(a * 11 + 1.3) * 0.05) * ((rad - 0.0065) / 0.006); p.setX(i, x * k); p.setZ(i, z * k); }
  }
  ga.morphAttributes.position = [gb.attributes.position];
  ga.computeVertexNormals();
  const m = new THREE.Mesh(ga, M.copper.clone());
  m.material.emissive = new THREE.Color(0x7a2408);
  m.scale.setScalar(scale);
  m.morphTargetInfluences = [0];
  m.castShadow = true;
  return m;
}

// ---------- sword (blade along +y, origin at grip) ----------
export function sword() {
  const M = materials();
  const g = new THREE.Group();
  const bg = new THREE.BoxGeometry(0.05, 0.85, 0.008, 1, 16, 1);
  const p = bg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.425, t = y / 0.85;
    const w = t > 0.88 ? (1 - t) / 0.12 : 1 - t * 0.25;
    p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * (Math.abs(p.getX(i)) > 0.015 ? 0.35 : 1));
  }
  bg.translate(0, 0.425 + 0.09, 0); bg.computeVertexNormals();
  g.add(new THREE.Mesh(bg, M.steelBright));
  g.add(box(0.008, 0.6, 0.0095, M.steelDark, [0, 0.4, 0]));
  g.add(box(0.2, 0.022, 0.03, M.steelDark, [0, 0.08, 0]));
  const gr = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 12), M.leather); g.add(gr);
  const pm = new THREE.Mesh(new THREE.SphereGeometry(0.026, 16, 12), M.steelDark); pm.position.y = -0.08; g.add(pm);
  g.tip = new THREE.Vector3(0, 0.94, 0);
  return shadow(g);
}

// ---------- heater shield (front +z) ----------
export function shield() {
  const M = materials();
  const s = new THREE.Shape();
  s.moveTo(-0.27, 0.32); s.lineTo(0.27, 0.32);
  s.bezierCurveTo(0.29, 0.0, 0.2, -0.25, 0, -0.42);
  s.bezierCurveTo(-0.2, -0.25, -0.29, 0.0, -0.27, 0.32);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.014, bevelSegments: 3, curveSegments: 32 });
  // curve it a bit
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) - x * x * 0.5); }
  geo.computeVertexNormals();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, M.steel));
  const pts = s.getSpacedPoints(26);
  for (const q of pts) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), M.steelDark); r.position.set(q.x * 0.9, q.y * 0.9, 0.034 - q.x * q.x * 0.45); g.add(r); }
  return shadow(g);
}

// ---------- spiked mace (handle along +y, origin at grip) ----------
export function mace() {
  const M = materials();
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.62, 16), M.steelDark); h.position.y = 0.2; g.add(h);
  const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 16), M.leather); g.add(wrap);
  const head = new THREE.Group(); head.position.y = 0.53; g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.065, 32, 24), M.steel));
  const N = 22;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2, rr = Math.sqrt(1 - y * y), th = i * 2.39996;
    const dir = new THREE.Vector3(Math.cos(th) * rr, y, Math.sin(th) * rr);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.06, 12), M.steelBright);
    c.position.copy(dir.clone().multiplyScalar(0.085));
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    head.add(c);
  }
  g.head = head;
  return shadow(g);
}

// ---------- arrow (points +z, tip at origin) ----------
export function arrow() {
  const M = materials();
  const g = new THREE.Group();
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.74, 10), M.wood);
  sh.rotation.x = Math.PI / 2; sh.position.z = -0.42; g.add(sh);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.055, 4), M.steelDark);
  hd.rotation.x = Math.PI / 2; hd.position.z = -0.027; g.add(hd);
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.1), M.feather);
    const a = i * Math.PI * 2 / 3;
    f.rotation.set(0, 0, a); f.rotateX(Math.PI / 2); f.position.set(Math.cos(a) * 0.014, Math.sin(a) * 0.014, -0.72);
    g.add(f);
  }
  return shadow(g);
}

// ---------- bow (vertical, faces +z, grip at origin), dynamic draw ----------
export function bow() {
  const M = materials();
  const g = new THREE.Group();
  const L = 0.72;
  const limbMesh = new THREE.Mesh(new THREE.BufferGeometry(), M.woodDark); g.add(limbMesh);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 12), M.leather); g.add(grip);
  const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 1, 6), M.string);
  const s2 = s1.clone(); g.add(s1, s2);
  const tmp = new THREE.Vector3();
  function seg(m, a, b) {
    m.position.copy(a).add(b).multiplyScalar(0.5);
    tmp.subVectors(b, a); m.scale.set(1, tmp.length(), 1);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmp.normalize());
  }
  g.nock = new THREE.Vector3();
  g.update = (draw) => {
    const k = 0.1 + 0.16 * draw;
    const ys = L * (1 - 0.06 * draw);
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24 * 2 - 1;
      pts.push(new THREE.Vector3(0, t * ys, -k * t * t - 0.02 * Math.abs(t) ** 4 * (1 - draw)));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    limbMesh.geometry.dispose();
    limbMesh.geometry = new THREE.TubeGeometry(curve, 48, 0.011, 8, false);
    const top = pts[24], bot = pts[0];
    g.nock.set(0, 0.035, -k - 0.02 - 0.58 * draw);
    seg(s1, top, g.nock); seg(s2, bot, g.nock);
  };
  g.update(0);
  return shadow(g);
}

// ---------- wooden armor stand ----------
export function stand() {
  const M = materials();
  const g = new THREE.Group();
  g.add(box(0.075, 1.5, 0.075, M.wood, [0, 0.75, 0]));
  g.add(box(0.4, 0.06, 0.07, M.wood, [0, 1.38, 0]));
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + 0.5;
    const leg = box(0.06, 0.55, 0.06, M.wood);
    leg.position.set(Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2);
    leg.lookAt(Math.cos(a) * 2, 0.2, Math.sin(a) * 2); leg.rotateX(Math.PI / 2 - 0.65);
    g.add(leg);
    g.add(box(0.12, 0.05, 0.09, M.wood, [Math.cos(a) * 0.38, 0.025, Math.sin(a) * 0.38], [0, -a, 0]));
  }
  return shadow(g);
}

// ---------- effects ----------
let _glow;
export function glowSprite(color = 0xffffff, size = 1) {
  _glow = _glow || glowTexture();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glow, color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.setScalar(size);
  return s;
}

// deterministic spark burst: update(dt since burst)
export function sparks(count = 60, { speed = 2.5, spread = 1, gravity = -6, life = 0.6, color = [1, 0.75, 0.3], size = 0.02, seed = 9, dir = new THREE.Vector3(0, 0, 1) } = {}) {
  const r = rng(seed);
  _glow = _glow || glowTexture();
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size, map: _glow, vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  const V = [], Lf = [];
  const d = dir.clone().normalize();
  for (let i = 0; i < count; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(spread).add(d).normalize().multiplyScalar(speed * (0.3 + r() * 0.9));
    V.push(v); Lf.push(life * (0.4 + r() * 0.8));
  }
  pts.update = (t) => {
    for (let i = 0; i < count; i++) {
      const tt = Math.max(0, t), v = V[i];
      pos[i * 3] = v.x * tt; pos[i * 3 + 1] = v.y * tt + 0.5 * gravity * tt * tt; pos[i * 3 + 2] = v.z * tt;
      const a = t < 0 ? 0 : Math.max(0, 1 - tt / Lf[i]);
      col[i * 3] = color[0] * a * 3; col[i * 3 + 1] = color[1] * a * 3; col[i * 3 + 2] = color[2] * a * 3;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  };
  pts.update(-1);
  return pts;
}

// glowing tracer streak between two points
export function streak(color = 0xfff2dd) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const tmp = new THREE.Vector3();
  m.set = (a, b, r = 0.003, op = 0.7) => {
    m.position.copy(a).add(b).multiplyScalar(0.5);
    tmp.subVectors(b, a); const L = tmp.length();
    m.scale.set(r, Math.max(L, 1e-4), r);
    if (L > 1e-5) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tmp.normalize());
    m.material.opacity = op; m.visible = op > 0.001 && L > 1e-4;
  };
  return m;
}

// ---------- red impact ripple overlay ----------
const NOISE = `
float h3(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
export function rippleOverlay(target) {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uCenter: { value: new THREE.Vector3() }, uRadius: { value: 0 }, uAmp: { value: 0 },
      uTime: { value: 0 }, uRings: { value: 160 }, uSpot: { value: 0.04 }, uBlot: { value: 0 }, uSpotAmp: { value: 1 },
    },
    vertexShader: `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: NOISE + `
      uniform vec3 uCenter; uniform float uRadius,uAmp,uTime,uRings,uSpot,uBlot,uSpotAmp; varying vec3 vPos;
      void main(){
        float d = distance(vPos,uCenter);
        float front = 1.0 - smoothstep(uRadius*0.75, uRadius, d);
        float wob = n3(vPos*30.0)*0.012;
        float rings = pow(0.5+0.5*sin((d+wob*0.4)*uRings - uTime*9.0), 7.0);
        float fall = mix(1.0, 0.45, clamp(d/max(uRadius,1e-3),0.,1.));
        float bl = smoothstep(0.55, 0.8, n3(vPos*22.0 + vec3(0.,uTime*0.3,0.))*0.7 + n3(vPos*60.0)*0.3);
        float core = exp(-d*d/(uSpot*uSpot));
        float a = (rings*0.85*fall)*front*uAmp + bl*uBlot*front + core*uSpotAmp*uAmp;
        a = clamp(a,0.,1.);
        vec3 c = mix(vec3(0.9,0.05,0.06), vec3(1.0,0.45,0.42), core*0.6 + rings*0.25);
        gl_FragColor = vec4(c*(1.0+core*0.8), a*0.88);
      }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.FrontSide,
  });
  const m = new THREE.Mesh(target.geometry, mat);
  m.renderOrder = 5;
  target.add(m);
  return m;
}

// =====================================================================
// props for "Bisakah tameng ksatria menahan meriam?"
// =====================================================================

// ---------- iron cannonball ----------
let _iron;
export function cannonball(r = 0.1) {
  _iron = _iron || new THREE.MeshPhysicalMaterial({ color: 0x3b3e46, metalness: 1, roughness: 0.36, clearcoat: 0.25, emissive: 0xff4a10, emissiveIntensity: 0 });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), _iron.clone());
  m.castShadow = true;
  return m;
}

// ---------- cannon on a wooden platform. barrel along +x, g.muzzle in group space, platform top at y=0 ----------
export function cannon() {
  const M = materials();
  const iron = new THREE.MeshPhysicalMaterial({ color: 0x2d3037, metalness: 1, roughness: 0.4, clearcoat: 0.15 });
  const g = new THREE.Group();
  const prof = [[0.0, -0.66], [0.07, -0.68], [0.11, -0.62], [0.15, -0.52], [0.17, -0.4], [0.168, 0.0], [0.145, 0.5], [0.13, 0.86], [0.155, 0.9], [0.155, 0.98], [0.128, 1.01], [0.118, 1.05]];
  const pts = new THREE.SplineCurve(prof.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(70);
  const barrel = new THREE.Mesh(new THREE.LatheGeometry(pts, 56), iron);
  barrel.rotation.z = -Math.PI / 2; barrel.position.set(0, 0.58, 0); g.add(barrel);
  for (const [x, r] of [[-0.32, 0.178], [0.18, 0.172], [0.62, 0.15]]) {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.016, 12, 48), iron);
    t.rotation.y = Math.PI / 2; t.position.set(x, 0.58, 0); g.add(t);
  }
  const bore = new THREE.Mesh(new THREE.CircleGeometry(0.098, 32), M.mouth);
  bore.rotation.y = Math.PI / 2; bore.position.set(1.052, 0.58, 0); g.add(bore);
  // carriage: two cheeks, axle, two spoked wheels
  for (const z of [0.2, -0.2]) g.add(box(1.5, 0.22, 0.1, M.woodDark, [0.15, 0.36, z], [0, 0, 0.0]));
  g.add(box(0.12, 0.2, 0.5, M.woodDark, [0.82, 0.42, 0]));
  g.add(box(0.1, 0.1, 0.9, M.steelDark, [0.1, 0.34, 0]));
  for (const z of [0.46, -0.46]) {
    const w = new THREE.Group(); w.position.set(0.1, 0.34, z);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 12, 40), M.steelDark); w.add(rim);
    const rimW = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 10, 40), M.wood); w.add(rimW);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16), M.wood); hub.rotation.x = Math.PI / 2; w.add(hub);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; w.add(box(0.05, 0.3, 0.04, M.wood, [Math.cos(a + Math.PI / 2) * 0.17, Math.sin(a + Math.PI / 2) * 0.17, 0], [0, 0, a])); }
    g.add(w);
  }
  g.add(box(2.3, 0.6, 1.3, M.woodDark, [0.1, -0.3, 0]));
  g.muzzle = new THREE.Vector3(1.05, 0.58, 0);
  g.fuse = new THREE.Vector3(-0.42, 0.79, 0);
  return shadow(g);
}

// ---------- puffs of smoke: update(t since start) ----------
export function smoke(n = 14, seed = 5, { size = 0.5, rise = 0.5, spread = 0.8, life = 2.6, color = 0xd3d8de, drift = new THREE.Vector3(), opacity = 0.55 } = {}) {
  const r = rng(seed);
  _glow = _glow || glowTexture();
  const g = new THREE.Group(); const items = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: _glow, color, transparent: true, depthWrite: false, opacity: 0 }));
    g.add(s);
    items.push({ s, v: new THREE.Vector3((r() - 0.5) * spread, r() * rise, (r() - 0.5) * spread).add(drift.clone().multiplyScalar(0.5 + r() * 0.7)), g0: 0.3 + r() * 0.5, d: r() * 0.18 });
  }
  g.update = (t) => {
    for (const { s, v, g0, d } of items) {
      const tt = Math.max(0, t - d);
      const a = t < 0 ? 0 : Math.max(0, 1 - tt / life);
      s.position.set(v.x * tt, v.y * tt, v.z * tt);
      s.scale.setScalar(size * (g0 + tt * 0.9));
      s.material.opacity = a * opacity * Math.min(1, tt * 5);
    }
  };
  g.update(-1);
  return g;
}

// ---------- small cartoon car (front +x, wheels on y=0) ----------
export function car(color = 0xd8403a) {
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.6, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x8fc8f5, metalness: 0.2, roughness: 0.06, clearcoat: 1 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.9 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 1, roughness: 0.18 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff3c8, emissive: 0xffe8a0, emissiveIntensity: 2.2 });
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(3.5, 0.62, 1.6, 6, 0.16), paint); body.position.y = 0.6; g.add(body);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.62, 1.46, 6, 0.22), glass); cab.position.set(-0.2, 1.1, 0); g.add(cab);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.1, 1.5, 4, 0.05), paint); roof.position.set(-0.2, 1.44, 0); g.add(roof);
  for (const x of [1.1, -1.1]) for (const z of [0.82, -0.82]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 32), rubber); w.rotation.x = Math.PI / 2; w.position.set(x, 0.34, z); g.add(w);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.26, 20), chrome); h.rotation.x = Math.PI / 2; h.position.set(x, 0.34, z); g.add(h);
  }
  for (const z of [0.55, -0.55]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), lamp); l.scale.set(0.5, 1, 1.3); l.position.set(1.74, 0.72, z); g.add(l); }
  g.add(box(0.08, 0.12, 1.1, chrome, [1.78, 0.4, 0]));
  return shadow(g);
}

// ---------- heater shield cut into pieces that can fly apart ----------
function clipPoly(poly, axis, val, keepGreater) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const ia = keepGreater ? a[axis] >= val : a[axis] <= val, ib = keepGreater ? b[axis] >= val : b[axis] <= val;
    if (ia) out.push(a);
    if (ia !== ib) { const k = (val - a[axis]) / (b[axis] - a[axis]); out.push({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }); }
  }
  return out;
}
function heaterOutline() {
  const s = new THREE.Shape();
  s.moveTo(-0.27, 0.32); s.lineTo(0.27, 0.32);
  s.bezierCurveTo(0.29, 0.0, 0.2, -0.25, 0, -0.42);
  s.bezierCurveTo(-0.2, -0.25, -0.29, 0.0, -0.27, 0.32);
  return s.getSpacedPoints(120).slice(0, -1).map(p => ({ x: p.x, y: p.y }));
}
export function heaterPieces(cutsX, cutsY, mats, { depth = 0.03 } = {}) {
  const g = new THREE.Group(); g.pieces = [];
  const xs = [-1, ...cutsX, 1], ys = [-1, ...cutsY, 1];
  let n = 0;
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    let poly = heaterOutline();
    poly = clipPoly(poly, 'x', xs[i], true); if (poly.length < 3) continue;
    poly = clipPoly(poly, 'x', xs[i + 1], false); if (poly.length < 3) continue;
    poly = clipPoly(poly, 'y', ys[j], true); if (poly.length < 3) continue;
    poly = clipPoly(poly, 'y', ys[j + 1], false); if (poly.length < 3) continue;
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(p => new THREE.Vector2(p.x, p.y))), { depth, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.007, bevelSegments: 2, curveSegments: 4 });
    const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) p.setZ(k, p.getZ(k) - p.getX(k) * p.getX(k) * 0.5);
    geo.computeVertexNormals(); geo.computeBoundingBox();
    const c = geo.boundingBox.getCenter(new THREE.Vector3());
    geo.translate(-c.x, -c.y, -c.z);
    const m = new THREE.Mesh(geo, mats[n++ % mats.length]); m.position.copy(c); m.castShadow = m.receiveShadow = true;
    g.add(m); g.pieces.push({ m, rest: c.clone() });
  }
  return g;
}
export function woodShield() {
  const M = materials();
  const g = heaterPieces([-0.16, -0.054, 0.054, 0.16], [], [M.wood, M.woodDark]);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), M.steelDark); boss.scale.z = 0.55; boss.position.set(0, 0.0, 0.07); boss.castShadow = true;
  g.add(boss); g.pieces.push({ m: boss, rest: boss.position.clone() });
  for (const y of [0.17, -0.17]) {   // leather straps across the planks
    const s = box(0.5, 0.04, 0.012, M.leather, [0, y, 0.055 - 0.0]); s.scale.set(1, 1, 1); g.add(s); g.pieces.push({ m: s, rest: s.position.clone() });
  }
  return g;
}
export function steelShield() {
  const M = materials();
  const g = heaterPieces([0], [0.05], [M.steel]);
  const boss = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), M.steelBright); boss.scale.z = 0.55; boss.position.set(0, 0.0, 0.07); boss.castShadow = true;
  g.add(boss); g.pieces.push({ m: boss, rest: boss.position.clone() });
  return g;
}
// flings the pieces of a shield outward; it = seconds since impact, dir = local push direction
export function scatterPieces(g, it, { dir = new THREE.Vector3(0, 0, -1), power = 1.6, seed = 7, floorY = -1.2, spin = 6 } = {}) {
  const r = rng(seed);
  g.pieces.forEach(({ m, rest }, i) => {
    const a = r() * 6.283, s = 0.5 + r();
    const v = new THREE.Vector3(Math.cos(a) * s, (r() - 0.2) * 1.4 * s, Math.sin(a) * s * 0.5).addScaledVector(dir, power * (0.7 + r() * 0.6));
    const w = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(spin * 2);
    const tt = Math.max(0, it);
    m.position.copy(rest).addScaledVector(v, tt); m.position.y += -4.9 * tt * tt;
    if (m.position.y < floorY) m.position.y = floorY;
    m.rotation.set(w.x * tt, w.y * tt, w.z * tt);
  });
}

// ---------- thick sloped fortress wall (long axis z, sloped face toward +x) ----------
export function fortWall(len = 7) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = '#c9b594'; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = 'rgba(90,70,45,.55)'; x.lineWidth = 3;
  for (let r = 0; r < 8; r++) { const y = r * 32; x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); for (let k = 0; k < 4; k++) { const xx = k * 64 + (r % 2) * 32; x.beginPath(); x.moveTo(xx, y); x.lineTo(xx, y + 32); x.stroke(); } }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(0.7, 0.7); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 });
  const s = new THREE.Shape([new THREE.Vector2(-1.6, 0), new THREE.Vector2(1.6, 0), new THREE.Vector2(0.55, 1.2), new THREE.Vector2(-0.6, 1.2)]);
  const geo = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
  geo.translate(0, 0, -len / 2);
  // box-project UVs so bricks look right on every face
  const p = geo.attributes.position, uv = geo.attributes.uv, n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), az = Math.abs(n.getZ(i)); if (az > 0.7) uv.setXY(i, p.getX(i), p.getY(i)); else uv.setXY(i, p.getZ(i), p.getY(i)); }
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  return g;
}
