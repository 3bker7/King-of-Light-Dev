// V3.1243 — shares plain labels: raw cube/citizen ids and theme
// keys sat on the player's face in the estates panel. Name the
// land by row/column and declare unknown people plainly.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const face = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('no raw cube id label', !face.includes('قطعة ${cubeId}') && !face.includes('أصل ${cubeId}'));
ok('no raw citizen id label', !face.includes('مواطن ${id}'));
ok('land named by real use', face.includes('return landDisplayNameAr(cube);')); // healed to V3.3317 owner 12:16 law
ok('unknown citizen declared', face.includes('مواطن غير معروف'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1243, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31243 ok ${pass}/${pass}`);
if (fail) process.exit(1);
