// V3.2491 — typed coverage: every *-used tutorial step
// (JIT doors + use beats) and the welcome treasury door
// publish data-tutorial-target, so ring/guide never fall
// back to Arabic aria-label substring matching (owner
// defect: press does not take me / glow on everything).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  TUTORIAL_STEPS, tutorialBeats, tutorialTargetKey,
  tutorialUseDoorKey,
} from '../src/game/tutorial';
import { createFreshGameState, gameReducer } from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const walk = (d: string): string[] =>
  readdirSync(d).flatMap((n) => {
    const r = join(d, n);
    return statSync(r).isDirectory() ? walk(r) : [r];
  });
const src = walk('src').filter((f) => f.endsWith('.tsx'))
  .map(read).join('\n');
const published = (key: string) =>
  src.includes(`data-tutorial-target="${key}"`) ||
  src.includes(`data-tutorial-target={\`${key}\`}`);

ok('version at least V3.2491', Number(GAME_VERSION.replace('V3.', '')) >= 2491, GAME_VERSION);
ok('guard in curated list',
  read('scripts/run-tests.mjs')
    .includes('v32490-jit-typed-coverage-test.ts'));

// Every *-used step: open beat key + use beat key published,
// use-door key resolves to the same published door.
const usedSteps = TUTORIAL_STEPS.filter(
  (s) => s.practiceFlag?.endsWith('-used'));
ok('used steps enumerated', usedSteps.length >= 15,
  `${usedSteps.length}`);
for (const step of usedSteps) {
  const doorFlag = step.practiceFlag!.replace(/-used$/, '-opened');
  const beats = tutorialBeats(step, [], [], 2, false);
  const open = beats.find((b) => b.id === 'open');
  const openKey = open ? tutorialTargetKey(open.target) : '';
  ok(`${step.id} door published ${openKey}`,
    !!openKey && openKey !== 'none' && published(openKey));
  const useBeats = tutorialBeats(step, [], [doorFlag], 2, false);
  const use = useBeats.find((b) => b.id === 'use');
  const useKey = use ? tutorialTargetKey(use.target) : '';
  // Visit use is camera movement on canvas: honest none,
  // never a fake DOM ring.
  if (step.id === 'visit-kingdoms') {
    ok('visit use honest none', useKey === 'none', useKey);
  } else {
    ok(`${step.id} use published ${useKey}`,
      !!useKey && useKey !== 'none' && published(useKey));
  }
  ok(`${step.id} use-door resolves to door`,
    tutorialUseDoorKey(step.id) === openKey,
    `${tutorialUseDoorKey(step.id)} vs ${openKey}`);
}

// Welcome treasury: no beats, overlay must ring the typed
// gold door, and TopBar publishes it.
ok('treasury door published', published('panel:welcome-treasury'));
const overlay = read('src/components/TutorialOverlay.tsx');
ok('overlay rings typed treasury when beatless',
  overlay.includes("panel:welcome-treasury"));

// Shared doors are canonical, not duplicated keys:
// visit rides the world-map door, bank/offices ride palace.
const doorOf = (id: string) => {
  const step = TUTORIAL_STEPS.find((s) => s.id === id)!;
  const open = tutorialBeats(step, [], [], 2, false)
    .find((b) => b.id === 'open')!;
  return tutorialTargetKey(open.target);
};
ok('visit door is world-map door',
  doorOf('visit-kingdoms') === 'panel:world-map');
ok('bank door is bank door',
  doorOf('bank-wages') === 'panel:bank-wages');
ok('offices door is palace door',
  doorOf('palace-offices') === 'panel:palace');
ok('palace door published', published('panel:palace'));

// Guide law V3.2491: guide reveals/opens route only,
// never presses the target itself.
ok('guide never presses target',
  overlay.includes("action === 'open-door'") &&
  overlay.includes('route.click()'));

let sim = createFreshGameState();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as never);
ok('sim60 finite', Number.isFinite(sim.gold), String(sim.gold));

console.log(`\nv32490: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
