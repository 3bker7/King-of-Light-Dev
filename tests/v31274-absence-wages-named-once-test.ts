// V3.1274 — owner decision «شوف الانسب» on Instinct's alert:
// the kingdom advanced while locked (day +1, gold -6 wages in
// 17 real minutes). Decision: the kingdom stays alive while
// locked — production and wages together, same equation as live
// play, capped at 90 kingdom days, defection shield on — because
// freezing it would break the living-world philosophy and make
// production fake. The proven defect: the return summary named
// the gold drop but never the wages paid, so it read as a silent
// punishment. Fix: summary names wages paid once (daily +
// month-boundary, never double-counted) and production, each
// line under 12 words. No economy number changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { awaySummaryView } from '../src/game/absenceView';
import { resolveAbsenceWindow, ABSENCE_MAX_SECONDS } from '../src/game/absenceClock';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { AwayReportData } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1274, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31274-absence-wages-named-once-test.ts'"));

function report(over: Partial<AwayReportData>): AwayReportData {
  return {
    elapsedSeconds: 1020, daysElapsed: 1, wasCapped: false,
    goldEarnedByShops: 0, resourcesProduced: { wheat: 12 },
    populationDelta: 0, biggestPriceMove: null, payrollPaid: 0,
    arrearsAdded: 0, births: 0, cvsFiled: 0, marriages: 0,
    housingGranted: 0, faxesSent: 0,
    absence: {
      clockTrust: 'trusted', trusted: true, declarationAr: '',
      limitsAr: '', rawElapsedSeconds: 1020, productionSeconds: 1020,
      dailySettlements: 1, monthlySettlements: 0,
      dailyWagePaidSilver: 600, chainTradeQty: 0,
      shieldedDefections: 0, shieldFloor: 0, shieldUntilDay: 0,
      goldDelta: -6, reputationDelta: 0,
    },
    ...over,
  } as AwayReportData;
}

// Instinct's case: gold -6, wages 600 silver paid, wheat produced.
const s = awaySummaryView(report({}));
const text = s.linesAr.join('\n');
ok('summary names the gold drop', text.includes('ذهب الخزينة نقص 6'), text);
ok('summary names wages paid while away',
  /رواتب اتدفعت وانت غايب/.test(text), text);
ok('summary names production while away',
  /إنتاج/.test(text), text);
ok('every summary line under 12 words',
  s.linesAr.every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  s.linesAr.join(' | '));

// Month-boundary payroll adds once, never double-counts daily.
const s2 = awaySummaryView(report({ payrollPaid: 2 }));
const wageLines = s2.linesAr.filter((l) => l.includes('رواتب اتدفعت'));
ok('wages named exactly once with boundary payroll',
  wageLines.length === 1, s2.linesAr.join(' | '));
ok('boundary payroll included in the one wage line',
  wageLines[0]?.includes('8') ?? false, wageLines.join(' | '));

// No wages, no production: no invented lines.
const s3 = awaySummaryView(report({
  resourcesProduced: {},
  absence: { ...report({}).absence!, dailyWagePaidSilver: 0, goldDelta: 0 },
}));
ok('no wage/production line invented when zero',
  !s3.linesAr.join('\n').includes('رواتب اتدفعت') &&
  !s3.linesAr.join('\n').includes('إنتاج'), s3.linesAr.join(' | '));

// Cap law intact: beyond 90 kingdom days settles capped, declared.
const w = resolveAbsenceWindow({
  lastSavedAtMs: 1_000_000, trustedSavedAtMs: 1_000_000,
  deviceNowMs: 1_000_000 + (ABSENCE_MAX_SECONDS + 86_400) * 1000,
  trustedSample: {
    serverNowMs: 1_000_000 + (ABSENCE_MAX_SECONDS + 86_400) * 1000,
    deviceNowMs: 1_000_000 + (ABSENCE_MAX_SECONDS + 86_400) * 1000,
    performanceNowMs: 0, source: 'test',
  },
});
ok('absence capped at 90 kingdom days, declared',
  w.elapsedSeconds === ABSENCE_MAX_SECONDS && w.wasCapped, JSON.stringify(w));

// 60 game ticks: no crash, clock advances.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks advance without crash', sim.clock.totalGameSeconds > 0,
  `total=${sim.clock.totalGameSeconds}`);

console.log(`\nv31274: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
