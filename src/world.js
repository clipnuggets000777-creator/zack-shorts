import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeHuman } from './human.js';
import { materials } from './materials.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

let MM = null;
function mats() {
  if (MM) return MM;
  MM = {
    paint: new THREE.MeshPhysicalMaterial({ color: 0xd7322b, metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15 }),
    paintDark: new THREE.MeshStandardMaterial({ color: 0x8c1d19, roughness: 0.5 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xd4eefb, transparent: true, opacity: 0.22, roughness: 0.04, side: THREE.DoubleSide, depthWrite: false }),
    tire: new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.95 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: 1, roughness: 0.3 }),
    seat: new THREE.MeshStandardMaterial({ color: 0x3b4150, roughness: 0.85 }),
    dash: new THREE.MeshStandardMaterial({ color: 0x23252b, roughness: 0.7 }),
    floor: new THREE.MeshStandardMaterial({ color: 0x2c2e34, roughness: 0.9 }),
    belt: new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.8 }),
    buckle: new THREE.MeshStandardMaterial({ color: 0xff3b30, roughness: 0.4, emissive: 0x551008 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffe9a0, emissiveIntensity: 1.2 }),
    tail: new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xaa0000, emissiveIntensity: 0.8 }),
    water: new THREE.MeshPhysicalMaterial({ color: 0x1560a0, transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0, side: THREE.DoubleSide, depthWrite: false }),
    waterTop: new THREE.MeshPhysicalMaterial({ color: 0x1a6bb0, transparent: true, opacity: 0.74, roughness: 0.05, clearcoat: 1, depthWrite: false }),
    orange: new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.5, emissive: 0x401800 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xd0d3d9, metalness: 1, roughness: 0.25 }),
    shoe: new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.6 }),
    grass: new THREE.MeshStandardMaterial({ color: 0x5aa84a, roughness: 1 }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.95 }),
    hill: new THREE.MeshStandardMaterial({ color: 0x5b9a7d, roughness: 1, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x6b4a2c, roughness: 1 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x3f8f45, roughness: 1, flatShading: true }),
  };
  return MM;
}

const rb = (w, h, d, r, m, pos) => { const x = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); if (pos) x.position.set(...pos); x.castShadow = x.receiveShadow = true; return x; };
const bx = (w, h, d, m, pos) => { const x = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); if (pos) x.position.set(...pos); x.castShadow = true; return x; };
const pl = (w, h, m, pos, rot) => { const x = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); x.position.set(...pos); if (rot) x.rotation.set(...rot); return x; };

// car faces +x, driver on the +z side, origin at the floor centre
export function buildCar() {
  const M = mats();
  const g = new THREE.Group();
  const u = { glassMeshes: [] };
  // body: hood, trunk and side panels (the cabin stays hollow)
  g.add(rb(1.4, 0.62, 1.8, 0.14, M.paint, [1.45, 0.66, 0]));
  g.add(rb(0.85, 0.62, 1.8, 0.14, M.paint, [-1.725, 0.66, 0]));
  g.add(rb(2.3, 0.5, 0.1, 0.03, M.paint, [-0.25, 0.74, -0.86]));
  g.add(rb(0.8, 0.5, 0.1, 0.03, M.paint, [-1.0, 0.74, 0.86]));
  g.add(rb(2.3, 0.1, 1.7, 0.03, M.floor, [-0.25, 0.3, 0]));
  g.add(rb(2.3, 0.07, 1.7, 0.03, M.paint, [-0.3, 1.66, 0]));
  // pillars
  for (const [x, z, h] of [[0.85, 0.82, 0.96], [0.85, -0.82, 0.96], [-0.65, 0.84, 0.96], [-0.65, -0.84, 0.96], [-1.4, 0.8, 0.96], [-1.4, -0.8, 0.96]]) g.add(bx(0.07, h, 0.07, M.paintDark, [x, 1.17, z]));
  // glass
  const ws = pl(1.64, 0.96, M.glass, [0.88, 1.17, 0], [0, Math.PI / 2, 0]); ws.rotation.z = 0; g.add(ws); u.windshield = ws;
  g.add(pl(1.64, 0.96, M.glass, [-1.4, 1.17, 0], [0, -Math.PI / 2, 0]));
  g.add(pl(1.4, 0.88, M.glass, [-0.6, 1.2, -0.84]));
  g.add(pl(1.4, 0.88, M.glass, [-0.6, 1.2, 0.84]));
  // driver door: pivot at the front edge
  const door = new THREE.Group(); door.position.set(0.85, 0, 0.9); g.add(door); u.door = door;
  const panel = rb(1.5, 0.5, 0.06, 0.03, M.paint, [-0.75, 0.74, 0]); door.add(panel); u.panel = panel;
  const winG = new THREE.Group(); winG.position.set(-0.75, 1.02, 0); door.add(winG); u.win = winG;
  const wg = pl(1.42, 0.64, M.glass, [0, 0.32, -0.0]); winG.add(wg); u.winGlass = wg;
  door.add(bx(1.5, 0.03, 0.07, M.paintDark, [-0.75, 0.98, 0]));
  door.add(bx(0.2, 0.035, 0.05, M.steel, [-1.2, 0.92, 0.05]));
  // body seams
  g.add(bx(0.02, 0.5, 0.01, M.paintDark, [0.85, 0.74, 0.905]));
  // wheels
  for (const x of [1.35, -1.35]) for (const z of [0.9, -0.9]) {
    const w = new THREE.Group(); w.position.set(x, 0.34, z);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 28), M.tire); t.rotation.x = Math.PI / 2; w.add(t);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 20), M.rim); r.rotation.x = Math.PI / 2; w.add(r);
    g.add(w);
  }
  // lights
  for (const z of [0.6, -0.6]) { g.add(bx(0.05, 0.14, 0.34, M.lamp, [2.14, 0.78, z])); g.add(bx(0.05, 0.14, 0.34, M.tail, [-2.14, 0.8, z])); }
  g.add(bx(0.12, 0.12, 1.7, M.dash, [2.12, 0.46, 0]));
  // interior
  g.add(bx(2.4, 0.05, 1.6, M.floor, [-0.2, 0.34, 0]));
  for (const z of [0.45, -0.45]) {
    g.add(rb(0.55, 0.14, 0.5, 0.05, M.seat, [-0.1, 0.5, z]));
    const b = rb(0.12, 0.62, 0.5, 0.05, M.seat, [-0.42, 0.86, z]); b.rotation.z = 0.12; g.add(b);
  }
  g.add(rb(0.55, 0.14, 1.5, 0.05, M.seat, [-1.0, 0.5, 0]));
  const rbk = rb(0.12, 0.6, 1.5, 0.05, M.seat, [-1.3, 0.84, 0]); rbk.rotation.z = 0.12; g.add(rbk);
  g.add(rb(0.6, 0.34, 1.6, 0.06, M.dash, [0.8, 0.76, 0]));
  const sw = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 28), M.dash); sw.position.set(0.5, 1.02, 0.45); sw.rotation.y = Math.PI / 2; sw.rotation.x = 0.35; g.add(sw); u.wheel = sw;
  // seat belt: strap from the right shoulder to the left hip plus a buckle
  const belt = new THREE.Group(); g.add(belt); u.belt = belt;
  const strap = (a, b, w = 0.055) => { const d = b.clone().sub(a); const m = bx(w, d.length(), 0.012, M.belt, [0, 0, 0]); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
  const bk = bx(0.13, 0.09, 0.05, M.buckle, [0.02, 0.62, 0.22]); belt.add(bk); u.buckle = bk;
  belt.add(strap(V(-0.38, 1.28, 0.7), V(0.02, 0.62, 0.22)));
  belt.add(strap(V(-0.1, 0.6, 0.72), V(0.02, 0.62, 0.22)));
  g.userData = u;
  g.traverse(o => { if (o.isMesh) { o.castShadow = o.material !== M.glass; } });
  return g;
}

export function hammer() {
  const M = mats();
  const g = new THREE.Group();
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.2, 12), M.orange); g.add(h);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 10), M.steel); tip.position.y = 0.125; g.add(tip);
  return g;
}

export function person({ shirt = 0x2e9bb5, pants = 0x2b3a67, scale = 1 } = {}) {
  const M = materials(), Q = mats();
  const h = makeHuman('casual');
  const sM = M.cloth.clone(); sM.color.set(shirt);
  const pM = M.cloth.clone(); pM.color.set(pants);
  h.root.traverse(o => {
    if (!o.isMesh) return;
    const under = (a, b) => { let p = o; while (p) { if (p === a || p === b) return true; p = p.parent; } return false; };
    if (o.material === M.cloth) o.material = under(h.j.lHip, h.j.rHip) ? pM : sM;
    else if (o.material === M.skin && under(h.j.lAn, h.j.rAn)) o.material = Q.shoe;
  });
  h.root.scale.setScalar(scale);
  return h;
}

export function seatPose(h, extra = {}) {
  h.setPose({
    drop: -0.22, spine: [0.04, 0, 0], neck: [-0.04, 0, 0],
    lHip: [-1.45, 0, 0.06], rHip: [-1.45, 0, -0.06], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0], lAn: [-0.1, 0, 0], rAn: [-0.1, 0, 0],
    lSh: [-1.0, 0, 0.12], rSh: [-1.0, 0, -0.12], lEl: [-0.45, 0, 0], rEl: [-0.45, 0, 0],
    ...extra,
  });
}

export function seatIn(car, h, { x = -0.12, z = 0.45, y = 0.05 } = {}) {
  h.root.position.set(x, y, z); h.root.rotation.y = Math.PI / 2; car.add(h.root);
}

export function lakeWorld(scene, { level = 0, fog = null, ramp = true } = {}) {
  const M = mats();
  // lake surface plus a tinted "tank" around the car so submerged parts look submerged from the side
  const top = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), M.waterTop); top.rotation.x = -Math.PI / 2; top.position.y = level + 0.002; top.renderOrder = 4; scene.add(top);
  const vol = new THREE.Mesh(new THREE.BoxGeometry(11, 6, 11), M.water); vol.position.set(0, level - 3, 0.5); vol.renderOrder = 3; scene.add(vol);
  // shore, ramp, hills, trees
  if (ramp) {
    const shore = new THREE.Mesh(new THREE.BoxGeometry(40, 1.2, 30), M.grass); shore.position.set(-23, -0.55, 4); shore.receiveShadow = true; scene.add(shore);
    const rp = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 6), M.concrete); rp.position.set(-9.2, 0.0, 0); rp.rotation.z = -0.045; rp.receiveShadow = true; scene.add(rp);
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3, R = 48 + (i % 3) * 6;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(12 + (i % 4) * 3, 4 + (i % 3) * 2.5, 7), M.hill); hill.position.set(Math.cos(a) * R * 1.3, 1.5, Math.sin(a) * R * 1.3); scene.add(hill);
  }
  for (let i = 0; i < 7; i++) {
    const t = new THREE.Group();
    t.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1.4, 6), M.trunk));
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.0, 2.6, 7), M.leaf); c.position.y = 1.9; t.add(c);
    t.position.set(-14 - (i % 3) * 2.2, 0.5, -3 + i * 2.4); scene.add(t);
  }
  if (fog) scene.fog = new THREE.FogExp2(fog.color, fog.density);
  return { vol, top };
}

// a box of water inside the cabin: level is in car-local y
export function cabinWater(car, level) {
  const M = mats();
  const w = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1, 1.62), M.water.clone());
  w.material.opacity = 0.5; w.renderOrder = 6;
  w.userData.set = (lv) => { const hgt = Math.max(0.001, lv - 0.34); w.scale.y = hgt; w.position.set(-0.2, 0.34 + hgt / 2, 0); w.visible = lv > 0.36; };
  w.userData.set(level);
  car.add(w);
  return w;
}

// child on the rear bench, scared
export function seatKid(car, { z = 0.3 } = {}) {
  const k = person({ shirt: 0xf2c230, pants: 0x7a3b8c, scale: 0.62 });
  k.setPose({ drop: -0.27, spine: [0.04, 0, 0], lHip: [-1.45, 0, 0.06], rHip: [-1.45, 0, -0.06], lKn: [1.5, 0, 0], rKn: [1.5, 0, 0], lAn: [-0.1, 0, 0], rAn: [-0.1, 0, 0],
    lSh: [-0.7, 0, 0.35], rSh: [-0.7, 0, -0.35], lEl: [-0.9, 0, 0], rEl: [-0.9, 0, 0] });
  k.setMouth(0.6);
  k.root.position.set(-1.12, 0.4, z); k.root.rotation.y = Math.PI / 2; car.add(k.root);
  return k;
}

// white foam ring at the waterline, kept at world y = 0
export function foamRing(car) {
  const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false });
  const g = new THREE.Group();
  for (const [sx, sz, x, z] of [[4.5, 0.1, 0, 0.98], [4.5, 0.1, 0, -0.98], [0.1, 2.0, 2.28, 0], [0.1, 2.0, -2.28, 0]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.012, sz), m); b.position.set(x, 0, z); b.renderOrder = 5; g.add(b);
  }
  car.add(g); car.userData.foam = g;
  return g;
}
