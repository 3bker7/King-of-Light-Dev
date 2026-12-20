// V3.1473 — the advisor first-step reason carries real line
// breaks (each line under 12 words) and the advisor panel
// renders them with whitespace-pre-line, but the main-screen
// advice pill in App rendered the same reasonAr in a plain
// span, collapsing the breaks into one long block on the
// player's face, against Ahmed's under-12-words law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveFirstStep, FOOD_SOURCE_THEME_IDS } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1473, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31473-advice-pill-reason-lines-test.ts'"));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// A real first step whose reason is multi-line short lines:
// fresh kingdom with every food source removed, level 1.
const fresh: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (const cube of fresh.cubes) {
  if (FOOD_SOURCE_THEME_IDS.includes(cube.themeId)) cube.themeId = null;
  if (FOOD_SOURCE_THEME_IDS.includes(cube.secondThemeId)) cube.secondThemeId = null;
}
const step: any = deriveFirstStep(fresh, 1);
ok('step is the no-food-source step', step.id === 'food_source', step.id);
console.log('STEP', step.id, JSON.stringify(step.reasonAr));
ok('first-step reason is multi-line', step.reasonAr.includes('\n'), step.reasonAr);
for (const [j, line] of step.reasonAr.split('\n').entries()) {
  const words = line.trim().split(/\s+/).filter(Boolean).length;
  ok(`reason line ${j + 1} under 12 words`, words < 12, `${words}: ${line}`);
}

// The main-screen advice pill must render the breaks, like
// the advisor panel already does for the same step.
const app = readFileSync('src/App.tsx', 'utf8');
ok('advice pill reason renders line breaks',
  /className="[^"]*whitespace-pre-line[^"]*">\{step\.reasonAr\}/.test(app));
const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
ok('advisor panel reason renders line breaks',
  /className="[^"]*whitespace-pre-line[^"]*">\{step\.reasonAr\}/.test(adv));

let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31473 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
