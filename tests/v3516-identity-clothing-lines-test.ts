// V3.516 — identity/clothing/wardrobe rows under 12 words.
import { readFileSync } from 'fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.516', Number(GAME_VERSION.replace('V3.', '')) >= 516, GAME_VERSION);
let long = 0;
for (const f of ['src/game/kingdomIdentity.ts', 'src/game/clothingView.ts', 'src/game/wardrobe.ts']) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/`([^`]*)`|'([^'\n]*)'|"([^"\n]*)"/g)) {
    const t = (m[1] || m[2] || m[3] || '').replace(/\$\{[^}]*\}/g, 'X');
    if (!/[\u0600-\u06ff]/.test(t)) continue;
    if (/=>|\(\);|\.join\(|&&|\? '/.test(t)) continue;
    for (const line of t.split(/\\n|\n/)) { const w = line.split(/\s+/).filter(Boolean).length; if (w >= 12) { long++; console.log('LONG', f, w, line.slice(0, 90)); } }
  }
}
ok('long = 0', long === 0, String(long));
console.log(fails ? `${fails} FAIL` : 'v3516 ok');
process.exit(fails ? 1 : 0);
