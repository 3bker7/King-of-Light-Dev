// V3.255/V3.264: invite-code button validates and explains itself;
// a locally typed code is pending owner verification, never ready by
// typing alone. Legacy ready rewards still pay on «استلم الجائزة».
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, inviteCodeBoxOpen, inviteCodeStatusAr,
  openGoalCards,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(GAME_VERSION === 'V3.339', `version stamped V3.292 (${GAME_VERSION})`);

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

// Well-formed local code registers pending only; no reward.
let s = redeem(fresh(), 'friend-123');
ok(!s.openGoals!.ready.includes('invite-code'), 'local code does not become ready');
ok(s.openGoals!.inviteCodeStatus === 'pending', 'local code status pending');
ok(s.openGoals!.inviteCodePending === 'friend-123', 'pending code recorded');
ok(!s.openGoals!.claimed.includes('invite-code'), 'local code does not auto-claim');
ok(inviteCodeBoxOpen(s.openGoals, T + 2000), 'box stays open to correct pending code');
ok(inviteCodeStatusAr(s.openGoals).includes('مستني تحقق صاحب الكود'), 'pending reason shown');
const card = openGoalCards(s.openGoals, 0, T + 2000, 0).find((c) => c.id === 'invite-code');
ok(!!card && !card.ready && card.claimIds.length === 0, 'pending card has no claim button');
ok(card?.rewards.map((r) => `${r.kind}:${r.amount}`).join(',') ===
  'diamonds:3,goldFlat:300,coins:3,goldPerCitizen:3', 'exact invite reward unchanged');

// Re-typing the same pending code stays pending; claim pays nothing.
s = redeem(s, 'friend-123', 'me-player', T + 3000);
ok(s.openGoals!.inviteCodeStatus === 'pending', 'duplicate stays pending');
ok(!s.openGoals!.ready.includes('invite-code'), 'duplicate never ready');
const diamonds = s.adminDiamondCredit ?? 0;
s = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 4000 });
ok(!s.openGoals!.claimed.includes('invite-code')
  && (s.adminDiamondCredit ?? 0) === diamonds, 'pending claim press pays nothing');
// Legacy ready reward (old save) still claims once by hand.
let legacy = fresh();
legacy = { ...legacy, openGoals: { ...legacy.openGoals, ready: ['invite-code'] } };
legacy = gameReducer(legacy, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 5000 });
ok(legacy.openGoals!.claimed.includes('invite-code') && !legacy.openGoals!.ready.includes('invite-code'),
  'legacy manual press claims once');

// Self and invalid attempts explain themselves and do not burn receipt.
let self = redeem(fresh(), 'me-player');
ok(self.openGoals!.inviteCodeStatus === 'self', 'self status recorded');
ok(!self.openGoals!.ready.includes('invite-code'), 'self code not ready');
ok(!self.openGoals!.receipts.includes('invite-me-player-me-player'), 'self receipt not burned');
ok(inviteCodeStatusAr(self.openGoals).includes('كودك'), 'self reason shown');
self = gameReducer(self, {
  type: 'RECORD_OPEN_GOAL_EVENT', now: T + 2000,
  event: { inviteCode: 'friend-456', ownPlayerId: 'me-player', receiptId: 'invite-me-player-me-player' },
});
ok(self.openGoals!.inviteCodePending === 'friend-456' && !self.openGoals!.ready.includes('invite-code'), 'valid retry after self is pending');

const invalid = redeem(fresh(), 'x!');
ok(invalid.openGoals!.inviteCodeStatus === 'invalid', 'invalid format status recorded');
ok(!invalid.openGoals!.ready.includes('invite-code'), 'invalid code not ready');
ok(invalid.openGoals!.receipts.length === 0, 'invalid receipt not burned');
ok(inviteCodeStatusAr(invalid.openGoals).includes('مش صحيح'), 'invalid reason shown');
const invalidCard = openGoalCards(invalid.openGoals, 0, T + 2000, 0)
  .find((c) => c.id === 'invite-code');
ok(!!invalidCard && invalidCard.statusAr.includes('مش صحيح'), 'card shows invalid reason');

// After first 10 hours: late, explained, never ready.
const late = redeem(fresh(), 'friend-789', 'me-player', T + 10 * 3600000 + 1);
ok(late.openGoals!.inviteCodeStatus === 'late', 'late status recorded');
ok(!late.openGoals!.ready.includes('invite-code') && !late.openGoals!.inviteCodePending, 'late code not ready or pending');
ok(inviteCodeStatusAr(late.openGoals).includes('10 ساعات'), 'late reason shown');

// UI wiring: settings receives and renders the same status text.
const app = readFileSync('src/App.tsx', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok(app.includes('inviteCodeStatusAr={inviteCodeStatusAr(state.openGoals, Date.now())}'),
  'App passes invite status to settings');
ok(modals.includes('inviteCodeStatusAr') && modals.includes('{inviteCodeStatusAr}'),
  'settings renders invite status');

console.log(`v3255-invite-code-works ${pass}/${pass + fail}`);
if (fail) process.exit(1);
