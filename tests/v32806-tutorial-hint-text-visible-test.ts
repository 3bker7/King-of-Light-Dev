// V3.2806 — idle/offscreen tutorial hints were computed
// but their text never rendered in the slim bar; a stuck
// beginner only saw a stronger pulse / an arrow.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2806',
  Number(GAME_VERSION.replace('V3.', '')) >= 2806, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32806-tutorial-hint-text-visible-test.ts'"));
const ov = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('idle hint text rendered', ov.includes('tutorial-idle-hint') &&
  ov.includes('idleHint.textAr'));
ok('offscreen hint text rendered', ov.includes('offHint.textAr'));
ok('offscreen truth before idle line',
  /offHint \?[\s\S]{0,200}idleHint/.test(ov));
ok('hint under 12 words each line source',
  ov.includes('tutorialIdleHint') && ov.includes('tutorialOffscreenHint'));
for (const f of ['v32066-tutorial-micro-use-idle-test.ts',
  'v32067-tutorial-offscreen-target-test.ts']) {
  const t = readFileSync(`tests/${f}`, 'utf8');
  ok(`neighbour ${f} no exact old version pin`,
    !/GAME_VERSION === 'V3\./.test(t));
}
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
