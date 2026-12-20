// V3.1582 — player-market buy-limit shortfalls named the missing
// amount as a raw silver count. A jewelry unit can cost 2200
// silver (base 220 x10), so an empty treasury read «ناقصك 2200
// فضة» and the gold part stayed hidden, while listing prices and
// price bounds already name gold and silver (V3.1573/V3.1581).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { marketListingBuyLimitLineAr } from '../src/net/worldMarket';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1582, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31582-market-buy-shortfall-silver-name-test.ts'"));

// Empty treasury, jewelry unit at the 2200-silver cap.
const one = marketListingBuyLimitLineAr(0, 2200, 22000, false);
ok('one-unit shortfall named gold and silver',
  one === 'ناقصك 22 ذهب عشان تشتري وحدة واحدة', String(one));
ok('one-unit shortfall not raw silver count',
  !!one && !one.includes('2200 فضة'), String(one));

// Mixed gold/silver with the half-silver purse preserved:
// treasury 99.5, unit 350 -> missing 250.5 = 2 gold + 50.5.
const mixed = marketListingBuyLimitLineAr(99.5, 350, 3500, false);
ok('mixed shortfall named gold and half silver',
  mixed === 'ناقصك 2 ذهب و50.5 فضة عشان تشتري وحدة واحدة', String(mixed));

// Ten shortfall (allied rounding): unit 220, ten 2400,
// treasury 2200 covers 10 singles but not the real ten price.
const ten = marketListingBuyLimitLineAr(2200, 220, 2400, false);
ok('ten shortfall named gold and silver',
  ten === 'ناقصك 2 ذهب عشان تشتري العشرة', String(ten));
ok('ten shortfall not raw silver count',
  !!ten && !ten.includes('200 فضة'), String(ten));

// Under-gold naming unchanged, half included.
ok('under-gold shortfall unchanged',
  marketListingBuyLimitLineAr(9, 10, 100, false) ===
    'ناقصك 1 فضة عشان تشتري وحدة واحدة');
ok('half shortfall unchanged',
  marketListingBuyLimitLineAr(99.5, 100, 1000, false) ===
    'ناقصك 0.5 فضة عشان تشتري وحدة واحدة');

for (const text of [one, mixed, ten]) {
  ok('line under 12 words',
    !!text && text.split(/\s+/).filter(Boolean).length < 12, String(text));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31582 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
