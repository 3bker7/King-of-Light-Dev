// V3.966 — entry/absence claims verified by execution. Entry
// percent counts settled units only and 100 only when all
// settle; essential-ready (save+world) must not read as fully
// ready below 100. Guest save is device-only, no cloud copy.
// Absence settles locally at return, capped at 90 kingdom
// days, excess discarded — the time-speed face must declare
// the cap, never uncapped real-time absence. No economy change.
import { BOOT_UNITS, entryProgressDetail } from '../src/components/bootMilestone';
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { settingsSoundGraphicsSaveView } from '../src/game/settingsView';
import { ABSENCE_MAX_SECONDS, resolveAbsenceWindow } from '../src/game/absenceClock';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import { TIME_SPEED_TRUTH_AR } from '../src/game/timeSpeed';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

// Entry percent: settled units only, 100 only when all settle.
const all: Record<string, boolean> = {};
for (const u of BOOT_UNITS) all[u.id] = true;
const oneFailed = entryProgressDetail(all, [BOOT_UNITS[0].id]);
check('failed entry unit never raises percent to 100',
  oneFailed.percent < 100 && oneFailed.doneUnits === BOOT_UNITS.length - 1,
  JSON.stringify(oneFailed));
check('entry percent 100 only when all settled',
  entryProgressDetail(all).percent === 100);

// Face defect: essential-ready below 100 must not claim the
// kingdom fully ready; it names the door and the real percent.
const partial = entryLoadingStoryStartView({
  doneUnits: 13, totalUnits: BOOT_UNITS.length, failedUnits: 1,
  timedOutUnits: 0, pendingUnits: 0, percent: 92,
  essentialReady: true, playerLevel: 1, signedIn: false,
  cloudGate: 'not-required', authResolved: true,
});
check('essential-ready below 100 does not claim fully ready',
  !partial.linesAr.some((l) => l.includes('مملكتك جاهزة')),
  partial.linesAr.join(' | '));
// V3.974: this case is settled-with-failure (pending 0), so the
// card declares the stumble instead of a frozen «التحميل 92%».
check('essential-ready settled below 100 names door and stumble',
  partial.linesAr.some((l) => l.includes('باب الدخول جاهز') && l.includes('تعثّر'))
  && !partial.linesAr.some((l) => l.includes('التحميل 92%')),
  partial.linesAr.join(' | '));
const full = entryLoadingStoryStartView({
  doneUnits: BOOT_UNITS.length, totalUnits: BOOT_UNITS.length,
  failedUnits: 0, timedOutUnits: 0, pendingUnits: 0, percent: 100,
  essentialReady: true, playerLevel: 1, signedIn: false,
  cloudGate: 'not-required', authResolved: true,
});
check('fully settled entry may declare kingdom ready',
  full.linesAr.some((l) => l.includes('مملكتك جاهزة — ادخل')),
  full.linesAr.join(' | '));
check('entry declares guest save on this device only',
  partial.linesAr.some((l) => l.includes('كضيف، حفظك على الجهاز ده بس')),
  partial.linesAr.join(' | '));
check('entry lines under 12 words',
  [...partial.linesAr, ...full.linesAr].every((l) => words(l) < 12));

// Settings: guest has no cloud copy, declared.
const guest = settingsSoundGraphicsSaveView({
  muted: false, qualityMode: 'auto', qualityTier: 1, signedIn: false,
  localSaveFailed: false, cloudSyncStatus: 'local-only',
  goldenMeta: null, goldenTampered: false,
});
const guestText = guest.linesAr.join('\n');
check('settings declare guest save device-only, no cloud copy',
  guestText.includes('الحفظ على هذا الجهاز فقط') &&
  guestText.includes('لا نسخة سحابية لجهاز آخر'), guestText);

// Absence: 100 trusted hours cap at exactly 90 kingdom days.
const T0 = 1_700_000_000_000;
const win = resolveAbsenceWindow({
  lastSavedAtMs: T0, trustedSavedAtMs: T0,
  deviceNowMs: T0 + 100 * 3_600_000,
  trustedSample: {
    serverNowMs: T0 + 100 * 3_600_000,
    deviceNowMs: T0 + 100 * 3_600_000,
    performanceNowMs: 0, source: 'test',
  },
});
check('absence cap is 90 kingdom days by execution',
  ABSENCE_MAX_SECONDS === 90 * 3600 &&
  win.elapsedSeconds === 90 * 3600 && win.wasCapped &&
  win.rawElapsedSeconds === 100 * 3600,
  JSON.stringify(win));
const absenceView = absenceTimeShieldSettlementView({
  elapsedSeconds: win.elapsedSeconds, wasCapped: true,
  payrollPaid: 0, arrearsAdded: 0,
  absence: {
    trusted: true, rawElapsedSeconds: win.rawElapsedSeconds,
    declarationAr: win.declarationAr,
    productionSeconds: win.elapsedSeconds,
    dailySettlements: 90, monthlySettlements: 3,
    goldDelta: 0, silverDelta: 0, dailyWagePaidSilver: 0,
    arrearsDeltaSilver: 0, privateWagePaidSilver: 0,
    privateArrearsDeltaSilver: 0, chainTradeQty: 0,
    reputationDelta: 0, shieldedDefections: 0,
    shieldFloor: 0, shieldUntilDay: 0,
  },
} as any);
const absenceText = absenceView.linesAr.join(' ').replace(/\s+/g, ' ');
check('absence declares local settlement, not a live server',
  absenceText.includes('بتتحسب عند عودتك') &&
  absenceText.includes('مش شغالة وانت قافل'), absenceText);
check('absence declares excess never settled or saved',
  absenceText.includes('ما اتسوّتش خالص') &&
  absenceText.includes('مش محفوظة لتسوية جاية'));

// Face defect: time-speed truth must not promise uncapped
// real-time absence; it declares return settlement + cap.
check('time-speed face promises no uncapped absence',
  !TIME_SPEED_TRUTH_AR.includes('بالزمن الحقيقي دائمًا'),
  TIME_SPEED_TRUTH_AR);
check('time-speed face declares cap and excess discarded',
  TIME_SPEED_TRUTH_AR.includes('90 يوم مملكة') &&
  TIME_SPEED_TRUTH_AR.includes('الزيادة ما تتسوّاش'),
  TIME_SPEED_TRUTH_AR);
check('time-speed face segments under 12 words',
  TIME_SPEED_TRUTH_AR.split('\n').every((seg) => words(seg) < 12),
  TIME_SPEED_TRUTH_AR);

// Version stamp for this slice.
const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.966', !!ver && Number(ver[1]) >= 966, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
