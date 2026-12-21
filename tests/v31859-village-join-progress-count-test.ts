// V3.1859 — Inspector village-join progress printed loyalty days as a
// bare ratio («تقدم الانضمام الطوعي: 1 / يومين») while the sibling
// landView face names both sides («تقدمها دلوقتي 1 يوم من يومين»).
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1859, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31859-village-join-progress-count-test.ts'"));

for (const [days, required, want] of [
  [0, 2, 'تقدم الانضمام الطوعي: 0 يوم من يومين'],
  [1, 2, 'تقدم الانضمام الطوعي: 1 يوم من يومين'],
  [2, 3, 'تقدم الانضمام الطوعي: 2 يومان من 3 أيام'],
  [3, 11, 'تقدم الانضمام الطوعي: 3 أيام من 11 يوم'],
] as const) {
  const got = STRINGS.inspector.villageProgress(days, required);
  ok(`village progress named: ${want}`, got === want, got);
  ok(`line under 12 words: ${got}`, words(got) < 12, got);
}

const src = readFileSync('src/game/strings.ts', 'utf8');
ok('no bare village progress ratio',
  !src.includes('تقدم الانضمام الطوعي: ${days} /'));
ok('village progress names both sides',
  src.includes('تقدم الانضمام الطوعي: ${daysCountAr(days)} من ${sinceDaysCountAr(required)}'));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound', !!game && typeof game === 'object');

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
