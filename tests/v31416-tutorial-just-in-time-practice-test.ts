// V3.1416 — tutorial phase 2: just-in-time chapters (first open
// of bourse / player market / visit shows its step in that
// moment) + real practice (build steps finish when the player
// actually builds well/house/shop, not by press alone).
// فهمت/تخطي/إعادة stay; reward once per step forever.
import { readFileSync, existsSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1416, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31416-tutorial-just-in-time-practice-test.ts'"));

const tut: any = await import('../src/game/tutorial');
const steps = tut.TUTORIAL_STEPS ?? [];

// Just-in-time: bourse/market/visit steps carry a trigger and are
// NOT in the main back-to-back sequence.
for (const [id, trigger] of [['bourse-trade', 'bourse'],
  ['market-players', 'market'], ['visit-kingdoms', 'visit']] as const) {
  const s = steps.find((x: any) => x.id === id);
  ok(`${id} just-in-time trigger`, s?.trigger === trigger, JSON.stringify(s));
}
ok('main sequence excludes triggered steps',
  Array.isArray(tut.TUTORIAL_MAIN_STEPS) &&
  tut.TUTORIAL_MAIN_STEPS.every((s: any) => !s.trigger) &&
  tut.TUTORIAL_MAIN_STEPS.length ===
    steps.filter((s: any) => !s.trigger).length);
ok('jit lookup first open', tut.justInTimeStep?.('bourse', [])?.id === 'bourse-trade');
ok('jit seen never repeats',
  tut.justInTimeStep?.('bourse', ['bourse-trade']) === null);
ok('jit unknown trigger null', tut.justInTimeStep?.('nope', []) === null);

// Real practice: build steps name the building to actually build.
for (const [id, theme] of [['water-well', 'well'],
  ['food-shop', 'shop'], ['house-work', 'house']] as const) {
  const s = steps.find((x: any) => x.id === id);
  ok(`${id} practice ${theme}`, s?.practiceTheme === theme, JSON.stringify(s));
}
const well = steps.find((x: any) => x.id === 'water-well');
ok('practice not done empty', tut.practiceDone?.(well, []) === false);
ok('practice done when built', tut.practiceDone?.(well, ['well']) === true);
ok('practice other building no', tut.practiceDone?.(well, ['house']) === false);
// V3.2747: welcome is real practice now (treasury-opened),
// not فهمت alone — done only with the opened flag.
ok('welcome practice needs real opening',
  tut.practiceDone?.(steps[0], []) === false &&
  tut.practiceDone?.(steps[0], [], ['treasury-opened']) === true);
ok('every line under 12 words', steps.every((s: any) =>
  s.textAr.trim().split(/\s+/).length < 12));

// Overlay: practice gate + auto-complete on real build, buttons stay.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
for (const label of ['فهمت', 'تخطي', 'إعادة'])
  ok(`button ${label}`, overlay.includes(label));
ok('overlay practice gate', overlay.includes('practiceDone'));
ok('overlay jit mode', overlay.includes('jitStepId'));

// App: first open of bourse/market/visit triggers its step.
const app = readFileSync('src/App.tsx', 'utf8');
ok('app jit wiring', app.includes('tutorialNextStep'));
ok('app watches bourse open', /bourseModalOpen/.test(app) && app.includes("'bourse'"));
ok('app watches market open', app.includes("'market'"));
ok('app watches visit open', app.includes("'visit'"));
ok('app passes building themes', app.includes('buildingThemes'));

// Reward once forever, incl. a just-in-time step.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const jit = steps.find((x: any) => x.id === 'bourse-trade');
const claimed = gameReducer(s, { type: 'CLAIM_TUTORIAL_REWARD', stepId: jit?.id } as any);
ok('jit press grants light gold', claimed.gold === s.gold + (jit?.rewardGold ?? -1));
const again = gameReducer(claimed, { type: 'CLAIM_TUTORIAL_REWARD', stepId: jit?.id } as any);
ok('jit never re-grants', again.gold === claimed.gold);

let sim: any = claimed;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
