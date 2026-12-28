// V3.2118 — designs-store building rail:
// min-h-11 present, but selected state was
// colour only with no aria-pressed, no check
// mark, and no border in either branch. Now
// each chip carries aria-pressed bound to the
// real selectedThemeId, border in both states,
// and a visible check mark when selected.
// Labels are building names incl. tutorial
// targets (قصر الحاكم), so NO aria-label is
// added carrying those names — the visible
// label expression stays exactly as-is, so no
// tutorial glow is stolen and no false
// completion is created. Press still only
// switches which building's designs show.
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
    "'tests/v32118-designs-building-rail-toggle-accessible-test.ts'"));
const store = readFileSync(
  'src/components/DesignsStoreOverlay.tsx', 'utf8');
const at = store.indexOf('buildingsWithDesigns.map');
const chunk = at >= 0 ? store.slice(at, at + 900) : '';
ok('building rail found',
  at >= 0 && chunk.includes('setSelectedThemeId(themeId)'));
ok('aria-pressed bound to real selectedThemeId',
  chunk.includes('aria-pressed={selectedThemeId === themeId}'), chunk);
ok('exactly one aria-pressed in rail (no dup)',
  (chunk.match(/aria-pressed/g) ?? []).length === 1, chunk);
ok('44px touch target kept', chunk.includes('min-h-11'), chunk);
ok('border in both states, none dropped',
  chunk.includes('border border-[#14524A]') &&
  chunk.includes('border border-[#DFC996]'), chunk);
ok('selected not colour alone: check mark',
  chunk.includes("selectedThemeId === themeId ? '✓ ' : ''"), chunk);
ok('no aria-label in rail (tutorial names safe)',
  !chunk.includes('aria-label'), chunk);
ok('label expression unchanged',
  chunk.includes('{STRINGS.themes[themeId].name}'), chunk);
ok('press still only switches the building shown',
  chunk.includes('onClick={() => setSelectedThemeId(themeId)}') &&
  !/onBuy|onActivate|onTake|onClaim|onApply|onSetBuildingVariant/.test(chunk));
// Tutorial intersection is real: قصر الحاكم is a
// door target and a rail label, which is exactly
// why no aria-label may carry building names.
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutSrc.matchAll(
  /(?:targetAr|doorTargetAr|useTargetAr):\s*'([^']+)'/g)]
  .map((m) => m[1]);
ok('tutorial targets found', targets.length > 10,
  String(targets.length));
ok('قصر الحاكم is a real tutorial target',
  targets.includes('قصر الحاكم'));
// Card placement 390x844: zero overlap with the
// building-rail chip ring, inside screen.
// Geometric measure, no live DOM in guard.
const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 360, w: 110, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 120, w: 374, h: 500 }], target });
ok('390x844 zero overlap card rail ring',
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
