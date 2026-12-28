// V3.2140 — Goals chip door:
// The «أهداف اليوم» chip toggles
// the goals panel with no
// aria-expanded and no
// aria-controls, and the panel
// section has no id — a screen
// reader heard the name but never
// whether the panel is open;
// isOpen only rotated the arrow.
// The name stays literally
// «أهداف اليوم»: it is the fixed
// tutorial glow target
// (objectives step), so
// attributes only, no rename.
// isOpen is App-owned single
// source (objectivesOpen), the
// same value that renders the
// panel, so aria-expanded={isOpen}
// cannot lie. Mirror of the
// search/category doors
// (V3.2137/V3.2136): expanded +
// controls.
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
    "'tests/v32138-goals-chip-expanded-test.ts'"));
const obj = readFileSync(
  'src/components/Objectives.tsx', 'utf8');
// The chip door block, found by its
// real toggle press + name.
const at = obj.indexOf('aria-label="أهداف اليوم"');
const door = at >= 0
  ? obj.slice(Math.max(0, at - 80), at + 320) : '';
ok('goals chip door found',
  at >= 0 &&
  obj.indexOf('aria-label="أهداف اليوم"', at + 1) === -1 &&
  door.includes('onClick={onToggle}'),
  door);
ok('aria-expanded bound to real open state',
  door.includes('aria-expanded={isOpen}'), door);
ok('aria-controls names its panel',
  door.includes('aria-controls="goals-panel"') &&
  (obj.match(/id="goals-panel"/g) || []).length === 1 &&
  obj.includes('data-ui="goals-panel"'),
  door);
ok('door name stays the glow target itself',
  door.includes('aria-label="أهداف اليوم"') &&
  obj.includes('<span>أهداف اليوم</span>'),
  door);
// Disclosure, not a toggle button:
// search/category-door precedent,
// no aria-pressed on the chip.
ok('no aria-pressed on goals chip',
  !door.includes('aria-pressed'), door);
ok('touch target preserved',
  door.includes('min-h-11'), door);
// One honest state: App owns
// objectivesOpen, panel renders on
// the same isOpen the chip exposes.
const app = readFileSync('src/App.tsx', 'utf8');
ok('objectivesOpen single source renders panel',
  app.includes('const [objectivesOpen, setObjectivesOpen]') &&
  app.includes('isOpen={objectivesOpen}') &&
  obj.includes('const card = isOpen ? ('));
// Tutorial caution: the name is the
// fixed glow target, unchanged
// literally above; opening latches
// objectives-opened in App, and no
// generic press finishes
// objectives-used (real filter
// switch or claim only).
ok('objectives-opened latch unchanged',
  app.includes("[objectivesOpen, 'objectives-opened']"));
const tut: any = await import('../src/game/tutorial');
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
ok('tutorial target is the door name',
  tutSrc.includes("targetAr: 'أهداف اليوم'"));
ok('no generic press finishes objectives-used',
  tut.tutorialUsePressCounts('objectives-used', 'أهداف اليوم') === false);
ok('real filter switch finishes objectives-used',
  tut.tutorialObjectivesUseCounts('done', 'all') === true &&
  tut.tutorialObjectivesUseCounts('all', 'all') === false);
// Card placement 390x844 zero overlap:
// chip sits in the top-left chip row.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 12, y: 12, w: 220, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 0, y: 0, w: 390, h: 64 }], target });
ok('390x844 zero overlap card chip ring',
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
