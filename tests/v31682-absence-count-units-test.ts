// V3.1682 — absence counts printed bare («ناس كانت هتمشي
// وفضلت: 3», «تسويات يومية 3 وشهرية 1», «صفقات سلاسل 5»,
// «الدرع منع مغادرة 3») and the detail silver line printed raw
// silver («+250 فضة» hiding its gold), while neighbouring
// absence lines name «وحدة» / «نقطة» / gold+silver. Name the
// unit everywhere on the absence face. Display only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1682, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31682-absence-count-units-test.ts'"));

const report = {
  elapsedSeconds: 7200, daysElapsed: 2, wasCapped: false,
  goldEarnedByShops: 0, resourcesProduced: { bread: 4 },
  populationDelta: 0, biggestPriceMove: null, payrollPaid: 0,
  arrearsAdded: 0, births: 0, cvsFiled: 0, marriages: 0,
  housingGranted: 0, faxesSent: 0,
  absence: {
    clockTrust: 'trusted', trusted: true, declarationAr: '',
    limitsAr: '', rawElapsedSeconds: 7200, productionSeconds: 7200,
    dailySettlements: 3, monthlySettlements: 1,
    dailyWagePaidSilver: 0, chainTradeQty: 5,
    shieldedDefections: 3, shieldFloor: 10, shieldUntilDay: 9,
    goldDelta: 2, silverDelta: 250.5, reputationDelta: 1,
  },
} as AwayReportData;

const summary = awaySummaryView(report).linesAr.join('\n');
ok('summary shielded names citizens',
  summary.includes('ناس كانت هتمشي وفضلت: 3 مواطنين'), summary);

const detail = absenceTimeShieldSettlementView(report).linesAr.join('\n');
ok('daily settlements name times',
  detail.includes('تسويات يومية 3 مرات'), detail);
ok('monthly settlements name times',
  detail.includes('وشهرية 1 مرة'), detail);
ok('chain trades name units',
  detail.includes('صفقات سلاسل 5 وحدات'), detail);
ok('shield departures name citizens',
  detail.includes('الدرع منع مغادرة 3 مواطنين'), detail);
ok('detail silver names gold and silver',
  detail.includes('وفضة الخزينة +2 ذهب و50.5 فضة'), detail);
ok('detail silver never raw',
  !detail.includes('250.5 فضة'), detail);

const all = [...awaySummaryView(report).linesAr,
  ...absenceTimeShieldSettlementView(report).linesAr];
ok('absence lines under 12 words',
  all.every((l) => l.split('\n').every((s) => words(s) < 12)),
  all.join(' | '));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31682 OK ${pass}/${pass}` : `v31682 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
