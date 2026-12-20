// V3.1781 — legacy away arrears faces printed raw fractional
// gold: «رواتب متجمعة …: 2.5 ذهب» and «متأخرات رواتب مجمعة
// زادت 2.5 ذهب», while arrears are silver-exact and every money
// face names gold and silver. Now via formatGoldAmountAr
// («2 ذهب و50 فضة», «50 فضة»). Display only.
import { readFileSync } from 'node:fs';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { AwayReportData } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1781, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31781-away-arrears-exact-money-test.ts'"));

function report(arrearsAdded: number): AwayReportData {
  return {
    elapsedSeconds: 1020, daysElapsed: 1, wasCapped: false,
    goldEarnedByShops: 0, resourcesProduced: {},
    populationDelta: 0, biggestPriceMove: null, payrollPaid: 0,
    arrearsAdded, births: 0, cvsFiled: 0, marriages: 0,
    housingGranted: 0, faxesSent: 0,
    absence: {
      clockTrust: 'trusted', trusted: true, declarationAr: '',
      limitsAr: '', rawElapsedSeconds: 1020, productionSeconds: 1020,
      dailySettlements: 1, monthlySettlements: 0,
      dailyWagePaidSilver: 0, chainTradeQty: 0,
      shieldedDefections: 0, shieldFloor: 0, shieldUntilDay: 0,
      goldDelta: 0, reputationDelta: 0,
    },
  } as AwayReportData;
}

const lines = (n: number): string =>
  absenceTimeShieldSettlementView(report(n)).linesAr.join('\n');

ok('half gold named silver', lines(0.5).includes('زادت 50 فضة'), lines(0.5));
ok('two and half exact', lines(2.5).includes('زادت 2 ذهب و50 فضة'), lines(2.5));
ok('quarter exact', lines(12.25).includes('زادت 12 ذهب و25 فضة'), lines(12.25));
ok('no raw decimal gold',
  !lines(2.5).includes('2.5 ذهب') && !lines(0.5).includes('0.5 ذهب'));

const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('away report source exact',
  !away.includes('${report.arrearsAdded} ذهب')
  && away.includes('formatGoldAmountAr(report.arrearsAdded)'));
const view = readFileSync('src/game/absenceView.ts', 'utf8');
ok('absence view source exact',
  !view.includes('${report.arrearsAdded} ذهب')
  && view.includes('formatGoldAmountAr(report.arrearsAdded)'));

for (const n of [0.5, 2.5, 12.25])
  for (const line of lines(n).split('\n'))
    if (line.includes('متأخرات'))
      ok(`line under 12 words: ${line}`,
        line.trim().split(/\s+/).filter(Boolean).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
