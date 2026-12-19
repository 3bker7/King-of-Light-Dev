// V3.1148 — recenter-map camera button was a 36px target beside 44px zoom.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const src = readFileSync(new URL('../src/components/WorldCanvas.tsx', import.meta.url), 'utf8');
ok('recenter button 44px', src.includes('className="min-h-11 min-w-11 px-2.5 rounded-xl bg-[#FBF3DF]'));
ok('no 36px recenter left', !src.includes('className="h-9 px-2.5 rounded-xl bg-[#FBF3DF]'));
ok('zoom neighbours stay 44px', (src.match(/className="w-11 h-11 flex items-center justify-center text-\[#14524A\]/g) || []).length === 2);
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1148, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31148 ok ${pass}/${pass}`);
if (fail) process.exit(1);
