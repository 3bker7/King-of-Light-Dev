// Noor Al-Shaab — Building info cards truth check (owner 2026-12-05 21:25).
// Run: bun tests/building-info-cards-test.ts
// Proves: EVERY buildable theme has an info card whose STATED numbers
// equal its live definitions — cost, material costs, workers, monthly
// wage, footprint, unlock level, cycle, inputs -> outputs — so the card
// literally cannot lie; the confusable-pair difference lines name the
// real look-alike and carry the live numbers; and the four trade
// surfaces (shop / grand_market / World Market / bourse) are
// disambiguated from each other in plain words. FAILING-FIRST: this
// test was written before src/game/buildingInfo.ts existed.
import { existsSync, readFileSync } from 'node:fs';
import { CHAIN_RECIPES } from '../src/game/chains';
import {
  CLINIC_MEDICINE_CAPACITY,
  CLINIC_PATIENTS_PER_MONTH,
} from '../src/game/health';
import {
  ENTERTAINMENT_CAFE_BONUS,
  GENESIS_MINIMUM_WAGE_GOLD,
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
  THEMES,
  TRADE_OFFICE_BUY_DISCOUNT,
  WAGE_BY_THEME,
} from '../src/game/constants';
import { GRAVES_PER_CEMETERY_PLOT } from '../src/game/inheritance';
import { flooredWage } from '../src/game/payroll';
import { SHELF_FOOD_KEYS } from '../src/game/foodChannel';
import { STRINGS } from '../src/game/strings';
import {
  BUILDABLE_THEME_IDS,
  getBuildingInfo,
} from '../src/game/buildingInfo';
import type { ThemeId } from '../src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, ok: boolean, extra = '') {
  if (ok) pass++;
  else {
    fail++;
    failures.push(`${name}${extra ? ` — ${extra}` : ''}`);
    console.log(`FAIL: ${name}${extra ? ` — ${extra}` : ''}`);
  }
}
const eq = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// ── 1. Coverage: every buildable theme has a card; palace has none ──
const expectedBuildable = (Object.keys(THEMES) as ThemeId[]).filter(
  (id) => THEMES[id].category !== null,
);
check(
  'buildable list == every THEMES entry with a category',
  eq([...BUILDABLE_THEME_IDS].sort(), [...expectedBuildable].sort()),
  `got ${BUILDABLE_THEME_IDS.length}, expected ${expectedBuildable.length}`,
);
// V3.2169: the catalogue grew past the original hard-coded 40
// (51 buildable themes proven on head V3.2168, every card
// complete with its real numbers), so the count is derived
// from THEMES categories — the data source — instead of
// freezing a new rigid number that would age the same way.
check(
  'buildable count derived from THEMES categories',
  BUILDABLE_THEME_IDS.length === expectedBuildable.length &&
    expectedBuildable.length > 0,
  `got ${BUILDABLE_THEME_IDS.length}, expected ${expectedBuildable.length}`,
);
for (const id of expectedBuildable) {
  const info = getBuildingInfo(id);
  check(`card exists: ${id}`, info !== null);
  if (!info) continue;
  check(`card name == STRINGS: ${id}`, info.name === STRINGS.themes[id].name);
  check(`card summary == STRINGS: ${id}`, info.summary === STRINGS.themes[id].summary);
}
check('palace has no card', getBuildingInfo('palace') === null);

// ── 2. Numbers equal constants, per theme ──
for (const id of expectedBuildable) {
  const info = getBuildingInfo(id)!;
  const def = THEMES[id];
  check(`${id}: cost == THEMES.cost`, info.cost === def.cost, `card ${info.cost} vs ${def.cost}`);
  check(
    `${id}: materialCosts == THEMES.materialCosts`,
    eq(info.materialCosts, def.materialCosts ?? {}),
  );
  check(`${id}: workers == THEMES.workers`, info.workers === def.workers);
  // V3.2399: the card quotes the wage settlement pays — the genesis
  // floor (12) lifts every sub-12 table wage.
  const expectedWage = def.workers > 0
    ? flooredWage(WAGE_BY_THEME[id] ?? 0, GENESIS_MINIMUM_WAGE_GOLD, 1)
    : 0;
  check(
    `${id}: wagePerWorker == floored settlement wage`,
    info.wagePerWorker === expectedWage,
    `card ${info.wagePerWorker} vs ${expectedWage}`,
  );
  check(
    `${id}: monthlyWage == workers * wage`,
    info.monthlyWage === def.workers * expectedWage,
  );
  check(`${id}: footprint == THEMES.footprint`, info.footprint === def.footprint);
  check(`${id}: unlockLevel == THEMES.unlockLevel`, info.unlockLevel === def.unlockLevel);
  check(`${id}: rockyOnly == THEMES.rockyOnly`, info.rockyOnly === !!def.rockyOnly);
  check(`${id}: cycleSeconds == THEMES.cycleSeconds`, info.cycleSeconds === def.cycleSeconds);
}

// ── 3. Inputs -> outputs: chain recipes rule chain themes, THEMES the rest ──
for (const id of expectedBuildable) {
  const info = getBuildingInfo(id)!;
  const def = THEMES[id];
  const recipe = CHAIN_RECIPES[id];
  if (recipe) {
    check(
      `${id}: chain output == recipe`,
      info.output !== null &&
        info.output.resource === recipe.outputResource &&
        info.output.amount === recipe.outputAmount,
      JSON.stringify(info.output),
    );
    const inRes = (r: string | null | undefined, a: number) =>
      r ? { resource: r, amount: a } : null;
    const expectedInputs = [
      inRes(recipe.inputResource, recipe.inputAmount),
      inRes(recipe.altInputResource, recipe.altInputAmount ?? 0),
      ...(recipe.warehouseInputs ?? []),
      ...(recipe.usesWarehouseWater ? [{ resource: 'water', amount: recipe.usesWarehouseWater }] : []),
    ].filter(Boolean);
    check(
      `${id}: chain inputs == recipe`,
      eq(info.inputs.map(({resource,amount})=>({resource,amount})), expectedInputs),
      `card ${JSON.stringify(info.inputs)} vs recipe ${JSON.stringify(expectedInputs)}`,
    );
  } else if (def.outputResource) {
    check(
      `${id}: output == THEMES output`,
      info.output !== null &&
        info.output.resource === def.outputResource &&
        info.output.amount === def.outputAmount,
    );
    check(
      `${id}: inputs == THEMES inputs`,
      eq(info.inputs, (def.inputs ?? []).map((i) => ({ resource: i.resource, amount: i.amount }))),
    );
  } else {
    check(`${id}: no production output`, info.output === null);
  }
}
// Pasture: two real specs (sheep default + cattle variant), both live.
{
  const info = getBuildingInfo('pasture')!;
  check(
    'pasture: sheep spec == PASTURE_SPECS.sheep',
    info.output?.resource === PASTURE_SPECS.sheep.outputResource &&
      info.output?.amount === PASTURE_SPECS.sheep.outputAmount &&
      info.cycleSeconds === PASTURE_SPECS.sheep.cycleSeconds,
  );
  const note = info.flowNote ?? '';
  check(
    'pasture: cattle variant numbers == PASTURE_SPECS.cattle',
    note.includes(String(PASTURE_SPECS.cattle.inputCrops)) &&
      note.includes(String(PASTURE_SPECS.cattle.outputAmount)) &&
      note.includes(String(PASTURE_SPECS.cattle.cycleSeconds)) &&
      note.includes(String(PASTURE_SPECS.cattle.hidePerCycle)),
    note,
  );
  check(
    'pasture: sheep hide byproduct == PASTURE_SPECS.sheep.hidePerCycle',
    note.includes(String(PASTURE_SPECS.sheep.hidePerCycle)),
    note,
  );
}
// Restaurant: the meat is a store choice (lamb or beef), not a fixed
// recipe input — the card must still name it, with its live amount.
{
  const info = getBuildingInfo('restaurant')!;
  check(
    'restaurant: flowNote names the 1 meat (lamb or beef) per cycle',
    (info.flowNote ?? '').includes('لحم') && (info.flowNote ?? '').includes('1'),
    info.flowNote ?? '(none)',
  );
}
// Retail shelves: shop + grand_market sell the shelf foods plus bread.
for (const id of ['shop', 'grand_market'] as const) {
  const info = getBuildingInfo(id)!;
  check(
    `${id}: sells the shelf foods plus bread`,
    eq(info.sells, [...SHELF_FOOD_KEYS, 'bread']),
    JSON.stringify(info.sells),
  );
}
check(
  'bakery: sells bread only',
  eq(getBuildingInfo('bakery')!.sells, ['bread']),
);
check(
  'clothing_shop: sells clothes',
  (getBuildingInfo('clothing_shop')!.sells ?? []).includes('clothes'),
);

// ── 4. Capacity numbers ──
check('house shelters == HOUSE_CAPACITY', getBuildingInfo('house')!.shelters === HOUSE_CAPACITY);
check(
  'warehouse_bldg is 40kg/80L owner facility, no palace-reserve bonus',
  getBuildingInfo('warehouse_bldg')!.storageCapacityKg === 40 &&
    getBuildingInfo('warehouse_bldg')!.storageCapacityLitres === 80 &&
    !('storageBonus' in getBuildingInfo('warehouse_bldg')!),
);
check(
  'cemetery graves == GRAVES_PER_CEMETERY_PLOT',
  getBuildingInfo('cemetery')!.graves === GRAVES_PER_CEMETERY_PLOT,
);
for (const id of expectedBuildable) {
  if (id === 'house' || id === 'hotel') continue;
  check(`${id}: shelters null unless house/hotel`, getBuildingInfo(id)!.shelters === null);
}
check('hotel shelters == 5 temporary (V3.410)', getBuildingInfo('hotel')!.shelters === 5);

// ── 5. Entertainment: only the seven real bonuses exist ──
const expectedEntertainment: Partial<Record<ThemeId, number>> = {
  sea: ENTERTAINMENT_SEA_BONUS,
  shop: ENTERTAINMENT_SHOP_OR_MARKET_BONUS,
  grand_market: ENTERTAINMENT_SHOP_OR_MARKET_BONUS,
  theater: ENTERTAINMENT_THEATER_BONUS,
  mosque: ENTERTAINMENT_MOSQUE_BONUS,
  cafe: ENTERTAINMENT_CAFE_BONUS,
  restaurant: ENTERTAINMENT_RESTAURANT_BONUS,
};
for (const id of expectedBuildable) {
  const info = getBuildingInfo(id)!;
  check(
    `${id}: entertainment == live bonus or null`,
    info.entertainment === (expectedEntertainment[id] ?? null),
    `card ${info.entertainment}`,
  );
}
check(
  'shop + grand_market share ONE bonus (no stacking)',
  getBuildingInfo('shop')!.entertainmentNote?.includes('لا يضاعف') === true &&
    getBuildingInfo('grand_market')!.entertainmentNote?.includes('لا يضاعف') === true,
);
check(
  'garden: no entertainment, no kingdom effect (honest absence)',
  getBuildingInfo('garden')!.entertainment === null &&
    getBuildingInfo('garden')!.kingdomEffects.length === 0,
);

// ── 6. Kingdom-wide effects carry live numbers ──
{
  const gm = getBuildingInfo('grand_market')!.kingdomEffects.join(' ');
  check(
    'grand_market: +10% bourse sell == GRAND_MARKET_SELL_BONUS',
    gm.includes(`+${Math.round(GRAND_MARKET_SELL_BONUS * 100)}%`),
    gm,
  );
  const to = getBuildingInfo('trade_office')!.kingdomEffects.join(' ');
  check(
    'trade_office: -5% bourse buy == TRADE_OFFICE_BUY_DISCOUNT',
    to.includes(`${Math.round(TRADE_OFFICE_BUY_DISCOUNT * 100)}%`),
    to,
  );
  const school = getBuildingInfo('school')!.kingdomEffects.join(' ');
  check(
    'school: reputation +50% == SCHOOL_REPUTATION_MULTIPLIER - 1',
    school.includes(`+${Math.round((SCHOOL_REPUTATION_MULTIPLIER - 1) * 100)}%`),
    school,
  );
  const clinic = getBuildingInfo('clinic')!.kingdomEffects.join(' ');
  check(
    'clinic: patients/month == CLINIC_PATIENTS_PER_MONTH',
    clinic.includes(String(CLINIC_PATIENTS_PER_MONTH)),
    clinic,
  );
  check(
    'clinic: medicine capacity == CLINIC_MEDICINE_CAPACITY',
    clinic.includes(String(CLINIC_MEDICINE_CAPACITY)),
    clinic,
  );
  check(
    'clinic: population loss halves from POPULATION_CHANGE_STEP',
    clinic.includes(String(POPULATION_CHANGE_STEP)) &&
      clinic.includes(String(Math.floor(POPULATION_CHANGE_STEP / 2))),
    clinic,
  );
}

// ── 7. Difference lines: confusable pairs name the look-alike ──
const diff = (id: ThemeId) => getBuildingInfo(id)!.difference ?? '';
const hasDiff = (id: ThemeId, ...names: string[]) =>
  names.every((n) => diff(id).includes(n));
check('shop diff names grand_market', hasDiff('shop', STRINGS.themes.grand_market.name));
check('shop diff names bakery', hasDiff('shop', STRINGS.themes.bakery.name));
check('grand_market diff names shop', hasDiff('grand_market', STRINGS.themes.shop.name));
check('grand_market diff names World Market explicitly', diff('grand_market').includes('السوق العالمي'));
check('bakery diff names shop', hasDiff('bakery', STRINGS.themes.shop.name));
check('trade_office diff names grand_market', hasDiff('trade_office', STRINGS.themes.grand_market.name));
check('clothing_shop diff names shop', hasDiff('clothing_shop', STRINGS.themes.shop.name));
check('wheat_farm diff names farm', hasDiff('wheat_farm', STRINGS.themes.farm.name));
check('farm diff names wheat_farm', hasDiff('farm', STRINGS.themes.wheat_farm.name));
check('cotton_farm diff names flax_farm', hasDiff('cotton_farm', STRINGS.themes.flax_farm.name));
check('flax_farm diff names cotton_farm', hasDiff('flax_farm', STRINGS.themes.cotton_farm.name));
check('blacksmith diff names carpenter + workshop', hasDiff('blacksmith', STRINGS.themes.carpenter.name, STRINGS.themes.workshop.name));
check('carpenter diff names blacksmith + workshop', hasDiff('carpenter', STRINGS.themes.blacksmith.name, STRINGS.themes.workshop.name));
check('workshop diff names blacksmith + carpenter', hasDiff('workshop', STRINGS.themes.blacksmith.name, STRINGS.themes.carpenter.name));
check('mill diff names bakery', hasDiff('mill', STRINGS.themes.bakery.name));
check('bakery diff names mill', hasDiff('bakery', STRINGS.themes.mill.name));
check('restaurant diff names cafe', hasDiff('restaurant', STRINGS.themes.cafe.name));
check('cafe diff names restaurant', hasDiff('cafe', STRINGS.themes.restaurant.name));
check('house diff names hotel', hasDiff('house', STRINGS.themes.hotel.name));
check('hotel diff names house', hasDiff('hotel', STRINGS.themes.house.name));
check('mosque diff names theater', hasDiff('mosque', STRINGS.themes.theater.name));
check('theater diff names mosque', hasDiff('theater', STRINGS.themes.mosque.name));

// Difference lines carry the LIVE numbers (they are templated, not typed).
check(
  'shop diff carries live costs (60 vs 260)',
  diff('shop').includes(String(THEMES.shop.cost)) &&
    diff('shop').includes(String(THEMES.grand_market.cost)),
  diff('shop'),
);
check(
  'grand_market diff carries live sell bonus',
  diff('grand_market').includes(`+${Math.round(GRAND_MARKET_SELL_BONUS * 100)}%`),
  diff('grand_market'),
);
check(
  'trade_office diff carries live buy discount',
  diff('trade_office').includes(`${Math.round(TRADE_OFFICE_BUY_DISCOUNT * 100)}%`),
  diff('trade_office'),
);
check(
  'cotton/flax diff carries live cycles (90 vs 75)',
  diff('cotton_farm').includes(String(THEMES.cotton_farm.cycleSeconds)) &&
    diff('cotton_farm').includes(String(THEMES.flax_farm.cycleSeconds)),
  diff('cotton_farm'),
);

// ── 8. Four trade surfaces disambiguated from each other ──
// shop / grand_market / trade_office cards must each distinguish
// themselves from the other three: the other building, the World
// Market panel, and the bourse panel — one plain sentence each.
for (const id of ['shop', 'grand_market', 'trade_office'] as const) {
  const d = diff(id);
  check(`${id} diff names السوق العالمي`, d.includes('السوق العالمي'), d);
  check(`${id} diff names البورصة`, d.includes('البورصة'), d);
}
// The World Market panel header itself: one plain explainer string in
// STRINGS, rendered by MarketOverlay (wiring checked by source read).
check(
  'STRINGS.worldMarketExplainer names سوق المدينة + البورصة + trade between kingdoms',
  STRINGS.worldMarketExplainer.includes('سوق المدينة') &&
    STRINGS.worldMarketExplainer.includes('البورصة') &&
    STRINGS.worldMarketExplainer.includes('ممالك'),
  STRINGS.worldMarketExplainer ?? '(missing)',
);
{
  // Source-wiring: read via new URL(..., import.meta.url) — the same
  // pattern bank-test/construction-test use (import.meta.dir is bun-only
  // and fails tsc).
  const overlaySrc = readFileSync(
    new URL('../src/components/MarketOverlay.tsx', import.meta.url),
    'utf8',
  );
  check(
    'MarketOverlay renders STRINGS.worldMarketExplainer',
    overlaySrc.includes('worldMarketExplainer'),
  );
  const dockSrc = readFileSync(
    new URL('../src/components/BuildDock.tsx', import.meta.url),
    'utf8',
  );
  check('BuildDock renders a per-theme info (?) button', dockSrc.includes('onOpenInfo'));
  check(
    'BuildDock info button never selects a theme (no onSelectTheme in its handler)',
    !/onOpenInfo[^;]*onSelectTheme/.test(dockSrc),
  );
  const cardUrl = new URL('../src/components/BuildingInfoCard.tsx', import.meta.url);
  check('BuildingInfoCard.tsx exists', existsSync(cardUrl));
  const cardSrc = existsSync(cardUrl) ? readFileSync(cardUrl, 'utf8') : '';
  check(
    'BuildingInfoCard reads numbers from getBuildingInfo (no hardcoded cost)',
    cardSrc.includes('getBuildingInfo'),
  );
}

console.log(`\n==== BUILDING-INFO-CARDS RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('Failed:', failures.join(' | '));
process.exit(fail > 0 ? 1 : 0);
