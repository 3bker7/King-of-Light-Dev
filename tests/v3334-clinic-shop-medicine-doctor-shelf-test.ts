// V3.334 — clinic/shop medicine/doctor/shelf honesty: one view
// over the clinic stock/record, the sick split by medicine need,
// and the shop shelf. Medicine is imported monthly treasury ->
// palace with no named pharmacy and is not a shop-shelf good;
// treatment is monthly, sickest first, capped per staffed clinic;
// a cold needs no medicine; fees are patient/family -> treasury
// with the unpaid part waived and counted; a stocked shelf sells
// nothing without a seller or with maintenance unpaid; inbound is
// not on the shelf; the warehouse is wholesale only. Defects
// fixed: bread on the shop shelf was invisible to the shelf truth
// (a bread-only shelf read «مفيش أكل»), and a clinic with no
// monthly record showed treated/waiting zeros as a real count.
// No numbers changed.
import { readFileSync } from 'node:fs';
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { getFoodShopStatus } from '../src/game/foodChannel';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  CLINIC_MEDICINE_CAPACITY,
  CLINIC_PATIENTS_PER_MONTH,
  getClinicPanelView,
  MEDICINE_IMPORT_PRICE,
  runHealthPass,
} from '../src/game/health';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.334 (${GAME_VERSION})`);
ok(CLINIC_MEDICINE_CAPACITY === 24 && MEDICINE_IMPORT_PRICE === 2 &&
  CLINIC_PATIENTS_PER_MONTH === 12, 'clinic numbers unchanged');

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shopCube = fresh.cubes.find((c) => c.themeId === 'shop')!;
const emptyCube = fresh.cubes.find(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
)!;

// Shop view on the founding shop: empty shelf, limits declared.
const shopView = clinicShopMedicineDoctorShelfView(fresh, shopCube.id, 0, true);
ok(shopView.titleAr === 'العيادة والمحل — دواء وطبيب ورف' &&
  shopView.isShop && !shopView.isClinic && shopView.shelfTotal === 0,
  'founding shop: shelf reads live', shopView);
ok(shopView.linesAr.join(' ').includes('المخزن بالجملة بس') &&
  shopView.linesAr.join(' ').includes('مش على الرف لحد ما توصل') &&
  shopView.linesAr.join(' ').includes('مفيش صيدلية مسماة'),
  'wholesale-only, inbound-not-shelf, no named pharmacy declared');
const unstaffedShop = clinicShopMedicineDoctorShelfView(fresh, shopCube.id, 0, false);
ok(unstaffedShop.linesAr.join(' ').includes('مفيش حد شغال في المكان دلوقتي'),
  'unstaffed shelf declares nothing sells');

// Bread defect: bread alone on the shelf is food on the shelf.
const breadState: GameState = {
  ...fresh,
  chains: {
    ...fresh.chains,
    stores: {
      ...fresh.chains.stores,
      [makeSlotKey(shopCube.id, 0)]: {
        ...(fresh.chains.stores[makeSlotKey(shopCube.id, 0)] ?? {}),
        bread: 7,
      } as GameState['chains']['stores'][string],
    },
  },
};
const breadStatus = getFoodShopStatus(breadState.chains, shopCube.id, 0);
ok(breadStatus.shelf.bread === 7 && breadStatus.totalOnShelf === 7,
  'bread-only shelf counts as food on the shelf', breadStatus);
const breadView = clinicShopMedicineDoctorShelfView(breadState, shopCube.id, 0, true);
ok(breadView.shelfBread === 7 && breadView.shelfTotal === 7 &&
  breadView.linesAr.join(' ').includes('منها 7 خبز'),
  'view names the bread on the shelf', breadView.linesAr[0]);

// Clinic view: no monthly record yet, sick split by medicine need.
const clinicState: GameState = {
  ...fresh,
  totalMonths: 10,
  cubes: fresh.cubes.map((c) =>
    c.id === emptyCube.id ? { ...c, themeId: 'clinic' as const } : c
  ),
  citizens: fresh.citizens.map((c, i) =>
    i === 0
      ? { ...c, illness: { diseaseId: 'flu' as const, contractedMonth: 8, monthsSick: 1, stage: 1 as const, treatedMonths: 0, origin: 'environment' as const } }
      : i === 1
        ? { ...c, illness: { diseaseId: 'common_cold' as const, contractedMonth: 8, monthsSick: 1, stage: 1 as const, treatedMonths: 0, origin: 'environment' as const } }
        : c
  ),
  health: {
    clinicStock: { [makeSlotKey(emptyCube.id, 0)]: 5 },
    clinicLastMonth: {},
  },
};
const clinicView = clinicShopMedicineDoctorShelfView(clinicState, emptyCube.id, 0, true);
ok(clinicView.isClinic && clinicView.medicineStock === 5 &&
  clinicView.kingdomSick === 2 && clinicView.needingMedicine === 1 &&
  clinicView.noMedicineNeeded === 1 && !clinicView.hasLastMonthRecord,
  'clinic: stock, sick split and no-record read live', clinicView);
ok(clinicView.linesAr.join(' ').includes('لسه مفيش شهر علاج مسجل') &&
  clinicView.linesAr.join(' ').includes('الدواء مش سلعة على رف المحل') &&
  clinicView.linesAr.join(' ').includes('الأشد مرضًا الأول') &&
  clinicView.linesAr.join(' ').includes('بيتلغي وبيتحسب ملغي'),
  'no-record, medicine-not-shelf, triage and waiver declared');
const panel = getClinicPanelView({
  cubes: clinicState.cubes, citizens: clinicState.citizens,
  health: clinicState.health,
  staffedSlots: new Set([makeSlotKey(emptyCube.id, 0)]),
  cubeId: emptyCube.id, slot: 0, totalMonths: 10, treasuryGold: clinicState.gold,
});
ok(!panel.hasLastMonthRecord && panel.kingdomNeedingMedicine === 1 &&
  panel.kingdomNoMedicineNeeded === 1,
  'panel view carries record flag and medicine split', panel);

// Real engine: monthly pass restocks from treasury to palace and
// treats the flu patient (1 unit), never the cold.
const pass = runHealthPass(
  clinicState, 10, new Set([makeSlotKey(emptyCube.id, 0)]), () => 0.99
);
ok(pass.stats.medicineRestocked === CLINIC_MEDICINE_CAPACITY - 5 &&
  pass.stats.restockCost === (CLINIC_MEDICINE_CAPACITY - 5) * MEDICINE_IMPORT_PRICE,
  'restock fills the clinic at the import price', pass.stats);
ok(pass.stats.treated === 1 && pass.stats.medicineUsed === 1,
  'flu treated with one unit, cold not treated', pass.stats);
ok(pass.state.health.clinicStock[makeSlotKey(emptyCube.id, 0)] ===
    CLINIC_MEDICINE_CAPACITY - 1 &&
  pass.state.health.clinicLastMonth[makeSlotKey(emptyCube.id, 0)]?.treated === 1,
  'stock and last-month record written by the pass',
  pass.state.health);
ok(pass.state.gold === clinicState.gold - pass.stats.restockCost + pass.stats.feesCollected,
  'treasury pays import, receives only collected fees',
  { gold: pass.state.gold, before: clinicState.gold, stats: pass.stats });

// Unstaffed clinic: restock still happens (declared), nobody treated.
const unstaffedPass = runHealthPass(clinicState, 10, new Set<string>(), () => 0.99);
ok(unstaffedPass.stats.medicineRestocked > 0 && unstaffedPass.stats.treated === 0 &&
  unstaffedPass.stats.waiting === 1,
  'unstaffed clinic restocks but treats nobody, waiting named',
  unstaffedPass.stats);

// One minute of real ticks: invariant holds, view stays truthful.
let sim: GameState = fresh;
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = clinicShopMedicineDoctorShelfView(sim, shopCube.id, 0, true);
ok(sim.population === sim.citizens.length && simView.linesAr.length === 6,
  '60 ticks keep population === citizens and the view truthful',
  { population: sim.population, citizens: sim.citizens.length });

// Wiring: inspector reads the one view, bread on the shelf list,
// no-record clinic line instead of fake zeros.
const inspector = readFileSync(new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok(inspector.includes('clinicShopMedicineDoctorShelfView(gameState, cube.id, slot, isStaffed)') &&
  inspector.includes('clinicShopView.titleAr') &&
  inspector.includes('clinicShopView.linesAr.map'),
  'inspector reads the one view');
ok(inspector.includes("[...SHELF_FOOD_KEYS, 'bread' as const].map") &&
  inspector.includes('clinicView.hasLastMonthRecord') &&
  inspector.includes('لسه مفيش شهر علاج مسجل للعيادة دي'),
  'bread listed; no-record line wired');

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3334 clinic/shop medicine/doctor/shelf: all ok');
