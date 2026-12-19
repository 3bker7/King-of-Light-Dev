// V3.1177 — palace office chips and labels were 10px, too small to read on the phone.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('no 10px text left', !src.includes('text-[10px]'));
ok('labels readable', (src.match(/text-\[11px\]/g) ?? []).length >= 117);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1177, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31177 ok ${pass}/${pass}`);
if (fail) process.exit(1);
