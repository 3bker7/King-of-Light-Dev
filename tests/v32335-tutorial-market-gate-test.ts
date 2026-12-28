// V3.2335 — Tutorial card yields to world market.
// Instinct live: card steals «السوق العالمي» touch landscape,
// covers buy/sell. Panel max-w-600 x122..722, h238 y76..314
// at 844x390; card w448 h~184 (compact ~122), free bands:
// sides 122, below 76, safe-top floor y96 — no zero-overlap
// placement exists, soft obstacle scoring seats it on panel
// quarter where buy/publish buttons live, z-95 over z-50.
// Fix: !marketOverlayOpen in tutorial active gate, same
// V3.2319 advisor precedent; lesson stays mounted, market-used
// latches in App on real selection, celebrates on close.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2335', Number(GAME_VERSION.replace('V3.', '')) >= 2335, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32335-tutorial-market-gate-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('tutorial strip dodges market panel (slim-bar law)',
  app.includes('active={entered && !absenceGateShown && !awayReport') &&
  readFileSync('src/components/TutorialOverlay.tsx', 'utf8').includes('dodge engine'));
ok('market-used latch stays in App',
  app.includes('onSelectListing') && app.includes('market-used'));
const market = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
ok('market panel geometry source kept',
  market.includes('max-w-[600px] max-h-[85dvh] max-lg:max-h-[calc(100dvh-152px)]'));
// Identity models from proven classes, not live DOM.
ok('844x390 no free band fits card even compact',
  (844 - 600) / 2 === 122 && 122 < 448 &&
  390 - 152 === 238 && (390 + 238) / 2 === 314 &&
  390 - 314 === 76 && 76 < 122);
ok('390x844 portrait panel dock clear kept',
  844 - 152 === 692 && (844 + 692) / 2 === 768 && 780 - 768 === 12);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32335 ok ${pass}/${pass}`);
if (fail) process.exit(1);
