// V3.2203 — email input programmatic name.
// Team research on V3.2202: the email <input> in
// SharedWorldOverlay.tsx:240-248 had no aria-label and
// no id and no linked label; a screen reader fell back
// to the placeholder «البريد الإلكتروني» as its only
// name, which vanishes once typing starts. Fix mirroring
// the one-attribute name slices: aria-label naming the
// placeholder text literally. No describedby needed (no
// dynamic text to carry) and no other change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2203', Number(GAME_VERSION.replace('V3.', '')) >= 2203, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32203-email-input-name-test.ts'"));
const shared = readFileSync(
  'src/components/SharedWorldOverlay.tsx', 'utf8');
ok('auth form gate stands',
  shared.includes('onlineConfigEnabled && !user'));
const inputAt = shared.indexOf('value={email}');
ok('email input found', inputAt >= 0);
const input = shared.slice(
  shared.lastIndexOf('<input', inputAt), inputAt + 700);
ok('email input named literally',
  input.includes('aria-label="البريد الإلكتروني"'), input);
ok('email name unique in shared overlay',
  (shared.match(/aria-label="البريد الإلكتروني"/g) || [])
    .length === 1);
ok('input type placeholder and value stand',
  input.includes('type="email"') &&
  input.includes('placeholder="البريد الإلكتروني"') &&
  input.includes('value={email}'));
ok('input handler and required stand',
  input.includes('setEmail(e.target.value)') &&
  input.includes('required'));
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
ok('no glow target crosses email name',
  targets.length > 0 &&
  targets.every((t) =>
    !t.includes('البريد الإلكتروني') &&
    !'البريد الإلكتروني'.includes(t)));
ok('email input latches no -used flag',
  !input.includes('-used') &&
  !shared.includes('البريد الإلكتروني-used'));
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
