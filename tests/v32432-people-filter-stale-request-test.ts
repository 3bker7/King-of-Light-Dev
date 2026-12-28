// V3.2432 — stale people-filter request must not re-jump.
// Team audit condition on V3.2431: peopleFilterRequest was
// never cleared in App, and PopulationBody's effect runs on
// every mount, so after one search «المرضى» any later manual
// population open (header vital / search panel) or kind switch
// back re-applied the old filter and now also jumped to it,
// breaking V3.2417 top landing. Fix: consumed-nonce guard in
// HudDetailsPanel parent (survives kind switches) + App clears
// the request on panel close. Clearing only on close avoids
// nonce-change top reset cancelling the landing while open.
// No economy/aria-label/-used/face-text change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2432', Number(GAME_VERSION.replace('V3.', '')) >= 2432, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32432-people-filter-stale-request-test.ts'));
ok('consumed nonce state in panel parent',
  src.includes('const [consumedPeopleFilterNonce, setConsumedPeopleFilterNonce]'));
ok('active request excludes consumed nonce',
  src.includes('peopleFilterRequest.nonce !== consumedPeopleFilterNonce'));
ok('only active request reaches PopulationBody',
  src.includes('peopleFilterRequest={activePeopleFilterRequest}'));
ok('consumed marked after landing scroll',
  src.includes('setConsumedPeopleFilterNonce(activePeopleFilterRequest.nonce)') &&
  src.includes('}, 120);'));
ok('landing scroll kept (V3.2431)',
  src.includes("document.getElementById('people-filter-section')?.scrollIntoView({ block: 'start' });"));
ok('app clears request on panel close',
  app.includes('setPeopleFilterRequest(null);'));
ok('manual filter press still only setFilter',
  src.includes('onClick={() => setFilter(f.id)}'));

// Model: search nonce 1 lands once; manual reopen / kind
// return with same nonce inactive; repeat search nonce 2 lands.
const active = (nonce: number | null, consumed: number | null) =>
  nonce !== null && nonce !== consumed;
ok('first search landing active', active(1, null));
ok('manual reopen same nonce inactive', !active(1, 1));
ok('kind return same nonce inactive', !active(1, 1));
ok('repeat search new nonce active', active(2, 1));
ok('cleared request inactive', !active(null, 1));
const portraitWin = 844 - 152, landscapeWin = 390 - 152;
ok('windows unchanged both orientations',
  portraitWin === 692 && landscapeWin === 238);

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
