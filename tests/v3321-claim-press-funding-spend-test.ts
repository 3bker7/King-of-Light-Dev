// V3.323 — claim press / funding / spend honesty: one view in the
// objectives panel declares that completion only readies a reward,
// the press pays one goal once with the button locked, funding is
// all-or-nothing from the treasury (per-citizen at claim-time
// population, coin reserve at current price, flat gold in full,
// diamonds costing the treasury nothing as a recorded balance),
// an uncovered press deducts nothing and stays retryable while
// period goals still expire, and where each reward lands. Personal
// claim is XP-only; main-objective claim is a palace grant.
// No numbers or claim logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  claimOpenGoalReward, claimPressFundingSpendView,
  openGoalPeriodKeys, openGoalRewardCostSilver,
} from '../src/game/openGoals';
import { pressClaimId, releaseRejectedClaims, releaseStaleClaim } from '../src/game/claimRetry';

let n = 0;
let failed = 0;
const ok = (c: boolean, m: string) => {
  n++;
  if (!c) { failed++; console.log(`FAIL ${m}`); }
};

ok(GAME_VERSION === 'V3.396', `version stamped V3.323 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const { dayKey: D, monthKey: M } = openGoalPeriodKeys(T);
const fresh = createFreshGameState(T, 11, createSeededRng(11));

// View counts ready period vs non-period and declares the rules.
const goals = {
  ...fresh.openGoals!,
  ready: [`login:${D}`, `collect-month35:${M}`, 'invest-500', 'invite-friend:friend1'],
  claimed: ['invest-2000'],
};
const view = claimPressFundingSpendView(
  goals, fresh.citizens.length,
  Math.floor(fresh.gold * 100) + Math.max(0, Math.floor(fresh.treasurySilver ?? 0)),
  fresh.kingsCoin.priceSilver, false, 0, T);
ok(view.readyNow === 4 && view.readyPeriod === 2 && view.readyNonPeriod === 2,
  `ready split period/non-period (${view.readyNow}/${view.readyPeriod}/${view.readyNonPeriod})`);
ok(view.claimedTotal === 1, 'claimed total read from state');
ok(view.linesAr.some((l) => l.includes('إكمال الهدف لوحده مش بيصرف')),
  'completion-only-readies declared');
ok(view.linesAr.some((l) => l.includes('كل ضغطة بتستلم هدف واحد مرة واحدة')),
  'one press one goal declared');
ok(view.linesAr.some((l) => l.includes('من خزينة المملكة') && l.includes('منحة من قصر الشعب')),
  'treasury funding declared');
ok(view.linesAr.some((l) => l.includes('مفيش خصم جزئي')),
  'all-or-nothing uncovered declared');
ok(view.linesAr.some((l) => l.includes('بتضيع مع نهاية فترتها')),
  'period expiry declared');
ok(view.linesAr.some((l) => l.includes('الماس ما بيخصمش من الخزينة')),
  'diamonds cost treasury nothing declared');
ok(view.linesAr.some((l) => l.includes('هدفك الشخصي') && l.includes('خبرة بس')),
  'personal claim XP-only declared');
ok(view.linesAr.some((l) => l.includes('منحة ذهب من قصر الشعب')),
  'objective palace grant declared');

// Expired period ready ids are not counted as ready now.
const stale = claimPressFundingSpendView(
  { ...goals, ready: ['login:2026-12-14', 'invest-500'] },
  10, 100000, 1000, true, 2, T);
ok(stale.readyNow === 1 && stale.readyNonPeriod === 1,
  'expired daily ready not counted');
ok(stale.personalReady && stale.objectiveReady === 2,
  'personal/objective ready passed through');

// Cost formula the view describes: treasury cost = per-citizen x
// population + coin reserve at price; flat gold is a palace grant
// (V3.355), diamonds add nothing.
ok(openGoalRewardCostSilver(
  { coins: 1, goldPerCitizen: 1, silverPerCitizen: 0, goldFlat: 300 }, 10, 1000)
  === 1000 + 1000, 'treasury cost = citizens + coin reserve, flat gold palace-funded');
ok(openGoalRewardCostSilver(
  { coins: 0, goldPerCitizen: 0, silverPerCitizen: 0, goldFlat: 0 }, 10, 1000) === 0,
  'diamonds-only reward costs treasury zero');

// Engine: paid once, second press already, expired pays nothing.
const paidOnce = claimOpenGoalReward(goals, 'invest-500', T);
ok(paidOnce.status === 'paid' && paidOnce.reward.coins === 2, 'press pays ready goal');
ok(claimOpenGoalReward(paidOnce.goals, 'invest-500', T).status === 'already',
  'second press already claimed');
ok(claimOpenGoalReward(
  { ...goals, ready: ['login:2026-12-14'] }, 'login:2026-12-14', T).status === 'expired',
  'expired period press pays nothing');
ok(claimOpenGoalReward(goals, 'invest-2000', T).status === 'already',
  'claimed id never re-pays');

// Button lock: repeat press rejected, rejected claim re-arms,
// paid claim never re-arms from the timer.
const first = pressClaimId([], 'x');
ok(first.accepted && !pressClaimId(first.pressed, 'x').accepted,
  'double tap rejected synchronously');
ok(releaseRejectedClaims(first.pressed, ['x']).length === 0,
  'uncovered rejection re-enables button');
ok(releaseStaleClaim(first.pressed, [], 'x').length === 1,
  'paid claim never re-armed by timer');

// Reducer: uncovered press deducts nothing and stays ready;
// covered press pays and writes the ledger row.
const playId = `play60:${D}`;
let s = {
  ...fresh, gold: 5, treasurySilver: 0,
  openGoals: { ...fresh.openGoals!, ready: [playId], claimed: [] },
};
const poor = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(poor.gold === 5 && poor.openGoals!.ready.includes(playId)
  && !poor.openGoals!.claimed.includes(playId),
  'uncovered press deducts nothing, stays claimable');
s = { ...s, gold: 100 };
const rich = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(rich.kingsCoin.coinCents === s.kingsCoin.coinCents + 100
  && rich.openGoals!.claimed.includes(playId),
  'covered press pays the coin once');

// UI card is rendered in the objectives panel from the one view.
const ui = readFileSync('src/components/Objectives.tsx', 'utf8');
ok(ui.includes('استلام الجوائز — ضغط وتمويل وصرف')
  && ui.includes('claimPressFundingSpendView('),
  'claim card rendered from the one view');

console.log(`v3321 claim press funding spend: ${n - failed}/${n} passed`);
if (failed > 0) process.exit(1);
