// V3.2207 — personal-goal progress bar name.
// The chosen personal-goal progressbar in
// Objectives.tsx carried role and values but no
// accessible name, so a screen reader announced a
// bare percentage with no "progress of what", unlike
// its named XP sibling above it. Fix: one attribute
// aria-label="تقدم هدفك الشخصي". No other change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2207', Number(GAME_VERSION.replace('V3.', '')) >= 2207, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32207-personal-goal-progress-name-test.ts'"));
const obj = readFileSync(
  'src/components/Objectives.tsx', 'utf8');
const labelAt = obj.indexOf('{pg.chosen.labelAr}');
ok('chosen goal block found', labelAt >= 0);
const block = obj.slice(labelAt, labelAt + 2200);
ok('progress bar role stands',
  block.includes('role="progressbar"'));
ok('progress bar named once in block',
  block.includes('aria-label="تقدم هدفك الشخصي"') &&
  (obj.match(/تقدم هدفك الشخصي/g) || []).length === 1);
ok('progress value formula stands',
  block.includes(
    'personalGoalMetric(state, pg.chosen.category)') &&
  block.includes('aria-valuemin={0}') &&
  block.includes('aria-valuemax={100}'));
ok('visible progress text stands',
  block.includes('personalGoalProgressAr('));
ok('named XP sibling stands',
  obj.includes('aria-label="خبرتك"'));
ok('claim button 44px stands',
  block.includes('min-h-[44px]') &&
  block.includes('استلم الجائزة'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('objectives mounted once',
  (app.match(/<Objectives\n/g) || []).length === 1);
// Tutorial glow scans aria-label only; the new name
// must cross no glow target either direction, and
// the bar itself latches no -used flag.
const tutorial = readFileSync('src/game/tutorial.ts', 'utf8');
const targets = [...tutorial.matchAll(
  /(?:targetAr|useTargetAr|doorTargetAr): '([^']+)'/g)]
  .map((m) => m[1]);
ok('no glow target crosses progress name',
  targets.length > 0 &&
  targets.every((t) =>
    !t.includes('تقدم هدفك الشخصي') &&
    !'تقدم هدفك الشخصي'.includes(t)));
ok('progress bar latches no -used flag',
  !block.includes('-used'));
// Geometry 390x844 from proven classes (not live DOM):
// panel w-[340px] capped calc(100vw-24px), max height
// calc(100dvh-176px).
ok('390x844 panel width inside screen',
  obj.includes('w-[340px] max-w-[calc(100vw-24px)]') &&
  Math.min(340, 390 - 24) <= 390);
ok('390x844 panel height inside screen',
  obj.includes('max-h-[calc(100dvh-176px)]') &&
  844 - 176 < 844);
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
