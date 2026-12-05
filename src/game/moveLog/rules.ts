// Move Log L1 — Rule Registry v1, authored data (design §1.3, §2.5).
//
// Authored by the Log Team from the approved design documents and the
// game's declared constants — NOT copied from reducer behaviour. Where
// the engine and this registry disagree, the disagreement is a finding
// (D-L1), never something this file silently absorbs.
//
// Families in v1: build · market · wages. Every other action family of
// §1.3 enters by the same authoring path in later registry versions;
// an action type with no rule here classifies UNKNOWN (reason: no-rule),
// which is the designed behaviour, not a gap to paper over.

import type { RegistryData } from './ruleRegistry';

/**
 * Declared build-price anchors in silver (= THEMES[theme].cost gold x 100,
 * read from src/game/constants.ts THEMES at authoring time). The live
 * price law (B22, src/game/pricing.ts derivedBuildCost) moves the price
 * within PRICE_BANDS.level1 [0.8, 1.25] of the anchor and rounds to whole
 * gold — the band the place_theme rule enforces on any declared price.
 */
const BUILD_ANCHOR_SILVER: Record<string, number> = {
  wheat_farm: 3000, farm: 3000, orchard: 5500, pasture: 4500, sea: 4000,
  well: 2000, bakery: 7000, mill: 6000, restaurant: 12000, cafe: 9000,
  cotton_farm: 3500, flax_farm: 3500, weaver: 5500, clothing_factory: 11000,
  tannery: 8000, shoe_workshop: 11000, blacksmith: 13000, carpenter: 9000,
  clothing_shop: 6500, forest: 2000, quarry: 5000, iron_mine: 11000,
  copper_mine: 13000, gold_mine: 22000, gem_mine: 30000, oil_well: 18000,
  house: 2500, warehouse_bldg: 8000, workshop: 16000, jeweler: 20000,
  shop: 6000, grand_market: 26000, trade_office: 15000, hotel: 12000,
  mosque: 25000, theater: 20000, garden: 6000, clinic: 14000,
  school: 18000, cemetery: 12000,
};

export const REGISTRY_V1: RegistryData = {
  registryVersion: 1,
  tables: {
    buildAnchorSilver: BUILD_ANCHOR_SILVER,
  },
  rules: [
    {
      ruleId: 'build.place_theme',
      ruleVersion: 1,
      actionType: 'PLACE_THEME',
      family: 'build',
      source:
        'Design §1.3 build family + owner example (a 20-gold building: paid 20, deducted 20 = expected; paid 40 = unexpected). ' +
        'Price law: pricing.ts derivedBuildCost = round(THEMES[theme].cost x material index), index clamped to PRICE_BANDS.level1 [0.8, 1.25] (constants.ts). ' +
        'Funding order treasury -> palace valve -> istisna (DECISIONS/board queue #2): v1 measures the treasury+palace group; the istisna debt leg is an L2 capture refinement, declared here.',
      checks: [
        {
          kind: 'actionFieldAnchored',
          id: 'price within B22 band of anchor',
          field: 'priceSilver',
          table: 'buildAnchorSilver',
          keyField: 'themeId',
          loMilli: 800,
          hiMilli: 1250,
          wholeUnits: 100,
        },
        {
          kind: 'purseGroupDelta',
          id: 'deduct == price',
          purses: ['treasury', 'palace'],
          amount: { kind: 'actionNumber', field: 'priceSilver', negate: true },
        },
        {
          kind: 'countDelta',
          id: 'building appears',
          count: 'builtCount',
          amount: { kind: 'const', value: 1 },
        },
        {
          kind: 'allOtherPursesUnchanged',
          id: 'no other purse moves',
          except: ['treasury', 'palace'],
        },
      ],
      access: {
        accessPath: ['Build button (bottom bar)', 'Choose the theme', 'Click the owned cell'],
        entryPoints: [{ code: 'ui.build_menu', name: 'قائمة البناء' }],
        does: 'Builds a building at its declared price on an owned cell',
        affects: ['treasury/palace -= price', 'cube.theme = themeId', 'builtCount += 1'],
      },
    },
    {
      ruleId: 'build.demolish_theme',
      ruleVersion: 1,
      actionType: 'DEMOLISH_THEME',
      family: 'build',
      source:
        'Design §1.3 build family. Declared law read from the DEMOLISH_THEME case in gameState.ts: demolition removes the theme and moves NO money — there is no refund path in the declared law; any purse movement on a demolition is a deviation.',
      checks: [
        {
          kind: 'countDelta',
          id: 'building removed',
          count: 'builtCount',
          amount: { kind: 'const', value: -1 },
        },
        {
          kind: 'allOtherPursesUnchanged',
          id: 'demolition moves no money',
          except: [],
        },
      ],
      access: {
        accessPath: ['Click a standing building', 'Demolish action in the inspector'],
        entryPoints: [{ code: 'ui.inspector', name: 'المفتش' }],
        does: 'Removes a standing theme from its cube; refunds nothing',
        affects: ['builtCount -= 1', 'cube.theme = null'],
      },
    },
    {
      ruleId: 'market.trade_resource',
      ruleVersion: 1,
      actionType: 'TRADE_RESOURCE',
      family: 'market',
      source:
        'Design §1.3 market family: B22 price law + spot settlement. The declared equation of v1 is the settlement itself: the money that moves equals quantity x the execution price declared at dispatch, from/to the treasury only. The price-band legality of the execution price (vs the resource anchor) is a declared remainder for registry v2 — it needs the bourse basket in the measured state.',
      checks: [
        {
          kind: 'purseDelta',
          id: 'buy settles at declared price',
          purse: 'treasury',
          amount: { kind: 'actionProduct', fields: ['quantity', 'unitPriceSilver'], negate: true },
          when: { field: 'side', equals: 'buy' },
        },
        {
          kind: 'purseDelta',
          id: 'sell settles at declared price',
          purse: 'treasury',
          amount: { kind: 'actionProduct', fields: ['quantity', 'unitPriceSilver'] },
          when: { field: 'side', equals: 'sell' },
        },
        {
          kind: 'allOtherPursesUnchanged',
          id: 'trade touches treasury only',
          except: ['treasury'],
        },
      ],
      access: {
        accessPath: ['Market/Bourse panel', 'Choose resource and side', 'Confirm quantity'],
        entryPoints: [{ code: 'ui.bourse', name: 'البورصة' }],
        does: 'Buys or sells a resource at the declared execution price, settled on the spot',
        affects: ['treasury -/+ quantity x unitPriceSilver'],
      },
    },
    {
      ruleId: 'wages.set_minimum_wage',
      ruleVersion: 1,
      actionType: 'SET_MINIMUM_WAGE',
      family: 'wages',
      source:
        'Design §1.3 wages family. A wage-floor decree is a policy act: by the declared law it moves no money by itself (money moves at settlement, under wages.monthly_settlement). Any purse movement on the decree itself is a deviation. Decree amount bounds (floor 12 at the current scale, MINIMUM_WAGE_DECREE_MAX) are a declared remainder for registry v2.',
      checks: [
        {
          kind: 'allOtherPursesUnchanged',
          id: 'a decree moves no money',
          except: [],
        },
      ],
      access: {
        accessPath: ['Palace offices', 'Wages decree', 'Set the amount'],
        entryPoints: [{ code: 'ui.palace_offices', name: 'مكاتب القصر' }],
        does: 'Sets the royal minimum-wage floor for future settlements',
        affects: ['minimumWageGold = amount (policy only, no money moves)'],
      },
    },
    {
      ruleId: 'wages.monthly_settlement',
      ruleVersion: 1,
      actionType: 'MONTHLY_WAGE_SETTLEMENT',
      family: 'wages',
      source:
        'Design §1.3 wages family (monthly settlement events): total paid == total due, paid from the treasury to the citizens purse, value conserved exactly in silver (the gold-fix meter law, D-L3). Arrears are never re-priced (م4 condition C1) — a settlement whose amount re-prices old arrears deviates from the declared totalDueSilver it carries. Per-purse funding splits (treasury/palace valve) are an L2 capture refinement, declared here.',
      checks: [
        {
          kind: 'purseDelta',
          id: 'treasury pays the due',
          purse: 'treasury',
          amount: { kind: 'actionNumber', field: 'totalDueSilver', negate: true },
        },
        {
          kind: 'purseDelta',
          id: 'citizens receive the due',
          purse: 'citizens',
          amount: { kind: 'actionNumber', field: 'totalDueSilver' },
        },
        {
          kind: 'conservation',
          id: 'settlement conserves silver',
        },
      ],
      access: {
        accessPath: ['(system) month boundary', 'Monthly processor', 'Wage settlement step'],
        entryPoints: [{ code: 'engine.monthly_processor', name: 'المعالج الشهري' }],
        does: 'Pays the month\u2019s declared wage dues from the treasury to the citizens',
        affects: ['treasury -= totalDueSilver', 'citizens += totalDueSilver'],
      },
    },
  ],
};
