// V3.112 working-capital priority: input purchases may not eat the
// owner's next filled-crew wage bill (measured seed11 mill sales82,
// input buys114, wage0). Affordable part settles at frozen unit
// price, remainder returns to seller; no credit/riba/mint.
import { advanceChainTick } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import { sumCitizenWealth } from '../src/game/citizens';
import type { PrivateAd, TransportJob } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => {
  if (ok) { pass++; console.log(`PASS ${n}`); }
  else { fail++; console.log(`FAIL ${n} ${d}`); }
};

function scenario(ownerGold: number, wage: number) {
  const state: any = createFreshGameState(99);
  state.totalMonths = 12;
  const seller = { ...state.citizens[0], id: 9001, wealth: 50, wageSilver: 0, jobCubeId: null, employerId: null };
  const buyer = { ...state.citizens[0], id: 9002, wealth: ownerGold, wageSilver: 0, jobCubeId: null, employerId: null };
  state.citizens.push(seller, buyer);
  const empty = state.cubes.filter((c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId);
  const farm = empty[0], mill = empty[1];
  farm.themeId = 'wheat_farm'; farm.privateOwnerId = seller.id;
  mill.themeId = 'mill'; mill.privateOwnerId = buyer.id;
  state.chains.stores[makeSlotKey(farm.id, 0)] = { wheat: 0, flour: 0, bread: 0, cotton: 0, cloth: 0, clothes: 0, meal: 0, drink: 0 };
  state.chains.stores[makeSlotKey(mill.id, 0)] = { wheat: 0, flour: 0, bread: 0, cotton: 0, cloth: 0, clothes: 0, meal: 0, drink: 0 };
  const job: TransportJob = {
    id: 1, resource: 'wheat', amount: 10,
    fromKey: makeSlotKey(farm.id, 0), toKey: makeSlotKey(mill.id, 0),
    fromCubeId: farm.id, toCubeId: mill.id,
    departTick: 0, arriveTick: 1, carrierCitizenId: null, pathCells: 1,
    order: { payer: buyer.id, payee: seller.id, priceSilver: 1000 },
  } as TransportJob;
  state.chains.jobs = [job];
  state.chains.tick = 0;
  state.chains.nextJobId = 100;
  const ads: PrivateAd[] = wage > 0
    ? [{ id: 'pad-x', ownerId: buyer.id, cubeId: mill.id, themeId: 'mill', wage, filledBy: 9003 } as PrivateAd]
    : [];
  const res = advanceChainTick({
    cubes: state.cubes, warehouse: state.warehouse, chains: state.chains,
    population: state.population, citizens: state.citizens, prices: state.prices,
    privateAds: ads,
    gold: {
      gold: state.gold, treasurySilver: state.treasurySilver ?? 0,
      citizenWealth: sumCitizenWealth(state.citizens),
      palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank,
      ledger: [], day: state.day, citizens: state.citizens,
    },
  });
  const citizens = res.gold?.citizens ?? state.citizens;
  const purse = (id: number) => {
    const c = citizens.find((x: any) => x.id === id);
    return c.wealth * 100 + (c.wageSilver ?? 0);
  };
  const millWheat = res.chains.stores[makeSlotKey(mill.id, 0)]?.wheat ?? 0;
  const farmWheat = res.chains.stores[makeSlotKey(farm.id, 0)]?.wheat ?? 0;
  const inFlight = res.chains.jobs.filter((j) => j.resource === 'wheat')
    .reduce((a, j) => a + j.amount, 0);
  return { purse, millWheat, farmWheat, inFlight, res };
}

// Buyer 20 gold, wage bill 14 gold -> spendable 6 gold = 600 silver,
// unit 100 silver -> accepts 6 of 10, remainder 4 returns to seller.
{
  const r = scenario(20, 14);
  check('partial load accepted above wage float', r.millWheat === 6, `mill ${r.millWheat}`);
  check('wage float intact after input purchase', r.purse(9002) === 1400, `purse ${r.purse(9002)}`);
  check('seller paid only accepted part', r.purse(9001) === 5600, `seller ${r.purse(9001)}`);
  check('remainder conserved at seller or in flight', r.farmWheat + r.inFlight === 4, `farm ${r.farmWheat} flight ${r.inFlight}`);
}
// Buyer at/below wage float: nothing settles, cargo returns whole.
{
  const r = scenario(14, 14);
  check('no input purchase from wage float', r.millWheat === 0 && r.purse(9002) === 1400, `mill ${r.millWheat} purse ${r.purse(9002)}`);
  check('whole cargo conserved', r.farmWheat + r.inFlight === 10, `farm ${r.farmWheat} flight ${r.inFlight}`);
}
// No filled crew: legacy full settlement unchanged.
{
  const r = scenario(20, 0);
  check('no crew means full purchase settles', r.millWheat === 10 && r.purse(9002) === 1000, `mill ${r.millWheat} purse ${r.purse(9002)}`);
}
// Rich buyer: full purchase, float still covered afterwards.
{
  const r = scenario(100, 14);
  check('rich buyer settles full load', r.millWheat === 10 && r.purse(9002) === 9000, `mill ${r.millWheat} purse ${r.purse(9002)}`);
}

console.log(`\nv3112: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
