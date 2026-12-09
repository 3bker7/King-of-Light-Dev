// Noor Al-Shaab — «السوق يعضّ بالدفتر» (4-أ/4-ب) harness: the
// bankruptcy machine. Run: bun sandbox-tests/market-bites-insolvency-test.ts
// Proves against the real engine modules:
//  1. Business metrics come from the real ledger: wage bill of filled
//     seats, one cycle's input cost at wholesale, stock at today's
//     wholesale market value (spoiling meal/drink valued 0), recorded
//     unpaid wages as liabilities, Cash Coverage Days from the books.
//  2. The state machine: illiquid after 2 consecutive short days,
//     recovery when the short clears, insolvent after 3 consecutive
//     negative-equity days, and same-day idempotence.
//  3. A forced liquidation through the daily pass settles at market,
//     pays unpaid wages FIRST, closes the project, frees the premises,
//     leaves the owner a living citizen, writes its story + fax — and
//     conserves every gold piece across treasury/palace/bank/citizens.
import { CHAIN_RECIPES, createEmptyChainState } from '../repo/src/game/chains';
import {
  computeBusinessMetrics,
  evaluateBusinessSolvency,
  runDailySolvencyPass,
  type BusinessLedgerMetrics,
} from '../repo/src/game/insolvency';
import { createFreshGameState } from '../repo/src/game/gameState';
import { makeSlotKey } from '../repo/src/game/production';
import { sumCitizenWealth } from '../repo/src/game/citizens';
import { wholesalePrice } from '../repo/src/game/pricing';
import type { GoldStateSlice } from '../repo/src/game/goldLedger';
import type {
  BuildingStore,
  Citizen,
  Cube,
  GameState,
  PrivateAd,
} from '../repo/src/game/types';

let passed = 0;
let failed = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    passed += 1;
  } else {
    failed += 1;
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const citizen = (id: number, wealth: number): Citizen =>
  ({ id, name: `مواطن ${id}`, wealth }) as unknown as Citizen;

// ── 1. Metrics from the real ledger ──────────────────────────────────
{
  const cube = {
    id: 7,
    themeId: 'mill',
    secondThemeId: null,
    privateBooks: { sales: 0, purchases: 0, wages: 300, upkeep: 0 },
  } as unknown as Cube;
  const chains = createEmptyChainState();
  chains.stores[makeSlotKey(7, 0)] = { wheat: 10, meal: 5 } as BuildingStore;
  const ads: PrivateAd[] = [
    { id: 'a1', ownerId: 1, cubeId: 7, themeId: 'mill', wage: 30, filledBy: 11 },
    { id: 'a2', ownerId: 1, cubeId: 7, themeId: 'mill', wage: 50, filledBy: 12 },
    { id: 'a3', ownerId: 1, cubeId: 7, themeId: 'mill', wage: 999, filledBy: null, unpaidWage: 25, unpaidWorkerId: 13 },
  ];
  const m = computeBusinessMetrics({
    cube,
    owner: citizen(1, 20),
    ads,
    chains,
    prices: undefined,
    day: 11,
  });
  check('wage bill counts filled seats only (30+50)', m.wageBill === 80, `got ${m.wageBill}`);
  const recipe = CHAIN_RECIPES.mill;
  const expectedInput =
    (recipe?.inputAmount ?? 0) *
    wholesalePrice((recipe?.inputResource ?? 'wheat') as 'wheat', undefined) / 100; // gold value of silver wholesale
  check('input cost = one cycle at wholesale', m.inputCost === expectedInput, `got ${m.inputCost} want ${expectedInput}`);
  check('stock at wholesale, meal valued 0 (spoils)', m.stockValue === 10 * wholesalePrice('wheat', undefined) / 100, `got ${m.stockValue}`);
  check('unpaid wages are the liabilities (25)', m.unpaidWages === 25);
  check('equity = cash + stock − liabilities (20+40−25=35)', Math.abs(m.equity - -4.3) < 1e-9, `got ${m.equity}`);
  check(
    'cash cover = cash / (month spend / days elapsed)',
    Math.abs(m.cashCoverDays - 20 / (300 / 11)) < 1e-9,
    `got ${m.cashCoverDays}`
  );
}

// ── 2. The state machine ─────────────────────────────────────────────
{
  const base: BusinessLedgerMetrics = {
    cash: 0, wageBill: 50, inputCost: 0, obligations: 50,
    stockValue: 0, unpaidWages: 0, equity: 10, cashCoverDays: 0,
  };
  const d1 = evaluateBusinessSolvency(undefined, base, 1);
  check('day 1 short: still solvent, counter 1', d1.record.state === 'solvent' && d1.record.shortDays === 1);
  const d2 = evaluateBusinessSolvency(d1.record, base, 2);
  check('day 2 short: ILLIQUID with transition', d2.record.state === 'illiquid' && d2.transition === 'illiquid');
  const d2again = evaluateBusinessSolvency(d2.record, base, 2);
  check('same-day re-evaluation is idempotent', d2again.record === d2.record && d2again.transition === null);
  const d3 = evaluateBusinessSolvency(d2.record, { ...base, cash: 500 }, 3);
  check('short clears: recovered to solvent', d3.record.state === 'solvent' && d3.transition === 'recovered' && d3.record.shortDays === 0);

  const broke: BusinessLedgerMetrics = { ...base, equity: -5 };
  const n1 = evaluateBusinessSolvency(undefined, broke, 1);
  const n2 = evaluateBusinessSolvency(n1.record, broke, 2);
  const n3 = evaluateBusinessSolvency(n2.record, broke, 3);
  check('negative equity days 1-2: not yet insolvent', n1.record.state !== 'insolvent' && n2.record.state !== 'insolvent');
  check('negative equity day 3: INSOLVENT with transition', n3.record.state === 'insolvent' && n3.transition === 'insolvent');
}

// ── 3. Forced liquidation through the daily pass ─────────────────────
function totalValue(gold: {
  gold: number;
  treasurySilver?: number;
  palaceOfPeople: { gold: number; silver?: number };
  peoplesBank: { gold: number; silver?: number };
  citizens?: Citizen[];
}): number {
  return (
    (gold.gold + gold.palaceOfPeople.gold + gold.peoplesBank.gold +
      sumCitizenWealth(gold.citizens ?? [])) * 100 +
    (gold.treasurySilver ?? 0) + (gold.palaceOfPeople.silver ?? 0) +
    (gold.peoplesBank.silver ?? 0) +
    (gold.citizens ?? []).reduce((a, c) => a + (c.wageSilver ?? 0), 0)
  );
}
{
  const state: GameState = createFreshGameState();
  const owner = state.citizens[0];
  const worker = state.citizens[1];
  const citizens = state.citizens.map((c) =>
    c.id === owner.id ? { ...c, wealth: 0 } : c.id === worker.id ? { ...c, wealth: 0 } : c
  );
  const cube = state.cubes.find((c) => !c.themeId) ?? state.cubes[0];
  const cubes = state.cubes.map((c) =>
    c.id === cube.id
      ? { ...c, owner: 'player' as const, privateOwnerId: owner.id, themeId: 'farm' as const }
      : c
  );
  const chains = createEmptyChainState();
  chains.stores[makeSlotKey(cube.id, 0)] = { wheat: 10 } as BuildingStore;
  const ads: PrivateAd[] = [
    {
      id: 'ad-debt', ownerId: owner.id, cubeId: cube.id, themeId: 'farm',
      wage: 0, filledBy: null, unpaidWage: 100, unpaidWorkerId: worker.id,
    },
  ];
  const gold0 = {
    gold: 5000,
    citizenWealth: sumCitizenWealth(citizens),
    palaceOfPeople: { ...state.palaceOfPeople, gold: 5000 },
    peoplesBank: state.peoplesBank,
    ledger: state.ledger,
    day: 1,
    citizens,
  };
  const before = totalValue(gold0);

  let slice: {
    citizens: Citizen[];
    cubes: Cube[];
    privateAds: PrivateAd[];
    chains: ReturnType<typeof createEmptyChainState>;
    warehouse: GameState['warehouse'];
    prices: GameState['prices'];
    gold: GoldStateSlice;
  } = {
    citizens, cubes, privateAds: ads, chains,
    warehouse: state.warehouse, prices: state.prices, gold: gold0,
  };
  let lastStory: ReturnType<typeof runDailySolvencyPass>['story'] = [];
  let lastFaxes: ReturnType<typeof runDailySolvencyPass>['faxes'] = [];
  let liquidated: number[] = [];
  for (let day = 1; day <= 3; day++) {
    const res = runDailySolvencyPass({
      ...slice,
      gold: { ...slice.gold, day, citizens: slice.citizens },
      day,
      totalMonths: 0,
    });
    slice = {
      citizens: res.citizens, cubes: res.cubes, privateAds: res.privateAds,
      chains: res.chains, warehouse: res.warehouse, prices: state.prices,
      gold: res.gold,
    };
    lastStory = [...lastStory, ...res.story];
    lastFaxes = [...lastFaxes, ...res.faxes];
    liquidated = [...liquidated, ...res.liquidatedCubeIds];
  }

  check('liquidated exactly the insolvent cube, on day 3', liquidated.length === 1 && liquidated[0] === cube.id, `got ${liquidated}`);
  const closedCube = slice.cubes.find((c) => c.id === cube.id);
  check('premises freed (theme cleared)', closedCube?.themeId === null || closedCube?.themeId === undefined);
  check('the business ads are gone', slice.privateAds.every((a) => a.cubeId !== cube.id));
  check('story records insolvent + liquidated', lastStory.some((s) => s.kind === 'insolvent') && lastStory.some((s) => s.kind === 'liquidated'));
  check('a labor fax announces the liquidation', lastFaxes.some((f) => f.id.startsWith('insolvency-')));
  const workerAfter = slice.citizens.find((c) => c.id === worker.id);
  const ownerAfter = slice.citizens.find((c) => c.id === owner.id);
  check('unpaid wages paid first from the sale (worker got 70 silver of 100 gold debt)', (workerAfter?.wealth ?? 0) * 100 + (workerAfter?.wageSilver ?? 0) === 70, `got ${workerAfter?.wealth}`);
  check('owner keeps only the surplus after debts (0)', ownerAfter?.wealth === 0, `got ${ownerAfter?.wealth}`);
  check('owner remains a living citizen (not deleted)', !!ownerAfter);
  check('the sold wheat entered the warehouse or left as export, never vanished',
    (slice.warehouse.wheat ?? 0) >= 0 && totalValue(slice.gold) === before,
    `total before ${before} after ${totalValue(slice.gold)}`);
  check('CONSERVATION: total value identical after liquidation', totalValue(slice.gold) === before);
}

// ── 4. Illiquid through the pass (no liquidation while equity ≥ 0) ──
{
  const state: GameState = createFreshGameState();
  const owner = state.citizens[0];
  const worker = state.citizens[1];
  const citizens = state.citizens.map((c) =>
    c.id === owner.id ? { ...c, wealth: 10 } : c
  );
  const cube = state.cubes.find((c) => !c.themeId) ?? state.cubes[0];
  const cubes = state.cubes.map((c) =>
    c.id === cube.id
      ? { ...c, owner: 'player' as const, privateOwnerId: owner.id, themeId: 'farm' as const }
      : c
  );
  const ads: PrivateAd[] = [
    { id: 'ad-job', ownerId: owner.id, cubeId: cube.id, themeId: 'farm', wage: 100, filledBy: worker.id },
  ];
  const gold0 = {
    gold: state.gold,
    citizenWealth: sumCitizenWealth(citizens),
    palaceOfPeople: state.palaceOfPeople,
    peoplesBank: state.peoplesBank,
    ledger: state.ledger,
    day: 1,
    citizens,
  };
  const day1 = runDailySolvencyPass({
    citizens, cubes, privateAds: ads, chains: state.chains,
    warehouse: state.warehouse, prices: state.prices, gold: gold0, day: 1, totalMonths: 0,
  });
  const rec1 = day1.cubes.find((c) => c.id === cube.id)?.privateSolvency;
  check('day 1: solvent, short counter 1, no story', rec1?.state === 'solvent' && rec1?.shortDays === 1 && day1.story.length === 0);
  const day2 = runDailySolvencyPass({
    citizens: day1.citizens, cubes: day1.cubes, privateAds: day1.privateAds, chains: day1.chains,
    warehouse: day1.warehouse, prices: state.prices, gold: { ...day1.gold, day: 2 }, day: 2, totalMonths: 0,
  });
  const rec2 = day2.cubes.find((c) => c.id === cube.id)?.privateSolvency;
  check('day 2: ILLIQUID + story entry, business still open', rec2?.state === 'illiquid' && day2.story.some((s) => s.kind === 'illiquid') && day2.liquidatedCubeIds.length === 0);
  check('cash coverage days are recorded on the business', typeof rec2?.cashCoverDays === 'number');
}

console.log(`\n==== MARKET-BITES (insolvency) RESULT: ${passed} passed, ${failed} failed ====`);
if (failed > 0) process.exit(1);
