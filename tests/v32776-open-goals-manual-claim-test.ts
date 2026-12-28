// V3.2776 — v3167 open-goals rewritten on manual-claim law
// (dev only): completion only readies «استلم الجائزة»; the press
// pays the exact old amounts once, as a game grant never charged
// to the treasury. Public untouched, no economy number changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  createOpenGoalsState, recordOpenGoalEvent, claimOpenGoalReward,
} from '../src/game/openGoals';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const T = Date.UTC(2026, 11, 13, 12);

ok('version at least V3.2776',
  Number(GAME_VERSION.replace('V3.', '')) >= 2776, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32776-open-goals-manual-claim-test.ts'"));
const legacy = readFileSync('tests/v3167-open-goals-test.ts', 'utf8');
ok('v3167 presses claimOpenGoalReward',
  legacy.includes('claimOpenGoalReward'));
ok('v3167 asserts record pays nothing',
  legacy.includes('completion pays nothing'));
ok('v3167 asserts ready before press',
  legacy.includes('ready before press'));

// 60 ticks of completion events: ready accumulates, reward stays
// empty every tick until the press.
let g = createOpenGoalsState();
let autoPaid = 0;
for (let i = 0; i < 60; i++) {
  const r = recordOpenGoalEvent(g, { collected: 50, employed: 0 }, T);
  g = r.goals;
  autoPaid += r.reward.coins + r.reward.silverPerCitizen
    + r.reward.goldPerCitizen + r.reward.diamonds + r.reward.goldFlat;
}
ok('60 ticks completion pays nothing', autoPaid === 0, String(autoPaid));
ok('ready before press', g.ready.length > 0 && g.claimed.length === 0,
  `ready=${g.ready.length} claimed=${g.claimed.length}`);
const first = g.ready[0];
const paid = claimOpenGoalReward(g, first, T);
ok('press pays once', paid.status === 'paid'
  && !paid.goals.ready.includes(first)
  && (paid.goals.claimed.includes(first) || first === 'alliance'));
const again = claimOpenGoalReward(paid.goals, first, T);
ok('second press pays nothing', again.status === 'already'
  && again.reward.coins === 0 && again.reward.silverPerCitizen === 0);
// Grant law in the reducer: no treasury charge, no deferral gate.
const reducer = readFileSync('src/game/gameState.ts', 'utf8');
ok('grant never treasury in reducer',
  reducer.includes('The treasury is never charged')
  && reducer.includes('gold: next.gold + paidFlatGold'));
ok('claim press is the only payer',
  reducer.includes("action.type === 'CLAIM_GOAL_REWARD'")
  && reducer.includes('claimOpenGoalReward(next.openGoals'));

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
