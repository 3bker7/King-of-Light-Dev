// V3.1584 — market-story price moves named both prices as raw
// silver counts. Jewelry starts at 220 silver and gems at 120, so
// a real move hid the gold part, while bourse prices already name
// gold and silver (V3.1576).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { buildPriceMoveEntries } from '../src/game/marketStory';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1584, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31584-market-story-price-silver-name-test.ts'"));

const move = (resource: string, from: number, to: number, pct: number): string =>
  buildPriceMoveEntries([{
    resource, previousPrice: from, newPrice: to, percentChange: pct,
    coverDays: null, ceilingMultiplier: 1,
    reversionComponent: 0, pressureComponent: 0, noiseComponent: 0,
  } as any], { day: 2, month: 1, stockOf: () => 0 })[0]?.textAr ?? '';

// Jewelry at its 220-silver base, mixed gold/silver with the half.
const up = move('jewelry', 220, 250.5, 20);
ok('rise names both prices gold and silver',
  up.includes('2 ذهب و20 فضة') && up.includes('2 ذهب و50.5 فضة'), up);
ok('rise not raw silver counts',
  !up.includes('220') && !up.includes('250.5 فضة'), up);

// Two-word resource above one gold, falling to whole gold.
const down = move('gem', 150.5, 120, -20);
ok('fall names both prices gold and silver',
  down.includes('1 ذهب و50.5 فضة') && down.includes('1 ذهب و20 فضة'), down);
ok('fall not raw silver counts',
  !down.includes('150.5 فضة') && !down.includes('120 فضة'), down);

// Whole gold only.
const whole = move('jewelry', 250, 300, 20);
ok('whole-gold price named gold',
  whole.includes('2 ذهب و50 فضة') && whole.includes('3 ذهب'), whole);

// Under-gold naming unchanged.
const under = move('wheat', 10, 12, 20);
ok('under-gold prices stay silver',
  under.includes('12 فضة') && !under.includes('ذهب'), under);

for (const text of [up, down, whole, under]) {
  for (const line of text.split('\n')) {
    ok('line under 12 words',
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}

// The entry renders its real line breaks in the bourse log.
const bourse = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('story entry preserves line breaks',
  /whitespace-pre-line[^>]*>\s*\{entry\.textAr\}/.test(bourse));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31584 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
