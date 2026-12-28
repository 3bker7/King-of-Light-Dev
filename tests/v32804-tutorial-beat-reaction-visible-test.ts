// V3.2804 — beat reaction computed but never rendered in
// slim bar («مفيش ديناميكية»): completing a beat must show
// «تمام، شفتك! اللي بعده: …» live, only after real progress.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2804',
  Number(GAME_VERSION.replace('V3.', '')) >= 2804, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32804-tutorial-beat-reaction-visible-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const bourse = tut.tutorialStepById('bourse-trade');
const rf = tut.tutorialBeatReactionAr(
  tut.tutorialBeats(bourse, [], ['bourse-opened'], 2)) ?? '';
ok('flag open reaction names use at level 2',
  rf.includes(bourse.useLabelAr), rf);
const ov = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('beat line rendered after real progress',
  ov.includes("reaction === 'waiting' && beatReaction"));
ok('beat line pops', ov.includes('tutorial-beat-pop'));
const t = readFileSync('tests/v32070-tutorial-beat-reaction-test.ts', 'utf8');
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
