// V3.1160 — top-bar vital labels (gold/population/satisfaction/stars),
// level line, PRO badge and settings label were 9px on the player face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('no 9px text in top bar', !bar.includes('text-[9px]'));
ok('vital labels 10px', (bar.match(/text-\[10px\] sm:text-\[11px\] font-extrabold leading-none whitespace-nowrap max-sm:portrait:hidden/g) ?? []).length >= 4);
ok('level line portrait 10px', bar.includes('text-[11px] max-sm:portrait:text-[10px]'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1160, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31160 ok ${pass}/${pass}`);
if (fail) process.exit(1);
