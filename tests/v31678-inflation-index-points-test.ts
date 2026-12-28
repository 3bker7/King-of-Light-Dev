// V3.1678 — the inflation / living-basket index printed bare on every
// player face («الغلاء: 110», «سلة المعيشة 130», «تكلفة المعيشة: 110»)
// while neighbouring gauges name «نقطة» / «٪». The index is points
// (base 100, can pass it), so name «نقطة» everywhere. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createWageIndexState, sanitizeWageIndexState } from '../src/game/wageIndex';
import { buildLocalFromWorldLines } from '../src/net/worldNewsletter';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;
const allShort = (text: string) =>
  text.split('\n').every((l) => words(l) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1678, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31678-inflation-index-points-test.ts'"));

// World-vs-local inflation line names points for index and difference.
const lines = buildLocalFromWorldLines(
  { prices: {}, previousPrices: {}, inflationIndex: 130 } as never, 110);
ok('world inflation names points',
  lines.some((l) => l.includes('الغلاء العالمي 130 نقطة')
    && l.includes('أعلى من غلاء مملكتك بـ20 نقطة')),
  lines.join(' | '));
ok('world lines under 12 words', lines.every((l) => words(l) < 12),
  lines.join(' | '));

// Wage-index reason names basket points (fresh + rebuilt old save).
ok('fresh wage reason names points',
  createWageIndexState().reasonAr.includes('سلة المعيشة عند 100 نقطة'),
  createWageIndexState().reasonAr.replace(/\n/g, ' | '));
const rebuilt = sanitizeWageIndexState({
  basketHistory: [], lastBasket: 130, targetFloorGold: 5,
  lastAdjustmentMonth: 0,
  reasonAr: 'سطر قديم طويل '.repeat(4),
});
ok('rebuilt wage reason names points',
  rebuilt.reasonAr.includes('سلة المعيشة 130 نقطة') && allShort(rebuilt.reasonAr),
  rebuilt.reasonAr.replace(/\n/g, ' | '));

const oldShort = sanitizeWageIndexState({
  basketHistory: [], lastBasket: 130, targetFloorGold: 5,
  lastAdjustmentMonth: 0,
  reasonAr: 'سلة المعيشة 130\nالحد الأدنى 5 ذهب',
});
ok('old short wage reason gains unit',
  oldShort.reasonAr.includes('سلة المعيشة 130 نقطة'),
  oldShort.reasonAr.replace(/\n/g, ' | '));

// Every other player face names points; no bare twin remains.
const faces: Array<[string, string, string[]]> = [
  ['bourse badge + living cost', 'src/components/BoursePanel.tsx',
    ['الغلاء: {pointsCountAr(state.inflationIndex)}',
     'تكلفة المعيشة: {pointsCountAr(gauges.basketIndex)}',
     'تكلفة المعيشة الطبيعية من 85 إلى 125 نقطة']],
  ['inspector badge', 'src/components/Inspector.tsx',
    ['<span>{pointsCountAr(state.inflationIndex)}</span>']],
  ['bourse how-to', 'src/game/bourseView.ts',
    ['الغلاء دلوقتي ${pointsCountAr(state.inflationIndex)}.']],
  ['advisor inflation', 'src/game/advisor.ts',
    ['الغلاء ${pointsCountAr(input.inflationIndex)} — الأسعار تلتهم المرتبات']],
  ['treasury warning', 'src/game/gameState.ts',
    ['الغلاء مرتفع (${pointsCountAr(nextInflationIndex)})']],
  ['mizan detectors', 'src/game/mizanDetectors.ts',
    ['سلة المعيشة ${pointsCountAr(Math.round(last.basketIndex))} فوق',
     'سلة المعيشة ${pointsCountAr(Math.round(last.basketIndex))} تحت']],
  ['world newsletter', 'src/net/worldNewsletter.ts',
    ['الغلاء العالمي اليوم: ${pointsCountAr(Math.round(']],
  ['wage index lines', 'src/game/wageIndex.ts',
    ['سلة المعيشة ${pointsCountAr(basket)}',
     'متوسط 3 شهور ${pointsCountAr(Math.round(smoothed))}']],
];
for (const [name, path, needles] of faces) {
  const src = readFileSync(path, 'utf8');
  ok(name, needles.every((n) => src.includes(n)), path);
}
const newsletter = readFileSync('src/net/worldNewsletter.ts', 'utf8');
ok('newsletter today line names points',
  /الغلاء العالمي اليوم: \$\{pointsCountAr\(Math\.round\([\s\S]{0,80}\)\)\}\./.test(newsletter),
  'bare today line');

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31678 OK ${pass}/${pass}` : `v31678 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
