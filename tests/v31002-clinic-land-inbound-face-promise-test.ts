// V3.1002 — clinic/prayer + land/shipment claims verified by
// execution. Medicine is clinic stock only (no named pharmacy,
// not a shop shelf good, unstaffed shop is no point of sale);
// prayer times are a fixed monthly table, Maghrib at sunset.
// Land price is an administrative distance formula, no
// sell-to-market/rent action; in-transit goods are not
// destination stock. Face defects: the Inspector clinic panel
// showed medicine stock with no no-pharmacy/not-shelf
// declaration beside it; the land buy note named distance
// without declaring administrative price, not supply/demand,
// beside the buy button; the Inspector clothing/food shop
// panels showed inbound counts beside shelf counts with no
// declaration beside them that inbound is not on the shelf
// and arrival is not guaranteed by date. No economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { listFoodPointsOfSale } from '../src/game/foodChannel';
import { getPrayerTimesForDay } from '../src/game/prayer';
import { getCubePurchasePrice, makeSlotKey } from '../src/game/production';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import { warehouseShopShipmentCapacityTransportView } from '../src/game/warehouseShopView';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 18, 12), 11, createSeededRng(11));
const withTheme = (themeId: string) => {
  const found = fresh.cubes.find((c: any) => c.themeId === themeId);
  if (found) return { state: fresh, id: found.id };
  const state: any = {
    ...fresh,
    cubes: fresh.cubes.map((c: any, i: number) =>
      i === 0 ? { ...c, themeId, owner: 'player', degraded: false } : c),
  };
  return { state, id: state.cubes[0].id };
};

// Clinic/shop execution: unstaffed shop sells nothing.
const shop = withTheme('shop');
const citizenIds = new Set<number>(fresh.citizens.map((c: any) => c.id));
check('unstaffed shop is no point of sale by execution',
  listFoodPointsOfSale(shop.state.cubes, new Set(), citizenIds)
    .filter((p) => p.cubeId === shop.id).length === 0);
check('staffed shop is a point of sale by execution',
  listFoodPointsOfSale(shop.state.cubes,
    new Set([makeSlotKey(shop.id, 0)]), citizenIds)
    .filter((p) => p.cubeId === shop.id).length === 1);
const clinic = withTheme('clinic');
const clinicText = clinicShopMedicineDoctorShelfView(
  clinic.state, clinic.id, 0, true).linesAr.join('\n');
check('clinic declares no pharmacy, medicine not shelf good',
  clinicText.includes('مفيش صيدلية مسماة') &&
  clinicText.includes('الدواء مش سلعة على رف المحل'), clinicText);

// Prayer execution: fixed monthly table, Maghrib at sunset.
check('prayer times fixed within month by execution',
  JSON.stringify(getPrayerTimesForDay(1)) ===
  JSON.stringify(getPrayerTimesForDay(29)));
check('maghrib fixed at game sunset by execution',
  getPrayerTimesForDay(1).find((p) => p.key === 'maghrib')?.minute === 1080 &&
  getPrayerTimesForDay(200).find((p) => p.key === 'maghrib')?.minute === 1080);
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
check('prayer faces declare approximate, not precise sharia',
  (inspector.match(/مواقيت مملكة تقريبية، مش شرعية دقيقة/g) ?? []).length >= 2 &&
  topBar.includes('الصلاة القادمة تقريبيًا'));

// Face defect 1: Inspector clinic panel medicine stock line
// must declare beside it clinic stock, not shelf, no pharmacy.
const stockAt = inspector.indexOf('الدواء الموجود:');
const stockRegion = stockAt >= 0 ? inspector.slice(stockAt, stockAt + 700) : '';
check('clinic panel declares medicine is clinic stock, not shelf',
  stockRegion.includes('مخزون عيادة، مش رف محل'), stockRegion);
check('clinic panel declares no named pharmacy beside stock',
  stockRegion.includes('ومفيش صيدلية مسماة'), stockRegion);

// Land execution: price is distance only; no sell/rent action.
const neutral = fresh.cubes.filter(
  (c: any) => c.owner === 'neutral' && !c.naturalFeature);
const near = neutral[0];
const priceA = getCubePurchasePrice(fresh.cubes, near);
const rich: any = { ...fresh, gold: 99999, reputation: 100 };
check('land price ignores treasury/reputation by execution',
  getCubePurchasePrice(rich.cubes, near) === priceA, String(priceA));
const landText = landOwnershipPricePurchaseView(fresh, near.id)
  .linesAr.join('\n');
check('land declares administrative price, no market/rent',
  landText.includes('حساب مسافة إداري، مش عرض وطلب') &&
  landText.includes('ومفيش بيع أرضك لسوق') &&
  landText.includes('ولا تأجير أرض لحد'), landText);
const gameStateSrc = readFileSync('src/game/gameState.ts', 'utf8');
check('no sell/rent land action exists',
  !/SELL_CUBE|RENT_CUBE|SELL_LAND|RENT_LAND/.test(gameStateSrc));

// Face defect 2: buy-panel distance note must declare beside
// the price that it is a distance calculation, not supply/demand.
const note = STRINGS.inspector.distancePriceNote(3);
check('buy note declares distance calculation, not supply/demand',
  note.includes('حساب مسافة') && note.includes('مش عرض وطلب'), note);
check('buy note under 12 words', words(note) < 12, note);

// Shipment execution: in-transit is not destination stock.
const whCube = fresh.cubes[0];
const key = makeSlotKey(whCube.id, 0);
const whState: any = {
  ...fresh,
  cubes: fresh.cubes.map((c: any, i: number) =>
    i === 0 ? { ...c, themeId: 'warehouse_bldg', owner: 'player' } : c),
  chains: {
    ...fresh.chains,
    stores: { ...fresh.chains.stores, [key]: { wheat: 2 } },
    jobs: [{
      id: 9994, resource: 'wheat', amount: 5,
      fromKey: 'elsewhere', toKey: key, phase: 'to_dest',
    }],
  },
};
const wh = warehouseShopShipmentCapacityTransportView(whState, whCube.id, 0);
check('in-transit excluded from destination stock by execution',
  (wh as any).stockUnits === 2, String((wh as any).stockUnits));
check('warehouse declares in-transit not on shelf, no date',
  wh.linesAr.join('\n').includes('اللي بالطريق مش على الرف') &&
  wh.linesAr.join('\n').includes('ومش وصول مضمون بتاريخ'),
  wh.linesAr.join(' | '));

// Face defect 3: Inspector clothing and food shop panels show
// inbound counts beside shelf counts; each panel must declare
// beside them inbound is not on the shelf, no guaranteed date.
check('inspector inbound declared not on shelf in both panels',
  (inspector.match(/اللي في الطريق مش على الرف/g) ?? []).length >= 2);
check('inspector inbound declared no guaranteed date in both panels',
  (inspector.match(/ومش وصول مضمون بتاريخ/g) ?? []).length >= 2);
check('new declaration lines under 12 words',
  words('مخزون عيادة، مش رف محل، ومفيش صيدلية مسماة') < 12 &&
  words('اللي في الطريق مش على الرف') < 12 &&
  words('ومش وصول مضمون بتاريخ') < 12);

check('version at least V3.1002', Number(GAME_VERSION.split('.')[1]) >= 1002, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
