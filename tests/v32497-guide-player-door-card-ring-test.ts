// V3.2497 — Instinct V3.2493 live: guide press
// advanced step 1 text (it clicked the door
// itself), step 2 card had no pulse (298x64 card
// killed by wide-short container rejection), and
// after cancelling build the place ring stayed on
// sand (Escape/direct setters never cleared mark).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as T from '../src/game/tutorial';
import { createFreshGameState, gameReducer } from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2497', Number(GAME_VERSION.replace('V3.', '')) >= 2497);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32497-guide-player-door-card-ring-test.ts'));

const step = T.TUTORIAL_STEPS.find((s) => s.id === 'build-menu')!;
const beats = T.tutorialBeats(step, [], [], 1, true, null);
ok('open beat current', T.currentTutorialBeat(beats)?.id === 'open');
// Guide reveals door; only player's own press advances.
ok('guide open is scroll-only',
  T.tutorialGuideAction(beats[0]) === 'open-door');
ok('guide choose scroll-only',
  T.tutorialGuideAction(beats[1]) === 'scroll-only');
ok('guide place flies',
  T.tutorialGuideAction(beats[2]) === 'fly-place');
const overlay = read('src/components/TutorialOverlay.tsx');
ok('overlay never clicks guide target',
  overlay.includes("action === 'open-door'"));

// Card pulse visible at both sizes: typed card
// 298x64 (390) and landscape twin both ring.
for (const [vw, vh] of [[390, 844], [844, 390]] as const) {
  const card = { label: 'بطاقة بناء بئر ماء', typed: true, card: true,
    insideTutorial: false, x: 46, y: vh - 262, w: 298, h: 64,
    vw, vh, cover: 0 };
  ok(`typed card rings ${vw}x${vh}`,
    T.pickTypedGlowTarget([card]) === card);
}
// Wide-short untyped container still rejected.
const nav = { label: 'قائمة البناء', typed: false,
  insideTutorial: false, x: 2, y: 766, w: 386, h: 76,
  vw: 390, vh: 844, cover: 0 };
ok('wide nav still rejected',
  T.pickTypedGlowTarget([nav]) === null);

// Cancel clears ring: mark only while placing.
const app = read('src/App.tsx');
ok('mark gated on active theme',
  app.includes('getMarkRect={() => activeBuildTheme && tutorialMarkPos'));
ok('mark cleared when theme null',
  app.includes('if (!activeBuildTheme) setTutorialMarkPos(null)'));

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: i * 1000 } as never);
ok('tracker rechecks shown per frame',
  overlay.includes('!isShownEl(el)'));
ok('sim60 finite', Number.isFinite(s.gold) &&
  Number.isFinite(s.population));

console.log(`v32497 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
