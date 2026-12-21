// V3.1999 — the unemployment business signal printed a fixed
// masculine «ينتظر» for the longest-waiting adult even when she
// is female («3 بالغين بلا عمل … أقدمهم / ينتظر منذ 4 أشهر»).
// The verb's subject is the single longest waiter, whose gender
// is already resolved in the same block (longest.citizen), so
// now it reads «تنتظر» for a female longest waiter and keeps
// «ينتظر» for a male one. Display only; no signal rule or
// frozen-economy number moves.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1999, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31999-business-unemployment-waiting-verb-gender-test.ts'"));

// 3 adult waiters, the longest waiting 4 months with the given
// gender, the rest 2; the waiting verb must agree with her/him.
const TM = 60;
for (const [gender, verb] of [['f', 'تنتظر'], ['m', 'ينتظر']] as const) {
  const state: any = createFreshGameState(99);
  state.totalMonths = TM;
  const waiters = Array.from({ length: 3 }, (_, k) => ({
    ...structuredClone(state.citizens[0]),
    id: 5000 + k, spouseId: null, parentIds: null,
    gender: k === 0 ? gender : 'm',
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
  ok(`unemployment ${gender} signal`, Boolean(work),
    signals.map((s) => `${s.kind}:${s.source}`).join(','));
  ok(`unemployment ${gender} verb agrees`,
    Boolean(work?.reasonAr.includes(`${verb} منذ 4 أشهر`)),
    work?.reasonAr ?? '');
  ok(`unemployment ${gender} lines under 12 words`,
    Boolean(work) && work!.reasonAr.split('\n')
      .every((line) => words(line) < 12), work?.reasonAr ?? '');
}

const src = readFileSync('src/game/businessSignals.ts', 'utf8');
ok('source agrees verb with longest gender',
  src.includes("longest.citizen!.gender === 'f' ? 'تنتظر' : 'ينتظر'"));
ok('no fixed masculine waiting verb in source',
  !src.includes('\\nينتظر منذ'));

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v31999 OK ${pass}/${pass}` : `v31999 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
