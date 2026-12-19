// V3.1154 — search inputs were under 44px touch height.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const build = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('build search input 44px', /aria-label="حقل البحث"\s*\n?\s*className="[^"]*min-h-11/.test(build));
const map = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
ok('world-map search input 44px', /aria-label="ابحث باسم المملكة أو رقمها"\s*\n?\s*className="[^"]*min-h-11/.test(map));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1154, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31154 ok ${pass}/${pass}`);
if (fail) process.exit(1);
