// V3.1998 — the housing-fax advice printed a fixed masculine
// plural «أقدمهم» after every waiting-family count («1 أسرة ·
// أقدمهم», «2 أسرتان · أقدمهم»), while sibling pronoun lines
// agree with their count (احتياجها/احتياجهما V3.1987, منها/
// منهما V3.1992). Families are feminine and their non-human
// plural takes the feminine singular, so now the oldest word
// reads «أقدمها» at one, «أقدمهما» at two and «أقدمها» at
// plural counts, eleven included, via countedVerbAr.
// Display only; no housing rule or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { adviseFax } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1998, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31998-advisor-housing-queue-oldest-pronoun-test.ts'"));

const fresh = createFreshGameState(99);
const TM = fresh.totalMonths;
const template = fresh.citizens[0];
const fax = {
  id: 'fx-h', month: 0, office: 'housing' as const,
  textAr: 'طابور إسكان', status: 'unread' as const,
};

// n roofless adult heads, each waiting 3 months; the housing
// fax data line must agree its oldest word with n.
for (const [n, expected] of [
  [1, 'طابور إسكان: 1 أسرة · أقدمها 3 أشهر، بلا معاد مضمون'],
  [2, 'طابور إسكان: 2 أسرتان · أقدمهما 3 أشهر، بلا معاد مضمون'],
  [3, 'طابور إسكان: 3 أسر · أقدمها 3 أشهر، بلا معاد مضمون'],
  [11, 'طابور إسكان: 11 أسرة · أقدمها 3 أشهر، بلا معاد مضمون'],
] as const) {
  const citizens: Citizen[] = Array.from({ length: n }, (_, k) => ({
    ...template, id: 6000 + k, birthMonth: TM - 360,
    householdId: 6000 + k, spouseId: null, parentIds: null,
    jobCubeId: null, jobSlot: null, jobThemeId: null,
    employerId: null, homeCubeId: null, hotelCubeId: null,
    housingRequestMonth: TM - 3, inCamp: false,
    attrs: { ...template.attrs, health: 90 },
  }));
  const state = {
    ...fresh, citizens,
    cubes: fresh.cubes.map((c) => ({
      ...c, owner: 'player' as Cube['owner'],
      themeId: null, secondThemeId: null,
    })),
  };
  const advice = adviseFax(fax, state as never);
  ok(`queue ${n} unresolved`, advice.resolved === false, advice.dataAr);
  ok(`queue ${n} oldest agrees`, advice.dataAr === expected, advice.dataAr);
  ok(`queue ${n} line under 12 words`,
    advice.dataAr.split('\n').every((line) => words(line) < 12),
    advice.dataAr);
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source agrees oldest with queue count',
  src.includes("countedVerbAr(queue.length, 'أقدمها', 'أقدمهما', 'أقدمها')"));
ok('no fixed plural oldest in source',
  !src.includes('· أقدمهم ${monthsCountAr(oldestWaiting)}'));

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(fail === 0 ? `v31998 OK ${pass}/${pass}` : `v31998 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
