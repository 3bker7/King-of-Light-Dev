// V3.2119 — palace office tabs:
// min-h-11 present, but selected state was
// colour only with no aria-pressed anywhere
// in the file, no check mark, and no border
// in either branch. Now each tab carries
// aria-pressed bound to the real isActive,
// border in both states, and a visible check
// mark when selected. Tab labels intersect
// no tutorial target (checked below), and
// still NO aria-label is added — the visible
// label stays the accessible name, so no
// tutorial glow can be stolen and no false
// completion created (palace-used latches
// only on real office entry in App, V3.2095).
// Press still only switches the office shown.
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
    "'tests/v32119-palace-office-tabs-toggle-accessible-test.ts'"));
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const at = palace.indexOf('tabs.map');
const chunk = at >= 0 ? palace.slice(at, at + 900) : '';
ok('office tabs found',
  at >= 0 && chunk.includes('onChangeTab(tab.id)'));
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
ok('press still only switches the office shown',
  chunk.includes('onClick={() => onChangeTab(tab.id)}') &&
  !/onBuy|onActivate|onTake|onClaim|onApply|dispatch/.test(chunk));
// Tutorial intersection checked literally: the
// nine tab labels contain no tutorial target
// and no target contains a label, so even the
// visible names cannot steal a glow; the
// palace use beat target is «افتح مكتب».
const labels = ['العمل', 'الإسكان', 'الزواج', 'الشرطة',
  'مكتب السفر', 'سجل المواطنين', 'السجل الأبدي',
  'سجل الأنصبة', 'ممتلكاتي'];
ok('nine tab labels present in file',
  labels.every((l) => palace.includes(`label: '${l}'`)));
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutSrc.matchAll(
  /(?:targetAr|doorTargetAr|useTargetAr):\s*'([^']+)'/g)]
  .map((m) => m[1]);
ok('tutorial targets found', targets.length > 10,
  String(targets.length));
ok('palace use target is افتح مكتب',
  targets.includes('افتح مكتب'));
ok('no tab label intersects a tutorial target',
  labels.every((l) => targets.every(
    (t) => !l.includes(t) && !t.includes(l))),
  JSON.stringify(targets));
// No press finishes palace-used (V3.2095 law):
// real office entry in App latches it alone.
const tut: any = await import('../src/game/tutorial');
ok('no tab press finishes palace-used',
  labels.every((l) =>
    tut.tutorialUsePressCounts('palace-used', l) === false));
// Card placement 390x844: zero overlap with the
// office-tab ring, inside screen.
// Geometric measure, no live DOM in guard.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 180, w: 110, h: 44 };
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
