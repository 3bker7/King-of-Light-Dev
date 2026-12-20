// V3.1534 — treasury silver settles in half steps up to 99.5
// (hydrate keeps the half), but the clinic medicine face floored
// it at 99: treasury 1 gold + 99.5 silver lacks HALF a silver for
// a 2-gold unit, yet the face hid the half and said «ناقص 1 فضة».
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { getClinicPanelView } from '../src/game/health';
import { makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1534, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31534-clinic-half-silver-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const cubes = base.cubes.map((c: any, i: number) =>
  i === 9 ? { ...c, owner: 'player', themeId: 'clinic', degraded: false } : c);
const sick = {
  ...base.citizens[0],
  illness: {
    diseaseId: 'flu', contractedMonth: base.totalMonths - 1,
    monthsSick: 1, stage: 1, treatedThisMonth: false,
  },
};
const view = (over: any = {}) => getClinicPanelView({
  cubes,
  citizens: [sick],
  health: { clinicStock: { '9:0': 0 }, clinicLastMonth: {} },
  staffedSlots: new Set([makeSlotKey(9, 0)]),
  cubeId: 9,
  slot: 0,
  totalMonths: base.totalMonths,
  treasuryGold: 1,
  treasurySilver: 99.5,
  ...over,
} as any);

const half: any = view();
ok('blocker names treasury half silver',
  !!half.blockerAr && half.blockerAr.includes('1 ذهب و99.5 فضة'),
  half.blockerAr);
ok('blocker names half-silver shortfall',
  !!half.blockerAr && half.blockerAr.includes('ناقص 0.5 فضة'),
  half.blockerAr);
ok('restock line names exact half shortfall',
  !!half.restockLineAr && half.restockLineAr.includes('ناقص 46 ذهب و0.5 فضة'),
  half.restockLineAr);

const forged: any = view({ treasurySilver: 5000 });
ok('forged purse clamped at 99.5',
  !!forged.blockerAr && forged.blockerAr.includes('1 ذهب و99.5 فضة'),
  forged.blockerAr);

const whole: any = view({ treasurySilver: 99 });
ok('whole silver unchanged',
  !!whole.blockerAr && whole.blockerAr.includes('1 ذهب و99 فضة') &&
  whole.blockerAr.includes('ناقص 1 فضة'),
  whole.blockerAr);

for (const text of [half.blockerAr, half.restockLineAr]) {
  if (!text) continue;
  for (const part of text.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31534 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
