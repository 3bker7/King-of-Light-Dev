// V3.1189 — no tick/local jargon on the player face.
// Material-requirements and monthly-goal lines said «كل نبضة» /
// «بالنبضة» / «محل محلي» — engine words a player should never read.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };

const mat = readFileSync(new URL('../src/game/materialRequirements.ts', import.meta.url), 'utf8');
const goals = readFileSync(new URL('../src/game/openGoals.ts', import.meta.url), 'utf8');
ok('no tick word in material lines', !/نبضة/.test(mat));
ok('no local word in material lines', !/محلي/.test(mat));
ok('no tick word in monthly goal lines', !/نبضة/.test(goals));
ok('plain recheck line kept', /الفحص بيتكرر لوحده/.test(mat));
ok('plain cap line kept', /الحد 500 مورد في المرة/.test(goals));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1189, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31189 ok ${pass}/${pass}`);
if (fail) process.exit(1);
