// V3.1109 — advisor fax read/dismiss, palace bank/advisor rows and
// market clear-seller-filter were small touch targets -> 44px.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');

const advisor = read('../src/components/AdvisorOverlay.tsx');
ok('fax read/dismiss 44px', advisor.includes('min-h-11 px-2.5 py-1.5 rounded-lg bg-[#EFE2C2]') && advisor.includes('min-h-11 px-2.5 py-1.5 rounded-lg bg-[#F5ECD4]'));

const inspector = read('../src/components/Inspector.tsx');
ok('palace bank/advisor rows 44px', inspector.includes('col-span-2 min-h-11 flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-[#FAF2DC]') && inspector.includes('col-span-2 min-h-11 flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-[#14524A]'));

const market = read('../src/components/MarketOverlay.tsx');
ok('clear seller filter 44px', market.includes('min-h-11 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E6F2EF]'));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1109, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31109 ok ${pass}/${pass}`);
if (fail) process.exit(1);
