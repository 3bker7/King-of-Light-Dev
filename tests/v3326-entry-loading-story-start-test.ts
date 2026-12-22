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

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.326 (${GAME_VERSION})`);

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
  playerLevel: 1, signedIn: false, cloudGate: 'not-required', authResolved: true,
});
const guestText = guest.linesAr.join(' · ');
// V3.402 owner defect: the card is at most two short plain lines —
// no loading units, door conditions, tip/refresh/cloud/story
// mechanics on the player's face. Story data stays computed.
ok(guest.titleAr === 'الدخول' &&
  guest.storyParts === 1 && guest.storySlides === 10 &&
  guest.nextLockedLevel === 2,
  'level 1 story is one part / ten slides, next part at level 2', guest);
ok(guest.linesAr.length <= 2 &&
  guest.linesAr.every((l) => l.length <= 60) &&
  guestText.includes('بنجهّز مملكتك') && guestText.includes('28%'),
  'loading line is one short percent line', guestText);
ok(guestText.includes('كضيف، حفظك على الجهاز ده بس'),
  'guest device-only save declared briefly', guestText);
ok(!guestText.includes('شؤون الاستقبال') && !guestText.includes('المتعثر') &&
  !guestText.includes('باب الدخول') && !guestText.includes('ريفريش') &&
  !guestText.includes('شريحة') && !guestText.includes('سوق اللاعبين'),
  'no technical wall terms on the entry card', guestText);

// Signed in, level 2, cloud check pending.
const pending = entryLoadingStoryStartView({
  doneUnits: 12, totalUnits: 14, failedUnits: 0, timedOutUnits: 0,
  pendingUnits: 2, percent: 85, essentialReady: true,
  playerLevel: 2, signedIn: true, cloudGate: 'pending', authResolved: true,
});
ok(pending.storyParts === 2 && pending.storySlides === 20 &&
  pending.nextLockedLevel === 3 &&
  pending.linesAr.join(' ').includes('بنشوف حفظ حسابك'),
  'level 2 story is two parts and pending cloud check blocks entry', pending);

// Level 3, cloud failed, film skipped: never "completed".
const skipped = entryLoadingStoryStartView({
  doneUnits: 13, totalUnits: 14, failedUnits: 1, timedOutUnits: 0,
  pendingUnits: 0, percent: 92, essentialReady: true,
  playerLevel: 3, signedIn: true, cloudGate: 'failed', authResolved: true, storySkipped: true,
});
const skippedText = skipped.linesAr.join(' · ');
ok(skipped.storyParts === 3 && skipped.storySlides === 30 &&
  skipped.nextLockedLevel === null,
  'level 3 story is all three written parts, nothing above invented', skipped);
ok(skippedText.includes('تقدر تدخل دلوقتي') &&
  skippedText.includes('92%') &&
  !skippedText.includes('مملكتك جاهزة') &&
  skippedText.includes('ما قدرناش نشوف حفظ حسابك') &&
  skippedText.includes('بحفظ الجهاز'),
  'door-ready line below 100 and failed cloud check declared briefly', skippedText);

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
  entry.includes('تعذر التأكد من دخولك'),
  'failed session restore is a visible failed step');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3326 entry loading/story/start: all ok');
