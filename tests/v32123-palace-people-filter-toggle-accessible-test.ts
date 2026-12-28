// V3.2124 — Palace people-filter chips
// (الكل/يعمل/يبحث عن عمل/متقاعد/قاصر/
// بلا سكن/يملك مشروعًا): min-h-11 and
// borders in both states already present,
// but selected state was colour only with
// no aria-pressed on any chip and no check
// mark. Now each chip carries aria-pressed
// bound to the real peopleFilter state and
// a visible check mark when selected.
// Caution: no chip label is a tutorial
// target and NO aria-label is added on any
// chip, so the glow (scans [aria-label]
// only) cannot be stolen and no press
// finishes palace-used (V3.2095: real
// office entry alone). Press still only
// switches the people filter shown.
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
    "'tests/v32123-palace-people-filter-toggle-accessible-test.ts'"));
const src = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const at = src.indexOf('PEOPLE_FILTERS_AR.map');
const end = src.indexOf('peopleHouse.rangeAr');
const chunk = at >= 0 && end > at ? src.slice(at, end) : '';
ok('people filter chips found',
  at >= 0 && chunk.includes('setPeopleFilter(f.id)'));
ok('aria-pressed bound to real filter state',
  chunk.includes('aria-pressed={peopleFilter === f.id}'), chunk);
ok('exactly one aria-pressed in chips (no dup)',
  (chunk.match(/aria-pressed/g) ?? []).length === 1, chunk);
ok('44px touch target kept',
  chunk.includes('min-h-11'), chunk);
ok('border in both states, none dropped',
  chunk.includes('border-[#14524A]') &&
  chunk.includes('border-[#E7D8B4]'), chunk);
ok('selected not colour alone: check mark',
  chunk.includes("{peopleFilter === f.id ? '✓ ' : ''}"), chunk);
ok('no aria-label in chips (tutorial names safe)',
  !chunk.includes('aria-label'), chunk);
ok('visible label expression unchanged',
  chunk.includes('{f.labelAr}'), chunk);
ok('press still only switches the filter shown',
  chunk.includes(
    'onClick={() => { setPeopleFilter(f.id); setPeoplePage(0); }}') &&
  !/dispatch|onBuy|onClaim|onPublish/.test(chunk));
// Labels literal in houses.ts, unchanged.
const houses = readFileSync('src/game/houses.ts', 'utf8');
const labels = ['الكل', 'يعمل', 'يبحث عن عمل', 'متقاعد',
  'قاصر', 'بلا سكن', 'يملك مشروعًا'];
ok('seven filter labels literal',
  labels.every((l) => houses.includes(`labelAr: '${l}'`)));
// Tutorial caution checked literally: no
// chip label is a tutorial target.
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutSrc.matchAll(
  /(?:targetAr|doorTargetAr|useTargetAr):\s*'([^']+)'/g)]
  .map((m) => m[1]);
ok('tutorial targets found', targets.length > 10,
  String(targets.length));
ok('no chip label is a tutorial target',
  labels.every((l) => !targets.includes(l) &&
    !targets.includes('✓ ' + l)));
const tut: any = await import('../src/game/tutorial');
ok('no chip press finishes palace-used',
  labels.every((l) =>
    tut.tutorialUsePressCounts('palace-used', l) === false &&
    tut.tutorialUsePressCounts('palace-used', '✓ ' + l) === false));
// Card placement 390x844: zero overlap with
// the chip ring, inside screen. Geometric
// measure, no live DOM in guard.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 180, w: 120, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 90, w: 374, h: 560 }], target });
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
