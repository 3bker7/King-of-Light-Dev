// V3.1970 — the population summary's build-a-clinic line
// printed a fixed plural verb after every patient count
// («فيه 1 مريض — ابنِ عيادة عشان يتعالجوا», «2 مريضان …
// يتعالجوا»): the verb never agreed with the singular or
// the dual. Now countedVerbAr (V3.1812) carries it
// («يتعالج» / «يتعالجا» / «يتعالجوا»).
// Display only; no sick count or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { populationDashboard } from '../src/game/hudDetails';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1970, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31970-sick-summary-treated-verb-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
// Sick children/pensioners, housed, no clinic, level 2 (clinic
// unlocked): nobody homeless or unemployed, so the summary
// reaches the build-a-clinic sick branch.
function summaryLine(sick: number): string {
  const cubes = base.cubes.map((c: any, i: number) => i === 1
    ? { ...c, owner: 'player', themeId: 'house', secondThemeId: 'house' }
    : { ...c, themeId: null, secondThemeId: null });
  const citizens = Array.from({ length: sick }, (_, i) => ({
    ...base.citizens[i % base.citizens.length],
    id: 9000 + i,
    birthMonth: base.totalMonths - (i % 2 === 0 ? 10 : 70),
    homeCubeId: base.cubes[1].id, hotelCubeId: null, spouseId: null,
    illness: { kind: 'cold', stage: 1 },
    jobCubeId: null, jobThemeId: null, jobSlot: null, employerId: null,
  }));
  const dash = populationDashboard({
    ...base, cubes, citizens, population: citizens.length, level: 2,
  });
  return dash.adviceAr;
}

ok('singular verb agrees', summaryLine(1)
  === 'فيه 1 مريض — ابنِ عيادة عشان يتعالج.', summaryLine(1));
ok('dual verb agrees', summaryLine(2)
  === 'فيه 2 مريضان — ابنِ عيادة عشان يتعالجا.', summaryLine(2));
ok('plural verb agrees', summaryLine(3)
  === 'فيه 3 مرضى — ابنِ عيادة عشان يتعالجوا.', summaryLine(3));
ok('eleven back to singular', summaryLine(11)
  === 'فيه 11 مريضًا — ابنِ عيادة عشان يتعالج.', summaryLine(11));
ok('summary line under 12 words',
  [1, 2, 3, 11].every((n) =>
    summaryLine(n).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/hudDetails.ts', 'utf8');
ok('source uses agreeing verb helper',
  src.includes("countedVerbAr(sick, 'يتعالج', 'يتعالجا', 'يتعالجوا')"));
ok('no fixed plural verb after count',
  !src.includes('ابنِ عيادة عشان يتعالجوا.`'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31970 OK ${pass}/${pass}` : `v31970 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
