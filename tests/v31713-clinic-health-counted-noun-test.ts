// V3.1713 — clinic/health faces printed one fixed counted form
// for every patient/unit/month count («3 مريضًا», «2 وحدة»,
// «11 أشهر», «2 مرات»), while the counted noun 3-10 takes the
// plural, 2 the dual and 11-99 the accusative singular. Now via
// countedNounAr patientsCountAr/unitsCountAr/monthsCountAr/
// timesCountAr («3 مرضى», «2 وحدتان», «11 شهر», «2 مرتين»).
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import {
  clinicLastMonthLinesAr,
  formatCitizenCardHealth,
  getClinicPanelView,
  type ClinicPanelView,
} from '../src/game/health';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1713, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31713-clinic-health-counted-noun-test.ts'"));

// Clinic last-month / needing-medicine lines, every form.
const fake = (treated: number, waiting: number, need: number, mild: number) =>
  clinicLastMonthLinesAr({
    hasLastMonthRecord: true,
    treatedLastMonth: treated,
    waitingLastMonth: waiting,
    kingdomNeedingMedicine: need,
    kingdomNoMedicineNeeded: mild,
  } as ClinicPanelView);
const lines = fake(3, 2, 5, 11);
ok('treated 3 plural', lines.includes('اتعالج الشهر اللي فات: 3 مرضى'), lines.join(' | '));
ok('waiting 2 dual', lines.includes('استنى من غير علاج: 2 مريضان'), lines.join(' | '));
ok('needing 5 plural', lines.includes('محتاج دواء: 5 مرضى'), lines.join(' | '));
ok('mild 11 accusative', lines.includes('خفيف مش محتاج دواء: 11 مريضًا'), lines.join(' | '));
const lines1 = fake(1, 0, 1, 0);
ok('treated 1 singular', lines1.includes('اتعالج الشهر اللي فات: 1 مريض'), lines1.join(' | '));
ok('needing 1 singular', lines1.includes('محتاج دواء: 1 مريض'), lines1.join(' | '));

// Restock line: stock 20 of 24 -> missing 4 units (plural);
// treasury 4 gold affords 2 of a 14-unit shortage (dual).
function view(stock: number, treasuryGold: number) {
  const s = createFreshGameState(21);
  const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId) ?? s.cubes[0];
  cube.owner = 'player';
  cube.themeId = 'clinic';
  cube.secondThemeId = null;
  cube.degraded = false;
  const key = makeSlotKey(cube.id, 0);
  return getClinicPanelView({
    cubes: s.cubes,
    citizens: s.citizens,
    health: { clinicStock: { [key]: stock }, clinicLastMonth: {} },
    staffedSlots: new Set([key]),
    cubeId: cube.id,
    slot: 0,
    totalMonths: s.totalMonths,
    treasuryGold,
  });
}
const missing4 = view(20, 100).restockLineAr ?? '';
ok('missing 4 units plural', missing4.includes('دواء ناقص 4 وحدات'), missing4);
const afford2 = view(10, 4).restockLineAr ?? '';
ok('affordable 2 units dual', afford2.includes('هيتشري 2 وحدتان بس'), afford2);

// Citizen card: sick 11 months, treated twice, medicine 2 units.
const s = createFreshGameState(21);
const citizen = s.citizens[0];
citizen.illness = {
  diseaseId: 'pneumonia',
  contractedMonth: s.totalMonths - 11,
  monthsSick: 11,
  stage: 1 as const,
  treatedMonths: 2,
  origin: 'contagion' as const,
} as never;
const card = formatCitizenCardHealth(citizen, s.totalMonths);
ok('sick 11 months accusative',
  (card.illnessLineAr ?? '').includes('منذ 11 شهر'), card.illnessLineAr ?? 'null');
ok('treated twice dual',
  (card.treatmentLineAr ?? '').includes('اتعالج في العيادة 2 مرتين'),
  card.treatmentLineAr ?? 'null');
ok('medicine 2 units dual',
  (card.treatmentLineAr ?? '').includes('دواؤه 2 وحدتان'),
  card.treatmentLineAr ?? 'null');

// Source scan: no raw fixed counted forms left on the health face.
const src = readFileSync('src/game/health.ts', 'utf8');
ok('no raw patient form', !/\} مريضًا`/.test(src) && !/\} مريض\)`/.test(src));
ok('no raw unit form', !/\} وحدة/.test(src));
ok('no raw point form', !/\} نقطة/.test(src));

// Every rendered line under 12 words.
const allLines = [...lines, ...lines1,
  ...missing4.split('\n'), ...afford2.split('\n'),
  ...(card.illnessLineAr ?? '').split('\n'),
  ...(card.treatmentLineAr ?? '').split('\n')];
ok('every clinic line under 12 words',
  allLines.every((l) => words(l) < 12),
  allLines.filter((l) => words(l) >= 12).join(' | '));

// 60-tick simulation stays sound.
let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
