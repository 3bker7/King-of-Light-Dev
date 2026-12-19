// V3.1250 — side menu with clock: compact pill, narrower menu,
// breathing room, readable clock, 44px touch, scene uncovered.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('menu narrower', bar.includes('max-2xl:w-[min(176px,64vw)]'));
ok('menu breathing', bar.includes('max-2xl:px-2.5 max-2xl:py-2.5'));
ok('clock readable', bar.includes('font-black tabular-nums-latin text-[#A7D8CE]')); // V3.1254 owner: pill smaller, clock text-xs
ok('pill compact portrait', bar.includes('max-sm:portrait:px-2'));
ok('touch kept', bar.includes('min-h-11 px-3 rounded-full') || bar.includes('min-h-11'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1250, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31250 ok ${pass}/${pass}`);
if (fail) process.exit(1);
