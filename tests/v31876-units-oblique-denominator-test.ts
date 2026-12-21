// V3.1876 — unit denominators after «من» printed the nominative
// dual («من 2 وحدتان») in material chips, supply-contract faces
// and partial-acceptance, while sibling counted faces use the
// oblique dual after a preposition («من 2 عاملين» V3.1875).
// Now via unitsObjectCountAr: «من 2 وحدتين», «3 وحدات»,
// «11 وحدة». Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deliverSupplyContract } from '../src/game/supplyContracts';
import { unitsObjectCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1876, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31876-units-oblique-denominator-test.ts'"));

ok('oblique dual', unitsObjectCountAr(2) === '2 وحدتين', unitsObjectCountAr(2));
ok('few named', unitsObjectCountAr(3) === '3 وحدات', unitsObjectCountAr(3));
ok('many named', unitsObjectCountAr(11) === '11 وحدة', unitsObjectCountAr(11));

function contractState(quantity: number, warehouseCrops: number): any {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  const cube = s.cubes.find((c: any) => c.owner === 'player');
  s.chains.stores[`${cube.id}:0`] = { ...(s.chains.stores[`${cube.id}:0`] ?? {}), crops: 0 };
  s.warehouse = { ...s.warehouse, crops: warehouseCrops };
  s.supplyContracts = [{
    id: 'v31876-contract', kind: 'supply',
    counterpartyCitizenId: s.citizens[0].id,
    cubeId: cube.id, slot: 0, resource: 'crops',
    quantity, deliveredQuantity: 0,
    unitPriceSilver: 10, escrowSilver: quantity * 10,
    compensationCapSilver: 0,
    createdMonth: s.totalMonths, dueMonth: s.totalMonths + 1,
    status: 'promised', reasonAr: 'عقد توريد',
  }];
  return s;
}

const cases: Array<[number, number, string]> = [
  [2, 1, 'نُفّذ التسليم 1 وحدة من 2 وحدتين\nالخضروات — الدفع يحرر الضمان\nمرة واحدة'],
  [2, 2, 'نُفّذ التسليم 2 وحدتان من 2 وحدتين\nالخضروات — الدفع يحرر الضمان\nمرة واحدة'],
  [3, 3, 'نُفّذ التسليم 3 وحدات من 3 وحدات\nالخضروات — الدفع يحرر الضمان\nمرة واحدة'],
];
for (const [quantity, stock, want] of cases) {
  const r = deliverSupplyContract(contractState(quantity, stock), 'v31876-contract');
  ok(`deliver ok qty=${quantity} stock=${stock}`, r.ok, r.toastAr);
  ok(`toast qty=${quantity} stock=${stock}`, r.toastAr === want, r.toastAr);
  ok(`toast lines under 12 words qty=${quantity}`,
    r.toastAr.split('\n').every((l: string) => words(l) < 12), r.toastAr);
}

for (const file of ['src/components/MaterialRequirementsCard.tsx',
  'src/components/AdvisorOverlay.tsx', 'src/game/supplyContracts.ts',
  'src/game/storageDistribution.ts']) {
  const src = readFileSync(file, 'utf8');
  ok(`no nominative unit denominator in ${file}`,
    !src.includes('من ${unitsCountAr(') && !src.includes('من {unitsCountAr('));
  ok(`oblique unit denominator in ${file}`,
    src.includes('من ${unitsObjectCountAr(') || src.includes('من {unitsObjectCountAr('));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
