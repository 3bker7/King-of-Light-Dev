// V3.503 — advisor aggregated rows: every Arabic literal in
// advisor.ts totals under 12 words (owner law: details in full
// under 12). V3.2790: counted per real line — multi-line text
// uses real breaks and renders whitespace-pre-line.
import { readFileSync } from 'fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version at least V3.2790', Number(GAME_VERSION.replace('V3.','')) >= 2790, GAME_VERSION);

const src = readFileSync('src/game/advisor.ts', 'utf8');
let long = 0;
for (const m of src.matchAll(/`([^`]*)`|'([^'\n]*)'/g)) {
  const t = (m[1] || m[2] || '').replace(/\$\{[^}]*\}/g, 'X');
  if (!/[\u0600-\u06ff]/.test(t)) continue;
  for (const line of t.split(/\\n|\n/)) {
    const words = line.split(/\s+/).filter(Boolean).length;
    if (words >= 12) { long++; console.log('LONG', words, line.slice(0, 120)); }
  }
}
ok('advisor literals >=12 words = 0', long === 0, String(long));
console.log(fails ? `${fails} FAIL` : 'v3503 ok');
process.exit(fails ? 1 : 0);
