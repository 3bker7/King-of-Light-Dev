// V3.2454 — authError epoch race: an auth result that lands after
// shared-world close/new-reign/golden-restore must not revive the
// cleared red strip. V3.2450 clears authError on four close paths
// and on manual-sync success, but every post-await write was
// unguarded: sign-in/sign-up/Google/sign-out catch writes and the
// manual-sync .then writes land whenever the network answers, and
// X/backdrop/Escape stay enabled during authBusy — closing during
// the await cleared the strip, then the late reply wrote it back
// over the empty form on reopen (and a late sync success could
// clear a newer attempt's error). Fix (V3.2452/V3.2453 pattern):
// authEpochRef beside the state; each auth handler captures
// ++epoch at start (a newer attempt silences an older one), every
// close clear bumps the epoch, the five post-await handler writes
// are epoch-guarded; manual sync captures the epoch WITHOUT
// bumping (it must not silence a concurrent auth attempt's error)
// and guards both .then writes. Hydration writes stay unguarded on
// purpose: boot/cloud-save truth must surface whenever the panel
// opens. No economy/aria-label/-used/face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;

ok('version at least V3.2454', Number(GAME_VERSION.replace('V3.', '')) >= 2454, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32454-auth-error-epoch-race-test.ts'));
ok('epoch ref declared once beside authError before closeFullPanelByKind',
  count(app, 'const authEpochRef = useRef(0);') === 1 &&
  app.indexOf('const authEpochRef = useRef(0);') >
    app.indexOf('const [authError, setAuthError]') &&
  app.indexOf('const authEpochRef = useRef(0);') <
    app.indexOf('const closeFullPanelByKind'));
ok('four handlers capture a fresh epoch at start',
  count(app, 'const epoch = ++authEpochRef.current;') === 4,
  String(count(app, 'const epoch = ++authEpochRef.current;')));
for (const h of ['handleSignInEmail', 'handleSignUpEmail',
  'handleSignInGoogle', 'handleSignOutWorld']) {
  const at = app.indexOf(`const ${h}`);
  ok(`${h} captures epoch before its first await`,
    at >= 0 &&
    app.indexOf('const epoch = ++authEpochRef.current;', at) > at &&
    app.indexOf('const epoch = ++authEpochRef.current;', at) <
      app.indexOf('await ', at));
}
ok('sign-in catch write epoch-guarded',
  app.includes("if (epoch === authEpochRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر تسجيل الدخول'));"));
ok('sign-up catch write epoch-guarded',
  app.includes("if (epoch === authEpochRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر إنشاء الحساب'));"));
ok('google catch write epoch-guarded',
  app.includes("if (epoch === authEpochRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر الدخول بحساب Google'));"));
ok('sign-out upload-failure write epoch-guarded',
  app.includes("if (epoch === authEpochRef.current) setAuthError('تعذر الحفظ قبل الخروج — لسه داخل حسابك');"));
ok('sign-out catch write epoch-guarded',
  app.includes("if (epoch === authEpochRef.current) setAuthError(playerAuthErrorAr(err, 'تعذر تسجيل الخروج'));"));
ok('exactly five epoch-guarded handler writes',
  count(app, 'if (epoch === authEpochRef.current) setAuthError(') === 5,
  String(count(app, 'if (epoch === authEpochRef.current) setAuthError(')));
ok('manual sync captures epoch without bumping',
  count(app, 'const epoch = authEpochRef.current;') === 1 &&
  app.indexOf('const epoch = authEpochRef.current;') >
    app.indexOf('const handleSyncCloudNow') &&
  app.indexOf('const epoch = authEpochRef.current;') <
    app.indexOf('void uploadCloudSave', app.indexOf('const handleSyncCloudNow')));
ok('sync success clear epoch-guarded',
  app.includes('if (res.ok && epoch === authEpochRef.current && worldToken === worldFetchTokenRef.current) setAuthError(null);'));
ok('sync failure write epoch-guarded',
  app.includes('if (!res.ok && epoch === authEpochRef.current && worldToken === worldFetchTokenRef.current) {'));
ok('four close clears still present with epoch bumps',
  count(app, 'setAuthError(null); authEpochRef.current++;') +
    count(app, 'setAuthError(null); promoEpochRef.current++; authEpochRef.current++;') +
    count(app, 'setAuthError(null); setReferralMessageAr(null); promoEpochRef.current++; referralEpochRef.current++; authEpochRef.current++;') === 4,
  String(count(app, 'authEpochRef.current++;')));
ok('sign-out success clears and bumps epoch (late sync cannot write over guest form)',
  app.includes('setAuthError(null); promoEpochRef.current++; referralEpochRef.current++; authEpochRef.current++;'));
ok('exactly five epoch bumps (four closes + sign-out success)',
  count(app, 'authEpochRef.current++;') === 5,
  String(count(app, 'authEpochRef.current++;')));
ok('hydration writes unguarded (boot truth surfaces on open)',
  count(app, "setAuthError('تعذر قراءة حفظ حسابك") === 2 &&
  app.includes("setAuthError('تعذر حفظ مملكتك في حسابك"));
ok('deferred sign-out write stays synchronous unguarded',
  app.includes('setAuthError(LATE_CLOUD_SAVE_DEFERRED_AR);'));

// Geometry model (pinned classes, not live DOM): shared-world panel
// w-full max-w-md (448), max-lg cap calc(100dvh-152px), wrapper p-4.
ok('portrait panel 358 cap 692',
  Math.min(448, 390 - 32) === 358 && 844 - 152 === 692 &&
  modals.includes('max-w-md max-h-[92dvh] max-lg:max-h-[calc(100dvh-152px)]'));
ok('landscape panel 448 cap 238',
  Math.min(448, 844 - 32) === 448 && 390 - 152 === 238);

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
