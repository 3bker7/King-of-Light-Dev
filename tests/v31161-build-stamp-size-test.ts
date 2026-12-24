// V3.1161 — in-game build stamp was 9px at 45% opacity, unreadable.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const app = readFileSync('src/App.tsx', 'utf8');
ok('no 9px text left in App', !app.includes('text-[9px]'));
ok('stamp 12px stronger', app.includes('in-game-build-stamp pointer-events-none absolute bottom-1 left-2 z-10 text-xs font-semibold leading-[19px] text-[#2B2118]/60'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1161, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31161 ok ${pass}/${pass}`);
if (fail) process.exit(1);
