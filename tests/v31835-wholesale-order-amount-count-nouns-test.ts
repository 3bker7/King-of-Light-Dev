// V3.1835 — Wholesale order ledger label printed the amount bare
// («شراء 2 القمح بسعر الجملة»); name the counted noun via
// unitsObjectCountAr («شراء 2 وحدتين القمح»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { unitsObjectCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1835, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31835-wholesale-order-amount-count-nouns-test.ts'"));

ok('units object one', unitsObjectCountAr(1) === '1 وحدة', unitsObjectCountAr(1));
ok('units object dual', unitsObjectCountAr(2) === '2 وحدتين', unitsObjectCountAr(2));
ok('units object few', unitsObjectCountAr(3) === '3 وحدات', unitsObjectCountAr(3));
ok('units object many', unitsObjectCountAr(11) === '11 وحدة', unitsObjectCountAr(11));

const buyLine = `شراء ${unitsObjectCountAr(2)} القمح بسعر الجملة`;
ok('buy label names noun', buyLine === 'شراء 2 وحدتين القمح بسعر الجملة', buyLine);
ok('buy label under 12 words', words(buyLine) < 12, buyLine);
const sellLine = `بيع ${unitsObjectCountAr(11)} الخبز بسعر الجملة`;
ok('sell label names noun', sellLine === 'بيع 11 وحدة الخبز بسعر الجملة', sellLine);
ok('sell label under 12 words', words(sellLine) < 12, sellLine);

const chains = readFileSync('src/game/chains.ts', 'utf8');
ok('no bare wholesale amount',
  !chains.includes('`${verb} ${job.amount} ${ORDER_RESOURCE_AR[job.resource]'));
ok('order label uses helper',
  chains.includes('`${verb} ${unitsObjectCountAr(job.amount)} ${ORDER_RESOURCE_AR[job.resource]'));
ok('helper imported',
  chains.includes("import { unitsCountAr, unitsObjectCountAr } from './countNounAr';"));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
