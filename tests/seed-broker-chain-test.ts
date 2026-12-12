// V3.76 seed->broker->bread simulation + economic measure.
// Run: bun tests/seed-broker-chain-test.ts
import { advanceChainTick } from '../src/game/chains';
import { applyInstantTrades, netInstantTrades } from '../src/game/liveBourse';
import { createFreshGameState } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import type { ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

function kingdom(withShop: boolean) {
  const state = createFreshGameState(1_000_000);
  const placed: Partial<Record<ThemeId, number>> = {};
  const spots: Array<[number, number]> = [[9, 9], [10, 9], [11, 10], [11, 9]]; // 142 left empty as street
  let i = 0;
  const place = (t: ThemeId) => {
    const [row, col] = spots[withShop ? i++ : (t === 'wheat_farm' ? 0 : t === 'mill' ? 2 : 3)];
    const c = state.cubes.find(x => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = t; c.secondThemeId = null; c.builtAt = 1; placed[t] = c.id;
  };
  place('wheat_farm'); if (withShop) place('shop'); place('mill'); place('bakery');
  state.warehouse.water = 5000;
  state.population = 30;
  return { state, placed };
}

function run(withShop: boolean, ticks: number) {
  const { state, placed } = kingdom(withShop);
  let cubes = state.cubes, warehouse = { ...state.warehouse }, chains = state.chains;
  let prices = { ...state.prices }; let pressure = {};
  let events = 0, priceMoves = 0;
  const gold = { gold: state.gold, treasurySilver: 0, citizenWealth: state.citizenWealth, palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, ledger: state.ledger, day: 1, citizens: state.citizens };
  for (let t = 0; t < ticks; t++) {
    const res = advanceChainTick({ cubes, warehouse, chains, population: 30, citizens: state.citizens, prices, gold });
    cubes = res.cubes; warehouse = res.warehouse; chains = res.chains;
    events += res.tradeEvents.length;
    const inst = applyInstantTrades(prices, pressure, netInstantTrades(res.tradeEvents));
    if (inst.moved.length) priceMoves++;
    prices = inst.prices; pressure = inst.pressure;
  }
  const store = (t: ThemeId) => chains.stores[makeSlotKey(placed[t]!, 0)];
  return { state, placed, cubes, warehouse, chains, prices, events, priceMoves, store };
}

const TICKS = 7200; // one game day of seconds
const broker = run(true, TICKS);
const legacy = run(false, TICKS);
console.log('BROKER ', JSON.stringify({ totals: broker.chains.totals, warehouseSeeds: broker.warehouse.seeds, shop: broker.store('shop'), prices: { seeds: broker.prices.seeds, wheat: broker.prices.wheat, flour: broker.prices.flour, bread: broker.prices.bread }, events: broker.events, priceMoveTicks: broker.priceMoves }));
console.log('LEGACY ', JSON.stringify({ totals: legacy.chains.totals, warehouseSeeds: legacy.warehouse.seeds, prices: { seeds: legacy.prices.seeds, wheat: legacy.prices.wheat, bread: legacy.prices.bread }, events: legacy.events, priceMoveTicks: legacy.priceMoves }));

check('farmer sows bought seed (seeds consumed > 0)', broker.chains.totals.seedsConsumedByFarm > 0);
check('wheat harvested through seed gate', broker.chains.totals.wheatHarvested > 0);
check('mill ground flour via broker', broker.chains.totals.flourProduced > 0);
check('bakery baked bread via broker', broker.chains.totals.breadProduced > 0);
check('bread reaches shop shelf or warehouse', (broker.store('shop')?.bread ?? 0) + broker.warehouse.bread > 0, JSON.stringify(broker.store('shop')));
check('seed selection recycles wheat->seeds or genesis seed still flowing', broker.chains.totals.seedsSelected > 0 || broker.warehouse.seeds < 30);
check('trade events emitted for instant bourse', broker.events > 0);
check('prices moved intraday (not waiting a day)', broker.priceMoves > 0, `moves=${broker.priceMoves}`);
check('no-shop legacy still produces (fallback intact)', legacy.chains.totals.breadProduced > 0);
console.log(`MEASURE broker bread=${broker.chains.totals.breadProduced} legacy bread=${legacy.chains.totals.breadProduced} broker wheat=${broker.chains.totals.wheatHarvested} legacy wheat=${legacy.chains.totals.wheatHarvested}`);
console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
