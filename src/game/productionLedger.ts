/**
 * V3.80 candidate — productionLedger: ChatGPT's draft, audited against
 * the live repo (V3.78 + V3.79 capacity work in flight) and merged
 * only where it adds value. V3.96: wired as the one inventory
 * authority (inventoryAuthority.ts reconciles every operational
 * position into this ledger on genesis/reducer/hydrate/save/absence).
 *
 * KEPT from the draft (hardened): batch provenance with direct
 * parents only, owner/location/CUSTODY on every batch, idempotent
 * movements, recipe-as-data with alternatives/byproducts/tools,
 * declared environmental input + loss so mass balances, opening
 * stock gated to genesis/migration/import.
 *
 * FIXED draft flaws: tests must reassign the immutable ledger;
 * germination derives from the actual seed batch quality (no
 * external qualityYieldPermille free multiplier, factors capped at
 * 1000 permille); output quality never exceeds seed quality; a sale
 * settles money atomically in milli-silver (buyer pays, seller
 * receives, total conserved) and emits exactly one bourse trade —
 * internal transfers emit none; planning reserves batches across
 * input groups so one unit cannot be planned twice; consumption
 * requires custody match; tools wear instead of being consumed or
 * immortal; the wheat<->seeds regenerative loop is allowed when its
 * mass gain is < 1 (the draft's blanket cycle ban killed it);
 * save/restore validates conservation and rejects invented stock.
 *
 * REJECTED: draft resource names/masses (wheat_seed 100 g, wheat
 * 1000 g, hoe) and its 2-seed recipe — project goods/masses from
 * GOOD_PHYSICAL and the calibrated V3.76 chain (1 seed + 1 water ->
 * 3 wheat + 1 straw; seed return via broker selection 1 wheat ->
 * 2 seeds) stay authoritative. Straw/bran/fertilizer/manure masses
 * below are declared calibration, not owner decisions.
 */
import { GOOD_PHYSICAL, type StorageGood } from './storageDistribution';

export type ResourceId = string;
export type BatchId = string;
export type OwnerId = string;
export type LocationId = string;
export type CustodyId = string;

export interface ResourceDefinition {
  id: ResourceId;
  nameAr: string;
  /** Grams per unit — always grams, never kg (V3.81 unit law). */
  massGramsPerUnit: number;
  /** Millilitres per unit — always ml, never litres. */
  volumeMlPerUnit: number;
  minQualityPermille?: number;
}

function fromPhysical(id: StorageGood, minQualityPermille?: number): ResourceDefinition {
  const p = GOOD_PHYSICAL[id];
  return {
    id, nameAr: p.nameAr, massGramsPerUnit: p.weightGrams,
    volumeMlPerUnit: p.volumeMl, minQualityPermille,
  };
}

export const PRODUCTION_RESOURCES: Readonly<Record<ResourceId, ResourceDefinition>> = {
  // Seed quality is a multiplicative gate (Gemini V3.81): a damaged
  // seed may be planted but yields almost nothing however excellent
  // tools/fertilizer/water/soil are (~4.79% of a good crop at
  // 43 permille); zero-quality seed and zero seeds give zero crop.
  seeds: fromPhysical('seeds', 1),
  wheat: fromPhysical('wheat'),
  flour: fromPhysical('flour'),
  bread: fromPhysical('bread'),
  water: fromPhysical('water'),
  tools: fromPhysical('tools', 100),
  cotton: fromPhysical('cotton'),
  cloth: fromPhysical('cloth'),
  clothes: fromPhysical('clothes'),
  hide: fromPhysical('hide'),
  leather: fromPhysical('leather'),
  shoes: fromPhysical('shoes'),
  wood: fromPhysical('wood'),
  iron: fromPhysical('iron'),
  // Declared calibration for chain goods not yet in GOOD_PHYSICAL.
  fish: fromPhysical('fish'),
  stone: fromPhysical('stone'),
  flax: fromPhysical('flax'),
  crops: fromPhysical('crops'),
  lamb: fromPhysical('lamb'),
  // V3.96 one-authority: every warehouse/store good has a definition,
  // so no operational unit is ever dropped for lacking a ledger name.
  fruit: fromPhysical('fruit'),
  dates: fromPhysical('dates'),
  honey: fromPhysical('honey'),
  tea: fromPhysical('tea'),
  wool: fromPhysical('wool'),
  brick: fromPhysical('brick'),
  glass: fromPhysical('glass'),
  coal: fromPhysical('coal'),
  steel: fromPhysical('steel'),
  rubber: fromPhysical('rubber'),
  gears: fromPhysical('gears'),
  beef: fromPhysical('beef'),
  copper: fromPhysical('copper'),
  goldOre: fromPhysical('goldOre'),
  gem: fromPhysical('gem'),
  jewelry: fromPhysical('jewelry'),
  oil: fromPhysical('oil'),
  meal: fromPhysical('meal'),
  drink: fromPhysical('drink'),
  straw: { id: 'straw', nameAr: 'قش', massGramsPerUnit: 200, volumeMlPerUnit: 800 },
  bran: { id: 'bran', nameAr: 'نخالة', massGramsPerUnit: 150, volumeMlPerUnit: 300 },
  fertilizer: { id: 'fertilizer', nameAr: 'سماد', massGramsPerUnit: 500, volumeMlPerUnit: 600 },
  manure: { id: 'manure', nameAr: 'روث/سماد عضوي', massGramsPerUnit: 600, volumeMlPerUnit: 700 },
  // V3.92 material chains: manufactured goods + declared byproducts.
  // Ledger resources (mass/volume truth) — promoting any of them to a
  // warehouse ResourceKey stays its own version, never a half-good.
  cottonseed: { id: 'cottonseed', nameAr: 'بذور قطن', massGramsPerUnit: 25, volumeMlPerUnit: 35 },
  flaxseed: { id: 'flaxseed', nameAr: 'بذور كتان', massGramsPerUnit: 25, volumeMlPerUnit: 35 },
  rags: { id: 'rags', nameAr: 'قصاصات قماش', massGramsPerUnit: 200, volumeMlPerUnit: 600 },
  leatherScraps: { id: 'leatherScraps', nameAr: 'قصاصات جلد', massGramsPerUnit: 300, volumeMlPerUnit: 500 },
  ironOre: { id: 'ironOre', nameAr: 'خام حديد', massGramsPerUnit: 2500, volumeMlPerUnit: 900 },
  ironScrap: { id: 'ironScrap', nameAr: 'خردة حديد', massGramsPerUnit: 1000, volumeMlPerUnit: 400 },
  slag: { id: 'slag', nameAr: 'خبث صهر', massGramsPerUnit: 1000, volumeMlPerUnit: 700 },
  charcoal: { id: 'charcoal', nameAr: 'فحم نباتي', massGramsPerUnit: 500, volumeMlPerUnit: 1200 },
  ash: { id: 'ash', nameAr: 'رماد', massGramsPerUnit: 500, volumeMlPerUnit: 800 },
  smokedFish: { id: 'smokedFish', nameAr: 'سمك مدخّن', massGramsPerUnit: 350, volumeMlPerUnit: 450 },
  fishOil: { id: 'fishOil', nameAr: 'زيت سمك', massGramsPerUnit: 200, volumeMlPerUnit: 220 },
  planks: { id: 'planks', nameAr: 'ألواح خشب', massGramsPerUnit: 1000, volumeMlPerUnit: 1600 },
  woodChips: { id: 'woodChips', nameAr: 'نشارة/رقائق خشب', massGramsPerUnit: 400, volumeMlPerUnit: 900 },
  cutStone: { id: 'cutStone', nameAr: 'حجر مقطوع', massGramsPerUnit: 2500, volumeMlPerUnit: 1000 },
  gravel: { id: 'gravel', nameAr: 'حصى/ركام', massGramsPerUnit: 1000, volumeMlPerUnit: 650 },
};

export interface RecipeInputGroup {
  /** One alternative is selected whole; alternatives are never mixed. */
  alternatives: Array<{ resource: ResourceId; amount: number }>;
  required: boolean;
  /** Optional groups: yield bonus (permille) granted ONLY if consumed. */
  optionalBonusPermille?: number;
}

export interface RecipeDefinition {
  id: string;
  nameAr: string;
  version: number;
  inputs: RecipeInputGroup[];
  outputs: Array<{ resource: ResourceId; amount: number; role: 'main' | 'byproduct' }>;
  tools: Array<{ resource: ResourceId; amount: number; wearPermille: number }>;
  workersRequired: number;
  cycleSeconds: number;
  allowedSeasons?: string[];
  minSoilFertility: number; // 0..100, project soil scale
  soilFertilityCost: number;
  /** Declared matter from the environment (sun/CO2/soil growth). */
  environmentalInputGrams: number;
  baseYieldPermille: number; // <= 1000: no free multiplier
  /** Inputs whose batch quality drives germination/output quality. */
  qualityInputResources?: ResourceId[];
}

/** Project-calibrated wheat chain as data (V3.76 numbers, not the draft's). */
export const PRODUCTION_RECIPES: readonly RecipeDefinition[] = [
  {
    id: 'seed_selection', nameAr: 'انتقاء البذور من القمح', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'wheat', amount: 1 }] }],
    outputs: [
      { resource: 'seeds', amount: 2, role: 'main' },
      { resource: 'bran', amount: 0.3, role: 'byproduct' },
    ],
    tools: [], workersRequired: 1, cycleSeconds: 60,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 1000, qualityInputResources: ['wheat'],
  },
  {
    id: 'sow_wheat', nameAr: 'زراعة القمح وحصاده', version: 1,
    inputs: [
      { required: true, alternatives: [{ resource: 'seeds', amount: 1 }] },
      { required: true, alternatives: [{ resource: 'water', amount: 1 }] },
      {
        required: false, optionalBonusPermille: 100,
        alternatives: [
          { resource: 'fertilizer', amount: 1 },
          { resource: 'manure', amount: 1 },
        ],
      },
    ],
    outputs: [
      { resource: 'wheat', amount: 3, role: 'main' },
      { resource: 'straw', amount: 1, role: 'byproduct' },
    ],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 50 }],
    workersRequired: 2, cycleSeconds: 90,
    allowedSeasons: ['spring', 'winter'],
    minSoilFertility: 10, soilFertilityCost: 6,
    // 1 seed (25 g) + 1 water (1000 g) + declared growth 1000 g
    // >= 3 wheat (1500 g) + 1 straw (200 g); remainder is loss.
    environmentalInputGrams: 1000,
    baseYieldPermille: 1000, qualityInputResources: ['seeds'],
  },
  {
    id: 'mill_wheat', nameAr: 'طحن القمح', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'wheat', amount: 2 }] }],
    outputs: [
      { resource: 'flour', amount: 1.7, role: 'main' },
      { resource: 'bran', amount: 0.3, role: 'byproduct' },
    ],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 30 }],
    workersRequired: 1, cycleSeconds: 60,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 1000, qualityInputResources: ['wheat'],
  },
  {
    id: 'bake_bread', nameAr: 'خبز العيش', version: 1,
    inputs: [
      { required: true, alternatives: [{ resource: 'flour', amount: 1 }] },
      { required: true, alternatives: [{ resource: 'water', amount: 1 }] },
      {
        required: false, optionalBonusPermille: 0,
        alternatives: [
          { resource: 'straw', amount: 1 },
          { resource: 'wood', amount: 1 },
        ],
      },
    ],
    outputs: [{ resource: 'bread', amount: 2, role: 'main' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 10 }],
    workersRequired: 1, cycleSeconds: 60,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 1000, qualityInputResources: ['flour'],
  },
  // ── V3.92 material chains (data): alternatives never mixed,
  // byproducts declared, loss = baseYield<1000 + mass remainder,
  // quality driven by the named input batches. Every chain stands
  // alone: fish/wood/stone manufacture without the others.
  { id: 'grow_cotton', nameAr: 'زراعة القطن وحصاده', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'cottonseed', amount: 2 }] },
      { required: true, alternatives: [{ resource: 'water', amount: 1 }] },
      { required: false, optionalBonusPermille: 100, alternatives: [{ resource: 'manure', amount: 1 }, { resource: 'fertilizer', amount: 1 }] }],
    outputs: [{ resource: 'cotton', amount: 6, role: 'main' }, { resource: 'cottonseed', amount: 3, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 40 }], workersRequired: 2, cycleSeconds: 120,
    allowedSeasons: ['spring', 'summer'], minSoilFertility: 10, soilFertilityCost: 5,
    environmentalInputGrams: 800, baseYieldPermille: 900, qualityInputResources: ['cottonseed'] },
  { id: 'grow_flax', nameAr: 'زراعة الكتان وحصاده', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'flaxseed', amount: 2 }] },
      { required: true, alternatives: [{ resource: 'water', amount: 1 }] }],
    outputs: [{ resource: 'flax', amount: 6, role: 'main' }, { resource: 'flaxseed', amount: 3, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 40 }], workersRequired: 2, cycleSeconds: 100,
    allowedSeasons: ['spring', 'winter'], minSoilFertility: 10, soilFertilityCost: 4,
    environmentalInputGrams: 800, baseYieldPermille: 900, qualityInputResources: ['flaxseed'] },
  { id: 'weave_cloth', nameAr: 'نسج القماش', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'cotton', amount: 2 }, { resource: 'flax', amount: 2 }] }],
    outputs: [{ resource: 'cloth', amount: 1, role: 'main' }, { resource: 'rags', amount: 0.2, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 20 }], workersRequired: 1, cycleSeconds: 90,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 950, qualityInputResources: ['cotton', 'flax'] },
  { id: 'sew_clothes', nameAr: 'خياطة الملابس', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'cloth', amount: 2 }] },
      { required: false, optionalBonusPermille: 50, alternatives: [{ resource: 'leatherScraps', amount: 0.5 }, { resource: 'rags', amount: 0.5 }] }],
    outputs: [{ resource: 'clothes', amount: 1, role: 'main' }, { resource: 'rags', amount: 0.5, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 15 }], workersRequired: 1, cycleSeconds: 90,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 960, qualityInputResources: ['cloth'] },
  { id: 'raise_livestock', nameAr: 'تربية وذبح (لحم وجلد خام)', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'crops', amount: 2 }, { resource: 'bran', amount: 4 }] },
      { required: true, alternatives: [{ resource: 'water', amount: 1 }] }],
    outputs: [{ resource: 'lamb', amount: 1, role: 'main' }, { resource: 'hide', amount: 1, role: 'byproduct' }, { resource: 'manure', amount: 1, role: 'byproduct' }],
    tools: [], workersRequired: 1, cycleSeconds: 180,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 1500,
    baseYieldPermille: 920, qualityInputResources: ['crops', 'bran'] },
  { id: 'tan_leather', nameAr: 'دباغة الجلد', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'hide', amount: 0.9 }] },
      { required: true, alternatives: [{ resource: 'water', amount: 0.5 }] },
      { required: false, optionalBonusPermille: 50, alternatives: [{ resource: 'woodChips', amount: 1 }, { resource: 'straw', amount: 1 }] }],
    outputs: [{ resource: 'leather', amount: 1, role: 'main' }, { resource: 'leatherScraps', amount: 0.3, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 25 }], workersRequired: 1, cycleSeconds: 120,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 920, qualityInputResources: ['hide'] },
  { id: 'make_shoes', nameAr: 'صناعة الأحذية', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'leather', amount: 0.9 }, { resource: 'cloth', amount: 1.8 }] }],
    outputs: [{ resource: 'shoes', amount: 0.8, role: 'main' }, { resource: 'leatherScraps', amount: 0.2, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 20 }], workersRequired: 1, cycleSeconds: 90,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 950, qualityInputResources: ['leather', 'cloth'] },
  { id: 'mine_iron_ore', nameAr: 'استخراج خام الحديد', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'water', amount: 0.5 }] }],
    outputs: [{ resource: 'ironOre', amount: 2, role: 'main' }, { resource: 'gravel', amount: 1, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 80 }], workersRequired: 2, cycleSeconds: 150,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 6000,
    baseYieldPermille: 950, qualityInputResources: ['water'] },
  { id: 'smelt_iron', nameAr: 'صهر الحديد', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'ironOre', amount: 1.9 }, { resource: 'ironScrap', amount: 3 }] },
      { required: true, alternatives: [{ resource: 'charcoal', amount: 1 }, { resource: 'wood', amount: 1 }] }],
    outputs: [{ resource: 'iron', amount: 1, role: 'main' }, { resource: 'slag', amount: 0.4, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 60 }], workersRequired: 2, cycleSeconds: 150,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 900, qualityInputResources: ['ironOre', 'ironScrap'] },
  { id: 'forge_tools', nameAr: 'حدادة الأدوات', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'iron', amount: 0.9 }] },
      { required: false, optionalBonusPermille: 50, alternatives: [{ resource: 'wood', amount: 0.2 }, { resource: 'planks', amount: 0.4 }] }],
    outputs: [{ resource: 'tools', amount: 2, role: 'main' }, { resource: 'ironScrap', amount: 1, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 50 }], workersRequired: 1, cycleSeconds: 120,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 940, qualityInputResources: ['iron'] },
  { id: 'carpenter_tools', nameAr: 'نجارة الأدوات الخشبية', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'wood', amount: 0.95 }, { resource: 'planks', amount: 1.4 }] }],
    outputs: [{ resource: 'tools', amount: 1.5, role: 'main' }, { resource: 'woodChips', amount: 0.5, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 40 }], workersRequired: 1, cycleSeconds: 100,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 950, qualityInputResources: ['wood', 'planks'] },
  { id: 'catch_fish', nameAr: 'صيد السمك', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'crops', amount: 0.5 }, { resource: 'bran', amount: 1 }] }],
    outputs: [{ resource: 'fish', amount: 2, role: 'main' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 30 }], workersRequired: 1, cycleSeconds: 90,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 900,
    baseYieldPermille: 920, qualityInputResources: ['crops', 'bran'] },
  { id: 'smoke_fish', nameAr: 'تدخين السمك وحفظه', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'fish', amount: 1.8 }] },
      { required: true, alternatives: [{ resource: 'straw', amount: 1 }, { resource: 'woodChips', amount: 0.5 }, { resource: 'wood', amount: 0.2 }] }],
    outputs: [{ resource: 'smokedFish', amount: 1.5, role: 'main' }, { resource: 'fishOil', amount: 0.2, role: 'byproduct' }],
    tools: [], workersRequired: 1, cycleSeconds: 80,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 900, qualityInputResources: ['fish'] },
  { id: 'log_wood', nameAr: 'قطع الخشب', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'water', amount: 1 }] }],
    outputs: [{ resource: 'wood', amount: 1, role: 'main' }, { resource: 'woodChips', amount: 0.5, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 50 }], workersRequired: 1, cycleSeconds: 100,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 2500,
    baseYieldPermille: 950, qualityInputResources: ['water'] },
  { id: 'saw_planks', nameAr: 'نشر الألواح', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'wood', amount: 0.95 }] }],
    outputs: [{ resource: 'planks', amount: 1.5, role: 'main' }, { resource: 'woodChips', amount: 0.5, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 35 }], workersRequired: 1, cycleSeconds: 80,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 960, qualityInputResources: ['wood'] },
  { id: 'make_charcoal', nameAr: 'صناعة الفحم النباتي', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'wood', amount: 0.95 }, { resource: 'woodChips', amount: 3.8 }] }],
    outputs: [{ resource: 'charcoal', amount: 2, role: 'main' }, { resource: 'ash', amount: 0.2, role: 'byproduct' }],
    tools: [], workersRequired: 1, cycleSeconds: 120,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 900, qualityInputResources: ['wood', 'woodChips'] },
  { id: 'quarry_stone', nameAr: 'استخراج الحجر', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'water', amount: 0.5 }] }],
    outputs: [{ resource: 'stone', amount: 1, role: 'main' }, { resource: 'gravel', amount: 0.5, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 70 }], workersRequired: 2, cycleSeconds: 140,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 5500,
    baseYieldPermille: 960, qualityInputResources: ['water'] },
  { id: 'cut_stone', nameAr: 'قطع الحجر وتجهيزه للبناء', version: 1,
    inputs: [{ required: true, alternatives: [{ resource: 'stone', amount: 0.95 }] }],
    outputs: [{ resource: 'cutStone', amount: 1.5, role: 'main' }, { resource: 'gravel', amount: 1, role: 'byproduct' }],
    tools: [{ resource: 'tools', amount: 1, wearPermille: 45 }], workersRequired: 1, cycleSeconds: 100,
    minSoilFertility: 0, soilFertilityCost: 0, environmentalInputGrams: 0,
    baseYieldPermille: 970, qualityInputResources: ['stone'] },
];

export interface Batch {
  id: BatchId;
  resource: ResourceId;
  quantity: number;
  remaining: number;
  ownerId: OwnerId;
  locationId: LocationId;
  custodyId: CustodyId;
  qualityPermille: number;
  createdTick: number;
  /** Direct parents only — provenance storage stays proportional. */
  parentBatchIds: BatchId[];
  origin: 'opening_stock' | 'production' | 'transfer' | 'purchase' | 'merge';
  /** V3.92 source identity (Arabic): who/where this batch truly came
   * from (farm/weaver/tannery/mine + owner). Inherited through
   * split/merge/production — cloth/leather/cotton/iron never lose
   * their origin. Absent only on pre-V3.92 batches. */
  sourceAr?: string;
}

export type MovementKind = 'opening' | 'transfer' | 'sale' | 'consume' | 'produce' | 'spoil' | 'merge';

export interface BatchMovement {
  id: string;
  idempotencyKey: string;
  kind: MovementKind;
  batchId: BatchId;
  quantity: number;
  resource: ResourceId;
  fromLocation: LocationId | null;
  toLocation: LocationId | null;
  ownerBefore: OwnerId | null;
  ownerAfter: OwnerId;
  custodyBefore: CustodyId | null;
  custodyAfter: CustodyId;
  tick: number;
  referenceId: string;
  priceMilliSilver?: number;
}

/** Separate crop-quality factors (V3.81): seed is the multiplicative
 *  base/gate; tool/soil/water factors each cap at 1000 permille and
 *  derive from the actual batches consumed/used; fertilizer bonus is
 *  granted only by a real consumed input, scaled by its quality.
 *  Output quality never exceeds seed quality. */
export interface QualityFactors {
  seedPermille: number;
  toolPermille: number;
  fertilizerBonusPermille: number;
  soilPermille: number;
  waterPermille: number;
  seasonPermille: number;
  labourPermille: number;
}

export interface ProductionRun {
  id: string;
  recipeId: string;
  tick: number;
  consumedBatchIds: BatchId[];
  outputBatchIds: BatchId[];
  yieldPermille: number;
  germinationPermille: number;
  qualityFactors: QualityFactors;
  materialInputGrams: number;
  outputGrams: number;
  lossGrams: number;
}

/** A reservation holds part of a batch: reserved quantity is never
 *  consumed, transferred, sold, spoiled or merged until released. */
export interface BatchReservation {
  id: string;
  batchId: BatchId;
  quantity: number;
  ownerId: OwnerId;
  custodyId: CustodyId;
  tick: number;
  referenceId: string;
}

export interface ProductionLedger {
  batches: Record<BatchId, Batch>;
  movements: BatchMovement[];
  movementKeys: Record<string, true>;
  runs: Record<string, ProductionRun>;
  reservations: Record<string, BatchReservation>;
  nextBatchNumber: number;
  nextMovementNumber: number;
}

export interface ProductionContext {
  tick: number;
  locationId: LocationId;
  ownerId: OwnerId;
  custodyId: CustodyId;
  season: string;
  soilFertility: number; // 0..100
  availableWorkers: number;
  /** Derived from soil/season/labour systems; each 0..1000, never above. */
  soilYieldPermille: number;
  seasonYieldPermille: number;
  labourYieldPermille: number;
  /** V3.92: source identity stamped on output batches. */
  sourceAr?: string;
}

export interface ProductionError {
  code:
    | 'UNKNOWN_RESOURCE' | 'INVALID_RECIPE' | 'RECIPE_CYCLE' | 'NO_INPUT'
    | 'NO_WORKERS' | 'BAD_SEASON' | 'BAD_SOIL' | 'NO_TOOL'
    | 'MATERIAL_IMBALANCE' | 'DUPLICATE_RUN' | 'DUPLICATE_MOVEMENT'
    | 'INSUFFICIENT_BATCH' | 'INVALID_TRANSFER' | 'INSUFFICIENT_FUNDS'
    | 'INVALID_SAVE' | 'RESERVED' | 'INVALID_RESERVATION';
  message: string;
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: ProductionError };

const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const fail = <T = never>(code: ProductionError['code'], message: string): Result<T> =>
  ({ ok: false, error: { code, message } });
const round6 = (n: number) => Math.round(n * 1e6) / 1e6;
const isQty = (n: number) => Number.isFinite(n) && n > 0;

export function createProductionLedger(): ProductionLedger {
  return {
    batches: {}, movements: [], movementKeys: {}, runs: {}, reservations: {},
    nextBatchNumber: 1, nextMovementNumber: 1,
  };
}

const isName = (v: unknown): v is string => typeof v === 'string' && v.length > 0;

/** Quantity of a batch held by reservations (never consumable). */
export function reservedQuantity(ledger: ProductionLedger, batchId: BatchId): number {
  let total = 0;
  for (const r of Object.values(ledger.reservations ?? {})) {
    if (r && r.batchId === batchId && Number.isFinite(r.quantity)) total += r.quantity;
  }
  return round6(total);
}
/** Remaining minus reserved: what any operation may actually use. */
export function freeBatchQuantity(ledger: ProductionLedger, batchId: BatchId): number {
  const batch = ledger.batches[batchId];
  if (!batch) return 0;
  return round6(Math.max(0, batch.remaining - reservedQuantity(ledger, batchId)));
}

function cloneLedger(s: ProductionLedger): ProductionLedger {
  return {
    batches: Object.fromEntries(Object.entries(s.batches).map(([id, b]) =>
      [id, { ...b, parentBatchIds: [...b.parentBatchIds] }])),
    movements: s.movements.map(m => ({ ...m })),
    movementKeys: { ...s.movementKeys },
    runs: Object.fromEntries(Object.entries(s.runs).map(([id, r]) =>
      [id, {
        ...r, consumedBatchIds: [...r.consumedBatchIds], outputBatchIds: [...r.outputBatchIds],
        qualityFactors: r.qualityFactors ? { ...r.qualityFactors } : r.qualityFactors,
      }])),
    reservations: Object.fromEntries(Object.entries(s.reservations ?? {}).map(([id, r]) => [id, { ...r }])),
    nextBatchNumber: s.nextBatchNumber,
    nextMovementNumber: s.nextMovementNumber,
  };
}

function addMovement(ledger: ProductionLedger, m: Omit<BatchMovement, 'id'>): Result<BatchMovement> {
  if (ledger.movementKeys[m.idempotencyKey])
    return fail('DUPLICATE_MOVEMENT', `Duplicate movement key: ${m.idempotencyKey}`);
  const complete: BatchMovement = { ...m, id: `movement-${ledger.nextMovementNumber++}` };
  ledger.movementKeys[complete.idempotencyKey] = true;
  ledger.movements.push(complete);
  return ok(complete);
}

/** Opening stock: genesis, migration or recorded import ONLY. */
export function addOpeningBatch(
  ledger: ProductionLedger,
  input: {
    resource: ResourceId; quantity: number; ownerId: OwnerId;
    locationId: LocationId; custodyId: CustodyId; qualityPermille: number;
    tick: number; reason: 'genesis' | 'migration' | 'import'; openingReference: string;
    sourceAr?: string;
  },
  resources: Readonly<Record<ResourceId, ResourceDefinition>> = PRODUCTION_RESOURCES,
): Result<{ ledger: ProductionLedger; batch: Batch }> {
  if (!input || typeof input !== 'object' || !resources[input.resource])
    return fail('UNKNOWN_RESOURCE', `Unknown resource: ${String(input?.resource)}`);
  if (!isQty(input.quantity) || round6(input.quantity) <= 0)
    return fail('INVALID_TRANSFER', 'Opening quantity must be positive');
  if (!Number.isInteger(input.qualityPermille) || input.qualityPermille < 0 || input.qualityPermille > 1000)
    return fail('INVALID_TRANSFER', 'Quality must be 0..1000 permille');
  if (!isName(input.ownerId) || !isName(input.locationId) || !isName(input.custodyId)
    || !isName(input.openingReference) || !Number.isFinite(input.tick)
    || !['genesis', 'migration', 'import'].includes(input.reason))
    return fail('INVALID_TRANSFER', 'Opening batch needs owner, location, custody, tick, declared reason and reference');
  const next = cloneLedger(ledger);
  const id = `batch-${next.nextBatchNumber++}`;
  const batch: Batch = {
    id, resource: input.resource, quantity: round6(input.quantity), remaining: round6(input.quantity),
    ownerId: input.ownerId, locationId: input.locationId, custodyId: input.custodyId,
    qualityPermille: input.qualityPermille, createdTick: input.tick,
    parentBatchIds: [], origin: 'opening_stock',
    ...(isName(input.sourceAr) ? { sourceAr: input.sourceAr } : {}),
  };
  next.batches[id] = batch;
  const mv = addMovement(next, {
    idempotencyKey: `opening:${input.reason}:${input.openingReference}`, kind: 'opening',
    batchId: id, quantity: batch.quantity, resource: input.resource,
    fromLocation: null, toLocation: input.locationId,
    ownerBefore: null, ownerAfter: input.ownerId,
    custodyBefore: null, custodyAfter: input.custodyId,
    tick: input.tick, referenceId: input.openingReference,
  });
  if (!mv.ok) return mv;
  return ok({ ledger: next, batch });
}

function splitBatch(
  next: ProductionLedger, source: Batch, quantity: number,
  to: { locationId: LocationId; custodyId: CustodyId; ownerId: OwnerId },
  tick: number, origin: Batch['origin'],
): Batch {
  const mutable = next.batches[source.id];
  mutable.remaining = round6(mutable.remaining - quantity);
  const id = `batch-${next.nextBatchNumber++}`;
  const batch: Batch = {
    id, resource: source.resource, quantity: round6(quantity), remaining: round6(quantity),
    ownerId: to.ownerId, locationId: to.locationId, custodyId: to.custodyId,
    qualityPermille: source.qualityPermille, createdTick: tick,
    parentBatchIds: [source.id], origin,
    ...(source.sourceAr ? { sourceAr: source.sourceAr } : {}),
  };
  next.batches[id] = batch;
  return batch;
}

/** Reserve part of a batch. Only its owner+custodian may reserve;
 *  reserved quantity is then untouchable until released. */
export function reserveBatch(
  ledger: ProductionLedger,
  input: {
    id: string; batchId: BatchId; quantity: number; ownerId: OwnerId;
    custodyId: CustodyId; tick: number; referenceId: string;
  },
): Result<{ ledger: ProductionLedger; reservation: BatchReservation }> {
  if (!input || typeof input !== 'object' || !isName(input.id) || !isName(input.referenceId)
    || !Number.isFinite(input.tick) || !isQty(input.quantity) || round6(input.quantity) <= 0)
    return fail('INVALID_RESERVATION', 'Reservation needs id, reference, tick and positive quantity');
  if ((ledger.reservations ?? {})[input.id])
    return fail('INVALID_RESERVATION', `Duplicate reservation id: ${input.id}`);
  const batch = ledger.batches[input.batchId];
  if (!batch) return fail('INSUFFICIENT_BATCH', 'Unknown batch to reserve');
  if (input.ownerId !== batch.ownerId || input.custodyId !== batch.custodyId)
    return fail('INVALID_RESERVATION', 'Only the batch owner+custodian may reserve it (owner/custody separation)');
  if (freeBatchQuantity(ledger, input.batchId) < round6(input.quantity) - 1e-9)
    return fail('RESERVED', 'Free quantity is less than the reservation (already reserved stock cannot be re-reserved)');
  const next = cloneLedger(ledger);
  const reservation: BatchReservation = {
    id: input.id, batchId: input.batchId, quantity: round6(input.quantity),
    ownerId: input.ownerId, custodyId: input.custodyId,
    tick: input.tick, referenceId: input.referenceId,
  };
  next.reservations[input.id] = reservation;
  return ok({ ledger: next, reservation });
}

export function releaseReservation(
  ledger: ProductionLedger, reservationId: string,
): Result<{ ledger: ProductionLedger }> {
  if (!isName(reservationId) || !(ledger.reservations ?? {})[reservationId])
    return fail('INVALID_RESERVATION', `Unknown reservation: ${String(reservationId)}`);
  const next = cloneLedger(ledger);
  delete next.reservations[reservationId];
  return ok({ ledger: next });
}

/**
 * Merge batches of one resource under one owner/location/custody.
 * Origin survives: the merged batch names every source as a direct
 * parent. Quality is the quantity-weighted floor — never above the
 * best input. Reserved portions cannot merge. Idempotent by key.
 */
export function mergeBatches(
  ledger: ProductionLedger,
  input: {
    sourceBatchIds: BatchId[]; actorOwnerId: OwnerId; actorCustodyId: CustodyId;
    tick: number; idempotencyKey: string; referenceId: string;
  },
): Result<{ ledger: ProductionLedger; batch: Batch }> {
  if (!input || typeof input !== 'object' || !isName(input.idempotencyKey)
    || !isName(input.referenceId) || !Number.isFinite(input.tick)
    || !Array.isArray(input.sourceBatchIds) || input.sourceBatchIds.length < 2
    || new Set(input.sourceBatchIds).size !== input.sourceBatchIds.length)
    return fail('INVALID_TRANSFER', 'Merge needs at least two distinct source batches, key, reference and tick');
  if (ledger.movementKeys[input.idempotencyKey])
    return fail('DUPLICATE_MOVEMENT', 'This merge has already been applied');
  const sources = input.sourceBatchIds.map(id => ledger.batches[id]);
  if (sources.some(b => !b)) return fail('INSUFFICIENT_BATCH', 'Unknown source batch in merge');
  const first = sources[0];
  for (const b of sources) {
    if (b.resource !== first.resource || b.ownerId !== first.ownerId
      || b.locationId !== first.locationId || b.custodyId !== first.custodyId)
      return fail('INVALID_TRANSFER', 'Merge requires one resource, owner, location and custody');
    if (b.remaining <= 1e-9) return fail('INSUFFICIENT_BATCH', 'Empty batch cannot merge');
    if (reservedQuantity(ledger, b.id) > 1e-9)
      return fail('RESERVED', 'Reserved batch cannot merge until released');
  }
  if (input.actorOwnerId !== first.ownerId || input.actorCustodyId !== first.custodyId)
    return fail('INVALID_TRANSFER', 'Only the owner+custodian may merge (owner/custody separation)');
  const totalQty = round6(sources.reduce((sum, b) => sum + b.remaining, 0));
  const quality = Math.floor(
    sources.reduce((sum, b) => sum + b.qualityPermille * b.remaining, 0) / totalQty);
  const next = cloneLedger(ledger);
  for (const b of sources) next.batches[b.id].remaining = 0;
  const id = `batch-${next.nextBatchNumber++}`;
  const batch: Batch = {
    id, resource: first.resource, quantity: totalQty, remaining: totalQty,
    ownerId: first.ownerId, locationId: first.locationId, custodyId: first.custodyId,
    qualityPermille: quality, createdTick: input.tick,
    parentBatchIds: [...input.sourceBatchIds], origin: 'merge',
    ...(first.sourceAr ? { sourceAr: first.sourceAr } : {}),
  };
  next.batches[id] = batch;
  const mv = addMovement(next, {
    idempotencyKey: input.idempotencyKey, kind: 'merge', batchId: id,
    quantity: totalQty, resource: first.resource,
    fromLocation: first.locationId, toLocation: first.locationId,
    ownerBefore: first.ownerId, ownerAfter: first.ownerId,
    custodyBefore: first.custodyId, custodyAfter: first.custodyId,
    tick: input.tick, referenceId: input.referenceId,
  });
  if (!mv.ok) return mv;
  return ok({ ledger: next, batch });
}

/** Same-owner movement: no price, no bourse trade, ownership cannot change. */
export function transferBatch(
  ledger: ProductionLedger,
  input: {
    sourceBatchId: BatchId; quantity: number; toLocationId: LocationId;
    toCustodyId: CustodyId; tick: number; idempotencyKey: string; referenceId: string;
    /** Mandatory actor (V3.81): must be the batch owner+custodian. */
    actorOwnerId: OwnerId; actorCustodyId: CustodyId;
  },
): Result<{ ledger: ProductionLedger; batch: Batch }> {
  if (!input || typeof input !== 'object' || !isName(input.idempotencyKey)
    || !isName(input.referenceId) || !isName(input.toLocationId) || !isName(input.toCustodyId)
    || !isName(input.actorOwnerId) || !isName(input.actorCustodyId) || !Number.isFinite(input.tick))
    return fail('INVALID_TRANSFER', 'Transfer needs declared actor owner/custody, destination, key, reference and tick');
  if (ledger.movementKeys[input.idempotencyKey])
    return fail('DUPLICATE_MOVEMENT', 'This transfer has already been applied');
  const source = ledger.batches[input.sourceBatchId];
  if (!source || !isQty(input.quantity) || round6(input.quantity) <= 0)
    return fail('INVALID_TRANSFER', 'Unknown source batch or invalid quantity');
  if (input.actorOwnerId !== source.ownerId || input.actorCustodyId !== source.custodyId)
    return fail('INVALID_TRANSFER', 'Only the owner+custodian may move the batch (owner/custody separation)');
  if (freeBatchQuantity(ledger, source.id) < round6(input.quantity) - 1e-9)
    return fail('RESERVED', 'Reserved quantity cannot be transferred; free quantity is less');
  const next = cloneLedger(ledger);
  const batch = splitBatch(next, source, round6(input.quantity),
    { locationId: input.toLocationId, custodyId: input.toCustodyId, ownerId: source.ownerId },
    input.tick, 'transfer');
  const mv = addMovement(next, {
    idempotencyKey: input.idempotencyKey, kind: 'transfer', batchId: batch.id,
    quantity: batch.quantity, resource: source.resource,
    fromLocation: source.locationId, toLocation: input.toLocationId,
    ownerBefore: source.ownerId, ownerAfter: source.ownerId,
    custodyBefore: source.custodyId, custodyAfter: input.toCustodyId,
    tick: input.tick, referenceId: input.referenceId,
  });
  if (!mv.ok) return mv;
  return ok({ ledger: next, batch });
}

export interface SettledTrade {
  resource: ResourceId; qty: number; priceMilliSilverPerUnit: number;
  totalMilliSilver: number; buyerId: OwnerId; sellerId: OwnerId;
  tick: number; referenceId: string;
}

/**
 * Cross-owner sale as ONE atomic unit: goods split + ownership +
 * money (milli-silver integers, total conserved) + exactly one
 * bourse trade record for the caller to feed the instant bourse.
 * Insufficient funds or a duplicate key moves nothing.
 */
export function settleSale(
  ledger: ProductionLedger,
  balancesMilliSilver: Readonly<Record<OwnerId, number>>,
  input: {
    sourceBatchId: BatchId; quantity: number; buyerId: OwnerId;
    toLocationId: LocationId; toCustodyId: CustodyId; tick: number;
    idempotencyKey: string; referenceId: string; priceMilliSilverPerUnit: number;
    /** Mandatory (V3.81): seller custody, and executor = seller only.
     *  Buyer execution needs explicit delegation/contract (later). */
    sellerCustodyId: CustodyId; executorId: OwnerId;
  },
): Result<{ ledger: ProductionLedger; batch: Batch; balances: Record<OwnerId, number>; trade: SettledTrade }> {
  if (!input || typeof input !== 'object' || !isName(input.idempotencyKey)
    || !isName(input.referenceId) || !isName(input.toLocationId) || !isName(input.toCustodyId)
    || !isName(input.sellerCustodyId) || !isName(input.executorId) || !Number.isFinite(input.tick)
    || !balancesMilliSilver || typeof balancesMilliSilver !== 'object')
    return fail('INVALID_TRANSFER', 'Sale needs declared executor, seller custody, destination, key, reference, tick and balances');
  if (ledger.movementKeys[input.idempotencyKey])
    return fail('DUPLICATE_MOVEMENT', 'This sale has already been settled');
  const source = ledger.batches[input.sourceBatchId];
  if (!source || !isQty(input.quantity) || round6(input.quantity) <= 0)
    return fail('INVALID_TRANSFER', 'Unknown source batch or invalid quantity');
  if (input.executorId !== source.ownerId)
    return fail('INVALID_TRANSFER', 'Only the seller (source owner) executes the sale; buyer execution needs explicit delegation/contract (later, not active)');
  if (input.sellerCustodyId !== source.custodyId)
    return fail('INVALID_TRANSFER', 'Seller custody does not hold this batch (owner/custody separation)');
  if (freeBatchQuantity(ledger, source.id) < round6(input.quantity) - 1e-9)
    return fail('RESERVED', 'Reserved quantity cannot be sold; free quantity is less');
  if (!isName(input.buyerId) || input.buyerId === source.ownerId)
    return fail('INVALID_TRANSFER', 'Sale requires a different buyer (same owner = internal transfer)');
  if (!Number.isSafeInteger(input.priceMilliSilverPerUnit) || input.priceMilliSilverPerUnit <= 0)
    return fail('INVALID_TRANSFER', 'Sale requires a positive integer milli-silver unit price');
  const total = Math.round(round6(input.quantity) * input.priceMilliSilverPerUnit);
  if (!Number.isSafeInteger(total) || total <= 0)
    return fail('INVALID_TRANSFER', 'Sale total rounds to zero milli-silver — free goods refused');
  const buyerBalance = balancesMilliSilver[input.buyerId];
  const sellerBalance = balancesMilliSilver[source.ownerId];
  if (!Number.isSafeInteger(buyerBalance) || !Number.isSafeInteger(sellerBalance))
    return fail('INSUFFICIENT_FUNDS', 'Buyer or seller has no declared milli-silver balance');
  if (buyerBalance < total) return fail('INSUFFICIENT_FUNDS', 'Buyer cannot pay; no goods move, no money is created');
  if (!Number.isSafeInteger(sellerBalance + total))
    return fail('INSUFFICIENT_FUNDS', 'Seller balance would overflow; nothing moves');
  const next = cloneLedger(ledger);
  const batch = splitBatch(next, source, round6(input.quantity),
    { locationId: input.toLocationId, custodyId: input.toCustodyId, ownerId: input.buyerId },
    input.tick, 'purchase');
  const mv = addMovement(next, {
    idempotencyKey: input.idempotencyKey, kind: 'sale', batchId: batch.id,
    quantity: batch.quantity, resource: source.resource,
    fromLocation: source.locationId, toLocation: input.toLocationId,
    ownerBefore: source.ownerId, ownerAfter: input.buyerId,
    custodyBefore: source.custodyId, custodyAfter: input.toCustodyId,
    tick: input.tick, referenceId: input.referenceId, priceMilliSilver: total,
  });
  if (!mv.ok) return mv;
  const balances = { ...balancesMilliSilver };
  balances[input.buyerId] = buyerBalance - total;
  balances[source.ownerId] = sellerBalance + total;
  return ok({
    ledger: next, batch, balances,
    trade: {
      resource: source.resource, qty: batch.quantity,
      priceMilliSilverPerUnit: input.priceMilliSilverPerUnit, totalMilliSilver: total,
      buyerId: input.buyerId, sellerId: source.ownerId,
      tick: input.tick, referenceId: input.referenceId,
    },
  });
}

/** Declared spoilage/loss: deducted and recorded, never silent. */
export function spoilBatch(
  ledger: ProductionLedger,
  input: {
    batchId: BatchId; quantity: number; tick: number; idempotencyKey: string; referenceId: string;
    actorOwnerId: OwnerId; actorCustodyId: CustodyId;
  },
): Result<{ ledger: ProductionLedger }> {
  if (!input || typeof input !== 'object' || !isName(input.idempotencyKey)
    || !isName(input.referenceId) || !isName(input.actorOwnerId) || !isName(input.actorCustodyId)
    || !Number.isFinite(input.tick))
    return fail('INVALID_TRANSFER', 'Spoilage needs declared actor owner/custody, key, reference and tick');
  if (ledger.movementKeys[input.idempotencyKey])
    return fail('DUPLICATE_MOVEMENT', 'This spoilage has already been applied');
  const source = ledger.batches[input.batchId];
  if (!source || !isQty(input.quantity) || round6(input.quantity) <= 0)
    return fail('INVALID_TRANSFER', 'Unknown batch or invalid quantity');
  if (input.actorOwnerId !== source.ownerId || input.actorCustodyId !== source.custodyId)
    return fail('INVALID_TRANSFER', 'Only the owner+custodian may declare spoilage');
  if (freeBatchQuantity(ledger, source.id) < round6(input.quantity) - 1e-9)
    return fail('RESERVED', 'Reserved quantity cannot spoil away; free quantity is less');
  const next = cloneLedger(ledger);
  next.batches[input.batchId].remaining = round6(source.remaining - input.quantity);
  const mv = addMovement(next, {
    idempotencyKey: input.idempotencyKey, kind: 'spoil', batchId: input.batchId,
    quantity: round6(input.quantity), resource: source.resource,
    fromLocation: source.locationId, toLocation: null,
    ownerBefore: source.ownerId, ownerAfter: source.ownerId,
    custodyBefore: source.custodyId, custodyAfter: source.custodyId,
    tick: input.tick, referenceId: input.referenceId,
  });
  if (!mv.ok) return mv;
  return ok({ ledger: next });
}

export function validateRecipeSet(
  recipes: readonly RecipeDefinition[],
  resources: Readonly<Record<ResourceId, ResourceDefinition>> = PRODUCTION_RESOURCES,
): Result<true> {
  const ids = new Set<string>();
  // Edge ratio = output mass / (required input mass + environmental).
  const edges = new Map<ResourceId, Array<{ to: ResourceId; ratio: number }>>();
  if (!Array.isArray(recipes)) return fail('INVALID_RECIPE', 'Recipe set is not a list');
  for (const recipe of recipes) {
    if (!recipe || typeof recipe !== 'object' || !isName(recipe.id)
      || !Array.isArray(recipe.inputs) || !Array.isArray(recipe.outputs)
      || !Array.isArray(recipe.tools))
      return fail('INVALID_RECIPE', 'Corrupt recipe entry');
    if (ids.has(recipe.id)) return fail('INVALID_RECIPE', `Duplicate recipe id: ${recipe.id}`);
    ids.add(recipe.id);
    if (!recipe.inputs.length || !recipe.outputs.length
      || !Number.isInteger(recipe.version) || recipe.version < 1
      || !Number.isInteger(recipe.workersRequired) || recipe.workersRequired < 1
      || !Number.isInteger(recipe.cycleSeconds) || recipe.cycleSeconds < 1
      || !Number.isInteger(recipe.baseYieldPermille)
      || recipe.baseYieldPermille < 1 || recipe.baseYieldPermille > 1000
      || !Number.isInteger(recipe.environmentalInputGrams) || recipe.environmentalInputGrams < 0
      || !Number.isFinite(recipe.minSoilFertility)
      || recipe.minSoilFertility < 0 || recipe.minSoilFertility > 100
      || !Number.isFinite(recipe.soilFertilityCost) || recipe.soilFertilityCost < 0
      || (recipe.allowedSeasons !== undefined
        && (!Array.isArray(recipe.allowedSeasons)
          || !recipe.allowedSeasons.every((x: string) => isName(x))))
      || (recipe.qualityInputResources !== undefined
        && (!Array.isArray(recipe.qualityInputResources)
          || !recipe.qualityInputResources.every((x: string) => !!resources[x]))))
      return fail('INVALID_RECIPE', `Invalid recipe configuration: ${recipe.id}`);
    let minInputMass = 0;
    for (const group of recipe.inputs) {
      if (!group || typeof group !== 'object' || !Array.isArray(group.alternatives)
        || !group.alternatives.length || typeof group.required !== 'boolean')
        return fail('INVALID_RECIPE', `${recipe.id}: empty/corrupt input group`);
      if (group.optionalBonusPermille !== undefined
        && (!Number.isInteger(group.optionalBonusPermille) || group.optionalBonusPermille < 0 || group.optionalBonusPermille > 500))
        return fail('INVALID_RECIPE', `${recipe.id}: optional bonus out of range`);
      let lightest = Infinity;
      for (const alt of group.alternatives) {
        const def = resources[alt.resource];
        if (!def) return fail('UNKNOWN_RESOURCE', `${recipe.id}: unknown input ${alt.resource}`);
        if (!isQty(alt.amount) || !isQty(def.massGramsPerUnit) || !isQty(def.volumeMlPerUnit))
          return fail('INVALID_RECIPE', `${recipe.id}: invalid input amount or gram/ml unit data`);
        lightest = Math.min(lightest, alt.amount * def.massGramsPerUnit);
      }
      if (group.required) minInputMass += lightest;
    }
    let outputMass = 0;
    for (const out of recipe.outputs) {
      const def = resources[out.resource];
      if (!def) return fail('UNKNOWN_RESOURCE', `${recipe.id}: unknown output ${out?.resource}`);
      if (!isQty(out.amount) || !isQty(def.massGramsPerUnit) || !isQty(def.volumeMlPerUnit)
        || (out.role !== 'main' && out.role !== 'byproduct'))
        return fail('INVALID_RECIPE', `${recipe.id}: invalid output amount, gram/ml unit data or role`);
      outputMass += out.amount * def.massGramsPerUnit;
    }
    for (const tool of recipe.tools) {
      if (!resources[tool.resource]) return fail('UNKNOWN_RESOURCE', `${recipe.id}: unknown tool ${tool.resource}`);
      if (!isQty(tool.amount) || !Number.isInteger(tool.wearPermille) || tool.wearPermille < 0 || tool.wearPermille > 1000)
        return fail('INVALID_RECIPE', `${recipe.id}: invalid tool`);
    }
    if (minInputMass <= 0) return fail('INVALID_RECIPE', `${recipe.id}: must consume a required material`);
    const denom = minInputMass + recipe.environmentalInputGrams;
    if (outputMass > denom + 1e-9)
      return fail('MATERIAL_IMBALANCE', `${recipe.id}: outputs exceed inputs plus declared environmental matter`);
    for (const group of recipe.inputs) {
      if (!group.required) continue;
      for (const alt of group.alternatives) {
        for (const out of recipe.outputs) {
          const list = edges.get(alt.resource) ?? [];
          list.push({ to: out.resource, ratio: (out.amount * resources[out.resource].massGramsPerUnit) / denom });
          edges.set(alt.resource, list);
        }
      }
    }
  }
  // A cycle is legal only as regeneration with mass gain < 1
  // (wheat -> seeds -> wheat). Gain >= 1 is a creation loop.
  const state = new Map<ResourceId, number>(); // 1 visiting, 2 done
  const gainTo = new Map<ResourceId, number>();
  const visit = (node: ResourceId, gain: number): boolean => {
    if (state.get(node) === 1) return gain < 1; // closed a cycle
    if (state.get(node) === 2) return true;
    state.set(node, 1); gainTo.set(node, gain);
    for (const e of edges.get(node) ?? []) {
      if (!visit(e.to, gain * e.ratio)) return false;
    }
    state.set(node, 2);
    return true;
  };
  for (const node of edges.keys()) {
    if (state.get(node) === undefined && !visit(node, 1))
      return fail('RECIPE_CYCLE', `Creation loop (cycle mass gain >= 1) from ${node}`);
  }
  return ok(true);
}

interface Planned { batchId: BatchId; resource: ResourceId; amount: number; consume: boolean; wearPermille: number }

function planGroup(
  ledger: ProductionLedger, group: RecipeInputGroup, ctx: ProductionContext,
  resources: Readonly<Record<ResourceId, ResourceDefinition>>,
  reserved: Map<BatchId, number>,
): Result<Planned[]> {
  for (const alt of group.alternatives) {
    const def = resources[alt.resource];
    if (!def) return fail('UNKNOWN_RESOURCE', `Unknown resource: ${alt.resource}`);
    let remaining = alt.amount;
    // Oldest first (spoilage discipline), not best-first: eating the
    // best seed first and leaving the worst is the draft's flaw.
    const candidates = Object.values(ledger.batches)
      .filter(b => b.resource === alt.resource && b.ownerId === ctx.ownerId
        && b.locationId === ctx.locationId && b.custodyId === ctx.custodyId
        // Reserved quantity is never consumed (V3.81), and neither is
        // quantity already planned for another group in this run.
        && freeBatchQuantity(ledger, b.id) - (reserved.get(b.id) ?? 0) > 1e-9
        && b.qualityPermille >= (def.minQualityPermille ?? 0))
      .sort((a, b) => a.createdTick - b.createdTick || a.id.localeCompare(b.id));
    const plan: Planned[] = [];
    for (const batch of candidates) {
      const free = freeBatchQuantity(ledger, batch.id) - (reserved.get(batch.id) ?? 0);
      const take = Math.min(remaining, free);
      if (take > 1e-9) {
        plan.push({ batchId: batch.id, resource: alt.resource, amount: round6(take), consume: true, wearPermille: 0 });
        remaining = round6(remaining - take);
      }
      if (remaining <= 1e-9) break;
    }
    if (remaining <= 1e-9) {
      for (const p of plan) reserved.set(p.batchId, (reserved.get(p.batchId) ?? 0) + p.amount);
      return ok(plan);
    }
  }
  return group.required ? fail('NO_INPUT', 'Required input unavailable for this owner/location/custody') : ok([]);
}

export function executeRecipe(
  ledger: ProductionLedger, recipe: RecipeDefinition, ctx: ProductionContext, runId: string,
  resources: Readonly<Record<ResourceId, ResourceDefinition>> = PRODUCTION_RESOURCES,
): Result<{ ledger: ProductionLedger; soilFertilityAfter: number; run: ProductionRun }> {
  if (!isName(runId) || !ctx || typeof ctx !== 'object'
    || !isName(ctx.ownerId) || !isName(ctx.locationId) || !isName(ctx.custodyId)
    || !isName(ctx.season) || !Number.isFinite(ctx.tick)
    || !Number.isFinite(ctx.soilFertility) || ctx.soilFertility < 0 || ctx.soilFertility > 100
    || !Number.isInteger(ctx.availableWorkers) || ctx.availableWorkers < 0)
    return fail('INVALID_RECIPE', 'Production context needs declared owner/location/custody/season, finite tick/soil and integer workers');
  if (ledger.runs[runId]) return fail('DUPLICATE_RUN', `Production run already applied: ${runId}`);
  const valid = validateRecipeSet([recipe], resources);
  if (!valid.ok) return valid;
  for (const [name, v] of [['soil', ctx.soilYieldPermille], ['season', ctx.seasonYieldPermille], ['labour', ctx.labourYieldPermille]] as const) {
    if (!Number.isInteger(v) || v < 0 || v > 1000)
      return fail('INVALID_RECIPE', `${name} yield factor must be 0..1000 permille (no free multiplier)`);
  }
  if (ctx.availableWorkers < recipe.workersRequired) return fail('NO_WORKERS', 'Not enough available workers');
  if (recipe.allowedSeasons?.length && !recipe.allowedSeasons.includes(ctx.season))
    return fail('BAD_SEASON', `Recipe cannot run in season ${ctx.season}`);
  if (ctx.soilFertility < recipe.minSoilFertility || ctx.soilFertility < recipe.soilFertilityCost)
    return fail('BAD_SOIL', 'Soil fertility is insufficient');

  const reserved = new Map<BatchId, number>();
  const plans: Planned[] = [];
  let bonusPermille = 0;
  for (const group of recipe.inputs) {
    const r = planGroup(ledger, group, ctx, resources, reserved);
    if (!r.ok) return r;
    if (!group.required && r.value.length > 0) {
      // Fertilizer/optional bonus only from a REAL consumed input,
      // scaled by its actual batch quality: quality-0 fertilizer
      // grants nothing (V3.81).
      let qWeighted = 0, qQty = 0;
      for (const p of r.value) {
        qWeighted += ledger.batches[p.batchId].qualityPermille * p.amount;
        qQty += p.amount;
      }
      const inputQuality = qQty > 0 ? qWeighted / qQty : 0;
      bonusPermille += Math.floor((group.optionalBonusPermille ?? 0) * inputQuality / 1000);
    }
    plans.push(...r.value);
  }
  for (const tool of recipe.tools) {
    const r = planGroup(ledger,
      { required: true, alternatives: [{ resource: tool.resource, amount: tool.amount }] },
      ctx, resources, reserved);
    if (!r.ok) return fail('NO_TOOL', `Required tool unavailable or worn out: ${tool.resource}`);
    plans.push(...r.value.map(p => ({ ...p, consume: false, wearPermille: tool.wearPermille })));
  }

  // Germination/quality from the ACTUAL quality-input batches consumed,
  // quantity-weighted. No external quality factor exists to invent.
  const qualityResources = new Set(recipe.qualityInputResources
    ?? recipe.inputs[0].alternatives.map(a => a.resource));
  let qualityWeighted = 0, qualityQty = 0;
  for (const p of plans) {
    if (p.consume && qualityResources.has(p.resource)) {
      qualityWeighted += ledger.batches[p.batchId].qualityPermille * p.amount;
      qualityQty += p.amount;
    }
  }
  const germinationPermille = qualityQty > 0 ? Math.floor(qualityWeighted / qualityQty) : 1000;
  // Separate factors (V3.81), each capped at 1000 and derived from
  // the actual batches: worn tools and poor water bite on their own;
  // adequate quality (>=600 tool / >=800 water permille) is neutral.
  const adequacy = (resource: string, consume: boolean, standard: number): number => {
    let w = 0, q = 0;
    for (const p of plans) {
      if (p.resource === resource && p.consume === consume) {
        w += ledger.batches[p.batchId].qualityPermille * p.amount;
        q += p.amount;
      }
    }
    if (q <= 0) return 1000; // recipe does not use it: neutral
    return Math.min(1000, Math.floor((w / q) * 1000 / standard));
  };
  const toolFactor = Math.min(...recipe.tools.map(t => adequacy(t.resource, false, 600)), 1000);
  const waterFactor = adequacy('water', true, 800);
  const qualityFactors: QualityFactors = {
    seedPermille: germinationPermille,
    toolPermille: toolFactor,
    fertilizerBonusPermille: bonusPermille,
    soilPermille: ctx.soilYieldPermille,
    waterPermille: waterFactor,
    seasonPermille: ctx.seasonYieldPermille,
    labourPermille: ctx.labourYieldPermille,
  };
  // Seed quality is the multiplicative gate: every other factor can
  // only scale it down (fertilizer bonus is the one real-input lift,
  // and the total still caps at the recipe base).
  let yieldRaw = recipe.baseYieldPermille;
  for (const f of [germinationPermille, ctx.soilYieldPermille, ctx.seasonYieldPermille,
    ctx.labourYieldPermille, toolFactor, waterFactor]) yieldRaw = yieldRaw * f / 1000;
  const yieldPermille = Math.min(1000, Math.floor(yieldRaw * (1000 + bonusPermille) / 1000));
  // Output quality can only degrade from the seed/input quality.
  const outputQuality = Math.min(germinationPermille, Math.floor(
    germinationPermille * (700 + Math.floor(300 * ctx.soilYieldPermille / 1000)) / 1000
    * toolFactor / 1000 * waterFactor / 1000));

  // Compute mass balance BEFORE mutating anything.
  let inputMass = recipe.environmentalInputGrams;
  for (const p of plans) if (p.consume) inputMass += p.amount * resources[p.resource].massGramsPerUnit;
  const outputs = recipe.outputs
    .map(o => ({ ...o, qty: round6(o.amount * yieldPermille / 1000) }))
    .filter(o => o.qty > 0);
  const outputMass = outputs.reduce((s, o) => s + o.qty * resources[o.resource].massGramsPerUnit, 0);
  if (outputMass > inputMass + 1e-9)
    return fail('MATERIAL_IMBALANCE', 'Runtime outputs exceed consumed material plus declared environmental input');

  const next = cloneLedger(ledger);
  const consumedBatchIds: string[] = [];
  for (let i = 0; i < plans.length; i++) {
    const p = plans[i];
    const batch = next.batches[p.batchId];
    if (!batch) return fail('INSUFFICIENT_BATCH', 'Input changed during planning');
    if (p.consume) {
      if (batch.remaining < p.amount - 1e-9) return fail('INSUFFICIENT_BATCH', 'Input changed during planning');
      batch.remaining = round6(batch.remaining - p.amount);
      consumedBatchIds.push(batch.id);
      const mv = addMovement(next, {
        idempotencyKey: `run:${runId}:consume:${i}`, kind: 'consume', batchId: batch.id,
        quantity: p.amount, resource: p.resource,
        fromLocation: ctx.locationId, toLocation: null,
        ownerBefore: ctx.ownerId, ownerAfter: ctx.ownerId,
        custodyBefore: ctx.custodyId, custodyAfter: ctx.custodyId,
        tick: ctx.tick, referenceId: runId,
      });
      if (!mv.ok) return mv;
    } else if (p.wearPermille > 0) {
      batch.qualityPermille = Math.max(0, batch.qualityPermille - p.wearPermille);
    }
  }
  const outputBatchIds: string[] = [];
  for (let i = 0; i < outputs.length; i++) {
    const o = outputs[i];
    const id = `batch-${next.nextBatchNumber++}`;
    next.batches[id] = {
      id, resource: o.resource, quantity: o.qty, remaining: o.qty,
      ownerId: ctx.ownerId, locationId: ctx.locationId, custodyId: ctx.custodyId,
      qualityPermille: outputQuality, createdTick: ctx.tick,
      parentBatchIds: [...new Set(consumedBatchIds)], origin: 'production',
      ...((isName(ctx.sourceAr) ? ctx.sourceAr
        : consumedBatchIds.map(id => ledger.batches[id]?.sourceAr).find(Boolean))
        ? { sourceAr: isName(ctx.sourceAr) ? ctx.sourceAr
            : consumedBatchIds.map(id => ledger.batches[id]?.sourceAr).find(Boolean) }
        : {}),
    };
    outputBatchIds.push(id);
    const mv = addMovement(next, {
      idempotencyKey: `run:${runId}:produce:${i}`, kind: 'produce', batchId: id,
      quantity: o.qty, resource: o.resource,
      fromLocation: null, toLocation: ctx.locationId,
      ownerBefore: null, ownerAfter: ctx.ownerId,
      custodyBefore: null, custodyAfter: ctx.custodyId,
      tick: ctx.tick, referenceId: runId,
    });
    if (!mv.ok) return mv;
  }
  const run: ProductionRun = {
    id: runId, recipeId: recipe.id, tick: ctx.tick,
    consumedBatchIds: [...new Set(consumedBatchIds)], outputBatchIds,
    yieldPermille, germinationPermille, qualityFactors,
    materialInputGrams: round6(inputMass), outputGrams: round6(outputMass),
    lossGrams: round6(inputMass - outputMass),
  };
  next.runs[runId] = run;
  return ok({ ledger: next, soilFertilityAfter: ctx.soilFertility - recipe.soilFertilityCost, run });
}

/** All ancestor batch ids (direct parents walked transitively). */
export function provenanceOf(ledger: ProductionLedger, batchId: BatchId): BatchId[] {
  const seen = new Set<BatchId>();
  const queue = [...(ledger.batches[batchId]?.parentBatchIds ?? [])];
  while (queue.length) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push(...(ledger.batches[id]?.parentBatchIds ?? []));
  }
  return [...seen];
}

export function auditLedger(ledger: ProductionLedger): { ok: boolean; problems: string[] } {
  // Defensive (V3.81): corrupt shapes report problems, never throw.
  const problems: string[] = [];
  if (!ledger || typeof ledger !== 'object' || !ledger.batches
    || typeof ledger.batches !== 'object' || Array.isArray(ledger.batches)
    || !Array.isArray(ledger.movements)
    || !ledger.movementKeys || typeof ledger.movementKeys !== 'object'
    || !ledger.runs || typeof ledger.runs !== 'object'
    || !Number.isInteger(ledger.nextBatchNumber) || ledger.nextBatchNumber < 1
    || !Number.isInteger(ledger.nextMovementNumber) || ledger.nextMovementNumber < 1) {
    return { ok: false, problems: ['ledger shape is corrupt'] };
  }
  const created = new Map<ResourceId, number>();
  const gone = new Map<ResourceId, number>();
  const keys = new Set<string>();
  for (const m of ledger.movements) {
    if (!m || typeof m !== 'object' || !isName(m.idempotencyKey) || !isName(m.resource)
      || !Number.isFinite(m.quantity) || m.quantity < 0) {
      problems.push('corrupt movement entry');
      continue;
    }
    if (keys.has(m.idempotencyKey)) problems.push(`duplicate movement key ${m.idempotencyKey}`);
    keys.add(m.idempotencyKey);
    if (!ledger.movementKeys[m.idempotencyKey]) problems.push(`movement key not registered ${m.idempotencyKey}`);
    if (m.kind === 'opening' || m.kind === 'produce')
      created.set(m.resource, (created.get(m.resource) ?? 0) + m.quantity);
    if (m.kind === 'consume' || m.kind === 'spoil')
      gone.set(m.resource, (gone.get(m.resource) ?? 0) + m.quantity);
    // transfer/sale/merge movements net to zero on hand by design.
  }
  // V3.2743: historical external keys retained across compaction are
  // allowed extras; every registry entry must still be a valid
  // non-empty key with value true, and every current movement key
  // must be registered (checked above).
  for (const [k, v] of Object.entries(ledger.movementKeys)) {
    if (!isName(k) || v !== true)
      problems.push(`movementKeys registry entry corrupt ${k}`);
  }
  if (Object.keys(ledger.movementKeys).length < keys.size)
    problems.push('movementKeys registry missing movement keys');
  const onHand = new Map<ResourceId, number>();
  for (const [key, b] of Object.entries(ledger.batches)) {
    if (!b || typeof b !== 'object' || b.id !== key || !isName(b.resource)
      || !isName(b.ownerId) || !isName(b.locationId) || !isName(b.custodyId)
      || !Number.isFinite(b.quantity) || !Number.isFinite(b.remaining)
      || !Array.isArray(b.parentBatchIds)
      || !b.parentBatchIds.every(x => typeof x === 'string')) {
      problems.push(`batch ${key} is corrupt`);
      continue;
    }
    if (!(b.remaining >= 0) || b.remaining > b.quantity + 1e-9)
      problems.push(`batch ${b.id} remaining ${b.remaining} outside 0..${b.quantity}`);
    if (!Number.isInteger(b.qualityPermille) || b.qualityPermille < 0 || b.qualityPermille > 1000)
      problems.push(`batch ${b.id} quality out of range`);
    for (const parent of b.parentBatchIds)
      if (!ledger.batches[parent]) problems.push(`batch ${b.id} parent ${parent} missing`);
    onHand.set(b.resource, (onHand.get(b.resource) ?? 0) + b.remaining);
    const n = Number(b.id.replace('batch-', ''));
    if (Number.isInteger(n) && n >= ledger.nextBatchNumber)
      problems.push(`batch counter would reuse ${b.id}`);
  }
  const reservations = ledger.reservations ?? {};
  if (typeof reservations !== 'object' || Array.isArray(reservations)) {
    problems.push('reservations shape is corrupt');
  } else {
    const reservedByBatch = new Map<BatchId, number>();
    for (const [key, r] of Object.entries(reservations)) {
      const batch = r && typeof r === 'object' ? ledger.batches[r.batchId] : undefined;
      if (!r || typeof r !== 'object' || r.id !== key || !batch
        || !Number.isFinite(r.quantity) || r.quantity <= 0
        || r.ownerId !== batch.ownerId || r.custodyId !== batch.custodyId) {
        problems.push(`reservation ${key} is corrupt or mismatched`);
        continue;
      }
      reservedByBatch.set(r.batchId, (reservedByBatch.get(r.batchId) ?? 0) + r.quantity);
    }
    for (const [batchId, qty] of reservedByBatch) {
      if (qty > ledger.batches[batchId].remaining + 1e-9)
        problems.push(`batch ${batchId} reserved ${qty} exceeds remaining`);
    }
  }
  const resources = new Set([...created.keys(), ...gone.keys(), ...onHand.keys()]);
  for (const r of resources) {
    const expected = (created.get(r) ?? 0) - (gone.get(r) ?? 0);
    if (Math.abs(expected - (onHand.get(r) ?? 0)) > 1e-6)
      problems.push(`${r}: created-consumed-spoiled=${expected} but on hand=${onHand.get(r) ?? 0} (stock invented or lost)`);
  }
  return { ok: problems.length === 0, problems };
}

export function serializeLedger(ledger: ProductionLedger): string {
  return JSON.stringify(ledger);
}

export function deserializeLedger(json: string): Result<ProductionLedger> {
  let parsed: unknown;
  try { parsed = JSON.parse(json); } catch { return fail('INVALID_SAVE', 'Save is not valid JSON'); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))
    return fail('INVALID_SAVE', 'Save shape is incomplete');
  const l = parsed as ProductionLedger;
  // Legacy saves predate reservations: absent = none. Present but
  // corrupt is rejected by the audit below, never thrown on.
  if (l.reservations === undefined) l.reservations = {};
  if (!l.batches || typeof l.batches !== 'object' || Array.isArray(l.batches)
    || !Array.isArray(l.movements)
    || !l.movementKeys || typeof l.movementKeys !== 'object' || Array.isArray(l.movementKeys)
    || !l.runs || typeof l.runs !== 'object' || Array.isArray(l.runs)
    || !Number.isInteger(l.nextBatchNumber) || l.nextBatchNumber < 1
    || !Number.isInteger(l.nextMovementNumber) || l.nextMovementNumber < 1)
    return fail('INVALID_SAVE', 'Save shape is incomplete');
  for (const b of Object.values(l.batches)) {
    if (!b || typeof b !== 'object' || !PRODUCTION_RESOURCES[b.resource])
      return fail('INVALID_SAVE', `Save holds unknown/corrupt resource ${String((b as Batch)?.resource)}`);
    if (!isName(b.ownerId) || !isName(b.locationId) || !isName(b.custodyId))
      return fail('INVALID_SAVE', `Batch ${String(b.id)} lacks owner/location/custody`);
    if (b.sourceAr !== undefined && !isName(b.sourceAr))
      return fail('INVALID_SAVE', `Batch ${String(b.id)} has a corrupt source identity`);
  }
  for (const r of Object.values(l.runs)) {
    if (!r || typeof r !== 'object' || !isName(r.id) || !isName(r.recipeId)
      || !Array.isArray(r.consumedBatchIds) || !Array.isArray(r.outputBatchIds))
      return fail('INVALID_SAVE', 'Save holds a corrupt production run');
  }
  const audit = auditLedger(l);
  if (!audit.ok) return fail('INVALID_SAVE', `Save fails conservation audit: ${audit.problems.join('; ')}`);
  return ok(l);
}
