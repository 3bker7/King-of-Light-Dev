// V3.165 executable reciprocal food alternative + exact cert speed.
//
// Measured seed11, 12 months (cert harness, no-tax + welfare):
// before (V3.164) wallet poverty 13.33% / 33.33%, employment
// 86.67% / 85.71%, decision-private similarity 27.27%.
// after: poverty 13.33% / 19.05%, employment 86.67% / 100%,
// welfare income poverty 9.52% -> 0%, similarity unchanged
// 27.27% > 15% FAIL, certificate 40/43. Job family similarity
// worsened 32.05% -> 48.72% (welfare seats filled 18 -> 21);
// declared, not hidden. Economy not certified.
//
// Root: plain (farming specialty) wheat yield 13/worker produced
// less than its own people's wheat need, and the import surplus
// floor was the neighbor's 2.5-month BUYING target, so no
// neighbor ever held exportable food (V3.164: imports 0/month).
// Fix: plain wheat 16/worker (genuine ~182/month surplus) and
// food surplus = stock above one month of own need. The neighbor
// retains a full month of food cover; stock and silver move
// together at the V3.164 sell-side wholesale price.
import { BASE_BUY_PRICES, createEmptyWarehouse } from '../src/game/constants';
import { getSellPrice } from '../src/game/economy';
import { livingEfficiencyFactor, livingFactorForWorkers } from '../src/game/needs';
import {
  createWorldDemandState, runWorldDemandMonth, worldDemandSilver,
} from '../src/game/worldDemand';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

// Plain kingdom alone with a wheat stock above one month of its
// own need but far below its 2.5-month buying target: it must be
// able to sell the genuine surplus, retaining one month cover.
{
  const before = createWorldDemandState();
  const demand = createWorldDemandState();
  for (const k of demand.kingdoms) {
    for (const key of Object.keys(k.stock) as Array<keyof typeof k.stock>) k.stock[key] = 0;
  }
  const plain = demand.kingdoms.find((k) => k.id === 'plain')!;
  // Plain pop 255, wheat share 0.2: monthly need 255*30*0.2 = 1530.
  // Production this month: floor(255*0.42)=107 workers x 16 = 1712.
  // Citizens then buy min(need, stock): set stock so that after
  // production+consumption exactly 1600 remains (70 above cover).
  plain.stock.wheat = 1600 + 1530 - 1712;
  const warehouse = createEmptyWarehouse();
  warehouse.crops = 10000; warehouse.fish = 10000; warehouse.bread = 10000;
  warehouse.stone = 10000; warehouse.iron = 10000; warehouse.copper = 10000;
  warehouse.water = 10000; warehouse.wood = 10000;
  warehouse.wheat = 0; // player deficit: reserve pop10 x3 = 30
  const res = runWorldDemandMonth({
    demand, warehouse, prices: { ...BASE_BUY_PRICES },
    population: 10, month: 1, treasurySilver: 100000, minimumWageGold: 12,
  });
  check('food surplus above one month cover imports (was 0 under buying-target floor)',
    res.warehouse.wheat === 30 && res.importUnits === 30,
    `wheat=${res.warehouse.wheat} units=${res.importUnits}`);
  check('import pays sell-side wholesale price',
    res.importSilver === 30 * getSellPrice(BASE_BUY_PRICES.wheat),
    `paid=${res.importSilver}`);
  const plainAfter = res.demand.kingdoms.find((k) => k.id === 'plain')!;
  check('neighbor retains at least one month of food cover',
    (plainAfter.stock.wheat ?? 0) >= 1530,
    `plain wheat=${plainAfter.stock.wheat}`);
  check('silver conserved across player treasury + neighbor purses',
    Math.abs((100000 + worldDemandSilver(before))
      - (res.treasurySilver + worldDemandSilver(res.demand))) < 0.001,
    `${100000 + worldDemandSilver(before)} -> ${res.treasurySilver + worldDemandSilver(res.demand)}`);
}

// A neighbor at or below one month cover sells no food.
{
  const demand = createWorldDemandState();
  for (const k of demand.kingdoms) {
    for (const key of Object.keys(k.stock) as Array<keyof typeof k.stock>) k.stock[key] = 0;
  }
  const plain = demand.kingdoms.find((k) => k.id === 'plain')!;
  plain.stock.wheat = 1530 - 1712 + 1530; // after cycle: exactly 1530 = cover
  const warehouse = createEmptyWarehouse();
  warehouse.crops = 10000; warehouse.fish = 10000; warehouse.bread = 10000;
  warehouse.stone = 10000; warehouse.iron = 10000; warehouse.copper = 10000;
  warehouse.water = 10000; warehouse.wood = 10000;
  warehouse.wheat = 0;
  const res = runWorldDemandMonth({
    demand, warehouse, prices: { ...BASE_BUY_PRICES },
    population: 10, month: 1, treasurySilver: 100000, minimumWageGold: 12,
  });
  check('neighbor at one month cover sells no food',
    res.warehouse.wheat === 0 && res.importUnits === 0,
    `wheat=${res.warehouse.wheat} units=${res.importUnits}`);
}

// Cert speed exactness: living factor values unchanged.
{
  const w = (h?: number[]) => ({ needHistory7: h });
  check('living factor no history = 1', livingEfficiencyFactor(w()) === 1
    && livingFactorForWorkers([w(), w([])]) === 1);
  check('living factor deprived exact',
    livingEfficiencyFactor(w([40, 40])) === Math.max(0.7, Math.min(1, 0.7 + 40 / 200)));
  check('living factor thriving exact',
    livingEfficiencyFactor(w([100, 100])) === Math.min(1.05, 1 + 10 / 200));
  const crew = [w([40]), w([100]), w()];
  check('crew mean excludes no-history, exact',
    livingFactorForWorkers(crew)
      === (livingEfficiencyFactor(w([40])) + livingEfficiencyFactor(w([100]))) / 2);
}

console.log(`v3165-food-surplus: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
