// V3.368 — the invite-code system ended (referral link replaced
// it): typing records nothing, old pending codes end unconverted,
// legacy ready rewards pay once, diamonds stay a recorded grant
// balance, not a spendable currency yet.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, openGoalCards, sanitizeOpenGoalsOnHydrate,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.368 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 16, 12);
const fresh = () => {
  const s = createFreshGameState(T, 11, createSeededRng(11));
  return {
    ...s, gold: 100000, treasurySilver: 0,
    openGoals: { ...createOpenGoalsState(), accountCreatedMs: T },
  };
};
let s = gameReducer(fresh(), {
  type: 'RECORD_OPEN_GOAL_EVENT', now: T + 1000,
  event: { inviteCode: 'friend-123', ownPlayerId: 'me-player', receiptId: 'invite-friend-123-me-player' },
});
ok(!s.openGoals!.inviteCodePending
  && !s.openGoals!.ready.includes('invite-code')
  && !s.openGoals!.claimed.includes('invite-code'),
  'typed code records nothing, never ready, never claims');
const beforeClaim = s;
s = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 3000 });
ok((s.adminDiamondCredit ?? 0) === (beforeClaim.adminDiamondCredit ?? 0)
  && !s.openGoals!.claimed.includes('invite-code'), 'claim press pays nothing');

// Old pending code survives hydrate as history and its card
// announces the end honestly, no claim button, exact old table.
const oldGoals = {
  ...createOpenGoalsState(), accountCreatedMs: T,
  inviteCodePending: 'friend-456', inviteCodeStatus: 'pending' as const,
};
const hydrated = sanitizeOpenGoalsOnHydrate(oldGoals);
ok(hydrated.inviteCodePending === 'friend-456',
  'old pending code preserved in save (history, not converted)');
const pendingCard = openGoalCards(hydrated, 0, T + 2000, 0)
  .find((c) => c.id === 'invite-code');
ok(!!pendingCard && !pendingCard.ready && pendingCard.claimIds.length === 0
  && pendingCard.statusAr.includes('غير متحقق')
  && pendingCard.statusAr.includes('رابط الإحالة'),
  'pending card announces ended system, no claim button');
ok(pendingCard?.rewards.map((r) => `${r.kind}:${r.amount}`).join(',') ===
  'diamonds:3,goldFlat:300,coins:3,goldPerCitizen:3', 'exact old invite reward unchanged on card');

// Legacy ready reward is not confiscated: manual claim pays once.
let legacy = fresh();
legacy = { ...legacy, openGoals: { ...legacy.openGoals, ready: ['invite-code'] } };
const legacyDiamonds = legacy.adminDiamondCredit ?? 0;
legacy = gameReducer(legacy, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 5000 });
ok(legacy.openGoals!.claimed.includes('invite-code'), 'legacy ready reward still claimable');
ok((legacy.adminDiamondCredit ?? 0) === legacyDiamonds + 3, 'legacy claim records exact 3 diamonds');

// Player-facing diamond wording: recorded grant balance, not spendable.
const referral = readFileSync('src/game/referral.ts', 'utf8');
const designs = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok(referral.includes('الماس رصيد منحة، غير قابل للصرف الآن'),
  'referral view names diamonds honestly');
const diamondView = readFileSync('src/game/diamondBalance.ts', 'utf8');
ok(diamondView.includes('الماس رصيد منحة مسجّل، مش عملة قابلة للصرف دلوقتي')
  && designs.includes('diamondBalanceView(state.adminDiamondCredit).linesAr'),
  'diamond store names balance honestly');
ok(objectives.includes('تفاصيل الدعوة موجودة في الإعدادات')
  && !objectives.includes('referralView'),
  'goals point to settings for referral');
ok(advisor.includes('ماس مسجّل (غير قابل للصرف دلوقتي)'), 'advisor names diamonds honestly');

console.log(`v3264-invite-diamond-honesty ${pass}/${pass + fail}`);
if (fail) process.exit(1);
