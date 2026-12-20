// V3.1585 — citizen conversation price openers named the real
// bourse price as a raw silver count. Jewelry starts at 220 silver
// and gems at 120, so a real price talk hid the gold part, while
// bourse and market-story prices already name gold and silver.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1585, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31585-conversation-price-silver-name-test.ts'"));

const up = STRINGS.conversations.openers.pricesUp(
  STRINGS.resources.jewelry, 250.5, 14);
ok('rise names price gold and silver',
  up.includes('2 ذهب و50.5 فضة'), up);
ok('rise not raw silver count', !up.includes('250.5 فضة'), up);

const down = STRINGS.conversations.openers.pricesDown(
  STRINGS.resources.gem, 108, 10);
ok('fall names price gold and silver',
  down.includes('1 ذهب و8 فضة'), down);
ok('fall not raw silver count', !down.includes('108 فضة'), down);

const whole = STRINGS.conversations.openers.pricesUp(
  STRINGS.resources.jewelry, 300, 36);
ok('whole-gold price named gold', whole.includes('إلى 3 ذهب'), whole);

const under = STRINGS.conversations.openers.pricesDown(
  STRINGS.resources.wheat, 9.5, 10);
ok('under-gold price stays silver',
  under.includes('9.5 فضة') && !under.includes('ذهب'), under);

for (const text of [up, down, whole, under]) {
  ok('grammar gate passes', checkGrammar(text).pass, text);
  for (const line of text.split('\n')) {
    ok('line under 12 words',
      line.split(/\s+/).filter(Boolean).length < 12, line);
  }
}

// The conversation book renders the opener's real line breaks, so
// each short line reaches the player as its own line.
const citizenCard = readFileSync('src/components/CitizenCard.tsx', 'utf8');
ok('conversation line preserves line breaks',
  /whitespace-pre-line[^>]*>\{line\.textAr\}/.test(citizenCard));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31585 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
