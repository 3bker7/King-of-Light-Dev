// Noor Al-Shaab — the trading kingdom rebuilt on a construction that can hold a population.
// Run: npx tsx sandbox-tests/chain5-trading-kingdom-living.ts [months] [daily] [seeds] [none|asset|record]
//
// WHY THIS FILE EXISTS: the earlier trading kingdom placed a shop and a cafe on empty ground and nothing else. A village
// with commerce and no subsistence cannot feed or house children: measured on the game's own path it falls to five people
// by month twelve with no births at all. This file adds the four buildings the certification gate's own construction uses,
// a well, a sea, a farm and a house, and then the shop and the cafe on top, so the kingdom can reproduce while it trades.

// parked when the poverty share turned out to be arithmetic.
// Run: npx tsx sandbox-tests/chain5-trading-kingdom-relief.ts [months] [daily] [seeds] [none|asset|record]
//
// THE RULES, each a construction choice written down here and nowhere else:
//   none    - no relief at all: the reference.
//   asset   - relief only to households whose total money in hand is below three months of one adult-equivalent's
//             living cost. The asset line is MY choice, three baskets, and it is the thing the rule is named after.
//   record  - relief only to households that have been poor in two consecutive months, so the line follows a
//             household's record rather than its reading this month. Two months is MY choice.
// The payment itself is the Noor Brain's own measured relief (EconomyMeasuredRelief.measureAndPayRelief): the gap
// between a household's basket and its income, capped at relief_treasury_share of the crown's purse.

// Run: npx tsx sandbox-tests/chain5-trading-kingdom-private.ts [months] [daily] [seed,seed,...]
//
// WHY THIS FILE EXISTS: the trading kingdom in chain5-trading-kingdom-daily.ts picks the first two empty player
// cubes for its shop and cafe. Those cubes can sit outside the kingdom's connected territory, and the game's own
// world-placement sanitiser (production.ts, the connectivity pass) converts any owned cube outside the palace's
// component into neutral land and clears its theme. Measured on seed 4242: the private shop's theme is cleared at
// month 6, its two workers lose their posts at month 7, and its owner is gone by month 9. That is why the earlier
// runs showed no private employer at the end.
//
// WHAT THIS DOES DIFFERENTLY, and nothing else: it picks empty player cubes that touch the kingdom's built cubes,
// so the private shop is part of the connected territory and the sanitiser leaves it alone. Same seeds, same
// months, same pay path, same honest counter.

// Run: npx tsx sandbox-tests/chain5-poverty-honest.ts [months] [seed,seed,...]
//
// WHAT THIS MEASURES, and why each piece is the game's own number:
//  - WHO: every adult citizen (18+), the same adult test the brain adapter uses.
//  - MONEY IN HAND: his gold plus his held silver fraction (Citizen.wealth,
//    Citizen.wageSilver). A crown wage that was never paid appears here as
//    nothing, so the "wages paid only" rule is applied where it is exact,
//    by construction, not by a convention in the counter.
//  - A MONTH OF LIVING: the game's own living-cost index, computeFoodUnitCost
//    (spending.ts) — about 2 gold a person a month at index 100.
//  - THE LINE: the game's own poverty line, povertyLine (kingdomAdvisory.ts):
//    the larger of one month of living and 60% of the kingdom's median
//    monthly income, the at-risk-of-poverty convention.
//  - MEDIAN INCOME: the median over adults of money that actually ARRIVED in
//    his purse during the month (purse value after minus before, floored at
//    zero). That is money in hand, not money promised; it is net of what he
//    spent inside the month, which is stated as a limit, not hidden.
//
// The month path is the project's own gate harness path (chain5-soak-driver):
// a seeded genesis, one monthly processor per month, the result threaded back
// exactly as the live reducer does. No player acts; the kingdom is whatever
// its own mechanisms make of it.
//
// Nothing is tuned. Every number printed is what the run produced, including
// a village too small to carry a percentage.
import { createFreshGameState } from '../src/game/gameState';
import { settleDailyWageDay } from '../src/game/wageSettlement';
import { MONTH_DAYS } from '../src/game/constants';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { computeFoodUnitCost } from '../src/game/spending';
import { povertyLine } from '../src/game/kingdomAdvisory';
import { makeSlotKey } from '../src/game/production';
import { ageYears } from '../src/game/citizens';
import { measureAndPayRelief } from '../src/ai/noor-brain/economy/EconomyMeasuredRelief';

import type { GameState } from '../src/game/types';

const NOW = 1_700_000_000_000;
const ADULT_YEARS = 18;

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fnv(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Purse value in silver: gold x 100 + held silver fraction. */
/** Every coin in the world, in gold: treasury + palace + every citizen's purse. */
const worldGold = (s: GameState): number =>
  Math.round((Math.max(0, s.gold) + Math.max(0, s.palaceOfPeople?.gold ?? 0) + s.citizens.reduce((a, c) => a + purseSilver(c) / 100, 0)) * 100) / 100;

const purseSilver = (c: { wealth: number; wageSilver?: number }): number =>
  Math.max(0, Math.round(c.wealth * 100)) + Math.max(0, Math.min(99, Math.round(c.wageSilver ?? 0)));

const median = (xs: number[]): number => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

function advanceMonth(state: GameState, m: number, rng: () => number): GameState {
  const mp = runMonthlyProcessor({
    cubes: state.cubes,
    warehouse: state.warehouse,
    prices: state.prices,
    inflationIndex: state.inflationIndex,
    population: state.population,
    gold: state.gold,
    arrears: state.arrears,
    citizenWealth: state.citizenWealth,
    citizens: state.citizens,
    nextCitizenId: state.nextCitizenId,
    totalMonths: state.totalMonths,
    officeFaxes: state.officeFaxes,
    policeRecords: state.policeRecords,
    monthlyBusinessTax: state.monthlyBusinessTax,
    landRequests: state.landRequests,
    privateAds: state.privateAds,
    lastSpentMonth: state.lastSpentMonth,
    palaceOfPeople: state.palaceOfPeople,
    bankTrust: state.bankTrust,
    bankLoans: state.bankLoans,
    peoplesBank: state.peoplesBank,
    constructionIstisna: state.constructionIstisna,
    salarySystem: state.salarySystem,
    treasurySilver: state.treasurySilver,
    dailyBought: state.dailyBought as Record<string, number>,
    dailySold: state.dailySold as Record<string, number>,
    lastBankNetWorthWarnMonth: state.lastBankNetWorthWarnMonth,
    taxPolicy: state.taxPolicy,
    decrees: state.decrees,
    advisorBriefing: state.advisorBriefing,
    provinces: state.provinces,
    camp: state.camp,
    provinceEvents: state.provinceEvents,
    hungerFlag: state.hungerFlag,
    isOffline: false,
    eternalRecord: state.eternalRecord,
    lastDeathMonth: state.lastDeathMonth,
    estates: state.estates,
    cemetery: state.cemetery,
    inheritanceTrusts: state.inheritanceTrusts,
    inheritanceTrustsSilver: state.inheritanceTrustsSilver,
    assetShares: state.assetShares,
    shareOffers: state.shareOffers,
    decisionLog: state.decisionLog,
    citizenLearningEnabled: state.citizenLearningEnabled,
    cultureVector: state.cultureVector,
    cultureLedger: state.cultureLedger,
    mizanSnapshots: state.mizanSnapshots,
    wagePressure: state.wagePressure,
    health: state.health,
    chains: state.chains,
    populationLedger: state.populationLedger,
    day: m * 30 + 1,
    now: NOW + m * 3_600_000,
    rng,
  });
  state = {
    ...state,
    totalMonths: mp.totalMonths,
    population: mp.population,
    cubes: mp.cubes,
    warehouse: mp.warehouse,
    gold: mp.gold,
    arrears: mp.arrears,
    citizenWealth: mp.citizenWealth,
    citizens: mp.citizens,
    nextCitizenId: mp.nextCitizenId,
    officeFaxes: mp.officeFaxes,
    policeRecords: mp.policeRecords,
    lastMonthStats: mp.lastMonthStats,
    monthlyBusinessTax: mp.monthlyBusinessTax,
    landRequests: mp.landRequests,
    privateAds: mp.privateAds,
    lastSpentMonth: mp.lastSpentMonth,
    palaceOfPeople: mp.palaceOfPeople,
    bankTrust: mp.bankTrust,
    bankLoans: mp.bankLoans,
    peoplesBank: mp.peoplesBank,
    constructionIstisna: mp.constructionIstisna,
    salarySystem: mp.salarySystem,
    treasurySilver: mp.treasurySilver,
    advisorBriefing: mp.advisorBriefing,
    decrees: mp.decrees,
    provinces: mp.provinces,
    camp: mp.camp,
    provinceEvents: mp.provinceEvents,
    eternalRecord: mp.eternalRecord,
    lastDeathMonth: mp.lastDeathMonth,
    estates: mp.estates,
    cemetery: mp.cemetery,
    inheritanceTrusts: mp.inheritanceTrusts,
    inheritanceTrustsSilver: mp.inheritanceTrustsSilver,
    assetShares: mp.assetShares,
    shareOffers: mp.shareOffers,
    decisionLog: mp.decisionLog,
    cultureVector: mp.cultureVector,
    cultureLedger: mp.cultureLedger,
    mizanSnapshots: mp.mizanSnapshots,
    wagePressure: mp.wagePressure,
    health: mp.health,
    chains: mp.chains,
    populationLedger: mp.populationLedger,
    lastPayroll: mp.lastPayroll,
  };
  return state;
}


// ---------------------------------------------------- a kingdom that trades
//
// MY CONSTRUCTION, NOT A PLAYER'S: the harness buys no land and answers no
// prompt. It places one privately owned food shop and one crown cafe on empty
// ground, stocks their shelves from nothing, seats three adults in them and
// gives five households money to spend. Everything after that is the game's
// own monthly turn. The point is not that this kingdom is realistic; it is
// that trade exists, so a duty on trade can be seen to collect or not.

function stockStore(): any {
  return {
    wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0,
    clothes: 0, hide: 0, leather: 0, shoes: 0, tools: 0, meal: 0,
    drink: 0, fish: 0, crops: 0, fruit: 0, lamb: 0, beef: 0,
  };
}

function buildTradingKingdom(state: GameState): { privateShop: number | null; crownCafe: number | null } {
  const emptyAll = state.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  );
  // Order the empty player cubes by how many of their four orthogonal neighbours are already owned, so the
  // shop and the cafe land inside the kingdom's connected territory rather than on an island.
  const ownedById = new Map<number, boolean>(state.cubes.map((c) => [c.id, c.owner === 'player' || c.owner === 'bank']));
  const GRID = Math.max(1, Math.round(Math.sqrt(state.cubes.length)));
  const touchesOwned = (c: any): number => {
    const r = Math.floor(c.id / GRID);
    const col = c.id % GRID;
    const ids = [r > 0 ? c.id - GRID : -1, r < GRID - 1 ? c.id + GRID : -1, col > 0 ? c.id - 1 : -1, col < GRID - 1 ? c.id + 1 : -1];
    return ids.filter((i) => i >= 0 && ownedById.get(i) === true).length;
  };
  const empty = [...emptyAll].sort((a, b) => touchesOwned(b) - touchesOwned(a));
  const adults = state.citizens.filter((c) => ageYears(c, state) >= ADULT_YEARS);
  if (empty.length < 2 || adults.length < 2) return { privateShop: null, crownCafe: null };
  // THE FOUR THAT LET IT LIVE, before the two that let it trade.
  const at = (col: number, row: number) => state.cubes.find((c) => c.col === col && c.row === row);
  // THE LADDER (a construction dial, not the model's behaviour): REMOVE names living buildings to take away, so the
  // question "what makes the band reachable" can be answered one building at a time instead of argued.
  const remove = new Set((process.env.REMOVE ?? '').split(',').map((x) => x.trim()).filter(Boolean));
  for (const [col, row, themeId] of [[9, 9, 'well'], [9, 10, 'sea'], [9, 11, 'farm'], [11, 11, 'house']] as any[]) {
    if (remove.has(themeId)) continue;
    const cube: any = at(col, row) ?? empty.shift();
    if (cube) { cube.themeId = themeId; cube.builtAt = 1; }
  }
  const emptyLeft = state.cubes.filter((c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null);
  const cafeCube = emptyLeft[0];
  // The village has five empty plots and the four living buildings take four, so the shop goes in the SECOND SLOT of
  // the house: a cube carries two themes in this game and the shop needs no ground of its own.
  // The private shop takes the plot the crown's own shop building stands on: the village has ten plots and the four
  // living buildings plus the cafe take all five that were empty, so the shop reuses the one that is already a shop.
  const crownShopCube: any = state.cubes.find((c) => c.themeId === 'diamond_shop') ?? state.cubes.find((c) => c.themeId === 'signal_tower');
  const shopCube = emptyLeft[1] ?? crownShopCube;
  const shopSlotIsSecond = false;
  if (!shopCube || !cafeCube) return { privateShop: null, crownCafe: null };
  if (process.env.NO_SHOP === '1') { /* crown-only kingdom: the plot keeps whatever it had */ }
  else { shopCube.themeId = 'shop'; shopCube.builtAt = 1; }
  cafeCube.themeId = 'cafe';
  cafeCube.builtAt = 1;

  const owner = adults[0];
  shopCube.privateOwnerId = owner.id;

  const shopKey = makeSlotKey(shopCube.id, shopSlotIsSecond ? 1 : 0);
  const cafeKey = makeSlotKey(cafeCube.id, 0);
  const chains: any = state.chains as any;
  chains.stores = { ...(chains.stores ?? {}) };
  chains.stores[shopKey] = { ...stockStore(), crops: 60, fish: 60, fruit: 60, lamb: 60, beef: 60 };
  chains.stores[cafeKey] = { ...stockStore(), meal: 60, drink: 60 };

  // Seat two adults: one in the private shop, one in the crown cafe.
  const worker = adults[1];
  worker.jobCubeId = shopCube.id;
  worker.jobSlot = 0;
  worker.jobThemeId = 'shop';
  worker.employerId = owner.id;
  const worker2 = adults[2] ?? adults[1];
  worker2.jobCubeId = cafeCube.id;
  worker2.jobSlot = 0;
  worker2.jobThemeId = 'cafe';
  worker2.employerId = null;

  // CAPITAL (mine, not the model's): a full shelf of sixty of each of five goods costs about 41 gold at the
  // game's own prices, so an owner starting with forty can never trade properly. He starts with 200 here, which
  // is five shelves, so the business is judged on whether it can trade and not on whether it can afford stock.
  for (const c of adults) c.wealth = Math.max(c.wealth, 40);
  owner.wealth = Math.max(owner.wealth, 200);

  return {
    privateShop: shopKey ? shopCube.id : null,
    crownCafe: cafeCube.id,
  };
}


const RELIEF = (process.argv[5] ?? 'none').toLowerCase();
const CAP_SHARE = 0.35;
const ASSET_BASKETS = 3;
const RECORD_MONTHS = 2;
const argMonths = Math.max(1, Math.trunc(Number(process.argv[2] ?? 36)) || 36);
const dailyWages = process.argv[3] === 'daily';
const seedArg = (process.argv[3] === 'wages' || process.argv[3] === 'daily') ? process.argv[4] : process.argv[3];
const seeds = (seedArg ?? '4242,777,13,17,5,20261205')
  .split(',')
  .map((x) => Math.trunc(Number(x)))
  .filter((x) => Number.isFinite(x) && x > 0);

const results: any[] = [];
for (const seed of seeds) {
  let state: GameState = createFreshGameState(NOW, seed, lcg(seed * 7 + 1));
  const rng = lcg(seed);
  // The third side: the crown pays monthly at each boundary, a legal player
  // choice, instead of the daily rollover this monthly harness never runs.
  if (process.argv[3] === 'wages') {
    state = { ...state, salarySystem: { ...state.salarySystem, mode: 'monthly' as any } };
  }
  const built = buildTradingKingdom(state);
  // THE POST DIAL: how many crown posts the kingdom pays. Clearing the building alone does nothing, because a seated
  // worker keeps his post whatever the building's theme says, so the worker is unseated too.
  if (process.env.POSTS !== undefined) {
    const keep = Math.max(0, Number(process.env.POSTS) || 0);
    // CROWN posts only: a cube with a private owner is the private employer and is not part of the crown's wage bill.
    const staffed = state.cubes.filter((c) => c.owner === 'player' && c.themeId !== null && c.themeId !== 'house' && c.themeId !== 'palace' && (c as any).privateOwnerId === null);
    staffed.sort((a, b) => (a.id === built.crownCafe ? -1 : b.id === built.crownCafe ? 1 : 0));
    const drop = new Set(staffed.slice(keep).map((c) => c.id));
    for (const cube of state.cubes) if (drop.has(cube.id)) { cube.themeId = null; cube.secondThemeId = null; cube.builtAt = null; }
    for (const c of state.citizens) if (c.jobCubeId !== null && c.jobCubeId !== undefined && drop.has(c.jobCubeId)) {
      c.jobCubeId = null; c.jobSlot = null; c.jobThemeId = null; c.employerId = null;
    }
  }
  const goldAtStart = worldGold(state);
  let shopSales = 0;
  // Gold that leaves the kingdom to pay the outside supplier. Recorded so the world gold check reads
  // start = end + exported, instead of the gold quietly vanishing.
  let supplierGold = 0;
  let crownFood = 0;
  let crownLeisure = 0;
  const shares: number[] = [];
  const poorStreak = new Map<number, number>();
  let reliefPaid = 0;
  for (let m = 1; m <= argMonths; m++) {
    // THE SUPPLIER (a construction choice, not the model's behaviour): the owner buys his shelf back up to 60 of
    // each food good every month, at the game's own buy price from state.prices, and pays for it out of his own
    // purse. A shop that cannot sell cannot restock; there is no free-goods path. Without this the shop sells its
    // opening stock, has nothing to sell from month four, and is wound up for insolvency by month six.
    if (built.privateShop != null) {
      const shopKey0 = `${built.privateShop}:0`;
      const stores0: any = (state as any).chains?.stores ?? {};
      const store0: any = stores0[shopKey0] ? { ...stores0[shopKey0] } : null;
      const ownerId0 = (state.cubes.find((c) => c.id === built.privateShop) as any)?.privateOwnerId;
      const owner0 = state.citizens.find((c: any) => c.id === ownerId0);
      if (store0 && owner0) {
        let billSilver = 0;
        const goods = ['crops', 'fish', 'fruit', 'lamb', 'beef'];
        const next = { ...store0 };
        for (const k of goods) {
          const missing = Math.max(0, 60 - Number(next[k] ?? 0));
          if (missing > 0) {
            const unit = Number((state as any).prices?.[k] ?? 0);
            const cost = missing * unit;
            if (billSilver + cost <= (owner0.wealth ?? 0) * 100) { next[k] = 60; billSilver += cost; }
          }
        }
        if (billSilver > 0) {
          owner0.wealth = (owner0.wealth ?? 0) - billSilver / 100;
          supplierGold += billSilver / 100;
          (state as any).chains = { ...(state as any).chains, stores: { ...stores0, [shopKey0]: next } };
        }
      }
    }
    const before = new Map<number, number>();
    for (const c of state.citizens) before.set(c.id, purseSilver(c));
    // THE DEFAULT PATH: the crown pays its wages day by day, through the
    // game's own settlement engine, before the month's books close.
    if (dailyWages) {
      for (let d = 1; d <= MONTH_DAYS; d++) {
        const res = settleDailyWageDay({
          citizens: state.citizens,
          cubes: state.cubes,
          population: state.population ?? state.citizens.length,
          minimumWageGold: state.minimumWageGold ?? 0,
          taxPolicy: state.taxPolicy,
          wagePressure: state.wagePressure?.factors,
          treasury: { gold: state.gold, silver: state.treasurySilver ?? 0 },
          palaceGold: state.palaceOfPeople?.gold ?? 0,
          arrears: { gold: state.arrears ?? 0, silver: state.salarySystem?.unpaidSilver ?? 0 },
          dayOfMonth: d,
        });
        state = {
          ...state,
          citizens: res.citizens,
          gold: res.treasury.gold,
          treasurySilver: res.treasury.silver,
          palaceOfPeople: { ...(state.palaceOfPeople as any), gold: res.palaceGold },
          arrears: res.arrears.gold,
          salarySystem: {
            ...(state.salarySystem as any),
            unpaidSilver: res.arrears.silver,
            monthDueSilver: ((state.salarySystem as any)?.monthDueSilver ?? 0) + res.dueSilver,
            monthPaidSilver: ((state.salarySystem as any)?.monthPaidSilver ?? 0) + res.paidSilver,
          },
        };
      }
    }
    state = advanceMonth(state, m, rng);
    const incomes: number[] = [];
    const hands: number[] = [];
    for (const c of state.citizens) {
      if (ageYears(c, state) < ADULT_YEARS) continue;
      const prev = before.get(c.id);
      const now = purseSilver(c);
      incomes.push((prev === undefined ? 0 : Math.max(0, now - prev)) / 100);
      hands.push(now / 100);
    }
    // THE RELIEF LINE, applied after the month's books close and before the share is read, so the month's
    // statistic sees the money the households actually received.
    if (RELIEF !== 'none') {
      const basket = computeFoodUnitCost(state.inflationIndex);
      type Hh = { ae: number; income: number; head: number; wealth: number };
      const byHome = new Map<number, Hh>();
      for (const c of state.citizens) {
        if (ageYears(c, state) < ADULT_YEARS) continue;
        // HOUSEHOLD = one adult, because in this kingdom every citizen lives in the same house (measured: six
        // adults, homes [131,131,131,131,null,null]), so a home-based household is a single household of six and
        // the rules cannot differ. One adult per household matches the poverty measure, which is read per adult.
        const home = c.id as number;
        const prev = before.get(c.id);
        const inc = (prev === undefined ? 0 : Math.max(0, purseSilver(c) - prev)) / 100;
        const h = byHome.get(home) ?? { ae: 0, income: 0, head: c.id, wealth: 0 };
        h.ae += 1; h.income += inc; h.wealth += purseSilver(c) / 100;
        byHome.set(home, h);
      }
      const homes = [...byHome.keys()];
      const hs = homes.map((k) => byHome.get(k)!);
      // Eligibility: an ineligible household is passed as already covering its basket, so the module's own rule
      // (pay only the gap) leaves it at zero without touching the module.
      const eligible = hs.map((h) => {
        if (RELIEF === 'asset') return h.wealth < ASSET_BASKETS * basket;
        if (RELIEF === 'record') {
          const streak = (poorStreak.get(h.head) ?? 0);
          return streak >= RECORD_MONTHS;
        }
        return true;
      });
      const income = hs.map((h, i) => (eligible[i] ? h.income : h.ae * basket));
      const ae = hs.map((h) => h.ae);
      const head = hs.map((h) => h.head);
      const res = measureAndPayRelief({
        households: { m: hs.length, ae, income, head },
        basket,
        treasury: state.gold,
        capShare: CAP_SHARE,
      });
      let paidTotal = 0;
      for (let i = 0; i < hs.length; i++) {
        const amount = res.paid[i] ?? 0;
        if (!(amount > 0)) continue;
        const person = state.citizens.find((c) => c.id === head[i]);
        if (!person) continue;
        person.wealth = (person.wealth ?? 0) + amount;
        state.gold = Math.max(0, state.gold - amount);
        paidTotal += amount;
      }
      reliefPaid += paidTotal;
      // the record each household's rule will read next month
      for (let i = 0; i < hs.length; i++) {
        const poorNow = hs[i].ae > 0 && hs[i].income < hs[i].ae * basket;
        poorStreak.set(hs[i].head, poorNow ? (poorStreak.get(hs[i].head) ?? 0) + 1 : 0);
      }
    }
    const line = povertyLine(computeFoodUnitCost(state.inflationIndex), median(incomes));
    shares.push(hands.length ? (hands.filter((h) => h < line).length / hands.length) * 100 : 0);
    const st: any = state.lastMonthStats ?? {};
    crownFood += st.foodRevenue ?? 0;
    crownLeisure += st.leisureRevenue ?? 0;
    const shop = state.cubes.find((c) => c.id === built.privateShop);
    const books: any = (shop as any)?.privateBooksLastMonth;
    if (books && typeof books.sales === 'number') shopSales += books.sales;
  }
  const tail = shares.slice(-6);
  const settled = tail.reduce((a, b) => a + b, 0) / Math.max(1, tail.length);
  const goldEnd = worldGold(state);
  const owner = state.citizens.find((c) => c.id === 1);
  const last = state.citizens.filter((c) => ageYears(c, state) >= ADULT_YEARS).length;
  const r = {
    seed,
    settledPct: Math.round(settled * 10) / 10,
    adults: last,
    crownTakings: crownFood + crownLeisure,
    crownFood,
    crownLeisure,
    privateShopSales: shopSales,
    treasuryEnd: Math.round(state.gold * 10) / 10,
    ownerWealth: owner ? Math.round(owner.wealth * 10) / 10 : null,
    goldStart: Math.round(goldAtStart * 100) / 100,
    goldEnd: Math.round(goldEnd * 100) / 100,
    supplierGold: Math.round(supplierGold * 100) / 100,
    shopStillBuilt: (state.cubes.find((c) => c.id === built.privateShop) as any)?.themeId ?? null,
    reliefPaid: Math.round(reliefPaid * 100) / 100,
    privateEmployeesEnd: state.citizens.filter((c: any) => c.employerId !== null && c.employerId !== undefined).length,
  };
  results.push(r);
  console.log('RUN ' + JSON.stringify(r));
}
const mean = results.reduce((a, r) => a + r.settledPct, 0) / Math.max(1, results.length);
const inBand = results.filter((r) => r.settledPct >= 66 && r.settledPct <= 72).length;
const survived = results.filter((r) => r.shopStillBuilt === 'shop').length;
console.log('GOLD CHECK start - end - supplier = ' + results.map((r) => (r.goldStart - r.goldEnd - r.supplierGold).toFixed(2)).join(', '));
console.log('PRIVATE SHOP still built at the end on ' + survived + ' of ' + results.length + ' seeds; still employing on ' + results.filter((r) => r.privateEmployeesEnd > 0).length);
console.log('RELIEF ' + RELIEF + ' paid total ' + Math.round(results.reduce((a, r) => a + (r.reliefPaid ?? 0), 0) * 100) / 100 + ' gold over ' + results.length + ' seeds');
console.log('MEAN settled ' + Math.round(mean * 10) / 10 + '%  in band ' + inBand + '/' + results.length);
console.log('TOTALS crown ' + results.reduce((a, r) => a + r.crownTakings, 0) + ' shopSales ' + results.reduce((a, r) => a + r.privateShopSales, 0));
