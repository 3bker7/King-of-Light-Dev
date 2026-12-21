// V3.1888 — flax intro card printed a stale bare anchor
// («كتان أرخص (7)») while BASE_BUY_PRICES.flax is 12 silver
// per unit (cotton 14). Now the card derives the price from
// BASE_BUY_PRICES and names silver per unit. Display only;
// no price or frozen-economy number changes.
import { readFileSync } from 'node:fs';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import { BASE_BUY_PRICES } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1888, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31888-flax-anchor-price-test.ts'"));

ok('flax anchor is 12 silver', BASE_BUY_PRICES.flax === 12,
  String(BASE_BUY_PRICES.flax));
ok('cotton anchor is 14 silver', BASE_BUY_PRICES.cotton === 14,
  String(BASE_BUY_PRICES.cotton));
ok('flax cheaper than cotton', BASE_BUY_PRICES.flax < BASE_BUY_PRICES.cotton);

const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'flax');
ok('flax card exists', !!card);
if (card) {
  ok('benefit names derived silver price',
    card.benefitAr.includes(`${BASE_BUY_PRICES.flax} فضة للوحدة`),
    card.benefitAr);
  ok('benefit has no stale bare (7)',
    !card.benefitAr.includes('(7)'), card.benefitAr);
  ok('benefit keeps faster cycle truth',
    card.benefitAr.includes('75 ثانية بدل 90'), card.benefitAr);
  for (const line of card.benefitAr.split('\n')) {
    ok(`benefit line under 12 words: ${line}`, words(line) < 12,
      String(words(line)));
  }
}

const chains = readFileSync('src/game/chains.ts', 'utf8');
ok('no stale flax anchor face', !chains.includes('كتان أرخص (7)'));
ok('benefit derives from BASE_BUY_PRICES',
  /benefitAr: `كتان أرخص: \$\{formatSilverAr\(BASE_BUY_PRICES\.flax\)\} للوحدة/.test(chains));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
