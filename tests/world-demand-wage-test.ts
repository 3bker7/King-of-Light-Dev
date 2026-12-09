// World-demand export + wage-indexation probe (owner rulings 2026-12-08).
// Export must be genuine surplus sold to a finite counterparty purse;
// the wage floor must track the living basket at a balanced pace.
import { BASE_BUY_PRICES, createEmptyWarehouse } from '../src/game/constants';
import {
  createWorldDemandState,
  runWorldDemandMonth,
  sanitizeWorldDemandState,
  worldDemandSilver,
} from '../src/game/worldDemand';
import {
  computeLivingBasketIndex,
  createWageIndexState,
  evolveWageIndex,
} from '../src/game/wageIndex';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

// Living basket: genesis prices = 100; doubled food prices raise it.
check('living basket at genesis prices is 100',
  computeLivingBasketIndex({ ...BASE_BUY_PRICES }) === 100,
  String(computeLivingBasketIndex({ ...BASE_BUY_PRICES })));
const dearer = { ...BASE_BUY_PRICES, crops: BASE_BUY_PRICES.crops * 2, fish: BASE_BUY_PRICES.fish * 2, bread: BASE_BUY_PRICES.bread * 2 };
check('living basket rises with food prices',
  computeLivingBasketIndex(dearer) > 130,
  String(computeLivingBasketIndex(dearer)));

// Wage indexation: balanced pace — no daily/monthly jump, quarterly step
// capped, ratchet never lowers, target tracks the basket.
{
  let idx = createWageIndexState();
  let floor = 12;
  const hot = Object.fromEntries(Object.entries(BASE_BUY_PRICES).map(([k, v]) => [k, v * 2])) as typeof BASE_BUY_PRICES;
  // Month 1-2: basket already ~200 but no adjustment before the quarter.
  for (const m of [1, 2]) {
    const r = evolveWageIndex(idx, floor, hot, m);
    idx = r.state; floor = r.minimumWageGold;
  }
  check('no exaggerated monthly jump: floor still 12 before quarter', floor === 12, String(floor));
  const r3 = evolveWageIndex(idx, floor, hot, 3);
  idx = r3.state; floor = r3.minimumWageGold;
  check('quarterly step is balanced (+0.25 gold max at genesis scale)', floor === 12.25, String(floor));
  check('target tracks doubled basket (~24 gold)', idx.targetFloorGold >= 23 && idx.targetFloorGold <= 25,
    String(idx.targetFloorGold));
  check('reason names basket and pace in Arabic', idx.reasonAr.includes('سلة') && idx.reasonAr.includes('12.25'),
    idx.reasonAr);
  // Basket collapses for a full quarter: floor never falls (ratchet).
  let r6 = evolveWageIndex(idx, floor, { ...BASE_BUY_PRICES }, 4);
  r6 = evolveWageIndex(r6.state, r6.minimumWageGold, { ...BASE_BUY_PRICES }, 5);
  r6 = evolveWageIndex(r6.state, r6.minimumWageGold, { ...BASE_BUY_PRICES }, 6);
  check('floor never falls when prices fall', r6.minimumWageGold === 12.25, String(r6.minimumWageGold));
  // A royal decree above the indexed target is preserved.
  const r9 = evolveWageIndex(r6.state, 30, hot, 9);
  check('decree floor above target is preserved', r9.minimumWageGold === 30, String(r9.minimumWageGold));
}

// World demand: finite purses, genuine surplus only, conservation.
{
  const demand = createWorldDemandState();
  check('three neighboring kingdoms with finite purses',
    demand.kingdoms.length === 3 && demand.kingdoms.every((k) => k.treasurySilver > 0 && k.citizenSilver > 0));
  const warehouse = createEmptyWarehouse();
  warehouse.crops = 900; warehouse.fish = 800; warehouse.wood = 500; warehouse.stone = 500;
  warehouse.water = 900; warehouse.cotton = 500; warehouse.oil = 500;
  const beforeSilver = worldDemandSilver(demand);
  const res = runWorldDemandMonth({
    demand, warehouse, prices: { ...BASE_BUY_PRICES },
    population: 50, month: 1, treasurySilver: 0, minimumWageGold: 12,
  });
  check('export sells genuine surplus for silver', res.exportSilver > 0 && res.exportUnits > 0,
    `${res.exportUnits} units / ${res.exportSilver} silver`);
  check('export never sells the food reserve', res.warehouse.crops + res.warehouse.fish >= 800,
    `crops=${res.warehouse.crops} fish=${res.warehouse.fish}`);
  check('counterparty purse pays: world silver falls by net trade',
    Math.abs((beforeSilver - worldDemandSilver(res.demand)) - (res.exportSilver - res.importSilver)) < 0.001,
    `${beforeSilver} -> ${worldDemandSilver(res.demand)} export=${res.exportSilver} import=${res.importSilver}`);
  check('export volumes feed price formation (sold side)', (res.soldVolumes.crops ?? 0) > 0);
  check('trade reason is Arabic and named', res.demand.lastTradeAr.includes('تصدير'), res.demand.lastTradeAr);
  // Idempotent per month: same month again = no second trade.
  const again = runWorldDemandMonth({
    demand: res.demand, warehouse: res.warehouse, prices: { ...BASE_BUY_PRICES },
    population: 50, month: 1, treasurySilver: res.treasurySilver, minimumWageGold: 12,
  });
  check('same month cannot trade twice', again.exportSilver === 0 && again.importSilver === 0);
  // No surplus = no export (cannot sell what the kingdom does not own).
  const empty = runWorldDemandMonth({
    demand: createWorldDemandState(), warehouse: createEmptyWarehouse(),
    prices: { ...BASE_BUY_PRICES }, population: 50, month: 1,
    treasurySilver: 0, minimumWageGold: 12,
  });
  check('empty warehouse exports nothing', empty.exportSilver === 0 && empty.exportUnits === 0);
  // Forged save values are sanitized to bounded purses/stock.
  const forged = sanitizeWorldDemandState({
    month: 5,
    kingdoms: [{ id: 'x', nameAr: 'x', population: 1e9, treasurySilver: 1e15, citizenSilver: -5, stock: { crops: 1e12 }, specialtyAr: '' }],
    lastExportSilver: 0, lastImportSilver: 0, lastExportUnits: 0, lastImportUnits: 0, lastTradeAr: '',
  });
  check('forged world-demand save is bounded',
    forged.kingdoms.length === 3 && forged.kingdoms.every((k) => k.treasurySilver <= 2_000_000 && k.population <= 500));
}

console.log(`world-demand-wage: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
