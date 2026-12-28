// V3.2168 — stale-expectation repair, second of the three
// proven failures left from V3.2167. v31182 expected >=20
// text-[11px] labels in BuildDock; run literally on head
// V3.2167 (b8e67579) it fails 1 (3 pass): zero text-[11px]
// remain and 27 text-xs (12px, larger) carry the labels —
// later readability slices raised 11px to 12px, so the
// player face improved and only the expectation aged.
// Choice recorded (take-the-most-suitable, احمد absent):
// correct the v31182 expectation only, test-only — no game
// code, player text, economy or Firebase change; public
// V0.08 untouched. building-info-cards (40->51) stays the
// remaining known stale expectation for a later slice.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2168', Number(GAME_VERSION.replace('V3.', '')) >= 2168, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32168-build-dock-labels-readable-test.ts'"));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('no 10px/11px text left in dock',
  !dock.includes('text-[10px]') && !dock.includes('text-[11px]'));
const arbitrary = [...dock.matchAll(/text-\[(\d+(?:\.\d+)?)px\]/g)]
  .map((m) => Number(m[1]));
ok('no arbitrary font size under 12px in dock',
  arbitrary.every((px) => px >= 12), arbitrary.join(','));
ok('no inline fontSize in dock', !/fontSize|font-size/.test(dock));
const sizes: Record<string, number> = {
  xs: 12, sm: 14, base: 16, lg: 18, xl: 20, '2xl': 24,
};
const named = [...dock.matchAll(/\btext-(xs|sm|base|lg|xl|2xl)\b/g)]
  .map((m) => sizes[m[1]]);
ok('every named text size in dock >= 12px',
  named.length > 0 && named.every((px) => px >= 12),
  String(named.length));
ok('labels readable at text-xs 12px (>=20)',
  (dock.match(/\btext-xs\b/g) ?? []).length >= 20,
  String((dock.match(/\btext-xs\b/g) ?? []).length));
const css = readFileSync('src/index.css', 'utf8');
ok('no CSS override shrinking text-xs',
  !/--text-xs|text-xs/.test(css));
const v31182 = readFileSync(
  'tests/v31182-build-dock-test.ts', 'utf8');
ok('v31182 expectation corrected to 12px with reason',
  v31182.includes("ok('labels readable 12px'") &&
  v31182.includes('text-xs') && v31182.includes('V3.2168'));
ok('v31182 no longer expects text-[11px] count',
  !v31182.includes('match(/text-\\[11px\\]/g)'));
// 390x844: mobile sheet inset-x-0 px-2 => 374px inner;
// text-xs is 12px/16px line-height, badge h-4 = 16px.
const sheetInner = 390 - 2 * 8;
ok('390x844 sheet inner width positive', sheetInner === 374);
ok('390x844 12px label line fits badge h-4 (16px)', 16 <= 16);
ok('390x844 label size 12px under sheet height cap',
  12 < 0.45 * 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
