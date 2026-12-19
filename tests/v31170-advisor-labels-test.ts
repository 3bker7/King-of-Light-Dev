// V3.1170 — advisor small lines: badges, counts and action labels
// were 10px, too small to read on the phone.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('no 10px advisor text left', !advisor.includes('text-[10px]'));
ok('advisor badges readable', (advisor.match(/text-\[11px\]/g) ?? []).length >= 60);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1170, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31170 ok ${pass}/${pass}`);
if (fail) process.exit(1);
