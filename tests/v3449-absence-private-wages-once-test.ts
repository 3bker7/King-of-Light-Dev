// V3.449 — absence report completeness (ChatGPT V3.447 audit):
// private-project wages were settled during absence but never
// totalled in the return report, and boundary payroll + arrears
// were shown twice (money line AND standalone cards). Now private
// wages/arrears are named once from settlement data, and the
// standalone cards only serve legacy reports without absence data.
import { readFileSync } from 'node:fs';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import {
  clearTrustedTimeSampleForTests,
  type TrustedTimeSample,
} from '../src/game/absenceClock';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { AwayReportData, GameState, PrivateAd } from '../src/game/types';

let pass = 0; let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};
check('version stamp', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const arrearsSilver = (ads: readonly PrivateAd[]) =>
  ads.reduce((a, ad) =>
    a + Math.max(0, Math.floor(ad.unpaidWage ?? 0)) * 100 +
    Math.min(99, Math.max(0, Math.floor(ad.unpaidWageSilver ?? 0))), 0);

// Synthetic settled report: private wages + paydown named once.
const report: AwayReportData = {
  elapsedSeconds: 35 * 3600, daysElapsed: 35, goldEarnedByShops: 0,
  resourcesProduced: {}, populationDelta: 0, biggestPriceMove: null,
  payrollPaid: 42, arrearsAdded: 0, births: 0, cvsFiled: 0,
  marriages: 0, housingGranted: 0, faxesSent: 0,
  absence: {
    clockTrust: 'trusted', trusted: true, declarationAr: 'موثقة',
    limitsAr: '', rawElapsedSeconds: 35 * 3600,
    productionSeconds: 35 * 3600, dailySettlements: 35,
    monthlySettlements: 1, dailyWagePaidSilver: 1000,
    chainTradeQty: 0, shieldedDefections: 0, shieldFloor: 0,
    shieldUntilDay: 0, goldDelta: 0, silverDelta: 0,
    arrearsDeltaSilver: 700, reputationDelta: 0,
    privateWagePaidSilver: 12345, privateArrearsDeltaSilver: -500,
  },
};
const text = absenceTimeShieldSettlementView(report).linesAr.join(' · ');
check('private wages named with exact amount',
  text.includes('أجور المشاريع الخاصة المدفوعة 123 ذهب و45 فضة'), text);
check('private wages declared owner-funded, not treasury',
  text.includes('من أصحابها، مش من الخزينة'), text);
check('private arrears paydown named',
  text.includes('متأخرات أصحاب المشاريع الخاصة نقصت 5 ذهب'), text);
check('boundary payroll named once in view',
  text.split('دفعات حدود الشهور وحدها 42 ذهب').length - 1 === 1, text);

// Legacy report without the new fields: declared unknown, not zero.
const legacy: AwayReportData = {
  ...report,
  absence: { ...report.absence!, privateWagePaidSilver: undefined,
    privateArrearsDeltaSilver: undefined },
};
const legacyText = absenceTimeShieldSettlementView(legacy).linesAr.join(' · ');
check('legacy report declares private wages unknown',
  legacyText.includes('أجور المشاريع الخاصة مش في التقرير القديم ده'),
  legacyText);

// Source wiring: standalone cards only for legacy (no absence data),
// so a settled report never shows payroll/arrears a second time.
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
check('payroll card gated to legacy reports',
  away.includes('{!absence && report.payrollPaid > 0 && ('));
check('arrears card gated to legacy reports',
  away.includes('{!absence && ((report.absence?.arrearsDeltaSilver ?? 0) > 0'));

// Execution: real absence settlement carries the private totals and
// the arrears delta matches the ads before/after exactly.
const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
const sample = (ms: number): TrustedTimeSample => ({
  serverNowMs: ms, deviceNowMs: ms, performanceNowMs: 0, source: 'test',
});
clearTrustedTimeSampleForTests();
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const saved = serializeGameState({ ...fresh, trustedSavedAt: T0 }, T0);
saved.lastSavedAt = T0;
saved.trustedSavedAt = T0;
const out = simulateOfflineProgress(saved, T0 + 35 * HOUR, {
  trustedSample: sample(T0 + 35 * HOUR),
  deviceNowMs: T0 + 35 * HOUR,
  legacySimulation: false,
});
const rep = out.awayReport!;
check('settled report carries private wage total',
  typeof rep.absence!.privateWagePaidSilver === 'number' &&
  rep.absence!.privateWagePaidSilver! >= 0,
  String(rep.absence!.privateWagePaidSilver));
check('private arrears delta matches ads before/after',
  rep.absence!.privateArrearsDeltaSilver ===
    arrearsSilver(out.restored.privateAds) - arrearsSilver(fresh.privateAds),
  `${rep.absence!.privateArrearsDeltaSilver} vs ` +
  `${arrearsSilver(out.restored.privateAds) - arrearsSilver(fresh.privateAds)}`);
const settledText = absenceTimeShieldSettlementView(rep).linesAr.join(' · ');
check('settled view names private wages',
  settledText.includes('أجور المشاريع الخاصة') ||
  settledText.includes('أجور مشاريع خاصة'), settledText);

// One-minute simulation: 60 ordinary ticks stay sane.
const T = Date.UTC(2026, 11, 17, 12);
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
}
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`simulation population ${sim.population}, satisfaction ${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} checks passed`);
if (fail > 0) process.exit(1);
