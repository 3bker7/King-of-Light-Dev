// V3.1844 — login/hour view printed played minutes with the
// nominative dual after the verb («لعبت 2 دقيقتان من 60 دقيقة»);
// the object dual is «دقيقتين». Name via a new
// minutesObjectCountAr. Display only.
import { readFileSync } from 'node:fs';
import { loginDayHourView } from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1844, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31844-login-hour-played-minutes-object-test.ts'"));

const NOW = 1_700_000_000_000;
const playedLine = (min: number) =>
  loginDayHourView(undefined, min * 60000, NOW).linesAr
    .find((l) => l.startsWith('لعبت')) ?? '';
const cases: Array<[number, string]> = [
  [1, 'لعبت 1 دقيقة من 60 دقيقة.'],
  [2, 'لعبت 2 دقيقتين من 60 دقيقة.'],
  [3, 'لعبت 3 دقائق من 60 دقيقة.'],
  [11, 'لعبت 11 دقيقة من 60 دقيقة.'],
  [60, 'لعبت 60 دقيقة من 60 دقيقة.'],
];
for (const [min, want] of cases) {
  const got = playedLine(min);
  ok(`played ${min}`, got === want, got);
  ok(`played ${min} under 12 words`, words(got) < 12, got);
}
ok('no nominative dual after verb',
  !playedLine(2).includes('دقيقتان'), playedLine(2));

const src = readFileSync('src/game/openGoals.ts', 'utf8');
ok('source uses object helper', src.includes('minutesObjectCountAr(playedMin)'));
ok('source clean nominative played',
  !src.includes('لعبت ${minutesCountAr(playedMin)}'));
const countSrc = readFileSync('src/game/countNounAr.ts', 'utf8');
ok('helper defined', countSrc.includes('export const minutesObjectCountAr'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
