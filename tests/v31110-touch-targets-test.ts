// V3.1110 — advisor intro/wage and palace intro/store/house action
// buttons were small touch targets -> 44px.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

const advisor = read('../src/components/AdvisorOverlay.tsx');
ok('advisor intro dismiss 44px', advisor.includes('min-h-11 px-3 py-1.5 rounded-lg bg-[#C9962E]'));
ok('advisor wage fix 44px', advisor.includes('min-h-11 py-1.5 px-3 rounded-lg bg-[#14524A]'));

const palace = read('../src/components/PalaceOfficesOverlay.tsx');
ok('palace intro dismiss 44px', palace.includes('min-h-11 px-3 py-1.5 rounded-lg bg-[#C9962E]'));
ok('palace store go 44px', palace.includes('min-h-11 px-2.5 py-1.5 rounded-lg bg-[#C9962E]'));
ok('palace prepare house 44px', palace.includes('min-h-11 w-full py-1.5 px-3 rounded-lg bg-[#14524A]'));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1110, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31110 ok ${pass}/${pass}`);
if (fail) process.exit(1);
