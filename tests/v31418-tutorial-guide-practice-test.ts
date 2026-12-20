// V3.1418 — tutorial phase 4: permanent kingdom guide retrieving
// every explanation, current obstacle before a new system, reward
// after verified practical learning for nearly every step, the
// missing condition named on a premature press, and full restart
// from Settings only after confirm.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1418, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31418-tutorial-guide-practice-test.ts'"));

const tut: any = await import('../src/game/tutorial');
const steps = tut.TUTORIAL_STEPS ?? [];
const byId = (id: string) => steps.find((x: any) => x.id === id);
const words = (s: string) => s.trim().split(/\s+/).length;

// Permanent guide retrieves every explanation, grouped by chapter.
const guide = tut.guideSteps?.() ?? [];
ok('guide lists every step', guide.length === steps.length && guide.length >= 28,
  String(guide.length));
ok('guide covers all chapters',
  [1, 2, 3].every((c) => guide.some((s: any) => s.chapter === c)));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('guide panel face', overlay.includes('دليل المملكة') &&
  overlay.includes('TutorialGuide'));
ok('replay single explanation', overlay.includes('replay'));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok('settings opens guide', modals.includes('دليل المملكة') &&
  modals.includes('onOpenTutorialGuide'));
ok('full restart needs confirm', modals.includes('متأكد؟ إعادة من الأول') &&
  modals.includes('confirmRestartTutorial'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app wires guide and replay', app.includes('onOpenTutorialGuide') &&
  app.includes('replayStepId'));

// Current obstacle before a new system.
ok('obstacle water step', tut.obstacleTutorialStep?.('water', [], [])?.id === 'water-well');
ok('obstacle clinic step', tut.obstacleTutorialStep?.('clinic', [], [])?.id === 'services-faith');
ok('no obstacle when goals', tut.obstacleTutorialStep?.('goals', [], []) === null);
ok('claimed obstacle silent',
  tut.obstacleTutorialStep?.('water', [], ['water-well']) === null);
ok('seen obstacle silent',
  tut.obstacleTutorialStep?.('water', ['water-well'], []) === null);
ok('obstacle before new system', tut.tutorialNextStep?.(
  { obstacleId: 'clinic', trigger: 'bourse', seen: [], claimed: [] })?.id === 'services-faith');
ok('new system after obstacle learned', tut.tutorialNextStep?.(
  { obstacleId: 'clinic', trigger: 'bourse', seen: [], claimed: ['services-faith'] })?.id === 'bourse-trade');
ok('app prioritizes obstacle', app.includes('tutorialNextStep') &&
  app.includes('deriveFirstStep'));

// Reward after verified practical learning, nearly every step.
const hasPractice = (s: any) =>
  !!(s.practiceTheme || s.practiceThemes?.length || s.practiceFlag);
const rewarded = steps.filter((s: any) => s.rewardGold > 0);
ok('practice on nearly every rewarded step',
  rewarded.filter(hasPractice).length >= rewarded.length - 1,
  `${rewarded.filter(hasPractice).length}/${rewarded.length}`);
for (const [id, themes] of [
  ['staff-service', ['clinic', 'school', 'theater', 'cafe', 'restaurant', 'cemetery']],
  ['services-faith', ['clinic', 'school', 'mosque']],
  ['clothing-family', ['clothing_shop']],
  ['night-bridge', ['bridge', 'lamp_post']],
] as const) {
  ok(`${id} building practice`,
    JSON.stringify(byId(id)?.practiceThemes) === JSON.stringify(themes),
    JSON.stringify(byId(id)));
}
for (const [id, flag] of [
  ['build-menu', 'build-opened'], ['advisor-goals', 'advisor-opened'],
  ['chain-build', 'bread-stocked'], ['satisfaction', 'satisfaction-opened'],
  ['goals-claim', 'objectives-opened'], ['settings-restart', 'settings-opened'],
  ['bourse-trade', 'bourse-opened'], ['visit-kingdoms', 'visit-opened'],
] as const) {
  ok(`${id} verified flag ${flag}`, byId(id)?.practiceFlag === flag,
    JSON.stringify(byId(id)));
}
const staff = byId('staff-service');
ok('practice not done empty', tut.practiceDone?.(staff, [], []) === false);
ok('practice done any theme', tut.practiceDone?.(staff, ['school'], []) === true);
const build = byId('build-menu');
ok('flag practice not done', tut.practiceDone?.(build, [], []) === false);
ok('flag practice done', tut.practiceDone?.(build, [], ['build-opened']) === true);
ok('app passes practice flags', app.includes('practiceFlags'));

// Premature press explains the missing condition, short.
ok('every practice step names missing condition',
  steps.filter(hasPractice).every((s: any) =>
    typeof s.practiceHintAr === 'string' && words(s.practiceHintAr) < 12));
ok('overlay shows missing condition', overlay.includes('practiceHintAr'));
ok('every line under 12 words', steps.every((s: any) =>
  words(s.textAr) < 12 && words(s.titleAr) < 12));

// Reward once forever; forged grants nothing; simulation sound.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const svc = byId('services-faith');
const claimed = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: svc?.id } as any);
ok('practice step press grants light gold',
  claimed.gold === s.gold + (svc?.rewardGold ?? -1));
const again = gameReducer(claimed,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: svc?.id } as any);
ok('practice step never re-grants', again.gold === claimed.gold);
const forged = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'forged-step' } as any);
ok('forged step grants nothing', forged.gold === s.gold);
let sim: any = claimed;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
