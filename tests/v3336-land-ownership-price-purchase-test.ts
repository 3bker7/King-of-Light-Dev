// V3.337 — land ownership/price/purchase honesty: one view over
// the same cubes and funding plan the land panels and BUY_CUBE
// read. The price is an administrative distance formula (base 30,
// +15% per step from the palace, rounded to 5; ready forest/sea
// a quarter), not supply/demand, with no named seller — money
// settles into the People's Palace. Only neutral non-village
// land adjacent to owned land is purchasable; a village joins
// free (adjacency + reputation 55+ for 2 days, count resets).
// Funding is treasury gold+silver then the palace valve; istisna
// never finances land; shortfall rejects whole. Defects fixed:
// the buy button locked on treasury gold alone while the engine
// funds from silver+valve too, and bank-held land never reached
// its buyback panel (the gate was owner==='neutral' only), so it
// read as owned sand. No numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import {
  BULK_BUY_MAX_CUBES,
  getCubePurchasePrice,
  isPurchasableNeutralCube,
} from '../src/game/production';
import {
  CUBE_DISTANCE_PRICE_STEP,
  CUBE_PRICE_ROUND_STEP,
  CUBE_PURCHASE_BASE_COST,
  GRID_SIZE,
  PALACE_CONSTRUCTION_RESERVE,
  VALVE_CONSTRUCTION_MONTHLY_CAP,
  VILLAGE_JOIN_MIN_REPUTATION,
  VILLAGE_JOIN_REQUIRED_DAYS,
} from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.337 (${GAME_VERSION})`);
ok(CUBE_PURCHASE_BASE_COST === 30 && CUBE_DISTANCE_PRICE_STEP === 0.15 &&
  CUBE_PRICE_ROUND_STEP === 5 && GRID_SIZE === 12 &&
  BULK_BUY_MAX_CUBES === 20 && PALACE_CONSTRUCTION_RESERVE === 500 &&
  VALVE_CONSTRUCTION_MONTHLY_CAP === 600 &&
  VILLAGE_JOIN_MIN_REPUTATION === 55 && VILLAGE_JOIN_REQUIRED_DAYS === 2,
  'land numbers unchanged');

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const purchasable = fresh.cubes.filter((c) =>
  isPurchasableNeutralCube(fresh.cubes, c)
);
const plain = purchasable.find((c) => !c.naturalFeature && !c.isRocky)!;
const forest = purchasable.find((c) => c.naturalFeature === 'forest')!;
const village = fresh.cubes.find((c) => c.isVillage && c.id === 105)!;
const far = fresh.cubes.find(
  (c) => c.owner === 'neutral' && !c.isVillage &&
    !isPurchasableNeutralCube(fresh.cubes, c)
)!;

// Fresh kingdom counts and the plain purchasable plot read live.
const view = landOwnershipPricePurchaseView(fresh, plain.id);
ok(view.titleAr === 'الأراضي — ملك وسعر وشراء' &&
  view.totalPlots === 144 && view.playerPlots === 12 &&
  view.neutralPlots === 132 && view.bankPlots === 0 &&
  view.villagePlots === 6 && view.privatePlots === 0 &&
  view.purchasablePlots === purchasable.length &&
  view.ownerKind === 'neutral' && view.purchasable &&
  view.distanceToPalace === 2 && view.landEquivalentPrice === 40 &&
  view.purchasePrice === 40 && view.fundingOk &&
  view.fromTreasury === 40 && view.fromValve === 0,
  'fresh counts and plain plot read live', view);
ok(view.linesAr.join(' ').includes('حساب مسافة إداري، مش عرض وطلب') &&
  view.linesAr.join(' ').includes('مفيش بائع مسمى') &&
  view.linesAr.join(' ').includes('الاستصناع ما بيمولش أرض أبدًا') &&
  view.linesAr.join(' ').includes('مفيش في اللعبة دلوقتي بيع أرضك لسوق ولا تأجير أرض'),
  'distance price, no seller, no istisna, no sell/rent declared');

// Ready forest is a quarter of its equivalent land, declared.
const forestView = landOwnershipPricePurchaseView(fresh, forest.id);
ok(forestView.landEquivalentPrice === 45 &&
  forestView.purchasePrice === 11.25 &&
  forestView.linesAr.join(' ').includes('ربع (25٪)') &&
  forestView.linesAr.join(' ').includes('11 ذهب و25 فضة'),
  'forest quarter price declared in gold+silver', forestView);

// Far neutral land is not purchasable and says why.
const farView = landOwnershipPricePurchaseView(fresh, far.id);
ok(!farView.purchasable && !farView.adjacentToOwned &&
  farView.linesAr.join(' ').includes('مش ملاصقة لأرضك'),
  'far land not purchasable, reason named', farView);

// Village: never bought, joins free, progress/reputation live.
const villageView = landOwnershipPricePurchaseView(fresh, village.id);
ok(villageView.ownerKind === 'village' && !villageView.purchasable &&
  villageView.villageLoyaltyDays === 0 &&
  villageView.linesAr.join(' ').includes('القرية ما بتتشريش') &&
  villageView.linesAr.join(' ').includes('العد بيتصفر'),
  'village joins free, never bought', villageView);

// Defect fix: zero treasury gold still buys via the palace valve.
const valveOnly: GameState = { ...fresh, gold: 0, treasurySilver: 0 };
const valveView = landOwnershipPricePurchaseView(valveOnly, plain.id);
ok(valveView.fundingOk && valveView.fromTreasury === 0 &&
  valveView.fromValve === 40 && valveView.valveRoom === 600,
  'valve funds the plot with zero treasury gold', valveView);
const boughtValve = gameReducer(valveOnly, { type: 'BUY_CUBE', cubeId: plain.id });
ok(boughtValve.cubes[plain.id].owner === 'player' &&
  boughtValve.palaceOfPeople.gold === fresh.palaceOfPeople.gold,
  'engine buys via valve, palace gold conserved (release then pay)',
  { palace: boughtValve.palaceOfPeople.gold, gold: boughtValve.gold });

// Treasury silver counts too (the old button read gold alone).
const silverOnly: GameState = { ...fresh, gold: 0, treasurySilver: 4000 };
const silverView = landOwnershipPricePurchaseView(silverOnly, plain.id);
ok(silverView.fundingOk && silverView.fromTreasury === 40 &&
  silverView.fromValve === 0,
  'treasury silver funds the plot', silverView);

// Shortfall rejects whole: no partial deduction, no ownership.
const broke: GameState = {
  ...fresh,
  gold: 0,
  treasurySilver: 0,
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: PALACE_CONSTRUCTION_RESERVE },
};
const brokeView = landOwnershipPricePurchaseView(broke, plain.id);
ok(!brokeView.fundingOk && brokeView.shortfall === 40 &&
  brokeView.valveRoom === 0 &&
  brokeView.linesAr.join(' ').includes('هيترفض كله من غير خصم جزئي'),
  'shortfall named, whole rejection declared', brokeView);
const refused = gameReducer(broke, { type: 'BUY_CUBE', cubeId: plain.id });
ok(refused.cubes[plain.id].owner === 'neutral' && refused.gold === 0 &&
  refused.palaceOfPeople.gold === PALACE_CONSTRUCTION_RESERVE,
  'engine rejects whole with no deduction');

// Real engine: ordinary purchase pays the palace exactly.
const bought = gameReducer(fresh, { type: 'BUY_CUBE', cubeId: plain.id });
ok(bought.cubes[plain.id].owner === 'player' &&
  bought.gold === fresh.gold - 40 &&
  bought.palaceOfPeople.gold === fresh.palaceOfPeople.gold + 40 &&
  !bought.cubes[plain.id].themeId,
  'purchase pays palace exactly, builds nothing by itself',
  { gold: bought.gold, palace: bought.palaceOfPeople.gold });

// Real engine: bought forest activates at once at quarter price.
const boughtForest = gameReducer(fresh, { type: 'BUY_CUBE', cubeId: forest.id });
ok(boughtForest.cubes[forest.id].owner === 'player' &&
  boughtForest.cubes[forest.id].themeId === 'forest',
  'bought forest activates immediately');

// Bank-held land: ask decays 1.2x -> 1.0x, buyback gold-only.
const bankHeld: GameState = {
  ...fresh,
  totalMonths: 6,
  cubes: fresh.cubes.map((c) =>
    c.id === plain.id
      ? { ...c, owner: 'bank' as const, bankSeizedMonth: 0, bankAskPrice: 48 }
      : c
  ),
};
const bankView = landOwnershipPricePurchaseView(bankHeld, plain.id);
ok(bankView.ownerKind === 'bank' && bankView.bankPlots === 1 &&
  bankView.bankHeldMonths === 6 && bankView.bankAskPrice === 44 &&
  bankView.linesAr.join(' ').includes('من ذهب خزنتك بس'),
  'bank ask decays and buyback source declared', bankView);
const boughtBack = gameReducer(bankHeld, { type: 'BUYBACK_CUBE', cubeId: plain.id });
ok(boughtBack.cubes[plain.id].owner === 'player' &&
  boughtBack.gold === fresh.gold - 44,
  'buyback returns ownership for the ask exactly');
const bankBroke: GameState = { ...bankHeld, gold: 0, treasurySilver: 9999 };
const refusedBack = gameReducer(bankBroke, { type: 'BUYBACK_CUBE', cubeId: plain.id });
ok(refusedBack.cubes[plain.id].owner === 'bank',
  'buyback refuses silver-only treasury (gold only)');

// Private plot: named citizen owner, not treasury land.
const citizen = fresh.citizens[0];
const privateHeld: GameState = {
  ...fresh,
  cubes: fresh.cubes.map((c) =>
    c.id === 143 ? { ...c, privateOwnerId: citizen.id } : c
  ),
};
const privateView = landOwnershipPricePurchaseView(privateHeld, 143);
ok(privateView.ownerKind === 'private' && privateView.privatePlots === 1 &&
  privateView.privateOwnerNameAr === citizen.name &&
  privateView.linesAr.join(' ').includes('مش أرض خزينة'),
  'private ownership named honestly', privateView);

// Price formula is the engine price at every distance.
ok(fresh.cubes.every(
  (c) => landOwnershipPricePurchaseView(fresh, c.id).purchasePrice ===
    getCubePurchasePrice(fresh.cubes, c)
), 'view price equals engine price on all 144 plots');

// One minute of real ticks: invariant holds, view stays truthful.
let sim: GameState = fresh;
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = landOwnershipPricePurchaseView(sim, plain.id);
ok(sim.population === sim.citizens.length && simView.linesAr.length === 6 &&
  sim.satisfaction === 92 && simView.playerPlots === 12,
  '60 ticks keep population === citizens and the view truthful',
  { population: sim.population, citizens: sim.citizens.length, satisfaction: sim.satisfaction });

// Wiring: inspector reads the one view in every land panel, the
// bank gate reaches its buyback panel, and the buy button locks
// on the funding plan — never treasury gold alone again.
const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok(inspector.includes('landOwnershipPricePurchaseView(state, cube.id)') &&
  inspector.includes('تفاصيل الأرض') &&
  inspector.includes('landView.linesAr.map') &&
  inspector.includes("selectedCube.owner === 'neutral' || selectedCube.owner === 'bank'") &&
  inspector.includes('disabled={!landFunding.fundingOk}') &&
  inspector.includes('خزنتك وصمام قصر الشعب مع بعض ناقصهم') &&
  !inspector.includes('disabled={state.gold < cubePrice}'),
  'inspector reads the one view, bank panel reachable, funding lock');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3336 land ownership/price/purchase: all ok');
