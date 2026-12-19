// V3.1247 — owner: remove coloured status marks above citizens.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const people = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const transport = readFileSync('src/world3d/transportVisuals.ts', 'utf8');
ok('town/camp: no jewel sprite created', !people.includes('makeJewelSprite'));
ok('town/camp: no illness/status jewel names', !/illnessJewel|statusJewel/.test(people));
ok('carrier: no jewel sprite created', !transport.includes('makeJewelSprite'));
ok('carrier: no illness jewel name', !transport.includes('illnessJewel'));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1247, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31247 ok ${pass}/${pass}`);
if (fail) process.exit(1);
