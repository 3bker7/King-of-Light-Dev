// V3.2140 — Tutorial options ⋯:
// The «خيارات التعليم» button
// toggles showMore, revealing
// restart / skip-all, with no
// aria-expanded and no
// aria-controls — a screen
// reader heard the name but
// never whether the options
// are open. showMore is the
// single source (:91) that
// renders the pair, so
// aria-expanded={showMore}
// cannot lie. The revealed
// pair is two sibling buttons
// in the flex row, not a
// container: a wrapper would
// merge two flex items into
// one and break per-button
// wrap/gap on phone. Choice
// recorded: aria-expanded
// alone, the code precedent
// where no single container
// exists (TopBar/Inspector);
// controls only where a real
// panel container exists
// (provinces/goals/search/
// category doors V3.2139-36).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2801',
  Number(GAME_VERSION.replace('V3.', '')) >= 2801, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32140-tutorial-options-expanded-test.ts'"));
const ov = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
const at = ov.indexOf('aria-label="خيارات التعليم"');
const door = at >= 0
  ? ov.slice(Math.max(0, at - 200), at + 400) : '';
ok('options button found once',
  at >= 0 &&
  ov.indexOf('aria-label="خيارات التعليم"', at + 1) === -1 &&
  door.includes('setShowMore(!showMore)'),
  door);
ok('aria-expanded bound to real open state',
  door.includes('aria-expanded={showMore}'), door);
ok('no wrapper, pair stays flex siblings',
  !ov.includes('tutorial-more-options') &&
  !door.includes('aria-controls') &&
  ov.indexOf('onClick={restart}') <
    ov.indexOf('onClick={skipAll}'));
ok('no aria-pressed on options button',
  !door.includes('aria-pressed'), door);
ok('touch target preserved',
  door.includes('min-h-11') && door.includes('w-11'), door);
// One honest state: showMore is
// declared once and gates both
// revealed buttons.
ok('showMore single source gates pair',
  (ov.match(/useState\(false\)/g) || []).length >= 1 &&
  ov.includes('const [showMore, setShowMore]') &&
  (ov.match(/\{showMore && !compact && !jitStepId && !replay && \(/g) || []).length === 2);
// Tutorial caution: the name is
// not a glow target, and no
// generic press finishes any
// -used flag from this button.
const tut: any = await import('../src/game/tutorial');
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
ok('options name is no glow target',
  !tutSrc.includes('خيارات التعليم'));
ok('no generic press finishes a used flag',
  tut.tutorialUsePressCounts('build-used', 'خيارات التعليم') === false &&
  tut.tutorialUsePressCounts('advisor-used', 'خيارات التعليم') === false);
// Card placement 390x844 zero
// overlap: card vs its own
// options button ring.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 12, y: 12, w: 44, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 170 },
  obstacles: [{ x: 0, y: 0, w: 390, h: 64 }], target });
ok('390x844 zero overlap card options ring',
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
