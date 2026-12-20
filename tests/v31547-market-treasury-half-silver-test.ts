// V3.1547 — treasury silver settles in half-silver steps to 99.5,
// but the world-market face floored the treasury purse to whole
// silver: a treasury of 99.5 silver read «خزينتك: 99 فضة», half
// silver alone read «0 فضة», and the buy-limit line named a
// 1-silver shortfall for a unit at 100 when only 0.5 was missing.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { marketListingBuyLimitLineAr } from '../src/net/worldMarket';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1547, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31547-market-treasury-half-silver-test.ts'"));

// Treasury 99.5, unit 100: real shortfall is half silver.
const half = marketListingBuyLimitLineAr(99.5, 100, 1000, false);
ok('half-silver shortfall named by its half',
  half === 'ناقصك 0.5 فضة عشان تشتري وحدة واحدة', String(half));

// Treasury 0.5, unit 1: real shortfall is half silver.
const lone = marketListingBuyLimitLineAr(0.5, 1, null, false);
ok('lone half shortfall named by its half',
  lone === 'ناقصك 0.5 فضة عشان تشتري وحدة واحدة', String(lone));

// Allied rounding: unit pays 2, ten pays 24, treasury 20.5 —
// ten shortfall is 3.5, not 4.
const rounded = marketListingBuyLimitLineAr(20.5, 2, 24, false);
ok('ten shortfall named by its half',
  rounded === 'ناقصك 3.5 فضة عشان تشتري العشرة', String(rounded));

// Whole treasury keeps whole naming; affordable count unchanged.
ok('whole shortfall stays whole',
  marketListingBuyLimitLineAr(9, 10, 100, false) ===
    'ناقصك 1 فضة عشان تشتري وحدة واحدة');
ok('affordable count unchanged',
  marketListingBuyLimitLineAr(40.5, 10, 100, false) ===
    'خزينتك تكفي 4 وحدة بس دلوقتي');
ok('ten reachable stays silent',
  marketListingBuyLimitLineAr(100.5, 10, 100, false) === null);
ok('embassy lock stays silent',
  marketListingBuyLimitLineAr(0.5, 1, null, true) === null);

for (const text of [half, lone, rounded]) {
  ok('line under 12 words',
    !!text && text.split(/\s+/).filter(Boolean).length < 12, String(text));
}

// Overlay keeps the exact purse value, no whole-silver floor.
const panel = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('overlay treasury keeps half silver',
  panel.includes('const treasurySilverValue = purseValueSilver(') &&
  !panel.includes('Math.floor(\n    purseValueSilver'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31547 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
