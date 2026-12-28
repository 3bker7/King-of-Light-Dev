// V3.2122 — Market tabs السوق/عروضي/مستحقاتي:
// min-h-11 present, but selected state was
// colour only with no aria-pressed or
// aria-selected on any tab, no check mark,
// and no border in either branch. Now each
// tab carries aria-pressed bound to the real
// tab state, border in both states, and a
// visible check mark when selected. Caution:
// tutorial door target is «السوق العالمي»
// and use target «اضغط عرض» — neither is a
// tab label, and NO aria-label is added on
// any tab, so the glow (scans [aria-label]
// only) cannot be stolen and no press
// finishes market-used (V3.2089: selecting
// a real existing offer alone). Press still
// only switches the tab shown.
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
    "'tests/v32122-market-tabs-toggle-accessible-test.ts'"));
const mkt = readFileSync(
  'src/components/MarketOverlay.tsx', 'utf8');
const at = mkt.indexOf("setTab('market')");
const end = mkt.indexOf('{/* Body */}');
const chunk = at >= 0 && end > at ? mkt.slice(at - 200, end) : '';
ok('market tabs found',
  at >= 0 && chunk.includes("setTab('my_listings')") &&
  chunk.includes("setTab('claims')"));
ok('aria-pressed bound to real tab market',
  chunk.includes("aria-pressed={tab === 'market'}"), chunk);
ok('aria-pressed bound to real tab my_listings',
  chunk.includes("aria-pressed={tab === 'my_listings'}"), chunk);
ok('aria-pressed bound to real tab claims',
  chunk.includes("aria-pressed={tab === 'claims'}"), chunk);
ok('exactly three aria-pressed in tabs (no dup)',
  (chunk.match(/aria-pressed/g) ?? []).length === 3, chunk);
ok('44px touch target kept',
  (chunk.match(/min-h-11/g) ?? []).length >= 3, chunk);
ok('border in both states, none dropped',
  chunk.includes('border border-[#14524A]') &&
  chunk.includes('border border-[#DFC996]'), chunk);
ok('selected not colour alone: check mark market',
  chunk.includes("{tab === 'market' ? '✓ ' : ''}"), chunk);
ok('selected not colour alone: check mark my_listings',
  chunk.includes("{tab === 'my_listings' ? '✓ ' : ''}"), chunk);
ok('selected not colour alone: check mark claims',
  chunk.includes("{tab === 'claims' ? '✓ ' : ''}"), chunk);
ok('no aria-label in tabs (tutorial names safe)',
  !chunk.includes('aria-label'), chunk);
ok('visible labels unchanged',
  chunk.includes('<span>السوق</span>') &&
  chunk.includes('<span>عروضي</span>') &&
  chunk.includes('<span>مستحقاتي</span>'), chunk);
ok('press still only switches the tab shown',
  chunk.includes("onClick={() => setTab('market')}") &&
  chunk.includes("onClick={() => setTab('my_listings')}") &&
  chunk.includes("onClick={() => setTab('claims')}") &&
  !/onBuy|onClaim|dispatch|onPublish/.test(chunk));
// Tutorial caution checked literally: door
// target «السوق العالمي» and use target
// «اضغط عرض» are real targets, neither
// equals a tab label, and the fix adds no
// aria-label (above).
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutSrc.matchAll(
  /(?:targetAr|doorTargetAr|useTargetAr):\s*'([^']+)'/g)]
  .map((m) => m[1]);
ok('tutorial targets found', targets.length > 10,
  String(targets.length));
ok('market door target is السوق العالمي',
  targets.includes('السوق العالمي'));
ok('market use target is اضغط عرض',
  targets.includes('اضغط عرض'));
ok('no tab label is a tutorial target',
  !targets.includes('السوق') &&
  !targets.includes('عروضي') &&
  !targets.includes('مستحقاتي'));
// No press finishes market-used (V3.2089 law):
// selecting a real existing offer alone
// latches it.
const tut: any = await import('../src/game/tutorial');
ok('no tab press finishes market-used',
  tut.tutorialUsePressCounts('market-used', 'السوق') === false &&
  tut.tutorialUsePressCounts('market-used', '✓ السوق') === false &&
  tut.tutorialUsePressCounts('market-used', 'عروضي') === false &&
  tut.tutorialUsePressCounts('market-used', 'مستحقاتي') === false);
// Card placement 390x844: zero overlap with
// the market-tab ring, inside screen.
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
