// V3.355 — invite-code flat 300 gold actually reaches a recipient.
// Defect proven by execution at V3.354: a ready invite-code claim
// charged the 300 gold to the treasury and landed it back in the
// same treasury (net treasury -51 gold for 7 citizens, palace
// untouched), so the advertised +300 was a zero-net loop, and the
// coverage gate blocked a 100-gold treasury although the net cost
// was 51. Fix: the People's Palace funds the flat 300 into the
// treasury gated on its real gold; the treasury funds citizen
// gold + coin reserve; either source short defers the whole
// claim with its reason, never partial, never minted. Typing a
// code still only records it pending — no trusted verification
// is invented and no unverified reward is paid. Numbers unchanged.
// V3.409 owner law supersedes both funding gates: the whole
// reward is a grant from the game — palace and treasury are
// never charged, neither being short defers the claim, citizens
// are paid, and the flat 300 gold lands in the treasury as a
// positive gold-ledger row.
import { readFileSync } from 'node:fs';
import { inviteCodeVerificationRewardView } from '../src/game/inviteView';
import { createOpenGoalsState } from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { totalWorldSilver } from '../src/game/goldLedger';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.355 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 16, 12);
const fresh = () => {
  const s = createFreshGameState(T, 11, createSeededRng(11));
  return {
    ...s, gold: 1000, treasurySilver: 0,
    openGoals: {
      ...createOpenGoalsState(), accountCreatedMs: T,
      ready: ['invite-code'],
    },
  };
};
const claim = (s: ReturnType<typeof fresh>) =>
  gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T + 1000 });

// 1) Ready claim: palace untouched, treasury +300 flat grant,
//    citizens +3 each, 3 coins, 3 diamonds, ledger row +300.
const s0 = fresh();
const n = s0.citizens.length;
const grantSilver = 30000 + 3 * n * 100
  + Math.ceil(300 * s0.kingsCoin.priceSilver / 100);
const silver0 = totalWorldSilver(s0);
const ledger0 = s0.ledger.length;
const a = claim(s0);
ok(a.openGoals!.claimed.includes('invite-code'), 'ready claim pays once');
ok(a.palaceOfPeople.gold === s0.palaceOfPeople.gold,
  'palace never charged for the grant');
ok(a.gold === 1300 && (a.treasurySilver ?? 0) === 0,
  'treasury gains the full flat 300 gold, nothing deducted');
ok(a.citizens.every((c, i) => c.wealth === s0.citizens[i].wealth + 3),
  'citizens receive exactly 3 gold each');
ok(a.kingsCoin.coinCents === s0.kingsCoin.coinCents + 300
  && (a.adminDiamondCredit ?? 0) === (s0.adminDiamondCredit ?? 0) + 3,
  '3 coins and 3 recorded diamonds');
ok(totalWorldSilver(a) === silver0 + grantSilver,
  'world silver grows by exactly the declared grant');
const row = a.ledger[a.ledger.length - 1];
ok(a.ledger.length === ledger0 + 1 && row.kind === 'objective'
  && row.amount === 300 && row.amountSilver === 30000
  && row.labelAr.includes('منحة جائزة هدف من اللعبة')
  && row.labelAr.includes('من غير خصم من الخزينة'),
  'flat grant recorded as one positive ledger row');
ok(a.toasts.some((t) => t.message.includes('منحة من اللعبة: +300 ذهب لخزينة المملكة، من غير خصم منها'))
  && a.toasts.some((t) => t.message.includes('منحة من اللعبة للمواطنين')),
  'game grant named to the player');
const a2 = claim(a);
ok(a2.gold === a.gold && a2.palaceOfPeople.gold === a.palaceOfPeople.gold,
  'second press pays nothing');

// 2) Empty treasury still claims in full — no funding gate.
const lean = claim({ ...fresh(), gold: 0, treasurySilver: 0 });
ok(lean.openGoals!.claimed.includes('invite-code') && lean.gold === 300,
  'empty treasury claims, flat grant lands in full');

// 3) Palace short: the grant still pays in full, palace
//    untouched, no deferral reason.
const poorPalace0 = {
  ...fresh(),
  palaceOfPeople: { ...fresh().palaceOfPeople, gold: 299 },
};
const poorPalace = claim(poorPalace0);
ok(poorPalace.openGoals!.claimed.includes('invite-code')
  && !poorPalace.openGoals!.ready.includes('invite-code'),
  'palace short never defers: claim pays once');
ok(poorPalace.gold === 1300 && poorPalace.palaceOfPeople.gold === 299
  && poorPalace.citizens.every((c, i) => c.wealth === poorPalace0.citizens[i].wealth + 3),
  'palace short: treasury and citizens gain, palace untouched');
ok(!poorPalace.toasts.some((t) => t.message.includes('قصر الشعب مش مكفي')),
  'no palace-short deferral shown');

// 4) Treasury short: grant pays, palace intact, no deferral.
const poorTreasury = claim({ ...fresh(), gold: 1 });
ok(poorTreasury.openGoals!.claimed.includes('invite-code')
  && poorTreasury.gold === 301
  && poorTreasury.palaceOfPeople.gold === s0.palaceOfPeople.gold
  && !poorTreasury.toasts.some((t) => t.message.includes('الخزينة مش مكفية')),
  'treasury short never defers, palace untouched');

// 5) View matches engine: game grant declared, flat 300 named,
//    no treasury deduction — whatever the palace holds.
const view = inviteCodeVerificationRewardView({
  goals: s0.openGoals, nowMs: T + 1000, ownPlayerId: 'uid-123',
  signedIn: true, citizens: n, treasurySilverTotal: 1000 * 100,
  palaceGold: s0.palaceOfPeople.gold,
  coinPriceSilver: s0.kingsCoin.priceSilver,
});
ok(view.codePalaceGrantGold === 300
  && view.linesAr[3].includes('منحة من اللعبة للمواطنين وللخزينة، من غير خصم من خزينة المملكة'),
  'view declares the game grant, no treasury deduction');
const viewPoorPalace = inviteCodeVerificationRewardView({
  goals: s0.openGoals, nowMs: T + 1000, ownPlayerId: 'uid-123',
  signedIn: true, citizens: n, treasurySilverTotal: 1000 * 100,
  palaceGold: 10, coinPriceSilver: s0.kingsCoin.priceSilver,
});
ok(viewPoorPalace.linesAr[3].includes('منحة من اللعبة للمواطنين وللخزينة، من غير خصم من خزينة المملكة'),
  'view declares the same grant when palace short');

// 6) Typing a code still never readies or pays (no invented
//    verification), and the card names the palace grant.
let typed = gameReducer(
  { ...fresh(), openGoals: { ...createOpenGoalsState(), accountCreatedMs: T } },
  { type: 'RECORD_OPEN_GOAL_EVENT', now: T + 1000,
    event: { inviteCode: 'friend-123', ownPlayerId: 'uid-123' } });
typed = claim(typed);
ok(!typed.openGoals!.claimed.includes('invite-code')
  && typed.palaceOfPeople.gold === s0.palaceOfPeople.gold
  && typed.gold === 1000,
  'typed code alone pays nothing');
const ui = readFileSync('src/components/Objectives.tsx', 'utf8');
ok(ui.includes('منحة من اللعبة للمواطنين — من غير خصم من الخزينة')
  && !ui.includes('قصر الشعب هيمنح الخزينة'),
  'card names the game grant, no palace funding gate');

console.log(`v3355 invite-code palace grant: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
