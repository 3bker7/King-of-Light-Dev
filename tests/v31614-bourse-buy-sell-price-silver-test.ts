// V3.1614 — the bourse card named buy/sell unit prices as raw
// silver («شراء (فضة) 220 · بيع (فضة) 154» for jewelry, base
// 220 silver), hiding the gold part, while every other bourse
// price face names gold/silver since V3.1576.
import { readFileSync } from 'node:fs';
import { getEffectiveBuyPrice, getSellPrice } from '../src/game/economy';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { formatSilverAr } from '../src/game/silver';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1614, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31614-bourse-buy-sell-price-silver-test.ts'"));

const panel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('buy price names gold and silver',
  panel.includes('{formatSilverAr(buyPrice)}'));
ok('sell price names gold and silver',
  panel.includes('{formatSilverAr(sellPrice)}'));
ok('price labels no longer raw-silver only',
  !STRINGS.bourse.buyPrice.includes('(فضة)') &&
  !STRINGS.bourse.sellPrice.includes('(فضة)'),
  `${STRINGS.bourse.buyPrice} / ${STRINGS.bourse.sellPrice}`);

const buy = getEffectiveBuyPrice(220);
const sell = getSellPrice(220);
ok('jewelry buy price names gold and silver',
  formatSilverAr(buy) === '2 ذهب و20 فضة', formatSilverAr(buy));
ok('jewelry sell price names gold and silver',
  formatSilverAr(sell) === '1 ذهب و54 فضة', formatSilverAr(sell));

const half = formatSilverAr(getEffectiveBuyPrice(250.5));
ok('half silver price preserved', half === '2 ذهب و50.5 فضة', half);

const under = formatSilverAr(getEffectiveBuyPrice(40));
ok('under-gold price stays silver', under === '40 فضة', under);

const line = `${STRINGS.bourse.buyPrice} ${formatSilverAr(buy)} · ${STRINGS.bourse.sellPrice} ${formatSilverAr(sell)}`;
ok('price line under 12 words',
  line.split(/\s+/).filter(Boolean).length < 12, line);
ok('price line grammar gate passes', checkGrammar(line).pass, line);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31614 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
