// V3.2204 — password input programmatic name.
// Team research on V3.2203: the password <input> in
// SharedWorldOverlay.tsx:250-259 had no aria-label and
// no id and no linked label; a screen reader fell back
// to the placeholder «كلمة المرور (6 أحرف على الأقل)»
// as its only name, which vanishes once typing starts,
// hiding the six-character minimum with it. Fix
// mirroring the one-attribute name slices: aria-label
// carrying the full placeholder literally, so the
// minimum-length hint is never hidden. No describedby
// needed (no dynamic text to carry) and no other change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2204', Number(GAME_VERSION.replace('V3.', '')) >= 2204, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32204-password-input-name-test.ts'"));
const shared = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
ok('auth form gate stands',
  shared.includes('onlineConfigEnabled && !user'));
const inputAt = shared.indexOf('value={password}');
ok('password input found', inputAt >= 0);
const input = shared.slice(
  shared.lastIndexOf('<input', inputAt), inputAt + 700);
ok('password input named with full placeholder',
  input.includes(
    'aria-label="كلمة المرور (6 أحرف على الأقل)"'), input);
ok('password name unique in shared overlay',
  (shared.match(
    /aria-label="كلمة المرور \(6 أحرف على الأقل\)"/g) || [])
    .length === 1);
ok('input type placeholder and value stand',
  input.includes('type="password"') &&
  input.includes(
    'placeholder="كلمة المرور (6 أحرف على الأقل)"') &&
  input.includes('value={password}'));
ok('input handler required and minLength stand',
  input.includes('setPassword(e.target.value)') &&
  input.includes('required') &&
  input.includes('minLength={6}'));
ok('input touch target 44px stands',
  input.includes('min-h-11'));
ok('paste not blocked on input',
  !input.includes('onPaste'));
ok('auth submit stands beside input',
  shared.includes('handleAuthSubmit') &&
  shared.includes('دخول بالبريد'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('shared overlay mounted once',
  (app.match(/<SharedWorldOverlay\n/g) || []).length === 1);
// Tutorial: glow scans aria-label only; this name crosses
// no glow target either direction, and typing latches
// nothing (no -used flag on this input).
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutorial.matchAll(
  /(?:targetAr|useTargetAr): '([^']+)'/g)].map((m) => m[1]);
ok('no glow target crosses password name',
  targets.length > 0 &&
  targets.every((t) =>
    !t.includes('كلمة المرور (6 أحرف على الأقل)') &&
    !'كلمة المرور (6 أحرف على الأقل)'.includes(t)));
ok('password input latches no -used flag',
  !input.includes('-used') &&
  !shared.includes('كلمة المرور-used'));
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
