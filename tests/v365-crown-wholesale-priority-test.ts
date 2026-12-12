// V3.65 — crown wholesale priority (measured V3.62: wholesale to
// treasury only ~27 gold/month balanced while crown stock sat in the
// warehouse and private mills/bakeries starved beside it — warehouse
// wheat/flour had NO leg into a chain consumer, only producer-push
// legs existed). Law: before producer-push dispatch, a PRIVATE chain
// consumer whose input store runs low buys from the crown warehouse
// first, on a real carried leg at the wholesale price (payer = the
// private owner, payee = treasury). Crown consumers keep the old
// sourcing; no stock, no leg — nothing is invented.
// Run: bun tests/v365-crown-wholesale-priority-test.ts
import { advanceChainTick } from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

function kingdom(theme: string, privateOwner: boolean, stock: Record<string, number>) {
  const s: any = createFreshGameState(1000000);
  const empty = s.cubes.filter((c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId);
  const cube = empty[0];
  cube.themeId = theme; cube.builtAt = 1;
  if (privateOwner) cube.privateOwnerId = s.citizens[0].id;
  s.warehouse = { ...s.warehouse, water: 500, ...stock };
  s.population = 30;
  const citizens = s.citizens.map((c: any) => ({ ...c, wealth: 500 }));
  const gold = {
    gold: 1000, treasurySilver: 0, citizenWealth: 500 * citizens.length,
    palaceOfPeople: s.palaceOfPeople, peoplesBank: s.peoplesBank,
    ledger: [], day: 1, citizens,
  };
  const res = advanceChainTick({
    cubes: s.cubes, warehouse: s.warehouse, chains: s.chains,
    population: s.population, citizens, gold,
  } as any);
  return { s, cube, res };
}

// Private mill + crown wheat in warehouse -> wholesale pull leg.
{
  const { cube, res } = kingdom('mill', true, { wheat: 50 });
  const leg = res.chains.jobs.find((j: any) => j.fromKey === 'warehouse' && j.toCubeId === cube.id && j.resource === 'wheat');
  check('private mill buys crown wheat first (warehouse leg exists)', !!leg,
    JSON.stringify(res.chains.jobs.map((j: any) => [j.fromKey, j.toCubeId, j.resource])));
  check('leg is a wholesale order: owner pays treasury',
    !!leg?.order && leg.order.payee === 'treasury' && typeof leg.order.payer === 'number' && leg.order.priceSilver > 0,
    JSON.stringify(leg?.order));
  check('warehouse wheat actually left the stock', res.warehouse.wheat < 50, String(res.warehouse.wheat));
}
// Private bakery + crown flour -> same law on the flour link.
{
  const { cube, res } = kingdom('bakery', true, { flour: 50 });
  const leg = res.chains.jobs.find((j: any) => j.fromKey === 'warehouse' && j.toCubeId === cube.id && j.resource === 'flour');
  check('private bakery buys crown flour first', !!leg && leg.order?.payee === 'treasury',
    JSON.stringify(res.chains.jobs.map((j: any) => [j.fromKey, j.resource])));
}
// No crown stock -> no invented leg.
{
  const { res } = kingdom('mill', true, { wheat: 0 });
  check('empty warehouse invents no leg',
    !res.chains.jobs.some((j: any) => j.fromKey === 'warehouse' && j.resource === 'wheat'));
}
// Crown mill: internal sourcing unchanged, no wholesale order to itself.
{
  const { cube, res } = kingdom('mill', false, { wheat: 50 });
  const leg = res.chains.jobs.find((j: any) => j.fromKey === 'warehouse' && j.toCubeId === cube.id);
  check('crown consumer gets no self-wholesale leg', !leg || !leg.order,
    JSON.stringify(leg?.order));
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
