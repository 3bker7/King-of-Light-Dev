// V3.1428 — tutorial glow ring must light a visible place:
// locate took the first aria-label match even when folded/hidden
// (0x0) or the tutorial's own advisor figure, so the ring could
// sit on nothing or on itself instead of the explained place.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { pickGlowTarget } from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1428, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31428-tutorial-glow-visible-test.ts'"));

const cands = [
  { id: 'folded', label: 'المستشار — نصائح', w: 0, h: 0, insideTutorial: false },
  { id: 'figure', label: 'المستشار', w: 44, h: 56, insideTutorial: true },
  { id: 'button', label: 'المستشار — خطوة', w: 44, h: 44, insideTutorial: false },
];
ok('ring skips folded and own figure',
  pickGlowTarget(cands, 'المستشار')?.id === 'button');
ok('no visible place means no ring',
  pickGlowTarget(cands.slice(0, 2), 'المستشار') === null);
ok('other labels untouched',
  pickGlowTarget(cands, 'البورصة') === null);

const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay uses visible picker', overlay.includes('pickGlowTarget'));
ok('overlay marks itself', overlay.includes('data-tutorial-overlay'));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
