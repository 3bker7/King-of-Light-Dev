// V3.326 — entry loading/story/start honesty: one view over the
// same progress detail, level and cloud gate the entry screen
// reads. A timed-out unit is neither done nor still pending, a
// skipped film is never announced as completed, a blocked refresh
// restores its button at once, and a failed session restore is a
// visible failed step. No numbers or entry logic changed.
import { readFileSync } from 'node:fs';
import { entryProgressDetail } from '../src/components/bootMilestone';
import {
  refreshNow,
  resetRefreshGuard,
} from '../src/components/loadingRefresh';
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(GAME_VERSION === 'V3.350', `version stamped V3.326 (${GAME_VERSION})`);

// Timed-out units: not done, not pending, percent stays honest.
const detail = entryProgressDetail(
  { screen: true, app: true, page: true, save: true },
  ['fonts'],
  ['save'],
);
ok(detail.doneUnits === 3 && detail.failedUnits === 1 &&
  detail.timedOutUnits === 1 && detail.percent === 21,
  'timed-out save is not counted done and percent stays below 100', detail);
ok(!detail.pending.includes('نستعيد آخر عهدك') &&
  !detail.pending.includes('رايات المملكة') &&
  detail.pending.includes('تستيقظ المدينة'),
  'stall note names only truly pending units, never timed-out/failed', detail.pending);

// Blocked refresh restores at once; the next press can retry.
resetRefreshGuard();
const fakeScheduler = {
  raf: (fn: () => void) => { fn(); return 0; },
  setTimeout: () => 0,
  clearTimeout: () => {},
};
ok(refreshNow({ reload: () => { throw new Error('blocked'); } }, fakeScheduler) === false,
  'blocked reload reports false so the button restores immediately');
let reloaded = 0;
ok(refreshNow({ reload: () => { reloaded++; } }, fakeScheduler) === true && reloaded === 1,
  'refresh can be retried after a blocked reload');
resetRefreshGuard();

// Guest, level 1, still loading.
const guest = entryLoadingStoryStartView({
  doneUnits: 4, totalUnits: 14, failedUnits: 1, timedOutUnits: 1,
  pendingUnits: 8, percent: 28, essentialReady: false,
  playerLevel: 1, signedIn: false, cloudGate: 'not-required',
});
const guestText = guest.linesAr.join(' · ');
ok(guest.titleAr === 'الدخول — تحميل وقصة وبدء' &&
  guest.storyParts === 1 && guest.storySlides === 10 &&
  guest.nextLockedLevel === 2,
  'level 1 story is one part / ten slides, next part at level 2', guest);
ok(guestText.includes('أنجزنا 4 من 14') && guestText.includes('(28%)') &&
  guestText.includes('المتعثر 1') && guestText.includes('انتهت مهلته 1') &&
  guestText.includes('لسه منتظر 8'),
  'loading line carries the live done/failed/timed-out/pending counts', guestText);
ok(guestText.includes('لسه شرطا فتح الباب') &&
  guestText.includes('لا يُحسب منجزًا ولا يرفع النسبة'),
  'closed door and failed/timed-out honesty declared');
ok(guestText.includes('من غير حساب مسجل') &&
  guestText.includes('الحفظ على هذا الجهاز') &&
  guestText.includes('سوق اللاعبين') && guestText.includes('خريطة العالم'),
  'guest cloud/save limits and account locks declared');
ok(guestText.includes('جاري دخول المملكة مرحبا بك ...') &&
  guestText.includes('في كل مرة') && guestText.includes('ولا جزء فوق مستواك') &&
  guestText.includes('جلسة مستعادة وحدها لا تبدأ القصة'),
  'enter press, every-time story and level cap declared');
ok(guestText.includes('كل 7 ثوانٍ') && guestText.includes('تقف عند آخر شريحة') &&
  guestText.includes('مشهدًا مرسومًا') && guestText.includes('مش كل شريحة صورة واقعية'),
  'auto-flip limit and drawn-image fallback declared');
ok(guestText.includes('زر الريفريش يعيد تحميل الصفحة') &&
  guestText.includes('ولا يضمن الاتصال أو الدخول'),
  'refresh declared a reload, never a connection guarantee');

// Signed in, level 2, cloud check pending.
const pending = entryLoadingStoryStartView({
  doneUnits: 12, totalUnits: 14, failedUnits: 0, timedOutUnits: 0,
  pendingUnits: 2, percent: 85, essentialReady: true,
  playerLevel: 2, signedIn: true, cloudGate: 'pending',
});
ok(pending.storyParts === 2 && pending.storySlides === 20 &&
  pending.nextLockedLevel === 3 &&
  pending.linesAr.join(' ').includes('الدخول مقفول لحد ما الفحص يخلص'),
  'level 2 story is two parts and pending cloud check blocks entry', pending);

// Level 3, cloud failed, film skipped: never "completed".
const skipped = entryLoadingStoryStartView({
  doneUnits: 13, totalUnits: 14, failedUnits: 1, timedOutUnits: 0,
  pendingUnits: 0, percent: 92, essentialReady: true,
  playerLevel: 3, signedIn: true, cloudGate: 'failed', storySkipped: true,
});
const skippedText = skipped.linesAr.join(' · ');
ok(skipped.storyParts === 3 && skipped.storySlides === 30 &&
  skipped.nextLockedLevel === null,
  'level 3 story is all three written parts, nothing above invented', skipped);
ok(skippedText.includes('تخطيت القصة هذه المرة، مش أكملتها') &&
  skippedText.includes('مش إثبات إنها متزامنة') &&
  skippedText.includes('مش ينشئها لحظة الضغط ولا يمنح مكافأة'),
  'skipped film, failed sync and start-press limits declared', skippedText);

// Wiring: the entry screen reads the one view and the fixes.
const entry = readFileSync(
  new URL('../src/components/EntryExperience.tsx', import.meta.url), 'utf8');
ok(entry.includes('entryLoadingStoryStartView({') &&
  entry.includes('entryView.linesAr.map') &&
  entry.includes('timedOutUnits: detail.timedOutUnits'),
  'entry card reads the one view over the live progress detail');
ok(entry.includes("storySkipped ? 'تخطيت القصة هذه المرة'") &&
  entry.includes('setStorySkipped(true)'),
  'start screen names a skipped film skipped, never completed');
ok(entry.includes("setFailedSteps((prev) => ({ ...prev, auth: true }))") &&
  entry.includes('تعذر استعادة حسابك'),
  'failed session restore is a visible failed step');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3326 entry loading/story/start: all ok');
