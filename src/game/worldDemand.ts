/**
 * World-demand book — دفتر طلب الممالك المجاورة
 * (silver-price correction, احمد 2026-12-08).
 *
 * Why this exists: local food retail alone cannot fund crown payroll
 * + upkeep at silver prices, and the local bourse counterparty is the
 * kingdom's own palace purse — internal redistribution, not export.
 * The full shadow-kingdom simulation exists but is unwired and cannot
 * ride inside the monthly processor (it would recursively simulate
 * whole kingdoms and breach the cloud-save bound). This book is the
 * smallest coherent counterparty: three neighboring shadow kingdoms
 * as aggregate simulated economies reusing the same laws — shared
 * continuous silver world prices, sell-price spread, warehouse stock,
 * copper-exact purses, price-formation volumes.
 *
 * No money from nothing:
 * - Each kingdom has a finite treasury purse and citizen purse
 *   (genesis endowment, like every kingdom's founding grant), a real
 *   stock, workers who produce, and people who consume.
 * - Monthly internal cycle: production adds stock; citizens buy
 *   their needs from stock at world prices (citizen purse ->
 *   treasury); the treasury pays wages at the indexed floor and
 *   collects wage tax + business/land tax (treasury <-> citizens).
 *   Every silver move is a transfer between named purses.
 * - Export: only the player's genuine warehouse surplus above a
 *   named reserve, capped by each kingdom's real deficit (target
 *   cover − stock), its treasury purse, and price elasticity.
 *   Goods leave the warehouse into the buyer's stock; silver leaves
 *   the buyer's treasury into the player's. Dumping supply feeds the
 *   sold volumes, so the shared price falls — manipulation eats its
 *   own margin, and the 0.7 sell spread makes wash round-trips lose.
 * - Import: only named deficit goods below reserve, from the
 *   neighbors' genuine surplus above their own target, paid at the
 *   world price from the player's purse. No stock, no trade.
 * - Rare goods (goldOre/gem/jewelry) have tiny real demand; a stock
 *   pile of gems cannot dump-solve the economy.
 *
 * Online limit (explicit, not hidden): the shared Firestore world
 * market still settles in integer gold under published rules; this
 * book is the local neighboring-kingdom demand at silver prices.
 * A new online kingdom still inherits the shared world price via
 * SYNC_WORLD_BOURSE, and this book trades at that same price.
 */
import { BASE_BUY_PRICES, TRADED_RESOURCES } from './constants';
import { getSellPrice } from './economy';
import { citizensCountAr, unitsCountAr, unitsObjectCountAr } from './countNounAr';
import { formatSilverAr, roundToCopperStep } from './silver';
import type {
  PriceMap,
  TradedResourceKey,
  Warehouse,
  WorldDemandKingdom,
  WorldDemandState,
} from './types';

const FOOD_GOODS: TradedResourceKey[] = [
  'fish', 'crops', 'wheat', 'fruit', 'lamb', 'beef', 'bread',
];

/** Monthly need per person (units), before specialty multipliers.
 * Food totals 30/person/month — the same law as citizen spending. */
const NEED_PER_CAPITA: Partial<Record<TradedResourceKey, number>> = {
  water: 20,
  wood: 4,
  stone: 4,
  iron: 0.5,
  copper: 0.5,
  oil: 2,
  cotton: 2,
  flax: 2,
  hide: 0.5,
  cloth: 1,
  clothes: 0.5,
  shoes: 0.5,
  tools: 0.5,
  flour: 0.5,
  leather: 0.25,
  goldOre: 0.02,
  gem: 0.01,
  jewelry: 0.01,
};

/** Food preference shares per kingdom (sum = 1). */
const FOOD_SHARES: Record<string, Partial<Record<TradedResourceKey, number>>> = {
  coast: { fish: 0.5, crops: 0.3, wheat: 0.1, bread: 0.1 },
  plain: { crops: 0.4, wheat: 0.2, fruit: 0.15, bread: 0.15, lamb: 0.1 },
  mountain: { crops: 0.35, fish: 0.2, wheat: 0.15, bread: 0.2, beef: 0.1 },
};

/** Production per worker per month, by specialty. Difficult/rare
 * goods yield little — production difficulty is in the quantity. */
const YIELD_PER_WORKER: Record<string, Partial<Record<TradedResourceKey, number>>> = {
  // V3.165: plain wheat 13 -> 16/worker. At 13 the farming
  // specialty produced less wheat than its own people ate
  // (107 workers x 13 = 1391 vs need 1530), so no neighbor ever
  // held an exportable food surplus and the reciprocal import
  // alternative was not executable in the need period (measured
  // V3.164: imports 0 units every month). At 16 plain is a genuine
  // wheat-surplus kingdom (~182/month above its own need), which
  // is what a farming specialty means; every other yield is
  // unchanged and neighbors remain net importers of most goods.
  // Calibrated against monthly need (measured: the old yields made
  // every neighbor self-sufficient within months — fish stock 19k —
  // and export demand vanished). Specialty production covers most of
  // its own need with a modest surplus; non-specialty goods stay in
  // genuine deficit, which is the player's export market.
  coast: { fish: 25, water: 30, crops: 5, wood: 2, oil: 2 },
  plain: { crops: 22, wheat: 16, fruit: 8, cotton: 3, flax: 3, lamb: 2.5, water: 18 },
  mountain: { stone: 7, iron: 2.5, copper: 2, wood: 8, oil: 4, tools: 1, cloth: 2, water: 18 },
};

/** Demand specialty multipliers (a growing mountain kingdom really
 * does need more stone and iron than a farming plain). */
const NEED_MULTIPLIER: Record<string, Partial<Record<TradedResourceKey, number>>> = {
  coast: { oil: 1.5, tools: 1.5, wood: 1.5 },
  plain: { cotton: 1.5, flax: 1.5, tools: 1.2 },
  mountain: { stone: 2, iron: 2, copper: 2, wood: 1.5, oil: 1.5 },
};

const RESOURCE_AR: Partial<Record<TradedResourceKey, string>> = {
  fish: 'سمك', crops: 'محاصيل', wheat: 'قمح', flour: 'دقيق', fruit: 'فاكهة',
  lamb: 'لحم ضأن', beef: 'لحم بقر', bread: 'خبز', wood: 'خشب', water: 'ماء',
  stone: 'حجر', iron: 'حديد', copper: 'نحاس', goldOre: 'خام ذهب', gem: 'جواهر',
  tools: 'أدوات', jewelry: 'حلي', oil: 'زيت', cotton: 'قطن', flax: 'كتان',
  cloth: 'قماش', clothes: 'ملابس', hide: 'جلد خام', leather: 'جلد', shoes: 'أحذية',
};

function genesisKingdoms(): WorldDemandKingdom[] {
  return [
    {
      id: 'coast', nameAr: 'مملكة الساحل', population: 215,
      treasurySilver: 450000, citizenSilver: 225000,
      specialtyAr: 'صيد وماء',
      stock: { fish: 1950, water: 2340, crops: 390, wood: 312, oil: 156, tools: 39 },
    },
    {
      id: 'plain', nameAr: 'مملكة السهل', population: 255,
      treasurySilver: 450000, citizenSilver: 225000,
      specialtyAr: 'زراعة وألياف',
      stock: { crops: 1170, wheat: 780, fruit: 390, cotton: 312, flax: 312, water: 1170 },
    },
    {
      id: 'mountain', nameAr: 'مملكة الجبل', population: 175,
      treasurySilver: 450000, citizenSilver: 225000,
      specialtyAr: 'حجر ومعدن وصناعة',
      stock: { stone: 1170, iron: 468, copper: 234, wood: 585, tools: 156, cloth: 234, crops: 390, fish: 195 },
    },
  ];
}

/** V3.810: one neighbouring kingdom per visual line (احمد law
 *  2026-12-17, details in full under 12 words). The bourse panel
 *  joined all three kingdoms into one 19-word line. */
export function neighbourKingdomLineAr(k: WorldDemandKingdom): string {
  return `${k.nameAr}: ${k.specialtyAr}، سكانها ${citizensCountAr(k.population)}`;
}

/** V3.810: the month's neighbour trade as short visual lines —
 *  header, each traded good, each silver total on its own line.
 *  Was one joined 20+ word sentence. Amounts unchanged. */
// V3.1963: per-good lines name their units like the totals.
function neighbourTradeLinesAr(
  exportLines: string[],
  importLines: string[],
  exportSilver: number,
  importSilver: number,
): string {
  const lines: string[] = [];
  if (exportLines.length > 0) {
    lines.push('تصدير فائضنا الحقيقي للمجاورة:', ...exportLines,
      `قبضنا ${formatSilverAr(exportSilver)}.`);
  } else {
    lines.push('ما صدّرناش حاجة الشهر ده.');
  }
  if (importLines.length > 0) {
    lines.push('واستيراد ما ينقص مملكتنا:', ...importLines,
      `دفعنا ${formatSilverAr(importSilver)}.`);
  }
  lines.push('بأسعار العالم الفضية، من مخزون مملوك.');
  return lines.join('\n');
}

export function createWorldDemandState(): WorldDemandState {
  return {
    month: 0,
    kingdoms: genesisKingdoms(),
    lastExportSilver: 0,
    lastImportSilver: 0,
    lastExportUnits: 0,
    lastImportUnits: 0,
    lastTradeAr: 'لا تجارة بعد مع الممالك المجاورة.',
  };
}

const clampNum = (v: unknown, lo: number, hi: number, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v)
    ? Math.max(lo, Math.min(hi, v))
    : fallback;

export function sanitizeWorldDemandState(raw: unknown): WorldDemandState {
  const genesis = createWorldDemandState();
  if (!raw || typeof raw !== 'object') return genesis;
  const r = raw as Partial<WorldDemandState>;
  const byId = new Map<string, WorldDemandKingdom>();
  if (Array.isArray(r.kingdoms)) {
    for (const k of r.kingdoms) {
      if (k && typeof k === 'object' && typeof k.id === 'string') {
        byId.set(k.id, k as WorldDemandKingdom);
      }
    }
  }
  const kingdoms = genesis.kingdoms.map((g) => {
    const k = byId.get(g.id);
    if (!k) return g;
    const stock: Partial<Record<TradedResourceKey, number>> = {};
    if (k.stock && typeof k.stock === 'object') {
      for (const res of TRADED_RESOURCES) {
        const v = (k.stock as Record<string, unknown>)[res];
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
          stock[res] = Math.min(100000, Math.floor(v));
        }
      }
    }
    return {
      id: g.id,
      nameAr: g.nameAr,
      specialtyAr: g.specialtyAr,
      population: Math.floor(clampNum(k.population, 10, 500, g.population)),
      treasurySilver: roundToCopperStep(clampNum(k.treasurySilver, 0, 2000000, g.treasurySilver)),
      citizenSilver: roundToCopperStep(clampNum(k.citizenSilver, 0, 2000000, g.citizenSilver)),
      stock,
    };
  });
  const lastExportSilver = clampNum(r.lastExportSilver, 0, 1e9, 0);
  const lastImportSilver = clampNum(r.lastImportSilver, 0, 1e9, 0);
  const lastExportUnits = Math.floor(clampNum(r.lastExportUnits, 0, 1e9, 0));
  const lastImportUnits = Math.floor(clampNum(r.lastImportUnits, 0, 1e9, 0));
  let lastTradeAr = typeof r.lastTradeAr === 'string'
    ? r.lastTradeAr.slice(0, 400) : genesis.lastTradeAr;
  // V3.810: old saves carry the long joined trade sentence; rebuild
  // short lines from the stored totals (احمد law 2026-12-17).
  const longLine = lastTradeAr.split('\n').some((l) =>
    l.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length >= 12);
  if (longLine) {
    const lines = ['آخر تجارة مع المجاورة:'];
    if (lastExportUnits > 0) {
      lines.push(`صدّرنا ${unitsObjectCountAr(lastExportUnits)} بـ${formatSilverAr(lastExportSilver)}.`);
    }
    if (lastImportUnits > 0) {
      lines.push(`واستوردنا ${unitsObjectCountAr(lastImportUnits)} بـ${formatSilverAr(lastImportSilver)}.`);
    }
    lastTradeAr = lines.length > 1 ? lines.join('\n') : genesis.lastTradeAr;
  }
  return {
    month: Math.floor(clampNum(r.month, 0, 100000, 0)),
    kingdoms,
    lastExportSilver,
    lastImportSilver,
    lastExportUnits,
    lastImportUnits,
    lastTradeAr,
  };
}

/** Total silver held by the neighboring kingdoms (conservation meter). */
export function worldDemandSilver(state: WorldDemandState | undefined): number {
  if (!state) return 0;
  return state.kingdoms.reduce(
    (sum, k) => sum + roundToCopperStep(k.treasurySilver) + roundToCopperStep(k.citizenSilver),
    0
  );
}

function monthlyNeed(k: WorldDemandKingdom, res: TradedResourceKey): number {
  const shares = FOOD_SHARES[k.id] ?? {};
  if (FOOD_GOODS.includes(res)) {
    return k.population * 30 * (shares[res] ?? 0);
  }
  const base = NEED_PER_CAPITA[res] ?? 0;
  const mult = NEED_MULTIPLIER[k.id]?.[res] ?? 1;
  return k.population * base * mult;
}

/** Target stock cover in months of need, price-elastic: dear goods
 * are stocked thinner, cheap goods deeper. Rare goods stay thin. */
function targetStock(k: WorldDemandKingdom, res: TradedResourceKey, prices: PriceMap): number {
  const need = monthlyNeed(k, res);
  if (need <= 0) return 0;
  const cover = FOOD_GOODS.includes(res) ? 2.5 : res === 'water' ? 1.25 : 4;
  const anchor = BASE_BUY_PRICES[res] ?? 1;
  const price = Math.max(0.5, prices[res] ?? anchor);
  const elasticity = anchor >= 40 ? 1 : 0.5;
  const priceFactor = Math.max(0.5, Math.min(1.5, Math.pow(anchor / price, elasticity)));
  return need * cover * priceFactor;
}

/** Player reserve: stock the kingdom keeps for its own people and
 * works before anything is called surplus. */
export function playerReserve(res: TradedResourceKey, population: number): number {
  const pop = Math.max(0, Math.floor(population));
  // Reserve is a MONTH of the people's own need, not a token pile:
  // citizens eat 30 food units/person/month, so exporting down to a
  // 4/person reserve starved the shelves and forced buy-back imports
  // at full price (measured: net trade ~0, food revenue collapsed).
  switch (res) {
    case 'crops': case 'fish': return pop * 8;
    case 'wheat': case 'fruit': case 'lamb': case 'beef': case 'bread': return pop * 3;
    case 'water': return pop * 6;
    case 'wood': case 'stone': return 100;
    case 'tools': case 'clothes': case 'shoes': return 20;
    case 'goldOre': case 'gem': case 'jewelry': return 10;
    default: return 50;
  }
}

export interface WorldDemandMonthResult {
  demand: WorldDemandState;
  warehouse: Warehouse;
  /** Player treasury purse value in silver after trade. */
  treasurySilver: number;
  exportSilver: number;
  importSilver: number;
  exportUnits: number;
  importUnits: number;
  soldVolumes: Partial<Record<TradedResourceKey, number>>;
  boughtVolumes: Partial<Record<TradedResourceKey, number>>;
}

export function runWorldDemandMonth(input: {
  demand: WorldDemandState | undefined;
  warehouse: Warehouse;
  prices: PriceMap;
  population: number;
  month: number;
  /** Player treasury purse value in silver (gold×100 + silver). */
  treasurySilver: number;
  minimumWageGold: number;
  /** Path-memory openness/reputation demand multiplier, bounded. */
  tradeDemandMultiplier?: number;
}): WorldDemandMonthResult {
  const demand = sanitizeWorldDemandState(input.demand);
  const warehouse: Warehouse = { ...input.warehouse };
  const month = Math.max(0, Math.trunc(input.month));
  const idle: WorldDemandMonthResult = {
    demand, warehouse,
    treasurySilver: roundToCopperStep(Math.max(0, input.treasurySilver)),
    exportSilver: 0, importSilver: 0, exportUnits: 0, importUnits: 0,
    soldVolumes: {}, boughtVolumes: {},
  };
  if (month <= demand.month) return idle;

  const kingdoms = demand.kingdoms.map((k) => ({
    ...k, stock: { ...k.stock },
  }));
  const priceOf = (res: TradedResourceKey): number =>
    Math.max(0.5, roundToCopperStep(input.prices[res] ?? BASE_BUY_PRICES[res] ?? 1));

  // ── Internal cycle: production, consumption sales, wages, taxes. ──
  for (const k of kingdoms) {
    const workers = Math.floor(k.population * 0.42);
    const yields = YIELD_PER_WORKER[k.id] ?? {};
    for (const [res, perWorker] of Object.entries(yields) as Array<[TradedResourceKey, number]>) {
      k.stock[res] = (k.stock[res] ?? 0) + Math.floor(workers * perWorker);
    }
    // Citizens buy their needs from stock at world prices.
    for (const res of TRADED_RESOURCES) {
      const need = Math.floor(monthlyNeed(k, res));
      if (need <= 0) continue;
      const price = priceOf(res);
      const affordable = Math.floor(k.citizenSilver / price);
      const qty = Math.min(need, Math.floor(k.stock[res] ?? 0), affordable);
      if (qty <= 0) continue;
      const paid = roundToCopperStep(qty * price);
      k.stock[res] = (k.stock[res] ?? 0) - qty;
      k.citizenSilver = roundToCopperStep(k.citizenSilver - paid);
      k.treasurySilver = roundToCopperStep(k.treasurySilver + paid);
    }
    // Wages at the indexed floor, wage tax withheld, plus the
    // business/land tax their projects pay — all named transfers.
    const wageSilver = workers * Math.max(0, input.minimumWageGold) * 100;
    const wageTax = roundToCopperStep(wageSilver * 0.15);
    const netWage = Math.min(roundToCopperStep(wageSilver - wageTax), k.treasurySilver);
    k.treasurySilver = roundToCopperStep(k.treasurySilver - netWage);
    k.citizenSilver = roundToCopperStep(k.citizenSilver + netWage);
    // Business/land tax at silver-price scale: 120 silver/person is
    // 1.2 gold against a 12+ gold wage floor. At 30 silver the
    // neighboring treasuries drained to zero while real deficits
    // remained, so export demand existed but could not pay. The
    // 25%-of-citizen-purse cap stops the tax itself draining a poor
    // neighbor (measured: mountain citizens hit zero) while keeping
    // its treasury able to buy genuine deficits.
    const businessTax = roundToCopperStep(Math.min(k.population * 120, k.citizenSilver * 0.25));
    k.citizenSilver = roundToCopperStep(k.citizenSilver - businessTax);
    k.treasurySilver = roundToCopperStep(k.treasurySilver + businessTax);
  }

  // ── Export: player surplus -> neighbor deficits. ──
  let treasurySilver = idle.treasurySilver;
  let exportSilver = 0; let exportUnits = 0;
  const soldVolumes: Partial<Record<TradedResourceKey, number>> = {};
  const exportLines: string[] = [];
  for (const res of TRADED_RESOURCES) {
    const surplus = Math.max(
      0,
      Math.floor(warehouse[res] ?? 0) - playerReserve(res, input.population)
    );
    if (surplus <= 0) continue;
    const unitPrice = getSellPrice(priceOf(res));
    if (unitPrice <= 0) continue;
    const deficits = kingdoms.map((k) =>
      Math.max(0, Math.floor(targetStock(k, res, input.prices) * Math.max(0.65, Math.min(1.4, input.tradeDemandMultiplier ?? 1)) - (k.stock[res] ?? 0)))
    );
    let remaining = Math.min(surplus, deficits.reduce((a, b) => a + b, 0));
    if (remaining <= 0) continue;
    let movedHere = 0;
    for (let i = 0; i < kingdoms.length && remaining > 0; i++) {
      const k = kingdoms[i];
      const affordable = Math.floor(k.treasurySilver / unitPrice);
      const qty = Math.min(remaining, deficits[i], affordable);
      if (qty <= 0) continue;
      const paid = roundToCopperStep(qty * unitPrice);
      k.treasurySilver = roundToCopperStep(k.treasurySilver - paid);
      k.stock[res] = (k.stock[res] ?? 0) + qty;
      treasurySilver = roundToCopperStep(treasurySilver + paid);
      exportSilver = roundToCopperStep(exportSilver + paid);
      exportUnits += qty;
      movedHere += qty;
      remaining -= qty;
    }
    if (movedHere > 0) {
      warehouse[res] = Math.max(0, Math.floor(warehouse[res] ?? 0) - movedHere);
      soldVolumes[res] = movedHere;
      exportLines.push(`${unitsCountAr(movedHere)} ${RESOURCE_AR[res] ?? 'مورد'}`);
    }
  }

  // ── Import: neighbor surplus -> player named deficits. ──
  let importSilver = 0; let importUnits = 0;
  const boughtVolumes: Partial<Record<TradedResourceKey, number>> = {};
  const importLines: string[] = [];
  for (const res of TRADED_RESOURCES) {
    // Never buy back in the same month what was just exported: the
    // 0.7 sell spread makes the round trip a guaranteed loss.
    if ((soldVolumes[res] ?? 0) > 0) continue;
    const reserve = playerReserve(res, input.population);
    const stock = Math.floor(warehouse[res] ?? 0);
    if (stock >= reserve) continue;
    // Import at most a bounded top-up toward reserve per month, so a
    // deep deficit cannot drain the treasury in one settlement.
    let want = Math.min(
      Math.max(0, reserve - stock),
      Math.max(50, Math.floor(input.population * 2))
    );
    if (want <= 0) continue;
    const liveUnitPrice = priceOf(res);
    // Price guard: never auto-import a good trading far above its
    // anchor — measured buy-backs of wheat/fruit at 3-4x anchor
    // drained the treasury the export had just filled. Scarcity is
    // answered by production and price signals, not dear imports.
    if (liveUnitPrice > (BASE_BUY_PRICES[res] ?? liveUnitPrice) * 1.5) continue;
    // V3.164 reciprocal wholesale: a neighbor selling its genuine
    // surplus receives the same sell-side price this kingdom
    // receives when it exports surplus. Paying full retail here
    // made every imported unit lose money before the local shop's
    // wholesale/retail margin could stay in the kingdom.
    const unitPrice = getSellPrice(liveUnitPrice);
    let movedHere = 0;
    for (const k of kingdoms) {
      if (want <= 0) break;
      // V3.165: food surplus is stock above ONE month of the
      // neighbor's own need (next month's production is already
      // coming), not above its 2.5-month buying target — the
      // target is how deep it stocks when BUYING, and using it as
      // the selling floor meant a specialty kingdom could never
      // sell food it genuinely produces above its people's need.
      // Non-food keeps the target-stock floor. The neighbor
      // always retains a full month of food cover; nothing is
      // created and silver/stock move together.
      const surplus = Math.max(
        0,
        Math.floor((k.stock[res] ?? 0) - (FOOD_GOODS.includes(res)
          ? monthlyNeed(k, res)
          : targetStock(k, res, input.prices)))
      );
      const affordable = Math.floor(treasurySilver / unitPrice);
      const qty = Math.min(want, surplus, affordable);
      if (qty <= 0) continue;
      const paid = roundToCopperStep(qty * unitPrice);
      treasurySilver = roundToCopperStep(treasurySilver - paid);
      k.treasurySilver = roundToCopperStep(k.treasurySilver + paid);
      k.stock[res] = (k.stock[res] ?? 0) - qty;
      importSilver = roundToCopperStep(importSilver + paid);
      importUnits += qty;
      movedHere += qty;
      want -= qty;
    }
    if (movedHere > 0) {
      warehouse[res] = stock + movedHere;
      boughtVolumes[res] = movedHere;
      importLines.push(`${unitsCountAr(movedHere)} ${RESOURCE_AR[res] ?? 'مورد'}`);
    }
  }

  const lastTradeAr =
    exportUnits > 0 || importUnits > 0
      ? neighbourTradeLinesAr(exportLines, importLines, exportSilver, importSilver)
      : 'لا فائض قابل للتصدير هذا الشهر فوق احتياطي\nالمملكة، ولا نقص يُستورد.';

  return {
    demand: {
      month,
      kingdoms,
      lastExportSilver: exportSilver,
      lastImportSilver: importSilver,
      lastExportUnits: exportUnits,
      lastImportUnits: importUnits,
      lastTradeAr,
    },
    warehouse,
    treasurySilver,
    exportSilver,
    importSilver,
    exportUnits,
    importUnits,
    soldVolumes,
    boughtVolumes,
  };
}
