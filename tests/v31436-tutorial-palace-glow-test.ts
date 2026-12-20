// V3.1436 — palace-offices tutorial glow. The «مكاتب المملكة»
// just-in-time step rings by aria-label, but its target was the
// bank's label («قصر الشعب وبنك الشعب»): that label lives only
// on the bank panel, which is closed when the palace card opens
// the step — so the glow ring never appeared on the offices the
// step explains, against Ahmed's «فقاعة تضيء على مكان الشرح».
// The offices grid in the palace card now carries its own label
// and the step rings it.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { TUTORIAL_STEPS, pickGlowTarget, practiceDone } from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1436, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31436-tutorial-palace-glow-test.ts'"));

const step = TUTORIAL_STEPS.find((s) => s.id === 'palace-offices')!;
const bank = TUTORIAL_STEPS.find((s) => s.id === 'bank-wages')!;
ok('step exists with reward', !!step && step.rewardGold > 0);
// The defect: palace step borrowed the bank panel's label.
ok('palace target is the offices, not the bank',
  step.targetAr === 'مكاتب المملكة', step.targetAr);
ok('palace target differs from bank target',
  step.targetAr !== bank.targetAr, `${step.targetAr} / ${bank.targetAr}`);

// The offices grid in the palace card carries that label, so the
// ring has a real visible place while the step is open.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('offices grid labelled for the ring',
  inspector.includes('aria-label="مكاتب المملكة"'));

// Ring picks the offices grid, never the bank panel.
const cand = (label: string) =>
  ({ label, w: 200, h: 80, insideTutorial: false });
ok('ring lights offices grid beside bank label',
  pickGlowTarget([cand('قصر الشعب وبنك الشعب'), cand('مكاتب المملكة')],
    step.targetAr)?.label === 'مكاتب المملكة');
ok('no false ring when only bank label visible',
  pickGlowTarget([cand('قصر الشعب وبنك الشعب')], step.targetAr) === null);

// Practice and face unchanged: opening the palace verifies it.
ok('practice still palace opening',
  practiceDone(step, [], ['palace-opened']) &&
  !practiceDone(step, [], []));
ok('step text under 12 words',
  step.textAr.split(/\s+/).length < 12, step.textAr);
ok('hint under 12 words',
  !!step.practiceHintAr &&
  step.practiceHintAr.split(/\s+/).length < 12, step.practiceHintAr);

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);
ok('no tutorial gold without claim', !(sim.tutorialClaimed?.length > 0));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
