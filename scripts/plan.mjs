// Prints a JSON matrix of render chunks, e.g. {"include":[{"idx":0,"from":0,"to":2},...]}
// Chunk edges are whole seconds, so at 30 fps every chunk starts on an exact frame.
import fs from 'node:fs';
const size = Number(process.argv[2] || 2);
const src = fs.readFileSync('src/timing.js', 'utf8');
const dur = Number(/export const DURATION = ([\d.]+);/.exec(src)[1]);
const include = [];
for (let from = 0, i = 0; from < dur; from += size, i++) include.push({ idx: i, from, to: Math.min(from + size, dur) });
console.log(JSON.stringify({ include }));
