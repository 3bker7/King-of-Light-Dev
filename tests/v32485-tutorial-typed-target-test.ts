// V3.2485 — owner defect: tutorial guidance matched
// Arabic aria-label substrings, so a renamed/duplicated
// label silently broke the ring. Beats now carry one
// typed target (panel/card/place/none) with stable ids;
// DOM doors/cards publish data-tutorial-target and the
// overlay rings the exact typed element first. Guidance
// never completes a beat: done still comes only from
// the real flag/theme/placement.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { TUTORIAL_STEPS, tutorialBeats,
  tutorialTargetKey } from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const tut = readFileSync('src/game/tutorial.ts', 'utf8');
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2491', Number(GAME_VERSION.replace('V3.', '')) >= 2491, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32485-tutorial-typed-target-test.ts'));
ok('typed union declared',
  tut.includes("kind: 'panel'") && tut.includes("kind: 'card'") &&
  tut.includes("kind: 'place'") && tut.includes("kind: 'none'"));

const build = TUTORIAL_STEPS.find((s) => s.id === 'build-menu')!;
const beats = tutorialBeats(build, [], []);
ok('build beats typed panel/card/place',
  beats.map((b) => tutorialTargetKey(b.target)).join(',') ===
  'panel:category:food,card:well,place:well',
  beats.map((b) => tutorialTargetKey(b.target)).join(','));
ok('guidance alone completes nothing',
  beats.every((b) => !b.done));
const afterChoose = tutorialBeats(build, [],
  ['build-opened:food', 'theme-chosen:well']);
ok('place stays open until real placement',
  afterChoose[0].done && afterChoose[1].done &&
  !afterChoose[2].done);
const placed = tutorialBeats(build, ['well'],
  ['build-placed']);
ok('real placement completes place beat', placed[2].done);

const well = TUTORIAL_STEPS.find((s) => s.id === 'water-well')!;
const wbeats = tutorialBeats(well, [], []);
ok('theme step beats typed too',
  wbeats.map((b) => tutorialTargetKey(b.target)).join(',') ===
  'panel:category:food,card:well,place:well',
  wbeats.map((b) => tutorialTargetKey(b.target)).join(','));

ok('dock publishes card typed id',
  dock.includes('data-tutorial-target={`card:${id}`}'));
ok('dock publishes category typed id (both layouts)',
  (dock.match(/data-tutorial-target=\{`panel:category:\$\{cat\}`\}/g)
    ?? []).length === 2);
ok('overlay rings exact typed element first',
  overlay.includes('data-tutorial-target') &&
  overlay.includes('tutorialTargetKey'));
ok('place beat rings canvas mark, not DOM text',
  overlay.includes("beat?.target.kind === 'place'"));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
