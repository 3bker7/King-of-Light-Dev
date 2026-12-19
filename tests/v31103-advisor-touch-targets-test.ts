// V3.1103 — advisor daily/faxes small buttons become 44px touch targets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync(new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8');
const small = [...src.matchAll(/<button[\s\S]*?className="([^"]*)"[\s\S]*?>([\s\S]*?)<\/button>/g)]
  .filter((m) => /السابق|التالي|تحديد الكل كمقروء/.test(m[2]));
ok('three advisor buttons found', small.length === 3, String(small.length));
for (const m of small) ok('44px target', /min-h-11|min-h-\[44px\]/.test(m[1]), m[1]);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1103, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31103 ok ${pass}/${pass}`);
process.exit(fail ? 1 : 0);
