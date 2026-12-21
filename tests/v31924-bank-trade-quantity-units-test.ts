// V3.1924 — People's Bank trade quantities printed bare before the
// resource name («اشترى 2 السمك», ledger «شراء بنك الشعب 2 السمك»)
// while sibling quantity faces name «وحدة» with the oblique dual
// after a verb/verbal noun. Name unitsObjectCountAr on the buy/sell
// ledger labels and the last-trade lines. Display only; no trade
// size, threshold, price or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { processBankMonth } from '../src/game/bank';
import { BASE_BUY_PRICES, TRADED_RESOURCES } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1924, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31924-bank-trade-quantity-units-test.ts'"));

const s = createFreshGameState(99);
const res = TRADED_RESOURCES[0]; // fish = السمك
function run(portfolioQty: number, priceFactor: number, palaceGold: number, palaceSilver = 0) {
  const prices: Record<string, number> = {};
  for (const r of TRADED_RESOURCES) prices[r] = BASE_BUY_PRICES[r];
  prices[res] = BASE_BUY_PRICES[res] * priceFactor;
  return processBankMonth({
    cubes: s.cubes, gold: s.gold,
    palaceOfPeople: { ...s.palaceOfPeople, gold: palaceGold, silver: palaceSilver },
    bankTrust: s.bankTrust, bankLoans: [],
    peoplesBank: { gold: 100000, silver: 0, portfolio: { [res]: portfolioQty }, totalTrades: 0, lastTradeMonth: null, lastTradeAr: null },
    prices, dailyBought: {}, dailySold: {},
    totalMonths: s.totalMonths, day: s.day,
    lastBankNetWorthWarnMonth: -99, isOffline: false,
  } as never);
}

// Partial buys at the portfolio cap: 2 / 3 / 11 units.
for (const [portfolio, expected] of [
  [498, 'اشترى 2 وحدتين السمك'],
  [497, 'اشترى 3 وحدات السمك'],
  [489, 'اشترى 11 وحدة السمك'],
] as const) {
  const out = run(portfolio, 0.5, 100000);
  ok(`buy line names units (${expected})`,
    out.peoplesBank.lastTradeAr === expected,
    String(out.peoplesBank.lastTradeAr));
  ok(`buy line under 12 words (${expected})`, words(expected) < 12);
}

// Partial sell limited by palace silver: 2 units at 14 silver each.
{
  const out = run(100, 2, 0, 28);
  ok('sell line names units (dual)',
    out.peoplesBank.lastTradeAr === 'باع 2 وحدتين السمك',
    String(out.peoplesBank.lastTradeAr));
  ok('sell line under 12 words', words('باع 2 وحدتين السمك') < 12);
}

// Ledger labels name units too (source scan; labels settle inside
// transferSilverExact and are not returned by processBankMonth).
const bank = readFileSync('src/game/bank.ts', 'utf8');
ok('buy ledger label names units',
  bank.includes('labelAr: `شراء بنك الشعب ${unitsObjectCountAr(buyUnits)}'));
ok('sell ledger label names units',
  bank.includes('labelAr: `بيع بنك الشعب ${unitsObjectCountAr(unitsToSell)}'));
ok('buy trade line names units',
  bank.includes('trades.push(`اشترى ${unitsObjectCountAr(buyUnits)}'));
ok('sell trade line names units',
  bank.includes('trades.push(`باع ${unitsObjectCountAr(unitsToSell)}'));
ok('no bare bank trade quantity',
  !bank.includes('${buyUnits} ${nameOrFallbackAr') &&
  !bank.includes('${unitsToSell} ${nameOrFallbackAr'));

let g = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) g = gameReducer(g, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(g.gold) && g.population >= 0,
  `${g.gold}/${g.population}`);

console.log(fail === 0 ? `v31924 OK ${pass}/${pass}` : `v31924 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
