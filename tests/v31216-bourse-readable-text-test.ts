// V3.1216 — bourse panel readability: player text at 11px is too
// small to read on the phone; raise the whole panel to 12px (text-xs).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const bourse = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('no 11px player text in bourse', !bourse.includes('text-[11px]'), String((bourse.match(/text-\[11px\]/g) || []).length));
ok('bourse text raised to text-xs', (bourse.match(/text-xs/g) || []).length >= 30, String((bourse.match(/text-xs/g) || []).length));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1216, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31216 ok ${pass}/${pass}`);
if (fail) process.exit(1);
