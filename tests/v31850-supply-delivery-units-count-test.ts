// V3.1850 — supply-contract delivery toast printed moved/quantity
// as a bare ratio («نُفّذ التسليم 2/11») while the due-contract
// sibling line names units on both sides («سُلّم 2 وحدتان من
// 11 وحدة»). Both sides now name units via unitsCountAr.
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deliverSupplyContract } from '../src/game/supplyContracts';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1850, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31850-supply-delivery-units-count-test.ts'"));

function contractState(quantity: number, warehouseCrops: number): any {
  const s: any = createFreshGameState(1_700_000_000_000, 4242);
  const cube = s.cubes.find((c: any) => c.owner === 'player');
  s.chains.stores[`${cube.id}:0`] = { ...(s.chains.stores[`${cube.id}:0`] ?? {}), crops: 0 };
  s.warehouse = { ...s.warehouse, crops: warehouseCrops };
  s.supplyContracts = [{
    id: 'v31850-contract', kind: 'supply',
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
  [11, 2, 'نُفّذ التسليم 2 وحدتان من 11 وحدة\nالخضروات — الدفع يحرر الضمان\nمرة واحدة'],
  [3, 3, 'نُفّذ التسليم 3 وحدات من 3 وحدات\nالخضروات — الدفع يحرر الضمان\nمرة واحدة'],
  [25, 11, 'نُفّذ التسليم 11 وحدة من 25 وحدة\nالخضروات — الدفع يحرر الضمان\nمرة واحدة'],
];
for (const [quantity, stock, want] of cases) {
  const r = deliverSupplyContract(contractState(quantity, stock), 'v31850-contract');
  ok(`deliver ok qty=${quantity} stock=${stock}`, r.ok, r.toastAr);
  ok(`toast qty=${quantity} stock=${stock}`, r.toastAr === want, r.toastAr);
  ok(`toast lines under 12 words qty=${quantity}`,
    r.toastAr.split('\n').every((l: string) => words(l) < 12), r.toastAr);
}

const src = readFileSync('src/game/supplyContracts.ts', 'utf8');
ok('no bare moved/quantity ratio', !src.includes('${moved}/${contract.quantity}'));
ok('both sides named units',
  src.includes('نُفّذ التسليم ${unitsCountAr(moved)} من ${unitsObjectCountAr(contract.quantity)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
