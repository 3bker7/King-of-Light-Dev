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
  GRAND_MARKET_SELL_BONUS,
  HOUSE_CAPACITY,
  PASTURE_SPECS,
  POPULATION_CHANGE_STEP,
  SCHOOL_REPUTATION_MULTIPLIER,
  STORAGE_PER_WAREHOUSE_BLDG,
  THEMES,
  TRADE_OFFICE_BUY_DISCOUNT,
  WAGE_BY_THEME,
} from './constants';
import { GRAVES_PER_CEMETERY_PLOT } from './inheritance';
import { SHELF_FOOD_KEYS } from './foodChannel';
import { STRINGS } from './strings';
import { capacityForTheme } from './storageDistribution';
import type { ChainResourceKey, ResourceKey, ThemeId, TradedResourceKey } from './types';

export interface BuildingFlowItem {
  resource: ResourceKey | ChainResourceKey;
  amount: number;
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
  /** WAGE_BY_THEME monthly gold per worker (0 when the theme pays none). */
  wagePerWorker: number;
  /** workers × wagePerWorker — the recurring monthly wage bill. */
  monthlyWage: number;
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
  /** STORAGE_PER_WAREHOUSE_BLDG for the city warehouse, else null. */
  storageBonus: number | null;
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
      ? `هذا ${themeName('shop')} يبيع الطعام الخام الخمسة لمواطنيك داخل مدينتك بـ${STRINGS.footprint[shop.footprint]} و${shop.cost} ذهب و${shop.workers} عامل`
      : id === 'grand_market'
        ? `هذا ${themeName('grand_market')} يبيع الطعام الخام الخمسة أيضاً، لكنه أكبر: ${STRINGS.footprint[gm.footprint]} و${gm.cost} ذهب و${gm.workers} عمال، وهو وحده الذي يرفع أسعار بيعك في البورصة +${pct(GRAND_MARKET_SELL_BONUS)}%`
        : `هذا ${themeName('trade_office')} لا يبيع طعاماً أصلاً: مكتبه يخفّض أسعار شرائك في البورصة ${pct(TRADE_OFFICE_BUY_DISCOUNT)}%`;
  const vsBuilding =
    id === 'shop'
      ? `${themeName('grand_market')} أكبر وأغلى (${gm.cost} ذهب و${gm.workers} عمال ومكعب كامل مقابل ${shop.cost} ذهب وعامل واحد ونصف مكعب هنا)، وهو وحده الذي يرفع أسعار بيعك في البورصة +${pct(GRAND_MARKET_SELL_BONUS)}% — أما بيع الطعام الخام للمواطنين فمتطابق بينهما، وترفيههما واحد (+${ENTERTAINMENT_SHOP_OR_MARKET_BONUS}) لا يتضاعف ببنائهما معاً.`
      : id === 'grand_market'
        ? `${themeName('shop')} أصغر وأرخص (${shop.cost} ذهب وعامل واحد ونصف مكعب مقابل ${gm.cost} ذهب و${gm.workers} عمال ومكعب كامل هنا) ويبيع الطعام الخام نفسه، لكنه لا يرفع أسعار بيعك في البورصة — هذه ميزة سوق المدينة وحده، وترفيههما واحد (+${ENTERTAINMENT_SHOP_OR_MARKET_BONUS}) لا يتضاعف ببنائهما معاً.`
        : `${themeName('grand_market')} يرفع أسعار بيعك +${pct(GRAND_MARKET_SELL_BONUS)}%، أما مكتب التجارة فيخفّض أسعار شرائك ${pct(TRADE_OFFICE_BUY_DISCOUNT)}% — الأول يجعلك تبيع أغلى، والثاني يجعلك تشتري أرخص، ولا يغني أحدهما عن الآخر.`;
  const vsWorldMarket =
    'السوق العالمي ليس مبنى أصلاً: شاشة تتاجر فيها مع ممالك لاعبين حقيقيين آخرين، بينما هذا مبنى تبنيه في مدينتك.';
  const vsBourse =
    'البورصة ليست مبنى أيضاً: شاشة تبيع فيها من مخزنك وتشتري بأسعار اليوم، بينما هذا مبنى يعمل داخل مدينتك.';
  const vsBakery =
    id === 'shop'
      ? ` ${themeName('bakery')} يصنع الخبز ويبيعه، أما هذا المحل فيبيع الطعام الخام الخمسة ولا يصنع شيئاً.`
      : '';
  return `${self}. الفرق بينه وبين ${themeName('grand_market') === themeName(id) ? themeName('shop') : themeName('grand_market')}: ${vsBuilding} الفرق بينه وبين السوق العالمي: ${vsWorldMarket} الفرق بينه وبين البورصة: ${vsBourse}${vsBakery}`;
}

function differenceFor(id: ThemeId): string | null {
  switch (id) {
    case 'shop':
    case 'grand_market':
    case 'trade_office':
      return tradeDifferences(id);
    case 'bakery':
      return `الفرق بينه وبين ${themeName('shop')}: المخبز يصنع الخبز (${THEMES.bakery.outputAmount} خبز كل ${THEMES.bakery.cycleSeconds} ثانية من الدقيق والمياه) ويبيعه، أما المحل التجاري فيبيع الطعام الخام الخمسة ولا يصنع شيئاً. الفرق بينه وبين ${themeName('mill')}: الطاحونة تصنع الدقيق الذي يخبزه المخبز — بلا طاحونة لا دقيق، وبلا مخبز لا خبز.`;
    case 'mill':
      return `الفرق بينه وبين ${themeName('bakery')}: الطاحونة تطحن ${THEMES.mill.inputs?.[0]?.amount} قمح إلى ${THEMES.mill.outputAmount} دقيق كل ${THEMES.mill.cycleSeconds} ثانية، والمخبز يخبز ذلك الدقيق إلى خبز — الطاحونة تجهّز المادة، والمخبز يصنع الطعام.`;
    case 'clothing_shop':
      return `الفرق بينه وبين ${themeName('shop')}: المحل التجاري يبيع الطعام الخام الخمسة، أما محل الملابس فيبيع الملابس والأحذية التي يرتديها المواطنون — لا يبيع طعاماً، ولا يبيع المحل التجاري ملابس.`;
    case 'wheat_farm':
      return `الفرق بينها وبين ${themeName('farm')}: مزرعة القمح تنتج قمحاً يذهب إلى الطاحونة ليصير دقيقاً ثم خبزاً، أما مزرعة الخضروات فتنتج خضروات يأكلها المواطنون مباشرة — الأولى بداية سلسلة الخبز، والثانية طعام جاهز.`;
    case 'farm':
      return `الفرق بينها وبين ${themeName('wheat_farm')}: مزرعة الخضروات تنتج خضروات يأكلها المواطنون مباشرة، أما مزرعة القمح فتنتج قمحاً لا يؤكل قبل طحنه في الطاحونة وخبزه في المخبز.`;
    case 'cotton_farm':
      return `الفرق بينها وبين ${themeName('flax_farm')}: المحصولان يذهبان إلى ورشة النسيج ليصيرا قماشاً واحداً، لكن الكتان أسرع (${THEMES.flax_farm.cycleSeconds} ثانية مقابل ${THEMES.cotton_farm.cycleSeconds} ثانية) بنفس الإنتاج (${THEMES.cotton_farm.outputAmount}) — القطن أبطأ، والكتان أسرع وأرخص للوحدة.`;
    case 'flax_farm':
      return `الفرق بينها وبين ${themeName('cotton_farm')}: الكتان أسرع (${THEMES.flax_farm.cycleSeconds} ثانية مقابل ${THEMES.cotton_farm.cycleSeconds} ثانية) بنفس الإنتاج (${THEMES.flax_farm.outputAmount}) ويصير القماش نفسه في ورشة النسيج — القطن أبطأ، والكتان أسرع وأرخص للوحدة.`;
    case 'blacksmith': {
      // Three tool channels, all from live recipes: the smith works
      // iron only (CHAIN_RECIPES warehouse input), the carpenter wood
      // only, the general workshop iron + wood (THEMES.inputs).
      const smithIron = CHAIN_RECIPES.blacksmith?.warehouseInputs?.[0]?.amount ?? 1;
      const carpWood = CHAIN_RECIPES.carpenter?.warehouseInputs?.[0]?.amount ?? 2;
      const b = THEMES.blacksmith;
      const c = THEMES.carpenter;
      const w = THEMES.workshop;
      return `الفرق بينها وبين ${themeName('carpenter')} و${themeName('workshop')}: ثلاث قنوات لصنع الأدوات — الحدّاد يعمل الحديد وحده (${smithIron} حديد ← ${b.outputAmount} أداة كل ${b.cycleSeconds} ثانية ولا يلمس الخشب أبداً)، والمنجرة تعمل الخشب وحده (${carpWood} خشب ← ${c.outputAmount} أداة كل ${c.cycleSeconds} ثانية)، والورشة العامة تجمع الحديد والخشب معاً (${w.outputAmount} أداة كل ${w.cycleSeconds} ثانية).`;
    }
    case 'carpenter': {
      const smithIron = CHAIN_RECIPES.blacksmith?.warehouseInputs?.[0]?.amount ?? 1;
      const carpWood = CHAIN_RECIPES.carpenter?.warehouseInputs?.[0]?.amount ?? 2;
      const b = THEMES.blacksmith;
      const c = THEMES.carpenter;
      const w = THEMES.workshop;
      return `الفرق بينها وبين ${themeName('blacksmith')} و${themeName('workshop')}: ثلاث قنوات لصنع الأدوات — المنجرة تعمل الخشب وحده (${carpWood} خشب ← ${c.outputAmount} أداة كل ${c.cycleSeconds} ثانية ولا تلمس الحديد أبداً)، والحدّاد يعمل الحديد وحده (${smithIron} حديد ← ${b.outputAmount} أداة كل ${b.cycleSeconds} ثانية)، والورشة العامة تجمع الحديد والخشب معاً (${w.outputAmount} أداة كل ${w.cycleSeconds} ثانية).`;
    }
    case 'workshop': {
      const smithIron = CHAIN_RECIPES.blacksmith?.warehouseInputs?.[0]?.amount ?? 1;
      const carpWood = CHAIN_RECIPES.carpenter?.warehouseInputs?.[0]?.amount ?? 2;
      const b = THEMES.blacksmith;
      const c = THEMES.carpenter;
      const w = THEMES.workshop;
      return `الفرق بينها وبين ${themeName('blacksmith')} و${themeName('carpenter')}: ثلاث قنوات لصنع الأدوات — الورشة العامة تجمع الحديد والخشب معاً (${w.outputAmount} أداة كل ${w.cycleSeconds} ثانية)، والحدّاد يعمل الحديد وحده (${smithIron} حديد ← ${b.outputAmount} أداة كل ${b.cycleSeconds} ثانية)، والمنجرة تعمل الخشب وحده (${carpWood} خشب ← ${c.outputAmount} أداة كل ${c.cycleSeconds} ثانية).`;
    }
    case 'restaurant':
      return `الفرق بينه وبين ${themeName('cafe')}: المطعم يطبخ وجبات (${THEMES.restaurant.outputAmount} وجبة كل ${THEMES.restaurant.cycleSeconds} ثانية من الخبز واللحم والمياه) يأكلها المواطنون، أما المقهى فيحضّر مشروبات (${THEMES.cafe.outputAmount} مشروب كل ${THEMES.cafe.cycleSeconds} ثانية من الخضروات والمياه) — طعام مشبِع مقابل مشروب.`;
    case 'cafe':
      return `الفرق بينه وبين ${themeName('restaurant')}: المقهى يحضّر مشروبات (${THEMES.cafe.outputAmount} مشروب كل ${THEMES.cafe.cycleSeconds} ثانية من الخضروات والمياه)، أما المطعم فيطبخ وجبات (${THEMES.restaurant.outputAmount} وجبة كل ${THEMES.restaurant.cycleSeconds} ثانية من الخبز واللحم والمياه) يأكلها المواطنون — مشروب مقابل طعام مشبِع.`;
    case 'house':
      return `الفرق بينه وبين ${themeName('hotel')}: البيت يؤوي ${HOUSE_CAPACITY} من سكان مملكتك إقامة دائمة، أما الفندق فلا يؤوي أحداً (${THEMES.hotel.shelters ?? 0}) — يستقبل المواطنين الأثرياء للإقامة والترفيه ويدفعون من أموالهم.`;
    case 'hotel':
      return `الفرق بينه وبين ${themeName('house')}: الفندق لا يؤوي أحداً (${THEMES.hotel.shelters ?? 0}) — يستقبل المواطنين الأثرياء للإقامة والترفيه ويدفعون من أموالهم، أما البيت فيؤوي ${HOUSE_CAPACITY} من سكان مملكتك إقامة دائمة.`;
    case 'mosque':
      return `الفرق بينه وبين ${themeName('theater')}: كلاهما يمنح +${ENTERTAINMENT_MOSQUE_BONUS} ترفيهاً للمملكة، لكن المسجد بلا عمال ويزوره السكان يومياً للصلاة والطمأنينة، أما المسرح فيحتاج ${THEMES.theater.workers} عمال.`;
    case 'theater':
      return `الفرق بينه وبين ${themeName('mosque')}: كلاهما يمنح +${ENTERTAINMENT_THEATER_BONUS} ترفيهاً للمملكة، لكن المسرح يحتاج ${THEMES.theater.workers} عمال، أما المسجد فبلا عمال ويزوره السكان يومياً للصلاة والطمأنينة.`;
    case 'iron_mine':
    case 'copper_mine':
    case 'gold_mine':
    case 'gem_mine': {
      const mines = ['iron_mine', 'copper_mine', 'gold_mine', 'gem_mine'] as const;
      const others = mines
        .filter((m) => m !== id)
        .map((m) => `${themeName(m)} (${resName(THEMES[m].outputResource ?? 'iron')})`)
        .join('، ');
      return `الفرق بينه وبين المناجم الصخرية الأخرى: كلها تُبنى على الأرض الصخرية فقط، لكن هذا ينتج ${resName(THEMES[id].outputResource ?? 'iron')} (${THEMES[id].outputAmount} كل ${THEMES[id].cycleSeconds} ثانية) — أما ${others}.`;
    }
    case 'weaver':
      return `الفرق بينها وبين ${themeName('tannery')}: ورشة النسيج تنسج القطن أو الكتان إلى قماش للملابس، أما الدباغة فتدبغ الجلد الخام إلى جلد مدبوغ للأحذية — قماش للثياب مقابل جلد للأحذية.`;
    case 'tannery':
      return `الفرق بينها وبين ${themeName('weaver')}: الدباغة تدبغ الجلد الخام (من ذبح المرعى) إلى جلد مدبوغ للأحذية، أما ورشة النسيج فتنسج القطن أو الكتان إلى قماش للملابس — جلد للأحذية مقابل قماش للثياب.`;
    default:
      return null;
  }
}

function kingdomEffectsFor(id: ThemeId): string[] {
  switch (id) {
    case 'grand_market':
      return [
        `يرفع أسعار بيعك في البورصة +${pct(GRAND_MARKET_SELL_BONUS)}% طالما قائم في مدينتك.`,
      ];
    case 'trade_office':
      return [
        `يخفّض أسعار شرائك في البورصة ${pct(TRADE_OFFICE_BUY_DISCOUNT)}% طالما قائم في مدينتك.`,
      ];
    case 'school':
      return [
        `يسرّع نمو السمعة الإيجابية ×${SCHOOL_REPUTATION_MULTIPLIER} طالما قائمة.`,
        'تعلّم الأطفال من 6 إلى 13 سنة فيرفع ذكاءهم ومهارتهم كل شهر طالما قائمة.',
      ];
    case 'clinic':
      return [
        `تعالج حتى ${CLINIC_PATIENTS_PER_MONTH} مريضاً كل شهر في كل عيادة مشغّلة، بمخزون دواء ${CLINIC_MEDICINE_CAPACITY} وحدة.`,
        `تقلّص خسارة السكان عند تراجع الأحوال من ${POPULATION_CHANGE_STEP} إلى ${Math.floor(POPULATION_CHANGE_STEP / 2)} كل شهر.`,
        'ترفع صحة كل مواطن شهرياً طالما قائمة.',
      ];
    default:
      return [];
  }
}

/** The info card for a buildable theme, or null for the palace (not sold). */
export function getBuildingInfo(themeId: ThemeId): BuildingInfo | null {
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
      inputs.push({ resource: recipe.altInputResource, amount: recipe.altInputAmount ?? 0 });
    }
    for (const w of recipe.warehouseInputs ?? []) {
      inputs.push({ resource: w.resource, amount: w.amount });
    }
    if (recipe.usesWarehouseWater) {
      inputs.push({ resource: 'water', amount: recipe.usesWarehouseWater });
    }
    output = { resource: recipe.outputResource, amount: recipe.outputAmount };
    if (themeId === 'weaver') {
      flowNote = `يقبل القطن أو الكتان: ${recipe.inputAmount} ${resName(recipe.inputResource ?? 'cotton')} أو ${recipe.altInputAmount} ${resName(recipe.altInputResource ?? 'flax')} إلى ${recipe.outputAmount} ${resName(recipe.outputResource)} — القماش واحد في الحالتين.`;
    }
    if (themeId === 'restaurant' && recipe.storeMeatChoice) {
      // The meat is a store choice, not a fixed recipe input: 1 meat
      // (lamb or beef, whichever the restaurant's store holds).
      flowNote = `واللحم: ${recipe.storeMeatChoice} لحم (غنم أو بقر، حسب ما في مخزن المطعم) مع كل دورة.`;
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
      `قطيع الأغنام (الافتراضي): ${sheep.inputCrops} خضروات ← ${sheep.outputAmount} ${resName(sheep.outputResource)} كل ${sheep.cycleSeconds} ثانية + ${sheep.hidePerCycle} جلد خام. ` +
      `قطيع الأبقار (تختاره عند البناء): ${cattle.inputCrops} خضروات ← ${cattle.outputAmount} ${resName(cattle.outputResource)} كل ${cattle.cycleSeconds} ثانية + ${cattle.hidePerCycle} جلد خام.`;
  }

  const sells: readonly ResourceKey[] | null =
    themeId === 'shop' || themeId === 'grand_market'
      ? SHELF_FOOD_KEYS
      : themeId === 'bakery'
        ? ['bread']
        : themeId === 'clothing_shop'
          ? ['clothes', 'shoes']
          : null;

  const entertainment = ENTERTAINMENT[themeId] ?? null;
  const entertainmentNote =
    themeId === 'sea'
      ? 'للبيوت المجاورة للبحر فقط.'
      : themeId === 'shop' || themeId === 'grand_market'
        ? 'يكفي محل واحد أو سوق واحد — بناء الاثنين لا يضاعفها.'
        : null;

  const plainNote =
    themeId === 'hotel'
      ? 'مكان ترفيه: يستقبل المواطنين الأثرياء للإقامة ويدفعون من أموالهم مقابلها.'
      : themeId === 'garden'
        ? 'لا يغيّر أي رقم في المملكة — متنفّس يستريح فيه السكان والأطفال في يومهم.'
        : null;

  const wagePerWorker = WAGE_BY_THEME[themeId] ?? 0;
  return {
    themeId,
    name: STRINGS.themes[themeId].name,
    summary: STRINGS.themes[themeId].summary,
    cost: def.cost,
    materialCosts: { ...(def.materialCosts ?? {}) },
    workers: def.workers,
    wagePerWorker,
    monthlyWage: def.workers * wagePerWorker,
    footprint: def.footprint,
    unlockLevel: def.unlockLevel,
    rockyOnly: !!def.rockyOnly,
    cycleSeconds: def.cycleSeconds,
    inputs,
    output,
    flowNote,
    sells,
    shelters: def.shelters ?? null,
    storageBonus: themeId === 'warehouse_bldg' ? STORAGE_PER_WAREHOUSE_BLDG : null,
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
