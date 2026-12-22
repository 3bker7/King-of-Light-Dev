// V3.1433 — reward by press only. A just-in-time step left
// while «waiting» for real practice kept waiting=true alive
// (its skip/close paths never reset it), so the next step
// opened shrunk and, its practice already latched, the
// auto-finish effect claimed its gold gift with no press at
// all. Every close path now resets waiting (and the skip-all
// confirm) before closing; the next step waits for its press.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1433, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31433-tutorial-waiting-reset-test.ts'"));

const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');

// One close helper owns the reset; no path closes bare.
const helper = overlay.match(
  /const close = \(\) => \{[^}]*\};/)?.[0] ?? '';
ok('close helper exists', helper.length > 0);
ok('close resets waiting', helper.includes('setWaiting(false)'), helper);
ok('close resets skip-all confirm',
  helper.includes('setConfirmSkipAll(false)'), helper);
ok('close still closes', helper.includes('onClose()'), helper);

// Outside the helper definition, onClose() is never called
// directly — every exit goes through the resetting helper.
const outside = overlay.replace(helper, '');
ok('no bare onClose outside helper', !outside.includes('onClose()'),
  `${(outside.match(/onClose\(\)/g) ?? []).length} bare calls`);

// V3.2063 owner defect: auto-finish fires on the live
// transition to done (baseline gate), never on open when the
// practice was already standing, and never needs a prior press.
ok('auto-finish gated on live transition',
  overlay.includes('tutorialLiveCelebrationDue(') &&
  overlay.includes('baselineDone.current, active, builtNow'));

// Face unchanged: same buttons, every line under 12 words.
for (const label of ['فهمت', 'تخطي', 'إعادة المرحلة', 'تخطي الكل'])
  ok(`label kept: ${label}`, overlay.includes(label) &&
    label.split(/\s+/).length < 12);

// Claim law untouched: gold moves only on the claim dispatch.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);
ok('no tutorial gold without claim',
  !(sim.tutorialClaimed?.length > 0));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
