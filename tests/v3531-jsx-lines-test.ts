// V3.531 — JSX player-facing rows under 12 words.
import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';
import { GAME_VERSION } from '../src/game/updateGuard';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.531', Number(GAME_VERSION.replace('V3.', '')) >= 531, GAME_VERSION);
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => {
  const p = join(d, n);
  return statSync(p).isDirectory() ? walk(p) : p.endsWith('.tsx') ? [p] : [];
});
let long = 0;
for (const f of walk('src')) {
  const src = readFileSync(f, 'utf8').replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of src.matchAll(/>([^<>{}]+)</g)) {
    const t = m[1];
    if (!/[\u0600-\u06ff]/.test(t)) continue;
    for (const line of t.split('\n')) {
      const w = line.split(/\s+/).filter(Boolean).length;
      if (w >= 12) { long++; console.log('LONG', f, w, line.trim().slice(0, 90)); }
    }
  }
}
ok('long = 0', long === 0, String(long));
console.log(fails ? `${fails} FAIL` : 'v3531 ok');
process.exit(fails ? 1 : 0);
