// V3.1583 — the bourse zero-buy refusal named the unit price as a
// raw silver count. A jewelry unit starts at 220 silver, so an
// empty treasury read «(220 فضة)» and the gold part stayed hidden,
// while bourse face prices already name gold and silver (V3.1576).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1583, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31583-bourse-zero-buy-unit-price-silver-name-test.ts'"));

const refuse = (resource: string, price: number): string => {
  const base: any = createFreshGameState(1_700_000_000_000, 4242);
  const state: any = {
    ...base, level: 2, gold: 0, treasurySilver: 0, toasts: [],
    prices: { ...base.prices, [resource]: price },
  };
  const after: any = gameReducer(state,
    { type: 'TRADE_RESOURCE', resource, side: 'buy', quantity: 1 } as any);
  return after.toasts.map((t: any) => t.message).join('\n');
};

// Jewelry at its 220-silver base, empty treasury.
const jewelry = refuse('jewelry', 220);
ok('unit price named gold and silver',
  jewelry.includes('(2 ذهب و20 فضة)'), jewelry);
ok('unit price not raw silver count',
  !jewelry.includes('(220 فضة)'), jewelry);

// Mixed gold/silver with the half preserved.
const mixed = refuse('jewelry', 250.5);
ok('mixed unit price named gold and half silver',
  mixed.includes('(2 ذهب و50.5 فضة)'), mixed);
ok('mixed unit price not raw silver count',
  !mixed.includes('(250.5 فضة)'), mixed);

// Whole gold only.
const whole = refuse('jewelry', 300);
ok('whole-gold unit price named gold',
  whole.includes('(3 ذهب)'), whole);

// Under-gold naming unchanged.
const under = refuse('wheat', 10);
ok('under-gold unit price unchanged',
  under.includes('(10 فضة)'), under);

for (const text of [jewelry, mixed, whole, under]) {
  for (const line of text.split('\n')) {
    ok('line under 12 words',
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31583 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
