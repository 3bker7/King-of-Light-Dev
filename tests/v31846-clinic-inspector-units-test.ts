// V3.1846 — clinic inspector line printed medicine stock/capacity as a
// bare ratio («الدواء الموجود: 2/3») and sick count bare («المرضى
// دلوقتي: 2»); name units/patients via existing helpers, each fact
// on its own line under 12 words. Display only.
import { readFileSync } from 'node:fs';
import { countedVerbAr, patientsCountAr, unitsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1846, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31846-clinic-inspector-units-test.ts'"));

const medCases: Array<[number, number, string]> = [
  [0, 1, 'الدواء الموجود: 0 وحدة من 1 وحدة'],
  [2, 3, 'الدواء الموجود: 2 وحدتان من 3 وحدات'],
  [3, 11, 'الدواء الموجود: 3 وحدات من 11 وحدة'],
];
for (const [stock, cap, want] of medCases) {
  const got = `الدواء الموجود: ${unitsCountAr(stock)} من ${unitsCountAr(cap)}`;
  ok(`medicine ${stock}/${cap}`, got === want, got);
  ok(`medicine ${stock}/${cap} under 12 words`, words(got) < 12, got);
}
const sickCases: Array<[number, string]> = [
  [1, 'المريض دلوقتي: 1 مريض'],
  [2, 'المريضان دلوقتي: 2 مريضان'],
  [3, 'المرضى دلوقتي: 3 مرضى'],
  [11, 'المريض دلوقتي: 11 مريضًا'],
];
for (const [n, want] of sickCases) {
  const got = `${countedVerbAr(n, 'المريض', 'المريضان', 'المرضى')} دلوقتي: ${patientsCountAr(n)}`;
  ok(`sick ${n}`, got === want, got);
  ok(`sick ${n} under 12 words`, words(got) < 12, got);
}

const src = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('medicine names units both sides',
  src.includes('الدواء الموجود: {unitsCountAr(clinicView.stock)} من {unitsCountAr(clinicView.capacity)}'));
ok('sick names patients',
  src.includes("countedVerbAr(clinicView.kingdomSick, 'المريض', 'المريضان', 'المرضى')} دلوقتي: {patientsCountAr(clinicView.kingdomSick)}"));
ok('no bare medicine ratio', !src.includes('{clinicView.stock}/{clinicView.capacity}'));
ok('no bare sick count', !src.includes('المرضى دلوقتي: {clinicView.kingdomSick}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
