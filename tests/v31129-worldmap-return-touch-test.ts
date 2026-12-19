// V3.1129 — world-map "return to my kingdom" button was 32x32
// (w-8 h-8) while its zoom neighbours are 44x44 (w-11 h-11).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync(new URL('../src/components/WorldMapOverlay.tsx', import.meta.url), 'utf8');
for (const [name, re] of [
  ['zoom in', /aria-label="تكبير"\s*\n\s*className="([^"]*)"/],
  ['zoom out', /aria-label="تصغير"\s*\n\s*className="([^"]*)"/],
  ['return home', /aria-label="العودة لمملكتي"\s*\n\s*className="([^"]*)"/],
] as const) {
  const c = src.match(re)?.[1] ?? '';
  ok(`${name} 44px`, c.includes('w-11') && c.includes('h-11'), c.slice(0, 60));
}
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1129, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31129 ok ${pass}/${pass}`);
if (fail) process.exit(1);
