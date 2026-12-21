// V3.1841 — Login/hour view printed played minutes as a
// bare ratio («لعبت 2/60 دقيقة») while the sibling
// remaining line names the counted noun («باقي 58 دقيقة»).
// Name played minutes via the existing minutesCountAr
// helper. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createOpenGoalsState, loginDayHourView } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1841, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31841-login-hour-played-minutes-count-test.ts'"));

const nowMs = 1_700_000_000_000;
const linesFor = (playedMin: number) =>
  loginDayHourView(createOpenGoalsState(), playedMin * 60000, nowMs).linesAr;

const cases: Array<[string, number, string]> = [
  ['played zero', 0, 'لعبت 0 دقيقة من 60 دقيقة.'],
  ['played one', 1, 'لعبت 1 دقيقة من 60 دقيقة.'],
  ['played dual', 2, 'لعبت 2 دقيقتين من 60 دقيقة.'],
  ['played few', 3, 'لعبت 3 دقائق من 60 دقيقة.'],
  ['played many', 11, 'لعبت 11 دقيقة من 60 دقيقة.'],
  ['played full hour', 60, 'لعبت 60 دقيقة من 60 دقيقة.'],
];
for (const [name, played, want] of cases) {
  const lines = linesFor(played);
  ok(name, lines.includes(want), JSON.stringify(lines));
  ok(`${name} under 12 words`, words(want) < 12, want);
  ok(`${name} no bare ratio`,
    !lines.join('\n').includes(`لعبت ${played}/60`), lines.join('\n'));
}

const src = readFileSync('src/game/openGoals.ts', 'utf8');
ok('source clean bare played ratio', !src.includes('لعبت ${playedMin}/'));
ok('helper used playedMin', src.includes('minutesObjectCountAr(playedMin)'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
