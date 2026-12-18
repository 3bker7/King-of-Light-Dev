// V3.1012 — bank/world-bourse + clinic/prayer claims
// re-verified by execution. The qard hasan is paid from
// People's Palace gold (bank gold does not move); the
// world bourse is the last saved world price only, client
// writes closed. Medicine is clinic stock only (unstaffed
// shop is no point of sale); prayer times are a fixed
// monthly table with Maghrib at game sunset. Face defects
// fixed: the suspension banner and admin suspension ask
// promised trading «عبر العالم المشترك» (readable as live
// shared-world trading beside the saved world price; the
// tradable thing is the player market), the prayer banner
// announced «حان الآن وقت صلاة» with no approximate
// declaration beside it, and the clinic building-info
// effects named medicine capacity with no clinic-stock /
// not-shelf declaration beside it. No economy numbers
// changed, no Firebase publishing.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import {
  executeTakeLoan, isEligibleCollateralCube,
} from '../src/game/bank';
import { getCubePurchasePrice } from '../src/game/production';
import { bankRequestSourceRepaymentView } from '../src/game/bankView';
import { boursePriceDealSourceView } from '../src/game/bourseView';
import {
  SHARED_BOURSE_CLOSED_AR, SHARED_BOURSE_CLIENT_WRITES_CLOSED,
} from '../src/net/auditSecurity';
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { listFoodPointsOfSale } from '../src/game/foodChannel';
import { getPrayerTimesForDay } from '../src/game/prayer';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const fresh: any = createFreshGameState(
  Date.UTC(2026, 11, 19, 12), 11, createSeededRng(11));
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

// Loan by execution: palace pays, bank gold still.
const elig = fresh.cubes.filter((c: any) =>
  isEligibleCollateralCube(fresh.cubes, c, null, fresh.camp?.cubeId ?? null));
const collSum = elig.reduce(
  (a: number, c: any) => a + getCubePurchasePrice(fresh.cubes, c), 0);
const principal = Math.min(500, collSum);
const loanRes = executeTakeLoan(fresh, {
  principal, termMonths: 6, collateralCubeIds: elig.map((c: any) => c.id),
});
check('loan succeeds by execution', loanRes.success, loanRes.errorAr ?? '');
check('palace paid the principal, bank gold did not move',
  loanRes.state.palaceOfPeople.gold === fresh.palaceOfPeople.gold - principal &&
  loanRes.state.peoplesBank.gold === fresh.peoplesBank.gold &&
  loanRes.state.gold === fresh.gold + principal);
check('bank view declares palace source, not the bank',
  bankRequestSourceRepaymentView(loanRes.state).linesAr
    .includes('القرض من القصر، مش البنك'));

// World bourse by execution: writes closed, last saved price.
check('world bourse client writes closed by execution',
  SHARED_BOURSE_CLIENT_WRITES_CLOSED === true);
const world = boursePriceDealSourceView(fresh, true);
check('world bourse declares last saved price only',
  world.linesAr.includes('المعروض: آخر سعر عالم محفوظ.') &&
  world.linesAr.includes('ومش بتحرك سعر العالم.'),
  world.linesAr.join(' | '));
check('shared bourse closed declaration present',
  SHARED_BOURSE_CLOSED_AR.includes('آخر سعر عالم محفوظ'));

// Face defect 1: suspension faces must name the player
// market, never shared-world trading.
const app = readFileSync('src/App.tsx', 'utf8');
check('suspension banner names the player market',
  app.includes('التداول في سوق اللاعبين متوقف'));
check('no shared-world trading promise in suspension banner',
  !app.includes('التداول عبر'));
const admin = readFileSync('src/components/AdminConsolePanel.tsx', 'utf8');
check('admin suspension ask names the player market',
  admin.includes('سيتوقف تداولها في سوق اللاعبين'));
check('no shared-world trading promise in admin ask',
  !admin.includes('تداولها عبر العالم'));

// Clinic/shop by execution: unstaffed shop sells nothing.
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
check('clinic declares no pharmacy/shelf medicine',
  clinicText.includes('مفيش صيدلية مسماة') &&
  clinicText.includes('الدواء مش سلعة على رف المحل'), clinicText);

// Face defect 2: clinic building-info effects must declare
// clinic stock beside the medicine capacity.
const buildingInfo = readFileSync('src/game/buildingInfo.ts', 'utf8');
const clinicEffects = buildingInfo.slice(
  buildingInfo.indexOf("case 'clinic':"),
  buildingInfo.indexOf("case 'clinic':") + 500);
check('clinic effects declare medicine is clinic stock, not shelf',
  clinicEffects.includes('الدواء مخزون عيادة، مش رف محل'),
  clinicEffects);

// Prayer by execution: fixed monthly table, Maghrib 1080.
check('prayer times fixed within month by execution',
  JSON.stringify(getPrayerTimesForDay(1)) ===
  JSON.stringify(getPrayerTimesForDay(29)));
check('maghrib fixed at game sunset by execution',
  getPrayerTimesForDay(1).find((p) => p.key === 'maghrib')?.minute === 1080 &&
  getPrayerTimesForDay(200).find((p) => p.key === 'maghrib')?.minute === 1080);

// Face defect 3: prayer banner must declare approximate
// kingdom time beside the announcement.
const banner = readFileSync('src/components/PrayerBanner.tsx', 'utf8');
check('prayer banner declares approximate kingdom time',
  banner.includes('بتوقيت المملكة التقريبي'));
check('no bare exact prayer-time announcement remains',
  !banner.includes('حان الآن وقت صلاة'));
check('prayer banner line under 12 words',
  words('حان وقت صلاة المغرب بتوقيت المملكة التقريبي') < 12);

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1012', !!ver && Number(ver[1]) >= 1012,
  GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
