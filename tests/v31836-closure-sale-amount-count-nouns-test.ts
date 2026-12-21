// V3.1836 — Closure-sale ledger labels printed the amount bare
// («بيع تصفية — 2 قمح بسعر الجملة»); name the counted noun via
// unitsObjectCountAr («بيع تصفية — 2 وحدتين قمح»). Display only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1836, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31836-closure-sale-amount-count-nouns-test.ts'"));

ok('units object one', unitsObjectCountAr(1) === '1 وحدة', unitsObjectCountAr(1));
ok('units object dual', unitsObjectCountAr(2) === '2 وحدتين', unitsObjectCountAr(2));
ok('units object few', unitsObjectCountAr(3) === '3 وحدات', unitsObjectCountAr(3));
ok('units object many', unitsObjectCountAr(11) === '11 وحدة', unitsObjectCountAr(11));

const crownLine = `بيع تصفية — ${unitsObjectCountAr(2)} قمح بسعر الجملة`;
ok('crown label names noun', crownLine === 'بيع تصفية — 2 وحدتين قمح بسعر الجملة', crownLine);
ok('crown label under 12 words', words(crownLine) < 12, crownLine);
const palaceLine = `تصدير تصفية — ${unitsObjectCountAr(11)} خبز بسعر الجملة`;
ok('palace label names noun', palaceLine === 'تصدير تصفية — 11 وحدة خبز بسعر الجملة', palaceLine);
ok('palace label under 12 words', words(palaceLine) < 12, palaceLine);

const closure = readFileSync('src/game/closureSale.ts', 'utf8');
ok('no bare crown amount',
  !closure.includes('`بيع تصفية — ${crownQty} ${nameAr}'));
ok('no bare palace amount',
  !closure.includes('`تصدير تصفية — ${palaceQty} ${nameAr}'));
ok('crown label uses helper',
  closure.includes('`بيع تصفية — ${unitsObjectCountAr(crownQty)} ${nameAr}'));
ok('palace label uses helper',
  closure.includes('`تصدير تصفية — ${unitsObjectCountAr(palaceQty)} ${nameAr}'));
ok('helper imported',
  closure.includes("import { unitsObjectCountAr } from './countNounAr';"));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
