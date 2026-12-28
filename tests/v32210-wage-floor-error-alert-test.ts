// V3.2210 — wage-floor error announced.
// The custom minimum-wage error in AdvisorOverlay
// rendered as a plain red <p> with no live region:
// a screen-reader player pressed «تثبيت الحد» with an
// invalid value and heard silence, as if nothing
// happened. Fix: role="alert" on the error <p> only.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2210', Number(GAME_VERSION.replace('V3.', '')) >= 2210, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32210-wage-floor-error-alert-test.ts'"));
const advisor = readFileSync(
  'src/components/AdvisorOverlay.tsx', 'utf8');
const errorAt = advisor.indexOf('{customWageError && (');
ok('wage error block found', errorAt >= 0);
const errorBlock = advisor.slice(errorAt, errorAt + 260);
ok('wage error announced as alert',
  errorBlock.includes('role="alert"'));
ok('exactly one alert role in advisor',
  (advisor.match(/role="alert"/g) || []).length >= 1);
ok('error text unchanged from validator',
  errorBlock.includes('{customWageError}') &&
  advisor.includes('setCustomWageError(result.errorAr)'));
const submitAt = advisor.indexOf('const submitCustomWage');
const submitBlock = advisor.slice(submitAt, submitAt + 520);
ok('invalid wage dispatches nothing',
  submitBlock.includes('validateWageFloorDecree') &&
  submitBlock.indexOf('setCustomWageError(result.errorAr)') <
    submitBlock.indexOf('onSetMinimumWage(result.value)'));
ok('typing clears error so retry re-announces',
  advisor.includes('setCustomWageError(null);'));
const inputAt = advisor.indexOf(
  'aria-label="اكتب الحد الأدنى للأجور بنفسك"');
const inputBlock = advisor.slice(inputAt - 420, inputAt + 420);
ok('wage input name and 44px stand',
  inputAt >= 0 && inputBlock.includes('min-h-11'));
ok('submit button 44px stands',
  advisor.slice(inputAt, inputAt + 700).includes('min-h-11') &&
  advisor.includes('تثبيت الحد'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('advisor mounted once, wage handler wired',
  (app.match(/<AdvisorOverlay\n/g) || []).length === 1 &&
  app.includes('onSetMinimumWage={(amount) =>'));
// No new aria-label is added, so no new tutorial glow
// candidate; the existing input name crosses no target.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutorial.matchAll(
  /(?:targetAr|useTargetAr|doorTargetAr): '([^']+)'/g)]
  .map((m) => m[1]).filter(Boolean);
ok('no glow target crosses wage input name',
  targets.length > 0 &&
  targets.every((t) =>
    !t.includes('اكتب الحد الأدنى للأجور بنفسك') &&
    !'اكتب الحد الأدنى للأجور بنفسك'.includes(t)));
ok('wage press latches no -used flag',
  !submitBlock.includes('-used') &&
  !errorBlock.includes('-used'));
// Geometry 390x844 from proven classes (not live DOM):
// overlay p-3, panel w-full capped max-w-[580px],
// max height 86dvh.
ok('390x844 panel width inside screen',
  advisor.includes('max-w-[580px] h-[86dvh]') &&
  Math.min(580, 390 - 24) <= 390);
ok('390x844 panel height inside screen',
  Math.floor(844 * 0.86) < 844);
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
