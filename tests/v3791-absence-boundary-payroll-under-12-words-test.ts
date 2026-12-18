// V3.791 — absence boundary-payroll clause obeys under-12-words law.
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { AwayReportData } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? (pass++, console.log(`PASS  ${name}`)) : (fail++, console.log(`FAIL  ${name} ${detail}`));
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const report = {
  elapsedSeconds: 35 * 3600,
  daysElapsed: 35,
  goldEarnedByShops: 0,
  resourcesProduced: {},
  populationDelta: 0,
  biggestPriceMove: null,
  payrollPaid: 107.6,
  arrearsAdded: 0,
  births: 0,
  cvsFiled: 0,
  marriages: 0,
  housingGranted: 0,
  faxesSent: 0,
  absence: {
    clockTrust: 'trusted',
    trusted: true,
    declarationAr: 'موثقة.',
    limitsAr: '',
    rawElapsedSeconds: 35 * 3600,
    productionSeconds: 35 * 3600,
    dailySettlements: 35,
    monthlySettlements: 1,
    dailyWagePaidSilver: 0,
    chainTradeQty: 0,
    shieldedDefections: 0,
    shieldFloor: 0,
    shieldUntilDay: 0,
    goldDelta: -107,
    silverDelta: -60,
    arrearsDeltaSilver: 0,
    privateWagePaidSilver: 0,
    privateArrearsDeltaSilver: 0,
    reputationDelta: 0,
  },
} as AwayReportData;

const text = absenceTimeShieldSettlementView(report).linesAr.join('\n');
const clause = text.split('\n').find((l) => l.includes('دفعات حدود الشهور')) ?? '';
check('boundary payroll clause present', clause.length > 0, text);
check('old 12-word clause gone',
  !text.includes('من غير إعادة حساب الأجور اليومية'), clause);
check('clause under 12 words', words(clause) < 12, `${words(clause)}: ${clause}`);
check('amount kept', clause.includes('107.6') && clause.includes('ذهب'), clause);
check('no-recount meaning kept', clause.includes('بلا إعادة أجور يومية'), clause);
const moneyLines = absenceTimeShieldSettlementView(report).linesAr[3].split('\n');
check('every money line under 12 words',
  moneyLines.every((l) => words(l) < 12),
  moneyLines.map((l) => `${words(l)}:${l}`).join(' | '));
check('version is V3.791', GAME_VERSION === 'V3.791', GAME_VERSION);
console.log(`\n==== V3.791 ABSENCE BOUNDARY PAYROLL UNDER 12 WORDS: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
