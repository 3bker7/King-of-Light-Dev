// V3.2385 — entryView below the entry card contradicted the
// V3.2384 neutral card: before authResolved, user is null, so
// entryCloudGateFor returns 'not-required' and the view's
// default line claimed «كضيف، حفظك على الجهاز ده بس.» —
// naming the player a guest while a restored session may
// still arrive, under a card saying «بنتأكد إن كان عندك
// حساب.». Fix: authResolved is a required input, plumbed
// from EntryExperience; while unresolved the save line is
// omitted (the card above already explains the check —
// repeating it a third time was the V3.2384 lesson), and
// the proven guest line returns once auth resolves with
// no user. Cloud pending/ready/failed lines unchanged;
// loading stage poetry HOLD untouched.
// Geometry models from pinned classes (not live DOM):
// portrait 390x844 shell px-5, button w-full p-4 => inner
// 318, one text-xs line fewer; landscape 844x390 shell
// grid columns 0.62fr/1.38fr gap 16 padding 16 => card
// column ~549 wide, same one-line reduction.
import { readFileSync } from 'node:fs';
import { entryLoadingStoryStartView } from '../src/game/entryScreen';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const screen = readFileSync('src/game/entryScreen.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

ok('version at least V3.2385', Number(GAME_VERSION.replace('V3.', '')) >= 2385);
ok('guard in curated list', run.includes('v32385-entryview-auth-resolved-test.ts'));

const base = {
  doneUnits: 14, totalUnits: 14, failedUnits: 0, timedOutUnits: 0,
  pendingUnits: 0, percent: 100, essentialReady: true,
  playerLevel: 1, signedIn: false, cloudGate: 'not-required' as const,
};
const unresolved = entryLoadingStoryStartView({ ...base, authResolved: false });
const resolvedGuest = entryLoadingStoryStartView({ ...base, authResolved: true });
const cloudPending = entryLoadingStoryStartView({
  ...base, authResolved: true, signedIn: true, cloudGate: 'pending' as const,
});
const cloudReady = entryLoadingStoryStartView({
  ...base, authResolved: true, signedIn: true, cloudGate: 'ready' as const,
});
const cloudFailed = entryLoadingStoryStartView({
  ...base, authResolved: true, signedIn: true, cloudGate: 'failed' as const,
});

// The contradiction itself. V3.2388 supersedes the door
// line: it names guest ENTRY (the open choice, as the card's
// «تقدر تدخل كضيف» already does), never guest identity/save.
ok('unresolved view claims no device-only save',
  !unresolved.linesAr.some((l) => l.includes('الجهاز ده بس')));
ok('unresolved view keeps only the ready line',
  unresolved.linesAr.length === 1 &&
  unresolved.linesAr[0] === 'مملكتك جاهزة — ادخل كضيف.');
ok('resolved guest keeps device-only promise',
  resolvedGuest.linesAr.length === 2 &&
  resolvedGuest.linesAr[1] === 'كضيف، حفظك على الجهاز ده بس.');

// Proven cloud faces unchanged.
ok('cloud pending line unchanged',
  cloudPending.linesAr[1] === 'بنشوف حفظ حسابك… استنى لحظة.');
ok('cloud ready line unchanged',
  cloudReady.linesAr[1] === 'حفظ حسابك جاهز.');
ok('cloud failed line unchanged',
  cloudFailed.linesAr[1] === 'ما قدرناش نشوف حفظ حسابك — ادخل بحفظ الجهاز.');

// Plumbing is required and wired from the real latch.
ok('authResolved is a required input',
  /authResolved: boolean;/.test(screen) &&
  !/authResolved\?: boolean;/.test(screen));
ok('EntryExperience plumbs the real authResolved latch',
  entry.includes('signedIn: !!user,\n    authResolved,'));
ok('neutral card above unchanged',
  entry.includes("authResolved ? 'أهلاً بك في نور الشعب' : authFaceSettled ? 'الاتصال بطيء' : 'بنجهّز دخولك…'") &&
  entry.includes("'بنتأكد إن كان عندك حساب.'"));
ok('no new aria-label in EntryExperience',
  entry.split('aria-label').length - 1 === 3);

// Word law + geometry models (pinned classes, not live DOM).
ok('all view lines under 12 words',
  [...unresolved.linesAr, ...resolvedGuest.linesAr,
   ...cloudPending.linesAr, ...cloudFailed.linesAr]
    .every((l) => words(l) < 12));
ok('portrait 390x844 inner 318, unresolved one line shorter',
  390 - 40 - 32 === 318 &&
  unresolved.linesAr.length === resolvedGuest.linesAr.length - 1 &&
  entry.includes('entry-loading-story-start mt-4 w-full min-h-11') &&
  entry.includes('overflow-y-auto px-5 py-6'));
ok('landscape 844x390 card column ~549, same reduction',
  Math.round((844 - 32 - 16) * 1.38 / 2) === 549 &&
  unresolved.linesAr.length < resolvedGuest.linesAr.length);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
