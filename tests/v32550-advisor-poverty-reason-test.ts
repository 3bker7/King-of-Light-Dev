// V3.2550 — advisor poverty reason companion (team
// audit on V3.2547): the poverty line armed mill/bakery
// with no stated reason — «جيوب فارغة» + build button
// unexplained. Opportunity reason (or idle-building
// line) now rides as a second line, each under 12 words.
import { readFileSync } from 'node:fs';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2550',
  Number(GAME_VERSION.replace('V3.', '')) >= 2550, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32550-advisor-poverty-reason-test.ts'"));

const povertyLine = (mutate: (s: any, input: any) => void) => {
  const s: any = createFreshGameState(
    Date.UTC(2026, 11, 23, 12), 4242);
  s.citizens = Array.from({ length: 14 }, (_, i) => ({
    ...s.citizens[i % s.citizens.length], id: i + 1,
    wealth: 5, jobCubeId: null, jobSlot: null,
    jobThemeId: null, employerId: null, cvFiled: true,
  }));
  s.population = 14;
  s.cubes = s.cubes.map((c: any) =>
    ['palace', 'house', 'well', 'mosque'].includes(c.themeId)
      ? { ...c, secondThemeId: c.themeId === 'house'
          ? c.secondThemeId : null }
      : { ...c, themeId: null, secondThemeId: null,
          degraded: false });
  s.warehouse = { ...s.warehouse, wheat: 0, flour: 0,
    crops: 0, bread: 0, fish: 0, fruit: 0, dates: 0,
    honey: 0, lamb: 0, beef: 0 };
  const input: any = {
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: s.lastMonthStats, citizens: s.citizens,
    totalMonths: 1, peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: {}, gold: s.gold, citizenWealth: 70,
    population: 14, satisfaction: s.satisfaction,
    warehouse: s.warehouse,
  };
  mutate(s, input);
  return computeAdvisorBriefing(input).lines.find(
    (l) => l.textAr.includes('جيوب المواطنين'));
};

const wheat = povertyLine((_s, i) => { i.warehouse.wheat = 30; });
ok('wheat poverty names mill reason',
  (wheat?.textAr ?? '').includes(
    '\nعندك قمح، الطاحونة تحوله دقيقًا للمخبز.'), wheat?.textAr);
const idle = povertyLine((s, i) => {
  i.warehouse.wheat = 30;
  i.citizens = i.citizens.map((c: any) =>
    ({ ...c, cvFiled: false }));
  Object.assign(s.cubes.find((c: any) => c.id === 128),
    { themeId: 'mill', secondThemeId: null,
      degraded: false, owner: 'player' });
});
ok('idle mill poverty names standing building',
  (idle?.textAr ?? '').includes(
    '\nمكان الإنتاج قائم واقف — افتحه وشغّله.'), idle?.textAr);
const bread = povertyLine((_s, i) => { i.warehouse.bread = 10; });
ok('shop fallback adds no production reason',
  !(bread?.textAr ?? '').includes('\n'), bread?.textAr);
for (const line of [wheat, idle, bread]) {
  ok('each poverty line under 12 words',
    (line?.textAr ?? '').split('\n').every((l) =>
      l.split(/\s+/).filter(Boolean).length < 12), line?.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
