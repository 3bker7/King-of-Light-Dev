// V3.1577 — supply-offer unit line named the unit price as a raw
// silver count («1 × 250 فضة» for a labor premium at wage 25 gold,
// or a scarce good past one gold), hiding the gold part beside the
// escrow/cap lines that already name gold and silver (V3.1556).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { formatSilverAr } from '../src/game/silver';
import { deriveSupplyOffers } from '../src/game/supplyContracts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1577, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31577-supply-unit-price-silver-name-test.ts'"));

const s: any = createFreshGameState(1767225600000, 11, createSeededRng(11));
const owner = s.citizens[0]; const worker = s.citizens[1];
owner.wealth = 500; owner.wageSilver = 0;
const cube = s.cubes.find((c: any) => c.owner === 'player' && !c.themeId);
cube.themeId = 'shop'; cube.privateOwnerId = owner.id;
// Wage 25 gold => labor premium 250 silver, past one gold.
s.privateAds = [{ id: 'ad-v31577', ownerId: owner.id, cubeId: cube.id, themeId: 'shop', wage: 25, filledBy: worker.id }];
s.supplyContracts = [];

const offer = deriveSupplyOffers(s).find((o) => o.kind === 'labor_shift');
ok('labor offer derived', !!offer,
  JSON.stringify(deriveSupplyOffers(s).map((o) => o.kind)));
ok('unit price past a gold', (offer?.unitPriceSilver ?? 0) === 250,
  String(offer?.unitPriceSilver));
ok('unit line names gold and silver',
  !!offer && offer.lineAr.includes(`1 × ${formatSilverAr(250)}`),
  offer?.lineAr);
ok('unit line not raw silver count',
  !!offer && !offer.lineAr.includes('250 فضة'), offer?.lineAr);
ok('lines under 12 words',
  !!offer && offer.lineAr.split('\n')
    .every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  offer?.lineAr);
// Under one gold the naming is unchanged silver.
ok('under-gold naming unchanged', formatSilverAr(20) === '20 فضة',
  formatSilverAr(20));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31577 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
