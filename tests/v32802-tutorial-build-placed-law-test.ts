// V3.2802 — v32084 pinned build-used finish + any-card
// label. Current law: open food door -> choose well card
// -> place on mark, finish only on build-placed; typed
// card glows, untyped wide-short container never does.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2802',
  Number(GAME_VERSION.replace('V3.', '')) >= 2802, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32802-tutorial-build-placed-law-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const menu = tut.tutorialStepById('build-menu');
ok('practice flag build-placed', menu?.practiceFlag === 'build-placed');
ok('use label well card', menu?.useLabelAr === 'اختر بطاقة بئر ماء');
const opened = tut.tutorialBeats(menu, [], ['build-opened:food'], 1);
ok('opened alone leaves choose current',
  tut.currentTutorialBeat(opened)?.id === 'choose', JSON.stringify(opened));
const placed = tut.tutorialBeats(menu, [],
  ['build-opened:food', 'build-used', 'build-placed'], 1);
ok('build-placed finishes every beat',
  tut.currentTutorialBeat(placed) === null, JSON.stringify(placed));
const sheet = { x: 0, y: 470, w: 390, h: 374 };
const card = { label: 'بطاقة بناء بئر ماء', x: 16, y: 500, w: 358, h: 84,
  vw: 390, vh: 844, clip: sheet, insideTutorial: false, disabled: false, card: true };
ok('typed card glows', tut.pickGlowTarget([card], 'بطاقة بناء')?.label === card.label);
ok('untyped wide-short never glows',
  tut.pickGlowTarget([{ ...card, card: false }], 'بطاقة بناء') === null);
const t = readFileSync('tests/v32084-tutorial-build-used-card-only-test.ts', 'utf8');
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
