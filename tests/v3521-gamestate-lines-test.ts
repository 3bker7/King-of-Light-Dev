// V3.519 — gamestate rows under 12 words.
import { readFileSync } from 'fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let fails = 0;
const ok = (n: gamestate, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.519', Number(GAME_VERSION.replace('V3.', '')) >= 517, GAME_VERSION);
const src = readFileSync('src/game/gameState.ts', 'utf8');
let long = 0;
for (const m of src.matchAll(/`([^`]*)`|'([^'\n]*)'|"([^"\n]*)"/g)) {
  const t = (m[1] || m[2] || m[3] || '').replace(/\$\{[^}]*\}/g, 'X');
  if (!/[\u0600-\u06ff]/.test(t)) continue;
  if (/=>|\(\);|\.join\(|&&|\? '/.test(t)) continue;
  for (const line of t.split(/\\n|\n/)) {
    const w = line.split(/\s+/).filter(Boolean).length;
    if (w >= 12) { long++; console.log('LONG', w, line.slice(0, 90)); }
  }
}
ok('long = 0', long === 0, String(long));
console.log(fails ? `${fails} FAIL` : 'v3519 ok');
process.exit(fails ? 1 : 0);
