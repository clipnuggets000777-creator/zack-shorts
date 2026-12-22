// render satu still per adegan: node scripts/sheet.mjs <dari> <sampai> <dir>
import { ROWS } from '../src/timing.js';
import { execFileSync } from 'node:child_process';
const [a, b, dir] = process.argv.slice(2);
const ts = ROWS.slice(+a, +b).map(r => (r.start + Math.min((r.end - r.start) * 0.7, 2.4)).toFixed(2));
execFileSync('node', ['render.mjs', 'stills', ts.join(','), dir], { stdio: 'inherit', env: { ...process.env, GL: 'swiftshader' } });
