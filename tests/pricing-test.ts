// Noor Al-Shaab — Chain Step 3, Element 1 (B22 price law) harness
// Run: bun tests/pricing-test.ts
// Proves, against the real engine modules:
//  1. At anchor state every derived price returns its anchor value EXACTLY
//     (clinic fees, build costs, outfit price, wholesale, food unit).
//  2. Clinic fees and build costs never leave the level-1 band [0.8, 1.25]
//     around their anchor — even with forged prices.
//  3. Zero stays zero (free treatment, free build) at any prices.
//  4. A build cost follows its OWN materials only (wood spike moves the
//     farm, not the well; stone spike moves nothing on a wood-only build)
//     with amount-weighted averaging; material-less themes follow the basket.
//  5. The outfit price is the live bourse price of clothes; the health
//     pass really charges the derived fee and the citizen card quotes it.
//  6. The §7.4 rule is the one internal law for automatic trade (buy /
//     sell / hold, with urgent_sell folding into sell; no memory -> hold).
//  7. Fs-scan fences: no raw anchor is charged anywhere in src/ — the
//     clinic table, the build-cost anchor and the abolished fixed outfit
//     price are read only by pricing.ts (plus the two documented exceptions).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  BASE_BUY_PRICES,
  createInitialPrices,
  INFLATION_BASKET_WEIGHTS,
  THEMES,
} from '../repo/src/game/constants';
import { computeInflationIndex } from '../repo/src/game/economy';
import {
  createEmptyHealthState,
  formatCitizenCardHealth,
  runHealthPass,
  DISEASES,
  type HealthPassSlice,
} from '../repo/src/game/health';
import { createFreshGameState } from '../repo/src/game/gameState';
import { totalWorldGold } from '../repo/src/game/goldLedger';
import {
  bourseTradeSignal,
  clampToPriceBand,
  derivedBuildCost,
  derivedClothingPrice,
  derivedClinicFee,
  derivedPrice,
  materialPriceIndex,
  priceIndex,
  wholesalePrice,
} from '../repo/src/game/pricing';
import { makeSlotKey } from '../repo/src/game/production';
import { runCitizenSpending } from '../repo/src/game/spending';
import {
  createEmptyChainState,
  CHAIN_INTRO_CARDS,
} from '../repo/src/game/chains';
import { currentOutfit } from '../repo/src/game/wardrobe';
import type {
  BourseHistoryMap,
  ChainState,
  Citizen,
  CitizenIllness,
  Cube,
  PriceMap,
} from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const ANCHOR = createInitialPrices();
const BASKET_KEYS = Object.keys(INFLATION_BASKET_WEIGHTS) as Array<keyof typeof INFLATION_BASKET_WEIGHTS>;
/** Every basket resource moved by exactly `factor` — the index becomes 100*factor. */
const scaledBasket = (factor: number): PriceMap => {
  const p = { ...ANCHOR };
  for (const k of BASKET_KEYS) p[k] = BASE_BUY_PRICES[k] * factor;
  return p;
};

// ---------- 1. Anchor state: every derived price is its anchor, exactly ----------
{
  check('anchor: price index is exactly 1 at anchor prices', priceIndex(ANCHOR) === 1, `got ${priceIndex(ANCHOR)}`);
  check('anchor: inflation index is exactly 100 at anchor prices', computeInflationIndex(ANCHOR) === 100);
  for (const d of DISEASES) {
    check(
      `anchor: clinic fee ${d.id} is exactly its anchor ${d.feeGold}`,
      derivedClinicFee(d, ANCHOR) === d.feeGold,
      `got ${derivedClinicFee(d, ANCHOR)}`
    );
  }
  for (const themeId of ['farm', 'bakery', 'workshop', 'clinic', 'restaurant', 'mosque', 'sea'] as const) {
    check(
      `anchor: build cost ${themeId} is exactly its anchor ${THEMES[themeId].cost}`,
      derivedBuildCost(themeId, ANCHOR) === THEMES[themeId].cost,
      `got ${derivedBuildCost(themeId, ANCHOR)}`
    );
  }
  check('anchor: outfit price is the live clothes anchor 20', derivedClothingPrice(ANCHOR) === 20, `got ${derivedClothingPrice(ANCHOR)}`);
  check('anchor: wholesale wheat is 0.8 x live (5 -> 4)', wholesalePrice('wheat', ANCHOR) === 4, `got ${wholesalePrice('wheat', ANCHOR)}`);
  check('anchor: food unit cost is 2', derivedPrice({ kind: 'food_unit' }, ANCHOR) === 2);
  check('anchor: missing prices behave as anchor state', priceIndex(undefined) === 1 && derivedClinicFee(DISEASES[1], undefined) === 4 && derivedBuildCost('farm', undefined) === 30);
}

// ---------- 2. The level-1 band binds, even against forged prices ----------
{
  const high = scaledBasket(1.25);
  const low = scaledBasket(0.8);
  check('band: basket x1.25 -> price index exactly 1.25', priceIndex(high) === 1.25, `got ${priceIndex(high)}`);
  check('band: basket x0.8 -> price index exactly 0.8', priceIndex(low) === 0.8, `got ${priceIndex(low)}`);
  const flu = DISEASES.find((d) => d.id === 'flu')!;
  const pneumonia = DISEASES.find((d) => d.id === 'pneumonia')!;
  check('band: flu fee 4 -> 5 at index 1.25', derivedClinicFee(flu, high) === 5, `got ${derivedClinicFee(flu, high)}`);
  check('band: pneumonia fee 8 -> 10 at index 1.25', derivedClinicFee(pneumonia, high) === 10);
  check('band: flu fee 4 -> 3 at index 0.8', derivedClinicFee(flu, low) === 3, `got ${derivedClinicFee(flu, low)}`);
  check('band: workshop 160 -> 200 at index 1.25', derivedBuildCost('workshop', high) === 200, `got ${derivedBuildCost('workshop', high)}`);
  check('band: workshop 160 -> 128 at index 0.8', derivedBuildCost('workshop', low) === 128, `got ${derivedBuildCost('workshop', low)}`);

  const forgedLow = { ...ANCHOR } as PriceMap;
  const forgedHigh = { ...ANCHOR } as PriceMap;
  for (const k of Object.keys(ANCHOR) as Array<keyof PriceMap>) {
    forgedLow[k] = 1;
    forgedHigh[k] = 999;
  }
  check('band: forged rock-bottom prices cannot push fees below 0.8x', derivedClinicFee(pneumonia, forgedLow) === 6, `got ${derivedClinicFee(pneumonia, forgedLow)}`);
  check('band: forged sky-high prices cannot push fees above 1.25x', derivedClinicFee(pneumonia, forgedHigh) === 10, `got ${derivedClinicFee(pneumonia, forgedHigh)}`);
  check('band: forged prices cannot push build cost above 1.25x', derivedBuildCost('workshop', forgedHigh) === 200);
  check('band: forged prices cannot push build cost below 0.8x', derivedBuildCost('workshop', forgedLow) === 128);
  check('band: clamp is identity inside, hard outside', clampToPriceBand(1) === 1 && clampToPriceBand(0.1) === 0.8 && clampToPriceBand(9) === 1.25 && clampToPriceBand(NaN) === 1);
}

// ---------- 3. Zero stays zero ----------
{
  const cold = DISEASES.find((d) => d.id === 'common_cold')!;
  const high = scaledBasket(1.25);
  check('zero: free treatment stays free at any prices', derivedClinicFee(cold, high) === 0 && derivedClinicFee(cold, undefined) === 0);
  check('zero: palace build stays free at any prices', derivedBuildCost('palace', high) === 0 && derivedBuildCost('palace', undefined) === 0);
}

// ---------- 4. A build cost follows its OWN materials ----------
{
  // farm: {wood: 1} cost 30. A wood spike moves it; a stone spike does not.
  const woodHigh = { ...ANCHOR, wood: 5 }; // 4 -> 5 = x1.25
  const stoneHigh = { ...ANCHOR, stone: 14 }; // 7 -> 14 = x2 (forged past the band)
  check('materials: farm follows wood alone (30 -> 38 at wood x1.25)', derivedBuildCost('farm', woodHigh) === 38, `got ${derivedBuildCost('farm', woodHigh)}`);
  check('materials: farm ignores a stone spike (still 30)', derivedBuildCost('farm', stoneHigh) === 30, `got ${derivedBuildCost('farm', stoneHigh)}`);
  check('materials: material index for farm is wood-only', materialPriceIndex('farm', stoneHigh) === 1 && materialPriceIndex('farm', woodHigh) === 1.25);
  // bakery: {wood: 2, stone: 2} cost 70 — amount-weighted mean (2x1.25 + 2x1)/4 = 1.125 -> 79.
  check('materials: bakery averages wood+stone by amount (70 -> 79)', derivedBuildCost('bakery', woodHigh) === 79, `got ${derivedBuildCost('bakery', woodHigh)}`);
  // oil_well: {wood: 3, iron: 2} cost 180 — iron matters here.
  const ironHigh = { ...ANCHOR, iron: 18 }; // 14 -> 18 ≈ x1.286, clamped by the band math below
  const oilIdx = materialPriceIndex('oil_well', ironHigh);
  check('materials: oil well moves with iron (index > 1)', oilIdx > 1 && oilIdx <= 1.25, `index ${oilIdx}`);
  check('materials: oil well ignores a fish spike', derivedBuildCost('oil_well', { ...ANCHOR, fish: 12 }) === 180);
  // sea: no materialCosts — follows the basket.
  check('materials: material-less sea follows the basket (40 -> 50 at x1.25)', derivedBuildCost('sea', scaledBasket(1.25)) === 50, `got ${derivedBuildCost('sea', scaledBasket(1.25))}`);
}

// ---------- 5. Outfit + wholesale: the live price, nothing else ----------
{
  check('clothing: live clothes price is charged (22 -> 22)', derivedClothingPrice({ ...ANCHOR, clothes: 22 }) === 22);
  check('clothing: silver price below anchor is honoured (10 -> 10)', derivedClothingPrice({ ...ANCHOR, clothes: 10 }) === 10);
  check('clothing: demand may carry silver price above anchor (40 -> 40)', derivedClothingPrice({ ...ANCHOR, clothes: 40 }) === 40);
  check('wholesale: live x 0.8, floored at 1', wholesalePrice('bread', { ...ANCHOR, bread: 15 }) === 12 && wholesalePrice('water', { ...ANCHOR, water: 1 }) === 1);
  check('dispatcher: derivedPrice agrees with every named function',
    derivedPrice({ kind: 'clinic', def: DISEASES[1] }, ANCHOR) === derivedClinicFee(DISEASES[1], ANCHOR) &&
    derivedPrice({ kind: 'build', themeId: 'farm' }, ANCHOR) === derivedBuildCost('farm', ANCHOR) &&
    derivedPrice({ kind: 'clothing' }, ANCHOR) === derivedClothingPrice(ANCHOR) &&
    derivedPrice({ kind: 'wholesale', resource: 'wheat' }, ANCHOR) === wholesalePrice('wheat', ANCHOR));
}

// ---------- 6. The §7.4 signal is the one internal law ----------
{
  const fullPriceHist = (v: number): number[] => [v, v, v, v, v, v, v];
  const risingStock = [1, 2, 3, 4, 5, 6, 7];
  const flatStock = [10, 10, 10, 10, 10, 10, 10];
  const wh = (wheat: number) => ({ ...ANCHOR, wheat } as unknown as import('../repo/src/game/types').Warehouse);
  const hist = (r: string, prices: number[]): BourseHistoryMap => ({ [r]: prices } as BourseHistoryMap);
  // Buy: wheat at 4 (D 0.80) with a full memory and stock not shrinking.
  const buy = bourseTradeSignal('wheat', { ...ANCHOR, wheat: 4 }, hist('wheat', fullPriceHist(5)), hist('wheat', flatStock), wh(10));
  check('signal: cheap wheat with steady stock is a BUY', buy.action === 'buy' && buy.kind === 'buy', `${buy.action}/${buy.kind}`);
  // Sell: wheat at 6 (D 1.20), up 20% on the week, stock growing.
  const sell = bourseTradeSignal('wheat', { ...ANCHOR, wheat: 6 }, hist('wheat', fullPriceHist(5)), hist('wheat', risingStock), wh(10));
  check('signal: dear wheat, rising, stock growing is a SELL', sell.action === 'sell' && sell.kind === 'sell', `${sell.action}/${sell.kind}`);
  // Urgent sell: stock rising three straight closes while the price falls.
  const urgent = bourseTradeSignal('wheat', { ...ANCHOR, wheat: 5 }, hist('wheat', fullPriceHist(6)), hist('wheat', risingStock), wh(8));
  check('signal: rising stock + falling price is an urgent SELL', urgent.action === 'sell' && urgent.kind === 'urgent_sell', `${urgent.action}/${urgent.kind}`);
  // No memory: no honest advice, so no automatic trade.
  const noMemory = bourseTradeSignal('wheat', { ...ANCHOR, wheat: 4 }, {}, {}, wh(10));
  check('signal: without a full 7-day memory the signal is HOLD', noMemory.action === 'hold' && noMemory.kind === 'hold');
}

// ---------- 7. Integration: the health pass really charges the derived fee ----------
{
  const TM = 200;
  const fresh = createFreshGameState(21);
  const template = fresh.citizens[0];
  const cubeTemplate = fresh.cubes[0];
  const mkCitizen = (over: Partial<Citizen>): Citizen => ({
    ...template,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: 1,
    householdId: 1,
    wealth: 0,
    memories: [],
    wardrobe: { outfits: [], current: -1 },
    illness: null,
    needHistory7: [80, 80, 80, 80, 80, 80, 80],
    attrs: { ...template.attrs, health: 55 },
    birthMonth: TM - 360,
    ...over,
  });
  const mkCube = (over: Partial<Cube>): Cube => ({
    ...cubeTemplate,
    themeId: null,
    secondThemeId: null,
    privateOwnerId: null,
    privateIntendedTheme: null,
    collateralLoanId: null,
    owner: 'player',
    ...over,
  });
  const ill = (diseaseId: CitizenIllness['diseaseId'], over: Partial<CitizenIllness> = {}): CitizenIllness => ({
    diseaseId,
    contractedMonth: TM - 1,
    monthsSick: 1,
    stage: 1,
    treatedMonths: 0,
    origin: 'onset',
    ...over,
  });
  const clinicCubes: Cube[] = [];
  for (let i = 0; i < 10; i++) clinicCubes.push(mkCube({ id: i, themeId: i === 9 ? 'clinic' : null }));
  const mkSlice = (over: Partial<HealthPassSlice>): HealthPassSlice => {
    const citizens = over.citizens ?? [];
    return {
      citizens,
      cubes: [],
      population: citizens.length,
      gold: 0,
      citizenWealth: citizens.reduce((s, c) => s + c.wealth, 0),
      palaceOfPeople: { ...fresh.palaceOfPeople, gold: 0 },
      peoplesBank: fresh.peoplesBank,
      ledger: [],
      day: 1,
      health: createEmptyHealthState(),
      ...over,
    };
  };
  const lcg = (seed0: number) => {
    let seed = seed0;
    return () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
  };
  const high = scaledBasket(1.25);
  const staffed = new Set([makeSlotKey(9, 0)]);
  const doctor = mkCitizen({ id: 3000, householdId: 999, jobCubeId: 9, jobSlot: 0, jobThemeId: 'clinic' });

  // Flu at index 1.25 costs 5, not the anchor 4 — and gold still conserves.
  const patient = mkCitizen({ id: 1, householdId: 1, wealth: 10, illness: ill('flu') });
  const slice = mkSlice({ citizens: [patient, doctor], cubes: clinicCubes, gold: 500, prices: high });
  const res = runHealthPass(slice, TM + 1, staffed, lcg(11));
  const after = res.state.citizens.find((c) => c.id === 1)!;
  check('integration: health pass charges the DERIVED flu fee (10 -> 5 at index 1.25)', after.wealth === 5, `wealth ${after.wealth}`);
  check('integration: collected fee is the derived 5', res.stats.feesCollected === 5, `collected ${res.stats.feesCollected}`);
  check('integration: gold conserved across the derived fee', totalWorldGold(res.state) === totalWorldGold(slice));

  // The citizen card quotes the same live fee — and the anchor fee without prices.
  // (Stage 2, three months sick: past flu's 1-month incubation, so the
  // treatment line — not the incubation line — is what the card shows.)
  const sick = mkCitizen({ id: 4, illness: ill('flu', { stage: 2, contractedMonth: TM - 3, monthsSick: 3 }) });
  const cardHigh = formatCitizenCardHealth(sick, TM, high);
  const cardAnchor = formatCitizenCardHealth(sick, TM);
  check('integration: citizen card quotes the live fee (5) with prices', !!cardHigh.treatmentLineAr && cardHigh.treatmentLineAr.includes('5'), cardHigh.treatmentLineAr ?? 'null');
  check('integration: citizen card quotes the anchor fee (4) without prices', !!cardAnchor.treatmentLineAr && cardAnchor.treatmentLineAr.includes('4'), cardAnchor.treatmentLineAr ?? 'null');
}

// ---------- 8. Integration: the wardrobe sale charges the live clothes price ----------
{
  const MONTH = 5;
  // Differential isolation (as in chains2): the same buyer runs once with
  // a stocked shelf and once with an empty one — every other spend is
  // identical, so the wealth gap IS the outfit price, live or anchor.
  const buildSpendingRun = (clothesPrice: number, shopStock: number) => {
    const state = createFreshGameState(31);
    const empty = state.cubes.filter((c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null);
    const shop = empty[0];
    shop.themeId = 'clothing_shop';
    shop.builtAt = 1;
    const shopKey = makeSlotKey(shop.id, 0);
    const citizens = state.citizens.map((c) => ({ ...c, wealth: 0 }));
    let buyerIdx = citizens.findIndex((c) => c.birthMonth <= MONTH - 20 * 12);
    if (buyerIdx < 0) buyerIdx = 0;
    const buyer: Citizen = { ...citizens[buyerIdx], birthMonth: Math.min(citizens[buyerIdx].birthMonth, MONTH - 25 * 12), wealth: 100 };
    citizens[buyerIdx] = buyer;
    const chains: ChainState = {
      ...createEmptyChainState(),
      stores: { [shopKey]: { wheat: 0, flour: 0, bread: 0, cotton: 0, cloth: 0, clothes: shopStock, meal: 0, drink: 0 } },
    };
    let seed = 1234567;
    const rng = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const prices = { ...createInitialPrices(), clothes: clothesPrice };
    const res = runCitizenSpending({
      cubes: state.cubes,
      warehouse: { ...state.warehouse, crops: 0, bread: 0, lamb: 0, beef: 0, fish: 0 },
      prices,
      inflationIndex: 100,
      citizens,
      population: citizens.length,
      gold: state.gold,
      citizenWealth: 100,
      palaceOfPeople: { gold: 0, heldEstates: 0 },
      totalMonths: MONTH,
      lastSpentMonth: null,
      staffedSlots: new Set([shopKey]),
      chains,
      rng,
    });
    return { res, buyerId: buyer.id };
  };
  const dearStocked = buildSpendingRun(22, 3);
  const dearEmpty = buildSpendingRun(22, 0);
  const buyerDear = dearStocked.res.citizens?.find((c) => c.id === dearStocked.buyerId);
  const buyerDearEmpty = dearEmpty.res.citizens?.find((c) => c.id === dearEmpty.buyerId);
  check(
    'integration: wardrobe sale charges the live clothes price (gap is exactly 22 silver)',
    Boolean(buyerDear && buyerDearEmpty && currentOutfit(buyerDear) && ((buyerDearEmpty.wealth * 100 + (buyerDearEmpty.wageSilver ?? 0)) - (buyerDear.wealth * 100 + (buyerDear.wageSilver ?? 0))) === 22),
    `stocked=${buyerDear?.wealth} empty=${buyerDearEmpty?.wealth}`
  );
  const anchorStocked = buildSpendingRun(20, 3);
  const anchorEmpty = buildSpendingRun(20, 0);
  const buyerAnchor = anchorStocked.res.citizens?.find((c) => c.id === anchorStocked.buyerId);
  const buyerAnchorEmpty = anchorEmpty.res.citizens?.find((c) => c.id === anchorEmpty.buyerId);
  check(
    'integration: wardrobe sale at anchor prices charges 20 silver (gap is exactly 20 silver)',
    Boolean(buyerAnchor && buyerAnchorEmpty && currentOutfit(buyerAnchor) && ((buyerAnchorEmpty.wealth * 100 + (buyerAnchorEmpty.wageSilver ?? 0)) - (buyerAnchor.wealth * 100 + (buyerAnchor.wageSilver ?? 0))) === 20),
    `stocked=${buyerAnchor?.wealth} empty=${buyerAnchorEmpty?.wealth}`
  );
}

// ---------- 9. Fs-scan fences: no raw anchor is charged anywhere ----------
// (Plan hardening: a new raw price number in the four systems fails the gate.)
{
  const srcDir = join(process.cwd(), 'repo', 'src');
  const srcFiles: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const p = join(dir, entry);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.ts') || p.endsWith('.tsx')) srcFiles.push(p);
    }
  };
  walk(srcDir);
  const rel = (f: string) => f.slice(srcDir.length + 1);
  const isDocLine = (line: string) => {
    const t = line.trim();
    return t.startsWith('*') || t.startsWith('//') || t.startsWith('/*');
  };
  const feeReads: string[] = [];
  const clothingPriceUses: string[] = [];
  const anchorCostReads: string[] = [];
  for (const f of srcFiles) {
    const r = rel(f);
    const lines = readFileSync(f, 'utf8').split('\n');
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Clinic anchor: read only in the disease table (health.ts) and the
      // price law itself (pricing.ts). The visa fee (visas.ts) is a
      // separate fixed administrative fee, outside B22's four systems.
      if (/\.feeGold/.test(line) && ![join('game', 'health.ts'), join('game', 'pricing.ts'), join('game', 'visas.ts')].includes(r)) {
        feeReads.push(`${r}:${i + 1}`);
      }
      // Abolished fixed outfit price: no code line may use it.
      if (/CLOTHING_PRICE/.test(line) && !isDocLine(line)) {
        clothingPriceUses.push(`${r}:${i + 1}`);
      }
      // Build-cost anchor: read only by the price law (pricing.ts) and
      // the one-time v1->v2 save-migration refund (save.ts, not a live price).
      // game/buildingInfo.ts (building info cards, owner 2026-12-05)
      // DISPLAYS the anchor on the pre-purchase card — it never charges
      // anything (the card has no spend path; the real charge goes
      // through pricing.ts's derivedBuildCost, shown beside the anchor).
      if (/THEMES\[[^\]]+\]\.cost|theme\.cost|def\.cost/.test(line) && ![join('game', 'pricing.ts'), join('game', 'save.ts'), join('game', 'buildingInfo.ts')].includes(r)) {
        anchorCostReads.push(`${r}:${i + 1}`);
      }
    }
  }
  check('fence: clinic feeGold is read only by health.ts + pricing.ts (+ visas.ts admin fee)', feeReads.length === 0, feeReads.join(', '));
  check('fence: the abolished fixed CLOTHING_PRICE appears in no code line', clothingPriceUses.length === 0, clothingPriceUses.join(', '));
  check('fence: build-cost anchor is read only by pricing.ts (+ save.ts migration refund)', anchorCostReads.length === 0, anchorCostReads.join(', '));
}

// ---------- 10. UX/UI: the B9 advisor card for the price law exists ----------
// (Plan rule: a B9 intro card ships with every new feature; the law is
// explained in the palace help box, where the king manages money.)
{
  const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'price_law');
  check('ux: B9 price-law card exists with title + benefit + help', Boolean(card && card.titleAr.length > 0 && card.benefitAr.length > 0 && card.helpAr.length > 0));
}

console.log(`\n==== PRICING RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('Failed:', failures.join(' | '));
process.exit(fail > 0 ? 1 : 0);
