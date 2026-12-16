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
import { readFileSync } from 'node:fs';
import { goalRewardCostAr, openGoalPeriodKeys } from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(GAME_VERSION === 'V3.390', `version stamped V3.292 (${GAME_VERSION})`);
ok(goalRewardCostAr(1000) === '10 ذهب', 'cost text exact gold');
ok(goalRewardCostAr(250) === '2 ذهب و50 فضة', 'cost text gold+silver');
ok(goalRewardCostAr(40) === '40 فضة', 'cost text silver only');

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

// 1) One press: +1 coin, exactly 10 gold deducted, ledger row of
//    the same value, cost toast shown.
const paid = gameReducer(s, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(paid.kingsCoin.coinCents === coins0 + 100, 'press pays +1 royal coin');
ok(paid.gold === 90 && (paid.treasurySilver ?? 0) === 0,
  `treasury deducted exactly 10 gold (${paid.gold})`);
ok(paid.kingsCoin.reserveSilver === reserve0 + 1000, 'coin reserve backed by the deduction');
const row = paid.ledger[paid.ledger.length - 1];
ok(paid.ledger.length === ledger0 + 1 && row.kind === 'objective'
  && row.amountSilver === -1000 && row.amount === -10,
  'one ledger row, same value as deduction');
ok(row.labelAr.includes('خزينة المملكة') && row.labelAr.includes('10 ذهب'),
  'ledger row names treasury and exact cost');
ok(paid.toasts.some((t) => t.message.includes('اتخصم من الخزينة 10 ذهب')
  && t.message.includes('دفتر الذهب')), 'cost disclosed in toast');
ok(paid.openGoals!.claimed.includes(playId) && !paid.openGoals!.ready.includes(playId),
  'claimed once, no longer ready');

// 2) Second press: nothing moves — no gold, no coin, no ledger row.
const again = gameReducer(paid, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(again.gold === paid.gold && (again.treasurySilver ?? 0) === (paid.treasurySilver ?? 0),
  'second press deducts nothing');
ok(again.kingsCoin.coinCents === paid.kingsCoin.coinCents
  && again.ledger.length === paid.ledger.length,
  'second press pays nothing and writes no ledger row');

// 3) Uncovered treasury: no deduction, no ledger row, stays ready
//    with the reason shown.
let poor = { ...s, gold: 5, treasurySilver: 0 };
poor = gameReducer(poor, { type: 'CLAIM_GOAL_REWARD', claimId: playId, now: T });
ok(poor.gold === 5 && (poor.treasurySilver ?? 0) === 0
  && poor.ledger.length === ledger0, 'uncovered press deducts and records nothing');
ok(poor.openGoals!.ready.includes(playId) && !poor.openGoals!.claimed.includes(playId),
  'uncovered goal stays claimable');
ok(poor.toasts.some((t) => t.message.includes('الخزينة مش مكفية')),
  'uncovered reason shown');

// 4) UI: cost disclosed before the press; button disables on press.
const ui = readFileSync('src/components/Objectives.tsx', 'utf8');
ok(ui.includes('الاستلام هيخصم من الخزينة') && ui.includes('goalRewardCostAr(netCostSilver)')
  && ui.includes('هيتسجل في دفتر الذهب'), 'card discloses exact net cost before press');
ok(ui.includes('disabled={pressed}') && ui.includes('setPressedClaims'),
  'button disables immediately on press');

console.log(`v3286 claim cost ledger: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
