// V3.2052 — daily-briefing other-movements lines printed fixed
// plural header «حركات أخرى: … (1 حركة)» / «(2 حركتان)» /
// «(11 حركة)» in computeDailyBriefing and its missed-day twin
// deriveDailyBriefingFromRecords, while the counted noun itself
// agrees; header now counted via countedVerbAr, matching counted
// headers V3.2013–V3.2051. Display only; no ledger rule or
// frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  computeDailyBriefing,
  deriveDailyBriefingFromRecords,
  type DailyBriefingInput,
} from '../src/game/advisor';
import { countedVerbAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { LedgerEntry } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2052, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32052-other-movements-header-agreement-test.ts'"));

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source header counted twice',
  src.split(
    "countedVerbAr(restCount, 'حركة أخرى', 'حركتان أخريان', 'حركات أخرى')"
  ).length === 3);
ok('source fixed plural header gone',
  !src.includes('`حركات أخرى:'));
// Sibling in same file/panel (team research): monthly human-need
// line printed «طلبات الشهر الماضي 1 طلب» / «2 طلبان» / «11 طلبًا».
ok('source monthly requests header counted',
  src.includes(
    "countedVerbAr(input.lastMonthStats.humanNeedObserved, 'طلب الشهر الماضي', 'طلبا الشهر الماضي', 'طلبات الشهر الماضي')"));
ok('source fixed plural monthly header gone',
  !src.includes('`طلبات الشهر الماضي ${'));

// Behavioural: three big label groups on top, one small rest group
// whose entry count is the rest count under test.
const ledgerFor = (restCount: number): LedgerEntry[] => {
  const entries: LedgerEntry[] = [
    { id: 'a', day: 5, kind: 'shop', amount: 100, labelAr: 'مبيعات المحلات' },
    { id: 'b', day: 5, kind: 'tax', amount: 90, labelAr: 'ضرائب' },
    { id: 'c', day: 5, kind: 'rent', amount: 80, labelAr: 'إيجارات' },
  ];
  for (let i = 0; i < restCount; i++) {
    entries.push({
      id: `r${i}`, day: 5, kind: 'other', amount: 1, labelAr: 'رسوم',
    });
  }
  return entries;
};
const derivedLine = (restCount: number) =>
  deriveDailyBriefingFromRecords({
    day: 5, ledger: ledgerFor(restCount), marketStory: [],
  }).events.map((e) => e.textAr).join('\n');

ok('derived rest 1 singular',
  derivedLine(1).includes('حركة أخرى:'), derivedLine(1));
ok('derived rest 2 dual',
  derivedLine(2).includes('حركتان أخريان:'), derivedLine(2));
ok('derived rest 3 plural kept',
  derivedLine(3).includes('حركات أخرى:'), derivedLine(3));
ok('derived rest 11 singular',
  derivedLine(11).includes('حركة أخرى:'), derivedLine(11));

// Live twin: computeDailyBriefing over the same ledger shape.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const input: DailyBriefingInput = {
  day: 5,
  snapshot: null,
  cubes: s.cubes,
  citizens: s.citizens,
  warehouse: s.warehouse,
  prices: s.prices,
  gold: s.gold,
  population: s.population,
  satisfaction: s.satisfaction,
  hungerFlag: false,
  taxPolicy: s.taxPolicy,
  citizenWealth: s.citizenWealth,
  ledger: ledgerFor(2),
  marketStory: [],
  births: 0,
  arrivals: 0,
  emigrated: 0,
  villagesJoined: [],
  wagePaidGold: 0,
  wageDueGold: 0,
  wageWorkers: 0,
  monthPayrollPaid: 0,
  monthPayrollWorkers: 0,
  arrears: 0,
  bankLoans: [],
  inflationIndex: 100,
  pendingArrivals: 0,
  totalMonths: 1,
  chains: s.chains,
  peoplesBank: s.peoplesBank,
  palaceGold: s.palaceOfPeople.gold,
  lastMonthStats: s.lastMonthStats,
  salaryMode: s.salarySystem?.mode,
  minimumWageGold: s.minimumWageGold,
};
const liveLines = computeDailyBriefing(input).events
  .map((e) => e.textAr).join('\n');
ok('live rest 2 dual',
  liveLines.includes('حركتان أخريان:'), liveLines);

const form = (n: number) =>
  countedVerbAr(n, 'حركة أخرى', 'حركتان أخريان', 'حركات أخرى');
ok('forms 0/1/2/3/11',
  form(0) === 'حركات أخرى' && form(1) === 'حركة أخرى' &&
  form(2) === 'حركتان أخريان' && form(3) === 'حركات أخرى' &&
  form(11) === 'حركة أخرى');
ok('lines under 12 words',
  [1, 2, 3, 11].every((n) =>
    derivedLine(n).split('\n').every((l) => words(l) < 12)) &&
  liveLines.split('\n').every((l) => words(l) < 12));

// 60-tick simulation stays sound.
let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
