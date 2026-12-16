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
ok(GAME_VERSION === 'V3.400', `version stamped V3.355 (${GAME_VERSION})`);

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

// 1) Ready claim: palace -300, treasury +300 minus its own cost,
//    citizens +3 each, 3 coins, 3 diamonds, silver conserved.
const s0 = fresh();
const n = s0.citizens.length;
const treasuryCost = 3 * n * 100 + Math.ceil(300 * s0.kingsCoin.priceSilver / 100);
const silver0 = totalWorldSilver(s0);
const a = claim(s0);
ok(a.openGoals!.claimed.includes('invite-code'), 'ready claim pays once');
ok(a.palaceOfPeople.gold === s0.palaceOfPeople.gold - 300,
  'palace pays exactly 300 gold');
ok(a.gold * 100 + (a.treasurySilver ?? 0)
  === 1000 * 100 - treasuryCost + 30000,
  'treasury gains 300 gold minus citizen/coin cost');
ok(a.citizens.every((c, i) => c.wealth === s0.citizens[i].wealth + 3),
  'citizens receive exactly 3 gold each');
ok(a.kingsCoin.coinCents === s0.kingsCoin.coinCents + 300
  && (a.adminDiamondCredit ?? 0) === (s0.adminDiamondCredit ?? 0) + 3,
  '3 coins and 3 recorded diamonds');
ok(totalWorldSilver(a) === silver0, 'silver conserved, nothing minted');
ok(a.toasts.some((t) => t.message.includes('قصر الشعب منح خزينة المملكة 300 ذهب')),
  'palace grant named to the player');
const a2 = claim(a);
ok(a2.gold === a.gold && a2.palaceOfPeople.gold === a.palaceOfPeople.gold,
  'second press pays nothing');

// 2) Treasury covering only its own cost (not the old gross)
//    still claims — the loop gate is gone.
const lean = claim({ ...fresh(), gold: Math.ceil(treasuryCost / 100) });
ok(lean.openGoals!.claimed.includes('invite-code'),
  'treasury covering its own cost claims');

// 3) Palace short: whole claim deferred, nothing moves, reason
//    names the palace, goal stays ready.
const poorPalace0 = {
  ...fresh(),
  palaceOfPeople: { ...fresh().palaceOfPeople, gold: 299 },
};
const poorPalace = claim(poorPalace0);
ok(!poorPalace.openGoals!.claimed.includes('invite-code')
  && poorPalace.openGoals!.ready.includes('invite-code'),
  'palace short defers whole claim, stays ready');
ok(poorPalace.gold === 1000 && poorPalace.palaceOfPeople.gold === 299
  && poorPalace.citizens.every((c, i) => c.wealth === poorPalace0.citizens[i].wealth),
  'palace short moves nothing');
ok(poorPalace.toasts.some((t) => t.message.includes('قصر الشعب مش مكفي')),
  'palace short reason shown');

// 4) Treasury short: deferred with treasury reason, palace intact.
const poorTreasury = claim({ ...fresh(), gold: 1 });
ok(!poorTreasury.openGoals!.claimed.includes('invite-code')
  && poorTreasury.palaceOfPeople.gold === s0.palaceOfPeople.gold
  && poorTreasury.toasts.some((t) => t.message.includes('الخزينة مش مكفية')),
  'treasury short defers, palace untouched, reason shown');

// 5) View matches engine: palace grant, treasury cost, net delta,
//    coverage needs both sources.
const view = inviteCodeVerificationRewardView({
  goals: s0.openGoals, nowMs: T + 1000, ownPlayerId: 'uid-123',
  signedIn: true, citizens: n, treasurySilverTotal: 1000 * 100,
  palaceGold: s0.palaceOfPeople.gold,
  coinPriceSilver: s0.kingsCoin.priceSilver,
});
ok(view.codePalaceGrantGold === 300
  && view.codeTreasuryCostSilver === treasuryCost
  && view.codeNetTreasuryDeltaSilver === 30000 - treasuryCost
  && view.codeCovered
  && view.linesAr[3].includes('منحة من قصر الشعب'),
  'view declares palace grant and real net');
const viewPoorPalace = inviteCodeVerificationRewardView({
  goals: s0.openGoals, nowMs: T + 1000, ownPlayerId: 'uid-123',
  signedIn: true, citizens: n, treasurySilverTotal: 1000 * 100,
  palaceGold: 10, coinPriceSilver: s0.kingsCoin.priceSilver,
});
ok(!viewPoorPalace.codeCovered
  && viewPoorPalace.linesAr[3].includes('من غير صرف جزئي'),
  'view uncovered when palace short');

// 6) Typing a code still never readies or pays (no invented
//    verification), and the card names the palace grant.
let typed = gameReducer(
  { ...fresh(), openGoals: { ...createOpenGoalsState(), accountCreatedMs: T } },
  { type: 'RECORD_OPEN_GOAL_EVENT', now: T + 1000,
    event: { inviteCode: 'friend-123', ownPlayerId: 'uid-123' } });
typed = claim(typed);
ok(!typed.openGoals!.claimed.includes('invite-code')
  && typed.palaceOfPeople.gold === s0.palaceOfPeople.gold,
  'typed code alone pays nothing');
const ui = readFileSync('src/components/Objectives.tsx', 'utf8');
ok(ui.includes('قصر الشعب هيمنح الخزينة')
  && ui.includes('قصر الشعب مش مكفي منحة الذهب'),
  'card names palace grant and palace-short reason');

console.log(`v3355 invite-code palace grant: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
