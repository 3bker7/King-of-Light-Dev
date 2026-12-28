// V3.2455 — entry boot auth error must not survive a successful
// sign-in. EntryExperience runs two parallel boot legs: the Google
// redirect result and the auth-state subscription. Either leg's
// failure wrote authError unguarded and neither leg's success
// cleared it, so the card could flip to «حسابك جاهز» / «أهلاً
// بعودتك» with the red «تعذر الدخول بحساب Google» strip still
// under it (both orders). Fix: bootUserRef records the first boot
// user arrival, clears the strip then, and guards both boot-leg
// rejection writes; deliberate press writes (Google/sign-out) stay
// unguarded so a real press failure still shows. No economy/
// aria-label/-used/face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const entry = readFileSync('src/components/EntryExperience.tsx', 'utf8');
const css = readFileSync('src/index.css', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2455', Number(GAME_VERSION.replace('V3.', '')) >= 2455, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32455-entry-boot-auth-error-test.ts'));
ok('bootUserRef declared once beside authError',
  count(entry, 'const bootUserRef = useRef(false);') === 1 &&
  entry.indexOf('const bootUserRef = useRef(false);') >
    entry.indexOf('const [authError, setAuthError]'));
ok('first boot user arrival clears the strip exactly once',
  count(entry, 'if (!bootUserRef.current) {') === 1 &&
  entry.includes('bootUserRef.current = true;\n        setAuthError(null);'));
const noteAt = entry.indexOf('const noteBootUser');
ok('noteBootUser helper inside boot effect before both legs',
  noteAt >= 0 &&
  noteAt < entry.indexOf('void completeGoogleRedirectSignIn()') &&
  noteAt < entry.indexOf('const subscribe = () =>'));
ok('redirect success notes boot user',
  entry.indexOf('noteBootUser();', entry.indexOf('void completeGoogleRedirectSignIn()')) >
    entry.indexOf('void completeGoogleRedirectSignIn()') &&
  entry.indexOf('noteBootUser();', entry.indexOf('void completeGoogleRedirectSignIn()')) <
    entry.indexOf('.catch((err) => {', entry.indexOf('void completeGoogleRedirectSignIn()')));
ok('subscription user notes boot user',
  entry.includes('if (u) { noteBootUser(); clearAuthTimeoutFlags(); setAuthResolved(true); }'));
ok('exactly two noteBootUser calls (redirect + subscription)',
  count(entry, 'noteBootUser();') === 2,
  String(count(entry, 'noteBootUser();')));
ok('redirect rejection write guarded by boot user',
  entry.includes("if (!bootUserRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر الدخول بحساب Google'));"));
ok('subscription rejection write guarded by boot user',
  entry.includes("if (!bootUserRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر التأكد من دخولك'));"));
ok('exactly two guarded boot writes',
  count(entry, 'if (!bootUserRef.current) setAuthError(') === 2,
  String(count(entry, 'if (!bootUserRef.current) setAuthError(')));
ok('deliberate Google press write stays unguarded',
  entry.includes("      setAuthError(playerAuthErrorAr(err, 'تعذر الدخول بحساب Google'));"));
ok('deliberate sign-out press write stays unguarded',
  entry.includes("      setAuthError(playerAuthErrorAr(err, 'تعذر تسجيل الخروج'));"));
ok('press handlers still clear at start',
  count(entry, '\n    setAuthError(null);\n') === 2,
  String(count(entry, '\n    setAuthError(null);\n')));

// Geometry model (pinned classes, not live DOM): shell max-w-md
// (448) px-5, card w-full; landscape shell min(920,100%) grid
// 0.62fr/1.38fr gap 16 padding 16, card column 2 scrolls.
ok('portrait card 350',
  Math.min(448, 390) - 40 === 350 &&
  entry.includes('entry-shell entry-fade-up relative z-10 flex max-h-full w-full max-w-md flex-col items-center overflow-y-auto px-5 py-6'));
ok('landscape card column ~549 inside scroll',
  Math.round((844 - 32 - 16) * 1.38 / 2) === 549 &&
  css.includes('grid-template-columns: minmax(0, 0.62fr) minmax(0, 1.38fr);') &&
  css.includes('.entry-card {'));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
