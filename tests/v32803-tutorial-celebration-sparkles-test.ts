// V3.2803 — slim bar dropped the celebration sparkle burst
// (CSS remained, JSX gone) against «مفيش تاثير» law; welcome
// is practice treasury-opened since V3.2747, not فهمت alone.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2803',
  Number(GAME_VERSION.replace('V3.', '')) >= 2803, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32803-tutorial-celebration-sparkles-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const welcome = tut.tutorialStepById('welcome-treasury');
ok('welcome practice treasury-opened', welcome?.practiceFlag === 'treasury-opened');
ok('welcome not done before flag', tut.practiceDone(welcome, [], []) === false);
ok('welcome done on flag', tut.practiceDone(welcome, [], ['treasury-opened']) === true);
const ov = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('sparkle burst rendered while celebrating',
  /\{celebrating && \(/.test(ov) && ov.includes('tutorial-sparkles pointer-events-none'));
ok('sparkles aria-hidden', /tutorial-sparkles[^>]*aria-hidden|aria-hidden[^>]*tutorial-sparkles/.test(ov));
const t = readFileSync('tests/v32069-tutorial-press-celebration-test.ts', 'utf8');
ok('neighbour no exact old version pin', !/GAME_VERSION === 'V3\./.test(t));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
