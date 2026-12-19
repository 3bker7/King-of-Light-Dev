// V3.1072 — People's Bank portfolio cap. ChatGPT audit proved the
// buy gate was currentPortfolio < BANK_PORTFOLIO_CAP (500) and then
// added a full BANK_TRADE_UNITS lot (100): 450 + 100 = 550, over
// the cap. Fix: buy only the room left under the cap, paying only
// for the units actually received (value conserved). No economy
// numbers change: cap, lot size and thresholds are untouched.
import { BANK_PORTFOLIO_CAP, BANK_TRADE_UNITS, processBankMonth } from '../src/game/bank';
import { BASE_BUY_PRICES, TRADED_RESOURCES } from '../src/game/constants';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
check('boot stamp >=V3.1072', Number(GAME_VERSION.split('.')[1]) >= 1072, GAME_VERSION);
check('cap/lot anchors unchanged', BANK_PORTFOLIO_CAP === 500 && BANK_TRADE_UNITS === 100);

const s = createFreshGameState(99);
const res = TRADED_RESOURCES[0];
function run(portfolioQty: number) {
  const prices: Record<string, number> = {};
  for (const r of TRADED_RESOURCES) prices[r] = BASE_BUY_PRICES[r];
  prices[res] = BASE_BUY_PRICES[res] * 0.5; // below buy threshold
  return processBankMonth({
    cubes: s.cubes, gold: s.gold,
    palaceOfPeople: { ...s.palaceOfPeople, gold: 100000, silver: 0 },
    bankTrust: s.bankTrust, bankLoans: [],
    peoplesBank: { gold: 100000, silver: 0, portfolio: { [res]: portfolioQty }, totalTrades: 0, lastTradeMonth: null, lastTradeAr: null },
    prices, dailyBought: {}, dailySold: {},
    totalMonths: s.totalMonths, day: s.day,
    lastBankNetWorthWarnMonth: -99, isOffline: false,
  } as never);
}

// Defect: 450 in portfolio + full 100 lot = 550 over the 500 cap.
{
  const out = run(450);
  const qty = out.peoplesBank.portfolio[res] ?? 0;
  check('450 + lot stays at cap 500', qty === 500, `qty ${qty}`);
  check('dailyBought counts only room bought', (out.dailyBought[res] ?? 0) === 50,
    `bought ${out.dailyBought[res]}`);
  // Paid only for 50 units: bank silver+gold fell by 50*price silver.
  const price = BASE_BUY_PRICES[res] * 0.5;
  const bankSilver = out.peoplesBank.gold * 100 + (out.peoplesBank.silver ?? 0);
  check('bank paid only for units received', bankSilver === 100000 * 100 - 50 * price,
    `bankSilver ${bankSilver} expected ${100000 * 100 - 50 * price}`);
}
// At cap: no buy at all.
{
  const out = run(500);
  check('at cap: no buy', (out.peoplesBank.portfolio[res] ?? 0) === 500 && !(out.dailyBought[res]),
    `qty ${out.peoplesBank.portfolio[res]} bought ${out.dailyBought[res]}`);
}
// Room for a full lot: unchanged behaviour.
{
  const out = run(400);
  check('400 + full lot = 500', (out.peoplesBank.portfolio[res] ?? 0) === 500
    && (out.dailyBought[res] ?? 0) === 100,
    `qty ${out.peoplesBank.portfolio[res]} bought ${out.dailyBought[res]}`);
}
{
  const out = run(0);
  check('empty: full lot bought', (out.peoplesBank.portfolio[res] ?? 0) === 100,
    `qty ${out.peoplesBank.portfolio[res]}`);
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
