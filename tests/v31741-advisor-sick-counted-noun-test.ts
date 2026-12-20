// V3.1741 — advisor sick lines printed a fixed plural for
// every count: «فيه 1 مرضى», «2 مرضى بلا عيادة»,
// «11 مرضى», while 1 takes the singular, 2 the dual and
// 11-99 accusative singular. Now via patientsCountAr
// (V3.1689 family). Display only.
import { readFileSync } from 'node:fs';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { patientsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1741, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31741-advisor-sick-counted-noun-test.ts'"));

ok('patient forms',
  patientsCountAr(1) === '1 مريض' && patientsCountAr(2) === '2 مريضان'
  && patientsCountAr(3) === '3 مرضى' && patientsCountAr(11) === '11 مريضًا',
  [1, 2, 3, 11].map(patientsCountAr).join(' / '));

const T0 = 1_700_000_000_000;
const fresh: any = createFreshGameState(T0, T0, undefined, true, undefined, true);
const ill = {
  diseaseId: 'flu', contractedMonth: 8, monthsSick: 1, stage: 1,
  treatedMonths: 0, origin: 'environment',
};
// No clinic anywhere, so the sick briefing line must speak.
const cubes = fresh.cubes.map((c: any) => ({
  ...c,
  themeId: c.themeId === 'clinic' ? null : c.themeId,
  secondThemeId: c.secondThemeId === 'clinic' ? null : c.secondThemeId,
}));
const sickLine = (n: number): string => {
  const citizens = Array.from({ length: Math.max(n, 1) }, (_, i) => ({
    ...fresh.citizens[i % fresh.citizens.length],
    id: 9000 + i,
    illness: i < n ? ill : null,
  }));
  const briefing = computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: fresh.lastMonthStats, citizens,
    totalMonths: 1, peoplesBank: fresh.peoplesBank, cubes,
    prices: {}, gold: fresh.gold, citizenWealth: fresh.citizenWealth,
    population: citizens.length, satisfaction: fresh.satisfaction,
  } as never);
  return briefing.lines.map((l: any) => l.textAr)
    .find((t: string) => t.includes('بلا عيادة')) ?? '';
};

const one = sickLine(1);
ok('one sick singular', one.includes('1 مريض بلا عيادة')
  && !one.includes('1 مرضى'), one);
const two = sickLine(2);
ok('two sick dual', two.includes('2 مريضان بلا عيادة')
  && !two.includes('2 مرضى'), two);
const three = sickLine(3);
ok('three sick plural', three.includes('3 مرضى بلا عيادة'), three);
const eleven = sickLine(11);
ok('eleven sick accusative', eleven.includes('11 مريضًا بلا عيادة')
  && !eleven.includes('11 مرضى'), eleven);

for (const text of [one, two, three, eleven]) {
  for (const line of text.split('\n')) {
    if (line.trim()) ok(`line under 12 words: ${line}`, words(line) < 12, line);
  }
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source counted',
  (src.match(/patientsCountAr\(sick\)/g) ?? []).length >= 6
  && !src.includes('${sick} مرضى'));

let state = createFreshGameState(T0, T0, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
