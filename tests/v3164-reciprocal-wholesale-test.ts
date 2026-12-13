// V3.164 reciprocal wholesale + exact-preserving cert speed.
// Rejected this cycle (measured seed11, reverted): suppressing the
// wheat foundation/unmet-food signals in a trade-dominant kingdom
// with a shop. Decision-private similarity fell 27.27% -> 9.09%,
// but no-tax wallet poverty rose 13.33% -> 35.29% (6/17), jobless
// 2 -> 4, and world imports were 0 units every month — the
// external alternative was not executable in the need period, so
// the difference was forced, not earned. Similarity alone never
// ships over poverty/employment harm.
import { BASE_BUY_PRICES, createEmptyWarehouse } from '../src/game/constants';
import { getSellPrice } from '../src/game/economy';
import { makeSlotKey } from '../src/game/production';
import { sha256Hex } from '../src/game/saveIntegrity';
import {
  createWorldDemandState, runWorldDemandMonth, worldDemandSilver,
} from '../src/game/worldDemand';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

function importFixture(woodPrice: number) {
  const demand = createWorldDemandState();
  for (const k of demand.kingdoms) {
    k.population = 10;
    for (const key of Object.keys(k.stock) as Array<keyof typeof k.stock>) k.stock[key] = 0;
  }
  const mountain = demand.kingdoms.find((k) => k.id === 'mountain')!;
  mountain.stock.wood = 10000;
  const warehouse = createEmptyWarehouse();
  // Reserves for population 10, so only wood is in deficit.
  warehouse.crops = 80; warehouse.fish = 80; warehouse.bread = 80; warehouse.wheat = 80;
  warehouse.stone = 100; warehouse.iron = 100; warehouse.copper = 100; warehouse.water = 100;
  warehouse.wood = 0;
  return runWorldDemandMonth({
    demand, warehouse,
    prices: { ...BASE_BUY_PRICES, wood: woodPrice },
    population: 10, month: 1, treasurySilver: 100000, minimumWageGold: 12,
  });
}

{
  const before = createWorldDemandState();
  const res = importFixture(BASE_BUY_PRICES.wood);
  check('neighbor surplus imports into the deficit warehouse',
    res.warehouse.wood === 50 && res.importUnits === 50,
    `wood=${res.warehouse.wood} units=${res.importUnits}`);
  check('import pays sell-side wholesale, not full retail',
    res.importSilver === 50 * getSellPrice(BASE_BUY_PRICES.wood)
      && res.importSilver < 50 * BASE_BUY_PRICES.wood,
    `paid=${res.importSilver} sell=${getSellPrice(BASE_BUY_PRICES.wood)} retail=${BASE_BUY_PRICES.wood}`);
  check('silver conserved across player treasury + neighbor purses',
    Math.abs((100000 + worldDemandSilver(before))
      - (res.treasurySilver + worldDemandSilver(res.demand))) < 0.001,
    `${100000 + worldDemandSilver(before)} -> ${res.treasurySilver + worldDemandSilver(res.demand)}`);
  const dear = importFixture(BASE_BUY_PRICES.wood * 1.6);
  check('live-price guard still refuses dear imports',
    dear.importUnits === 0 && dear.warehouse.wood === 0,
    `units=${dear.importUnits} wood=${dear.warehouse.wood}`);
}

check('slot keys exact for dense ids', makeSlotKey(0, 0) === '0:0' && makeSlotKey(143, 1) === '143:1');
check('slot keys keep template semantics out of range',
  makeSlotKey(999, 1) === '999:1' && makeSlotKey(-1, 0) === '-1:0' && makeSlotKey(1.5, 0) === '1.5:0');
check('sha256 hex unchanged (known vector)',
  sha256Hex('abc') === 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');

console.log(`v3164-reciprocal-wholesale: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
