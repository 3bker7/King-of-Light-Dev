// Noor Al-Shaab — shared-market silver migration (currencyVersion 2,
// 2026-12-09). Run: bun tests/market-silver-migration-test.ts
//
// Pins the migration law so it cannot regress silently:
//  1. Legacy v1 gold docs keep full value (x100), v2 silver docs read
//     their authoritative field, mirrors must agree.
//  2. Ambiguous/corrupt money reads null (refused, never guessed).
//  3. Sale split conserves integer silver exactly, both paths.
//  4. Local settlement pays/collects from the treasury purse in
//     silver; legacy gold action payloads convert x100 exactly.
//  5. Staged Firestore rules text is dual-shape with old-client
//     denial against v2 docs (static check; NOT published here).
import { readFileSync } from 'node:fs';
import { BASE_BUY_PRICES, TRADED_RESOURCES } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { purseValueSilver } from '../src/game/silver';
import {
  claimPendingSilver,
  computeSaleSplitSilver,
  encodeClaimMoney,
  encodeListingMoney,
  encodePalaceMoney,
  encodeStatsMoney,
  listingUnitPriceSilver,
  palaceSilver,
  statsLargestSaleSilver,
} from '../src/net/marketCurrency';
import {
  getDefaultListingForm,
  getListingPriceBoundsSilver,
  isValidListingUnitPriceSilver,
  validateListingForm,
} from '../src/net/worldMarket';

let failures = 0;
function check(name: string, cond: boolean, detail = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!cond) failures += 1;
}

// 1. Value preservation across versions.
check(
  'legacy listing 10 gold reads 1000 silver',
  listingUnitPriceSilver({ unitPrice: 10 })?.unitPriceSilver === 1000
);
check(
  'legacy listing at old jewelry cap keeps value',
  listingUnitPriceSilver({ unitPrice: 2200 })?.unitPriceSilver === 220_000
);
check(
  'v2 listing reads silver field',
  listingUnitPriceSilver({
    currencyVersion: 2,
    unitPriceSilver: 10,
    unitPrice: 10,
  })?.unitPriceSilver === 10
);
check(
  'legacy claim 7 gold reads 700 silver',
  claimPendingSilver({ pendingGold: 7 }) === 700
);
check(
  'v2 claim reads silver, mirror floor',
  claimPendingSilver({
    currencyVersion: 2,
    pendingSilver: 750,
    pendingGold: 7,
  }) === 750
);
check(
  'legacy palace/stats convert x100',
  palaceSilver({ gold: 12 }) === 1200 &&
    statsLargestSaleSilver({ largestSaleAmount: 3 }) === 300
);
check(
  'encoders dual-write consistent mirrors',
  encodeListingMoney(10).unitPrice === 10 &&
    encodeClaimMoney(750).pendingGold === 7 &&
    encodePalaceMoney(199).gold === 1 &&
    encodeStatsMoney(250).largestSaleAmount === 2 &&
    encodeClaimMoney(0).pendingSilver === 0
);
// Round-trip: encode -> read is identity for every silver amount sampled.
let roundTrip = true;
for (let v = 0; v <= 100_000; v += 37) {
  if (claimPendingSilver(encodeClaimMoney(v)) !== v) roundTrip = false;
  if (palaceSilver(encodePalaceMoney(v)) !== v) roundTrip = false;
}
check('encode/read round-trip exact', roundTrip);

// 2. Ambiguity/corruption refused.
const corrupt: Array<[string, unknown]> = [
  ['future version', { currencyVersion: 3, unitPriceSilver: 10, unitPrice: 10 }],
  ['string version', { currencyVersion: '2', unitPriceSilver: 10 }],
  ['silver field without version', { unitPriceSilver: 10, unitPrice: 10 }],
  ['mirror mismatch', { currencyVersion: 2, unitPriceSilver: 10, unitPrice: 11 }],
  ['fractional price', { currencyVersion: 2, unitPriceSilver: 1.5, unitPrice: 1.5 }],
  ['zero price', { unitPrice: 0 }],
  ['negative price', { unitPrice: -5 }],
  ['missing price', {}],
  ['forged magnitude', { unitPrice: 999_999 }],
];
for (const [name, raw] of corrupt) {
  check(
    `corrupt listing refused: ${name}`,
    listingUnitPriceSilver(raw as Record<string, unknown>) === null
  );
}
check(
  'corrupt claim refused (mirror mismatch)',
  claimPendingSilver({
    currencyVersion: 2,
    pendingSilver: 750,
    pendingGold: 8,
  }) === null
);
check(
  'corrupt claim refused (negative legacy)',
  claimPendingSilver({ pendingGold: -1 }) === null
);

// 3. Split conservation in integer silver.
let splitOk = true;
for (let t = 0; t <= 50_000; t += 1) {
  const n = computeSaleSplitSilver(t, false);
  if (
    n.buyerPaysSilver !== t ||
    n.sellerGetsSilver + n.palaceGetsSilver !== t ||
    n.sellerGetsSilver !== Math.floor(t * 0.95)
  ) {
    splitOk = false;
  }
  const a = computeSaleSplitSilver(t, true);
  if (
    a.buyerPaysSilver !== Math.round(t * 0.8) ||
    a.sellerGetsSilver !== a.buyerPaysSilver ||
    a.palaceGetsSilver !== 0
  ) {
    splitOk = false;
  }
}
check('sale split conserves silver 0..50000 both paths', splitOk);

// New-listing band is the silver band for every traded resource.
let bandOk = true;
for (const r of TRADED_RESOURCES) {
  const b = getListingPriceBoundsSilver(r);
  if (b.min !== 1 || b.max !== BASE_BUY_PRICES[r] * 10) bandOk = false;
  if (!isValidListingUnitPriceSilver(r, BASE_BUY_PRICES[r])) bandOk = false;
  if (isValidListingUnitPriceSilver(r, b.max + 1)) bandOk = false;
  const d = getDefaultListingForm(r, 5);
  if (d.unitPriceSilver < b.min || d.unitPriceSilver > b.max) bandOk = false;
}
check('v2 listing band = 1..10x silver base, defaults inside', bandOk);
check(
  'form refusal names silver',
  validateListingForm({
    isOnline: true,
    busy: false,
    developerMarketBlocked: false,
    activeListings: 0,
    resource: 'wheat',
    qty: 1,
    unitPriceSilver: 99999,
    stock: 5,
  }).some((r) => r.includes('فضة'))
);

// 4. Local settlement in silver.
const fresh = createFreshGameState();
const purseBefore = purseValueSilver({
  gold: fresh.gold,
  silver: fresh.treasurySilver ?? 0,
});
const bought = gameReducer(fresh, {
  type: 'APPLY_MARKET_PURCHASE',
  resource: 'fish',
  qty: 5,
  buyerPaysSilver: 50,
  sellerNameAr: 'بائع',
});
check(
  'silver purchase deducts exactly 50 silver from purse',
  purseValueSilver({ gold: bought.gold, silver: bought.treasurySilver ?? 0 }) ===
    purseBefore - 50 &&
    bought.warehouse.fish === fresh.warehouse.fish + 5
);
const legacyBuy = gameReducer(fresh, {
  type: 'APPLY_MARKET_PURCHASE',
  resource: 'fish',
  qty: 5,
  buyerPays: 2,
  sellerNameAr: 'بائع',
});
check(
  'legacy gold payload converts x100 (2 gold = 200 silver)',
  purseValueSilver({
    gold: legacyBuy.gold,
    silver: legacyBuy.treasurySilver ?? 0,
  }) ===
    purseBefore - 200
);
const freeBuy = gameReducer(fresh, {
  type: 'APPLY_MARKET_PURCHASE',
  resource: 'fish',
  qty: 5,
  buyerPaysSilver: 0,
  sellerNameAr: 'بائع',
});
check(
  'zero-silver purchase grants no goods',
  freeBuy.warehouse.fish === fresh.warehouse.fish && freeBuy.gold === fresh.gold
);
const collected = gameReducer(fresh, {
  type: 'COLLECT_MARKET_CLAIMS',
  collectedSilver: 750,
  claimUpdatedAt: 5000,
});
check(
  'silver collect credits purse exactly 750',
  purseValueSilver({
    gold: collected.gold,
    silver: collected.treasurySilver ?? 0,
  }) ===
    purseBefore + 750
);
const capped = gameReducer(fresh, {
  type: 'COLLECT_MARKET_CLAIMS',
  collectedSilver: 500_000_000,
  claimUpdatedAt: 6000,
});
check(
  'silver collect capped at 100,000,000',
  purseValueSilver({ gold: capped.gold, silver: capped.treasurySilver ?? 0 }) ===
    purseBefore + 100_000_000
);

// 5. Staged rules text: dual-shape + old-client denial (static).
const rules = readFileSync(new URL('../FIRESTORE_RULES.md', import.meta.url), 'utf8');
const rulesBlock = rules.slice(
  rules.indexOf("rules_version = '2';"),
  rules.indexOf('```', rules.indexOf("rules_version = '2';"))
);
check('rules: v2 silver price function present', rulesBlock.includes('isValidMarketUnitPriceSilver'));
check('rules: mirror law present', rulesBlock.includes('function silverMirrorOk'));
check(
  'rules: buyer must credit seller claim (bounded)',
  rulesBlock.includes('buyerClaimCreditOk(') &&
    rulesBlock.includes(".hasOnly(['qty', 'lastReceiptId'])")
);
check(
  'rules: v2 listing requires v2 claim after-state',
  rulesBlock.includes("marketClaimAfterData(resource.data.sellerUid).get('currencyVersion', 1) == 2")
);
check(
  'rules: legacy claim shape refused once v2',
  rulesBlock.includes("resource.data.get('currencyVersion', 1) == 1")
);
check(
  'rules: version immutable on seller edit',
  rulesBlock.includes("request.resource.data.get('currencyVersion', 1)\n               == resource.data.get('currencyVersion', 1)")
);
check(
  'rules: publish order documented, not published here',
  rules.includes('publish\n  these rules FIRST') &&
    rules.includes('NOT PUBLISHED')
);
// Client wiring: no gold settlement left in the market surfaces.
const overlay = readFileSync(
  new URL('../src/components/MarketOverlay.tsx', import.meta.url),
  'utf8'
);
check(
  'overlay prices in silver, affordability from purse',
  overlay.includes('فضة / وحدة') && overlay.includes('treasurySilverValue')
);
const market = readFileSync(
  new URL('../src/net/worldMarket.ts', import.meta.url),
  'utf8'
);
check(
  'worldMarket writes v2 and refuses corrupt money docs',
  market.includes('encodeListingMoney') &&
    market.includes('CORRUPT_MONEY_DOC') &&
    !market.includes('pendingGold: prevClaimGold')
);

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
