// V3.2125 — Settings graphics-quality
// buttons (PerfSection in perf.tsx):
// selected state was colour only with no
// aria-pressed and no check mark, while
// the TopBar twin for the same handler
// already carries aria-pressed. Now each
// button carries aria-pressed bound to
// the real qualityMode state and a
// visible check mark when selected.
// Segmented control: the border is the
// container's, kept as is. No aria-label
// added — visible mode name stays the
// accessible name, no tutorial glow is
// stolen and settings-used still needs
// a real setting value change (V3.2087).
// Press still only changes quality mode.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.', '')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32125-settings-quality-toggle-accessible-test.ts'"));
const src = readFileSync('src/components/perf.tsx', 'utf8');
const at = src.indexOf('جودة الرسوم');
const end = src.indexOf('إظهار الأداء أثناء اللعب');
const chunk = at >= 0 && end > at ? src.slice(at, end) : '';
ok('settings quality buttons found',
  at >= 0 && chunk.includes('modes.map((mode)') &&
  chunk.includes('onQualityModeChange(mode)'));
ok('aria-pressed bound to real quality mode',
  chunk.includes('aria-pressed={qualityMode === mode}'), chunk);
ok('exactly one aria-pressed in buttons (no dup)',
  (chunk.match(/aria-pressed/g) ?? []).length === 1, chunk);
ok('selected not colour alone: check mark',
  chunk.includes("{qualityMode === mode ? '✓ ' : ''}"), chunk);
ok('segmented container border kept',
  chunk.includes('rounded-xl overflow-hidden border border-[#E3D3AC]'),
  chunk);
ok('no aria-label added (no glow stolen)',
  !chunk.includes('aria-label'), chunk);
ok('visible name expression unchanged',
  chunk.includes('{QUALITY_MODE_NAMES_AR[mode]}'), chunk);
ok('press still only changes quality mode',
  chunk.includes('onClick={() => onQualityModeChange(mode)}') &&
  !/dispatch|onToggleOverlay/.test(chunk));
// Sibling parity: TopBar twin same handler.
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('TopBar twin carries same aria-pressed',
  top.includes('aria-pressed={qualityMode === mode}'));
// Tutorial caution checked literally: mode
// names cross no tutorial target, and no
// generic press finishes settings-used.
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutSrc.matchAll(
  /(?:targetAr|useTargetAr|doorTargetAr): '([^']+)'/g)]
  .map((m) => m[1]);
const names = ['تلقائي', 'عالي', 'متوسط', 'منخفض'];
ok('mode names cross no tutorial target',
  names.every((n) => targets.every(
    (t) => !t.includes(n) && !n.includes(t))),
  JSON.stringify(targets));
const tut: any = await import('../src/game/tutorial');
ok('no generic press finishes settings-used',
  tut.tutorialUsePressCounts('settings-used', 'عالي') === false &&
  tut.tutorialUsePressCounts('settings-used', 'تلقائي') === false);
// Card placement 390x844: zero overlap with
// the quality-button ring, inside screen.
// Geometric measure, no live DOM in guard.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 420, w: 85, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 90, w: 374, h: 640 }], target });
ok('390x844 zero overlap card quality ring',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
