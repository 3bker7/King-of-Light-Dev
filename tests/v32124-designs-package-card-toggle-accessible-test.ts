// V3.2124 — Designs-store package cards
// (civilization packages): borders in both
// states already present, but selected
// state was colour/border/shadow only with
// no aria-pressed on any card and no check
// mark. Now each card carries aria-pressed
// bound to the real isSelected state and
// a visible check mark when selected.
// Caution: aria-label «اضغط حزمة …» stays
// literal — it is the diamond step glow
// target (useTargetAr «اضغط حزمة»), and
// no press finishes diamond-used except
// the real package choice (V3.2094).
// Press still only chooses the package.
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
    "'tests/v32124-designs-package-card-toggle-accessible-test.ts'"));
const src = readFileSync(
  'src/components/DesignsStoreOverlay.tsx', 'utf8');
const at = src.indexOf('PACKAGE_IDS.map');
const end = src.indexOf('Package actions');
const chunk = at >= 0 && end > at ? src.slice(at, end) : '';
ok('package cards found',
  at >= 0 && chunk.includes('setSelectedPackageId(pkgId)'));
ok('aria-pressed bound to real selected state',
  chunk.includes('aria-pressed={isSelected}'), chunk);
ok('exactly one aria-pressed in cards (no dup)',
  (chunk.match(/aria-pressed/g) ?? []).length === 1, chunk);
ok('border in both states, none dropped',
  chunk.includes('border-[#C9962E]') &&
  chunk.includes('border-[#E3D3AC]'), chunk);
ok('selected not colour alone: check mark',
  chunk.includes("{isSelected ? '✓ ' : ''}"), chunk);
ok('glow aria-label literal kept',
  chunk.includes('aria-label={`اضغط حزمة ${pkg.nameAr}`}'), chunk);
ok('exactly one aria-label in cards (no dup)',
  (chunk.match(/aria-label/g) ?? []).length === 1, chunk);
ok('visible name expression unchanged',
  chunk.includes('{pkg.nameAr}'), chunk);
ok('press still only chooses the package',
  chunk.includes('onSelectPackage?.(pkgId)') &&
  !/onClaimPackage|onApplyPackage|dispatch/.test(chunk));
// Tutorial caution checked literally: the
// card aria-label carries the glow target.
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
ok('diamond use target is اضغط حزمة',
  tutSrc.includes("useTargetAr: 'اضغط حزمة'"));
const tut: any = await import('../src/game/tutorial');
ok('no generic press finishes diamond-used',
  tut.tutorialUsePressCounts('diamond-used', 'اضغط حزمة الفرعونية') === false &&
  tut.tutorialUsePressCounts('diamond-used', 'حسب الحضارة') === false);
// Card placement 390x844: zero overlap with
// the package-card ring, inside screen.
// Geometric measure, no live DOM in guard.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 300, w: 342, h: 72 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 90, w: 374, h: 640 }], target });
ok('390x844 zero overlap card package ring',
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
