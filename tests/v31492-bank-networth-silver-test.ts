// V3.1492 — People's Bank net worth printed as bare decimal gold
// («ثروة بنك الشعب 11.25») on the advisor monthly/daily lines, the
// bank-warning fax and its advice data, because net worth includes
// the bank silver purse and portfolio silver/100. Name gold and
// silver like every other face; no logic/number change.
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
const under12 = (s: string) =>
  s.split('\n').every((p) => words(p) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1492, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31492-bank-networth-silver-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
// Net worth = 11 gold + 25 silver purse, empty portfolio, no bank land.
const peoplesBank = { ...s.peoplesBank, gold: 11, silver: 25, portfolio: {} };
const cubes = s.cubes.map((c: any) =>
  c.owner === 'bank' ? { ...c, owner: 'neutral' } : c);

const monthly = computeAdvisorBriefing({
  month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
  lastMonthStats: { unmetFood: 0 },
  citizens: s.citizens, totalMonths: 24,
  peoplesBank, cubes,
  prices: createInitialPrices(), gold: 1,
  citizenWealth: 0, population: s.population, satisfaction: 85,
  warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 2,
} as never).lines;
const daily = computeDailyBriefing({
  day: 5, snapshot: null, cubes, citizens: s.citizens,
  warehouse: s.warehouse, prices: s.prices, gold: 1,
  population: s.population, satisfaction: s.satisfaction,
  hungerFlag: false, taxPolicy: s.taxPolicy,
  citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
  births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
  wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
  monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
  bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
  totalMonths: 24, chains: s.chains,
  peoplesBank,
  lastMonthStats: s.lastMonthStats, playerLevel: 2,
} as never).guidance;

for (const [name, lines] of [['monthly', monthly], ['daily', daily]] as const) {
  const line: any = lines.find((l: any) =>
    l.textAr.includes('بنك الشعب') && /خزينتك|خزنتك/.test(l.textAr));
  ok(`${name} net-worth line present`, !!line,
    JSON.stringify(lines.map((l: any) => l.textAr)));
  ok(`${name} net worth names gold and silver`,
    !!line && line.textAr.includes('11 ذهب و25 فضة'), line?.textAr);
  ok(`${name} net worth no bare decimal`,
    !!line && !/\d+\.\d+/.test(line.textAr), line?.textAr);
  ok(`${name} line under 12 words`, !!line && under12(line.textAr),
    line?.textAr);
}

const advice = adviseFax(
  {
    id: 'fax-bankwarn-24', month: 24, office: 'bank', status: 'unread',
    textAr: 'ثروة بنك الشعب (11 ذهب و25 فضة) تجاوزت 3 أضعاف خزنتك',
  } as never,
  { ...s, gold: 1, peoplesBank, cubes } as never,
);
ok('fax advice data names gold and silver',
  advice.dataAr.includes('11 ذهب و25 فضة'), advice.dataAr);
ok('fax advice data no bare decimal',
  !/\d+\.\d+/.test(advice.dataAr), advice.dataAr);
ok('fax advice data under 12 words', under12(advice.dataAr), advice.dataAr);

const bankSrc = readFileSync('src/game/bank.ts', 'utf8');
ok('bank warning fax names gold and silver',
  bankSrc.includes('formatGoldAmountAr(netWorth)') &&
    !bankSrc.includes('(${netWorth})'));
const advisorSrc = readFileSync('src/game/advisor.ts', 'utf8');
ok('advisor never prints bare bankNetWorth',
  !advisorSrc.includes('${bankNetWorth}'));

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
