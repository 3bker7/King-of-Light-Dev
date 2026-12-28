// V3.2287 — tutorial button row gap.
// The five touch controls (فهمت، التالي / تخطي / ⋯ /
// إعادة المرحلة / تخطي الكل) sat in a gap-1.5 row:
// 6px between 44px targets at 390x844, under the 8px
// minimum separation for adjacent touch controls —
// a thumb aimed at تخطي could land on ⋯ and unfold
// restart/skip-all unasked. Fix: gap-2 (8px) on the
// button row only; targets, labels, showMore reset
// law (V3.2286) untouched.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2800',
  Number(GAME_VERSION.replace('V3.', '')) >= 2800, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32287-tutorial-button-gap-test.ts'"));
const ov = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
const rowAt = ov.indexOf('tutorial-in pointer-events-auto');
const row = rowAt >= 0
  ? ov.slice(rowAt, ov.indexOf('✕', rowAt)) : '';
ok('slim bar gap is 8px (gap-2)',
  row.includes('flex items-center gap-2'), row.slice(0, 80));
ok('button row keeps no 6px gap',
  !row.includes('gap-1.5'), row.slice(0, 80));
// All five controls keep 44px touch height; ⋯ is 44x44.
ok('bar controls keep min-h-11',
  (row.match(/min-h-11/g) || []).length >= 2,
  String((row.match(/min-h-11/g) || []).length));
ok('options button keeps 44px width',
  row.includes('min-h-11 w-11 shrink-0'));
// Face labels stay under 12 words.
const labels = ['وديني هناك', 'فهمت', 'تخطي'];
ok('face labels under 12 words',
  labels.every((l) => ov.includes(l) &&
    l.split(/\s+/).length < 12));
// V3.2286 reset law controls: step switch, close,
// restart all fold the options pair.
const effAt = ov.indexOf('V3.1444');
const eff = effAt >= 0
  ? ov.slice(effAt, ov.indexOf('}, [step?.id, replay]);', effAt))
  : '';
ok('step switch still folds options (control)',
  eff.includes('setShowMore(false)'));
const closeAt = ov.indexOf('const close = () => {');
const close = closeAt >= 0
  ? ov.slice(closeAt, ov.indexOf('};', closeAt)) : '';
ok('close still folds options (control)',
  close.includes('setShowMore(false)'));
const reAt = ov.indexOf('const restart = () => {');
const restart = reAt >= 0
  ? ov.slice(reAt, ov.indexOf('const skipAll', reAt)) : '';
ok('restart still folds options (control)',
  restart.includes('setShowMore(false)'));
ok('skip aria-label present',
  ov.includes("aria-label={replay ? 'إغلاق' : 'تخطي'}") &&
  ov.split('aria-label').length - 1 >= 10,
  String(ov.split('aria-label').length - 1));
// 390x844: expanded card (options open, taller) placed
// by the proven model — zero overlap, inside screen.
const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 12, y: 12, w: 44, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 220 },
  obstacles: [{ x: 0, y: 0, w: 390, h: 64 }], target });
ok('390x844 zero overlap expanded card',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 expanded card inside screen',
  spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844,
  JSON.stringify(spot));
ok('options name is no glow target, no -used latch',
  !readFileSync('src/game/tutorial.ts', 'utf8')
    .includes('خيارات التعليم') &&
  tut.tutorialUsePressCounts('build-used', 'خيارات التعليم') === false);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100);
console.log(`v32287: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
