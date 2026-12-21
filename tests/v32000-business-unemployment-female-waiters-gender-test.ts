// V3.2000 — the unemployment business signal printed fixed
// masculine forms for an all-female waiting group: a lone female
// waiter read «1 بالغ بلا عمل» and three female waiters read
// «3 بالغين … أقدمهم». The waiting citizens' genders are already
// resolved in the same block, so an all-female group now reads
// «1 بالغة», «2 بالغتان … أقدمهما», «3 بالغات … أقدمهن», while a
// mixed group keeps the masculine generic. Display only; no
// signal rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createZeroLastMonthStats } from '../src/game/spending';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2000, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32000-business-unemployment-female-waiters-gender-test.ts'"));

const TM = 60;
const signalFor = (genders: string[]) => {
  const state: any = createFreshGameState(99);
  state.totalMonths = TM;
  const waiters = genders.map((gender, k) => ({
    ...structuredClone(state.citizens[0]),
    id: 5000 + k, spouseId: null, parentIds: null,
    gender,
    jobCubeId: null, jobSlot: null, jobThemeId: null,
    employerId: null, homeCubeId: null, householdId: 9000 + k,
    wealth: 0, memories: [], cvFiled: true,
    cvFiledMonth: TM - (k === 0 ? 4 : 2),
    birthMonth: TM - 30, inCamp: false, illness: null,
  }));
  const signals = computeBusinessSignals({
    cubes: state.cubes, chains: state.chains,
    warehouse: state.warehouse, citizens: waiters,
    totalMonths: TM, lastMonthStats: createZeroLastMonthStats(),
    staffedSlots: new Set<string>(),
  } as never);
  return signals.find(
    (s) => s.kind === 'work' && s.source === 'unemployment');
};

const cases: Array<[string, string[], string]> = [
  ['lone female', ['f'], '1 بالغة بلا عمل'],
  ['two females', ['f', 'f'], '2 بالغتان بلا عمل منذ شهرين فأكثر — أقدمهما'],
  ['three females', ['f', 'f', 'f'], '3 بالغات بلا عمل منذ شهرين فأكثر — أقدمهن'],
  ['eleven females', Array(11).fill('f'), '11 بالغة بلا عمل منذ شهرين فأكثر — أقدمهن'],
  ['mixed group keeps generic', ['f', 'm', 'm'], '3 بالغين بلا عمل منذ شهرين فأكثر — أقدمهم'],
  ['lone male kept', ['m'], '1 بالغ بلا عمل'],
];
for (const [name, genders, expected] of cases) {
  const work = signalFor(genders);
  ok(`${name} signal`, Boolean(work));
  ok(`${name} gender agrees`,
    Boolean(work?.reasonAr.includes(expected)), work?.reasonAr ?? '');
  ok(`${name} lines under 12 words`,
    Boolean(work) && work!.reasonAr.split('\n')
      .every((line) => words(line) < 12), work?.reasonAr ?? '');
}

const src = readFileSync('src/game/businessSignals.ts', 'utf8');
ok('source resolves all-female group',
  src.includes('allFemaleWaiters'));
ok('no fixed masculine adult count in unemployment line',
  !src.includes('${adultsCountAr(waiting.length)} بلا عمل'));

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v32000 OK ${pass}/${pass}` : `v32000 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
