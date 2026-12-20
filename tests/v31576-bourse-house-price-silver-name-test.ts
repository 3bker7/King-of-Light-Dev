// V3.1576 — bourse house lines named unit prices as a raw silver
// count (250.5 فضة) although a unit like jewelry (base 220 silver)
// passes one gold, hiding the gold part from the player.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { bourseHouseView } from '../src/game/houses';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1576, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31576-bourse-house-price-silver-name-test.ts'"));

const shop = (key: string, jewelry: number): any => ({
  key, cubeId: 1, slot: 0, themeId: 'shop', kind: 'shop',
  owner: 'treasury', row: 0, col: 0, stock: { jewelry },
});
const view = bourseHouseView({
  resource: 'jewelry' as any,
  priceSilver: 250.5,
  previousPriceSilver: 250.5,
  receipts: {
    lastByResource: {
      jewelry: { qty: 2, unitPriceSilver: 250.5, day: 3 },
    },
    volumeToday: { jewelry: 2 },
  } as any,
  facilities: [shop('a', 2), shop('b', 0)],
  cashSilverOf: () => 100000,
  dailyBought: 0, dailySold: 0, livePressure: 0, marketStoryAr: null,
});

ok('last deal names gold and silver',
  view.lastDealAr.includes(formatSilverAr(250.5))
    && !view.lastDealAr.includes('250.5 فضة'), view.lastDealAr);
ok('offers line names gold', view.offersAr.includes('ذهب')
  && !/من \d+(\.\d+)? فضة/.test(view.offersAr), view.offersAr);
ok('requests line names gold', view.requestsAr.includes('ذهب')
  && !/حتى \d+(\.\d+)? فضة/.test(view.requestsAr), view.requestsAr);
ok('lines under 12 words',
  [view.lastDealAr, view.offersAr, view.requestsAr]
    .every((l) => l.split(/\s+/).length < 12),
  [view.lastDealAr, view.offersAr, view.requestsAr].join(' | '));
// Under one gold the naming is unchanged silver.
ok('under-gold naming unchanged', formatSilverAr(20) === '20 فضة', formatSilverAr(20));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31576 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
