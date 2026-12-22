// V3.982 — entry percent/guest-save + absence settlement
// claims re-verified by execution. Entry percent counts
// settled units only; a failed unit never raises it to 100.
// Guest save is device-only, no cloud copy — the sign-out
// «continue as guest» button must declare that beside itself.
// Absence settles locally at return, capped at 90 kingdom
// days, excess discarded, never a live server — the minister
// card's absence line must declare the cap beside itself.
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import { BOOT_UNITS, entryProgressDetail } from '../src/components/bootMilestone';
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { settingsSoundGraphicsSaveView } from '../src/game/settingsView';
import { ABSENCE_MAX_SECONDS, resolveAbsenceWindow } from '../src/game/absenceClock';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import { ministerStatusView } from '../src/game/minister';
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
const partial = entryLoadingStoryStartView({
  doneUnits: 13, totalUnits: BOOT_UNITS.length, failedUnits: 1,
  timedOutUnits: 0, pendingUnits: 0, percent: 92,
  essentialReady: true, playerLevel: 1, signedIn: false,
  cloudGate: 'not-required', authResolved: true,
});
check('settled-with-failure card declares stumble, not ready',
  partial.linesAr.some((l) => l.includes('تعثّر'))
    && !partial.linesAr.some((l) => l.includes('مملكتك جاهزة')),
  partial.linesAr.join(' | '));
check('entry declares guest save on this device only',
  partial.linesAr.some((l) => l.includes('كضيف، حفظك على الجهاز ده بس')),
  partial.linesAr.join(' | '));

// Guest: settings declare device-only, no cloud copy.
const guest = settingsSoundGraphicsSaveView({
  muted: false, qualityMode: 'auto', qualityTier: 1, signedIn: false,
  localSaveFailed: false, cloudSyncStatus: 'local-only',
  goldenMeta: null, goldenTampered: false,
});
const guestText = guest.linesAr.join('\n');
check('settings declare guest save device-only, no cloud copy',
  guestText.includes('الحفظ على هذا الجهاز فقط')
    && guestText.includes('لا نسخة سحابية لجهاز آخر'), guestText);

// Face defect: sign-out «continue as guest» button (classify-
// stuck branch, no guest button beside it) must declare the
// device-only save beside itself.
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
check('sign-out guest button declares device-only save',
  entry.includes('تسجيل الخروج والمتابعة كضيف — حفظ الجهاز فقط'));
check('no bare sign-out guest button label remains',
  !/تسجيل الخروج والمتابعة كضيف\s*\n/.test(entry));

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
  ABSENCE_MAX_SECONDS === 90 * 3600
    && win.elapsedSeconds === 90 * 3600 && win.wasCapped
    && win.rawElapsedSeconds === 100 * 3600,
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
  absenceText.includes('بتتحسب عند عودتك')
    && absenceText.includes('مش شغالة وانت قافل'), absenceText);
check('absence declares excess never settled or saved',
  absenceText.includes('ما اتسوّتش خالص')
    && absenceText.includes('مش محفوظة لتسوية جاية'));

// Face defect: minister card absence line must declare the
// return settlement + cap, never uncapped «as it is».
const minister = ministerStatusView(null);
const ministerText = minister.linesAr.join('\n');
check('minister absence line declares return settlement cap',
  ministerText.includes('غيابك يتسوّى عند عودتك، حتى 90 يوم مملكة'),
  ministerText);
check('minister absence line promises no uncapped absence',
  !ministerText.includes('في غيابك المملكة تتحسب زي ما هي'),
  ministerText);
check('minister lines under 12 words',
  minister.linesAr.every((l) => words(l) < 12),
  minister.linesAr.filter((l) => words(l) >= 12).join(' | '));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.982', !!ver && Number(ver[1]) >= 982,
  GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
