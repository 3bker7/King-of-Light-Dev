// V3.2121 — advisor tabs:
// min-h-11 present, but selected state was
// colour only with no aria-pressed anywhere
// in the file, no check mark, and no border
// in either branch. Now each tab carries
// aria-pressed bound to the real isActive,
// border in both states, and a visible check
// mark when selected. Tab labels intersect
// no tutorial target (checked below), and
// still NO aria-label is added in the tabs —
// the visible label stays the accessible
// name, so no tutorial glow can be stolen
// and no false completion created
// (advisor-used latches only on the real
// first-step button report, V3.2098).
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
    "'tests/v32120-advisor-tabs-toggle-accessible-test.ts'"));
const advisor = readFileSync(
  'src/components/AdvisorOverlay.tsx', 'utf8');
const at = advisor.indexOf('tabs.map');
const chunk = at >= 0 ? advisor.slice(at, at + 1100) : '';
ok('advisor tabs found',
  at >= 0 && chunk.includes('setActiveTab(tab.id)'));
ok('aria-pressed bound to real isActive',
  chunk.includes('aria-pressed={isActive}'), chunk);
ok('exactly one aria-pressed in tabs (no dup)',
  (chunk.match(/aria-pressed/g) ?? []).length === 1, chunk);
ok('44px touch target kept', chunk.includes('min-h-11'), chunk);
ok('border in both states, none dropped',
  chunk.includes('border border-[#14524A]') &&
  chunk.includes('border border-[#DFC996]'), chunk);
ok('selected not colour alone: check mark',
  chunk.includes("{isActive ? '✓ ' : ''}"), chunk);
ok('no aria-label in tabs (tutorial names safe)',
  !chunk.includes('aria-label'), chunk);
ok('label expression unchanged',
  chunk.includes('{tab.label}'), chunk);
ok('press still only switches the tab shown',
  chunk.includes('onClick={() => setActiveTab(tab.id)}') &&
  !/onExecuteAction|onBuy|onClaim|onApply|dispatch/.test(chunk));
// Tutorial intersection checked literally: the
// four tab labels contain no tutorial target
// and no target contains a label; the advisor
// use target is «اضغط خطوة المستشار».
const labels = ['تقرير اليوم', 'موجز المملكة',
  'البريد والبرقيات', 'سجل القرارات'];
ok('four tab labels present in file',
  labels.every((l) => advisor.includes(`label: '${l}'`)));
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutSrc.matchAll(
  /(?:targetAr|doorTargetAr|useTargetAr):\s*'([^']+)'/g)]
  .map((m) => m[1]);
ok('tutorial targets found', targets.length > 10,
  String(targets.length));
ok('advisor use target is اضغط خطوة المستشار',
  targets.includes('اضغط خطوة المستشار'));
ok('no tab label intersects a tutorial target',
  labels.every((l) => targets.every(
    (t) => !l.includes(t) && !t.includes(l))),
  JSON.stringify(targets));
// No press finishes advisor-used (V3.2098 law):
// the real first-step report latches it alone.
const tut: any = await import('../src/game/tutorial');
ok('no tab press finishes advisor-used',
  labels.every((l) =>
    tut.tutorialUsePressCounts('advisor-used', l) === false));
// Card placement 390x844: zero overlap with the
// advisor-tab ring, inside screen.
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
