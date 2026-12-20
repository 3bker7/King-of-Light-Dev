// V3.1753 — player-market faces printed a fixed unit noun
// for every count: «خزينتك تكفي 3 وحدة», «الحد الأقصى 2
// وحدة», deposit-limit lines «20 وحدة» / «240 وحدة»,
// while 3-10 take the plural and the dual as object is
// «وحدتين». Now via unitsCountAr / unitsObjectCountAr
// (V3.1689 family). Display only; market caps unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  marketListingBuyLimitLineAr, parseListingQtyInput,
  validateListingForm,
} from '../src/net/worldMarket';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1753, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31753-world-market-units-counted-noun-test.ts'"));

// Affordable 3 / 2 / 1 of ten: object dual is oblique.
const afford3 = marketListingBuyLimitLineAr(300, 100, 1000, false) ?? '';
ok('affordable three plural', afford3.includes('تكفي 3 وحدات'), afford3);
const afford2 = marketListingBuyLimitLineAr(200, 100, 1000, false) ?? '';
ok('affordable two oblique dual', afford2.includes('تكفي 2 وحدتين'), afford2);
const afford1 = marketListingBuyLimitLineAr(100, 100, 1000, false) ?? '';
ok('affordable one singular', afford1.includes('تكفي 1 وحدة'), afford1);
ok('affordable under 12 words', words(afford3) < 12, afford3);

// Over-max message names the real maximum with its noun.
const over2 = parseListingQtyInput('9', 2).messageAr ?? '';
ok('over max two dual', over2.includes('الحد الأقصى 2 وحدتان'), over2);
const over3 = parseListingQtyInput('9', 3).messageAr ?? '';
ok('over max three plural', over3.includes('الحد الأقصى 3 وحدات'), over3);
const over11 = parseListingQtyInput('99', 11).messageAr ?? '';
ok('over max eleven singular', over11.includes('الحد الأقصى 11 وحدة'), over11);
ok('over max lines under 12 words',
  over3.split('\n').every((l) => words(l) < 12), over3);

// Deposit-limit reasons keep their real caps, counted.
const base = {
  isOnline: true, busy: false, developerMarketBlocked: false,
  activeListings: 0, resource: 'wheat' as const, qty: 30,
  unitPriceSilver: 5, stock: 100,
};
const underMin = validateListingForm({ ...base, qty: 5 }).join('\n');
ok('under min names counted cap', underMin.includes('إيداع 20 وحدة'), underMin);
const overDay = validateListingForm({ ...base, qty: 300, stock: 400 }).join('\n');
ok('over day names counted cap', overDay.includes('اليومي 240 وحدة'), overDay);
ok('deposit lines under 12 words',
  [...underMin.split('\n'), ...overDay.split('\n')]
    .every((l) => words(l) < 12), `${underMin} | ${overDay}`);

// No fixed unit noun left on the world-market face.
const src = readFileSync('src/net/worldMarket.ts', 'utf8');
for (const needle of [
  '${affordable} وحدة', '${maxQty} وحدة',
  '${MARKET_DEPOSIT_MIN_GROSS} وحدة',
  '${MARKET_DEPOSIT_STOCK_PER_DAY} وحدة',
]) {
  ok(`no fixed noun ${needle}`, !src.includes(needle));
}
ok('world market uses counted helpers',
  src.includes('unitsObjectCountAr(') && src.includes('unitsCountAr('));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(game.gold) && game.population > 0,
  `gold=${game.gold} pop=${game.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
