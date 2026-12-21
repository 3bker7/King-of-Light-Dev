// V3.1972 — the labor office's stale-record line printed a
// fixed plural adjective after every count («1 قيد عمل قديم،
// مش محسوبين شغل»): the adjective never agreed with the
// singular. Now countedVerbAr (V3.1812) carries it («محسوب
// شغل» / «محسوبان شغل» / «محسوبين شغل»). Display only; no
// stale count or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { jobsSkillUnemploymentView } from '../src/game/laborOffice';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1972, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31972-labor-stale-record-adjective-test.ts'"));

const fresh: any = createFreshGameState(Date.UTC(2026, 11, 15, 12));
const TM = fresh.totalMonths;
const palaceCube = fresh.cubes.find((c: any) => c.themeId === 'palace');
function staleLine(count: number): string {
  const citizens = Array.from({ length: count }, (_, i) => ({
    ...fresh.citizens[0],
    id: 9200 + i,
    spouseId: null, parentIds: null,
    jobCubeId: palaceCube.id, jobSlot: 0,
    jobThemeId: 'farm', employerId: null,
    homeCubeId: palaceCube.id, hotelCubeId: null,
    householdId: 9200 + i, housingRequestMonth: null,
    birthMonth: TM - 30, cvFiled: false, cvFiledMonth: null,
    skills: undefined,
  }));
  const view = jobsSkillUnemploymentView(citizens, fresh.cubes, count, TM);
  return view.linesAr.find((l: string) => l.includes('مش محسوب')) ?? '';
}

ok('singular adjective agrees', staleLine(1)
  === '1 قيد عمل قديم، مش محسوب شغل.', staleLine(1));
ok('dual adjective agrees', staleLine(2)
  === '2 قيدا عمل قديمان، مش محسوبان شغل.', staleLine(2));
ok('plural adjective agrees', staleLine(3)
  === '3 قيود عمل قديمة، مش محسوبين شغل.', staleLine(3));
ok('eleven back to singular', staleLine(11)
  === '11 قيد عمل قديمًا، مش محسوب شغل.', staleLine(11));
ok('stale line under 12 words',
  [1, 2, 3, 11].every((n) =>
    staleLine(n).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/laborOffice.ts', 'utf8');
ok('source uses agreeing adjective helper',
  src.includes("countedVerbAr(counts.staleRecords, 'محسوب شغل',"));
ok('no fixed plural adjective after count',
  !src.includes('مش محسوبين شغل.`'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31972 OK ${pass}/${pass}` : `v31972 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
