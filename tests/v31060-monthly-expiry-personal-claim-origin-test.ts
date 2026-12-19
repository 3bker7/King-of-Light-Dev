// V3.1060 — consistency slice, no numbers changed:
// (1) an unclaimed monthly goal expires through the real reducer
// when the period rolls over, while a ready personal goal stays
// claimable and pays on its press; (2) the two stale claim
// comments now say what V3.409 made true — a game grant with no
// treasury deduction; (3) the empire-origin card line drops its
// trailing dot: «من الإمبراطورية».
import { readFileSync } from 'node:fs';
import { citizenOriginView } from '../src/game/citizenOrigin';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { personalGoalChoices } from '../src/game/personalGoals';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamped', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

// ── Monthly expiry + personal survival through the real reducer ──
const DEC31 = Date.UTC(2026, 11, 31, 12);
const JAN1 = Date.UTC(2027, 0, 1, 12);
const fresh = createFreshGameState(DEC31, 11, createSeededRng(11));
const choice = personalGoalChoices(fresh)[0];
const start: GameState = {
  ...fresh,
  toasts: [],
  openGoals: {
    ...fresh.openGoals,
    dayKey: '2026-12-31',
    monthKey: '2026-12',
    collectedMonth: 123,
    loginDaysMonth: ['2026-12-31'],
    ready: ['employ:2026-12'],
    claimed: [],
    lastGoalMs: DEC31,
  },
  personalGoal: {
    ...fresh.personalGoal,
    level: fresh.personalGoal?.level ?? 1,
    chosen: choice,
    deferred: false,
    history: fresh.personalGoal?.history ?? [],
    completed: 0,
    readyClaim: true,
  },
};
check('setup: monthly ready, personal ready',
  start.openGoals.ready.includes('employ:2026-12')
  && start.personalGoal?.readyClaim === true);

const rolled = gameReducer(start, { type: 'TICK', now: JAN1 } as never);
check('period rolled to the new month',
  rolled.openGoals.monthKey === '2027-01'
  && rolled.openGoals.loginDaysMonth.includes('2027-01-01')
  && !rolled.openGoals.loginDaysMonth.includes('2026-12-31'),
  JSON.stringify(rolled.openGoals.loginDaysMonth));
check('unclaimed monthly goal expired, never claimed',
  !rolled.openGoals.ready.includes('employ:2026-12')
  && !rolled.openGoals.claimed.includes('employ:2026-12'),
  JSON.stringify(rolled.openGoals.ready));
check('ready personal goal survives the rollover',
  rolled.personalGoal?.readyClaim === true
  && rolled.personalGoal?.chosen?.category === choice.category);

const purse = (st: GameState) => st.citizens.reduce(
  (n, c) => n + c.wealth * 100 + (c.wageSilver ?? 0), 0);
// Pressing after the period, before any rollover tick prunes it,
// answers «expired» by name and pays nothing.
const expiredPress = gameReducer(start, {
  type: 'CLAIM_GOAL_REWARD', claimId: 'employ:2026-12', now: JAN1,
} as never);
check('expired monthly press pays nothing, claims nothing',
  purse(expiredPress) === purse(start)
  && !expiredPress.openGoals.claimed.includes('employ:2026-12')
  && !expiredPress.openGoals.ready.includes('employ:2026-12')
  && expiredPress.toasts.some((t) => t.message.includes('انتهت فترتها')),
  JSON.stringify(expiredPress.toasts.map((t) => t.message)));
// After the rollover tick already pruned it, the same press is a
// plain refusal — still pays and claims nothing.
const rolledPress = gameReducer(rolled, {
  type: 'CLAIM_GOAL_REWARD', claimId: 'employ:2026-12', now: JAN1,
} as never);
check('post-rollover monthly press pays and claims nothing',
  purse(rolledPress) === purse(rolled)
  && !rolledPress.openGoals.claimed.includes('employ:2026-12'));

const personalPress = gameReducer(rolledPress, {
  type: 'CLAIM_PERSONAL_GOAL_REWARD', now: JAN1,
} as never);
check('personal goal still claimable after rollover, pays on press',
  personalPress.personalGoal?.readyClaim === false
  && personalPress.personalGoal?.chosen === null
  && personalPress.personalGoal?.completed === 1,
  JSON.stringify(personalPress.personalGoal));

// ── Stale claim comments now match the V3.409 grant law ──────────
const openGoalsSrc = readFileSync('src/game/openGoals.ts', 'utf8');
const gameStateSrc = readFileSync('src/game/gameState.ts', 'utf8');
check('openGoals claim comment: grant, no treasury gate',
  openGoalsSrc.includes('no treasury-coverage gate')
  && !openGoalsSrc.includes('Treasury coverage is the caller'));
check('gameState claim comment: grant, no treasury deduction',
  gameStateSrc.includes('as a game grant with no treasury deduction')
  && !gameStateSrc.includes('gated by the treasury'));

// ── Empire-origin line: no trailing dot ──────────────────────────
check('empire origin line reads من الإمبراطورية',
  citizenOriginView(fresh.citizens[0]).linesAr[0] === 'من الإمبراطورية',
  citizenOriginView(fresh.citizens[0]).linesAr.join(' | '));

// One minute of real ticks from the claimed state.
let sim: GameState = personalPress;
for (let i = 0; i < 60; i += 1) {
  sim = gameReducer(sim, { type: 'TICK', now: JAN1 + (i + 1) * 1000 } as never);
}
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} satisfaction=${sim.satisfaction} gold=${sim.gold}`);
check('60 ticks keep population === citizens, state finite',
  sim.population === sim.citizens.length
  && Number.isFinite(sim.gold) && Number.isFinite(sim.satisfaction));

console.log(`v31060-monthly-expiry-personal-claim-origin ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
