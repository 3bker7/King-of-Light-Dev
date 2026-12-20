// V3.1515 — clinic medicine face read whole treasury gold only:
// treasury 1 gold + 99 silver lacks ONE silver for a 2-gold unit,
// but blocker said «الخزينة فيها 1 ذهب — ناقص 1 ذهب», hiding
// the 99 silver. Restock shortfall likewise whole-gold only.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1515, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31515-clinic-medicine-treasury-silver-test.ts'"));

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
  treasurySilver: 99,
  ...over,
} as any);

const mixed: any = view();
ok('blocker names treasury gold and silver',
  !!mixed.blockerAr && mixed.blockerAr.includes('1 ذهب و99 فضة'),
  mixed.blockerAr);
ok('blocker names one-silver shortfall',
  !!mixed.blockerAr && mixed.blockerAr.includes('ناقص 1 فضة'),
  mixed.blockerAr);
ok('restock line names exact shortfall',
  !!mixed.restockLineAr && mixed.restockLineAr.includes('ناقص 46 ذهب و1 فضة'),
  mixed.restockLineAr);

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('clinic lines render with breaks',
  inspector.includes('clinicView.restockLineAr') &&
  (inspector.match(/whitespace-pre-line/g) ?? []).length > 0 &&
  /restockLineAr[\s\S]{0,200}whitespace-pre-line|whitespace-pre-line[\s\S]{0,200}restockLineAr/.test(inspector));

const wholeOnly: any = view({ treasuryGold: 1, treasurySilver: 0 });
ok('whole gold shortfall stays gold',
  !!wholeOnly.blockerAr && wholeOnly.blockerAr.includes('ناقص 1 ذهب'),
  wholeOnly.blockerAr);

for (const text of [mixed.blockerAr, mixed.restockLineAr, wholeOnly.blockerAr]) {
  if (!text) continue;
  for (const part of text.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(text), text);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31515 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
