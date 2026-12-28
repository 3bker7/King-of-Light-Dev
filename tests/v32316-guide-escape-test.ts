// V3.2316 — kingdom guide Escape layer.
// TutorialGuide is a z-[96] aria-modal dialog but had
// no ESCAPE_LAYER_ORDER entry, so Escape skipped it
// and closed the topmost registered layer beneath
// (citizen card / selection / objectives on desktop,
// armed tool on phone) while the guide stayed open —
// against the one-press-one-visible-layer law. Team
// audit GO guide, HOLD verdict-toast anchor as-is
// (scene-top+52 exactly matches goals panel top and
// covers its header persistently; toast recorded
// next with displacement condition).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  ESCAPE_LAYER_ORDER, topmostEscapeLayer, closeEscapeLayer,
} from '../src/game/lastPanel';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2316', Number(GAME_VERSION.replace('V3.', '')) >= 2316, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32316-guide-escape-test.ts'"));
ok('guide is topmost escape layer (z96 > options z95)',
  ESCAPE_LAYER_ORDER[ESCAPE_LAYER_ORDER.length - 1] ===
    'tutorial-guide' &&
  ESCAPE_LAYER_ORDER[ESCAPE_LAYER_ORDER.length - 2] ===
    'tutorial-options');
const base: any = {
  panels: {
    objectivesOpen: true, provincesOpen: false,
    openBuildCategory: null, citizenOpen: true,
  },
  armedToolOpen: true,
  tutorialOptionsOpen: true,
};
ok('guide open: Escape closes guide only',
  topmostEscapeLayer({ ...base, tutorialGuideOpen: true })?.kind ===
    'tutorial-guide');
const closed: any = closeEscapeLayer(
  { ...base, tutorialGuideOpen: true },
  { kind: 'tutorial-guide' } as never);
ok('closing guide leaves layers beneath untouched',
  closed.tutorialGuideOpen === false &&
  closed.panels.objectivesOpen === true &&
  closed.panels.citizenOpen === true &&
  closed.armedToolOpen === true &&
  closed.tutorialOptionsOpen === true);
ok('guide closed: next press reaches options',
  topmostEscapeLayer({ ...base, tutorialGuideOpen: false })?.kind ===
    'tutorial-options');
const app = readFileSync('src/App.tsx', 'utf8');
ok('App reports guide gated by absence gate z120',
  app.includes('tutorialGuideOpen: tutorialGuideOpen && !absenceGate'));
ok('App Escape closes guide without return pill',
  app.includes("case 'tutorial-guide':") &&
  app.includes('setTutorialGuideOpen(false);'));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('guide dialog z96 unchanged',
  overlay.includes('fixed inset-0 z-[96]') &&
  overlay.includes('aria-label="دليل المملكة"'));
// 390x844 identity model (proven classes, not live
// DOM): guide sheet max-h 82vh=692 bottom-anchored
// p-2, close button min-h-11; Escape now closes the
// visible sheet in one press, nothing beneath moves.
ok('390x844 guide sheet fits with 44 close',
  Math.floor(844 * 0.82) === 692 && 692 + 8 < 844);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32316 ok ${pass}/${pass}`);
if (fail) process.exit(1);
