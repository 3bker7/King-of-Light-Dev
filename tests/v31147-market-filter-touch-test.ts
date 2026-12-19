// V3.1147 — market resource filter select was a ~28px target.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync(new URL('../src/components/MarketOverlay.tsx', import.meta.url), 'utf8');
ok('filter select 44px', src.includes('className="min-h-11 px-2.5 py-1 rounded-lg'));
ok('no small select left', !src.includes('className="px-2.5 py-1 rounded-lg'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1147, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31147 ok ${pass}/${pass}`);
if (fail) process.exit(1);
