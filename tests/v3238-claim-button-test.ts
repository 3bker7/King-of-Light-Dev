// V3.238 (Ahmed 2026-12-15): «استلم الجائزة» — goal rewards are
// NEVER collected automatically. Completion only marks ready; the
// reward + XP land on the player's press, once. An uncovered
// treasury keeps it claimable with the reason shown; unpressed
// period goals expire with their period; personal goals stay
// claimable; old auto-claimed saves never collect twice.
// V3.409 owner law supersedes the funding gate: the reward is a
// grant from the game to the citizens — the treasury is never
// charged and an empty treasury never defers the press; manual
// claim and one-time payment are unchanged.
import { readFileSync } from 'node:fs';
import {
  claimOpenGoalReward, createOpenGoalsState, openGoalCards,
  openGoalPeriodKeys, recordOpenGoalEvent, sanitizeOpenGoalsOnHydrate,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const keys = openGoalPeriodKeys(T);
const weekId = `collect-week:${keys.weekKey}`;

// 1) Completion without a press pays nothing.
const done = recordOpenGoalEvent(
  { ...createOpenGoalsState(), dayKey: keys.dayKey, weekKey: keys.weekKey, monthKey: keys.monthKey, collectedWeek: 2000 }, { employed: 0 }, T);
ok(done.reward.coins === 0 && done.reward.goldPerCitizen === 0
  && done.reward.silverPerCitizen === 0 && done.reward.diamonds === 0,
  'no reward without press');
ok(done.goals.ready.includes(weekId) && !done.goals.claimed.includes(weekId),
  'completion only marks ready');
const card = openGoalCards(done.goals, 0, T, 0).find((c) => c.period === 'weekly')!;
ok(card.ready && card.claimIds.includes(weekId)
  && card.statusAr === 'اكتمل. اضغط استلم الجائزة.', 'card shows press button state');

// 2) One press = one reward; second press = nothing.
const pressed = claimOpenGoalReward(done.goals, weekId, T);
ok(pressed.status === 'paid' && pressed.reward.coins === 2
  && pressed.reward.goldPerCitizen === 1, 'one press pays exact reward');
ok(pressed.goals.claimed.includes(weekId) && !pressed.goals.ready.includes(weekId),
  'press moves ready -> claimed');
const pressed2 = claimOpenGoalReward(pressed.goals, weekId, T);
ok(pressed2.status === 'already' && pressed2.reward.coins === 0
  && pressed2.reward.goldPerCitizen === 0, 'second press pays nothing');

// 3) Period expiry unpressed = no reward (daily + weekly).
const yesterday = T - 86400000;
const yKeys = openGoalPeriodKeys(yesterday);
const stale = { ...createOpenGoalsState(), ready: [`login:${yKeys.dayKey}`, weekId] };
const nextWeek = T + 7 * 86400000;
const expiredDaily = claimOpenGoalReward(stale, `login:${yKeys.dayKey}`, T);
ok(expiredDaily.status === 'expired' && expiredDaily.reward.silverPerCitizen === 0,
  'unpressed daily expires with its day');
const expiredWeekly = claimOpenGoalReward(stale, weekId, nextWeek);
ok(expiredWeekly.status === 'expired' && expiredWeekly.reward.coins === 0,
  'unpressed weekly expires with its week');
const rolled = recordOpenGoalEvent(stale, { employed: 0 }, nextWeek);
ok(!rolled.goals.ready.includes(weekId), 'rollover prunes expired ready');

// 4) Old saves auto-claimed before: never ready, never paid again.
const oldSave = sanitizeOpenGoalsOnHydrate({ claimed: [weekId], collectedWeek: 2000 });
const oldRecorded = recordOpenGoalEvent(oldSave, { employed: 0 }, T);
ok(!oldRecorded.goals.ready.includes(weekId), 'old claimed never becomes ready');
ok(claimOpenGoalReward(oldSave, weekId, T).status === 'already',
  'old claimed press pays nothing');

// 5) Reducer: no press = no pay; empty-treasury press still pays
//    the grant once + XP with no deduction (V3.409); a second
//    press pays nothing even with a full treasury.
let s = createFreshGameState(T, 11, createSeededRng(11));
s = gameReducer(s, { type: 'TICK', now: T });
ok((s.openGoals?.claimed.length ?? 0) === 0, 'tick alone claims nothing');
ok((s.openGoals?.ready.length ?? 0) > 0, 'tick marks completed goals ready');
let poor = {
  ...s, gold: 0, treasurySilver: 0,
  openGoals: { ...s.openGoals!, ready: [weekId], claimed: [] },
};
const citizensWealth0 = poor.citizens.reduce((a, c) => a + c.wealth, 0);
const xp0 = poor.personalGoal?.totalXp ?? 0;
poor = gameReducer(poor, { type: 'CLAIM_GOAL_REWARD', claimId: weekId, now: T });
ok(poor.gold === 0 && (poor.treasurySilver ?? 0) === 0, 'empty-treasury press deducts nothing');
ok(poor.openGoals!.claimed.includes(weekId) && !poor.openGoals!.ready.includes(weekId),
  'empty treasury never defers: press claims once');
ok(poor.citizens.reduce((a, c) => a + c.wealth, 0)
  === citizensWealth0 + poor.citizens.length,
  'grant pays +1 gold per citizen from an empty treasury');
ok(poor.toasts.some((t) => t.message.includes('منحة من اللعبة للمواطنين')),
  'grant named to the player');
ok(!poor.toasts.some((t) => t.message.includes('الخزينة مش مكفية')),
  'no uncovered-treasury deferral shown');
ok((poor.personalGoal?.totalXp ?? 0) === xp0 + 80, 'XP lands on the press');
let rich = { ...poor, gold: 500 };
const goldAfter = rich.gold;
rich = gameReducer(rich, { type: 'CLAIM_GOAL_REWARD', claimId: weekId, now: T });
ok(rich.gold === goldAfter && (rich.personalGoal?.totalXp ?? 0) === xp0 + 80,
  'second reducer press pays nothing');

// 6) Personal goal: completion marks ready only; press grants XP
//    once; it never expires unpressed.
let p = createFreshGameState(T, 11, createSeededRng(11));
p = {
  ...p,
  personalGoal: {
    ...p.personalGoal!, level: 1, xp: 0, totalXp: 0, completed: 0,
    chosen: { category: 'economy', labelAr: 'اجمع خزينة 1 ذهب', reasonAr: 'x', current: 0, target: 1, xp: 60 },
  },
};
p = gameReducer(p, { type: 'TICK', now: T });
ok(p.personalGoal?.readyClaim === true && (p.personalGoal?.totalXp ?? 0) === 0
  && p.personalGoal?.chosen !== null, 'personal completion pays no XP without press');
p = gameReducer(p, { type: 'CLAIM_PERSONAL_GOAL_REWARD', now: T + 30 * 86400000 });
ok((p.personalGoal?.totalXp ?? 0) === 60 && p.personalGoal?.chosen === null
  && p.personalGoal?.completed === 1, 'personal press grants XP once, never expires');
const pXp = p.personalGoal?.totalXp ?? 0;
p = gameReducer(p, { type: 'CLAIM_PERSONAL_GOAL_REWARD', now: T + 31 * 86400000 });
ok((p.personalGoal?.totalXp ?? 0) === pXp, 'personal second press pays nothing');

// 7) UI: clear press button wired for every goal kind.
const ui = readFileSync('src/components/Objectives.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
ok(ui.includes('استلم الجائزة') && ui.includes('onClaimGoalReward?.(claimId)')
  && ui.includes('onClaimPersonalGoal?.()') && ui.includes('onClaimObjective?.(obj.id)'),
  'claim button wired in objectives UI');
ok(ui.includes('منحة من اللعبة للمواطنين — من غير خصم من الخزينة')
  && !ui.includes('هيخصم من الخزينة'),
  'grant with no treasury deduction visible on card');
ok(app.includes("type: 'CLAIM_GOAL_REWARD'") && app.includes("type: 'CLAIM_PERSONAL_GOAL_REWARD'")
  && app.includes("type: 'CLAIM_OBJECTIVE_REWARD'"), 'claim actions dispatched');

console.log(`v3238 claim button: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
