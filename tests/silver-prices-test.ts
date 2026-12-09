// Silver-price correction probe (owner ruling 2026-12-08).
// Prices are SILVER per unit; copper is the half-silver step
// (2 copper = 1 silver, 200 copper = 1 gold). Character-used goods
// start inside 1..20 silver. Settlement must conserve value exactly.
import { BASE_BUY_PRICES, createEmptyTradeVolumes, TRADED_RESOURCES } from '../src/game/constants';
import { executeTrade, rolloverBoursePrices } from '../src/game/economy';
import { sanitizePricesOnHydrate } from '../src/game/cleanAmounts';
import { COPPER_PER_GOLD, COPPER_PER_SILVER, formatPriceSilverAr } from '../src/game/silver';
import { transferSilverExact, totalWorldSilver } from '../src/game/goldLedger';
import { computeWorldBourseRoll, createInitialWorldBourse, normalizeWorldBourseDoc, serializeWorldBourseForFirestore } from '../src/net/worldBourse';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runLaborMatching } from '../src/game/laborOffice';
import { settleMonthlyAdvance } from '../src/game/wageSettlement';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

check('copper relation documented in code', COPPER_PER_SILVER === 2 && COPPER_PER_GOLD === 200);
const characterGoods = TRADED_RESOURCES.filter((r) => !['goldOre', 'gem', 'jewelry'].includes(r));
check('character goods start 1..20 silver', characterGoods.every((r) => BASE_BUY_PRICES[r] >= 1 && BASE_BUY_PRICES[r] <= 20),
  characterGoods.map((r) => `${r}=${BASE_BUY_PRICES[r]}`).join(','));
check('rare non-character goods may exceed 20 silver', BASE_BUY_PRICES.jewelry > 20);
check('Arabic price format shows silver fraction', formatPriceSilverAr(1.5).includes('1.5') && formatPriceSilverAr(1.5).includes('فضة'), formatPriceSilverAr(1.5));

// Demand step: strong net buying moves a cheap good by a copper/silver
// step (not integer-gold rounding, not mean reversion to anchor).
const bought = createEmptyTradeVolumes(); bought.crops = 40;
const sold = createEmptyTradeVolumes();
const up = rolloverBoursePrices({ ...BASE_BUY_PRICES }, bought, sold, 2, () => 0.5, { crops: 2 });
check('numerical example: 40 net requests move crops 9 -> 11 silver', up.prices.crops === 11,
  `${BASE_BUY_PRICES.crops} -> ${up.prices.crops}`);
const bought10 = createEmptyTradeVolumes(); bought10.crops = 10;
const up10 = rolloverBoursePrices({ ...BASE_BUY_PRICES }, bought10, createEmptyTradeVolumes(), 2, () => 0.5, { crops: 2 });
check('movement is proportional: 10 net requests move crops 9 -> 9.5 silver', up10.prices.crops === 9.5,
  `${BASE_BUY_PRICES.crops} -> ${up10.prices.crops}`);
const boughtTiny = createEmptyTradeVolumes(); boughtTiny.crops = 2;
const upTiny = rolloverBoursePrices({ ...BASE_BUY_PRICES }, boughtTiny, createEmptyTradeVolumes(), 2, () => 0.5, { crops: 2 });
check('tiny net demand does not ratchet a full copper step', upTiny.prices.crops === BASE_BUY_PRICES.crops,
  `${BASE_BUY_PRICES.crops} -> ${upTiny.prices.crops}`);
const bought400 = createEmptyTradeVolumes(); bought400.crops = 400;
const up400 = rolloverBoursePrices({ ...BASE_BUY_PRICES }, bought400, createEmptyTradeVolumes(), 2, () => 0.5, { crops: 0.2 });
check('anti-manipulation daily cap: 400 requests cannot jump crops past 12 silver in one day', up400.prices.crops === 12,
  `${BASE_BUY_PRICES.crops} -> ${up400.prices.crops}`);
const boughtTools = createEmptyTradeVolumes(); boughtTools.tools = 40;
const upTools = rolloverBoursePrices({ ...BASE_BUY_PRICES }, boughtTools, createEmptyTradeVolumes(), 2, () => 0.5, { tools: 2 });
check('difficult/rare good moves more per request than crops', upTools.prices.tools - BASE_BUY_PRICES.tools > up.prices.crops - BASE_BUY_PRICES.crops,
  `tools ${BASE_BUY_PRICES.tools} -> ${upTools.prices.tools}`);
let repeated = { ...BASE_BUY_PRICES };
for (let d = 0; d < 3; d++) repeated = rolloverBoursePrices(repeated, bought, sold, 2, () => 0.5, { crops: 2 }).prices;
check('persistent need keeps moving price over days', repeated.crops > up.prices.crops, `crops -> ${repeated.crops}`);
const soldHeavy = createEmptyTradeVolumes(); soldHeavy.crops = 40;
const down = rolloverBoursePrices({ ...BASE_BUY_PRICES, crops: 18 }, createEmptyTradeVolumes(), soldHeavy, 2, () => 0.5, { crops: 9 });
check('supply surplus lowers price proportionally', down.prices.crops === 16, `18 -> ${down.prices.crops}`);
check('prices keep copper half-steps on hydrate', sanitizePricesOnHydrate({ crops: 1.5 }, 2).crops === 1.5,
  String(sanitizePricesOnHydrate({ crops: 1.5 }, 2).crops));

// Exact silver settlement: 1.5 silver moves, world value conserved.
const fresh = createFreshGameState(2002);
const before = totalWorldSilver(fresh as never);
const tx = transferSilverExact(fresh as never, {
  from: 'treasury', to: 'palace', amountSilver: 1.5, kind: 'trade', labelAr: 'probe',
});
check('transferSilverExact moves 1.5 silver', tx.ok && tx.movedSilver === 1.5);
check('silver settlement conserves world value', Math.abs(totalWorldSilver(tx.state as never) - before) < 1e-9,
  `${before} -> ${totalWorldSilver(tx.state as never)}`);

// Bourse trade settles in silver, not gold: buying 10 crops at
// 9 silver costs 90 silver = 0.9 gold of value.
const trade = executeTrade(fresh.cubes, 10, fresh.warehouse, fresh.prices, createEmptyTradeVolumes(), createEmptyTradeVolumes(), 'crops', 'buy', 10, undefined, 1000);
check('bourse buy cost is silver-denominated', (trade as unknown as { totalSilverMoved?: number }).totalSilverMoved === 90,
  JSON.stringify(trade));

// World continuity: a new kingdom syncing an existing world bourse
// adopts world prices (not genesis), and aggregate volumes move them.
const world = normalizeWorldBourseDoc({ ...createInitialWorldBourse(0), day: 61, prices: { ...BASE_BUY_PRICES, bread: 19 }, previousPrices: { ...BASE_BUY_PRICES } });
const joined = gameReducer(fresh, { type: 'SYNC_WORLD_BOURSE', prices: world.prices, previousPrices: world.previousPrices, inflationIndex: world.inflationIndex });
check('new kingdom inherits world price', joined.prices.bread === 19, String(joined.prices.bread));
const rolled = computeWorldBourseRoll({ ...world, dailyBought: { ...createEmptyTradeVolumes(), bread: 60 }, dailySold: createEmptyTradeVolumes() }, 86_400_000, () => 0.5);
check('kingdom demand moves shared world price', rolled.bourse.prices.bread > 19, String(rolled.bourse.prices.bread));
const serialized = serializeWorldBourseForFirestore(rolled.bourse, 86_400_000);
check('world bourse document matches published 16-key shape', Object.keys(serialized.prices).length === 16 && 'meat' in serialized.prices && !('lamb' in serialized.prices) && Object.keys(serialized.dailyBought).length === 16, Object.keys(serialized.prices).join(','));

// Zero demand must not pump price on scarcity alone.
const idle = rolloverBoursePrices({ ...BASE_BUY_PRICES }, createEmptyTradeVolumes(), createEmptyTradeVolumes(), 2, () => 0.5, { crops: 0.1 });
check('zero demand does not pump price', idle.prices.crops === BASE_BUY_PRICES.crops, String(idle.prices.crops));
// Duplicate shares cannot mint.
const rich = { ...fresh, citizens: fresh.citizens.map((c, i) => i === 0 ? { ...c, wealth: 1, wageSilver: 0 } : c), citizenWealth: fresh.citizens.reduce((a, c, i) => a + (i === 0 ? 1 : c.wealth), 0) };
const dupBefore = totalWorldSilver(rich as never);
const dup = transferSilverExact(rich as never, { from: 'citizens', to: 'treasury', amountSilver: 200, citizenShares: [{ citizenId: rich.citizens[0].id, amount: 100 }, { citizenId: rich.citizens[0].id, amount: 100 }], kind: 'trade', labelAr: 'probe' });
check('duplicate shares cannot mint', dup.movedSilver <= 100 && Math.abs(totalWorldSilver(dup.state as never) - dupBefore) < 1e-9, `moved=${dup.movedSilver}`);
// Copper conservation regression: a treasury holding 100.5 silver
// must not allocate 101 silver of wage credits.
{
  let s: any = createFreshGameState(13);
  const farmCube = s.cubes[11 * 12 + 9];
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: farmCube.id, themeId: 'farm' });
  s = { ...s, citizens: runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths).citizens };
  const citizenValue = (cs: any[]) => cs.reduce((a, c) => a + c.wealth * 100 + (c.wageSilver ?? 0), 0);
  const beforeValue = citizenValue(s.citizens) + 100.5;
  const res: any = settleMonthlyAdvance({
    citizens: s.citizens, cubes: s.cubes, population: s.population,
    treasury: { gold: 1, silver: 0.5 }, palaceGold: 0,
    arrears: { gold: 0, silver: 0 }, taxPolicy: { mode: 'none', percent: 0 },
    minimumWageGold: 12, boundaryDay: 31,
  });
  const afterValue = citizenValue(res.citizens) + res.treasury.gold * 100 + res.treasury.silver + res.palaceGold * 100;
  check('wage split conserves copper exactly', afterValue === beforeValue, `${beforeValue} -> ${afterValue}`);
}
console.log(`silver-prices: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
