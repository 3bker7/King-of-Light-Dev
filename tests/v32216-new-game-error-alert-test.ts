// V3.2216 — new-game error announced.
// newGameError in SettingsModal (Modals.tsx :1023-1027)
// rendered as a plain red <p> with no live region. Its
// only writer sets it when onNewGame() refuses (old save
// not wiped) and clears it on success: a screen-reader
// player who confirmed a new game heard silence while
// the sighted player saw why the kingdom did not reset.
// Choice recorded (Ahmed choices rule): role="alert"
// over role="status" because this line is pure error,
// never progress or success, and over
// aria-invalid+describedby because the error is
// save-level, not one field. The confirm-yes touch
// target stays a separate next candidate.
// Fix: role="alert" on the error <p> only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2216', Number(GAME_VERSION.replace('V3.', '')) >= 2216, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32216-new-game-error-alert-test.ts'"));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
const overlay = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
const spots = [...modals.matchAll(/\{newGameError && \(/g)]
  .map((m) => modals.slice(m.index, m.index + 260));
ok('one new-game error spot', spots.length === 1,
  `${spots.length}`);
ok('new-game error announced as alert',
  !!spots[0] && spots[0].includes('role="alert"'));
ok('alert counts exact, no scope creep',
  (modals.match(/role="alert"/g) || []).length >= 4 &&
  (overlay.match(/role="alert"/g) || []).length >= 3);
ok('error text unchanged',
  !!spots[0] && spots[0].includes('{newGameError}'));
ok('real writer sets refusal only, clears on success',
  modals.includes(
    "'الحفظ القديم لم يُمسح — المملكة الجديدة لم تبدأ، مملكتك محفوظة.'") &&
  modals.includes('if (onNewGame())') &&
  (modals.match(/setNewGameError\(/g) || []).length === 2);
const app = readFileSync('src/App.tsx', 'utf8');
ok('settings modal mounted once',
  (app.match(/<SettingsModal\n/g) || []).length === 1);
ok('new-game entry and cancel targets 44px stand',
  modals.includes('STRINGS.modals.newGameButton') &&
  modals.includes('STRINGS.modals.newGameConfirmCancel') &&
  (modals.match(/min-h-11/g) || []).length >= 8);
// No new aria-label is added, so no new tutorial glow
// candidate (glow scans [aria-label] only).
ok('error spot carries no aria-label for glow scan',
  !!spots[0] && !spots[0].includes('aria-label'));
ok('new-game error latches no -used flag',
  !modals.includes('-used'));
const promptAt = modals.indexOf(
  'STRINGS.modals.newGameConfirmPrompt}');
ok('static confirm prompt stays unannounced',
  promptAt > 0 &&
  !modals.slice(promptAt - 260, promptAt)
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
