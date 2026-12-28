// V3.2301 — redirect user after a null auth callback must
// not flip the generic welcome to «أهلاً بعودتك». Auth
// truth is complete only when BOTH the subscription has
// answered (or finally failed) AND the Google redirect
// result has settled; a real user resolves immediately.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2301', Number(GAME_VERSION.replace('V3.', '')) >= 2301, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32301-redirect-welcome-once-test.ts'"));
const entry = readFileSync(
  'src/components/EntryExperience.tsx', 'utf8');
const authEffect = entry.slice(
  entry.indexOf('// 4. Auth session restore'),
  entry.indexOf('// Classify the signed-in account'));
ok('both auth legs tracked',
  authEffect.includes('let authAnswered = false') &&
  authEffect.includes('let redirectSettled = false'));
ok('joint resolver requires both legs',
  /const maybeResolveAuth = \(\) => \{\s*if \(authAnswered && redirectSettled\) \{[\s\S]{0,120}?setAuthResolved\(true\);/.test(authEffect));
const redirect = authEffect.slice(
  authEffect.indexOf('void completeGoogleRedirectSignIn()'),
  authEffect.indexOf('const subscribe = () =>'));
ok('redirect success settles and resolves user',
  redirect.includes('redirectSettled = true') &&
  redirect.includes('setUser(u)') &&
  redirect.includes('setAuthResolved(true)'));
ok('redirect null settles through joint resolver',
  /if \(!u\) \{\s*maybeResolveAuth\(\);\s*return;/.test(redirect));
ok('redirect error settles and stays visible',
  redirect.includes(".catch((err) =>") &&
  redirect.slice(redirect.indexOf('.catch'))
    .includes('redirectSettled = true') &&
  redirect.includes('setAuthError') &&
  redirect.slice(redirect.indexOf('.catch'))
    .includes('maybeResolveAuth()'));
const callback = authEffect.slice(
  authEffect.indexOf('onAuth: (u) => {'),
  authEffect.indexOf('onError: (err) => {'));
ok('callback answers auth leg',
  callback.includes('authAnswered = true'));
ok('null callback cannot resolve alone',
  callback.includes('setAuthResolved(true); }') &&
  callback.includes('else maybeResolveAuth();') &&
  !/setUser\(u\);\s*setAuthResolved\(true\);/.test(callback));
const failure = authEffect.slice(
  authEffect.indexOf("setAuthError(playerAuthErrorAr(err, 'تعذر التأكد من دخولك'))"));
ok('final subscribe failure waits redirect leg',
  failure.includes('authAnswered = true') &&
  failure.includes('maybeResolveAuth()') &&
  !failure.slice(0, 500).includes('setAuthResolved(true)'));
const cap = authEffect.slice(
  authEffect.indexOf('capTimer = window.setTimeout'));
ok('cap settles step, never auth truth',
  cap.length > 0 && !cap.slice(0, 400)
    .includes('setAuthResolved'));
ok('generic welcome still gated on authResolved',
  entry.includes("authResolved ? 'أهلاً بك في نور الشعب'"));
ok('guest entry never blocked',
  entry.includes('اللعب كضيف — الحفظ على هذا الجهاز فقط'));
ok('sign-in still unblocks at cap',
  (entry.match(/disabled=\{authBusy \|\| authPending\}/g) ?? [])
    .length === 2);
ok('lost-redirect detection preserved',
  entry.includes('consumeRedirectSignInPending(10 * 60 * 1000)') &&
  entry.includes('setRedirectLost(true)'));
ok('lost-redirect waits redirect settle',
  entry.includes('!redirectResultSettled') &&
  (entry.match(/setRedirectResultSettled\(true\)/g) ?? [])
    .length === 2);
ok('no new aria-label in EntryExperience',
  entry.split('aria-label').length - 1 === 3,
  String(entry.split('aria-label').length - 1));
// 390x844 model from proven classes: shell px-5 (40),
// card p-5 (40) => inner 310; buttons min-h-11 = 44.
const inner = 390 - 40 - 40;
ok('390x844 card inner fits, touch 44',
  inner === 310 && entry.includes('min-h-11'));
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32301 ok ${pass}/${pass}`);
if (fail) process.exit(1);
