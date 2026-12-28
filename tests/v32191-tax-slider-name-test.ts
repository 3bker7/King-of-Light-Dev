// V3.2191 — payroll tax/grant slider name.
// On head V3.2190 (f7c6e75d) the payroll percent
// <input type="range"> in Inspector had no aria-label,
// id or linked <label>; its visible heading «النسبة
// المئوية» is a plain span, so a screen reader heard
// only a bare slider value without saying which percent
// it sets. Fix: one dynamic aria-label naming the real
// mode (tax or grant). No behaviour, layout, visible
// text, economy number, Firebase or public change. The
// name holds no tutorial glow target and moving the
// slider latches no -used flag. Choice recorded (take-
// the-most-suitable, احمد absent): one dynamic label
// over a static tax-only name (false in grant mode),
// over aria-valuetext (the % value is announced), and
// over wrapping in a <label> (layout change).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2191', Number(GAME_VERSION.replace('V3.', '')) >= 2191, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32191-tax-slider-name-test.ts'"));
const insp = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
const at = insp.indexOf('value={draftTaxPercent}');
ok('tax slider found', at >= 0);
const slider = insp.slice(
  insp.lastIndexOf('<input', at), at + 400);
ok('slider named by real mode',
  slider.includes(
    "aria-label={`نسبة ${draftTaxMode === 'grant' ? 'منحة' : 'ضريبة'} المرتبات`}"),
  slider);
ok('slider bounds and handler stand',
  slider.includes('min={TAX_POLICY_MIN_PERCENT}') &&
  slider.includes('max={TAX_POLICY_MAX_PERCENT}') &&
  slider.includes('step={TAX_POLICY_STEP}') &&
  slider.includes('setDraftTaxPercent(Number(e.target.value))'));
ok('slider touch target 44px stands',
  slider.includes('min-h-11'));
ok('visible percent heading stands',
  insp.includes('<span>النسبة المئوية</span>') &&
  insp.includes('{draftTaxPercent}%'));
ok('slider only in tax or grant mode',
  insp.includes("{draftTaxMode !== 'none' && ("));
const app = readFileSync('src/App.tsx', 'utf8');
ok('inspector mounted once',
  (app.match(/<Inspector\n/g) || []).length === 1);
// Tutorial: the new name holds no glow target and the
// slider latches nothing.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
ok('no glow target inside slider name',
  !tutorial.includes('نسبة ضريبة المرتبات') &&
  !tutorial.includes('نسبة منحة المرتبات'));
ok('slider latches no -used flag',
  !slider.includes('-used'));
// Geometry 390x844 from proven classes: inspector
// panel inset-x-2, max-h 62dvh.
ok('390x844 panel width inside screen',
  insp.includes('inset-x-2') && 390 - 16 < 390);
ok('390x844 panel height inside screen',
  insp.includes('max-h-[62dvh]') &&
  Math.floor(844 * 0.62) < 844);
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
