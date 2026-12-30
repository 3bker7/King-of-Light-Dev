// Noor Al-Shaab — Building info cards (owner 2026-12-05 21:25).
// A «؟» card beside every building BEFORE purchase, generated from the
// building's REAL definitions — never hand-written claims that can
// drift. Every number on a card comes from THEMES (constants.ts),
// CHAIN_RECIPES (chains.ts), the entertainment constants (constants.ts
// + people.ts), the kingdom-effect constants, or STRINGS.themes
// summaries. The difference lines are TEMPLATES with live values
// interpolated, so a changed constant changes the card with it.
// Truth-checked by tests/building-info-cards-test.ts: the card
// literally cannot lie — the test fails if any theme lacks a card or
// any number drifts from its constant.
import { CHAIN_RECIPES } from './chains';
import {
  CLINIC_MEDICINE_CAPACITY,
  CLINIC_PATIENTS_PER_MONTH,
} from './health';
import {
  ENTERTAINMENT_CAFE_BONUS,
  ENTERTAINMENT_MOSQUE_BONUS,
  ENTERTAINMENT_RESTAURANT_BONUS,
  ENTERTAINMENT_SEA_BONUS,
  ENTERTAINMENT_SHOP_OR_MARKET_BONUS,
  ENTERTAINMENT_THEATER_BONUS,
  GENESIS_MINIMUM_WAGE_GOLD,
  GRAND_MARKET_SELL_BONUS,
  HOUSE_CAPACITY,
  PASTURE_SPECS,
  POPULATION_CHANGE_STEP,
  SCHOOL_REPUTATION_MULTIPLIER,
  THEMES,
  TRADE_OFFICE_BUY_DISCOUNT,
  WAGE_BY_THEME,
} from './constants';
import { GRAVES_PER_CEMETERY_PLOT } from './inheritance';
import { posGoods } from './foodChannel';
import { STRINGS } from './strings';
import {
  citizensCountAr,
  drinksCountAr,
  mealsCountAr,
  patientsCountAr,
  pointsCountAr,
  secondsCountAr,
  staysCountAr,
  toolsCountAr,
  unitsCountAr,
  workersCountAr,
} from './countNounAr';
import { capacityForTheme } from './storageDistribution';
import { crewAdvanceGold, flooredWage } from './payroll';
import type { ChainResourceKey, ResourceKey, SalarySystemMode, ThemeId, TradedResourceKey } from './types';

/** Live wage context for the card quote (V3.2399): the floor,
 *  salary mode and market factor settlement will actually
 *  apply. Defaults are the genesis kingdom (floor 12, daily,
 *  factor 1) so a context-free card still quotes truthfully. */
export interface BuildingWageContext {
  minimumWageGold?: number;
  salaryMode?: SalarySystemMode;
  wageFactor?: number;
}

export interface BuildingFlowItem {
  resource: ResourceKey | ChainResourceKey;
  amount: number;
  alternative?: boolean;
}

export interface BuildingInfo {
  themeId: ThemeId;
  /** STRINGS.themes name — the game's own name, not a copy. */
  name: string;
  /** STRINGS.themes summary — the game's own plain-words description. */
  summary: string;
  /** THEMES.cost — the gold anchor. The dock's live price is the same
   * anchor moved by the material-price index (pricing.ts). */
  cost: number;
  /** THEMES.materialCosts — the full material bill. */
  materialCosts: Partial<Record<TradedResourceKey, number>>;
  /** THEMES.workers. */
  workers: number;
  /** Floored monthly gold per worker — flooredWage(table, floor,
   *  factor), the wage settlement actually pays (V3.2399). */
  wagePerWorker: number;
  /** The recurring monthly wage bill: workers × wagePerWorker
   *  daily, crewAdvanceGold (25% premium) monthly. */
  monthlyWage: number;
  /** True in the monthly salary system — the bill carries the
   *  25% premium, so the card names it in the equation. */
  monthlyPremium: boolean;
  /** THEMES.footprint. */
  footprint: 'full' | 'half';
  /** THEMES.unlockLevel. */
  unlockLevel: 1 | 2;
  /** THEMES.rockyOnly. */
  rockyOnly: boolean;
  /** THEMES.cycleSeconds (null = no production cycle). */
  cycleSeconds: number | null;
  /** Inputs per cycle: chain recipe where one exists, else THEMES.inputs. */
  inputs: BuildingFlowItem[];
  /** Output per cycle, or null when the building produces no good. */
  output: BuildingFlowItem | null;
  /** Flow nuance with live numbers (pasture animal variants, weaver fiber). */
  flowNote: string | null;
  /** What the building sells to citizens (retail shelf), or null. */
  sells: readonly ResourceKey[] | null;
  /** HOUSE_CAPACITY for a house, 0 for the hotel, else null. */
  shelters: number | null;
  /** V3.77 physical storage: 20 kg/40 L shop, 40 kg/80 L warehouse. */
  storageCapacityKg: number | null;
  storageCapacityLitres: number | null;
  /** GRAVES_PER_CEMETERY_PLOT for a cemetery, else null. */
  graves: number | null;
  /** Entertainment bonus from the live constants, or null. */
  entertainment: number | null;
  /** Entertainment condition (adjacency, no-stacking) in plain words. */
  entertainmentNote: string | null;
  /** Kingdom-wide effects, each one plain sentence with live numbers. */
  kingdomEffects: string[];
  /** Plain-words note for buildings with no numeric effect (hotel, garden). */
  plainNote: string | null;
  /** «الفرق بينه وبين…» — the nearest look-alike and the real
   * difference, templated from live values. Null only when no
   * look-alike exists at all. */
  difference: string | null;
}

/** Every theme the build menu can sell (palace has category null). */
export const BUILDABLE_THEME_IDS: readonly ThemeId[] = (
  Object.keys(THEMES) as ThemeId[]
).filter((id) => THEMES[id].category !== null);

const pct = (ratio: number) => Math.round(ratio * 100);
// Flow goods ride the chain (ChainResourceKey: wheat, meal, drink…),
// not just the bourse list — the name lookup must accept both.
const resName = (r: ResourceKey | ChainResourceKey) =>
  (STRINGS.resources as Partial<Record<string, string>>)[r] ?? r;
const themeName = (id: ThemeId) => STRINGS.themes[id].name;

/** V3.811: live-price explanation as separate short visual lines
 * (احمد law 2026-12-17: full details under 12 words). The card used
 * to join price + material-price cause + band + base into one
 * 16-word sentence. */
export function buildingPriceLinesAr(
  currentPrice: number,
  baseCost: number,
  bandLo: number,
  bandHi: number,
): string[] {
  const priceLine = `السعر الآن في القائمة: ${currentPrice} ذهب`;
  if (currentPrice === baseCost) return [priceLine, 'يساوي الأساس الآن.'];
  return [
    priceLine,
    'يتحرك مع أسعار مواد البناء.',
    `بين ${Math.round(bandLo * 100)}% و${Math.round(bandHi * 100)}% من الأساس.`,
  ];
}

/** V3.816: sold goods as separate short visual lines (احمد law
 * 2026-12-17: full details under 12 words). The shop shelf is the
 * seven shelf foods plus bread; joining them reached 12 words. */
export function buildingSellsLinesAr(
  sells: readonly ResourceKey[],
): string[] {
  if (sells.length === 0) return [];
  return ['يبيع للمواطنين ببائع شغال بس:', ...sells.map((r) => resName(r))];
}

const ENTERTAINMENT: Partial<Record<ThemeId, number>> = {
  sea: ENTERTAINMENT_SEA_BONUS,
  shop: ENTERTAINMENT_SHOP_OR_MARKET_BONUS,
  grand_market: ENTERTAINMENT_SHOP_OR_MARKET_BONUS,
  theater: ENTERTAINMENT_THEATER_BONUS,
  mosque: ENTERTAINMENT_MOSQUE_BONUS,
  cafe: ENTERTAINMENT_CAFE_BONUS,
  restaurant: ENTERTAINMENT_RESTAURANT_BONUS,
};

/** The four similarly-named trade surfaces, disambiguated (owner
 * amendment 21:26): each of the three BUILDING surfaces states what
 * makes it distinct from the other three — the other buildings, the
 * World Market panel, and the bourse panel — one plain sentence each.
 * The World Market and bourse are NOT buildings: no build menu entry,
 * no footprint, no workers — they are panels, and their own headers
 * say so (STRINGS.worldMarketExplainer / STRINGS.bourse.subtitle). */
function tradeDifferences(id: 'shop' | 'grand_market' | 'trade_office'): string {
  const shop = THEMES.shop;
  const gm = THEMES.grand_market;
  const self =
    id === 'shop'
      ? [`${themeName('shop')}: يبيع طعام الرف والخبز لمواطنيك ببائع شغال بس.`,
         `${STRINGS.footprint[shop.footprint]} — ${shop.cost} ذهب، ${workersCountAr(shop.workers)}.`]
      : id === 'grand_market'
        ? [`${themeName('grand_market')}: يبيع طعام الرف والخبز ببائع شغال بس، أكبر.`,
           `${STRINGS.footprint[gm.footprint]} — ${gm.cost} ذهب، ${workersCountAr(gm.workers)}.`,
           `وحده وهو شغال بطاقمه يرفع بيعك +${pct(GRAND_MARKET_SELL_BONUS)}%.`]
        : [`${themeName('trade_office')}: لا يبيع طعامًا أصلًا.`,
           `وهو شغال بطاقمه يخفّض شراءك ${pct(TRADE_OFFICE_BUY_DISCOUNT)}%.`];
  const vsBuilding =
    id === 'shop'
      ? [`${themeName('grand_market')} أكبر: ${gm.cost} ذهب، ${workersCountAr(gm.workers)}، قطعة كاملة.`,
         `هنا: ${shop.cost} ذهب، عامل، نصف قطعة.`,
         `السوق وهو شغال بطاقمه يرفع بيعك +${pct(GRAND_MARKET_SELL_BONUS)}%.`,
         `بيع الطعام والترفيه (+${pointsCountAr(ENTERTAINMENT_SHOP_OR_MARKET_BONUS)}) متطابقان، لا يتضاعفان.`]
      : id === 'grand_market'
        ? [`${themeName('shop')} أصغر: ${shop.cost} ذهب، عامل، نصف قطعة.`,
           `هنا: ${gm.cost} ذهب، ${workersCountAr(gm.workers)}، قطعة كاملة.`,
           'المحل لا يرفع أسعار بيعك بالبورصة.',
           `بيع الطعام والترفيه (+${pointsCountAr(ENTERTAINMENT_SHOP_OR_MARKET_BONUS)}) متطابقان، لا يتضاعفان.`]
        : [`${themeName('grand_market')} شغال بطاقمه يرفع بيعك +${pct(GRAND_MARKET_SELL_BONUS)}%.`,
           `مكتب التجارة شغال بطاقمه يخفّض شراءك ${pct(TRADE_OFFICE_BUY_DISCOUNT)}%.`,
           'تبيع أغلى هناك، تشتري أرخص هنا.'];
  const lines = [
    ...self,
    ...vsBuilding,
    'السوق العالمي شاشة مع لاعبين، ليس مبنى.',
    'البورصة شاشة أسعار، وبورصة العالم آخر سعر محفوظ.',
  ];
  if (id === 'shop') {
    lines.push(`${themeName('bakery')} يصنع الخبز ويبيعه ببائع شغال بس.`);
    lines.push('هذا المحل يبيع الخام، لا يصنع شيئًا.');
  }
  return lines.join('\n');
}

function differenceFor(id: ThemeId): string | null {
  const L = (...lines: string[]) => lines.join('\n');
  switch (id) {
    case 'shop':
    case 'grand_market':
    case 'trade_office':
      return tradeDifferences(id);
    case 'bakery':
      return L(
        `المخبز: ${unitsCountAr(THEMES.bakery.outputAmount)} خبز كل ${secondsCountAr(THEMES.bakery.cycleSeconds)}، من دقيق ومياه.`,
        `${themeName('shop')} يبيع طعام الرف والخبز ببائع شغال بس، لا يصنع.`,
        `${themeName('mill')} تصنع الدقيق الذي يخبزه المخبز.`,
        'بلا طاحونة لا دقيق، بلا مخبز لا خبز.',
      );
    case 'mill':
      return L(
        `الطاحونة: ${unitsCountAr(THEMES.mill.inputs?.[0]?.amount ?? 0)} قمح ← ${unitsCountAr(THEMES.mill.outputAmount)} دقيق كل ${secondsCountAr(THEMES.mill.cycleSeconds)}.`,
        'المخبز يخبز الدقيق خبزًا.',
        'الطاحونة تجهّز المادة، المخبز يصنع الطعام.',
      );
    case 'clothing_shop':
      return L(
        `${themeName('shop')} يبيع طعام الرف والخبز ببائع شغال بس.`,
        'محل الملابس يبيع ملابس وأحذية المواطنين ببائع شغال بس.',
        'لا طعام هنا، لا ملابس هناك.',
      );
    case 'wheat_farm':
      return L(
        'القمح يذهب للطاحونة ثم خبزًا.',
        `${themeName('farm')} تنتج خضروات تؤكل مباشرة.`,
        'هذه بداية سلسلة الخبز.',
      );
    case 'farm':
      return L(
        'الخضروات تؤكل مباشرة.',
        `${themeName('wheat_farm')} تنتج قمحًا يُطحن ثم يُخبز.`,
      );
    case 'cotton_farm':
    case 'flax_farm':
      return L(
        `${themeName('cotton_farm')} و${themeName('flax_farm')}: قماش واحد بالنسيج.`,
        `الكتان أسرع: ${secondsCountAr(THEMES.flax_farm.cycleSeconds)} مقابل ${secondsCountAr(THEMES.cotton_farm.cycleSeconds)}.`,
        `الإنتاج نفسه: ${unitsCountAr(THEMES.cotton_farm.outputAmount)}.`,
        'القطن أبطأ، الكتان أرخص للوحدة.',
      );
    case 'blacksmith':
    case 'carpenter':
    case 'workshop': {
      const smithIron = CHAIN_RECIPES.blacksmith?.warehouseInputs?.[0]?.amount ?? 1;
      const carpWood = CHAIN_RECIPES.carpenter?.warehouseInputs?.[0]?.amount ?? 2;
      const b = THEMES.blacksmith;
      const c = THEMES.carpenter;
      const w = THEMES.workshop;
      return L(
        'ثلاث قنوات لصنع الأدوات.',
        `${themeName('blacksmith')} حديد: ${unitsCountAr(smithIron)} ← ${toolsCountAr(b.outputAmount)} / ${secondsCountAr(b.cycleSeconds)}.`,
        `${themeName('carpenter')} خشب: ${unitsCountAr(carpWood)} ← ${toolsCountAr(c.outputAmount)} / ${secondsCountAr(c.cycleSeconds)}.`,
        `${themeName('workshop')} حديد وخشب: ${toolsCountAr(w.outputAmount)} كل ${secondsCountAr(w.cycleSeconds)}.`,
      );
    }
    case 'restaurant':
    case 'cafe':
      return L(
        `المطعم: ${mealsCountAr(THEMES.restaurant.outputAmount)} كل ${secondsCountAr(THEMES.restaurant.cycleSeconds)}، خبز ولحم ومياه.`,
        `المقهى: ${drinksCountAr(THEMES.cafe.outputAmount)} كل ${secondsCountAr(THEMES.cafe.cycleSeconds)}، خضروات ومياه.`,
        'طعام مشبِع مقابل مشروب.',
      );
    case 'house':
    case 'hotel':
      return L(
        `البيت يؤوي ${staysCountAr(HOUSE_CAPACITY, 'دائمة')}.`,
        `الفندق يؤوي ${staysCountAr(THEMES.hotel.shelters ?? 0, 'مؤقتة')} وهو شغال بطاقمه.`,
      );
    case 'mosque':
    case 'theater':
      return L(
        `كلاهما +${pointsCountAr(ENTERTAINMENT_MOSQUE_BONUS)}: المسجد لوجوده، المسرح شغال بطاقمه.`,
        'نقاط المسجد لا لعدد حضور الصلاة.',
        `المسجد بلا عمال، المسرح ${workersCountAr(THEMES.theater.workers)}.`,
        'الصلاة للمؤهلين المختارين وبسعة المسجد.',
        'مواقيت المملكة تقريبية، مش شرعية دقيقة.',
      );
    case 'iron_mine':
    case 'copper_mine':
    case 'gold_mine':
    case 'gem_mine': {
      const mines = ['iron_mine', 'copper_mine', 'gold_mine', 'gem_mine'] as const;
      const others = mines.filter((m) => m !== id);
      return L(
        'المناجم على الأرض الصخرية فقط.',
        `هذا ينتج ${resName(THEMES[id].outputResource ?? 'iron')}: ${unitsCountAr(THEMES[id].outputAmount)} كل ${secondsCountAr(THEMES[id].cycleSeconds)}.`,
        ...others.map((m) => `${themeName(m)} ينتج ${resName(THEMES[m].outputResource ?? 'iron')}.`),
      );
    }
    case 'weaver':
    case 'tannery':
      return L(
        'النسيج: قطن أو كتان ← قماش للملابس.',
        'الدباغة: جلد خام ← جلد للأحذية.',
      );
    default:
      return null;
  }
}

function kingdomEffectsFor(id: ThemeId): string[] {
  switch (id) {
    case 'grand_market':
      return [
        `يرفع أسعار بيعك بالبورصة +${pct(GRAND_MARKET_SELL_BONUS)}% وهو شغال بطاقمه.`,
      ];
    case 'trade_office':
      return [
        `يخفّض أسعار شرائك بالبورصة ${pct(TRADE_OFFICE_BUY_DISCOUNT)}% وهو شغال بطاقمه.`,
      ];
    case 'school':
      return [
        `يسرّع نمو السمعة +${pct(SCHOOL_REPUTATION_MULTIPLIER - 1)}% وهي شغالة بمعلم.`,
        'تعلّم أطفال 6–13 سنة بمعلم: ذكاء ومهارة شهريًا.',
      ];
    case 'clinic':
      return [
        `تعالج ${patientsCountAr(CLINIC_PATIENTS_PER_MONTH)} شهريًا بطبيب، دواء ${unitsCountAr(CLINIC_MEDICINE_CAPACITY)}.`,
        `خسارة السكان: ${citizensCountAr(POPULATION_CHANGE_STEP)} ← ${citizensCountAr(Math.floor(POPULATION_CHANGE_STEP / 2))} يوميًا وهي شغالة.`,
        'الدواء مخزون عيادة، مش رف محل.',
        'ترفع صحة المواطنين شهريًا بطبيب شغال.',
      ];
    default:
      return [];
  }
}

/** The info card for a buildable theme, or null for the palace (not sold). */
export function getBuildingInfo(
  themeId: ThemeId,
  wageContext: BuildingWageContext = {}
): BuildingInfo | null {
  const def = THEMES[themeId];
  if (!def || def.category === null) return null;
  const recipe = CHAIN_RECIPES[themeId];

  let inputs: BuildingFlowItem[] = [];
  let output: BuildingFlowItem | null = null;
  let flowNote: string | null = null;
  if (recipe) {
    if (recipe.inputResource) {
      inputs.push({ resource: recipe.inputResource, amount: recipe.inputAmount });
    }
    if (recipe.altInputResource) {
      inputs.push({ resource: recipe.altInputResource, amount: recipe.altInputAmount ?? 0, alternative: true });
    }
    for (const w of recipe.warehouseInputs ?? []) {
      inputs.push({ resource: w.resource, amount: w.amount });
    }
    if (recipe.usesWarehouseWater) {
      inputs.push({ resource: 'water', amount: recipe.usesWarehouseWater });
    }
    output = { resource: recipe.outputResource, amount: recipe.outputAmount };
    if (themeId === 'weaver') {
      flowNote = `${unitsCountAr(recipe.inputAmount)} ${resName(recipe.inputResource ?? 'cotton')} أو ${unitsCountAr(recipe.altInputAmount ?? 0)} ${resName(recipe.altInputResource ?? 'flax')} ← ${unitsCountAr(recipe.outputAmount)} ${resName(recipe.outputResource)}.\nالقماش واحد في الحالتين.`;
    }
    if (themeId === 'restaurant' && recipe.storeMeatChoice) {
      // The meat is a store choice, not a fixed recipe input: 1 meat
      // (lamb or beef, whichever the restaurant's store holds).
      flowNote = `+ ${unitsCountAr(recipe.storeMeatChoice)} لحم كل دورة، غنم أو بقر.`;
    }
  } else {
    inputs = (def.inputs ?? []).map((i) => ({ resource: i.resource, amount: i.amount }));
    output = def.outputResource
      ? { resource: def.outputResource, amount: def.outputAmount ?? 0 }
      : null;
  }
  if (themeId === 'pasture') {
    const sheep = PASTURE_SPECS.sheep;
    const cattle = PASTURE_SPECS.cattle;
flowNote =
      `أغنام ${unitsCountAr(sheep.inputCrops)} خضروات ← ${unitsCountAr(sheep.outputAmount)} ${resName(sheep.outputResource)} ${secondsCountAr(sheep.cycleSeconds)}.\n` +
      `+ ${unitsCountAr(sheep.hidePerCycle)} جلد خام كل دورة.\n` +
      `أبقار ${unitsCountAr(cattle.inputCrops)} خضروات ← ${unitsCountAr(cattle.outputAmount)} ${resName(cattle.outputResource)} ${secondsCountAr(cattle.cycleSeconds)}.\n` +
      `+ ${unitsCountAr(cattle.hidePerCycle)} جلد خام كل دورة.`;
  }

  // V3.816: the card reads the same shelf truth the engine sells
  // from (posGoods) — bread included; it used to omit bread and
  // call the seven shelf foods «الخمسة».
  const sells: readonly ResourceKey[] | null =
    themeId === 'shop' || themeId === 'grand_market' || themeId === 'bakery'
      ? posGoods({ cubeId: 0, slot: 0, themeId, ownerId: null, storeKey: '' })
      : themeId === 'clothing_shop'
        ? ['clothes', 'shoes']
        : null;

  const entertainment = ENTERTAINMENT[themeId] ?? null;
  // V3.1330: entertainment from a staffed place only (V3.1316) —
  // the card line must name the staff, like clinic/school cards.
  const entertainmentNote =
    themeId === 'sea'
      ? 'للبيوت المجاورة للبحر فقط.'
      : themeId === 'shop' || themeId === 'grand_market'
        ? 'واحد شغال يكفي، لا يضاعفها الثاني.'
        : themeId === 'theater' || themeId === 'cafe' || themeId === 'restaurant'
          ? 'وهو شغال بطاقمه بس.'
          : null;

  const plainNote =
    themeId === 'hotel'
      ? 'الأثرياء يقيمون ويدفعون من أموالهم.'
      : themeId === 'garden'
        ? 'لا يغيّر رقمًا — متنفّس للسكان والأطفال.'
        : null;

  // V3.2399: quote the wage settlement pays, not the raw table —
  // the genesis floor (12) already lifts every 10-gold post, and
  // the monthly system adds its 25% crew premium.
  const wagePerWorker = def.workers > 0
    ? flooredWage(
        WAGE_BY_THEME[themeId] ?? 0,
        wageContext.minimumWageGold ?? GENESIS_MINIMUM_WAGE_GOLD,
        wageContext.wageFactor ?? 1
      )
    : 0;
  const monthlyPremium = wageContext.salaryMode === 'monthly';
  return {
    themeId,
    name: STRINGS.themes[themeId].name,
    summary: STRINGS.themes[themeId].summary,
    cost: def.cost,
    materialCosts: { ...(def.materialCosts ?? {}) },
    workers: def.workers,
    wagePerWorker,
    monthlyWage: monthlyPremium
      ? crewAdvanceGold(wagePerWorker, def.workers)
      : def.workers * wagePerWorker,
    monthlyPremium,
    footprint: def.footprint,
    unlockLevel: def.unlockLevel,
    rockyOnly: !!def.rockyOnly,
    cycleSeconds: def.cycleSeconds,
    inputs,
    output,
    flowNote,
    sells,
    shelters: def.shelters ?? null,
    storageCapacityKg: capacityForTheme(themeId) ? Math.round(capacityForTheme(themeId)!.weightGrams / 1000) : null,
    storageCapacityLitres: capacityForTheme(themeId) ? Math.round(capacityForTheme(themeId)!.volumeMl / 1000) : null,
    graves: themeId === 'cemetery' ? GRAVES_PER_CEMETERY_PLOT : null,
    entertainment,
    entertainmentNote,
    kingdomEffects: kingdomEffectsFor(themeId),
    plainNote,
    difference: differenceFor(themeId),
  };
}
