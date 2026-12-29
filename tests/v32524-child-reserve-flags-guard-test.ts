// V3.2524 — child reserve at visible cap + flags guard hardening.
// Workers filled all 36 visible slots before familyCycle ran,
// so every child age<14 vanished whenever 36 staffed seats
// bound. Reserve up to 2 slots for real available children.
// Flags: full lifecycle, satisfaction/visit by name, wiring
// negatives (prev ref never reset, exact Escape branches).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { edgeOpenedFlags } from '../src/game/tutorial';
import { visibleChildReserve } from '../src/world3d/peopleAgents';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2524',
  Number(GAME_VERSION.replace('V3.', '')) >= 2524, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32524-child-reserve-flags-guard-test.ts'"));

// Child reserve law.
ok('36 workers + 1 child reserves 1', visibleChildReserve(36, 1) === 1);
ok('many children reserve capped 2', visibleChildReserve(36, 9) === 2);
ok('no children reserves 0', visibleChildReserve(36, 0) === 0);
ok('tiny target never reserves all', visibleChildReserve(2, 5) === 1);
ok('zero target reserves 0', visibleChildReserve(0, 5) === 0);
const pa = read('src/world3d/peopleAgents.ts');
ok('worker fill stops at target minus reserve',
  pa.includes('visibleChildReserve(targetCount, availableChildCount)') &&
  pa.includes('desiredSpecs.length >= workerCap'));
ok('reserved children claimed before family cycle',
  pa.indexOf('const childReserve') <
  pa.indexOf('const familyCycle'));
ok('reserve counts real available children only',
  pa.includes('ageYears(c, this.totalMonths) < 14)')); 

// Flags full lifecycle.
let r = edgeOpenedFlags(new Set(), [[true, 'objectives-opened']], []);
ok('first open from empty prev latches',
  r.fresh.join() === 'objectives-opened');
let prev = r.on;
r = edgeOpenedFlags(prev, [[true, 'objectives-opened']],
  ['objectives-opened']);
ok('staying open latches nothing', r.fresh.length === 0);
// Restart while closed, then open: must latch (no over-fix).
r = edgeOpenedFlags(new Set(), [[false, 'objectives-opened']], []);
r = edgeOpenedFlags(r.on, [[true, 'objectives-opened']], []);
ok('restart closed then open latches', r.fresh.length === 1);
// Double restart while open: never re-latches.
prev = new Set(['objectives-opened']);
for (let i = 0; i < 2; i++) {
  r = edgeOpenedFlags(prev, [[true, 'objectives-opened']], []);
  prev = r.on;
}
ok('double restart while open never re-latches', r.fresh.length === 0);
// Satisfaction / visit by name, restart-while-open.
for (const flag of ['satisfaction-opened', 'visit-opened']) {
  r = edgeOpenedFlags(new Set([flag]), [[true, flag]], []);
  ok(`${flag} open at restart does not re-latch`, r.fresh.length === 0);
  r = edgeOpenedFlags(r.on, [[false, flag]], []);
  r = edgeOpenedFlags(r.on, [[true, flag]], []);
  ok(`${flag} close+reopen latches once`, r.fresh.join() === flag);
}
// prev not mutated; duplicates and false dynamic names safe.
const frozen = new Set(['a-opened']);
r = edgeOpenedFlags(frozen,
  [[true, 'b-opened'], [true, 'b-opened'],
   [false, 'theme-chosen:null']], []);
ok('prev set not mutated', frozen.size === 1 && !frozen.has('b-opened'));
ok('duplicate pair latches once, false dynamic never',
  r.fresh.join() === 'b-opened', JSON.stringify(r.fresh));
// Already opened with empty prev: no duplicate, on updates.
r = edgeOpenedFlags(new Set(), [[true, 'a-opened']], ['a-opened']);
ok('already-opened flag not duplicated, on updated',
  r.fresh.length === 0 && r.on.has('a-opened'));
// Simultaneous edges keep now order; category switch latches new.
r = edgeOpenedFlags(new Set(['build-opened', 'build-opened:food']),
  [[true, 'build-opened'], [true, 'build-opened:industry'],
   [true, 'bank-opened']], ['build-opened', 'build-opened:food']);
ok('category switch + simultaneous order',
  r.fresh.join(',') === 'build-opened:industry,bank-opened',
  JSON.stringify(r.fresh));

// Wiring negatives.
const app = read('src/App.tsx');
ok('satisfaction pair exact, not any hudDetail',
  app.includes("[hudDetail === 'satisfaction', 'satisfaction-opened']"));
ok('visit pair exact', app.includes("[!!visitingKingdom, 'visit-opened']"));
ok('third arg is openedFlags itself',
  app.includes('edgeOpenedFlags(openedPrevRef.current, now, openedFlags)'));
const restartAt = app.indexOf('onRestartTutorial');
const restartBlock = restartAt === -1 ? '' :
  app.slice(restartAt, restartAt + 1600);
ok('restart never resets prev ref (would revive defect)',
  restartBlock.length > 0 && !restartBlock.includes('openedPrevRef'));
// Exact Escape branches bounded by their own break.
for (const kind of ['land-offer', 'selection', 'citizen-card']) {
  const i = app.indexOf(`case '${kind}':`);
  const end = i === -1 ? -1 : app.indexOf('break;', i);
  const block = i === -1 || end === -1 ? '' : app.slice(i, end);
  ok(`${kind} Escape branch itself cancels return, no marker`,
    block.includes('setLastPanel(null)') &&
    !block.includes('markEscapePanelClose'), block.slice(0, 200));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
