// V3.954 — alerts/visit + entry/settings claims verified by
// execution. Advisor/alerts diagnose and route only — a press
// never builds, pays, employs or fixes the cause — declared;
// the advisor title must not promise repair («إصلاح») the press
// does not do, and search must find the literal new title.
// Visit movement is declared simulation on published land, an
// absent owner is the last published picture, not a live
// broadcast. Entry percent counts settled units only; guest
// save is device-only with no cloud copy. No economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { advisorDiagnosisRouteFixView } from '../src/game/advisor';
import { buildingAlertProblemCauseFixView } from '../src/game/buildingAlerts';
import { visitKingdomPublishedSimulationView } from '../src/game/kingdomShape';
import { BOOT_UNITS, entryProgressDetail } from '../src/components/bootMilestone';
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { settingsSoundGraphicsSaveView } from '../src/game/settingsView';
import { searchEverything } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));

// Advisor: diagnosis + route only, declared; title honest.
const adv = advisorDiagnosisRouteFixView(fresh);
check('advisor declares press does not build or pay',
  adv.linesAr.some((l) => l.includes('الضغط ما بيبنيش ولا يدفع')),
  adv.linesAr.join(' | '));
check('advisor declares press does not fix the cause',
  adv.linesAr.some((l) => l.includes('ولا يشغّل حد ولا يصلح السبب')));
check('advisor declares no guaranteed all-fix step',
  adv.linesAr.some((l) => l.includes('مفيش ضمان خطوة تحل الكل')));
check('advisor title does not promise repair',
  !adv.titleAr.includes('إصلاح'), adv.titleAr);
check('advisor title declares diagnosis and route only',
  adv.titleAr.includes('يعرف المشكلة وطريقها'), adv.titleAr);
check('search finds literal advisor title',
  searchEverything(adv.titleAr).some((r: any) => r.kind === 'menu' && r.menuId === 'advisor'),
  JSON.stringify(searchEverything(adv.titleAr)));
check('advisor lines under 12 words',
  adv.linesAr.every((l) => words(l) < 12),
  adv.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Alerts summary: derived, spends nothing, no auto-fix promise.
const alerts = buildingAlertProblemCauseFixView({ alerts: [] });
check('alerts declare not stored and spends nothing',
  alerts.linesAr.some((l) => l.includes('مش مخزن ولا وعد، ما بيصرفش')),
  alerts.linesAr.join(' | '));
check('alerts lines promise no automatic repair',
  !alerts.linesAr.some((l) => /يصلح تلقائي|إصلاح تلقائي|بيتصلح لوحده/.test(l)));
check('alerts lines under 12 words',
  alerts.linesAr.every((l) => words(l) < 12),
  alerts.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Visit: simulation + last published picture declared.
const visit = visitKingdomPublishedSimulationView(null, {});
const visitText = visit.linesAr.join('\n');
check('visit declares movement is visit simulation',
  visitText.includes('حركة السكان للعرض في الزيارة'), visitText);
check('visit declares not owner live coordinates',
  visitText.includes('وليست أماكنهم الحية عند صاحبهم'));
check('visit declares absent owner is last published picture',
  visitText.includes('غيابه يعني آخر صورة منشورة') &&
  visitText.includes('مش بثًا حيًا من مملكته'));
check('visit lines under 12 words',
  visit.linesAr.every((l) => words(l) < 12),
  visit.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Entry percent: settled units only.
const all: Record<string, boolean> = {};
for (const u of BOOT_UNITS) all[u.id] = true;
const oneFailed = entryProgressDetail(all, [BOOT_UNITS[0].id]);
check('failed entry unit never raises percent to 100',
  oneFailed.percent < 100 && oneFailed.doneUnits === BOOT_UNITS.length - 1,
  JSON.stringify(oneFailed));
check('entry percent 100 only when all settled',
  entryProgressDetail(all).percent === 100);
const entry = entryLoadingStoryStartView({
  doneUnits: 0, totalUnits: BOOT_UNITS.length, failedUnits: 0,
  timedOutUnits: 0, pendingUnits: BOOT_UNITS.length, percent: 0,
  essentialReady: false, playerLevel: 1, signedIn: false,
  cloudGate: 'not-required', authResolved: true,
});
check('entry declares guest save on this device only',
  entry.linesAr.some((l) => l.includes('كضيف، حفظك على الجهاز ده بس')),
  entry.linesAr.join(' | '));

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
check('settings lines under 12 words',
  guest.linesAr.every((l) => words(l) < 12),
  guest.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Version stamp for this slice.
const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.954', !!ver && Number(ver[1]) >= 954, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
