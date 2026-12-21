// V3.2055 — clinic/shop and clinic-panel needing-medicine lines
// printed a fixed singular «محتاج» before every count («محتاج دواء
// العيادة: 2 مريضان», «مرض خفيف مش محتاج دواء: 3 مرضى», «محتاج
// دواء: 0 مريض»), while the counted noun itself agrees and the
// clothing needing lines agree via countedVerbAr since V3.2006.
// Now counted the same way («محتاجان» 2, «محتاجين» 0/3, singular
// kept at 1/11), matching counted headers V3.2013–V3.2054.
// Display only; no clinic, medicine or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { countedVerbAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  clinicLastMonthLinesAr,
  type ClinicPanelView,
} from '../src/game/health';
import { makeSlotKey } from '../src/game/production';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2055, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32055-clinic-needing-medicine-agreement-test.ts'"));

const shopSrc = readFileSync('src/game/clinicShopView.ts', 'utf8');
ok('source clinic needing counted',
  shopSrc.includes(
    "countedVerbAr(needingMedicine, 'محتاج', 'محتاجان', 'محتاجين')"));
ok('source clinic mild counted',
  shopSrc.includes(
    "countedVerbAr(noMedicineNeeded, 'محتاج', 'محتاجان', 'محتاجين')"));
ok('source fixed singular gone',
  !shopSrc.includes('محتاج دواء العيادة: ${patientsCountAr(needingMedicine)}') &&
  !shopSrc.includes('مش محتاج دواء: ${patientsCountAr(noMedicineNeeded)}'));
const healthSrc = readFileSync('src/game/health.ts', 'utf8');
ok('source panel needing counted',
  healthSrc.includes(
    "countedVerbAr(view.kingdomNeedingMedicine, 'محتاج', 'محتاجان', 'محتاجين')"));
ok('source panel mild counted',
  healthSrc.includes(
    "countedVerbAr(view.kingdomNoMedicineNeeded, 'محتاج', 'محتاجان', 'محتاجين')") &&
  healthSrc.includes(
    "countedVerbAr(view.kingdomNoMedicineNeeded, 'خفيف', 'خفيفان', 'خفيفين')"));
ok('source panel fixed singular gone',
  !healthSrc.includes('`محتاج دواء: ${patientsCountAr(view.kingdomNeedingMedicine)}`') &&
  !healthSrc.includes('`خفيف مش محتاج دواء: ${patientsCountAr(view.kingdomNoMedicineNeeded)}`'));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shopCube = fresh.cubes.find((c) => c.themeId === 'shop')!;
const emptyCube = fresh.cubes.find(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
)!;
const base = fresh.citizens[0];
const segsFor = (need: number, mild: number, shop = false) => {
  const sick = [
    ...Array.from({ length: need }, (_, i) => ({
      ...base, id: `need-${i}`,
      illness: { diseaseId: 'flu' as const, contractedMonth: 0, monthsSick: 1, treatedMonths: 0, origin: 'contagion' as const },
    })),
    ...Array.from({ length: mild }, (_, i) => ({
      ...base, id: `mild-${i}`,
      illness: { diseaseId: 'common_cold' as const, contractedMonth: 9, monthsSick: 1, treatedMonths: 0, origin: 'contagion' as const },
    })),
  ];
  const state: GameState = {
    ...fresh,
    totalMonths: 10,
    citizens: sick as GameState['citizens'],
    cubes: fresh.cubes.map((c) =>
      c.id === emptyCube.id ? { ...c, themeId: 'clinic' as const } : c
    ),
    health: {
      clinicStock: { [makeSlotKey(emptyCube.id, 0)]: 5 },
      clinicLastMonth: { [makeSlotKey(emptyCube.id, 0)]: { treated: 3, waiting: 2 } },
    },
  };
  const view = clinicShopMedicineDoctorShelfView(
    state, shop ? shopCube.id : emptyCube.id, 0, true);
  return view.linesAr.flatMap((l) => l.split('\n'));
};

ok('clinic needing 2 dual',
  segsFor(2, 11).includes('محتاجان دواء العيادة: 2 مريضان'),
  segsFor(2, 11).join(' | '));
ok('clinic mild 11 singular kept',
  segsFor(2, 11).includes('مرض خفيف مش محتاج دواء: 11 مريضًا'),
  segsFor(2, 11).join(' | '));
ok('clinic needing 0 plural',
  segsFor(0, 3).includes('محتاجين دواء العيادة: 0 مريض'),
  segsFor(0, 3).join(' | '));
ok('clinic mild 3 plural',
  segsFor(0, 3).includes('مرض خفيف مش محتاجين دواء: 3 مرضى'),
  segsFor(0, 3).join(' | '));
ok('clinic needing 1 singular kept',
  segsFor(1, 2).includes('محتاج دواء العيادة: 1 مريض'),
  segsFor(1, 2).join(' | '));
ok('clinic mild 2 dual',
  segsFor(1, 2).includes('مرض خفيف مش محتاجان دواء: 2 مريضان'),
  segsFor(1, 2).join(' | '));
ok('shop needing 2 dual',
  segsFor(2, 3, true).includes('محتاجان دواء: 2 مريضان'),
  segsFor(2, 3, true).join(' | '));
ok('shop mild 3 plural',
  segsFor(2, 3, true).includes('مرض خفيف مش محتاجين دواء: 3 مرضى.'),
  segsFor(2, 3, true).join(' | '));

const panel = (need: number, mild: number) =>
  clinicLastMonthLinesAr({
    hasLastMonthRecord: true,
    treatedLastMonth: 3,
    waitingLastMonth: 2,
    kingdomNeedingMedicine: need,
    kingdomNoMedicineNeeded: mild,
  } as ClinicPanelView);
ok('panel needing 2 dual',
  panel(2, 3).includes('محتاجان دواء: 2 مريضان'), panel(2, 3).join(' | '));
ok('panel mild 3 plural',
  panel(2, 3).includes('خفيفين مش محتاجين دواء: 3 مرضى'),
  panel(2, 3).join(' | '));
ok('panel needing 0 plural',
  panel(0, 11).includes('محتاجين دواء: 0 مريض'), panel(0, 11).join(' | '));
ok('panel mild 11 singular kept',
  panel(0, 11).includes('خفيف مش محتاج دواء: 11 مريضًا'),
  panel(0, 11).join(' | '));
ok('panel needing 1 singular kept',
  panel(1, 2).includes('محتاج دواء: 1 مريض'), panel(1, 2).join(' | '));
ok('panel mild 2 dual',
  panel(1, 2).includes('خفيفان مش محتاجان دواء: 2 مريضان'),
  panel(1, 2).join(' | '));

const form = (n: number) =>
  countedVerbAr(n, 'محتاج', 'محتاجان', 'محتاجين');
ok('forms 0/1/2/3/11',
  form(0) === 'محتاجين' && form(1) === 'محتاج' &&
  form(2) === 'محتاجان' && form(3) === 'محتاجين' &&
  form(11) === 'محتاج');
ok('lines under 12 words',
  [...segsFor(2, 11), ...segsFor(0, 3), ...panel(2, 3)]
    .every((l) => words(l) < 12));

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
