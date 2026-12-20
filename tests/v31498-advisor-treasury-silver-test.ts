// V3.1498 — advisor treasury faces hid the silver purse: bank-fax
// advice and monthly/daily full-treasury lines printed whole gold
// only, so 99 silver vanished from the player's own treasury face.
// Name gold and silver; no logic, threshold or number change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import {
  adviseFax,
  computeAdvisorBriefing,
  computeDailyBriefing,
} from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const under12 = (s: string) => s.split('\n').every((p) => words(p) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1498, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31498-advisor-treasury-silver-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const cubes = s.cubes.map((c: any) =>
  c.owner === 'bank' ? { ...c, owner: 'neutral' } : c);

const seize = adviseFax(
  { id: 'fax-seize-1', month: 1, office: 'bank', status: 'unread',
    textAr: 'أرض محجوزة' } as never,
  { ...s, gold: 99, treasurySilver: 99, cubes } as never,
);
ok('seize advice treasury names gold and silver',
  seize.dataAr.includes('خزينة المملكة: 99 ذهب و99 فضة'), seize.dataAr);
ok('seize advice under 12 words', under12(seize.dataAr), seize.dataAr);

const networth = adviseFax(
  { id: 'fax-bankwarn-1', month: 1, office: 'bank', status: 'unread',
    textAr: 'ثروة بنك الشعب تجاوزت خزنتك' } as never,
  { ...s, gold: 99, treasurySilver: 99, cubes } as never,
);
ok('networth advice treasury names gold and silver',
  networth.dataAr.includes('وخزينتك 99 ذهب و99 فضة'), networth.dataAr);
ok('networth advice under 12 words', under12(networth.dataAr), networth.dataAr);

const monthlyBase: any = {
  month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
  lastMonthStats: { unmetFood: 0 },
  citizens: s.citizens, totalMonths: 24,
  peoplesBank: s.peoplesBank, cubes,
  prices: createInitialPrices(),
  citizenWealth: 0, population: s.population, satisfaction: 85,
  warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
  treasurySilver: 99,
};
const rich = computeAdvisorBriefing(
  { ...monthlyBase, gold: 8001 } as never).lines
  .find((l: any) => l.textAr.includes('استثمرها'));
ok('monthly rich treasury names gold and silver',
  !!rich && rich.textAr.includes('خزينتك 8001 ذهب و99 فضة'), rich?.textAr);
ok('monthly rich line under 12 words',
  !!rich && under12(rich.textAr), rich?.textAr);

const full = computeAdvisorBriefing(
  { ...monthlyBase, gold: 3001 } as never).lines
  .find((l: any) => l.textAr.includes('الخزينة ممتلئة'));
ok('monthly full treasury names gold and silver',
  !!full && full.textAr.includes('(3001 ذهب و99 فضة)'), full?.textAr);
ok('monthly full line under 12 words',
  !!full && under12(full.textAr), full?.textAr);

const daily = computeDailyBriefing({
  day: 5, snapshot: null, cubes, citizens: s.citizens,
  warehouse: s.warehouse, prices: s.prices, gold: 3001,
  treasurySilver: 99,
  population: s.population, satisfaction: s.satisfaction,
  hungerFlag: false, taxPolicy: s.taxPolicy,
  citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
  births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
  wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
  monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
  bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
  totalMonths: 24, chains: s.chains,
  peoplesBank: s.peoplesBank,
  lastMonthStats: s.lastMonthStats, playerLevel: 2,
} as never).guidance
  .find((l: any) => l.textAr.includes('الخزينة ممتلئة'));
ok('daily full treasury names gold and silver',
  !!daily && daily.textAr.includes('(3001 ذهب و99 فضة)'), daily?.textAr);
ok('daily full line under 12 words',
  !!daily && under12(daily.textAr), daily?.textAr);

function lcg(seed: number): () => number {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
