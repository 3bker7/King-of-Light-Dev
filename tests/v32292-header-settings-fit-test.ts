// V3.2292 — header settings off-screen at 390x844.
// Instinct live V3.2290: settings x=-58 w=36, next
// button x=-22, header clientWidth 390 scrollWidth 448
// with overflow clip — no route to the gear. Level
// badge + fold button joined the portrait row after
// the old fit model. Fix compacts portrait spacing
// only: every control stays, settings stays in header.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2292', Number(GAME_VERSION.replace('V3.', '')) >= 2292, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32292-header-settings-fit-test.ts'"));
const bar = readFileSync('src/components/TopBar.tsx', 'utf8');
// Portrait compaction pieces (savings vs V3.2291 row):
// header px 8->4 both sides = 8; header gap 4->2 over
// 5 gaps = 10; vitals gap 4->2 over 4 gaps = 8; chip
// px 6->4 both sides over 5 chips = 20; chip inner
// gap 3->2 over 5 chips = 5; level px 4->2 = 4 and
// 12px->11px text ~7; four vital icons 16->14 = 8.
const pieces: [string, string, number][] = [
  ['header portrait px 2 (V3.2305)', 'max-sm:portrait:px-[max(0.125rem', 12],
  ['header portrait gap 0 (V3.2305)', 'max-sm:portrait:gap-0 shrink-0 shadow-sm', 20],
  ['vitals portrait gap 0 (V3.2305)', 'max-sm:portrait:gap-0 shrink-0">', 16],
  ['chip portrait px 4', 'max-sm:portrait:px-1', 20],
  ['chip portrait inner gap 2', 'max-sm:portrait:gap-[2px]', 5],
  ['level portrait px 2', 'max-sm:portrait:!px-0.5', 4],
  ['level portrait text 11', 'max-sm:portrait:text-[11px]', 7],
];
let saved = 0;
for (const [name, needle, px] of pieces) {
  const has = bar.includes(needle);
  if (has) saved += px;
  ok(name, has, needle);
}
const iconCount =
  bar.split('max-sm:portrait:w-3.5').length - 1;
ok('four vital icons 14px portrait', iconCount >= 4,
  String(iconCount));
if (iconCount >= 4) saved += 8;
// Live baseline model: scrollWidth 448, client 390,
// settings x=-58 w=36 at 390x844.
const scrollW = 448 - saved;
const settingsX = -58 + saved;
ok('390x844 header no horizontal overflow',
  scrollW <= 390, `scroll ${scrollW} saved ${saved}`);
ok('390x844 settings fully on screen',
  settingsX >= 0 && settingsX + 36 <= 390,
  `x ${settingsX}`);
ok('settings stays in header (owner law)',
  bar.includes('data-ui="header-settings"') &&
  !bar.includes('hidden 2xl:flex min-h-11 min-w-11 px-1.5'));
const foldBtn = bar.slice(bar.indexOf('onClick={() => setHeaderFolded'));
ok('fold button stays portrait',
  foldBtn.slice(0, 500).includes('header-fold-btn relative'));
ok('level badge stays portrait',
  bar.includes('مملكة </span>') && bar.includes('خبرة </span>'));
ok('no new aria-label in TopBar',
  bar.split('aria-label').length - 1 === 30,
  String(bar.split('aria-label').length - 1));
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32292 ok ${pass}/${pass}`);
if (fail) process.exit(1);
