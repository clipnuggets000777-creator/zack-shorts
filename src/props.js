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

// =====================================================================
// props for "Bisakah pagar besi menahan gajah?"
// =====================================================================
const mstd = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
const ball = (r, mat, p = [0, 0, 0], s = [1, 1, 1], parent) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 36, 26), mat); m.position.set(...p); m.scale.set(...s); if (parent) parent.add(m); return m;
};

// ---------- cartoon elephant: front +x, feet on y=0, shoulder height about 2.6 ----------
export function elephant({ skin = 0x8d94a3 } = {}) {
  const mat = mstd(skin, { roughness: 0.88 }), pink = mstd(0xd9a0a6), ivory = mstd(0xf3ead2, { roughness: 0.4 });
  const white = mstd(0xffffff, { roughness: 0.25 }), black = mstd(0x101114, { roughness: 0.2 }), nail = mstd(0xe9e2d0);
  const g = new THREE.Group();
  ball(1, mat, [0, 1.62, 0], [1.62, 1.08, 1.0], g);                  // body
  ball(1, mat, [1.6, 1.98, 0], [0.82, 0.82, 0.86], g);               // head
  ball(1, mat, [-1.2, 1.9, 0], [0.7, 0.7, 0.9], g);                  // rump
  // legs
  g.legs = [];
  for (const [x, z] of [[1.0, 0.56], [1.0, -0.56], [-1.05, 0.56], [-1.05, -0.56]]) {
    const p = new THREE.Group(); p.position.set(x, 1.3, z); g.add(p);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, 1.2, 24), mat); leg.position.y = -0.6; p.add(leg);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.37, 0.16, 24), mat); foot.position.y = -1.22; p.add(foot);
    for (const k of [-1, 0, 1]) { const n = ball(0.06, nail, [0.3, -1.2, k * 0.17], [0.7, 0.9, 0.9], p); }
    g.legs.push(p);
  }
  // ears (pivot at the side of the head)
  g.ears = [];
  for (const s of [1, -1]) {
    const p = new THREE.Group(); p.position.set(1.28, 2.25, s * 0.7); g.add(p);
    ball(1, mat, [-0.52, -0.15, 0], [0.62, 0.78, 0.07], p);
    ball(1, pink, [-0.5, -0.15, -s * 0.045], [0.52, 0.66, 0.05], p);
    p.userData.s = s; g.ears.push(p);
  }
  // eyes + brows
  g.brows = [];
  for (const s of [1, -1]) {
    ball(0.15, white, [2.0, 2.22, s * 0.66], [1, 1, 1], g);
    const pu = ball(0.085, black, [2.1, 2.22, s * 0.72], [0.6, 1, 1], g); pu.userData.eye = true;
    const lid = ball(0.155, mat, [2.0, 2.3, s * 0.66], [1.02, 0.05, 1.02], g); lid.userData.lid = true; (g.lids = g.lids || []).push(lid);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.3), mstd(0x555b69)); b.position.set(2.05, 2.46, s * 0.62); g.add(b); b.userData.s = s; g.brows.push(b);
  }
  // tusks
  for (const s of [1, -1]) {
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.1, 1.05, 20), ivory); t.position.set(2.42, 1.62, s * 0.46); t.rotation.set(s * 0.22, 0, -1.15); g.add(t);
  }
  // trunk: chain of tapered segments, each hanging from the one above
  g.segs = []; let parent = g; const n = 7, L = 0.27;
  { const rb = ball(0.34, mat, [2.2, 1.92, 0], [1, 1.25, 1], g); rb.receiveShadow = false; }
  for (let i = 0; i < n; i++) {
    const seg = new THREE.Group(); seg.position.set(i === 0 ? 2.24 : 0, i === 0 ? 1.8 : -L, 0); parent.add(seg);
    const r0 = 0.3 - i * 0.03, r1 = 0.3 - (i + 1) * 0.03;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1 + 0.01, L + 0.02, 20), mat); c.position.y = -L / 2; seg.add(c);
    ball(r1 + 0.012, mat, [0, -L, 0], [1, 1, 1], seg);
    g.segs.push(seg); parent = seg;
  }
  g.tip = parent;
  // tail
  g.tail = new THREE.Group(); g.tail.position.set(-1.78, 2.0, 0); g.add(g.tail);
  const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 1.0, 10), mat); tl.position.y = -0.5; g.tail.add(tl);
  ball(0.1, mstd(0x4a4f5c), [0, -1.05, 0], [0.8, 1.5, 0.8], g.tail);
  // api
  g.walk = (ph, amp = 0.5) => { [0, 1, 2, 3].forEach(i => { const q = (i === 0 || i === 3) ? 0 : Math.PI; g.legs[i].rotation.z = Math.sin(ph + q) * amp; g.legs[i].position.y = 1.3 + Math.max(0, Math.cos(ph + q)) * 0.05 * amp * 2; }); };
  g.flap = (a, s0 = 0.35) => g.ears.forEach(e => { e.rotation.y = e.userData.s * (s0 + a); });
  g.trunk = a => g.segs.forEach((s, i) => { const v = Array.isArray(a) ? a[Math.min(i, a.length - 1)] : a; s.rotation.z = v; });
  g.mood = m => g.brows.forEach(b => { b.rotation.x = -b.userData.s * m; });       // m>0 angry
  g.blink = v => g.lids.forEach(l => { l.scale.y = 0.05 + 0.95 * v; l.position.y = 2.3 - 0.15 * v; });  // v 0 open, 1 closed
  g.trunk([0.12, 0.08, 0.08, 0.12, 0.16, 0.2, 0.24]); g.flap(0); g.mood(0); g.blink(0);
  shadow(g); g.segs.forEach(s => s.traverse(m => { if (m.isMesh) m.receiveShadow = false; }));
  return g;
}

// ---------- spiked iron fence along z, bars facing +-x. posts[i].section is the part between post i and i+1 ----------
export function ironFence(len = 6, h = 1.7, np = 5) {
  const iron = new THREE.MeshPhysicalMaterial({ color: 0x23272e, metalness: 0.9, roughness: 0.34, clearcoat: 0.3 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9ae2c, metalness: 0.85, roughness: 0.28 });
  const g = new THREE.Group(); g.posts = []; const dz = len / (np - 1);
  for (let i = 0; i < np; i++) {
    const p = new THREE.Group(); p.position.set(0, 0, -len / 2 + i * dz); g.add(p); g.posts.push(p);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.17, h + 0.5, 0.17), iron); post.position.y = (h - 0.5) / 2 + 0.05; p.add(post);
    ball(0.1, gold, [0, h + 0.1, 0], [1, 1, 1], p);
    if (i < np - 1) {
      const s = new THREE.Group(); p.add(s); p.section = s;
      for (const y of [0.4, h - 0.32]) s.add(box(0.06, 0.07, dz, iron, [0, y, dz / 2]));
      const nb = Math.round(dz / 0.15);
      for (let k = 1; k < nb; k++) {
        const z = k * dz / nb;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, h - 0.1, 10), iron); bar.position.set(0, (h - 0.1) / 2 + 0.05, z); s.add(bar);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.14, 10), gold); tip.position.set(0, h + 0.07, z); s.add(tip);
      }
    }
  }
  shadow(g);
  g.lean = (arr) => g.posts.forEach((p, i) => { p.rotation.z = -(arr[i] ?? 0); });
  return g;
}

// ---------- electric fence: thin posts and wires, same structure as ironFence ----------
export function electricFence(len = 6, h = 1.5, np = 5, wires = 4) {
  const wood = mstd(0x8b6a43), wire = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, metalness: 0.7, roughness: 0.3 }), ins = mstd(0xf6c92b);
  const g = new THREE.Group(); g.posts = []; const dz = len / (np - 1);
  for (let i = 0; i < np; i++) {
    const p = new THREE.Group(); p.position.set(0, 0, -len / 2 + i * dz); g.add(p); g.posts.push(p);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, h + 0.4, 12), wood); post.position.y = (h - 0.4) / 2 + 0.05; p.add(post);
    for (let k = 0; k < wires; k++) { const y = 0.3 + (h - 0.3) * k / (wires - 1); ball(0.045, ins, [0.07, y, 0], [1, 1, 1], p); }
    if (i < np - 1) {
      const s = new THREE.Group(); p.add(s); p.section = s; s.wires = [];
      for (let k = 0; k < wires; k++) { const y = 0.3 + (h - 0.3) * k / (wires - 1); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, dz, 6), wire); w.rotation.x = Math.PI / 2; w.position.set(0.07, y, dz / 2); w.userData.y0 = y; s.add(w); s.wires.push(w); }
    }
  }
  return shadow(g);
}

export function log(len = 1.9, r = 0.13) {
  const bark = mstd(0x6b4a2b, { roughness: 0.95 }), cut = mstd(0xd9b98a);
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, len, 16), bark); c.rotation.x = Math.PI / 2; g.add(c);
  for (const s of [1, -1]) { const d = new THREE.Mesh(new THREE.CircleGeometry(r * 1.02, 16), cut); d.position.z = s * len / 2 * 1.001; d.rotation.y = s > 0 ? 0 : Math.PI; g.add(d); }
  return shadow(g);
}

// ---------- cow: front +x, feet on y=0 ----------
export function cow() {
  const white = mstd(0xf4f2ee), blk = mstd(0x1a1a1c), pink = mstd(0xe9a3a8), horn = mstd(0xeee6cf);
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.78, 0.72, 5, 0.22), white); body.position.set(0, 0.98, 0); g.add(body);
  for (const [x, y, z, r] of [[-0.3, 1.2, 0.34, 0.2], [0.3, 0.95, 0.35, 0.17], [-0.1, 0.9, -0.35, 0.22], [0.4, 1.25, -0.33, 0.15]]) ball(r, blk, [x, y, z], [1, 1, 0.3], g);
  const head = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.45, 0.42, 4, 0.12), white); head.position.set(0.95, 1.12, 0); g.add(head);
  const snout = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.28, 0.36, 3, 0.08), pink); snout.position.set(1.2, 1.02, 0); g.add(snout);
  for (const s of [1, -1]) {
    ball(0.07, mstd(0xffffff, { roughness: 0.25 }), [1.12, 1.22, s * 0.2], [0.8, 1, 1], g); ball(0.04, blk, [1.17, 1.22, s * 0.22], [0.6, 1, 1], g);
    const h = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.28, 10), horn); h.position.set(0.92, 1.42, s * 0.2); h.rotation.x = s * 0.5; g.add(h);
    ball(0.1, white, [0.84, 1.28, s * 0.3], [1, 0.5, 1.2], g);
  }
  g.legs = [];
  for (const [x, z] of [[0.5, 0.25], [0.5, -0.25], [-0.5, 0.25], [-0.5, -0.25]]) {
    const p = new THREE.Group(); p.position.set(x, 0.62, z); g.add(p);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.64, 0.14), white); l.position.y = -0.31; p.add(l);
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.16), blk); hoof.position.y = -0.6; p.add(hoof); g.legs.push(p);
  }
  g.tail = new THREE.Group(); g.tail.position.set(-0.78, 1.18, 0); g.add(g.tail);
  const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6, 6), white); tl.position.y = -0.3; g.tail.add(tl);
  g.walk = (ph, amp = 0.5) => g.legs.forEach((l, i) => { l.rotation.z = Math.sin(ph + ((i === 0 || i === 3) ? 0 : Math.PI)) * amp; });
  return shadow(g);
}

// ---------- flat-topped acacia ----------
export function acacia(h = 3.2) {
  const trunk = mstd(0x6e4e30), leaf = [mstd(0x5b8f3a), mstd(0x6aa044), mstd(0x4f8234)];
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, h, 10), trunk); t.position.y = h / 2; t.rotation.z = 0.06; g.add(t);
  [[0, 0, 0, 1.5], [-0.9, -0.15, 0.3, 1.1], [0.95, -0.1, -0.2, 1.15]].forEach(([x, y, z, r], i) => ball(r, leaf[i], [x, h + y, z], [1, 0.3, 1], g));
  return shadow(g);
}

// ---------- hanging beehive ----------
export function beehive() {
  const wood = mstd(0xf2e6c9), roof = mstd(0xb85c38), stripe = mstd(0xf2b705);
  const g = new THREE.Group();
  g.add(box(0.36, 0.4, 0.36, wood, [0, 0, 0]));
  g.add(box(0.4, 0.05, 0.4, roof, [0, 0.24, 0]));
  g.add(box(0.37, 0.07, 0.37, stripe, [0, -0.08, 0]));
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), mstd(0x111111)); hole.position.set(0.185, -0.15, 0); hole.rotation.y = Math.PI / 2; g.add(hole);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.35, 6), mstd(0x333333)); rope.position.y = 0.43; g.add(rope);
  return shadow(g);
}

// ---------- swarm of bees circling a point; update(t) ----------
export function bees(n = 30, R = 0.8, seed = 4) {
  const r = rng(seed), y = mstd(0xf7c60f, { emissive: 0x6b4d00, emissiveIntensity: 0.4 }), k = mstd(0x111111);
  const g = new THREE.Group(); const items = [];
  for (let i = 0; i < n; i++) {
    const b = new THREE.Group(); b.add(ball(0.035, y, [0, 0, 0], [1.4, 1, 1])); b.add(ball(0.03, k, [0.04, 0, 0], [0.8, 0.9, 0.9]));
    const w = ball(0.03, mstd(0xffffff, { transparent: true, opacity: 0.6 }), [-0.005, 0.03, 0], [0.9, 0.1, 1.3]); b.add(w);
    g.add(b); items.push({ b, a: r() * 6.28, rad: (0.25 + r() * 0.75) * R, sp: 1.5 + r() * 2.5, yy: (r() - 0.5) * R * 0.9, ph: r() * 6.28 });
  }
  g.update = t => items.forEach(({ b, a, rad, sp, yy, ph }) => {
    const an = a + t * sp; b.position.set(Math.cos(an) * rad, yy + Math.sin(t * 5 + ph) * 0.06, Math.sin(an) * rad); b.rotation.y = -an;
  });
  g.update(0); return g;
}

// ---------- farm ground with a deep trench in the middle (trench runs along z) ----------
export function trenchField(w = 9, d = 7, gap = 1.8, deep = 1.4) {
  const grass = mstd(0x79a84b), soil = mstd(0x7a5636), g = new THREE.Group();
  const side = (w - gap) / 2;
  for (const s of [1, -1]) g.add(box(side, deep, d, grass, [s * (gap / 2 + side / 2), -deep / 2, 0]));
  g.add(box(gap + 0.02, 0.1, d, soil, [0, -deep + 0.05, 0]));
  for (const s of [1, -1]) g.add(box(0.02, deep, d, soil, [s * gap / 2, -deep / 2, 0]));
  return shadow(g);
}

// ---------- video 3: bull, tank, truck, crate ----------
export function bull({ coat = 0x6b3f26 } = {}) {
  const fur = mstd(coat, { roughness: 0.85 }), dark = mstd(0x2a1810, { roughness: 0.9 }), horn = mstd(0xf1e8cf, { roughness: 0.35 }), white = mstd(0xffffff, { roughness: 0.2 }), black = mstd(0x101114, { roughness: 0.2 }), nose = mstd(0xd9a0a6), gold = mstd(0xd9b44a, { metalness: 1, roughness: 0.25 });
  const g = new THREE.Group();
  ball(1, fur, [0, 1.15, 0], [1.25, 0.72, 0.62], g);         // body
  ball(1, fur, [0.75, 1.5, 0], [0.55, 0.5, 0.52], g);          // shoulder hump
  ball(1, fur, [-0.85, 1.1, 0], [0.55, 0.6, 0.55], g);         // rump
  g.head = new THREE.Group(); g.head.position.set(1.28, 1.35, 0); g.add(g.head);
  ball(1, fur, [0.2, 0, 0], [0.42, 0.38, 0.36], g.head);       // skull
  ball(1, dark, [0.52, -0.1, 0], [0.26, 0.2, 0.26], g.head);   // muzzle
  ball(0.05, nose, [0.7, -0.08, 0.09], [0.6, 1, 1], g.head); ball(0.05, nose, [0.7, -0.08, -0.09], [0.6, 1, 1], g.head);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 8, 20), gold); ring.position.set(0.76, -0.17, 0); ring.rotation.y = Math.PI / 2; g.head.add(ring);
  g.brows = [];
  for (const s of [1, -1]) {
    ball(0.09, white, [0.38, 0.1, s * 0.22], [0.8, 1, 1], g.head); ball(0.05, black, [0.44, 0.1, s * 0.235], [0.6, 1, 1], g.head);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.05), black); br.position.set(0.4, 0.2, s * 0.22); br.rotation.x = s * -0.35; g.head.add(br); g.brows.push(br);
    ball(0.1, fur, [0.05, 0.05, s * 0.4], [1, 0.5, 1.3], g.head); // ear
    const hg = new THREE.Group(); hg.position.set(0.1, 0.2, s * 0.3); hg.rotation.x = s * 1.1; g.head.add(hg);
    const g1 = new THREE.ConeGeometry(0.075, 0.5, 14); g1.translate(0, 0.25, 0); hg.add(new THREE.Mesh(g1, horn));
    const tg = new THREE.Group(); tg.position.y = 0.48; tg.rotation.x = -s * 1.0; hg.add(tg);
    const g2 = new THREE.ConeGeometry(0.052, 0.36, 14); g2.translate(0, 0.18, 0); tg.add(new THREE.Mesh(g2, horn));
    if (s === 1) g.hornR = hg;
  }
  g.legs = [];
  for (const [x, z] of [[0.75, 0.3], [0.75, -0.3], [-0.8, 0.3], [-0.8, -0.3]]) {
    const p = new THREE.Group(); p.position.set(x, 0.85, z); g.add(p);
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.075, 0.8, 14), fur); l.position.y = -0.4; p.add(l);
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.09, 0.17), dark); hoof.position.y = -0.82; p.add(hoof); g.legs.push(p);
  }
  g.tail = new THREE.Group(); g.tail.position.set(-1.25, 1.35, 0); g.add(g.tail);
  const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.8, 8), fur); tl.position.y = -0.4; g.tail.add(tl); ball(0.09, dark, [0, -0.85, 0], [1, 1.6, 1], g.tail);
  g.walk = (ph, amp = 0.6) => g.legs.forEach((l, i) => { l.rotation.z = Math.sin(ph + ((i === 0 || i === 3) ? 0 : Math.PI)) * amp; });
  g.lower = (a) => { g.head.rotation.z = -a; };   // head dips toward the ground when a > 0
  g.mood = (m) => g.brows.forEach((b, i) => { b.rotation.x = (i ? -1 : 1) * -0.35 * m - (i ? -1 : 1) * 0.05; });
  return shadow(g);
}
export function tank() {
  const olive = new THREE.MeshPhysicalMaterial({ color: 0x5d6b3a, metalness: 0.5, roughness: 0.45, clearcoat: 0.2 });
  const oliveD = new THREE.MeshPhysicalMaterial({ color: 0x4a5630, metalness: 0.5, roughness: 0.5 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1f2021, roughness: 0.9 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x8c9096, metalness: 1, roughness: 0.35 });
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new RoundedBoxGeometry(6.4, 1.0, 3.0, 4, 0.14), olive); hull.position.set(0, 1.05, 0); g.add(hull);
  const nose = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.8, 2.9, 4, 0.12), olive); nose.position.set(3.2, 1.0, 0); nose.rotation.z = -0.5; g.add(nose);
  g.armor = new THREE.Group(); g.add(g.armor);
  for (const z of [1.2, -1.2]) { const sk = new THREE.Mesh(new RoundedBoxGeometry(5.6, 0.55, 0.12, 3, 0.04), oliveD); sk.position.set(-0.1, 0.9, z * 1.28); g.armor.add(sk); }
  g.tracks = [];
  for (const z of [1.55, -1.55]) {
    const tr = new THREE.Mesh(new RoundedBoxGeometry(6.8, 0.8, 0.7, 5, 0.3), rubber); tr.position.set(0, 0.45, z); g.add(tr);
    for (let i = 0; i < 6; i++) {
      const w = new THREE.Group(); w.position.set(-2.6 + i * 1.04, 0.45, z * 1.08);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 24), steel); rim.rotation.x = Math.PI / 2; w.add(rim);
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.16), oliveD); w.add(bolt); g.tracks.push(w); g.add(w);
    }
  }
  g.turret = new THREE.Group(); g.turret.position.set(0.3, 1.55, 0); g.add(g.turret);
  const tb = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.8, 2.2, 5, 0.28), olive); tb.position.y = 0.38; g.turret.add(tb);
  const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.16, 20), oliveD); hatch.position.set(-0.5, 0.86, 0.3); g.turret.add(hatch);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 20), steel); barrel.rotation.z = Math.PI / 2; barrel.position.set(2.7, 0.45, 0); g.turret.add(barrel);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.4, 20), steel); tip.rotation.z = Math.PI / 2; tip.position.set(4.4, 0.45, 0); g.turret.add(tip);
  const mg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 10), steel); mg.rotation.z = Math.PI / 2; mg.position.set(1.4, 0.95, 0.5); g.turret.add(mg);
  g.roll = (d) => g.tracks.forEach(w => { w.rotation.z = -d / 0.34; });
  return shadow(g);
}
export function truck(color = 0x3b82d6) {
  const paint = new THREE.MeshPhysicalMaterial({ color, metalness: 0.5, roughness: 0.35, clearcoat: 0.8 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x8fc8f5, metalness: 0.2, roughness: 0.06, clearcoat: 1 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.9 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 1, roughness: 0.18 });
  const wood = new THREE.MeshStandardMaterial({ color: 0xb08a58, roughness: 0.8 });
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff3c8, emissive: 0xffe8a0, emissiveIntensity: 2.2 });
  const g = new THREE.Group();
  const chassis = new THREE.Mesh(new RoundedBoxGeometry(4.6, 0.4, 1.8, 4, 0.1), rubber); chassis.position.set(-0.3, 0.55, 0); g.add(chassis);
  const cab = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.2, 1.7, 5, 0.2), paint); cab.position.set(1.35, 1.2, 0); g.add(cab);
  const win = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.55, 1.5, 3, 0.08), glass); win.position.set(2.06, 1.45, 0); g.add(win);
  const hood = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.55, 1.7, 4, 0.12), paint); hood.position.set(2.3, 0.95, 0); g.add(hood);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.8), wood); bed.position.set(-1.1, 0.82, 0); g.add(bed);
  for (const z of [0.9, -0.9]) g.add(box(2.8, 0.5, 0.1, wood, [-1.1, 1.1, z])); g.add(box(0.1, 0.5, 1.8, wood, [-2.5, 1.1, 0]));
  for (const x of [1.4, -1.6]) for (const z of [0.95, -0.95]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 28), rubber); w.rotation.x = Math.PI / 2; w.position.set(x, 0.42, z); g.add(w);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 18), chrome); h.rotation.x = Math.PI / 2; h.position.set(x, 0.42, z); g.add(h);
  }
  for (const z of [0.6, -0.6]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.13, 18, 14), lamp); l.scale.set(0.5, 1, 1.3); l.position.set(2.66, 0.98, z); g.add(l); }
  return shadow(g);
}
export function crate(s = 0.8, color = 0xb08a58) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(s, s, s, 3, 0.04), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
  m.position.y = s / 2; return shadow(m);
}
