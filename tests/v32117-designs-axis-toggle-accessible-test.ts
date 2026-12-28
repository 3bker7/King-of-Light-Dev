// V3.2117 — designs-store axis buttons:
// min-h-11 present, but selected state was
// colour only with no aria-pressed, no check
// mark, and no border in either branch. Now
// each carries aria-pressed bound to the real
// axis, border in both states, and a visible
// check mark when selected. Labels stay as-is
// (search-indexed by face name).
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
    "'tests/v32117-designs-axis-toggle-accessible-test.ts'"));
const store = readFileSync(
  'src/components/DesignsStoreOverlay.tsx', 'utf8');
const at = store.indexOf("setAxis('package')");
const chunk = at >= 0 ? store.slice(Math.max(0, at - 300), at + 1200) : '';
ok('designs axis buttons found',
  at >= 0 && chunk.includes("setAxis('building')"));
ok('aria-pressed bound to real axis, both buttons',
  chunk.includes("aria-pressed={axis === 'package'}") &&
  chunk.includes("aria-pressed={axis === 'building'}"), chunk);
ok('44px touch target kept', chunk.includes('min-h-11'), chunk);
ok('border in both states, none dropped',
  chunk.includes('border border-[#14524A]') &&
  chunk.includes('border border-[#DFC996]'), chunk);
ok('selected not colour alone: check mark',
  chunk.includes("axis === 'package' ? '✓ ' : ''") &&
  chunk.includes("axis === 'building' ? '✓ ' : ''"), chunk);
ok('labels unchanged (search-indexed)',
  chunk.includes('حسب الحضارة') &&
  chunk.includes('حسب المبنى'), chunk);
ok('press still only switches the axis',
  chunk.includes("setAxis('package')") &&
  chunk.includes("setAxis('building')") &&
  !/onBuy|onActivate|onTake/.test(chunk));
// No tutorial ring stolen: buttons carry no
// aria-label and no tutorial target is part
// of either axis label.
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutSrc.matchAll(
  /(?:targetAr|doorTargetAr|useTargetAr):\s*'([^']+)'/g)]
  .map((m) => m[1]);
ok('tutorial targets found', targets.length > 10,
  String(targets.length));
ok('no tutorial target inside axis labels',
  targets.every((t) =>
    !'حسب الحضارة'.includes(t) &&
    !'حسب المبنى'.includes(t)));
// Card placement 390x844: zero overlap with the
// designs panel obstacle, inside screen. Geometric.
const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 300, w: 170, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 120, w: 374, h: 500 }], target });
ok('390x844 zero overlap card axis ring',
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
