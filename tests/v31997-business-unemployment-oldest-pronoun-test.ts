// V3.1997 — the unemployment business signal printed a fixed
// plural «أقدمهم» for every waiting-adult count («1 بالغ بلا
// عمل … — أقدمهم» and «2 بالغان … — أقدمهم»), while sibling
// pronoun lines agree with their count (forThemAr V3.1968,
// theyHaveAr V3.1993). Now the oldest-of-them suffix is dropped
// at one (the single waiter is the subject), reads «أقدمهما»
// at two and «أقدمهم» at plural counts, eleven included.
// Display only; no signal rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { computeBusinessSignals } from '../src/game/businessSignals';
import * as countNounAr from '../src/game/countNounAr';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1997, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31997-business-unemployment-oldest-pronoun-test.ts'"));

const suffix = (countNounAr as any).oldestOfThemSuffixAr as
  ((n: number) => string) | undefined;
for (const [n, expected] of [
  [1, ''], [2, ' — أقدمهما'], [3, ' — أقدمهم'],
  [11, ' — أقدمهم'], [100, ' — أقدمهم'],
] as const) {
  ok(`helper ${n}`, suffix?.(n) === expected, String(suffix?.(n)));
}

// n adult waiters, the longest waiting 4 months, the rest 2;
// the unemployment signal's first line must agree with n.
const TM = 60;
for (const [n, firstLine] of [
  [1, '1 بالغ بلا عمل منذ شهرين فأكثر'],
  [2, '2 بالغان بلا عمل منذ شهرين فأكثر — أقدمهما'],
  [3, '3 بالغين بلا عمل منذ شهرين فأكثر — أقدمهم'],
  [11, '11 بالغًا بلا عمل منذ شهرين فأكثر — أقدمهم'],
] as const) {
  const state: any = createFreshGameState(99);
  state.totalMonths = TM;
  const waiters = Array.from({ length: n }, (_, k) => ({
    ...structuredClone(state.citizens[0]),
    id: 5000 + k, spouseId: null, parentIds: null,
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
  const work = signals.find(
    (s) => s.kind === 'work' && s.source === 'unemployment');
  ok(`unemployment ${n} signal`, Boolean(work),
    signals.map((s) => `${s.kind}:${s.source}`).join(','));
  ok(`unemployment ${n} counted`, work?.waitingAdults === n,
    String(work?.waitingAdults));
  ok(`unemployment ${n} oldest agrees`,
    work?.reasonAr.split('\n')[0] === firstLine, work?.reasonAr ?? '');
  ok(`unemployment ${n} longest wait named`,
    Boolean(work?.reasonAr.includes('ينتظر منذ 4 أشهر')),
    work?.reasonAr ?? '');
  ok(`unemployment ${n} lines under 12 words`,
    Boolean(work) && work!.reasonAr.split('\n')
      .every((line) => words(line) < 12), work?.reasonAr ?? '');
}

const src = readFileSync('src/game/businessSignals.ts', 'utf8');
ok('source agrees suffix with waiting count',
  src.includes('بلا عمل منذ شهرين فأكثر${oldestOfThemSuffixAr(waiting.length, allFemaleWaiters)}'));
ok('no fixed plural oldest in source',
  !src.includes('بلا عمل منذ شهرين فأكثر — أقدمهم'));

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v31997 OK ${pass}/${pass}` : `v31997 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
