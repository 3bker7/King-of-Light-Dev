// V3.1642 — away summary treasury lines were bare numbers:
// «ذهب الخزينة نقص 6» and «فضة الخزينة زادت 12.5» named no
// currency, while the detail money line and the wages line
// beside them name ذهب/فضة. Name the currency on both summary
// lines; silver keeps its exact half via formatSilverAr.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { awaySummaryView } from '../src/game/absenceView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { AwayReportData } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1642, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31642-away-summary-currency-test.ts'"));

function report(goldDelta: number, silverDelta: number): AwayReportData {
  return {
    elapsedSeconds: 1020, daysElapsed: 1, wasCapped: false,
    goldEarnedByShops: 0, resourcesProduced: {},
    populationDelta: 0, biggestPriceMove: null, payrollPaid: 0,
    arrearsAdded: 0, births: 0, cvsFiled: 0, marriages: 0,
    housingGranted: 0, faxesSent: 0,
    absence: {
      clockTrust: 'trusted', trusted: true, declarationAr: '',
      limitsAr: '', rawElapsedSeconds: 1020, productionSeconds: 1020,
      dailySettlements: 1, monthlySettlements: 0,
      dailyWagePaidSilver: 0, chainTradeQty: 0,
      shieldedDefections: 0, shieldFloor: 0, shieldUntilDay: 0,
      goldDelta, silverDelta, reputationDelta: 0,
    },
  } as AwayReportData;
}

const down = awaySummaryView(report(-6, 12.5)).linesAr.join('\n');
ok('gold drop names gold', down.includes('ذهب الخزينة نقص 6 ذهب'), down);
ok('silver rise names silver with half',
  down.includes('فضة الخزينة زادت 12.5 فضة'), down);

const up = awaySummaryView(report(40, -99.5)).linesAr.join('\n');
ok('gold rise names gold', up.includes('ذهب الخزينة زاد 40 ذهب'), up);
ok('silver drop names silver with half',
  up.includes('فضة الخزينة نقصت 99.5 فضة'), up);

for (const line of [...down.split('\n'), ...up.split('\n')])
  ok(`line under 12 words: ${line}`,
    line.trim().split(/\s+/).filter(Boolean).length < 12, line);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
