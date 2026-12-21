// V3.1691 — absence faces printed the 11-99 counted form for
// every count: «3 مواطنًا», «5 وحدة», «3 مرة», «تسوية 5 يوم»,
// «زادت 4 نقطة», «5 نسمة», while Arabic 3-10 takes the plural
// («3 مواطنين», «5 وحدات», «3 مرات», «5 أيام», «4 نقاط»,
// «5 نسمات») via the V3.1689 countedNounAr helper. 1, 2 and
// 11+ keep their correct forms. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  absenceTimeShieldSettlementView, awaySummaryView,
} from '../src/game/absenceView';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { AwayReportData } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1691, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31691-absence-counted-noun-test.ts'"));

const src = readFileSync('src/game/absenceView.ts', 'utf8');
ok('no fixed counted form left',
  !/\}\s*(مواطنًا|وحدة|مرة|يوم|نقطة|نسمة)(?![\p{L}])/u.test(src));

const report = (over: Record<string, unknown> = {}) => ({
  elapsedSeconds: 5 * 3600, daysElapsed: 5, wasCapped: false,
  goldEarnedByShops: 0, resourcesProduced: { bread: 5 },
  populationDelta: 0, biggestPriceMove: null, payrollPaid: 0,
  arrearsAdded: 0, births: 0, cvsFiled: 0, marriages: 0,
  housingGranted: 0, faxesSent: 0,
  absence: {
    clockTrust: 'trusted', trusted: true, declarationAr: '',
    limitsAr: '', rawElapsedSeconds: 5 * 3600,
    productionSeconds: 5 * 3600,
    dailySettlements: 3, monthlySettlements: 4,
    dailyWagePaidSilver: 0, chainTradeQty: 5,
    shieldedDefections: 3, shieldFloor: 5, shieldUntilDay: 9,
    goldDelta: 0, silverDelta: 0, reputationDelta: 4,
    ...over,
  },
} as AwayReportData);

const summary = awaySummaryView(report()).linesAr.join('\n');
ok('summary shielded 3 plural', summary.includes('3 مواطنين كانوا هيمشوا وفضلوا'), summary);
ok('summary produced 5 plural',
  summary.includes('إنتاج مملكتك وانت غايب: 5 وحدات'), summary);
ok('summary reputation 4 plural',
  summary.includes('سمعة المملكة زادت 4 نقاط'), summary);

const detailView = absenceTimeShieldSettlementView(report());
const detail = detailView.linesAr.join('\n');
ok('settlement days 5 plural',
  detailView.kingdomDaysAr.includes('تسوية 5 أيام مملكة كاملة'),
  detailView.kingdomDaysAr);
ok('daily settlements 3 plural',
  detail.includes('تسويات يومية 3 مرات'), detail);
ok('monthly settlements 4 plural', detail.includes('وشهرية 4 مرات'), detail);
ok('chain trades 5 plural', detail.includes('صفقات سلاسل 5 وحدات'), detail);
ok('shield departures 3 plural',
  detail.includes('الدرع منع مغادرة 3 مواطنين'), detail);
ok('detail reputation 4 plural', detail.includes('السمعة +4 نقاط'), detail);
ok('shield floor 5 plural', detail.includes('5 نسمات لحد يوم المملكة'), detail);

// 11+ keeps the accusative singular; 2 keeps the dual.
const big = absenceTimeShieldSettlementView(report({
  dailySettlements: 11, monthlySettlements: 2, chainTradeQty: 11,
  shieldedDefections: 11, reputationDelta: 11,
})).linesAr.join('\n');
ok('daily settlements 11 singular',
  big.includes('تسويات يومية 11 مرة'), big);
ok('monthly settlements 2 dual', big.includes('وشهرية مرتين'), big);
ok('chain trades 11 singular', big.includes('صفقات سلاسل 11 وحدة'), big);
ok('shield departures 11 accusative',
  big.includes('الدرع منع مغادرة 11 مواطنًا'), big);

const all = [...awaySummaryView(report()).linesAr,
  ...absenceTimeShieldSettlementView(report()).linesAr];
ok('absence lines under 12 words',
  all.every((l) => l.split('\n').every((s) => words(s) < 12)),
  all.filter((l) => l.split('\n').some((s) => words(s) >= 12)).join(' | '));

let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31691 OK ${pass}/${pass}` : `v31691 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
