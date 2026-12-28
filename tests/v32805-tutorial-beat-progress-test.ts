// V3.2805 — slim bar hid beat progress entirely; beginner
// could not see open/choose/place advancing. Small
// tutorial-beats progress marks in bar, done vs current.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2805',
  Number(GAME_VERSION.replace('V3.', '')) >= 2805, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32805-tutorial-beat-progress-test.ts'"));
const ov = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('beat progress marks rendered', ov.includes('tutorial-beats'));
ok('marks from real beats', /beats\.map\(\(b\)/.test(ov) && ov.includes('b.done'));
ok('marks labelled for reader', ov.includes('aria-label="تقدم الخطوة"'));
const t = readFileSync('tests/v32065-tutorial-sub-beats-test.ts', 'utf8');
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
