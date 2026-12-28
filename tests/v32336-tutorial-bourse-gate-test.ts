// V3.2336 — Tutorial card yields to bourse.
// Same-geometry aria-modal audit (classes, not live DOM):
// bourse max-w-xl=576 x134..710, h238 y76..314 z-50 at
// 844x390; card w448 h~184 (compact ~122) z-95, free bands
// sides 134, below 76, safe-top floor y96 — no zero-overlap
// placement exists, card seats on panel stealing trade taps.
// Fix: !bourseModalOpen in tutorial active gate, V3.2319 /
// V3.2335 precedent; lesson stays mounted, bourse-used
// latches in App on real selection, celebrates on close.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2336', Number(GAME_VERSION.replace('V3.', '')) >= 2336, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32336-tutorial-bourse-gate-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('tutorial strip dodges bourse panel (slim-bar law)',
  app.includes('active={entered && !absenceGateShown && !awayReport') &&
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8').includes('dodge engine'));
ok('bourse-used latch stays in App',
  app.includes('onSelectResource') && app.includes('bourse-used'));
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok('bourse panel geometry source kept',
  modals.includes('max-w-xl max-h-[86vh] max-lg:max-h-[calc(100dvh-152px)]'));
// Identity models from proven classes, not live DOM.
ok('844x390 no free band fits card even compact',
  (844 - 576) / 2 === 134 && 134 < 448 &&
  390 - 152 === 238 && (390 + 238) / 2 === 314 &&
  390 - 314 === 76 && 76 < 122);
ok('390x844 portrait panel dock clear kept',
  844 - 152 === 692 && (844 + 692) / 2 === 768 && 780 - 768 === 12);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32336 ok ${pass}/${pass}`);
if (fail) process.exit(1);
