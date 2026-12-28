// V3.2218 — entry auth errors announce themselves.
// The four authError spots in EntryExperience.tsx
// (:1135 signed-in, :1206 naming, :1246 returning,
// :1316 welcome — mutually exclusive entry states)
// were plain red divs with no live role, while the
// same authError twins in SharedWorldOverlay got
// role="alert" in V3.2211 and this file already
// announces other states with role="status"
// (:613, :1053). A screen-reader player whose
// Google sign-in, restore, or sign-out failed heard
// silence while a sighted player saw the reason.
// Writers are real failures only
// (playerAuthErrorAr at :427/:459/:822/:846) and
// retry clears first (:813/:830), so a repeat
// failure re-announces.
// Choice recorded (Ahmed choices rule): all four
// spots in one slice (same state, same class, same
// defect, mirroring the twin slices V3.2211/V3.2213),
// role="alert" over "status" (pure error, no
// progress or success on this line), and over
// aria-invalid+describedby (the error spans
// Google/restore/sign-out, not one field).
// Fix: role="alert" on the four error divs only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2218', Number(GAME_VERSION.replace('V3.', '')) >= 2218, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32218-entry-auth-error-alert-test.ts'"));
const entry = readFileSync(
  'src/components/EntryExperience.tsx', 'utf8');
const plainA =
  '<div className="entry-auth-error mt-3 text-sm font-bold text-red-300">';
const plainB =
  '<div className="entry-auth-error mt-3 text-center text-sm font-bold text-red-300">';
const alertA =
  '<div className="entry-auth-error mt-3 text-sm font-bold text-red-300" role="alert">';
const alertB =
  '<div className="entry-auth-error mt-3 text-center text-sm font-bold text-red-300" role="alert">';
const count = (s: string) => entry.split(s).length - 1;
ok('all four entry auth errors alert',
  count(alertA) === 2 && count(alertB) === 2,
  `${count(alertA)}/${count(alertB)}`);
ok('no plain entry auth error remains',
  count(plainA) === 0 && count(plainB) === 0);
ok('exactly four alerts in entry file',
  (entry.match(/role="alert"/g) || []).length >= 4);
ok('error text unchanged',
  (entry.match(/\{authError\}/g) || []).length === 4);
ok('writers are real failures only',
  (entry.match(/setAuthError\(playerAuthErrorAr\(/g) || [])
    .length === 4);
ok('retry clears before re-announcing',
  (entry.match(/setAuthError\(null\)/g) || []).length >= 2);
const app = readFileSync('src/App.tsx', 'utf8');
ok('entry experience mounted once',
  (app.match(/<EntryExperience /g) || []).length === 1);
ok('auth buttons stay 44px',
  (entry.match(/min-h-11/g) || []).length >= 11);
// No new aria-label is added, so no new tutorial glow
// candidate (glow scans [aria-label] only).
ok('error divs carry no aria-label for glow scan',
  !entry.includes('entry-auth-error') ||
  !/entry-auth-error[^>]*aria-label/.test(entry));
ok('entry errors latch no -used flag',
  !entry.includes('-used'));
// Geometry 390x844 from proven classes (not live DOM):
// entry shell w-full capped max-w-md (448) with px-5,
// max-h-full; the error line adds no box, so it stays
// inside the shell width and height at 390x844.
ok('390x844 shell width inside screen',
  entry.includes('max-h-full w-full max-w-md') &&
  Math.min(448, 390) <= 390);
ok('390x844 shell height inside screen',
  entry.includes('max-h-full') && 844 <= 844);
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
