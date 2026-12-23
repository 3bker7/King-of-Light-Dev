/**
 * Chain Step 3, chain-plan element 2 (B20 business-requests engine).
 *
 * A business request is BORN FROM A NAMED REAL SHORTAGE SIGNAL — never
 * from a generic rich/smart motive. This module is a PURE READ over
 * laborOffice (the CV waitlist) + chains (live building status) +
 * spending stats (unmetFood / leisureRevenue) + the warehouse.
 * It keeps no state of its own. The one piece of history it needs —
 * "stalled for a full month" — is the previous month's stall snapshot
 * carried in LastMonthStats.stalledChainSlots (written by the monthly
 * processor from this same module's snapshot helper): a slot stalled
 * at two consecutive month ends has stood still a full month.
 *
 * Priority of signals (plan): food > work > service > leisure.
 * A signal names a THEME; the matching citizen is chosen in
 * privateLand.ts (skill first, then wealth). B20 themes join the
 * requestable pool automatically the moment their CHAIN_RECIPES row
 * lands (elements 4–6) — the pool is computed from the recipes, not
 * hardcoded.
 */
import { BASE_BUY_PRICES, THEMES } from './constants';
import {
  CHAIN_RECIPES,
  getChainBuildingStatus,
  isChainTheme,
  slotTheme,
} from './chains';
import { HUMAN_NEEDS } from './humanNeeds';
import { makeSlotKey } from './production';
import { ageYears } from './citizens';
import { getActiveCVs, scoreCitizenForTheme } from './laborOffice';
import { workingCitizenIds } from './workerCounts';
import { formatGoldAmountAr } from './silver';
import { adultsCountAr, adultsGenderCountAr, citizensCountAr, clothesCountAr, countedNounAr, countedVerbAr, familiesNeedingCountAr, individualsCountAr, oldestOfThemSuffixAr, shoesCountAr, sinceMonthsCountAr, unitsCountAr, unitsOfAr, waitingVerbAr } from './countNounAr';
import type { EconomicPathKind } from './pathMemory';
import type {
  BusinessSignalKind,
  BusinessSignalSource,
  ChainState,
  Citizen,
  Cube,
  LastMonthStats,
  PriceMap,
  ResourceKey,
  SlotIndex,
  ThemeId,
  Warehouse,
} from './types';

/** Citizen count after لـ: dual/plural read «مواطنين». */
const citizensForCountAr = (n: number): string =>
  `${n} ${countedNounAr(n, {
    one: 'مواطن', two: 'مواطنين', few: 'مواطنين', many: 'مواطنًا',
  })}`;

/** Priority class of a business signal (plan: food > work > service > leisure). */
export const SIGNAL_PRIORITY: Record<BusinessSignalKind, number> = {
  food: 0,
  work: 1,
  service: 2,
  leisure: 3,
};

/** V3.119 (احمد paths): theme -> economic path family. Equal
 * strength, different kind: sustenance/craft/trade founding and
 * job themes diverge materially by the kingdom's real path. */
export const THEME_PATH: Partial<Record<ThemeId, EconomicPathKind>> = {
  wheat_farm: 'sustenance', mill: 'sustenance', bakery: 'sustenance',
  pasture: 'sustenance', restaurant: 'sustenance', cafe: 'sustenance', orchard: 'sustenance', palm_grove: 'sustenance', apiary: 'sustenance', tea_farm: 'sustenance', sheep_pasture: 'craft', brick_kiln: 'craft', glass_furnace: 'craft', coal_mine: 'craft', steel_furnace: 'craft', rubber_grove: 'craft', gear_workshop: 'craft',
  weaver: 'craft', clothing_factory: 'craft', clothing_shop: 'craft',
  tannery: 'craft', shoe_workshop: 'craft', blacksmith: 'craft',
  carpenter: 'craft',
  shop: 'trade', hotel: 'trade', cotton_farm: 'trade', flax_farm: 'trade',
};

export interface BusinessSignal {
  kind: BusinessSignalKind;
  source: BusinessSignalSource;
  themeId: ThemeId;
  reasonAr: string;
  /** Cube id of the stalled building behind a stall signal, if any. */
  stalledCubeId?: number | null;
  /** Adults waiting without work behind a work signal, if any. */
  waitingAdults?: number;
  /** V3.148 households whose specific human need went unmet. */
  demandHouseholds?: number;
}

/** Arabic names for the themes/resources this engine names in reasons. */
const THEME_AR: Partial<Record<ThemeId, string>> = {
  wheat_farm: 'مزرعة قمح',
  cotton_farm: 'مزرعة قطن',
  flax_farm: 'مزرعة كتان',
  mill: 'طاحونة',
  bakery: 'مخبز',
  weaver: 'نسّاج',
  clothing_factory: 'مصنع ملابس',
  clothing_shop: 'محل ملابس',
  // Chain-plan elements 5–6: the chain crafts name themselves in
  // Arabic in signal reasons (the fallback printed the raw theme id).
  tannery: 'دباغة',
  shoe_workshop: 'ورشة أحذية',
  blacksmith: 'ورشة حدّاد',
  carpenter: 'منجرة',
  cafe: 'مقهى',
  restaurant: 'مطعم',
  shop: 'محل',
  hotel: 'فندق',
  pasture: 'مرعى',
  orchard: 'بستان فاكهة',
  palm_grove: 'بستان نخيل',
  apiary: 'منحل',
  tea_farm: 'مزرعة شاي',
  sheep_pasture: 'مرعى أغنام الصوف',
  brick_kiln: 'فرن الطوب',
  glass_furnace: 'فرن الزجاج',
  coal_mine: 'منجم الفحم',
  steel_furnace: 'فرن الصلب',
  rubber_grove: 'بستان المطاط',
  gear_workshop: 'ورشة التروس',
  oil_well: 'بئر نفط/غاز',
  jeweler: 'مشغل صياغة',
};

const RESOURCE_AR: Record<string, string> = {
  wheat: 'قمح',
  flour: 'دقيق',
  cotton: 'قطن',
  flax: 'كتان',
  cloth: 'قماش',
  clothes: 'ملابس',
  bread: 'خبز',
  crops: 'محاصيل',
  fruit: 'فاكهة',
  dates: 'تمر',
  honey: 'عسل',
  tea: 'شاي',
  wool: 'صوف',
  brick: 'طوب',
  glass: 'زجاج',
  coal: 'فحم',
  steel: 'صلب',
  rubber: 'مطاط',
  gears: 'تروس',
  oil: 'نفط/غاز',
  jewelry: 'مجوهرات',
  goldOre: 'خام ذهب',
  gem: 'أحجار كريمة',
  // V3.1962: the three LINK_INPUTS resources this map missed
  // fell back to their raw English key in the missing-link
  // reason; buildingAlerts.ts already names them so.
  stone: 'حجر',
  hide: 'جلد خام',
  leather: 'جلد مدبوغ',
};

/**
 * Themes a citizen may request land for: every chain producer theme
 * (their recipes are the kingdom's real businesses) plus the two
 * classic private trades. V3.141 measured expanding this pool to all
 * THEME_PATH themes (cafe/restaurant/pasture/clothing_shop/carpenter):
 * pasture founded then died, welfare employment 100 -> 80%, wallet
 * poverty 6.67 -> 20%, decision similarity 27.78 -> 29.17% — rejected.
 * Those themes need survival economics first, not pool entry alone.
 * Orchard enters via its chain recipe (V3.141 fruit chain).
 */
export function getRequestableBusinessThemes(kingdomLevel = 2): ThemeId[] {
  const pool = new Set<ThemeId>(Object.keys(CHAIN_RECIPES) as ThemeId[]);
  pool.add('shop');
  pool.add('hotel');
  // V3.2528 (Instinct): a locked theme (mine, level 2) is not
  // privately founded before its level either.
  return [...pool].filter(
    (t) => t in THEMES && (THEMES[t]?.unlockLevel ?? 1) <= kingdomLevel
  );
}

function themeAr(themeId: ThemeId): string {
  return THEME_AR[themeId] ?? themeId;
}

// V3.569: a degraded (maintenance-stopped) building serves no
// one — it is not standing supply, demand or existence for a
// business signal (same class as V3.552-V3.568).
function hasThemeBuilding(cubes: readonly Cube[], themeId: ThemeId): boolean {
  for (const cube of cubes) {
    if (cube.degraded) continue;
    if (slotTheme(cube, 0) === themeId || slotTheme(cube, 1) === themeId) {
      return true;
    }
  }
  return false;
}

/**
 * V3.63 — chain-balance gate (measured V3.62: 21 mills + 25 bakeries
 * against 13 wheat farms; downstream projects were signalled while
 * their upstream could not feed the buildings already standing, so
 * grants fathered starved projects). Throughput is read from the
 * real recipes and cycle times: upstream supply (units/sec) must
 * cover downstream demand including the proposed building, and the
 * check is transitive — a bakery whose flour link balances but whose
 * wheat link starves is gated to the wheat farm, the real bottleneck.
 * The one exception is the first link built from real warehouse
 * stock (flour stocked, no bakery yet): stock is real supply.
 * Pure read; a gated signal is redirected, never deleted — the need
 * is real, it just names the missing upstream first.
 */
export interface ChainBalanceGate {
  ok: boolean;
  bottleneckTheme: ThemeId | null;
  supplyPerSec: number;
  demandPerSec: number;
}

function countThemeSlots(cubes: readonly Cube[], themeId: ThemeId): number {
  let n = 0;
  for (const cube of cubes) {
    if (cube.owner !== 'player' || cube.degraded) continue;
    if (slotTheme(cube, 0) === themeId) n += 1;
    if (slotTheme(cube, 1) === themeId) n += 1;
  }
  return n;
}

/** V3.110: cycles of input stock a first downstream link needs
 *  before it may be born from warehouse stock alone (~a season of
 *  running at absence pace); below it the upstream producer is the
 *  real missing link. */
export const STOCK_COVER_CYCLES = 150;

function cycleOf(themeId: ThemeId): number {
  const c = THEMES[themeId]?.cycleSeconds;
  return typeof c === 'number' && c > 0 ? c : 90;
}

/** Themes whose recipe output feeds `themeId`'s input (both fibers
 *  for the weaver), derived from CHAIN_RECIPES — never hardcoded. */
function upstreamThemes(themeId: ThemeId): ThemeId[] {
  const recipe = CHAIN_RECIPES[themeId];
  if (!recipe?.inputResource) return [];
  const inputs = new Set<string>([recipe.inputResource]);
  if (recipe.altInputResource) inputs.add(recipe.altInputResource);
  const out: ThemeId[] = [];
  for (const [t, r] of Object.entries(CHAIN_RECIPES) as Array<
    [ThemeId, (typeof CHAIN_RECIPES)[ThemeId]]
  >) {
    if (r && inputs.has(r.outputResource)) out.push(t);
  }
  return out;
}

function bottleneckFor(
  themeId: ThemeId,
  extra: number,
  cubes: readonly Cube[],
  warehouse: Warehouse,
  depth: number
): ThemeId | null {
  if (depth > 6) return null;
  const recipe = CHAIN_RECIPES[themeId];
  if (!recipe?.inputResource || recipe.inputAmount <= 0) return null;
  const ups = upstreamThemes(themeId);
  if (ups.length === 0) return null;
  const supply = ups.reduce((sum, u) => {
    const r = CHAIN_RECIPES[u];
    return sum + (countThemeSlots(cubes, u) * (r?.outputAmount ?? 0)) / cycleOf(u);
  }, 0);
  const demand =
    ((countThemeSlots(cubes, themeId) + extra) * recipe.inputAmount) /
    cycleOf(themeId);
  if (supply + 1e-9 < demand) {
    // First link from real stock: stocked input, no building yet —
    // but only when the stock COVERS real running time. V3.110
    // measured seed11: genesis fiber (50 flax + 50 cotton) passed
    // the old any-stock exception, the weaver was born month9, ate
    // both fibers within a month, and closed no-sale month13 with
    // no fiber farm ever signalled in time. A downstream link born
    // on a few weeks of stock is born to starve; below the cover
    // floor the bottleneck upstream is named first, so the fiber
    // farm precedes the weaver. Cover counts main + alt input.
    const stockedCover =
      Math.max(0, Math.floor(warehouse[recipe.inputResource as ResourceKey] ?? 0)) +
      (recipe.altInputResource
        ? Math.max(0, Math.floor(warehouse[recipe.altInputResource as ResourceKey] ?? 0))
        : 0);
    if (
      extra === 1 &&
      countThemeSlots(cubes, themeId) === 0 &&
      stockedCover >= recipe.inputAmount * STOCK_COVER_CYCLES
    ) {
      return null;
    }
    // Name the strongest upstream producer (flax over cotton for the
    // weaver: same output, faster cycle), unless its own upstream is
    // the deeper bottleneck.
    const bestUp = [...ups].sort((a, b) => {
      const pa = (CHAIN_RECIPES[a]?.outputAmount ?? 0) / cycleOf(a);
      const pb = (CHAIN_RECIPES[b]?.outputAmount ?? 0) / cycleOf(b);
      return pb - pa || (a < b ? -1 : 1);
    })[0];
    return bottleneckFor(bestUp, 1, cubes, warehouse, depth + 1) ?? bestUp;
  }
  // This link balances; a starved link above it still gates.
  for (const u of ups) {
    const b = bottleneckFor(u, 0, cubes, warehouse, depth + 1);
    if (b) return b;
  }
  return null;
}

/**
 * V3.70 — profitability of each chain (ChatGPT summary): margin per
 * production cycle at live prices, output value minus input value
 * from the real recipe amounts (the weaver is judged on his cheaper
 * fiber, the one he would actually weave). A downstream theme whose
 * margin is not positive loses money on every cycle; its signal is
 * redirected upstream, where the dear input says supply is scarce.
 */
export function chainMarginSilver(themeId: ThemeId, prices?: PriceMap): number {
  const recipe = CHAIN_RECIPES[themeId];
  if (!recipe) return 0;
  const price = (r: string) =>
    prices?.[r as ResourceKey] ?? BASE_BUY_PRICES[r as ResourceKey] ?? 0;
  const outValue = recipe.outputAmount * price(recipe.outputResource);
  let inValue = 0;
  if (recipe.inputResource && recipe.inputAmount > 0) {
    const main = recipe.inputAmount * price(recipe.inputResource);
    const alt = recipe.altInputResource
      ? (recipe.altInputAmount ?? recipe.inputAmount) * price(recipe.altInputResource)
      : Number.POSITIVE_INFINITY;
    inValue = Math.min(main, alt);
  }
  for (const inp of recipe.warehouseInputs ?? []) {
    inValue += inp.amount * price(inp.resource);
  }
  return Math.round((outValue - inValue) * 100) / 100;
}

export function chainBalanceGate(
  themeId: ThemeId,
  cubes: readonly Cube[],
  warehouse: Warehouse
): ChainBalanceGate {
  const recipe = CHAIN_RECIPES[themeId];
  const ups = upstreamThemes(themeId);
  const supplyPerSec = ups.reduce((sum, u) => {
    const r = CHAIN_RECIPES[u];
    return sum + (countThemeSlots(cubes, u) * (r?.outputAmount ?? 0)) / cycleOf(u);
  }, 0);
  const demandPerSec =
    recipe?.inputResource && recipe.inputAmount > 0
      ? ((countThemeSlots(cubes, themeId) + 1) * recipe.inputAmount) /
        cycleOf(themeId)
      : 0;
  const bottleneckTheme = bottleneckFor(themeId, 1, cubes, warehouse, 0);
  return {
    ok: bottleneckTheme === null,
    bottleneckTheme,
    supplyPerSec,
    demandPerSec,
  };
}

/**
 * Which upstream theme would unblock a stalled building, from the
 * SHORTAGE ITSELF (not a guess): read the building's own store and
 * the warehouse to see which input is actually missing, or which
 * downstream theme would drain a full store.
 * Returns null when the stall has no business answer — water
 * (the sea/wells are the king's domain, not a citizen's shop),
 * no_workers (a new building competes for the same scarce hands),
 * or a missing input whose producer is not a requestable theme
 * (restaurant meat: the pasture recipe is not a chain recipe yet).
 */
function stallThemeFor(
  themeId: ThemeId,
  state: 'no_input' | 'storage_full',
  store: { wheat: number; flour: number; cotton: number; cloth: number; leather: number },
  warehouse: Warehouse,
  prices?: PriceMap
): ThemeId | null {
  const w = (k: ResourceKey): number =>
    Math.max(0, Math.floor(warehouse[k] ?? 0));
  if (state === 'no_input') {
    switch (themeId) {
      case 'mill':
        return store.wheat < 2 ? 'wheat_farm' : null;
      case 'bakery':
        return store.flour < 1 ? 'mill' : null;
      case 'weaver':
        // Chain-plan element 4 (flax): the weaver is starved only when
        // BOTH fibers are short (the status function guarantees it) —
        // and the farm it needs is the CHEAPER fiber's farm by live
        // bourse price that day (ties fall to flax, the cheaper
        // anchor). Missing prices fall back to the anchors (flax 7 <
        // cotton 8), so direct callers keep a deterministic answer.
        return (prices?.flax ?? BASE_BUY_PRICES.flax) <=
          (prices?.cotton ?? BASE_BUY_PRICES.cotton)
          ? 'flax_farm'
          : 'cotton_farm';
      case 'clothing_factory':
        return store.cloth < 2 ? 'weaver' : null;
      // Chain Step 3, chain-plan element 5 (leather → shoes): a
      // shoe workshop starved of leather needs the tannery that makes
      // it. A TANNERY starved of hide has no business answer — the
      // hide comes from the pasture, and the pasture is not a
      // requestable theme (same rule as the restaurant's meat).
      case 'shoe_workshop':
        return store.leather < 2 ? 'tannery' : null;
      case 'cafe':
        return w('crops') < 1 ? 'wheat_farm' : null;
      case 'restaurant':
        // Bread is the only restaurant input a citizen's business can
        // supply; meat comes from the pasture (not requestable yet)
        // and water from the sea/wells.
        return w('bread') < 1 ? 'bakery' : null;
      default:
        return null;
    }
  }
  // storage_full: the store is full, so a DOWNSTREAM consumer is missing.
  switch (themeId) {
    case 'wheat_farm':
      return 'mill';
    case 'cotton_farm':
      return 'weaver';
    case 'flax_farm':
      // Chain-plan element 4: a full flax field needs the same weaver
      // a full cotton field needs.
      return 'weaver';
    case 'mill':
      return 'bakery';
    case 'bakery':
      return 'restaurant';
    case 'weaver':
      return 'clothing_factory';
    case 'clothing_factory':
      // Clothes pile up in the factory store: the kingdom needs the
      // retail outlet that drains them.
      return 'clothing_shop';
    // Chain Step 3, chain-plan element 5 (leather → shoes): a full
    // tannery needs the shoe workshop that drains its leather; a full
    // shoe workshop needs the clothing shop that sells its shoes.
    case 'tannery':
      return 'shoe_workshop';
    case 'shoe_workshop':
      return 'clothing_shop';
    default:
      return null;
  }
}

/** Food-chain themes: a stall there is a FOOD signal, not a service one. */
const FOOD_CHAIN_THEMES: ReadonlySet<ThemeId> = new Set([
  'wheat_farm',
  'mill',
  'bakery',
  'cafe',
  'restaurant',
]);

/**
 * Month-end snapshot of stalled chain slots, for LastMonthStats.
 * A slot counts when its live status is no_input or storage_full —
 * no_workers and degraded are labour/upkeep failures, not missing
 * businesses, and carry no business signal.
 */
export function snapshotStalledChainSlots(
  cubes: readonly Cube[],
  chains: ChainState,
  warehouse: Warehouse,
  staffedSlots: ReadonlySet<string>
): string[] {
  const out: string[] = [];
  for (const cube of cubes) {
    if (cube.owner !== 'player') continue;
    for (const slot of [0, 1] as SlotIndex[]) {
      const themeId = slotTheme(cube, slot);
      if (!isChainTheme(themeId)) continue;
      const status = getChainBuildingStatus(
        cubes as Cube[],
        chains,
        warehouse,
        cube.id,
        slot,
        staffedSlots as Set<string>
      );
      if (!status) continue;
      if (status.state === 'no_input' || status.state === 'storage_full') {
        out.push(makeSlotKey(cube.id, slot));
      }
    }
  }
  return out;
}

/** V3.136 wheat-flood pipeline: standing intermediate supply
 * already exceeds downstream demand (seed11 welfare m12 wheat x4,
 * warehouse at 240 cap, supply 2.5x mill demand). Pending duplicate
 * requests generated in earlier months must not keep founding. */
export function intermediateOversupplied(cubes: readonly Cube[], themeId: ThemeId): boolean {
  const recipe = CHAIN_RECIPES[themeId];
  if (!recipe || !['wheat','flour','cotton','flax','cloth','leather'].includes(recipe.outputResource)) return false;
  const standing = countThemeSlots(cubes, themeId);
  if (standing < 1) return false;
  const supply = (standing * recipe.outputAmount) / cycleOf(themeId);
  let demand = 0;
  for (const [d, dr] of Object.entries(CHAIN_RECIPES) as Array<[ThemeId,(typeof CHAIN_RECIPES)[ThemeId]]>) {
    if (!dr) continue;
    const amt = dr.inputResource === recipe.outputResource ? dr.inputAmount
      : dr.altInputResource === recipe.outputResource ? (dr.altInputAmount ?? dr.inputAmount) : 0;
    if (amt > 0) demand += (countThemeSlots(cubes, d) * amt) / cycleOf(d);
  }
  return demand > 0 && supply > demand;
}

/** V3.137 stale duplicate intermediate: a pending request for an
 * intermediate whose first producer already stands while NO
 * downstream consumer stands names the wrong link — the missing
 * consumer is the need (seed11 no-tax: pending second wheat from
 * month8 blocked the grant slot/founder through month12 after the
 * first wheat founded month10 and no mill stood; the live signal
 * already redirected to mill). Pruning it frees the founder and
 * the grant rhythm for the named downstream link. First-of-theme
 * and final goods are never touched. */
export function duplicateIntermediateWithoutDownstream(
  cubes: readonly Cube[],
  themeId: ThemeId
): boolean {
  const recipe = CHAIN_RECIPES[themeId];
  if (!recipe || !['wheat','flour','cotton','flax','cloth','leather'].includes(recipe.outputResource)) return false;
  if (countThemeSlots(cubes, themeId) < 1) return false;
  let hasDownstream = false;
  for (const [d, dr] of Object.entries(CHAIN_RECIPES) as Array<[ThemeId,(typeof CHAIN_RECIPES)[ThemeId]]>) {
    if (!dr) continue;
    if (dr.inputResource === recipe.outputResource || dr.altInputResource === recipe.outputResource) {
      hasDownstream = true;
      if (countThemeSlots(cubes, d) > 0) return false;
    }
  }
  return hasDownstream;
}

export function computeBusinessSignals(input: {
  cubes: Cube[];
  chains: ChainState;
  warehouse: Warehouse;
  citizens: Citizen[];
  totalMonths: number;
  lastMonthStats: LastMonthStats;
  staffedSlots: ReadonlySet<string>;
  /** Chain-plan element 4 (flax): live bourse prices — the weaver's
   * stall names the cheaper fiber's farm. Optional: absent prices fall
   * back to the anchors (flax 7 < cotton 8). */
  prices?: PriceMap;
  /** V3.118 (احمد anti-similarity paths): real path shares break
   *  ties INSIDE one priority class only — a craft kingdom founds
   *  its weaver before a second raw farm, a sustenance kingdom its
   *  bakery first. Broker/food/stall ranks are never overridden:
   *  need still names the project, path only orders equal needs. */
  pathShares?: Record<EconomicPathKind, number>;
  kingdomLevel?: number;
}): BusinessSignal[] {
  const byTheme = new Map<ThemeId, BusinessSignal>();
  const put = (s: BusinessSignal): void => {
    if (!byTheme.has(s.themeId)) byTheme.set(s.themeId, s);
  };
  const currentMonth = Math.max(0, Math.trunc(input.totalMonths));
  const prevStalled = new Set<string>(
    Array.isArray(input.lastMonthStats.stalledChainSlots)
      ? input.lastMonthStats.stalledChainSlots.filter(
          (k) => typeof k === 'string' && /^\d+:[01]$/.test(k)
        )
      : []
  );
  const w = (k: ResourceKey): number =>
    Math.max(0, Math.floor(input.warehouse[k] ?? 0));

  // ── 1. Unmet demand (food): households that found no food last month.
  const unmetFood = Math.max(0, Math.floor(input.lastMonthStats.unmetFood ?? 0));
  if (unmetFood > 0) {
    let theme: ThemeId;
    // V3.183 alternative income seats (Instinct: equivalent
    // seats/wages first): stocked crops + a standing broker shop
    // mean food exists and is purchasable/importable, so recorded
    // unmet food at the foundation stage (no wheat/mill/bakery
    // chain standing, no flour/bread output) is an INCOME gap,
    // not a production gap. A materially trade-dominant kingdom
    // therefore names cotton_farm — exactly wheat_farm's seats
    // and wage (2 workers, 10 gold) in its own trade kind, feeding
    // the weaver chain — instead of copying the sustenance
    // kingdom's wheat chain. True production shortage (no crops
    // stocked, no broker, or a standing chain link to complete)
    // still names bakery/mill/wheat exactly as before.
    // V3.184 craft equivalent: a materially craft-dominant kingdom
    // names sheep_pasture — also exactly wheat_farm's seats and
    // wage (2 workers, 10 gold), wool feeding the weaver in its
    // own craft kind. Equal strength, different kind (احمد paths):
    // no path is forced to copy the sustenance wheat chain to
    // pay its people, and no path gets extra seats/wages either.
    const domFam = input.pathShares
      ? (Object.entries(input.pathShares) as Array<[EconomicPathKind, number]>)
          .sort((a, b) => b[1] - a[1])[0]
      : null;
    const incomeGap = domFam
      && domFam[1] - 1 / 3 >= 0.03
      && w('crops') > 0 && w('bread') === 0 && w('flour') === 0
      && hasThemeBuilding(input.cubes, 'shop')
      && !hasThemeBuilding(input.cubes, 'wheat_farm')
      && !hasThemeBuilding(input.cubes, 'mill')
      && !hasThemeBuilding(input.cubes, 'bakery');
    const incomeAlternative = incomeGap
      && (domFam[0] === 'trade' || domFam[0] === 'craft');
    if (incomeAlternative) {
      theme = domFam[0] === 'craft' ? 'sheep_pasture' : 'cotton_farm';
    }
    else if (w('bread') === 0 && w('flour') > 0) theme = 'bakery';
    else if (w('flour') === 0 && w('wheat') > 0) theme = 'mill';
    else if (w('wheat') === 0) theme = 'wheat_farm';
    else theme = 'restaurant';
    put({
      kind: 'food',
      source: 'unmet_demand',
      themeId: theme,
      reasonAr: incomeAlternative
        ? `${individualsCountAr(unmetFood)} من الأسر ${unmetFood === 1 ? 'لم يجد' : unmetFood === 2 ? 'لم يجدا' : 'لم يجدوا'} طعامًا الشهر الماضي\nوالمحاصيل موجودة والمحل قائم — الفجوة دخل لا إنتاج،\nوالمملكة تحتاج مقاعد دخل ${themeAr(theme)} بأجر يشتري الغذاء`
        : `${individualsCountAr(unmetFood)} من الأسر ${unmetFood === 1 ? 'لم يجد' : unmetFood === 2 ? 'لم يجدا' : 'لم يجدوا'} طعامًا الشهر الماضي\n— المملكة تحتاج ${themeAr(theme)}`,
    });
  }

  // ── 2. Stalled chain (a full month): the missing link, named.
  for (const cube of input.cubes) {
    if (cube.owner !== 'player') continue;
    for (const slot of [0, 1] as SlotIndex[]) {
      const themeId = slotTheme(cube, slot);
      if (!isChainTheme(themeId)) continue;
      const key = makeSlotKey(cube.id, slot);
      if (!prevStalled.has(key)) continue;
      const status = getChainBuildingStatus(
        input.cubes,
        input.chains,
        input.warehouse,
        cube.id,
        slot,
        input.staffedSlots as Set<string>
      );
      if (!status) continue;
      if (status.state !== 'no_input' && status.state !== 'storage_full') {
        continue;
      }
      const needed = stallThemeFor(themeId, status.state, status.store, input.warehouse, input.prices);
      if (!needed) continue;
      put({
        kind: FOOD_CHAIN_THEMES.has(themeId) ? 'food' : 'service',
        source: 'stall',
        themeId: needed,
        reasonAr: `${themeAr(themeId)} واقف منذ شهر${status.blockerAr ? `: ${status.blockerAr}` : ''} — المملكة تحتاج ${themeAr(needed)}`,
        stalledCubeId: cube.id,
      });
    }
  }

  // ── 3. Unemployment: the CV waitlist — adults without a job seat
  // for 2+ months. The theme is the longest-waiting adult's best
  // skill theme (the engine then matches the best citizen for it).
  const waiting = getActiveCVs(input.citizens, currentMonth, input.cubes)
    .map((cv) => ({
      cv,
      citizen: input.citizens.find((c) => c.id === cv.citizenId) ?? null,
    }))
    .filter(
      (e) =>
        e.citizen !== null &&
        e.cv.waitingMonths >= 2 &&
        ageYears(e.citizen, currentMonth) >= 18
    );
  if (waiting.length > 0) {
    const longest = waiting[0];
    const allFemaleWaiters =
      waiting.every((e) => e.citizen!.gender === 'f');
    const pool = getRequestableBusinessThemes(input.kingdomLevel ?? 2);
    let bestTheme: ThemeId = pool[0] ?? 'shop';
    let bestScore = -1;
    for (const theme of pool) {
      // V3.119: the kingdom's real path materially steers WHICH
      // job theme waiting adults found (craft kingdom -> craft
      // workshop, sustenance -> food, trade -> shop/hotel).
      // Deviation-from-third is zero-sum, so no path is stronger;
      // a large real skill gap (>~15 pts) still wins.
      const fam = THEME_PATH[theme];
      const dev = fam && input.pathShares && Number.isFinite(input.pathShares[fam])
        ? input.pathShares[fam] - 1 / 3 : 0;
      // V3.120 longer-horizon mixes: +60 left job themes converged
      // (skill gaps ~10-20 swamped dev~0.1). +140*dev makes the
      // kingdom's real path name the job family; a very large
      // skill gap (>~28 pts at dev 0.2) still wins.
      const score = scoreCitizenForTheme(longest.citizen!, theme, currentMonth, workingCitizenIds(input.cubes, input.citizens, currentMonth)) + dev * 140;
      if (score > bestScore || (score === bestScore && theme < bestTheme)) {
        bestScore = score;
        bestTheme = theme;
      }
    }
    put({
      kind: 'work',
      source: 'unemployment',
      themeId: bestTheme,
      // V3.1997: oldest-of-them pronoun agrees with the count.
      // V3.1999: waiting verb agrees with the longest waiter's gender.
      // V3.2000: an all-female waiting group reads feminine forms.
      reasonAr: `${adultsGenderCountAr(waiting.length, allFemaleWaiters)} بلا عمل منذ شهرين فأكثر${oldestOfThemSuffixAr(waiting.length, allFemaleWaiters)}\n${longest.citizen!.gender === 'f' ? 'تنتظر' : 'ينتظر'} منذ ${sinceMonthsCountAr(longest.cv.waitingMonths)} — والمملكة تحتاج من يبني\n${themeAr(bestTheme)}`,
      waitingAdults: waiting.length,
    });
  }

  // ── 4. Missing link: a stocked input with no building that consumes it.
  const LINK_INPUTS: Array<{ theme: ThemeId; input: ResourceKey }> = [
    { theme: 'mill', input: 'wheat' },
    { theme: 'bakery', input: 'flour' },
    { theme: 'weaver', input: 'cotton' },
    // Chain-plan element 4 (flax): stocked flax with no weaver is the
    // same missing link as stocked cotton — the weaver is the consumer
    // of both fibers (the two entries dedupe to one weaver signal).
    { theme: 'weaver', input: 'flax' },
    { theme: 'clothing_factory', input: 'cloth' },
    // Chain Step 3, chain-plan element 5 (leather → shoes): stocked
    // hide with no tannery, stocked leather with no shoe workshop —
    // the hide is read from the WAREHOUSE (it lands there beside the
    // meat); the leather reaches the warehouse by the tannery's
    // overflow leg when no workshop drains it.
    { theme: 'tannery', input: 'hide' },
    { theme: 'shoe_workshop', input: 'leather' },
    // V3.142: stocked fruit with no apiary names the honey link.
    { theme: 'apiary', input: 'fruit' },
    { theme: 'cafe', input: 'tea' },
    { theme: 'weaver', input: 'wool' },
    { theme: 'brick_kiln', input: 'stone' },
    { theme: 'glass_furnace', input: 'stone' },
    { theme: 'steel_furnace', input: 'coal' },
    { theme: 'shoe_workshop', input: 'rubber' },
    { theme: 'gear_workshop', input: 'steel' },
  ];
  for (const { theme, input: res } of LINK_INPUTS) {
    if (hasThemeBuilding(input.cubes, theme)) continue;
    const stocked = w(res);
    if (stocked <= 0) continue;
    put({
      kind: 'service',
      source: 'missing_link',
      themeId: theme,
      reasonAr: `في المخزن ${unitsOfAr(stocked, RESOURCE_AR[res] ?? res)}\nولا توجد ${themeAr(theme)} تستهلكه`,
    });
  }

  // ── 5. Missing service: clothes pile up (or a factory runs) with no
  // clothing shop to sell them. Chain-plan element 5: shoes pile up
  // (or a shoe workshop runs) the same way — the shop's second shelf.
  if (!hasThemeBuilding(input.cubes, 'clothing_shop')) {
    const clothes = w('clothes');
    const shoes = w('shoes');
    const factoryRuns = hasThemeBuilding(input.cubes, 'clothing_factory');
    const workshopRuns = hasThemeBuilding(input.cubes, 'shoe_workshop');
    if (clothes > 0 || shoes > 0 || factoryRuns || workshopRuns) {
      put({
        kind: 'service',
        source: 'missing_service',
        themeId: 'clothing_shop',
        // V3.1795: stock counts take their counted-noun form.
        reasonAr:
          clothes > 0 && shoes > 0
            ? `يوجد ${clothesCountAr(clothes)} و${shoesCountAr(shoes)} في المخزن ولا يوجد\nمحل ملابس يبيعها`
            : clothes > 0
              ? `يوجد ${clothesCountAr(clothes)} في المخزن ولا يوجد محل ملابس يبيعها`
              : shoes > 0
                ? `يوجد ${shoesCountAr(shoes)} في المخزن ولا يوجد محل ملابس يبيعها`
                : factoryRuns
                  ? 'مصنع الملابس يعمل ولا يوجد محل ملابس يبيع إنتاجه'
                  : 'ورشة الأحذية تعمل ولا يوجد محل ملابس يبيع إنتاجها',
      });
    }
  }

  // V3.102 root fix (measured seed11): a kingdom with people and
  // food spending but NO shop generated no private project at all —
  // the broker every chain needs was invisible to the signal engine,
  // so privateBuildings stayed 0 and kingdoms converged. A missing
  // shop with real population demand is a named missing service.
  if (!hasThemeBuilding(input.cubes, 'shop') && input.citizens.length > 0) {
    put({
      kind: 'service', source: 'missing_service', themeId: 'shop',
      reasonAr: `${citizensCountAr(input.citizens.length)} ${countedVerbAr(input.citizens.length, 'يعيش', 'يعيشان', 'يعيشون')} ${countedVerbAr(input.citizens.length, 'ويشتري', 'ويشتريان', 'ويشترون')} بلا محل وسيط في المملكة\n— المملكة تحتاج محلًا`,
    });
  }


  // V3.203 monopoly break: exactly one shop slot + real population
  // and food revenue + a waiting adult to crew it names a competing
  // second shop (HHI was 1 in the inclusive sim). Not missing_service
  // (that rank is reserved for NO broker); normal priority applies.
  if (countThemeSlots(input.cubes, 'shop') === 1 && input.citizens.length >= 20
    && Math.max(0, Math.floor(input.lastMonthStats.foodRevenue ?? 0)) > 0
    && waiting.length >= 1) {
    put({ kind: 'service', source: 'unemployment', themeId: 'shop',
      reasonAr: `محل واحد فقط يخدم ${citizensCountAr(input.citizens.length)} — محل منافس\nثانٍ يكسر الاحتكار`,
      waitingAdults: waiting.length });
  }

  // V3.148 human needs -> specialization founding: households whose
  // specific need went unmet name the missing producer. This is
  // RECORDED unmet demand, not a hypothetical missing link, so it
  // is source 'unmet_demand': the V3.135 off-path deferral (which
  // waits hypothetical chain completion) must not delete it, or a
  // trade/craft kingdom could never found the specialist its own
  // people asked for. Path still orders it (effectiveRank), capital
  // and the grant rhythm still bind, and demand size breaks ties —
  // kingdoms specialize by their own unmet needs, not by copying.
  for (const need of HUMAN_NEEDS) {
    const unmet = Math.max(0, Math.floor(input.lastMonthStats.humanNeedUnmet?.[need.good] ?? 0));
    // V3.203 producer founding root: oil/jewelry needs are covered by
    // substitutes (coal/clothes), so unmet stays 0 and the producer
    // was NEVER signalled (measured 12mo: no oil well/jeweler).
    // Standing real consumers/inputs are the demand evidence for
    // these two; gates below still protect the beginning.
    const producerDemand = need.producerTheme === 'oil_well'
      ? countThemeSlots(input.cubes, 'bakery') + countThemeSlots(input.cubes, 'blacksmith')
      : need.producerTheme === 'jeweler' ? Math.min(w('goldOre'), w('gem')) : 0;
    if ((unmet <= 0 && producerDemand <= 0) || hasThemeBuilding(input.cubes, need.producerTheme)) continue;
    // V3.200 (احمد, no harm to the beginning): oil/jewelry producers
    // are signalled ONLY when their real consumers already stand —
    // a broker shop plus a bakery/blacksmith burning gas for the
    // oil well; a broker shop plus stocked goldOre AND gem for the
    // jeweler. Early kingdoms keep founding food/broker links first;
    // the unmet need stays honestly recorded meanwhile.
    if (need.producerTheme === 'oil_well'
      && !(hasThemeBuilding(input.cubes, 'shop')
        && (hasThemeBuilding(input.cubes, 'bakery') || hasThemeBuilding(input.cubes, 'blacksmith')))) continue;
    if (need.producerTheme === 'jeweler'
      && !(hasThemeBuilding(input.cubes, 'shop') && w('goldOre') > 0 && w('gem') > 0)) continue;
    // V3.160 off-path alternative (measured seed11): a trade/craft
    // kingdom with a standing broker shop meets a sustenance need
    // through the shop's substitute/import alternative instead of
    // founding the same orchard/palm/tea chain as the sustenance
    // kingdom — opportunity cost, not forced difference: the signal
    // returns when no shop stands or the path balances, craft
    // specialists (coal etc.) are untouched, and the unmet need
    // stays honestly recorded (no comfort invented). Measured:
    // no-tax orchard -> weaver, poor 4/17 -> 2/15, jobless 3 -> 2,
    // decision similarity 36.36% -> 27.27%; welfare identical.
    // Rejected: general 1.25x imported substitute in spending
    // (similarity 51.1%, no-tax poor 3/15) — reverted.
    const domFam = input.pathShares
      ? (Object.entries(input.pathShares) as Array<[EconomicPathKind, number]>)
          .sort((a, b) => b[1] - a[1])[0]
      : null;
    if (domFam && domFam[1] - 1 / 3 >= 0.03
      && THEME_PATH[need.producerTheme] && THEME_PATH[need.producerTheme] === 'sustenance' && domFam[0] !== 'sustenance'
      && hasThemeBuilding(input.cubes, 'shop')) continue;
    put({ kind: 'service', source: 'unmet_demand', themeId: need.producerTheme,
      demandHouseholds: Math.max(unmet, producerDemand),
      reasonAr: `${familiesNeedingCountAr(unmet)} ${need.needAr} ولم تجده — المملكة تحتاج ${themeAr(need.producerTheme)}` });
  }

  // V3.102 foundation signal: crown farm/sea/shop exist, but the
  // wheat->flour->bread chain has no first link and its inputs are
  // never stocked, so missing-link signals could never fire and no
  // private project was born (measured seed11, eligible founder
  // waiting 8 months). Population food demand + no chain link is a
  // named foundation need: wheat farm first.
  if (!hasThemeBuilding(input.cubes,'wheat_farm') && !hasThemeBuilding(input.cubes,'mill')
      && !hasThemeBuilding(input.cubes,'bakery') && input.citizens.length>0
      && (w('crops')>0 || Math.max(0,Math.floor(input.lastMonthStats.foodRevenue??0))>0)) {
    put({kind:'food',source:'missing_link',themeId:'wheat_farm',
      reasonAr:`${citizensCountAr(input.citizens.length)} ${countedVerbAr(input.citizens.length, 'يأكل', 'يأكلان', 'يأكلون')} ولا توجد سلسلة قمح ودقيق وخبز\nفي المملكة — أول حلقة مطلوبة مزرعة قمح`});
  }

  // V3.103 chain continuation (measured seed11): wheat_farm was
  // born but mill/bakery never signalled because wheat never stocked
  // in the warehouse (shop broker moves it), so chains stopped at
  // link 1 and kingdoms converged on shop+wheat only. An existing
  // upstream producer + missing downstream consumer + real
  // population is a named missing link, derived from recipes.
  if (input.citizens.length > 0) {
    for (const [theme, recipe] of Object.entries(CHAIN_RECIPES) as Array<[ThemeId,(typeof CHAIN_RECIPES)[ThemeId]]>) {
      if (!recipe?.inputResource || hasThemeBuilding(input.cubes, theme)) continue;
      const ups = upstreamThemes(theme).filter((u) => hasThemeBuilding(input.cubes, u));
      if (ups.length === 0) continue;
      put({ kind: theme === 'mill' || theme === 'bakery' ? 'food' : 'work',
        source: 'missing_link', themeId: theme,
        reasonAr: `توجد ${themeAr(ups[0])} ولا توجد ${themeAr(theme)} تكمل السلسلة لـ${citizensForCountAr(input.citizens.length)}\n— الحلقة التالية مطلوبة` });
    }
  }

  // V3.120 path-depth founding (احمد paths, longer horizon):
  // chain continuation eventually completes EVERY chain in every
  // kingdom, so mixes reconverge by month ~12-18. A kingdom whose
  // real path materially dominates (dev>=0.05) and has adults
  // waiting for work deepens its proven family — a second final-
  // goods building of the dominant kind — instead of only ever
  // founding first-of-theme links. Equal strength different kind:
  // sustenance deepens food, craft deepens making, trade deepens
  // selling. Real demand gate: waiting adults; standing>=1 proves
  // the family already serves this kingdom. Margin/balance gates
  // below still redirect a loss-making or starved duplicate.
  // V3.135: material dominant family + real waiting crew demand.
  // Probe seed11: dev is material from month1 (trade .387 / sust
  // .408) but depth signals often fail gates and waiting CVs are
  // zero in core-founding months, so gating on either changed
  // nothing (sim fingerprint identical twice). Material
  // specialization itself is the opportunity cost; the link
  // returns when the path balances or real need names it.
  let depthDominantFamily: EconomicPathKind | null = null;
  if (input.pathShares) {
    const fams0 = Object.entries(input.pathShares) as Array<[EconomicPathKind, number]>;
    const [dom0, share0] = fams0.sort((a, b) => b[1] - a[1])[0];
    if (Number.isFinite(share0) && share0 - 1 / 3 >= 0.03) depthDominantFamily = dom0;
  }
  if (input.pathShares && waiting.length >= 1) {
    const fams = Object.entries(input.pathShares) as Array<[EconomicPathKind, number]>;
    const [domFam, domShare] = fams.sort((a, b) => b[1] - a[1])[0];
    // Threshold 0.03: path shares are compressed (raw stocks
    // ~40-60), measured no-tax trade dominant 38% (dev 0.047)
    // never triggered depth at 0.05 in 18 months.
    if (Number.isFinite(domShare) && domShare - 1 / 3 >= 0.03) {
      // V3.132: depth covers the whole proven family, and retail/
      // service themes with no recipe (shop/hotel/clothing_shop)
      // earn broker spread, not recipe margin — chainMarginSilver
      // returns 0 for them, so the old >0 gate silently barred the
      // entire trade path from ever deepening (measured seed11
      // month12: trade-dominant no-tax mix reconverged, decision
      // similarity 82.86%). Recipe themes still need margin > 0.
      const DEPTH_THEMES: Record<EconomicPathKind, ThemeId[]> = {
        sustenance: ['bakery', 'restaurant', 'cafe', 'mill', 'wheat_farm', 'pasture'],
        craft: ['clothing_factory', 'shoe_workshop', 'weaver', 'clothing_shop', 'tannery', 'blacksmith', 'carpenter'],
        trade: ['shop', 'hotel', 'cotton_farm', 'flax_farm'],
      };
      const standing = DEPTH_THEMES[domFam]
        .map((t) => ({ t, n: countThemeSlots(input.cubes, t) }))
        // Fed duplicate only: upstream link stands (or no recipe
        // input) — an unfed duplicate is born to starve and the
        // balance gate would just rename it upstream anyway.
        .filter((e) => e.n >= 1 && (upstreamThemes(e.t).length === 0
          || upstreamThemes(e.t).some((u) => countThemeSlots(input.cubes, u) >= 1))
          && chainBalanceGate(e.t, input.cubes, input.warehouse).ok
          && (CHAIN_RECIPES[e.t] ? chainMarginSilver(e.t, input.prices) > 0 : true))
        // V3.134: depth breadth, not monoculture. Sorting by count
        // DESC re-deepened the already-most-duplicated theme every
        // month (measured seed11 welfare month12: wheat_farm x3,
        // 6 wheat jobs, decision similarity still 53.33%) — the
        // V3.110 intermediate-flood shape inside the depth path.
        // Least-duplicated proven family theme first (final-goods
        // order breaks ties): the family deepens in breadth, seats
        // spread across its kinds, and kingdoms' mixes diverge by
        // their own path. Same fed/margin/balance gates above.
        .sort((a, b) => a.n - b.n || DEPTH_THEMES[domFam].indexOf(a.t) - DEPTH_THEMES[domFam].indexOf(b.t));
      // V3.133: one depth project per month could not keep seats
      // ahead of population growth (welfare pop 43 vs 34, wallet
      // poverty 36.84% month12) nor move mixes enough (decision
      // similarity 62.86%). Depth now scales with REAL waiting
      // adults: a second/third dominant-family project is named
      // only while waiting adults remain to crew it. Same margin/
      // balance/fed gates per theme; no forced difference — the
      // king's own path and real unemployment size the batch.
      let crewLeft = waiting.length;
      for (const e of standing) {
        const crew = Math.max(1, THEMES[e.t]?.workers ?? 1);
        if (crewLeft < crew) break;
        crewLeft -= crew;
        put({
          kind: 'work',
          source: 'unemployment',
          themeId: e.t,
          reasonAr: `${adultsCountAr(waiting.length)} ${waitingVerbAr(waiting.length)} عملًا وطريق المملكة الغالب يحتاج تعميق\n${themeAr(e.t)} القائمة بدل تشتيت التأسيس`,
          waitingAdults: waiting.length,
        });
        if (crewLeft <= 0) break;
      }
    }
  }

  // ── 6. Leisure: proven leisure spending with no leisure venue at all.
  // V3.1605: leisure prices settle in silver (hotel 15,
  // restaurant 6, cafe 4, theater 3) and the stat reports
  // gold-equivalent — flooring hid sub-gold proven spending
  // entirely and named 12.5 gold as «12 ذهبًا». Keep exact.
  const rawLeisure = input.lastMonthStats.leisureRevenue;
  const leisureRevenue =
    typeof rawLeisure === 'number' && Number.isFinite(rawLeisure)
      ? Math.max(0, rawLeisure)
      : 0;
  if (
    leisureRevenue > 0 &&
    !hasThemeBuilding(input.cubes, 'cafe') &&
    !hasThemeBuilding(input.cubes, 'hotel')
  ) {
    put({
      kind: 'leisure',
      source: 'missing_service',
      themeId: 'cafe',
      reasonAr: `المواطنون أنفقوا ${formatGoldAmountAr(leisureRevenue)} على الترفيه الشهر الماضي ولا\nيوجد مقهى أو فندق في المملكة`,
    });
  }

  // V3.63 chain-balance gate: a downstream signal whose upstream
  // cannot feed standing + proposed demand is redirected to the
  // bottleneck upstream theme (the need is real; the missing link
  // comes first). Dedupe after redirection, highest priority wins.
  // V3.110 duplicate-upstream redirect (measured seed11): a second
  // wheat farm was born month10 before any mill stood; two farms
  // flooded wheat to 1309 units, price pinned at the 1-silver
  // floor, and the second owner went illiquid and died — while the
  // bakery chain waited. An intermediate producer (its output is
  // consumed only downstream: wheat/flour/fiber/cloth/leather)
  // whose standing supply already covers downstream demand twice
  // over is not the missing link; the signal names the downstream
  // consumer instead. Final goods people eat/wear directly
  // (bread/clothes/shoes/drink/meal/tools) are exempt — population
  // is their demand. First-of-theme foundation is never gated.
  const INTERMEDIATE_OUTPUTS = new Set(['wheat', 'flour', 'cotton', 'flax', 'cloth', 'leather']);
  const downstreamThemes = (themeId: ThemeId): ThemeId[] => {
    const out = CHAIN_RECIPES[themeId]?.outputResource;
    if (!out) return [];
    const res: ThemeId[] = [];
    for (const [t, r] of Object.entries(CHAIN_RECIPES) as Array<[ThemeId, (typeof CHAIN_RECIPES)[ThemeId]]>) {
      if (r && (r.inputResource === out || r.altInputResource === out)) res.push(t);
    }
    return res;
  };
  const duplicateRedirect = (s: BusinessSignal): BusinessSignal => {
    const recipe = CHAIN_RECIPES[s.themeId];
    if (!recipe || !INTERMEDIATE_OUTPUTS.has(recipe.outputResource)) return s;
    const standing = countThemeSlots(input.cubes, s.themeId);
    if (standing < 1) return s;
    const downs = downstreamThemes(s.themeId);
    if (downs.length === 0) return s;
    const supplyAfter = ((standing + 1) * recipe.outputAmount) / cycleOf(s.themeId);
    const demand = downs.reduce((sum, d) => {
      const r = CHAIN_RECIPES[d];
      const amt = r?.inputResource === recipe.outputResource
        ? r.inputAmount
        : (r?.altInputAmount ?? r?.inputAmount ?? 0);
      return sum + (countThemeSlots(input.cubes, d) * amt) / cycleOf(d);
    }, 0);
    if (supplyAfter <= demand * 2 + 1e-9) return s;
    const missing = downs.find((d) => countThemeSlots(input.cubes, d) === 0) ?? downs[0];
    return {
      ...s,
      themeId: missing,
      kind: missing === 'mill' || missing === 'bakery' ? 'food' : s.kind,
      reasonAr: `${s.reasonAr}\nلكن ${themeAr(s.themeId)} القائمة تكفي الطلب الحالي،\nوالحلقة الناقصة هي ${themeAr(missing)} أولًا`,
    };
  };

  const gated = [...byTheme.values()].map((s0) => {
    const s = duplicateRedirect(s0);
    // V3.70 profitability: a loss-making chain link is redirected
    // upstream before the balance gate reads the redirected theme.
    let signal = s;
    if (chainMarginSilver(s.themeId, input.prices) <= 0) {
      const ups = upstreamThemes(s.themeId);
      if (ups.length > 0) {
        const up = [...ups].sort((a, b) => {
          const pa = (CHAIN_RECIPES[a]?.outputAmount ?? 0) / cycleOf(a);
          const pb = (CHAIN_RECIPES[b]?.outputAmount ?? 0) / cycleOf(b);
          return pb - pa || (a < b ? -1 : 1);
        })[0];
        signal = {
          ...s,
          themeId: up,
          reasonAr: `${s.reasonAr}\nلكن ${themeAr(s.themeId)} يخسر عند الأسعار الحالية، فالمطلوب ${themeAr(up)} أولًا`,
        };
      }
    }
    const gate = chainBalanceGate(signal.themeId, input.cubes, input.warehouse);
    const s2 = signal;
    if (gate.ok || !gate.bottleneckTheme || gate.bottleneckTheme === s2.themeId) {
      return s2;
    }
    return {
      ...s2,
      themeId: gate.bottleneckTheme,
      reasonAr: `${s2.reasonAr}\nلكن سلسلة الإنتاج مختنقة عند ${themeAr(gate.bottleneckTheme)} أولًا،\nفهو المشروع المطلوب قبل ${themeAr(s2.themeId)}`,
    };
  });
  // V3.107 broker-first (measured seed11 no-tax): food signals
  // (mill/bakery, priority 0) always beat the missing-shop service
  // signal (priority 2), so the mill was born with NO shop broker to
  // sell its flour through — owner cash ~0-7 gold, equity negative,
  // forced liquidation month 12; the bakery request then expired
  // unfunded. The shop is the broker every chain stage returns to
  // (farmer -> shop -> mill -> shop -> bakery -> shop -> people);
  // a downstream link born before its broker is born to die. When
  // no shop exists its signal therefore outranks chain links; once
  // a shop stands, normal food > work > service priority resumes.
  // V3.110: a STALLED standing business (real capital starving,
  // measured weaver month10-13) outranks hypothetical new links —
  // its missing upstream is named before unemployment/leisure
  // signals, below only unmet food and the missing broker.
  const brokerRank = (s: BusinessSignal) =>
    s.themeId === 'shop' && s.source === 'missing_service'
      ? -1
      : s.source === 'stall'
        ? 0.5
        : SIGNAL_PRIORITY[s.kind];
  const pathDev = (s: BusinessSignal) => {
    const fam = THEME_PATH[s.themeId];
    if (!fam || !input.pathShares) return 0;
    const v = input.pathShares[fam];
    return Number.isFinite(v) ? v - 1 / 3 : 0;
  };
  // V3.119: path deviation moves a signal across adjacent
  // priority classes (measured composition convergence: within-
  // class tie-breaks never changed WHAT got founded, every
  // kingdom founded shop->wheat->mill in the same order).
  // Protected ranks never move: missing broker (-1), stalled
  // standing business (0.5) and unmet-food demand (0) are real
  // starvation, not path preference. Others: rank - 8*dev
  // (V3.120: -4*dev still founded the same mix over 9 months;
  // off-path first-of-theme now defers behind dominant depth),
  // floored at 0.6 so path can never beat starvation.
  const effectiveRank = (s: BusinessSignal) => {
    const r = brokerRank(s);
    // V3.128 root (measured seed11 12mo mixes): missing-link FOOD
    // signals (mill/bakery chain continuation) sat at protected
    // rank 0 in EVERY kingdom, so every kingdom completed the
    // same food chain first in the same order whatever its path.
    // Real starvation stays protected (unmet_demand, stall,
    // missing broker); a hypothetical missing link is path
    // preference and moves materially (16*dev): sustenance
    // kingdoms complete food first, trade/craft kingdoms deepen
    // their own family first and complete food later. Floor 0.6
    // keeps it behind real starvation.
    if (r <= 0.5 && s.source !== 'missing_link') return r;
    // V3.150 measured seed11 12mo: recorded household unmet need
    // was kind 'service' rank ~2.3-2.7 off-path, so hypothetical
    // links and dominant duplicates consumed founder capital and
    // the one grant slot every month and NO specialist founded in
    // either cell (similarity stayed 29.17%). Recorded demand is
    // real, not hypothetical: it ranks at the 0.6 floor — below
    // starvation/broker/stall, above missing_link/depth — while
    // path deviation and demand size order specialists against
    // each other, so kingdoms found by their own people's needs.
    if (s.source === 'unmet_demand') return Math.min(r, 0.55);
    const coef = s.source === 'missing_link' ? 16 : 8;
    // Recorded household demand strengthens a service signal by at
    // most half a class — real need counts, never beats starvation.
    const demandBoost = Math.min(0.5, Math.max(0, s.demandHouseholds ?? 0) * 0.05);
    return Math.max(0.6, r - pathDev(s) * coef - demandBoost);
  };
  const sorted = gated.sort((a, b) => {
    const p = effectiveRank(a) - effectiveRank(b);
    if (Math.abs(p) > 1e-9) return p;
    const d = pathDev(b) - pathDev(a);
    if (Math.abs(d) > 1e-9) return d;
    const dem = (b.demandHouseholds ?? 0) - (a.demandHouseholds ?? 0);
    if (dem !== 0) return dem;
    return a.themeId < b.themeId ? -1 : a.themeId > b.themeId ? 1 : 0;
  });
  const seen = new Set<ThemeId>();
  const deduped = sorted.filter((s) => {
    if (seen.has(s.themeId)) return false;
    seen.add(s.themeId);
    return true;
  });
  // V3.135 shared-core root (measured seed11 month12: private mixes
  // share flax+weaver+shop+wheat core, decision similarity 53.33%
  // despite opposite dominant paths trade 46% / sustenance 48%).
  // Rank deferral (V3.119/V3.128) never stopped founding: privateLand
  // iterates EVERY signal and each funded founder builds, so every
  // kingdom completes every chain. Founder capital is the scarce
  // resource: while the dominant family has real depth demand
  // (waiting adults to crew it), hypothetical off-path chain
  // completion waits — opportunity cost, not forced difference.
  // Real need never waits: unmet_demand, stall and the missing
  // broker are untouched, and the missing link returns the month
  // depth demand is crewed. Equal strength, different kind.
  if (depthDominantFamily) {
    return deduped.filter((s) => (THEMES[s.themeId]?.unlockLevel ?? 1) <= (input.kingdomLevel ?? 2)).filter((s) =>
      (s.source !== 'missing_link' && s.source !== 'unemployment' && s.source !== 'missing_service')
      || s.themeId === 'shop'
      || !THEME_PATH[s.themeId]
      || THEME_PATH[s.themeId] === depthDominantFamily);
  }
  return deduped.filter((s) => (THEMES[s.themeId]?.unlockLevel ?? 1) <= (input.kingdomLevel ?? 2));
}

/** V3.143 احمد: every new resource carries difficulty, conditions
 * and limited availability (not every kingdom can make it), designed
 * now for the NEXT stage of specific human needs/effects that make
 * citizens truly need to buy — architecture first, needs stage only
 * after resources/tasks finish, no endless rework. */
export interface ResourceSpecializationProfile {
  resource: ResourceKey;
  theme: ThemeId;
  difficulty: 1 | 2 | 3 | 4 | 5;
  conditionsAr: string;
  limitedAvailabilityAr: string;
  futureNeedAr: string;
  futureEffectAr: string;
  substituteAr: string;
}
export const RESOURCE_SPECIALIZATION_PROFILES: readonly ResourceSpecializationProfile[] = [
  { resource: 'tea', theme: 'tea_farm', difficulty: 3,
    conditionsAr: 'مستوى 2، ماء مضاعف كل دورة، عمال قطاف وتجفيف',
    limitedAvailabilityAr: 'ماء كثير ومساحة كاملة؛ مملكة عطشى لا تتخصص فيه',
    futureNeedAr: 'مشروب شاي محدد في المقهى وطلب ضيافة/تركيز',
    futureEffectAr: 'رضا ونشاط عامل عند الشرب، طلب شراء متكرر',
    substituteAr: 'مشروب المحاصيل في المقهى نفسه' },
  { resource: 'wool', theme: 'sheep_pasture', difficulty: 3,
    conditionsAr: 'مستوى 2، علف محاصيل كل دورة، جزّازون ومخزن حجمه كبير',
    limitedAvailabilityAr: 'علف وحجم تخزين 1800مل؛ بلا محاصيل يتوقف القطيع',
    futureNeedAr: 'ملابس شتوية دافئة محددة عند البرد',
    futureEffectAr: 'دفء وصحة ورضا عند اللبس، طلب موسمي حقيقي',
    substituteAr: 'قماش قطن أو كتان من النسّاج نفسه' },
  { resource: 'brick', theme: 'brick_kiln', difficulty: 4,
    conditionsAr: 'مستوى 2، حجر وماء كل دورة، طوّابون وفرن ووزن نقل ثقيل',
    limitedAvailabilityAr: 'حجر ووزن 2500جم؛ بلا محجر/ماء لا تتخصص المملكة فيه',
    futureNeedAr: 'بيت طوبي محدد أقوى وأدفأ لأسرة المواطن',
    futureEffectAr: 'سكن وصحة ورضا أعلى وطلب بناء متكرر',
    substituteAr: 'حجر وخشب أو استيراد الطوب بسعر أعلى' },
  { resource: 'glass', theme: 'glass_furnace', difficulty: 5,
    conditionsAr: 'مستوى 2، حجر ووقود خشب مضاعف، زجّاجون وفرن عالي الحرارة',
    limitedAvailabilityAr: 'وقود ومعرفة ومستوى أعلى؛ ممالك كثيرة تستورده ولا تصنعه',
    futureNeedAr: 'نوافذ زجاج محددة لبيت المواطن ضد البرد والغبار',
    futureEffectAr: 'إضاءة ودفء وصحة ورضا وطلب شراء للنوافذ',
    substituteAr: 'بناء بلا زجاج برضا أقل أو استيراد أغلى' },
  { resource: 'coal', theme: 'coal_mine', difficulty: 4,
    conditionsAr: 'مستوى 2، أرض صخرية فقط، عمال منجم وعربات ووزن نقل',
    limitedAvailabilityAr: 'عروق فحم محدودة في الصخر؛ مملكة بلا صخر تستورده',
    futureNeedAr: 'وقود تدفئة وطهي محدد لبيت المواطن في البرد',
    futureEffectAr: 'دفء وصحة وطلب شراء موسمي متكرر',
    substituteAr: 'خشب وقود أبطأ أو استيراد الفحم أغلى' },
  { resource: 'steel', theme: 'steel_furnace', difficulty: 5,
    conditionsAr: 'مستوى 2، حديد وفحم معًا، فرن عالي الحرارة وصانع صلب',
    limitedAvailabilityAr: 'يحتاج سلسلتين معًا؛ قلة من الممالك تجمعهما',
    futureNeedAr: 'أدوات ومكن وعجل صلب محدد يستخدمه المواطن',
    futureEffectAr: 'إنتاج ونقل أسرع وطلب شراء للأدوات القوية',
    substituteAr: 'أدوات حديد أو خشب الحالية أضعف' },
  { resource: 'rubber', theme: 'rubber_grove', difficulty: 4,
    conditionsAr: 'مستوى 2، أشجار عطشى ماء مضاعف كل دورة، جامعون ومعالجة عصارة',
    limitedAvailabilityAr: 'ماء وحجم 1500مل ودورة بطيئة؛ مملكة عطشى تستورده',
    futureNeedAr: 'إطارات عجل وعربيات ونعال محددة يستخدمها المواطن',
    futureEffectAr: 'نقل أسرع وأحذية أمتن وطلب شراء متكرر',
    substituteAr: 'جلد للأحذية وخشب للعجلات أبطأ' },
  { resource: 'gears', theme: 'gear_workshop', difficulty: 5,
    conditionsAr: 'مستوى 2، صلب ونحاس معًا، مخرطة وصانع تروس دقيق',
    limitedAvailabilityAr: 'يحتاج سلسلتي صلب ونحاس؛ قلة تجمعهما',
    futureNeedAr: 'مكن وعجل وعربيات محددة يشغلها المواطن',
    futureEffectAr: 'إنتاج ونقل أسرع وطلب شراء للمكن',
    substituteAr: 'عمل يدوي وأدوات خشب الحالية أبطأ' },
];
