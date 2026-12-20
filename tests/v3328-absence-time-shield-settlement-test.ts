// V3.329 — absence time/shield/settlement honesty: one view over
// the same AwayReportData the return report renders. Settlement is
// a local chronological simulation at return (not a live server),
// time past the declared 90-kingdom-day cap is discarded unsettled,
// the shield caps satisfaction shrink and freezes monthly family
// exits but never prevents deaths, and a zero window never reads
// as one minute or as midnights crossed. No numbers changed.
import { readFileSync } from 'node:fs';
import { absenceTimeShieldSettlementView } from '../src/game/absenceView';
import {
  clearTrustedTimeSampleForTests,
  type TrustedTimeSample,
} from '../src/game/absenceClock';
import { createFreshGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { AwayReportData, GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.329 (${GAME_VERSION})`);

const T0 = 1_700_000_000_000;
const HOUR = 3_600_000;
const sample = (serverNowMs: number): TrustedTimeSample => ({
  serverNowMs, deviceNowMs: serverNowMs, performanceNowMs: 0, source: 'test',
});
clearTrustedTimeSampleForTests();
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const anchored: GameState = { ...fresh, trustedSavedAt: T0 };
const saved = serializeGameState(anchored, T0);
saved.lastSavedAt = T0;
saved.trustedSavedAt = T0;

// Engine proof: a trusted two-hour absence settles for real.
const twoHours = simulateOfflineProgress(saved, T0 + 2 * HOUR, {
  trustedSample: sample(T0 + 2 * HOUR),
  deviceNowMs: T0 + 2 * HOUR,
  legacySimulation: false,
});
ok(twoHours.absenceWindow.trusted &&
  twoHours.absenceWindow.elapsedSeconds === 7200 &&
  !!twoHours.awayReport?.absence,
  'trusted two-hour absence settles in the engine', twoHours.absenceWindow);
const view = absenceTimeShieldSettlementView(twoHours.awayReport!);
// V3.918: lines now carry explicit breaks (under-12-words law); join
// on single spaces so phrase checks read the player's continuous text.
const text = view.linesAr.join(' ').replace(/\s+/g, ' ');
ok(view.titleAr === 'الغياب — زمن وتسوية ودرع انشقاق' && view.trusted &&
  view.settledSeconds === 7200 && !view.capped && view.excessSeconds === 0,
  'view title/trust/settled seconds derived from the report', view);
ok(view.kingdomDaysAr.includes('تسوية 2 يومان مملكة كاملة') &&
  view.headerSubtitleAr.includes('2 ساعتان'),
  'kingdom days counted from settled seconds', view.kingdomDaysAr);
ok(text.includes('بتتحسب عند عودتك') &&
  text.includes('مش شغالة وانت قافل') &&
  text.includes('ساعة الجهاز لوحدها ما تمنحش'),
  'local-at-return settlement and device-clock limit declared');
ok(text.includes('حد الغياب المعلن 90 يوم مملكة ما اتجاوزش') &&
  text.includes(`تسويات يومية ${view.dailySettlements}`) &&
  text.includes(`شهرية ${view.monthlySettlements}`) &&
  text.includes('مش رقم ثابت مضروب في الأيام') &&
  text.includes('الإنتاج ما وقفش بعد 12 ساعة'),
  'cap, chronological settlement counts and production declared');
ok(text.includes('ذهب الخزينة') &&
  text.includes('فضة الخزينة') &&
  !text.includes('حركة فضة الخزينة مش في التقرير ده'),
  'gold and silver treasury movement both named (V3.358)');
ok(text.includes('ما ينزّلش السكان أكتر من 10%') &&
  text.includes('خروج الأسر الشهري الجاهز مجمّد') &&
  text.includes('ما بيمنعش الوفيات'),
  'shield cap, frozen family exits and deaths limit declared');
ok(view.shieldUntilDay > 0 &&
  text.includes(`تحت ${view.shieldFloor} نسمة لحد يوم المملكة ${view.shieldUntilDay}`) &&
  text.includes('ما بيصلحش السبب بنفسه'),
  'return shield floor/day and its limit declared', view);

// Engine proof: past the cap, the excess is discarded unsettled.
const cappedRun = simulateOfflineProgress(saved, T0 + 100 * HOUR, {
  trustedSample: sample(T0 + 100 * HOUR),
  deviceNowMs: T0 + 100 * HOUR,
  legacySimulation: false,
});
const cappedView = absenceTimeShieldSettlementView(cappedRun.awayReport!);
ok(cappedView.capped && cappedView.settledSeconds === 90 * 3600 &&
  cappedView.rawSeconds === 100 * 3600 &&
  cappedView.excessSeconds === 10 * 3600,
  'cap settles 90 kingdom days and discards the excess', cappedView);
ok(cappedView.linesAr.join(' ').includes('الزيادة 10 ساعات ما اتسوّتش خالص') &&
  cappedView.linesAr.join(' ').includes('مش محفوظة لتسوية جاية'),
  'discarded excess declared, never banked for later');

// Engine proof: disconnected return grants nothing and says so.
const disconnected = simulateOfflineProgress(saved, T0 + 48 * HOUR, {
  trustedSample: null,
  deviceNowMs: T0 + 48 * HOUR,
  legacySimulation: false,
});
const zeroView = absenceTimeShieldSettlementView(disconnected.awayReport!);
ok(disconnected.absenceWindow.pending &&
  zeroView.settledSeconds === 0 && !zeroView.trusted &&
  zeroView.dailySettlements === 0 && zeroView.monthlySettlements === 0,
  'disconnected window pending with zero settlement', zeroView);
ok(zeroView.headerSubtitleAr === 'لم تُحتسب مدة غياب في التقرير ده.' &&
  !zeroView.headerSubtitleAr.includes('1 دقيقة') &&
  zeroView.linesAr.join(' ').includes('المدة المحسوبة: صفر') &&
  zeroView.linesAr.join(' ').includes('مفيش درع عودة ممنوح'),
  'zero window never reads as one minute or a granted shield');

// Defect: midnights crossed are not settled kingdom days.
const midnightReport: AwayReportData = {
  ...twoHours.awayReport!,
  elapsedSeconds: 600,
  daysElapsed: 1,
};
const midnightView = absenceTimeShieldSettlementView(midnightReport);
ok(midnightView.kingdomDaysAr.includes('أقل من يوم مملكة كامل'),
  'ten settled minutes crossing midnight stay under one kingdom day',
  midnightView.kingdomDaysAr);

// Legacy report without absence truth: unknown, never invented.
const legacyView = absenceTimeShieldSettlementView({
  ...twoHours.awayReport!,
  absence: undefined,
});
ok(!legacyView.trusted &&
  legacyView.linesAr.join(' ').includes('غير معروف في التقرير ده') &&
  legacyView.linesAr.join(' ').includes('مش هنسميها مؤكدة'),
  'missing absence truth named unknown, never invented');

// Wiring: the return report and the time gate read the one view /
// declare the forfeit as final before the press.
const away = readFileSync(
  new URL('../src/components/AwayReport.tsx', import.meta.url), 'utf8');
ok(away.includes('absenceTimeShieldSettlementView(report)') &&
  away.includes('absenceView.linesAr.map') &&
  away.includes('absenceView.headerSubtitleAr') &&
  away.includes('absenceView.kingdomDaysAr') &&
  !away.includes('formatDurationArabic(report.elapsedSeconds)') &&
  !away.includes('من أيام المملكة`'),
  'return report reads the one view, header defects gone');
const app = readFileSync(
  new URL('../src/App.tsx', import.meta.url), 'utf8');
ok(app.replace(/<br \/>/g, ' ').replace(/\s+/g, ' ')
    .includes('تنازل نهائي عن المدة دي') &&
  app.replace(/<br \/>/g, ' ').replace(/\s+/g, ' ')
    .includes('مش هتتسوّى لاحقًا حتى لو رجع الاتصال'),
  'time gate declares the forfeit final before the press');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3328 absence time/shield/settlement: all ok');
