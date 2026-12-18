// V3.955 — absence/ledger + population/advisor claims verified
// by execution. Absence settles locally at return, capped at 90
// kingdom days, excess discarded — declared, no live-server
// promise. The gold ledger is treasury-only, declared, never a
// unified book. Population/advisor diagnose and route only: a
// press never repairs, so no press label may promise repair
// («اضغط للإصلاح» / «اضغط عشان تصلح»), and the satisfaction
// intro must not assemble past the under-12-words law.
// No economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  ABSENCE_MAX_SECONDS,
  resolveAbsenceWindow,
} from '../src/game/absenceClock';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import { goldLedgerMovementBalanceReasonView } from '../src/game/goldLedgerView';
import { populationRegisteredVisibleTransitionView } from '../src/game/hudDetails';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((seg) => words(seg) < 12));
const T0 = 1_700_000_000_000;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Absence: 100 trusted hours cap at exactly 90 kingdom days.
const win = resolveAbsenceWindow({
  lastSavedAtMs: T0,
  trustedSavedAtMs: T0,
  deviceNowMs: T0 + 100 * 3_600_000,
  trustedSample: {
    serverNowMs: T0 + 100 * 3_600_000,
    deviceNowMs: T0 + 100 * 3_600_000,
    performanceNowMs: 0,
    source: 'test',
  },
});
check('absence cap is 90 kingdom days by execution',
  ABSENCE_MAX_SECONDS === 90 * 3600 &&
  win.elapsedSeconds === 90 * 3600 && win.wasCapped &&
  win.rawElapsedSeconds === 100 * 3600,
  JSON.stringify(win));
const absenceView = absenceTimeShieldSettlementView({
  elapsedSeconds: win.elapsedSeconds,
  wasCapped: true,
  payrollPaid: 0,
  arrearsAdded: 0,
  absence: {
    trusted: true,
    rawElapsedSeconds: win.rawElapsedSeconds,
    declarationAr: win.declarationAr,
    productionSeconds: win.elapsedSeconds,
    dailySettlements: 90,
    monthlySettlements: 3,
    goldDelta: 0,
    silverDelta: 0,
    dailyWagePaidSilver: 0,
    arrearsDeltaSilver: 0,
    privateWagePaidSilver: 0,
    privateArrearsDeltaSilver: 0,
    chainTradeQty: 0,
    reputationDelta: 0,
    shieldedDefections: 0,
    shieldFloor: 0,
    shieldUntilDay: 0,
  },
} as any);
const absenceText = absenceView.linesAr.join(' ').replace(/\s+/g, ' ');
check('absence declares local settlement, not a live server',
  absenceText.includes('محاكاة محلية عند عودتك') &&
  absenceText.includes('مش خادم شغال لحظيًا'), absenceText);
check('absence declares cap and excess never settled',
  absenceText.includes('90 يوم مملكة كحد أقصى معلن') &&
  absenceText.includes('ما اتسوّتش خالص') &&
  absenceText.includes('مش محفوظة لتسوية جاية'));
check('absence lines under 12 words per segment',
  segmentsUnder12(absenceView.linesAr),
  absenceView.linesAr.join(' | '));

// Ledger: treasury only, other accounts named separately.
const ledger = goldLedgerMovementBalanceReasonView({
  ...fresh,
  gold: 10,
  treasurySilver: 50,
  citizenWealth: 999,
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 777, silver: 0 },
  peoplesBank: { ...fresh.peoplesBank, gold: 555, silver: 0 },
  ledger: [],
});
check('ledger balance is treasury only by execution',
  ledger.treasurySilverNow === 1050, String(ledger.treasurySilverNow));
const ledgerText = ledger.linesAr.join('\n');
check('ledger declares treasury-only, not all kingdom money',
  ledgerText.includes('ده رصيد الخزينة بس.') &&
  ledgerText.includes('مش كل فلوس المملكة.') &&
  ledgerText.includes('حركات غير الخزينة مش محسوبة هنا.'), ledgerText);
check('ledger lines under 12 words',
  ledger.linesAr.every((l) => words(l) < 12),
  ledger.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Population: registered is the living list, declared; advisor
// diagnoses and routes only, declared.
const pop = populationRegisteredVisibleTransitionView(fresh);
check('population registered equals living citizens by execution',
  pop.registered === (fresh.citizens?.length ?? 0) &&
  pop.linesAr.some((l) => l.includes('مواطن حي في السجل')),
  pop.linesAr.join(' | '));
check('population lines under 12 words',
  pop.linesAr.every((l) => words(l) < 12),
  pop.linesAr.filter((l) => words(l) >= 12).join(' | '));
const adv = advisorDiagnosisRouteFixView(fresh);
check('advisor declares press does not fix the cause',
  adv.linesAr.some((l) => l.includes('ولا يشغّل حد ولا يصلح السبب')),
  adv.linesAr.join(' | '));

// Face defect: press labels must route, never promise repair;
// satisfaction intro must not assemble past 12 words.
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('population press label promises no repair',
  !panel.includes('اضغط للإصلاح'), 'اضغط للإصلاح still on the face');
check('satisfaction press label promises no repair',
  !panel.includes('اضغط عشان تصلح'), 'اضغط عشان تصلح still on the face');
check('press labels declare routing to the place',
  (panel.match(/اضغط يوديك لمكانها/g) ?? []).length >= 2);
check('satisfaction intro split under 12 words',
  !panel.includes('الأسباب مرتبة من الأضعف. اضغط السبب عشان تروح لمكان إصلاحه.') &&
  panel.includes('الأسباب مرتبة من الأضعف.'));

// Version stamp for this slice.
const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.955', !!ver && Number(ver[1]) >= 955, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
