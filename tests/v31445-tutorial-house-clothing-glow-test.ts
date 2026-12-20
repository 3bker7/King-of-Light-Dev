// V3.1445 — house-work and clothing-family glow rings the
// build menu, where the practice building is actually built.
// Both steps rang the population chip («السكان») instead — a
// different place than the one explained and practiced, against
// Ahmed's order that the tutorial bubble lights the explained
// place (same class as V3.1427/V3.1438/V3.1439).
import { readFileSync } from 'node:fs';

const tutorial = await import('../src/game/tutorial');
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
const { GAME_VERSION } = await import('../src/game/updateGuard');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1445, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31445-tutorial-house-clothing-glow-test.ts'"));

const house = tutorial.tutorialStepById('house-work')!;
const clothing = tutorial.tutorialStepById('clothing-family')!;
ok('house practice is building a house', house.practiceTheme === 'house');
ok('clothing practice is clothing shop',
  clothing.practiceThemes?.includes('clothing_shop') === true);
// The defect: the ring lit the population chip, not the build
// menu where the player builds the house / clothing shop.
ok('house glow rings build menu', house.targetAr === 'قائمة البناء',
  house.targetAr);
ok('clothing glow rings build menu', clothing.targetAr === 'قائمة البناء',
  clothing.targetAr);

const candidates = [
  { label: 'السكان 12', w: 60, h: 44, insideTutorial: false },
  { label: 'قائمة البناء', w: 60, h: 52, insideTutorial: false },
];
ok('ring picks build menu for house',
  tutorial.pickGlowTarget(candidates, house.targetAr)?.label === 'قائمة البناء');
ok('ring picks build menu for clothing',
  tutorial.pickGlowTarget(candidates, clothing.targetAr)?.label === 'قائمة البناء');
ok('every line under 12 words',
  [house, clothing].every((s) =>
    s.textAr.split(/\s+/).length < 12 &&
    (s.practiceHintAr ?? '').split(/\s+/).length < 12));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
