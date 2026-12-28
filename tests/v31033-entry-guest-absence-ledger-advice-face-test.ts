// V3.1033 — entry percent / guest save / absence cap / gold
// ledger scope / population-satisfaction advice press, verified
// by execution. Failed entry unit never raises percent to 100;
// guest save is device-only with no cloud copy; absence settles
// capped at 90 kingdom days. Gold ledger is treasury gold only;
// advice press only routes, never repairs. Proven face defects
// fixed: entry timeout/offline notes and the device-only entry
// line used technical «محلياً», the save indicator named
// «حفظ محلي فقط», the advisor route line promised «مكان الحل»,
// and the away-report unknown-money line named bare «حركة
// الذهب». Wording only. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { BOOT_UNITS, entryProgressDetail }
  from '../src/components/bootMilestone';
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { ABSENCE_MAX_SECONDS, resolveAbsenceWindow }
  from '../src/game/absenceClock';
import { cloudSyncLabelAr } from '../src/game/saveIndicator';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};

// Entry percent execution: failed unit keeps percent below 100.
const all: Record<string, boolean> = {};
for (const u of BOOT_UNITS) all[u.id] = true;
const oneFailed = entryProgressDetail(all, [BOOT_UNITS[0].id]);
check('failed entry unit never raises percent to 100',
  oneFailed.percent < 100);
check('entry percent 100 only when all settled',
  entryProgressDetail(all).percent === 100);

// Guest face: device-only save declared, no cloud promise.
const guest = entryLoadingStoryStartView({
  doneUnits: 13, totalUnits: BOOT_UNITS.length, failedUnits: 1,
  timedOutUnits: 0, pendingUnits: 0, percent: 92,
  essentialReady: true, playerLevel: 1, signedIn: false,
  cloudGate: 'not-required', authResolved: true,
});
check('guest face declares save on this device only',
  guest.linesAr.some((l) => l.includes('حفظك على الجهاز ده بس')));
check('stumbled entry does not claim kingdom ready',
  !guest.linesAr.some((l) => l.includes('مملكتك جاهزة')));

// Entry faces carry no technical محلياً; device wording instead.
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
check('entry faces carry no محلياً word',
  !entry.includes('محلياً'));
check('entry continue notes name your device',
  (entry.match(/المتابعة على جهازك متاحة/g) ?? []).length >= 2);
check('device-only entry line names your device',
  entry.includes('هذه النسخة على جهازك بالكامل'));

// Save indicator execution: local-only label is plain device
// wording, never a cloud promise.
check('local-only save label names the device plainly',
  cloudSyncLabelAr('local-only') === 'حفظ على الجهاز فقط',
  cloudSyncLabelAr('local-only'));

// Absence execution: 100 trusted hours cap at 90 kingdom days.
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
check('absence settles capped at 90 kingdom days',
  ABSENCE_MAX_SECONDS === 90 * 3600
  && win.elapsedSeconds === 90 * 3600 && win.wasCapped);

// Ledger scope faces: title and away-report unknown line both
// scope gold movement to the treasury.
const ledger = readFileSync('src/game/goldLedgerView.ts', 'utf8');
check('ledger title scopes to treasury gold',
  ledger.includes("titleAr: 'سجل ذهب الخزينة — حركة ورصيد وسبب'"));
const absence = readFileSync('src/game/absenceView.ts', 'utf8');
check('away unknown-money line scopes to treasury gold',
  absence.includes('حركة ذهب الخزينة والأجور غير معروفة')
  && !absence.includes('حركة الذهب والأجور'));

// Advice press faces: route only, never a fix place.
const advisor = readFileSync('src/game/advisor.ts', 'utf8');
check('advisor route line names route place, not fix place',
  advisor.includes('الزر يوديك لمكان الطريق.')
  && !advisor.includes('الزر يوديك لمكان الحل.'));
check('advisor press declares it repairs nothing',
  advisor.includes('ولا يشغّل حد ولا يصلح السبب'));
const panel = readFileSync('src/components/HudDetailsPanel.tsx', 'utf8');
check('advice press labels declare routing only',
  (panel.match(/اضغط يوديك لمكانها/g) ?? []).length >= 2);

check('version stamp V3.1033', Number(GAME_VERSION.replace('V3.','')) >= 1033,
  GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
