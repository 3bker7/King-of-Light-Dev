// V3.1668 — clinic patient counts printed bare with no unit:
// treated/waiting last month and needing-medicine/mild counts all
// ended in naked numbers, while advisor lines name «مرضى» and the
// restock line beside them names «وحدة» for medicine. The
// affordable-restock count was bare too. Name patients/units.
// Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import {
  clinicLastMonthLinesAr,
  getClinicPanelView,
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1668, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31668-clinic-count-units-test.ts'"));

function view(treasuryGold: number) {
  const s = createFreshGameState(21);
  const cube = s.cubes.find((c) => c.owner === 'player' && !c.themeId) ?? s.cubes[0];
  cube.owner = 'player';
  cube.themeId = 'clinic';
  cube.secondThemeId = null;
  cube.degraded = false;
  const illness = (diseaseId: string) => ({
    diseaseId,
    contractedMonth: s.totalMonths - 2,
    monthsSick: 1,
    stage: 1 as const,
    treatedMonths: 0,
    origin: 'onset' as const,
  });
  if (s.citizens[0]) s.citizens[0].illness = illness('flu');
  if (s.citizens[1]) s.citizens[1].illness = illness('common_cold');
  const key = makeSlotKey(cube.id, 0);
  return getClinicPanelView({
    cubes: s.cubes,
    citizens: s.citizens,
    health: {
      clinicStock: { [key]: 10 },
      clinicLastMonth: { [key]: { treated: 3, waiting: 2 } },
    },
    staffedSlots: new Set([key]),
    cubeId: cube.id,
    slot: 0,
    totalMonths: s.totalMonths,
    treasuryGold,
  });
}

const v = view(100);
const lines = clinicLastMonthLinesAr(v);
ok('treated names patients',
  lines.some((l) => /^اتعالج الشهر اللي فات: 3 مرضى$/.test(l)),
  lines.join(' | '));
ok('waiting names patients',
  lines.some((l) => /^استنى من غير علاج: 2 مريضان$/.test(l)),
  lines.join(' | '));
ok('needing medicine names patients',
  lines.some((l) => /^محتاج دواء: \d+ (مريض|مريضان|مرضى|مريضًا)$/.test(l)),
  lines.join(' | '));
ok('mild names patients',
  lines.some((l) => /^خفيف مش محتاج دواء: \d+ (مريض|مريضان|مرضى|مريضًا)$/.test(l)),
  lines.join(' | '));

// Stock 10 of 24, price 2 gold: treasury 4 gold affords 2 units.
const poor = view(4);
ok('affordable restock names units',
  (poor.restockLineAr ?? '').includes('هيتشري 2 وحدتان بس'),
  poor.restockLineAr ?? 'null');

const allLines = [...lines, ...(poor.restockLineAr ?? '').split('\n')];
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
