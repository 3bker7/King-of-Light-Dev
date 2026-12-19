// V3.969 — clinic/shop + mosque claims verified by execution.
// Medicine is clinic stock only: no named pharmacy, not a shelf
// good, and a full shelf with no seller sells nothing (the
// unstaffed shop is not a point of sale at all). Prayer times
// come from a fixed monthly table with Maghrib at game sunset,
// so every prayer grid must declare approximate kingdom times,
// never precise sharia times. No economy change.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { mosquePrayerSatisfactionExistenceView } from '../src/game/mosqueView';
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
const segmentsUnder12 = (lines: string[]) =>
  lines.every((l) => l.split('\n').every((seg) => words(seg) < 12));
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

// Shop execution: unstaffed shop is no point of sale; staffed is.
const shop = withTheme('shop');
const citizenIds = new Set<number>(fresh.citizens.map((c: any) => c.id));
const unstaffedPos = listFoodPointsOfSale(shop.state.cubes, new Set(), citizenIds)
  .filter((p) => p.cubeId === shop.id);
check('unstaffed shop sells nothing by execution', unstaffedPos.length === 0,
  JSON.stringify(unstaffedPos));
const staffedPos = listFoodPointsOfSale(
  shop.state.cubes, new Set([makeSlotKey(shop.id, 0)]), citizenIds)
  .filter((p) => p.cubeId === shop.id);
check('staffed shop is a point of sale by execution', staffedPos.length === 1);

// Clinic/shop face: no pharmacy, medicine not shelf good,
// full shelf without seller declared not buying now.
const clinic = withTheme('clinic');
for (const staffed of [true, false]) {
  const cv = clinicShopMedicineDoctorShelfView(clinic.state, clinic.id, 0, staffed);
  const ct = cv.linesAr.join('\n');
  check(`clinic declares no pharmacy/shelf medicine (staffed=${staffed})`,
    ct.includes('مفيش صيدلية مسماة') &&
    ct.includes('الدواء مش سلعة على رف المحل'), ct);
  check(`clinic segments under 12 words (staffed=${staffed})`,
    segmentsUnder12(cv.linesAr),
    cv.linesAr.filter((l) => !segmentsUnder12([l])).join(' | '));
  const sv = clinicShopMedicineDoctorShelfView(shop.state, shop.id, 0, staffed);
  const st = sv.linesAr.join('\n');
  check(`shop declares medicine/pharmacy limits (staffed=${staffed})`,
    st.includes('مفيش صيدلية مسماة') &&
    st.includes('الدواء: مش سلعة على رف المحل'), st);
  check(`shop segments under 12 words (staffed=${staffed})`,
    segmentsUnder12(sv.linesAr),
    sv.linesAr.filter((l) => !segmentsUnder12([l])).join(' | '));
}
const shopUnstaffed = clinicShopMedicineDoctorShelfView(shop.state, shop.id, 0, false);
check('shop declares full shelf without seller is not buying now',
  shopUnstaffed.linesAr.join('\n').includes(
    'مش معناه إن المواطنين بيشتروا دلوقتي'),
  shopUnstaffed.linesAr.join(' | '));

// Prayer execution: fixed monthly table, Maghrib at sunset 1080,
// same month same times regardless of day within the month.
const day1 = getPrayerTimesForDay(1);
const day29 = getPrayerTimesForDay(29);
check('prayer times fixed within month by execution',
  JSON.stringify(day1) === JSON.stringify(day29));
check('maghrib fixed at game sunset by execution',
  day1.find((p) => p.key === 'maghrib')?.minute === 1080 &&
  getPrayerTimesForDay(200).find((p) => p.key === 'maghrib')?.minute === 1080);
const mosque = withTheme('mosque');
const mv = mosquePrayerSatisfactionExistenceView(mosque.state, mosque.id, 0);
check('mosque declares approximate, not precise sharia times',
  mv.linesAr.includes('مواقيت مملكة تقريبية، مش شرعية دقيقة.'),
  mv.linesAr.join(' | '));
check('mosque lines under 12 words',
  mv.linesAr.every((l) => words(l) < 12),
  mv.linesAr.filter((l) => words(l) >= 12).join(' | '));

// Face defect: both prayer grids (mosque + palace) in Inspector
// must carry the approximate declaration beside the grid itself,
// not only in a card below / one of the two grids.
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const gridCount = inspector.split('مواقيت الصلاة اليوم').length - 1;
const declCount =
  inspector.split('مواقيت مملكة تقريبية، مش شرعية دقيقة').length - 1;
check('every prayer grid declares approximate times beside it',
  gridCount >= 2 && declCount >= gridCount,
  `grids=${gridCount} declarations=${declCount}`);

check('version stamp at least V3.969', Number(GAME_VERSION.split('.')[1]) >= 969, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
