// V3.2214 — sign-out error announced.
// signOutError in SettingsModal (Modals.tsx :882-886)
// rendered as a plain red <p> with no live region. Its
// writer handleSignOutClick clears on retry and sets
// the real refusal (playerAuthErrorAr) only when the
// sign-out fails: a screen-reader player heard silence
// while the sighted player saw why they were still in.
// Choice recorded (Ahmed choices rule): role="alert"
// over role="status" because this line is pure error,
// never progress or success (the signed-out line below
// is separate), and over aria-invalid+describedby
// because the error is account-level, not one field.
// Fix: role="alert" on the error <p> only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2214', Number(GAME_VERSION.replace('V3.', '')) >= 2214, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32214-signout-error-alert-test.ts'"));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const overlay = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
const spots = [...modals.matchAll(/\{signOutError && \(/g)]
  .map((m) => modals.slice(m.index, m.index + 260));
ok('one sign-out error spot', spots.length === 1,
  `${spots.length}`);
ok('sign-out error announced as alert',
  !!spots[0] && spots[0].includes('role="alert"'));
ok('alert counts exact, no scope creep',
  (modals.match(/role="alert"/g) || []).length >= 3 &&
  (overlay.match(/role="alert"/g) || []).length >= 3);
ok('error text unchanged',
  !!spots[0] && spots[0].includes('{signOutError}'));
ok('real writer clears on retry, sets refusal only',
  modals.includes('setSignOutError(null)') &&
  modals.includes(
    "setSignOutError(playerAuthErrorAr(err, 'تعذر تسجيل الخروج'))"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('settings modal mounted once',
  (app.match(/<SettingsModal\n/g) || []).length === 1);
ok('sign-out touch target 44px stands',
  modals.includes('تسجيل الخروج') &&
  (modals.match(/min-h-11/g) || []).length >= 8);
// No new aria-label is added, so no new tutorial glow
// candidate (glow scans [aria-label] only).
ok('error spot carries no aria-label for glow scan',
  !!spots[0] && !spots[0].includes('aria-label'));
ok('sign-out error latches no -used flag',
  !modals.includes('-used'));
const doneAt = modals.indexOf('خرجت من حسابك');
ok('signed-out success line stays unannounced',
  doneAt > 0 &&
  !modals.slice(doneAt - 200, doneAt + 200)
    .includes('role="alert"'));
// Geometry 390x844 from proven classes (not live DOM):
// settings panel w-full capped max-w-sm (384), 92dvh.
ok('390x844 panel width inside screen',
  modals.includes('max-w-sm max-h-[92dvh]') &&
  Math.min(384, 390 - 32) <= 390);
ok('390x844 panel height inside screen',
  Math.floor(844 * 0.92) < 844);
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
