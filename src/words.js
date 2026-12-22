// Waktu tiap kata (perkiraan dari suku kata) — dipakai animasi dan efek suara.
import { CUES } from './cues.js';
const syl = (w) => (w.toLowerCase().match(/[aiueo]/g) || []).length + 1.2 * (w.match(/[.,!?]/g) || []).length;
export function wordTime(row, word) {
  const ws = row.text.split(' '), tot = ws.reduce((a, w) => a + syl(w), 0), [a, b] = row.voice;
  let acc = 0;
  for (const w of ws) { if (w.toLowerCase().includes(word.toLowerCase())) return a - row.start + (b - a) * acc / tot; acc += syl(w); }
  console.warn('cue tidak ketemu: ' + word + ' / ' + row.text); return 0.5;
}
export const cueFor = (row) => CUES[Object.keys(CUES).find(k => row.text.startsWith(k))] || [];
// cakar: satu ayunan tiap P detik, kena pada fase 0.55
export const HIT = { attack: { period: 1.0, at: 0.55 }, bite: { period: 1.15, at: 0.55 }, strike: { period: 99, at: 0.0066 } };
// kebun pisang: kecepatan gerombolan dan titik tabrak tiap pohon
export function charge(row) {
  const v = 1.05, lead = -2.6, first = Math.max(1.2, wordTime(row, 'merobohkan') - 1.6);
  const trees = [0, 1, 2, 3, 4, 5].map(i => { const t = first + i * 0.55; return { t, x: lead + v * t + 0.3, z: [0.65, -0.9, 0.25, 0.8, -0.6, 0.5][i] }; });
  return { v, trees };
}
