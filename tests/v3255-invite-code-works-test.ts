// V3.368: the invite-code system ENDED (Ahmed 2026-12-16) and the
// referral link replaced it. Typing a code records nothing new and
// never becomes ready; old pending codes end unconverted with an
// honest announcement; a legacy ready reward still pays once on
// «استلم الجائزة» (no confiscation).
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, openGoalCards,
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
const redeem = (s: ReturnType<typeof fresh>, code: string, own = 'me-player', now = T + 1000) =>
  gameReducer(s, {
    type: 'RECORD_OPEN_GOAL_EVENT', now,
    event: { inviteCode: code, ownPlayerId: own, receiptId: `invite-${code}-${own}` },
  });

// Any typed code now records nothing, never ready, never claims.
for (const code of ['friend-123', 'me-player', 'x!']) {
  const s = redeem(fresh(), code);
  ok(!s.openGoals!.inviteCodePending
    && !s.openGoals!.ready.includes('invite-code')
    && !s.openGoals!.claimed.includes('invite-code'),
    `typed code ${code} records nothing after the system ended`);
}
let s = redeem(fresh(), 'friend-123');
const diamonds = s.adminDiamondCredit ?? 0;
s = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 4000 });
ok(!s.openGoals!.claimed.includes('invite-code')
  && (s.adminDiamondCredit ?? 0) === diamonds, 'claim press pays nothing without legacy ready');

// Old pending code: card announces the end, no claim button, no conversion.
const pendingGoals = {
  ...createOpenGoalsState(), accountCreatedMs: T,
  inviteCodePending: 'friend-123', inviteCodeStatus: 'pending' as const,
};
const card = openGoalCards(pendingGoals, 0, T + 2000, 0)
  .find((c) => c.id === 'invite-code');
ok(!!card && !card.ready && card.claimIds.length === 0
  && card.statusAr.includes('غير متحقق')
  && card.statusAr.includes('البديل رابط الإحالة'),
  'old pending code announced ended, unconverted, no claim');
// Fresh goals show no old invite cards at all.
const freshCards = openGoalCards(createOpenGoalsState(), 0, T, 0);
ok(!freshCards.some((c) => c.id === 'invite-code' || c.id === 'invite-friend'),
  'no old invite cards for a fresh kingdom');

// Legacy ready reward (old save) still claims once by hand.
let legacy = fresh();
legacy = { ...legacy, openGoals: { ...legacy.openGoals, ready: ['invite-code'] } };
legacy = gameReducer(legacy, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 5000 });
ok(legacy.openGoals!.claimed.includes('invite-code') && !legacy.openGoals!.ready.includes('invite-code'),
  'legacy manual press claims once');

// UI wiring: settings renders the referral view, code box gone.
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok(modals.includes('referralView({') && !modals.includes('onRedeemInviteCode'),
  'settings renders referral, code box removed');

console.log(`v3255-invite-code-works ${pass}/${pass + fail}`);
if (fail) process.exit(1);
