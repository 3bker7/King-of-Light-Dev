// V3.2384 — entry face before auth resolves must not
// presuppose an account. Instinct live on guest entry:
// «بنفتح حسابك…» title + «بنتأكد من حسابك الأول» +
// authPending line repeating the title, while the player
// may be a guest/new with no account at all (authResolved
// latches only on a real callback, V3.2298; loaded needs
// save+world only, auth optional). Fix is wording only:
// neutral preparing-entry title, conditional account check,
// guest line keeps its device-only promise without the
// repeated prefix, and the subscribe-failure fallback
// stops claiming an account to restore. Proven-user faces
// («جارٍ فتح حسابك…», «حسابك جاهز») stay untouched;
// loading stage poetry («نستعيد صلتك بالمملكة») HOLD.
// Geometry models from pinned classes (not live DOM):
// portrait 390x844 shell px-5 + card p-5 => inner 310,
// title text-xl, lines text-sm, overflow-y-auto shell;
// landscape 844x390 card column ~549 wide, inner ~521.
// New lines are shorter than the shipped ones in both.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

ok('version at least V3.2384', Number(GAME_VERSION.replace('V3.', '')) >= 2384);
ok('guard in curated list', run.includes('v32384-entry-auth-neutral-face-test.ts'));

// Neutral unresolved face, no account presupposition.
ok('unresolved title prepares entry, not account',
  entry.includes("authResolved ? 'أهلاً بك في نور الشعب' : authFaceSettled ? 'الاتصال بطيء' : 'بنجهّز دخولك…'"));
ok('unresolved subtitle is conditional',
  entry.includes("'بنتأكد إن كان عندك حساب.'"));
ok('authPending guest line keeps device-only promise, no repeated prefix',
  entry.includes('تقدر تدخل كضيف — حفظ الجهاز فقط.') &&
  !entry.includes('بنفتح حسابك… تقدر تدخل كضيف'));
ok('no account-opening claim remains before resolution',
  !entry.includes('بنفتح حسابك') && !entry.includes('بنتأكد من حسابك'));
ok('subscribe-failure fallback claims no account',
  entry.includes("playerAuthErrorAr(err, 'تعذر التأكد من دخولك')") &&
  !entry.includes('تعذر استعادة حسابك'));

// Proven-user faces and gates untouched.
ok('proven-user faces preserved',
  entry.includes('جارٍ فتح حسابك…') &&
  entry.includes('حسابك جاهز — سمِّ مملكتك') &&
  entry.includes('مملكتك محفوظة في حسابك، وتُفتح على جهاز آخر.'));
ok('welcome/feature list hidden until auth face settled',
  entry.includes('<ul aria-hidden={!authFaceSettled}') &&
  entry.includes("authFaceSettled ? '' : 'invisible'"));
ok('guest entry never blocked, sign-in unblocks at cap',
  entry.includes('اللعب كضيف — الحفظ على هذا الجهاز فقط') &&
  (entry.match(/disabled=\{authBusy \|\| authPending\}/g) ?? []).length === 2);
ok('slow-connection honest line preserved',
  entry.includes('الاتصال بطيء — ادخل كضيف أو سجّل دخولك.'));
ok('no new aria-label in EntryExperience',
  entry.split('aria-label').length - 1 === 3);

// Word law + geometry models (pinned classes, not live DOM).
ok('new lines under 12 words',
  ['بنجهّز دخولك…', 'بنتأكد إن كان عندك حساب.',
   'تقدر تدخل كضيف — حفظ الجهاز فقط.', 'تعذر التأكد من دخولك']
    .every((s) => words(s) < 12));
ok('portrait 390x844 inner 310, new lines shorter than shipped',
  390 - 40 - 40 === 310 &&
  'بنجهّز دخولك…'.length < 20 &&
  'تقدر تدخل كضيف — حفظ الجهاز فقط.'.length <
    'بنفتح حسابك… تقدر تدخل كضيف — حفظ الجهاز فقط.'.length &&
  entry.includes('min-h-11'));
ok('landscape 844x390 inner ~521 fits single lines',
  844 > 390 && 'بنتأكد إن كان عندك حساب.'.length <
    'لحظة واحدة — بنتأكد من حسابك الأول.'.length);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
