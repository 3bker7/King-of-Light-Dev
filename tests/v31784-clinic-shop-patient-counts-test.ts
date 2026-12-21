// V3.1784 — clinic/shop card printed bare patient counts with a
// fixed singular verb («منهم 2 محتاج دواء العيادة و11 مرضه
// خفيف», «اتعالج هنا 3», «واستنى 2 من غير علاج»), while the
// counted noun 2 takes the dual, 3-10 the plural and 11-99 the
// accusative singular. Now label lines via patientsCountAr from
// the countedNounAr family (V3.1689), matching the health panel
// faces. Display only, no number changed.
import { readFileSync } from 'node:fs';
import { clinicShopMedicineDoctorShelfView } from '../src/game/clinicShopView';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1784, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31784-clinic-shop-patient-counts-test.ts'"));

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const shopCube = fresh.cubes.find((c) => c.themeId === 'shop')!;
const emptyCube = fresh.cubes.find(
  (c) => c.owner === 'player' && !c.themeId && !c.secondThemeId
)!;

// 2 flu (needs medicine, past incubation) + 11 common cold (mild).
const base = fresh.citizens[0];
const sick = [
  ...Array.from({ length: 2 }, (_, i) => ({
    ...base, id: `need-${i}`,
    illness: { diseaseId: 'flu' as const, contractedMonth: 0, monthsSick: 1, treatedMonths: 0, origin: 'contagion' as const },
  })),
  ...Array.from({ length: 11 }, (_, i) => ({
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

const clinic = clinicShopMedicineDoctorShelfView(state, emptyCube.id, 0, true);
const clinicSegs = clinic.linesAr.flatMap((l) => l.split('\n'));
ok('needing/mild counts read live',
  clinic.needingMedicine === 2 && clinic.noMedicineNeeded === 11,
  `${clinic.needingMedicine}/${clinic.noMedicineNeeded}`);
ok('clinic needing 2 dual',
  clinicSegs.includes('محتاجان دواء العيادة: 2 مريضان'), clinicSegs.join(' | '));
ok('clinic mild 11 accusative',
  clinicSegs.includes('مرض خفيف مش محتاج دواء: 11 مريضًا'), clinicSegs.join(' | '));
ok('treated 3 plural',
  clinicSegs.includes('الشهر اللي فات اتعالج هنا: 3 مرضى'), clinicSegs.join(' | '));
ok('waiting 2 dual',
  clinicSegs.includes('استنى من غير علاج: 2 مريضان.'), clinicSegs.join(' | '));
ok('no bare clinic patient faces',
  !clinicSegs.some((s) => /منهم \d+ محتاج|اتعالج هنا \d+$|واستنى \d+ من/.test(s)),
  clinicSegs.join(' | '));

const shop = clinicShopMedicineDoctorShelfView(state, shopCube.id, 0, true);
const shopSegs = shop.linesAr.flatMap((l) => l.split('\n'));
ok('shop needing 2 dual',
  shopSegs.includes('محتاجان دواء: 2 مريضان'), shopSegs.join(' | '));
ok('shop mild 11 accusative',
  shopSegs.includes('مرض خفيف مش محتاج دواء: 11 مريضًا.'), shopSegs.join(' | '));

for (const seg of [...clinicSegs, ...shopSegs])
  ok(`line under 12 words: ${seg.slice(0, 40)}`, words(seg) < 12, seg);

const src = readFileSync('src/game/clinicShopView.ts', 'utf8');
ok('source has no bare needing face',
  !src.includes('${needingMedicine} محتاج') &&
  !src.includes('${clinic.treatedLastMonth}\\n') &&
  !src.includes('${clinic.waitingLastMonth} من'));

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
