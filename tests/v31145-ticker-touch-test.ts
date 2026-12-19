// V3.1145 — bourse ticker tap target was 18-28px tall.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync(new URL('../src/components/Ticker.tsx', import.meta.url), 'utf8');
ok('interactive ticker 44px', src.includes('min-h-11'));
ok('no 18px ticker height', !src.includes('h-[18px]'));
ok('ticker still opens bourse', src.includes('onClick={interactive ? onOpenBourse : undefined}'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1145, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31145 ok ${pass}/${pass}`);
if (fail) process.exit(1);
