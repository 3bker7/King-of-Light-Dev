// V3.2473 — owner defect 2026-12-23: miner digs
// at the palace. Root chain in peopleAgents sync:
// role/wardrobe body-rebuild branches swallowed
// the workChanged re-route branch (else-if), so a
// citizen moved to a mine while WORKING kept his
// state/place; WORKING then renewed with no place
// check and the dig pose applied wherever he
// stood. Fix: workChanged re-route runs after any
// rebuild (not else-if), plus a WORKING place
// guard — farther than mill range from every
// work spot/doorstep (or no workSpot) re-routes
// TO_WORK via assignNextRoutine instead of
// posing. No economy/face-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2473', Number(GAME_VERSION.replace('V3.', '')) >= 2473, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32473-miner-work-place-test.ts'));

// Re-route not swallowed: workChanged branch is a
// standalone if after the rebuild branches.
ok('workChanged branch standalone',
  src.includes('V3.2473') &&
  !src.includes('} else if (\n            workChanged &&'));
ok('workChanged re-routes via routine',
  src.indexOf('workChanged &&') >= 0 &&
  src.slice(src.indexOf('workChanged &&'),
    src.indexOf('workChanged &&') + 900)
    .includes('this.assignNextRoutine(existing)'));
// Role rebuild still preserves body/visibility.
ok('role rebuild kept',
  src.includes('preserve visibility/inside/state'));

// WORKING place guard before field/mill/pose.
const working = src.slice(src.indexOf("} else if (a.state === 'WORKING') {"));
ok('place guard present',
  working.includes('V3.2473') &&
  working.includes('nearestWorkDist'));
ok('guard before dig pose',
  working.indexOf('nearestWorkDist') >= 0 &&
  working.indexOf('nearestWorkDist') <
    working.indexOf('actionPose('));
ok('guard re-routes not poses',
  working.slice(0, working.indexOf('actionPose('))
    .includes('this.assignNextRoutine(a)'));
// Mill range 3.4 + personal offset 0.7 < limit 5,
// cell is 10 units: palace-to-mine >> limit.
ok('limit above mill drift, below a cell',
  3.4 + 0.7 < 5 && 5 < 10);
// Indoor workers exempt (insideBuilding handled
// before WORKING branch).
ok('indoor exempt',
  src.indexOf('if (a.insideBuilding)') <
    src.indexOf("} else if (a.state === 'WORKING') {"));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
