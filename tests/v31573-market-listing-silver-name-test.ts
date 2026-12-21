// V3.1573 — player-market listing prices named raw silver counts
// although a unit price itself passes one gold (jewelry base 220
// silver, band up to 10x base), hiding the gold part on the unit
// price, ally price, buy-1/buy-10 buttons and my-listings face.
import { readFileSync } from 'node:fs';
import { BASE_BUY_PRICES } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import { computeSaleSplit, isValidListingUnitPriceSilver } from '../src/net/worldMarket';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1573, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31573-market-listing-silver-name-test.ts'"));

// Fixture: a real valid jewelry listing at base price passes gold.
const unit = BASE_BUY_PRICES.jewelry;
ok('jewelry unit price valid and passes gold',
  isValidListingUnitPriceSilver('jewelry', unit) && unit > 100, String(unit));
const one = computeSaleSplit(unit, true);
const ten = computeSaleSplit(unit * 10, false);
ok('ally one and ten totals pass gold',
  one.buyerPaysSilver > 100 && ten.buyerPaysSilver > 100,
  JSON.stringify({ one: one.buyerPaysSilver, ten: ten.buyerPaysSilver }));
ok('gold naming differs from raw silver',
  formatSilverAr(unit) !== `${unit} فضة`
    && formatSilverAr(ten.buyerPaysSilver) !== `${ten.buyerPaysSilver} فضة`,
  formatSilverAr(unit));

const src = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('unit price names gold and silver',
  src.includes('{formatSilverAr(listing.unitPriceSilver)} فضة / وحدة')
    || src.includes('{formatSilverAr(listing.unitPriceSilver)} / وحدة'));
ok('ally price names gold and silver',
  src.includes('بعد خصم الحليف: {formatSilverAr(oneSplit.buyerPaysSilver)}'));
ok('buy-1 button names gold and silver',
  src.includes('شراء {unitsObjectCountAr(1)} ({formatSilverAr(oneSplit.buyerPaysSilver)})'));
ok('buy-10 button names gold and silver',
  src.includes('شراء {unitsObjectCountAr(10)} ({formatSilverAr(tenSplit.buyerPaysSilver)})'));
ok('my listing unit names gold and silver',
  src.includes('{formatSilverAr(l.unitPriceSilver)}'));
ok('no raw listing silver left',
  !src.includes('{listing.unitPriceSilver} فضة')
    && !src.includes('{oneSplit.buyerPaysSilver} فضة')
    && !src.includes('{tenSplit.buyerPaysSilver} فضة')
    && !src.includes('{l.unitPriceSilver} فضة'));
// Under one gold the naming is unchanged silver.
ok('under-gold naming unchanged', formatSilverAr(50) === '50 فضة', formatSilverAr(50));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31573 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
