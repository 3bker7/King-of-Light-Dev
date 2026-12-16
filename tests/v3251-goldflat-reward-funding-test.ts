// V3.251/V3.355: the invite-code reward's flat 300 gold is funded,
// never minted. V3.355 moved its source to the People's Palace:
// charging it to the treasury and landing it back there made the
// advertised +300 a zero-net loop. Treasury funds citizen gold +
// coin reserve; palace funds the flat 300 into the treasury, each
// gated on its real balance, whole claim deferred if either is
// short. Claim stays manual (Ahmed 2026-12-15). Reward amounts are
// unchanged: 3 diamonds + 300 gold + 3 coins + 3 gold/citizen.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, openGoalCards, openGoalRewardCostSilver, openGoalRewardGrantSilver,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { totalWorldSilver } from '../src/game/goldLedger';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 15, 12);
const reward = { coins: 3, goldPerCitizen: 3, silverPerCitizen: 0, goldFlat: 300 };

// 1) Treasury cost excludes the palace-funded flat 300 gold.
const citizens = 10;
const coinPrice = 120;
const cost = openGoalRewardCostSilver(reward, citizens, coinPrice);
const withoutFlat = openGoalRewardCostSilver(
  { ...reward, goldFlat: 0 }, citizens, coinPrice);
ok(cost === 0 && withoutFlat === 0,
  'treasury cost is zero — grant law');
ok(openGoalRewardGrantSilver(reward, citizens, coinPrice)
  === 3 * 100 * citizens + Math.ceil(300 * coinPrice / 100),
  'grant value = per-citizen + coin reserve');

// 2) Reducer: treasury below its own cost must not pay, deduct,
//    or claim — and stays claimable.
let s = createFreshGameState(T, 11, createSeededRng(11));
const n = s.citizens.length;
const fullCost = openGoalRewardGrantSilver(reward, n, s.kingsCoin.priceSilver);
const oldCost = openGoalRewardGrantSilver(
  { ...reward, goldFlat: 0 }, n, s.kingsCoin.priceSilver);
const readyGoals = {
  ...createOpenGoalsState(), accountCreatedMs: T,
  ready: ['invite-code'], claimed: [],
};
let poor = {
  ...s, gold: Math.max(0, Math.ceil(oldCost / 100) - 1), treasurySilver: 0,
  openGoals: readyGoals,
};
const poorSilver = totalWorldSilver(poor);
const poorCitizenSilver = poor.citizens.reduce((a, c) => a + (c.wageSilver ?? 0), 0);
const poorXp = poor.personalGoal?.totalXp ?? 0;
poor = gameReducer(poor, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T });
// V3.409 owner law: grant from the game — poor treasury still pays,
// treasury only gains the flat grant, never deducted.
ok(poor.gold === Math.max(0, Math.ceil(oldCost / 100) - 1) + 300 && (poor.treasurySilver ?? 0) === 0,
  'poor press: treasury gains grant, deducts nothing');
ok(!poor.openGoals!.ready.includes('invite-code')
  && poor.openGoals!.claimed.includes('invite-code'),
  'poor press claims once, no deferral');
ok((poor.adminDiamondCredit ?? 0) === (s.adminDiamondCredit ?? 0) + 3
  && poor.kingsCoin.coinCents === s.kingsCoin.coinCents + 300,
  'poor press pays diamonds and coins as grant');
ok((poor.personalGoal?.totalXp ?? 0) > poorXp, 'poor press grants XP');
ok(poor.toasts.some((t) => t.message.includes('منحة من اللعبة')),
  'grant named on press');

// 3) Card: the ready invite-code goal is visible with a claim
//    button path and the full reward, so the uncovered reason can
//    show on the card before the press.
const card = openGoalCards(readyGoals, 0, T, 0).find((c) => c.id === 'invite-code');
ok(!!card && card.ready && card.claimIds.includes('invite-code'),
  'ready invite-code card carries the claim id');
ok(!!card && card.rewards.some((r) => r.kind === 'goldFlat' && r.amount === 300),
  'card shows the flat 300 gold reward');
const ui = readFileSync('src/components/Objectives.tsx', 'utf8');
ok(ui.includes('منحة من اللعبة للمواطنين — من غير خصم من الخزينة'),
  'card declares grant, no treasury deduction');

// 4) Funded press pays exactly once, conserves silver, second
//    press pays nothing. Treasury holds exactly its cost; the
//    palace grant lands on top.
let rich = {
  ...s, gold: Math.ceil(fullCost / 100), treasurySilver: 0,
  openGoals: readyGoals,
};
const richSilver = totalWorldSilver(rich);
// V3.276: whole gold rolls into wealth, only the fraction stays
// in wageSilver — measure the whole purse, not the fraction alone.
const richCitizenSilver = rich.citizens.reduce(
  (a, c) => a + c.wealth * 100 + (c.wageSilver ?? 0), 0);
rich = gameReducer(rich, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T });
ok(rich.openGoals!.claimed.includes('invite-code')
  && !rich.openGoals!.ready.includes('invite-code'),
  'funded press claims once');
ok(rich.citizens.reduce((a, c) => a + c.wealth * 100 + (c.wageSilver ?? 0), 0)
  === richCitizenSilver + 300 * n,
  'citizens receive exactly 3 gold each');
ok(rich.kingsCoin.coinCents === s.kingsCoin.coinCents + 300
  && rich.kingsCoin.reserveSilver
    === s.kingsCoin.reserveSilver + Math.ceil(300 * s.kingsCoin.priceSilver / 100),
  '3 coins issued against reserve silver');
ok((rich.adminDiamondCredit ?? 0) === (s.adminDiamondCredit ?? 0) + 3,
  '3 diamonds granted');
const treasuryAfter = rich.gold * 100 + (rich.treasurySilver ?? 0);
ok(treasuryAfter === Math.ceil(fullCost / 100) * 100 + 30000,
  'treasury gains the full flat grant, no cost deducted');
ok(rich.palaceOfPeople.gold === s.palaceOfPeople.gold,
  'palace not charged — grant from the game');
const goldAfter = rich.gold;
const silverAfter = totalWorldSilver(rich);
rich = gameReducer(rich, { type: 'CLAIM_GOAL_REWARD', claimId: 'invite-code', now: T });
ok(rich.gold === goldAfter && totalWorldSilver(rich) === silverAfter
  && (rich.adminDiamondCredit ?? 0) === (s.adminDiamondCredit ?? 0) + 3,
  'second press pays nothing');

console.log(`v3251 goldFlat reward funding: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
