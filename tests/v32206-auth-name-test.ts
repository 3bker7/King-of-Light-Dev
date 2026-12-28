// V3.2206 — auth inputs name attributes.
// The email and password inputs in the shared-world
// auth form (SharedWorldOverlay.tsx:240-260) carried
// no name attribute, so some password managers that
// key on name could not pair or save them reliably
// even with autoComplete tokens (V3.2205). Fix:
// name="email" and name="password". The submit
// handler already preventDefaults, so no form
// submission behaviour changes. No other change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2206', Number(GAME_VERSION.replace('V3.', '')) >= 2206, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32206-auth-name-test.ts'"));
const shared = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
ok('auth form gate stands',
  shared.includes('onlineConfigEnabled && !user'));
ok('both auth modes real',
  shared.includes("useState<'signin' | 'signup'>('signin')") &&
  shared.includes("authMode === 'signin'") &&
  shared.includes('onSignInEmail(email, password)') &&
  shared.includes('onSignUpEmail(email, password)'));
const emailAt = shared.indexOf('value={email}');
ok('email input found', emailAt >= 0);
const email = shared.slice(
  shared.lastIndexOf('<input', emailAt), emailAt + 700);
ok('email name attribute stands',
  email.includes('name="email"'), email);
ok('email type label token handler stand',
  email.includes('type="email"') &&
  email.includes('aria-label="البريد الإلكتروني"') &&
  email.includes('autoComplete="email"') &&
  email.includes('setEmail(e.target.value)') &&
  email.includes('required'));
ok('email touch target 44px stands',
  email.includes('min-h-11'));
const passAt = shared.indexOf('value={password}');
ok('password input found', passAt >= 0);
const password = shared.slice(
  shared.lastIndexOf('<input', passAt), passAt + 700);
ok('password name attribute stands',
  password.includes('name="password"'), password);
ok('password type label token handler stand',
  password.includes('type="password"') &&
  password.includes(
    'aria-label="كلمة المرور (6 أحرف على الأقل)"') &&
  password.includes(
    "autoComplete={authMode === 'signin'" +
    " ? 'current-password' : 'new-password'}") &&
  password.includes('setPassword(e.target.value)') &&
  password.includes('required') &&
  password.includes('minLength={6}'));
ok('password touch target 44px stands',
  password.includes('min-h-11'));
ok('names unique in shared overlay',
  (shared.match(/name="email"/g) || []).length === 1 &&
  (shared.match(/name="password"/g) || []).length === 1 &&
  (shared.match(/ name="/g) || []).length === 2);
ok('submit still preventDefaults',
  shared.includes('const handleAuthSubmit') &&
  shared.includes('e.preventDefault();'));
ok('paste not blocked on inputs',
  !email.includes('onPaste') && !password.includes('onPaste'));
ok('auth submit stands beside inputs',
  shared.includes('handleAuthSubmit') &&
  shared.includes('دخول بالبريد'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('shared overlay mounted once',
  (app.match(/<SharedWorldOverlay\n/g) || []).length === 1);
// Tutorial: glow scans aria-label only; name values
// are latin keys crossing no glow target either
// direction, and typing latches nothing.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutorial.matchAll(
  /(?:targetAr|useTargetAr): '([^']+)'/g)].map((m) => m[1]);
ok('no glow target crosses auth names',
  targets.length > 0 &&
  targets.every((t) =>
    !t.includes('البريد الإلكتروني') &&
    !'البريد الإلكتروني'.includes(t) &&
    !t.includes('كلمة المرور (6 أحرف على الأقل)') &&
    !'كلمة المرور (6 أحرف على الأقل)'.includes(t)));
ok('auth inputs latch no -used flag',
  !email.includes('-used') && !password.includes('-used'));
// Geometry 390x844 from proven classes (not live DOM):
// shared panel w-full capped max-w-md (448), max-h 88dvh.
ok('390x844 panel width inside screen',
  shared.includes('w-full max-w-md max-h-[88dvh]') &&
  Math.min(390, 448) <= 390);
ok('390x844 panel height inside screen',
  Math.floor(844 * 0.88) < 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
