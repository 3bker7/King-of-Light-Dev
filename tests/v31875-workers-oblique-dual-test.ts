// V3.1875 — worker denominators after «من» and wage faces after
// «لـ» printed the nominative dual («من 2 عاملان», «لـ2 عاملان»)
// while sibling counted faces use the oblique dual after a
// preposition («من 2 هدفين» V3.1864). Now via workersObjectCountAr:
// «من 2 عاملين», «3 عمال», «11 عاملًا». Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as countNoun from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { STRINGS } from '../src/game/strings';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1875, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31875-workers-oblique-dual-test.ts'"));

const workersObj = (countNoun as Record<string, unknown>)
  .workersObjectCountAr as ((n: number) => string) | undefined;
ok('workers object helper exists', typeof workersObj === 'function');
if (workersObj) {
  ok('one named', workersObj(1) === '1 عامل', workersObj(1));
  ok('oblique dual', workersObj(2) === '2 عاملين', workersObj(2));
  ok('few named', workersObj(3) === '3 عمال', workersObj(3));
  ok('many named', workersObj(11) === '11 عاملًا', workersObj(11));
  ok('crew line under 12 words',
    words(`المحل طاقمه ناقص: 1 عامل من ${workersObj(2)}.`) < 12);
}

ok('workers ratio oblique dual',
  STRINGS.people.workersRatio(1, 2) === 'العمال: 1 عامل من 2 عاملين',
  STRINGS.people.workersRatio(1, 2));
ok('workers ratio few',
  STRINGS.people.workersRatio(2, 3) === 'العمال: 2 عاملان من 3 عمال',
  STRINGS.people.workersRatio(2, 3));
ok('workers ratio many',
  STRINGS.people.workersRatio(3, 11) === 'العمال: 3 عمال من 11 عاملًا',
  STRINGS.people.workersRatio(3, 11));

for (const file of ['src/game/advisor.ts', 'src/game/hudDetails.ts',
  'src/game/strings.ts']) {
  const src = readFileSync(file, 'utf8');
  ok(`no nominative denominator in ${file}`,
    !src.includes('من ${workersCountAr('));
  ok(`oblique denominator in ${file}`,
    src.includes('من ${workersObjectCountAr('));
}
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('no nominative wage dual', !advisor.includes('لـ${workersCountAr('));
ok('oblique wage dual', advisor.includes('لـ${workersObjectCountAr('));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
