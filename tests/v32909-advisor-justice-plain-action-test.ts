// V3.2909 — justice stop speaks plainly and its button does the remedy.
import { readFileSync } from 'node:fs';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { createInitialPrices } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2909', Number(GAME_VERSION.replace('V3.', '')) >= 2909, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32909-advisor-justice-plain-action-test.ts'"));
const s: any = createFreshGameState(Date.UTC(2026, 11, 29, 12));
const monthly = (over: any = {}) => computeAdvisorBriefing({
  month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
  lastMonthStats: { unmetFood: 0 }, citizens: s.citizens, totalMonths: 24,
  peoplesBank: s.peoplesBank, cubes: s.cubes, prices: createInitialPrices(),
  gold: 1000, palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
  citizenWealth: 0, population: s.population, satisfaction: 85,
  warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 1,
  provinces: [], provinceEvents: [], ...over,
} as never).lines;
const justice = (lines: any[]) => lines.find((l: any) => l.textAr.includes('العدل واقف') || l.textAr.includes('عدالة موقِفة'));
const captured = s.cubes.map((c: any, i: number) => i < 3
  ? { ...c, privateOwnerId: 7, themeId: 'wheat_farm', secondThemeId: null, degraded: false }
  : { ...c, privateOwnerId: null });
const captureLine: any = justice(monthly({ cubes: captured }));
ok('capture line exists', !!captureLine, JSON.stringify(monthly({ cubes: captured }).map((l: any) => l.textAr)));
ok('plain header, no technical justice-stop phrase', captureLine?.textAr.includes('العدل واقف') && !captureLine?.textAr.includes('عدالة موقِفة'), captureLine?.textAr);
ok('capture remedy named', captureLine?.textAr.includes('مكتب العمل'), captureLine?.textAr);
ok('capture button opens labor office, not closed farm', captureLine?.action?.type === 'open_office' && captureLine?.action?.tab === 'labor', JSON.stringify(captureLine?.action));
const arrearsLine: any = justice(monthly({ arrears: 120 }));
ok('arrears remedy named and opens bank', arrearsLine?.textAr.includes('ادفع') && arrearsLine?.action?.type === 'open_bank', arrearsLine?.textAr);
for (const line of [captureLine, arrearsLine]) {
  for (const part of String(line?.textAr ?? '').split('\n')) {
    ok('justice line under 12 words', part.split(/\s+/).filter(Boolean).length < 12, part);
  }
}
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
