// V3.985 — clinic/shop + mosque/prayer claims re-verified.
// Medicine is clinic stock only (no named pharmacy, not a shop
// shelf good, unstaffed shop is no point of sale); prayer times
// are a fixed monthly table with Maghrib at game sunset, so no
// face may present them as precise sharia times. No economy
// change, no Firebase publishing.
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

// Execution: unstaffed shop sells nothing; staffed is a sale point.
const shop = withTheme('shop');
const citizenIds = new Set<number>(fresh.citizens.map((c: any) => c.id));
check('unstaffed shop is no point of sale by execution',
  listFoodPointsOfSale(shop.state.cubes, new Set(), citizenIds)
    .filter((p) => p.cubeId === shop.id).length === 0);
check('staffed shop is a point of sale by execution',
  listFoodPointsOfSale(shop.state.cubes,
    new Set([makeSlotKey(shop.id, 0)]), citizenIds)
    .filter((p) => p.cubeId === shop.id).length === 1);

// Face: clinic/shop cards declare the limits.
const clinic = withTheme('clinic');
for (const staffed of [true, false]) {
  const ct = clinicShopMedicineDoctorShelfView(
    clinic.state, clinic.id, 0, staffed).linesAr.join('\n');
  check(`clinic declares no pharmacy/shelf medicine (staffed=${staffed})`,
    ct.includes('مفيش صيدلية مسماة') &&
    ct.includes('الدواء مش سلعة على رف المحل'), ct);
  const st = clinicShopMedicineDoctorShelfView(
    shop.state, shop.id, 0, staffed).linesAr.join('\n');
  check(`shop declares medicine/pharmacy limits (staffed=${staffed})`,
    st.includes('مفيش صيدلية مسماة') &&
    st.includes('الدواء: مش سلعة على رف المحل'), st);
}
check('shop declares full shelf without seller is not buying now',
  clinicShopMedicineDoctorShelfView(shop.state, shop.id, 0, false)
    .linesAr.join('\n')
    .includes('مش معناه إن المواطنين بيشتروا دلوقتي'));

// Face defect 1: the standalone clinic help card («العيادة
// والدواء») said imported medicine with no no-pharmacy /
// not-shelf declaration beside it.
const chains = readFileSync('src/game/chains.ts', 'utf8');
const cardStart = chains.indexOf("titleAr: 'العيادة والدواء'");
const card = cardStart >= 0 ? chains.slice(cardStart, cardStart + 400) : '';
check('clinic help card declares no named pharmacy',
  card.includes('مفيش صيدلية مسماة'), card);
check('clinic help card declares medicine is not shelf good',
  card.includes('مش سلعة رف محل'), card);
const cardStrings = [...card.matchAll(/'([^']*)'/g)].map((m) => m[1]);
check('clinic help card segments under 12 words',
  cardStrings.slice(0, 3).every((s) =>
    s.split('\\n').every((seg) => words(seg) < 12)),
  cardStrings.join(' | '));

// Execution: fixed monthly table, Maghrib at sunset 1080.
check('prayer times fixed within month by execution',
  JSON.stringify(getPrayerTimesForDay(1)) ===
  JSON.stringify(getPrayerTimesForDay(29)));
check('maghrib fixed at game sunset by execution',
  getPrayerTimesForDay(1).find((p) => p.key === 'maghrib')?.minute === 1080 &&
  getPrayerTimesForDay(200).find((p) => p.key === 'maghrib')?.minute === 1080);
const mosque = withTheme('mosque');
check('mosque declares approximate, not precise sharia times',
  mosquePrayerSatisfactionExistenceView(mosque.state, mosque.id, 0)
    .linesAr.includes('مواقيت مملكة تقريبية، مش شرعية دقيقة.'));
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
check('every prayer grid declares approximate times beside it',
  (inspector.split('مواقيت مملكة تقريبية، مش شرعية دقيقة').length - 1) >=
  (inspector.split('مواقيت الصلاة اليوم').length - 1));

// Face defect 2: top-bar next-prayer line presented an exact
// time with no approximate declaration beside it.
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
check('top-bar next prayer declares approximate time',
  topBar.includes('الصلاة القادمة تقريبيًا:'), '');
check('top-bar has no bare exact next-prayer line',
  !topBar.includes('`الصلاة القادمة: ${nextPrayer.nameAr}'), '');

const [vmaj, vmin] = GAME_VERSION.replace('V', '').split('.').map(Number);
check('version stamp at least V3.985',
  vmaj > 3 || (vmaj === 3 && vmin >= 985), GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
