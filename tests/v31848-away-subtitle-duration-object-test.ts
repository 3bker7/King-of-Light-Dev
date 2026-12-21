// V3.1848 — away subtitle printed the absence duration with a
// nominative dual after the verb («غبت 2 دقيقتان», seen live);
// the duration is a verb object, so the dual is oblique
// («غبت 2 دقيقتين», «غبت 2 ساعتين»). Display only.
import { readFileSync } from 'node:fs';
import { awaySummaryView } from '../src/game/absenceView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1848, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31848-away-subtitle-duration-object-test.ts'"));

const cases: Array<[number, string]> = [
  [0, 'مفيش غياب محسوب المرة دي'],
  [60, 'غبت 1 دقيقة'],
  [120, 'غبت 2 دقيقتين'],
  [180, 'غبت 3 دقائق'],
  [660, 'غبت 11 دقيقة'],
  [7200, 'غبت 2 ساعتين'],
  [7320, 'غبت 2 ساعتين و 2 دقيقتين'],
  [10800, 'غبت 3 ساعات'],
];
for (const [seconds, want] of cases) {
  const view = awaySummaryView(
    { elapsedSeconds: seconds, resourcesProduced: {}, payrollPaid: 0 } as never);
  ok(`subtitle ${seconds}s`, view.subtitleAr === want, view.subtitleAr);
  ok(`subtitle ${seconds}s under 12 words`, words(view.subtitleAr) < 12, view.subtitleAr);
}

const viewSrc = readFileSync('src/game/absenceView.ts', 'utf8');
ok('subtitle uses object duration',
  viewSrc.includes('غبت ${formatDurationObjectArabic(settledSeconds)}'));
ok('no nominative duration after غبت',
  !viewSrc.includes('غبت ${formatDurationArabic('));
const stringsSrc = readFileSync('src/game/strings.ts', 'utf8');
ok('object duration defined', stringsSrc.includes('export function formatDurationObjectArabic'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
