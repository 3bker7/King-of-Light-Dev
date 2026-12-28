// V3.2121 — Inspector tabs المملكة/البورصة:
// min-h-11 present, but selected state was
// colour only with no aria-pressed or
// aria-selected on either tab, no check
// mark, and no border in either branch.
// Now each tab carries aria-pressed bound
// to the real activeTab, border in both
// states, and a visible check mark when
// selected. Caution: «البورصة» IS a real
// tutorial targetAr, so NO aria-label is
// added on either tab — the glow scans
// [aria-label] only, the visible label
// stays the accessible name, no ring can
// be stolen, and no press finishes
// bourse-used (V3.2088: resource choice
// in the open bourse modal alone).
// Press still only switches the tab shown.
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
    "'tests/v32121-inspector-tabs-toggle-accessible-test.ts'"));
const insp = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
const at = insp.indexOf("onChangeTab('info')");
const chunk = at >= 0 ? insp.slice(at - 400, at + 1100) : '';
ok('inspector tabs found',
  at >= 0 && chunk.includes("onChangeTab('bourse')"));
ok('aria-pressed bound to real activeTab info',
  chunk.includes("aria-pressed={activeTab === 'info'}"), chunk);
ok('aria-pressed bound to real activeTab bourse',
  chunk.includes("aria-pressed={activeTab === 'bourse'}"), chunk);
ok('exactly two aria-pressed in tabs (no dup)',
  (chunk.match(/aria-pressed/g) ?? []).length === 2, chunk);
ok('44px touch target kept',
  (chunk.match(/min-h-11/g) ?? []).length >= 2, chunk);
ok('border in both states, none dropped',
  chunk.includes('border border-[#14524A]') &&
  chunk.includes('border border-[#DFC996]'), chunk);
ok('selected not colour alone: check mark info',
  chunk.includes("{activeTab === 'info' ? '✓ ' : ''}"), chunk);
ok('selected not colour alone: check mark bourse',
  chunk.includes("{activeTab === 'bourse' ? '✓ ' : ''}"), chunk);
ok('no aria-label in tabs (tutorial names safe)',
  !chunk.includes('aria-label'), chunk);
ok('label expressions unchanged',
  chunk.includes('{STRINGS.inspector.tabInfo}') &&
  chunk.includes('{STRINGS.inspector.tabBourse}'), chunk);
ok('press still only switches the tab shown',
  chunk.includes("onClick={() => onChangeTab('info')}") &&
  chunk.includes("onClick={() => onChangeTab('bourse')}") &&
  !/onTrade|onBuy|onClaim|dispatch/.test(chunk));
// Tutorial caution checked literally:
// «البورصة» is a real targetAr, so the fix
// must add no aria-label (above) and the
// visible labels stay the strings values.
const strings = readFileSync('src/game/strings.ts', 'utf8');
ok('tab labels are المملكة and البورصة',
  strings.includes("tabInfo: 'المملكة'") &&
  strings.includes("tabBourse: 'البورصة'"));
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutSrc.matchAll(
  /(?:targetAr|doorTargetAr|useTargetAr):\s*'([^']+)'/g)]
  .map((m) => m[1]);
ok('tutorial targets found', targets.length > 10,
  String(targets.length));
ok('البورصة is a real tutorial target (caution real)',
  targets.includes('البورصة'));
ok('bourse use target is اختر مورد',
  targets.includes('اختر مورد'));
// No press finishes bourse-used (V3.2088 law):
// choosing a traded resource alone latches it.
const tut: any = await import('../src/game/tutorial');
ok('no tab press finishes bourse-used',
  tut.tutorialUsePressCounts('bourse-used', 'البورصة') === false &&
  tut.tutorialUsePressCounts('bourse-used', '✓ البورصة') === false &&
  tut.tutorialUsePressCounts('bourse-used', 'المملكة') === false);
// Card placement 390x844: zero overlap with the
// inspector-tab ring, inside screen.
// Geometric measure, no live DOM in guard.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 180, w: 120, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 90, w: 374, h: 560 }], target });
ok('390x844 zero overlap card tab ring',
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
