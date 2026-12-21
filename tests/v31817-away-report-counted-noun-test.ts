// V3.1817 — away-report headers printed a bare count in
// parentheses («تُوفي أثناء غيابك (7):», «غادر المملكة أثناء
// غيابك (2):») while sibling notices name the counted noun
// («سُجّلت 7 وفيات»). Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  formatAwayDeathsLinesAr,
  formatAwayEmigrationsLinesAr,
} from '../src/game/mortality';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1817, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31817-away-report-counted-noun-test.ts'"));

const deaths = (n: number) =>
  formatAwayDeathsLinesAr(
    Array.from({ length: n }, (_, i) => ({ name: `مواطن ${i}` })) as never[]);
const deps = (n: number) =>
  formatAwayEmigrationsLinesAr(
    Array.from({ length: n }, (_, i) => ({
      name: `مواطن ${i}`, reason: 'conditions',
    })) as never[]);

for (const [n, noun] of [
  [2, '2 مواطنان'], [3, '3 مواطنين'], [11, '11 مواطنًا'],
] as const) {
  ok(`away deaths header names citizens ${n}`,
    deaths(n)[0] === `تُوفي أثناء غيابك ${noun}:`, deaths(n)[0]);
  ok(`away emigrations header names citizens ${n}`,
    deps(n)[0] === `غادر المملكة أثناء غيابك ${noun}:`, deps(n)[0]);
  ok(`away headers under 12 words ${n}`,
    words(deaths(n)[0]) < 12 && words(deps(n)[0]) < 12,
    `${deaths(n)[0]} | ${deps(n)[0]}`);
}
ok('one death header unchanged',
  deaths(1)[0] === 'تُوفي أثناء غيابك:', deaths(1)[0]);
ok('one departure header unchanged',
  deps(1)[0] === 'غادر المملكة أثناء غيابك:', deps(1)[0]);
ok('empty away lists stay empty',
  deaths(0).length === 0 && deps(0).length === 0);

const src = readFileSync('src/game/mortality.ts', 'utf8');
ok('no bare away count', !src.includes('أثناء غيابك (${count})'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
