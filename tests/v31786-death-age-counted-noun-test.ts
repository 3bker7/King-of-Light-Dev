// V3.1786 — the death police record printed a fixed «عاماً»
// for every age («عن عمر 2 عاماً», «عن عمر 3 عاماً»), while 2
// takes the oblique dual, 3-10 the plural and 11-99 the
// accusative singular. Now via a new yearsObjectCountAr from
// the countedNounAr family (V3.1689). Display only, no number
// changed.
import { readFileSync } from 'node:fs';
import { yearsObjectCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1786, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31786-death-age-counted-noun-test.ts'"));

ok('age 1 singular', yearsObjectCountAr(1) === '1 عامًا', yearsObjectCountAr(1));
ok('age 2 dual', yearsObjectCountAr(2) === '2 عامين', yearsObjectCountAr(2));
ok('age 3 plural', yearsObjectCountAr(3) === '3 أعوام', yearsObjectCountAr(3));
ok('age 10 plural', yearsObjectCountAr(10) === '10 أعوام', yearsObjectCountAr(10));
ok('age 11 singular', yearsObjectCountAr(11) === '11 عامًا', yearsObjectCountAr(11));
ok('age 103 plural', yearsObjectCountAr(103) === '103 أعوام', yearsObjectCountAr(103));
ok('age 111 singular', yearsObjectCountAr(111) === '111 عامًا', yearsObjectCountAr(111));

const src = readFileSync('src/game/mortality.ts', 'utf8');
ok('no fixed age face remains',
  !/\$\{ageAtDeath\} عاماً/.test(src), 'fixed عاماً face still present');
ok('both death faces use yearsObjectCountAr',
  (src.match(/yearsObjectCountAr\(ageAtDeath\)/g) ?? []).length >= 2,
  `${(src.match(/yearsObjectCountAr\(ageAtDeath\)/g) ?? []).length} uses`);

for (const line of [
  `وفاة فلان عن عمر ${yearsObjectCountAr(2)} (تقدّم في السن)`,
  `وفاة فلان عن عمر ${yearsObjectCountAr(3)} (مرض: حمى)`,
  `وفاة فلان عن عمر ${yearsObjectCountAr(103)} (تقدّم في السن)`,
]) ok(`line under 12 words: ${line}`, words(line) < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
