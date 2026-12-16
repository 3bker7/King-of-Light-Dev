// V3.358 — absence wage reconciliation: the return report must
// name each wage once. Before: a 35-kingdom-day absence paid
// 13160 silver of daily wages and the report ALSO showed
// «رواتب حدود الشهور 107.6 ذهب» — the first month's accumulated
// daily wages a second time. Treasury silver movement was silent
// and arrears were net-gold only, hiding the silver pool and any
// paydown of old arrears. No protection/settlement numbers changed.
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import {
  clearTrustedTimeSampleForTests,
  type TrustedTimeSample,
} from '../src/game/absenceClock';
import { createFreshGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.358 (${GAME_VERSION})`);

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
const sample = (ms: number): TrustedTimeSample => ({
  serverNowMs: ms, deviceNowMs: ms, performanceNowMs: 0, source: 'test',
});
clearTrustedTimeSampleForTests();
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);

function away(state: GameState, hours: number) {
  const saved = serializeGameState({ ...state, trustedSavedAt: T0 }, T0);
  saved.lastSavedAt = T0;
  saved.trustedSavedAt = T0;
  return simulateOfflineProgress(saved, T0 + hours * HOUR, {
    trustedSample: sample(T0 + hours * HOUR),
    deviceNowMs: T0 + hours * HOUR,
    legacySimulation: false,
  });
}

// Daily mode across a month boundary: daily wages named once.
const daily = away(fresh, 35);
const dRep = daily.awayReport!;
const dState = daily.restored;
ok(dRep.absence!.monthlySettlements === 1 &&
  dRep.absence!.dailyWagePaidSilver > 0,
  '35 kingdom days cross one month boundary with daily wages paid',
  dRep.absence);
ok(dRep.payrollPaid === 0,
  'boundary payroll does not recount the accumulated daily wages',
  dRep.payrollPaid);
ok(dRep.absence!.silverDelta === dState.treasurySilver - fresh.treasurySilver,
  'treasury silver movement matches the settled purse exactly',
  { silverDelta: dRep.absence!.silverDelta, end: dState.treasurySilver });
ok(dRep.absence!.arrearsDeltaSilver ===
  dState.arrears * 100 + (dState.salarySystem.unpaidSilver ?? 0) -
    (fresh.arrears * 100 + (fresh.salarySystem.unpaidSilver ?? 0)),
  'net arrears change matches gold+silver pools exactly',
  dRep.absence!.arrearsDeltaSilver);
const dText = absenceTimeShieldSettlementView(dRep).linesAr.join(' · ');
ok(dText.includes('فضة الخزينة') &&
  !dText.includes('حركة فضة الخزينة مش في التقرير ده') &&
  dText.includes('صافي متأخرات الرواتب'),
  'money line names silver movement and net arrears', dText);

// Old arrears paid down during absence: negative net, named.
const arrearsState: GameState = { ...fresh, gold: 500, arrears: 50 };
const paidDown = away(arrearsState, 35);
const pRep = paidDown.awayReport!;
const pState = paidDown.restored;
ok(pRep.absence!.arrearsDeltaSilver ===
  pState.arrears * 100 + (pState.salarySystem.unpaidSilver ?? 0) - 5000 &&
  pRep.absence!.arrearsDeltaSilver! < 0,
  'old arrears paydown is a negative net, never hidden as zero',
  pRep.absence!.arrearsDeltaSilver);
ok(absenceTimeShieldSettlementView(pRep).linesAr.join(' ')
  .includes('اتسدد من القديم'),
  'paydown declared in player words');
ok(pRep.payrollPaid === 0 && pRep.absence!.dailyWagePaidSilver > 0,
  'arrears settled through daily wages are not recounted at the boundary',
  pRep.payrollPaid);

// Monthly mode: the boundary advance is the payroll, named once.
const monthlyState: GameState = {
  ...fresh,
  salarySystem: { ...fresh.salarySystem, mode: 'monthly' },
};
const monthly = away(monthlyState, 35);
const mRep = monthly.awayReport!;
ok(mRep.absence!.dailyWagePaidSilver === 0 && mRep.payrollPaid > 0,
  'monthly advance paid at the boundary, no daily wages invented',
  { payrollPaid: mRep.payrollPaid, daily: mRep.absence!.dailyWagePaidSilver });
ok(absenceTimeShieldSettlementView(mRep).linesAr.join(' ')
  .includes('من غير إعادة حساب الأجور اليومية'),
  'boundary-only payroll declared in player words');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3358 absence wage reconciliation: all ok');
