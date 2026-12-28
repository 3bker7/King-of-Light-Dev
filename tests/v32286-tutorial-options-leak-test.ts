// V3.2286 — tutorial options leak between steps.
// showMore (the ⋯ pair: restart / skip-all) was never
// reset: open it on one step, press فهمت/تخطي or finish
// practice live, and the next step arrived with the
// options already expanded — a taller card covering
// more of the phone (owner defect class: menus not
// accounting for corners) and skip-all one press from
// sight without the player asking. Close/reopen and
// restart-at-chapter-start leaked the same way, since
// the overlay stays mounted (active=false) and restart
// can land on the same step id. confirmSkipAll was
// already reset on step switch (V3.1444) — control.
// Fix: showMore joins that same reset law in the
// step-switch effect, close(), and restart().
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2286', Number(GAME_VERSION.replace('V3.', '')) >= 2286, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32286-tutorial-options-leak-test.ts'"));
const ov = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
// Step-switch effect slice (V3.1444 law).
const effAt = ov.indexOf('V3.1444');
const eff = effAt >= 0
  ? ov.slice(effAt, ov.indexOf('}, [step?.id, replay]);', effAt))
  : '';
ok('step switch resets showMore',
  eff.includes('setShowMore(false)'), eff.slice(0, 200));
ok('step switch still resets confirmSkipAll (control)',
  eff.includes('setConfirmSkipAll(false)'));
ok('step switch still resets waiting (control)',
  eff.includes('setWaiting(false)'));
// close() slice.
const closeAt = ov.indexOf('const close = () => {');
const close = closeAt >= 0
  ? ov.slice(closeAt, ov.indexOf('};', closeAt)) : '';
ok('close resets showMore',
  close.includes('setShowMore(false)'), close);
ok('close still resets confirmSkipAll (control)',
  close.includes('setConfirmSkipAll(false)'));
// restart() slice — same-step restart fires no effect.
const reAt = ov.indexOf('const restart = () => {');
const restart = reAt >= 0
  ? ov.slice(reAt, ov.indexOf('const skipAll', reAt)) : '';
ok('restart resets showMore',
  restart.includes('setShowMore(false)'), restart.slice(0, 200));
// The toggle itself is untouched: one source, honest
// aria-expanded, pair gated, 44px, no new aria-label.
ok('options toggle untouched',
  ov.includes('aria-expanded={showMore}') &&
  ov.includes('onClick={() => setShowMore(!showMore)}') &&
  (ov.match(/\{showMore && !compact && !jitStepId && !replay && \(/g) || []).length === 2);
ok('no new aria-label in overlay',
  ov.split('aria-label').length - 1 === 16,
  String(ov.split('aria-label').length - 1));
const doorAt = ov.indexOf('aria-label="خيارات التعليم"');
const door = doorAt >= 0
  ? ov.slice(Math.max(0, doorAt - 80), doorAt + 360) : '';
ok('options button keeps 44px',
  door.includes('min-h-11') && door.includes('w-11'), door);
// 390x844: collapsed card (options folded) placement
// zero overlap, inside screen — proven classes/model.
const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 12, y: 12, w: 44, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 170 },
  obstacles: [{ x: 0, y: 0, w: 390, h: 64 }], target });
ok('390x844 zero overlap collapsed card',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen',
  spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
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
console.log(`v32286: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
