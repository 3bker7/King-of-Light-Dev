// V3.1412 — eleven newer chain buildings had no no-workers
// sentence of their own, so an unstaffed coal mine (or orchard,
// apiary, steel furnace...) was named «مزرعة القمح واقفة: لا
// يوجد عمال» — the wheat farm's sentence — in its panel and
// the daily advisor summary. Each now names itself and its
// incomplete crew (a partial crew is seated and paid, V3.422,
// so «no workers» would still lie), with the population/labor
// remedies its sentence names. The daily summary's non-chain
// line likewise called a partial crew «بلا عمال — لا أحد
// يعمل»; it now counts the real short crew.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeDailyBriefing } from '../src/game/advisor';
import { getChainBuildingStatus } from '../src/game/chains';
import { computeStaffing, makeSlotKey } from '../src/game/production';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1412, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31412-incomplete-crew-name-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) => ({
  ...c, themeId: null, secondThemeId: null,
  privateOwnerId: null, degraded: false,
}));
const first = emptyCubes.findIndex((c: any) => c.owner === 'player');

// Every chain theme that fell back to the wheat farm sentence.
const themes: Array<[string, string]> = [
  ['orchard', 'بستان فواكه'],
  ['palm_grove', 'بستان نخيل'],
  ['apiary', 'منحل'],
  ['tea_farm', 'مزرعة شاي'],
  ['sheep_pasture', 'مرعى أغنام الصوف'],
  ['brick_kiln', 'فرن الطوب'],
  ['glass_furnace', 'فرن الزجاج'],
  ['coal_mine', 'منجم فحم'],
  ['steel_furnace', 'فرن الصلب'],
  ['rubber_grove', 'بستان المطاط'],
  ['gear_workshop', 'ورشة التروس'],
];
for (const [themeId, nameAr] of themes) {
  for (const second of [false, true]) {
    const cubes = emptyCubes.map((c: any, i: number) => i === first
      ? {
          ...c,
          themeId: second ? null : themeId,
          secondThemeId: second ? themeId : null,
        }
      : c);
    const status = getChainBuildingStatus(
      cubes, { ...s.chains, stores: {} }, s.warehouse,
      cubes[first].id, second ? 1 : 0, new Set());
    const half = second ? 'second' : 'first';
    ok(`${themeId} ${half} half names itself`,
      !!status?.blockerAr?.includes(nameAr), status?.blockerAr ?? '');
    ok(`${themeId} ${half} half never wheat farm`,
      !!status?.blockerAr &&
        !status.blockerAr.includes('مزرعة القمح'),
      status?.blockerAr ?? '');
    ok(`${themeId} ${half} half incomplete crew`,
      !!status?.blockerAr?.includes('مش كامل'),
      status?.blockerAr ?? '');
    ok(`${themeId} ${half} half remedies named`,
      (status?.remedies.length ?? 0) >= 2 &&
        status!.remedies.every((r: any) =>
          status!.blockerAr!.replace(/\n/g, ' ').includes(r.labelAr)),
      JSON.stringify(status?.remedies));
    for (const part of (status?.blockerAr ?? '').split('\n')) {
      ok(`${themeId} ${half} half line under 12 words`,
        part.split(/\s+/).filter(Boolean).length < 12, part);
    }
  }
}

// Daily summary, non-chain partial crew: one of two theater
// workers seated is a short crew, not «بلا عمال».
const citizens = (count: number) => s.citizens.slice(0, count).map((c: any) => ({
  ...c, cvFiled: true, jobCubeId: null, jobSlot: null,
  jobThemeId: null, employerId: null,
}));
const daily = (cubes: any[], people: any[]) =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes, citizens: people,
    warehouse: s.warehouse, prices: s.prices, gold: 1000,
    population: people.length, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: s.totalMonths, chains: { ...s.chains, stores: {} },
    peoplesBank: s.peoplesBank, palaceGold: 0, palaceSilver: 0,
    treasurySilver: 0, lastMonthStats: s.lastMonthStats,
    playerLevel: 2,
  } as never).missing;
const theaterLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('مسرح'));

for (const second of [false, true]) {
  const cubes = emptyCubes.map((c: any, i: number) => i === first
    ? {
        ...c,
        themeId: second ? null : 'theater',
        secondThemeId: second ? 'theater' : null,
      }
    : c);
  const people = citizens(1);
  const staffing = computeStaffing(cubes, people.length, people);
  ok(`theater partial crew seated (${second ? 'second' : 'first'} half)`,
    staffing.partialSlots?.get(
      makeSlotKey(cubes[first].id, second ? 1 : 0)) === 1);
  const line: any = theaterLine(daily(cubes, people));
  ok(`theater short crew counted (${second ? 'second' : 'first'} half)`,
    !!line?.textAr.includes('طاقمه ناقص: 1 عاملًا من 2 عاملًا'), line?.textAr);
  ok(`theater never called workerless (${second ? 'second' : 'first'} half)`,
    !!line && !line.textAr.includes('بلا عمال') &&
      !line.textAr.includes('لا أحد يعمل'), line?.textAr);
  ok(`theater line opens it (${second ? 'second' : 'first'} half)`,
    line?.action?.type === 'focus_cube' &&
      line.action.cubeId === cubes[first].id,
    JSON.stringify(line?.action));
}

// Nobody eligible: the old workerless line stays; full crew
// silent; maintenance wording still wins.
const theaterCubes = emptyCubes.map((c: any, i: number) => i === first
  ? { ...c, themeId: 'theater' } : c);
const idlePeople = citizens(1).map((c: any) => ({ ...c, cvFiled: false }));
const idleLine: any = theaterLine(daily(theaterCubes, idlePeople));
ok('nobody seated keeps workerless line',
  !!idleLine?.textAr.includes('بلا عمال'), idleLine?.textAr);
ok('full theater crew silent',
  !theaterLine(daily(theaterCubes, citizens(2))));
const stoppedCubes = theaterCubes.map((c: any, i: number) => i === first
  ? { ...c, degraded: true } : c);
const stoppedLine: any = theaterLine(daily(stoppedCubes, citizens(1)));
ok('stopped theater named maintenance',
  !!stoppedLine?.textAr.includes('واقفة صيانة'), stoppedLine?.textAr);
ok('stopped theater never short crew',
  !!stoppedLine && !stoppedLine.textAr.includes('طاقمه ناقص'),
  stoppedLine?.textAr);

for (const line of [idleLine, stoppedLine]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line.textAr), line.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31412 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
