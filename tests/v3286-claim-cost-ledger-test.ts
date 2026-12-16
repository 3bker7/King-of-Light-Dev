// V3.287 (Instinct live defect on V3.284): pressing «استلم الجائزة»
// for «العب ساعة اليوم» (+1 royal coin) deducted 10 gold from the
// treasury with no player-facing cost and no gold-ledger row, and
// the button stayed pressable. Root cause: the reward is treasury-
// funded (coin reserve backing at 10 gold/coin) but the card never
// disclosed the cost and the reducer wrote no ledger entry.
// Fix: exact net cost disclosed on the card before the press,
// repeated in a toast, recorded as one objective ledger row of the
// same value; button disables on press; second press deducts 0;
// uncovered treasury deducts nothing and stays claimable.
// V3.409 owner law supersedes the funding gate: the reward is a
// grant from the game — the treasury is never charged, an empty
// treasury never defers, and only flat gold landing in the
// treasury writes a (positive) ledger row; a coin-only grant
// moves no treasury gold and writes no ledger row.
import { readFileSync } from 'node:fs';
import { goalRewardCostAr, openGoalPeriodKeys } from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);
ok(goalRewardCostAr(1000) === '10 ذهب', 'amount text exact gold');
ok(goalRewardCostAr(250) === '2 ذهب و50 فضة', 'amount text gold+silver');
ok(goalRewardCostAr(40) === '40 فضة', 'amount text silver only');

const T = Date.UTC(2026, 11, 15, 12);
const playId = `play60:${openGoalPeriodKeys(T).dayKey}`;
let s = createFreshGameState(T, 11, createSeededRng(11));
s = {
  ...s, gold: 100, treasurySilver: 0,
  openGoals: { ...s.openGoals!, ready: [playId], claimed: [] },
};
const ledger0 = s.ledger.length;
const coins0 = s.kingsCoin.coinCents;
const reserve0 = s.kingsCoin.reserveSilver;

// 1) One press: +1 coin as a grant, treasury untouched, no
//    ledger row (no flat gold lands), grant toast shown.
const paid = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(paid.kingsCoin.coinCents === coins0 + 100, 'press pays +1 royal coin');
ok(paid.gold === 100 && (paid.treasurySilver ?? 0) === 0,
  `treasury never charged for the grant (${paid.gold})`);
ok(paid.kingsCoin.reserveSilver === reserve0 + 1000, 'coin reserve granted with the coin');
ok(paid.ledger.length === ledger0,
  'coin-only grant writes no ledger row: no treasury movement to record');
ok(paid.palaceOfPeople.gold === s.palaceOfPeople.gold,
  'palace never charged for the grant either');
ok(paid.toasts.some((t) => t.message.includes('+1 عملة ملكية'))
  && !paid.toasts.some((t) => t.message.includes('اتخصم من الخزينة')),
  'coin grant named in toast, no deduction claimed');
ok(paid.openGoals!.claimed.includes(playId) && !paid.openGoals!.ready.includes(playId),
  'claimed once, no longer ready');

// 2) Second press: nothing moves — no gold, no coin, no ledger row.
const again = gameReducer(paid, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(again.gold === paid.gold && (again.treasurySilver ?? 0) === (paid.treasurySilver ?? 0),
  'second press deducts nothing');
ok(again.kingsCoin.coinCents === paid.kingsCoin.coinCents
  && again.ledger.length === paid.ledger.length,
  'second press pays nothing and writes no ledger row');

// 3) Treasury below the old cost: the grant still pays, nothing
//    is deducted or deferred, no ledger row for a coin-only grant.
let poor = { ...s, gold: 5, treasurySilver: 0 };
poor = gameReducer(poor, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(poor.gold === 5 && (poor.treasurySilver ?? 0) === 0
  && poor.ledger.length === ledger0, 'low-treasury press deducts and records nothing');
ok(poor.openGoals!.claimed.includes(playId) && !poor.openGoals!.ready.includes(playId)
  && poor.kingsCoin.coinCents === coins0 + 100,
  'low treasury never defers: coin grant pays once');
ok(!poor.toasts.some((t) => t.message.includes('الخزينة مش مكفية')),
  'no uncovered-treasury deferral shown');

// 4) UI: grant declared before the press; button disables on press.
const ui = readFileSync('src/components/Objectives.tsx', 'utf8');
ok(ui.includes('منحة من اللعبة للمواطنين — من غير خصم من الخزينة')
  && !ui.includes('هيخصم من الخزينة'),
  'card declares the grant, no treasury deduction, before press');
ok(ui.includes('disabled={pressed}') && ui.includes('setPressedClaims'),
  'button disables immediately on press');

console.log(`v3286 claim cost ledger: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
