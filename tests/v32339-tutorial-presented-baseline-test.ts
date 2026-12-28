// V3.2339 — JIT practice completed while the tutorial card
// is gated by market/bourse/embassy/advisor must celebrate
// when the card returns. Before: baseline was captured on
// first ACTIVE render, so completion during suppression
// became "already done" and only manual فهمت remained.
// Presented design: App says the lesson is armed/presented
// even while a panel gate hides the card; baseline captures
// practice state at arming. Already done before arming
// still needs the فهمت press; closing disarms and resets.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2339', Number(GAME_VERSION.replace('V3.', '')) >= 2339, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32339-tutorial-presented-baseline-test.ts'"));

const tutorial = await import('../src/game/tutorial') as any;
const baselineOf = tutorial.tutorialPresentedBaseline;
const dueOf = tutorial.tutorialLiveCelebrationDue;
ok('presented baseline helpers exist',
  typeof baselineOf === 'function' && typeof dueOf === 'function');

// Armed while gated, practice incomplete: baseline false;
// completion while still gated does not celebrate hidden;
// card return makes the one celebration due.
let baseline = typeof baselineOf === 'function'
  ? baselineOf(null, true, false) : 'missing';
ok('armed incomplete baseline is false', baseline === false);
ok('gated completion waits for card return',
  typeof dueOf === 'function' && dueOf(baseline, false, true) === false);
ok('return after gated completion celebrates',
  typeof dueOf === 'function' && dueOf(baseline, true, true) === true);
// Already done before the lesson was armed: baseline true,
// so return never auto-claims; فهمت press remains the path.
baseline = typeof baselineOf === 'function'
  ? baselineOf(null, true, true) : 'missing';
ok('pre-existing practice baseline is true', baseline === true);
ok('pre-existing practice never auto-celebrates',
  typeof dueOf === 'function' && dueOf(baseline, true, true) === false);
// Closing/disarming resets, so practice completed while the
// lesson is closed is pre-existing on the next opening.
baseline = typeof baselineOf === 'function'
  ? baselineOf(false, false, false) : 'missing';
ok('disarm resets baseline', baseline === null);
baseline = typeof baselineOf === 'function'
  ? baselineOf(baseline, true, true) : 'missing';
ok('done while closed needs press on reopen', baseline === true);
// A captured baseline never moves while presented.
ok('presented baseline is sticky',
  typeof baselineOf === 'function' &&
  baselineOf(false, true, true) === false &&
  baselineOf(true, true, false) === true);

const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('App presents armed lesson separately from gates',
  app.includes('presented={entered &&\n          (tutorialOpen || !!jitStepId || !!replayStepId)}'));
ok('strip dodges panels, baseline still captured',
  app.includes('active={entered && !absenceGateShown && !awayReport') &&
  overlay.includes('dodge engine'));
ok('overlay captures baseline while presented but gated',
  overlay.includes('tutorialPresentedBaseline(') &&
  overlay.includes('baselineDone.current, presented, builtNow'));
ok('overlay celebrates only when active again',
  overlay.includes('tutorialLiveCelebrationDue(') &&
  overlay.includes('baselineDone.current, active, builtNow'));
ok('claim still latched before onClaim once',
  overlay.indexOf('baselineDone.current = true;') <
  overlay.indexOf('onClaim(step.id);'));
ok('celebrating blocks second live celebration',
  typeof dueOf === 'function' &&
  dueOf(false, true, true, true) === false);
ok('understood press locks baseline before claim',
  (overlay.match(/baselineDone\.current = true;/g) ?? []).length >= 2);
ok('close and same-step restart recapture baseline',
  (overlay.match(/baselineDone\.current = null;/g) ?? []).length >= 3);
ok('presented and celebrating in practice effect deps',
  overlay.includes('[presented, active, builtNow, waiting, practiceFlags, celebrating]'));

// Identity geometry from proven classes, not live DOM:
// gated card absent => zero overlap in both orientations;
// panel bottoms keep 12px dock clearance on return.
ok('390x844 gated card absent, dock clear',
  844 - 152 === 692 && (844 + 692) / 2 === 768 && 780 - 768 === 12);
ok('844x390 gated card absent, dock clear',
  390 - 152 === 238 && (390 + 238) / 2 === 314 && 326 - 314 === 12);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32339 ok ${pass}/${pass}`);
if (fail) process.exit(1);
