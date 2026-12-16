// V3.340 — invite code/verification/reward honesty: one live view
// over the same open-goals state settings and the challenge cards
// read. Defects pinned: a stored 'accepted' status with no ready
// goal promised a claim press that pays nothing, and the friend
// card merged both 15-day gates into one bar hiding which gate is
// behind. Typing a code only records it pending; no trusted
// verification/link exists, no date is promised, rewards pay only
// on a manual press from the treasury. No numbers changed.
import { readFileSync } from 'node:fs';
import { inviteCodeVerificationRewardView } from '../src/game/inviteView';
import {
  INVITE_CODE_WINDOW_MS, createOpenGoalsState, inviteCodeStatusAr,
  openGoalCards, xpForClaimedGoal,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(GAME_VERSION === 'V3.361', `version stamped V3.340 (${GAME_VERSION})`);
ok(INVITE_CODE_WINDOW_MS === 10 * 3600000
  && xpForClaimedGoal('invite-code') === 50
  && xpForClaimedGoal('invite-friend') === 300,
  'invite numbers unchanged: 10h window, XP 50/300');

const T = Date.UTC(2026, 11, 15, 12);
const fresh = (gold = 100000) => {
  const s = createFreshGameState(T, 11, createSeededRng(11));
  return {
    ...s, gold, treasurySilver: 0,
    openGoals: { ...createOpenGoalsState(), accountCreatedMs: T },
  };
};
const viewOf = (s: ReturnType<typeof fresh>, now = T + 1000, signedIn = true) =>
  inviteCodeVerificationRewardView({
    goals: s.openGoals, nowMs: now,
    ownPlayerId: signedIn ? 'uid-123' : 'guest-abc123',
    signedIn, citizens: s.citizens.length,
    treasurySilverTotal: Math.floor(s.gold * 100) + (s.treasurySilver ?? 0),
    palaceGold: s.palaceOfPeople.gold,
    coinPriceSilver: s.kingsCoin.priceSilver,
  });

// Own code: account uid vs device-local guest id, no guarantee.
const account = viewOf(fresh());
ok(account.titleAr === 'الدعوة — كود وتحقق وجائزة'
  && account.ownCodeIsAccount
  && account.linesAr[0].includes('رقم حسابك')
  && account.linesAr[0].includes('مش بيضمن جائزة'),
  'signed-in own code is the account number, no promised reward');
const guest = viewOf(fresh(), T + 1000, false);
ok(!guest.ownCodeIsAccount
  && guest.linesAr[0].includes('رقم محلي على الجهاز ده بس')
  && guest.linesAr[0].includes('هيتغير الرقم'),
  'guest own code declared device-local and changing on sign-in');

// Window: open with live remainder, closed forever, unknown start.
ok(account.boxOpen && account.windowKnown
  && account.linesAr[1].includes('الصندوق مفتوح')
  && account.linesAr[1].includes('6 لـ80'),
  'open window names remainder and code format');
const late = viewOf(fresh(), T + INVITE_CODE_WINDOW_MS + 1);
ok(!late.boxOpen && late.linesAr[1].includes('اتقفل للأبد'),
  'closed window declared forever');
const unknown = inviteCodeVerificationRewardView({
  goals: createOpenGoalsState(), nowMs: T, ownPlayerId: 'uid-123',
  signedIn: true, citizens: 9, treasurySilverTotal: 0, coinPriceSilver: 1000,
});
ok(!unknown.windowKnown && !unknown.boxOpen
  && unknown.linesAr[1].includes('مش مسجلة')
  && unknown.linesAr[1].includes('مش وعد'),
  'unknown window start declared, no promised opening');

// Typed code through the real engine: recorded pending only.
let s = gameReducer(fresh(), {
  type: 'RECORD_OPEN_GOAL_EVENT', now: T + 1000,
  event: { inviteCode: 'friend-123', ownPlayerId: 'uid-123', receiptId: 'invite-friend-123-uid-123' },
});
const pending = viewOf(s, T + 2000);
ok(pending.pendingCode === 'friend-123' && pending.canCorrect
  && !pending.codeReady && !pending.codeClaimed
  && pending.linesAr[2].includes('مستني تحقق صاحب الكود')
  && pending.linesAr[2].includes('مفيش معاد مضمون'),
  'typed code recorded pending, correctable, never ready');
s = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 3000 });
ok(!s.openGoals!.claimed.includes('invite-code'),
  'claim press pays nothing while pending');

// Defect: stored 'accepted' without a ready goal must not promise
// the press; with ready it may, claimed once.
const acceptedNoReady = {
  ...createOpenGoalsState(), accountCreatedMs: T,
  inviteCodeStatus: 'accepted' as const,
};
ok(inviteCodeStatusAr(acceptedNoReady, T + 1000).includes('مش جاهزة للاستلام')
  && !inviteCodeStatusAr(acceptedNoReady, T + 1000).includes('اضغط'),
  'accepted status alone promises no claim press');
ok(inviteCodeStatusAr(
  { ...acceptedNoReady, ready: ['invite-code'] }, T + 1000).includes('اضغط «استلم الجائزة»'),
  'accepted with a ready goal names the press');
ok(inviteCodeStatusAr(
  { ...acceptedNoReady, claimed: ['invite-code'] }, T + 1000).includes('اتستلمت خلاص'),
  'accepted after claim says claimed once');

// Reward tables + live treasury costing, gross vs net.
const pop = fresh().citizens.length;
const price = fresh().kingsCoin.priceSilver;
ok(account.codeTreasuryCostSilver === 3 * pop * 100 + 3 * price
  && account.codePalaceGrantGold === 300
  && account.codeNetTreasuryDeltaSilver === 300 * 100 - account.codeTreasuryCostSilver
  && account.friendCostSilver === 10 * pop * 100
  && account.codeCovered && account.friendCovered
  && account.linesAr[3].includes('3 ماس مسجّل + 300 ذهب + 3 عملات ملك + 3 ذهب لكل مواطن')
  && account.linesAr[4].includes('7 ماس مسجّل + 10 ذهب لكل مواطن'),
  'exact reward tables costed live, flat gold palace grant');
const poor = viewOf(fresh(10));
ok(!poor.codeCovered && !poor.friendCovered
  && poor.linesAr[3].includes('مش مكفي دلوقتي')
  && poor.linesAr[3].includes('من غير صرف جزئي'),
  'uncovered treasury declared, no partial deduction');

// Legacy ready code reward still claims exactly once, funded.
let legacy = fresh();
legacy = { ...legacy, openGoals: { ...legacy.openGoals, ready: ['invite-code'] } };
const goldBefore = legacy.gold;
legacy = gameReducer(legacy, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 5000 });
ok(legacy.openGoals!.claimed.includes('invite-code')
  && legacy.gold > goldBefore,
  'legacy ready invite reward claims once, palace grant lands');
const goldAfter = legacy.gold;
legacy = gameReducer(legacy, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 6000 });
ok(legacy.gold === goldAfter, 'second press pays nothing');

// Friend gates: both bars from the best recorded friend.
const withFriend = {
  ...createOpenGoalsState(), accountCreatedMs: T,
  inviteFriends: {
    f1: {
      loginDays: Array.from({ length: 10 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`),
      hourDays: Array.from({ length: 4 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`),
    },
  },
};
const friendCard = openGoalCards(withFriend, 0, T + 1000, 0)
  .find((c) => c.id === 'invite-friend');
ok(!!friendCard && friendCard.percent === Math.floor(4 / 15 * 100)
  && friendCard.requirements.some((r) => r.labelAr.includes('أيام دخول') && r.progress === 10)
  && friendCard.requirements.some((r) => r.labelAr.includes('أيام ساعة اللعب') && r.progress === 4),
  'friend card shows login and hour gates separately');
const friendView = inviteCodeVerificationRewardView({
  goals: withFriend, nowMs: T + 1000, ownPlayerId: 'uid-123',
  signedIn: true, citizens: pop, treasurySilverTotal: 10000000,
  coinPriceSilver: price,
});
ok(friendView.recordedFriends === 1 && friendView.bestFriendDays === 4
  && friendView.linesAr[5].includes('مش بيتحسب تلقائيًا')
  && friendView.linesAr[5].includes('التسجيل اللي عندك مش إثبات'),
  'recorded friend progress declared unproven, not auto-counted');

// Wiring: settings and challenge tab read the one view.
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
ok(modals.includes('inviteCodeVerificationRewardView({')
  && objectives.includes('inviteCodeVerificationRewardView({')
  && objectives.includes("tab === 'challenge'")
  && app.includes('openGoals={state.openGoals}')
  && app.includes('ownPlayerId={myPlayerId}'),
  'settings and challenge tab read the one invite view');

// One minute of real ticks: invariant holds, view stays truthful.
let sim: any = {
  ...createFreshGameState(T, 11, createSeededRng(11)),
  openGoals: { ...createOpenGoalsState(), accountCreatedMs: T },
};
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = viewOf(sim, T + 60000);
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} satisfaction=${sim.satisfaction} gold=${sim.gold} lines=${simView.linesAr.length}`);
ok(sim.population === sim.citizens.length
  && simView.linesAr.length === 6
  && simView.titleAr === 'الدعوة — كود وتحقق وجائزة',
  '60 ticks keep population === citizens and view truthful');

console.log(`v3339-invite-code-verification-reward ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
