// V3.1896 — adverbial times counts printed the nominative dual
// after a verb («تكرر 2 مرتان», «تعثر 2 مرتان», «زاره أهله
// 2 مرتان») while sibling object faces use the oblique dual
// («من 2 مواطنين»). Name adverbial times via
// timesObjectCountAr («2 مرتين»); predicate faces keep
// timesCountAr. Display only; no frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { sanitizeDailyBriefingsOnHydrate } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1896, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31896-times-object-dual-test.ts'"));

const line = { severity: 'high', textAr: 'المخبز واقف: لا دقيق.', action: { type: 'none' } };
const grouped = (n: number) => sanitizeDailyBriefingsOnHydrate([
  { day: 4, read: false, events: [], missing: Array.from({ length: n }, () => line), guidance: [] },
] as never)[0].missing;

const two = grouped(2);
ok('two repeats oblique dual',
  two[0]?.textAr === 'المخبز واقف: لا دقيق.\nتكرر 2 مرتين.', two[0]?.textAr);
ok('three repeats unchanged',
  grouped(3)[0]?.textAr.endsWith('\nتكرر 3 مرات.'), grouped(3)[0]?.textAr);
ok('eleven repeats unchanged',
  grouped(11)[0]?.textAr.endsWith('\nتكرر 11 مرة.'), grouped(11)[0]?.textAr);
ok('grouped lines under 12 words',
  [two].flat().every((l) => l.textAr.split('\n').every((p) => words(p) < 12)),
  JSON.stringify(two));

const countNoun = readFileSync('src/game/countNounAr.ts', 'utf8');
ok('object helper exists', countNoun.includes('timesObjectCountAr'));
ok('object dual is oblique', countNoun.includes("two: 'مرتين'"));

const adverbial: Array<[string, string[]]> = [
  ['src/game/advisor.ts', [
    'تكرر ${timesObjectCountAr(g.count)}.',
    'تعثر ${timesObjectCountAr(activeLoan.missedCount)}',
    'شراء تعاوني الشهر الماضي ${timesObjectCountAr(',
    'صيانة عدّة ناقصة الشهر الماضي ${timesObjectCountAr(',
  ]],
  ['src/game/absenceView.ts', [
    'وتسويات يومية ${timesObjectCountAr(absence.dailySettlements)}',
    'وشهرية ${timesObjectCountAr(absence.monthlySettlements)}',
  ]],
  ['src/game/health.ts', ['اتعالج في العيادة ${timesObjectCountAr(']],
  ['src/game/inheritance.ts', ['زاره أهله ${timesObjectCountAr(grave.visits)}']],
  ['src/game/materialChains.ts', [
    'خُدم ${timesObjectCountAr(',
    'صيانة غير ملباة الشهر الماضي ${timesObjectCountAr(',
  ]],
  ['src/components/PalaceOfficesOverlay.tsx', [
    'زاره أهله ${timesObjectCountAr(grave.visits)}',
  ]],
];
for (const [file, needles] of adverbial) {
  const src = readFileSync(file, 'utf8');
  for (const needle of needles) {
    ok(`${file} oblique: ${needle.slice(0, 24)}`, src.includes(needle), needle);
  }
  ok(`${file} no nominative times left`, !src.includes('${timesCountAr('), file);
}

// Predicate face keeps the nominative dual.
const alerts = readFileSync('src/game/buildingAlerts.ts', 'utf8');
ok('predicate attempts keep nominative',
  alerts.includes('محاولات البناء الفاشلة المسجلة ${timesCountAr(retries)}'));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31896 OK ${pass}/${pass}` : `v31896 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
