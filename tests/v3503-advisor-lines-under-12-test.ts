// V3.503 — advisor aggregated rows: every Arabic literal in
// advisor.ts totals under 12 words (owner law: details in full
// under 12). Multiline templates counted whole, not per physical
// line — the DOM renders the whole string as one block.
import { readFileSync } from 'fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.503', parseFloat(GAME_VERSION.slice(1)) >= 3.503, GAME_VERSION);

const src = readFileSync('src/game/advisor.ts', 'utf8');
let long = 0;
for (const m of src.matchAll(/`([^`]*)`|'([^'\n]*)'/g)) {
  const t = (m[1] || m[2] || '').replace(/\$\{[^}]*\}/g, 'X');
  if (!/[\u0600-\u06ff]/.test(t)) continue;
  const words = t.replace(/\\n/g, ' ').split(/\s+/).filter(Boolean).length;
  if (words >= 12) { long++; console.log('LONG', words, t.slice(0, 120)); }
}
ok('advisor literals >=12 words = 0', long === 0, String(long));
console.log(fails ? `${fails} FAIL` : 'v3503 ok');
process.exit(fails ? 1 : 0);
