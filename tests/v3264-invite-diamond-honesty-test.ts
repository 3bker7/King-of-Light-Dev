// V3.264 — a locally typed invite code is pending verification, never
// a reward by itself; diamonds are a recorded grant balance, not a
// spendable currency yet.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, inviteCodeBoxOpen, inviteCodeStatusAr,
  openGoalCards, sanitizeOpenGoalsOnHydrate,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(GAME_VERSION === 'V3.333', `version stamped V3.292 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const fresh = () => {
  const s = createFreshGameState(T, 11, createSeededRng(11));
  return {
    ...s, gold: 100000, treasurySilver: 0,
    openGoals: { ...createOpenGoalsState(), accountCreatedMs: T },
  };
};
const redeem = (s: ReturnType<typeof fresh>, code: string, own = 'me-player', now = T + 1000) =>
  gameReducer(s, {
    type: 'RECORD_OPEN_GOAL_EVENT', now,
    event: { inviteCode: code, ownPlayerId: own, receiptId: `invite-${code}-${own}` },
  });

// A well-formed local string proves no friend account exists.
let s = redeem(fresh(), 'friend-123');
ok(s.openGoals!.inviteCodeStatus === 'pending', 'local code is pending verification');
ok(s.openGoals!.inviteCodePending === 'friend-123', 'pending code recorded');
ok(!s.openGoals!.ready.includes('invite-code'), 'local code does not become ready');
ok(!s.openGoals!.claimed.includes('invite-code'), 'local code does not claim');
ok(inviteCodeBoxOpen(s.openGoals, T + 2000), 'box stays open in window to correct a typo');
ok(!s.openGoals!.receipts.includes('invite-friend-123-me-player'), 'pending attempt burns no receipt');
ok(inviteCodeStatusAr(s.openGoals).includes('مستني تحقق صاحب الكود'), 'pending reason shown');
ok(inviteCodeStatusAr(s.openGoals).includes('مش هتتفتح من كتابة الكود بس'), 'no reward from typing alone');
const pendingCard = openGoalCards(s.openGoals, 0, T + 2000, 0).find((c) => c.id === 'invite-code');
ok(!!pendingCard && !pendingCard.ready && pendingCard.claimIds.length === 0,
  'pending card has no claim button');
ok(pendingCard?.statusAr.includes('مستني تحقق صاحب الكود') ?? false, 'card shows pending reason');
ok(pendingCard?.rewards.map((r) => `${r.kind}:${r.amount}`).join(',') ===
  'diamonds:3,goldFlat:300,coins:3,goldPerCitizen:3', 'exact invite reward unchanged');

const beforeClaim = s;
s = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 3000 });
ok((s.adminDiamondCredit ?? 0) === (beforeClaim.adminDiamondCredit ?? 0)
  && !s.openGoals!.claimed.includes('invite-code'), 'claim press pays nothing while pending');

// Correcting the pending code inside the first 10 hours is safe: still
// unverified, still no reward.
s = redeem(s, 'friend-456', 'me-player', T + 4000);
ok(s.openGoals!.inviteCodePending === 'friend-456'
  && s.openGoals!.inviteCodeStatus === 'pending'
  && !s.openGoals!.ready.includes('invite-code'), 'pending code can be corrected, still unverified');

// Pending survives save/hydrate and remains visible after the window;
// a late replacement cannot overwrite the timely recorded code.
const hydrated = sanitizeOpenGoalsOnHydrate(s.openGoals);
ok(hydrated.inviteCodePending === 'friend-456' && hydrated.inviteCodeStatus === 'pending',
  'pending code survives hydrate');
const late = redeem(s, 'friend-789', 'me-player', T + 10 * 3600000 + 1);
ok(late.openGoals!.inviteCodePending === 'friend-456', 'late code cannot replace timely pending code');
ok(late.openGoals!.inviteCodeStatus === 'late', 'late replacement explained');
const lateCard = openGoalCards(late.openGoals, 0, T + 10 * 3600000 + 2, 0)
  .find((c) => c.id === 'invite-code');
ok(!!lateCard && lateCard.statusAr.includes('مستني تحقق صاحب الكود'),
  'pending card remains visible after window');

// A reward already ready in an old save is not confiscated: manual
// claim still pays Ahmed's exact table once.
let legacy = fresh();
legacy = { ...legacy, openGoals: { ...legacy.openGoals, ready: ['invite-code'] } };
const legacyDiamonds = legacy.adminDiamondCredit ?? 0;
legacy = gameReducer(legacy, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 5000 });
ok(legacy.openGoals!.claimed.includes('invite-code'), 'legacy ready reward still claimable');
ok((legacy.adminDiamondCredit ?? 0) === legacyDiamonds + 3, 'legacy claim records exact 3 diamonds');

// Player-facing diamond wording: recorded grant balance, not spendable.
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const designs = readFileSync('src/components/DesignsStoreOverlay.tsx', 'utf8');
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
const advisor = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok(modals.includes('بعد تحقق صاحب الكود'), 'settings says reward waits for owner verification');
ok(modals.includes('الماس رصيد منحة مسجّل، مش عملة قابلة للصرف دلوقتي'),
  'settings names diamonds honestly');
// V3.313: the text lives in the one diamondBalanceView the store reads.
const diamondView = readFileSync('src/game/diamondBalance.ts', 'utf8');
ok(diamondView.includes('الماس رصيد منحة مسجّل، مش عملة قابلة للصرف دلوقتي')
  && designs.includes('diamondBalanceView(state.adminDiamondCredit).linesAr'),
  'diamond store names balance honestly');
ok(objectives.includes('الماس رصيد منحة مسجّل، مش قابل للصرف دلوقتي'),
  'goals name diamonds honestly');
ok(advisor.includes('ماس مسجّل (غير قابل للصرف دلوقتي)'), 'advisor names diamonds honestly');

console.log(`v3264-invite-diamond-honesty ${pass}/${pass + fail}`);
if (fail) process.exit(1);
