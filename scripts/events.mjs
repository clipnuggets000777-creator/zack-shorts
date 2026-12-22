// Kumpulkan detik benturan dari adegan (tanpa menggambar) -> events.json untuk efek suara.
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
const ctx = new Proxy({ measureText: () => ({ width: 100 }) }, { get: (o, k) => k in o ? o[k] : () => {}, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
globalThis.__events = [];
const { SHOTS } = await import('../src/shots.js');
const makeStage = () => { const s = new THREE.Scene(); const u = {}; for (const k of ['top', 'mid', 'horizon', 'floorC']) u[k] = { value: new THREE.Color() }; s.userData = { sky: { material: { uniforms: u } }, key: new THREE.DirectionalLight() }; return s; };
for (const s of SHOTS) s.build({ makeStage });
const seen = new Set(), out = __events.sort((a, b) => a[0] - b[0]).filter(([t, k]) => { const id = k + Math.round(t * 7); if (seen.has(id)) return false; seen.add(id); return true; });
writeFileSync('events.json', JSON.stringify(out.map(([t, k]) => [+t.toFixed(3), k])));
const n = {}; for (const [, k] of out) n[k] = (n[k] || 0) + 1; console.log(n);
