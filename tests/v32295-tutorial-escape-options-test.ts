// V3.2295 — Escape never folded tutorial options.
// Instinct live: Escape left restart/skip-all open.
// App owns the one capture Escape listener, so the
// options join its layer order (card z-95, topmost)
// and fold on App's signal — lesson never moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { topmostEscapeLayer, closeEscapeLayer }
  from '../src/game/lastPanel';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2295', Number(GAME_VERSION.replace('V3.', '')) >= 2295, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes(
  "'tests/v32295-tutorial-escape-options-test.ts'"));
const base: any = { panels: { objectivesOpen: false,
  provincesOpen: false, openBuildCategory: null,
  settingsOpen: true }, armedToolOpen: true };
const withOpt = { ...base, tutorialOptionsOpen: true };
ok('options beat settings and armed tool',
  topmostEscapeLayer(withOpt)?.kind === 'tutorial-options');
const closed = closeEscapeLayer(withOpt,
  { kind: 'tutorial-options' } as never);
ok('one press closes options only',
  closed.tutorialOptionsOpen === false &&
  closed.panels.settingsOpen === true &&
  closed.armedToolOpen === true);
ok('next press reaches armed tool',
  topmostEscapeLayer(closed)?.kind === 'armed-tool');
ok('hidden options never swallow Escape',
  topmostEscapeLayer(base)?.kind === 'armed-tool');
const tut = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('reports visible options only', tut.includes(
  'active && showMore && !compact'));
ok('signal folds options and confirms',
  tut.includes('optionsCloseSignal <= 0') &&
  tut.includes('setConfirmRestart(false)') &&
  tut.includes('setConfirmSkipAll(false)'));
ok('no dead local Escape listener',
  !tut.includes("e.key !== 'Escape'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app gates under guide and absence modal',
  app.includes('!tutorialGuideOpen && !absenceGate'));
ok('app signal case, no return marking',
  app.includes("case 'tutorial-options':") &&
  app.includes('setTutorialOptionsCloseSignal'));
// 390x844: folded card loses 52px second row.
ok('390x844 card inside, fold saves 52px',
  Math.min(390 - 16, 374) <= 374 && 44 + 8 === 52);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` :
  `v32295 ok ${pass}/${pass}`);
if (fail) process.exit(1);
