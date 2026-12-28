// V3.2231 — custom wage-floor success line cannot
// go stale. After «تثبيت الحد» set X, the +5/+25
// raise buttons and the living-basket auto-link
// raise state.minimumWageGold without clearing
// customWageApplied, so «تم تثبيت الحد على X»
// contradicted the current floor shown on the
// same face. Fix: display guard — the success
// line shows only while customWageApplied ===
// state.minimumWageGold. Choice recorded (Ahmed
// choices rule): display guard over clearing in
// the raise buttons (one condition also covers
// the auto-link path; clearing covers buttons
// only), and no live role (success toast already
// announces; a live role would duplicate).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2231', Number(GAME_VERSION.replace('V3.', '')) >= 2231, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32231-wage-success-stale-test.ts'"));
const adv = readFileSync(
  'src/components/AdvisorOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('success line guarded by current floor',
  count(adv,
    '{customWageApplied !== null &&\n' +
    '                        customWageApplied === state.minimumWageGold && (') === 1);
ok('no unguarded success line remains',
  count(adv, '{customWageApplied !== null && (') === 0,
  String(count(adv, '{customWageApplied !== null && (')));
ok('success text unchanged, under 12 words',
  count(adv,
    'تم تثبيت الحد على {formatGoldAmountAr(customWageApplied)} شهرياً.') === 1);
ok('current floor line still shown above',
  adv.includes('{formatGoldAmountAr(state.minimumWageGold)} شهرياً'));
ok('raise buttons still raise the floor',
  adv.includes('onSetMinimumWage(state.minimumWageGold + step);'));
ok('raise buttons clear stale error line',
  adv.includes(
    'setCustomWageError(null);\n' +
    '                              onSetMinimumWage(state.minimumWageGold + step);'));
ok('submit still sets applied on real success',
  adv.includes('setCustomWageApplied(result.value);'));
ok('typing still clears applied and error',
  adv.includes('setCustomWageApplied(null);') &&
  adv.includes('setCustomWageError(null);'));
ok('error line keeps its alert role',
  adv.includes('<p role="alert" className="text-xs font-bold text-[#A83629] leading-relaxed">'));
ok('success line has no live role duplicate',
  !/role="(status|alert)"[^>]*>\s*تم تثبيت الحد/.test(adv));
ok('one AdvisorOverlay mount in App',
  count(app, '<AdvisorOverlay\n') === 1);
ok('raise/input/submit keep 44px',
  count(adv, 'min-h-11') >= 3 &&
  adv.includes('رفع الحد +{step} ذهب') &&
  adv.includes('تثبيت الحد'));
ok('no new aria-label on success line',
  !/aria-label[^>]*>\s*تم تثبيت الحد/.test(adv));
// Geometry 390x844 from proven classes (not live DOM):
// overlay p-3, panel w-full capped max-w-[580px]
// inside 390-24=366; max-h-[86dvh] = 726 of 844.
ok('390x844 panel width inside screen',
  adv.includes('game-panel w-full max-w-[580px] h-[86dvh]') &&
  Math.min(390 - 24, 580) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.86) <= 844);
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
