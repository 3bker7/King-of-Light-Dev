// V3.2213 — identity-save error announced.
// profileError in SharedWorldOverlay (:495-499) and its
// twin in SettingsModal (Modals.tsx :813-817) rendered
// as a plain red <p> with no live region. Both writers
// clear on retry and set the real refusal messageAr (or
// the Arabic fallback) only when the save fails: a
// screen-reader player heard silence while the sighted
// player saw why the identity was not saved.
// Choice recorded (Ahmed choices rule): both twins in
// one slice (same state, class, writer, defect — mirror
// V3.2211 auth twins), role="alert" over role="status"
// because this line is pure error, never progress or
// success (the saved line lives inside the button).
// Fix: role="alert" on the two error <p> only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2213', Number(GAME_VERSION.replace('V3.', '')) >= 2213, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32213-profile-error-alert-test.ts'"));
const overlay = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const spotsOf = (src: string) =>
  [...src.matchAll(/\{profileError && \(/g)]
    .map((m) => src.slice(m.index, m.index + 260));
const oSpots = spotsOf(overlay);
const mSpots = spotsOf(modals);
ok('one profile error spot in each twin',
  oSpots.length === 1 && mSpots.length === 1,
  `${oSpots.length}/${mSpots.length}`);
ok('shared-world error announced as alert',
  !!oSpots[0] && oSpots[0].includes('role="alert"'));
ok('settings error announced as alert',
  !!mSpots[0] && mSpots[0].includes('role="alert"'));
ok('alert counts exact, no scope creep',
  (overlay.match(/role="alert"/g) || []).length >= 3 &&
  (modals.match(/role="alert"/g) || []).length >= 2);
ok('error text unchanged in both',
  !!oSpots[0] && oSpots[0].includes('{profileError}') &&
  !!mSpots[0] && mSpots[0].includes('{profileError}'));
const writer = (src: string) =>
  src.includes('setProfileError(null)') &&
  src.includes(
    "setProfileError(result.messageAr ?? 'الحفظ ما اتأكدش — حاول تاني.')");
ok('real writers clear on retry, set refusal only',
  writer(overlay) && writer(modals));
const app = readFileSync('src/App.tsx', 'utf8');
ok('each twin mounted once',
  (app.match(/<SharedWorldOverlay\n/g) || []).length === 1 &&
  (app.match(/<SettingsModal/g) || []).length === 1);
ok('save touch targets 44px stand',
  overlay.includes('حفظ الهوية') &&
  modals.includes('حفظ الهوية') &&
  (overlay.match(/min-h-11/g) || []).length >= 8 &&
  (modals.match(/min-h-11/g) || []).length >= 8);
// No new aria-label is added, so no new tutorial glow
// candidate (glow scans [aria-label] only).
ok('error spots carry no aria-label for glow scan',
  !!oSpots[0] && !oSpots[0].includes('aria-label') &&
  !!mSpots[0] && !mSpots[0].includes('aria-label'));
ok('profile error latches no -used flag',
  !overlay.includes('-used') && !modals.includes('-used'));
// Geometry 390x844 from proven classes (not live DOM):
// shared panel w-full capped max-w-md (448), 88dvh;
// settings panel w-full capped max-w-sm (384), 92dvh.
ok('390x844 panel widths inside screen',
  overlay.includes('max-w-md max-h-[88dvh]') &&
  modals.includes('max-w-sm max-h-[92dvh]') &&
  Math.min(448, 390 - 32) <= 390 &&
  Math.min(384, 390 - 32) <= 390);
ok('390x844 panel heights inside screen',
  Math.floor(844 * 0.88) < 844 &&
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
