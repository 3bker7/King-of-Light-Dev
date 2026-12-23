// V3.1438 — «الأرض والتوسع» glow rings the provinces place.
// The land-expansion just-in-time step opens when the player
// first opens the provinces panel, but its glow target was the
// build menu («قائمة البناء») — the ring lit a different place
// than the one explained, and the provinces chip itself carried
// no aria-label for the ring to find. Ahmed's order: the glow
// bubble lights the explained place itself.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as tut from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1438, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31438-tutorial-land-glow-test.ts'"));

const step = tut.tutorialStepById('land-expansion');
ok('land step exists', !!step);
ok('land step triggered by provinces', step?.trigger === 'provinces');
ok('land step rings provinces, not build menu',
  step?.targetAr === 'الولايات', step?.targetAr);
ok('land step text under 12 words',
  (step?.textAr.split(/\s+/).length ?? 99) < 12, step?.textAr);
ok('land step hint under 12 words',
  ((step?.practiceHintAr ?? '').split(/\s+/).length) < 12,
  step?.practiceHintAr);

// The provinces chip carries the label the ring searches for.
const panel = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
ok('provinces chip labelled for the ring',
  panel.includes('aria-label="الولايات"'));

// Ring picker: visible provinces chip wins; folded/absent and
// the tutorial's own figure never ring (V3.1428 law holds).
const cand = (label: string, w: number, h: number, inside = false) =>
  ({ label, w, h, insideTutorial: inside });
ok('ring picks visible provinces chip',
  tut.pickGlowTarget(
    [cand('قائمة البناء', 60, 44), cand('الولايات', 90, 44)],
    step?.targetAr ?? '')?.label === 'الولايات');
ok('ring skips folded provinces chip',
  tut.pickGlowTarget([cand('الولايات', 0, 0)],
    step?.targetAr ?? '') === null);

// No other tutorial step lost its target in this slice.
ok('build steps still ring build menu',
  tut.tutorialStepById('build-menu')?.targetAr === 'الغذاء والزراعة');
ok('palace step still rings offices grid',
  tut.tutorialStepById('palace-offices')?.targetAr === 'مكاتب المملكة');

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);
ok('no tutorial gold without claim', !(sim.tutorialClaimed?.length > 0));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
