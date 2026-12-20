// V3.1578 — material-card picked-resource line named the bourse
// unit price as a raw silver count («سعر البورصة 250.5 فضة»)
// although open-bourse prices may pass one gold (sanity clamp is
// base x20), hiding the gold part beside the buy-cost lines that
// already name gold and silver (V3.1554).
import { readFileSync } from 'node:fs';
import { materialRequirementsView } from '../src/game/materialRequirements';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1578, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31578-material-unit-price-silver-name-test.ts'"));

const fresh = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
const prices = { ...fresh.prices, wood: 250.5 };
const view = materialRequirementsView({
  themeId: 'bakery', level: 2,
  warehouse: { ...fresh.warehouse, wood: 0 },
  gold: 0.5, prices, cubes: fresh.cubes,
});
const entry = view.entries.find((e) => e.resource === 'wood');
ok('unit price past a gold', (entry?.unitBuySilver ?? 0) === 250.5,
  String(entry?.unitBuySilver));

const card = readFileSync('src/components/MaterialRequirementsCard.tsx', 'utf8');
ok('unit price named gold and silver',
  card.includes('formatSilverAr(entry?.unitBuySilver ?? 0)'));
ok('unit price not raw silver count',
  !card.includes('{entry?.unitBuySilver} فضة'));
ok('gold-silver naming exact',
  formatSilverAr(250.5) === '2 ذهب و50.5 فضة', formatSilverAr(250.5));
ok('under-gold naming unchanged',
  formatSilverAr(20) === '20 فضة', formatSilverAr(20));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31578 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
