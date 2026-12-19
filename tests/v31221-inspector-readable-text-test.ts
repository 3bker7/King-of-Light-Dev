// V3.1221 — inspector sheet readability: player text at 11px too small
// on the phone; raise the whole sheet to 12px (text-xs).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const panel = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('no 11px player text in inspector sheet', !panel.includes('text-[11px]'), String((panel.match(/text-\[11px\]/g) || []).length));
ok('inspector sheet text raised to text-xs', (panel.match(/text-xs/g) || []).length >= 170, String((panel.match(/text-xs/g) || []).length));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1221, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31221 ok ${pass}/${pass}`);
if (fail) process.exit(1);
