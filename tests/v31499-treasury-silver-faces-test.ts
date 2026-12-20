// V3.1499 — treasury silver hidden on three faces: build-menu
// «ذهبك» floored gold+silver/100, daily advisor treasury delta line
// printed whole gold only, possessions «الذهب» row floored state.gold
// with no silver anywhere. Name gold and silver; no logic change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { buildMenuLockReasonView } from '../src/game/buildMenu';
import { computeDailyBriefing, takeAdvisorDaySnapshot } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const under12 = (s: string) => s.split('\n').every((p) => words(p) < 12);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1499, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31499-treasury-silver-faces-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);

// BuildDock passes gold + treasurySilver/100; 99 gold + 99 silver.
const menu = buildMenuLockReasonView({
  category: 'food', level: 1, gold: 99.99,
  warehouse: s.warehouse, prices: s.prices,
});
const goldLine = menu.linesAr.find((l) => l.startsWith('ذهبك'));
ok('build menu gold names gold and silver',
  !!goldLine && goldLine.includes('ذهبك 99 ذهب و99 فضة'), goldLine);
ok('build menu gold line under 12 words',
  !!goldLine && under12(goldLine), goldLine);
const menuWhole = buildMenuLockReasonView({
  category: 'food', level: 1, gold: 99,
  warehouse: s.warehouse, prices: s.prices,
});
const wholeLine = menuWhole.linesAr.find((l) => l.startsWith('ذهبك'));
ok('build menu whole gold stays plain',
  !!wholeLine && wholeLine.includes('ذهبك 99 ذهب ·'), wholeLine);

// Daily advisor treasury delta line.
const cubes = s.cubes.map((c: any) =>
  c.owner === 'bank' ? { ...c, owner: 'neutral' } : c);
const daily = computeDailyBriefing({
  day: 5,
  snapshot: takeAdvisorDaySnapshot(5, 94, s.population, cubes),
  cubes, citizens: s.citizens,
  warehouse: s.warehouse, prices: s.prices, gold: 99,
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
} as never);
const allLines = [...(daily as any).events ?? [], ...(daily as any).guidance ?? []];
const treasuryLine = allLines.find((l: any) => l.textAr.startsWith('الخزينة:'));
ok('daily treasury line names gold and silver',
  !!treasuryLine && treasuryLine.textAr.includes('الخزينة: 99 ذهب و99 فضة'),
  treasuryLine?.textAr ?? JSON.stringify(allLines.map((l: any) => l.textAr)));
ok('daily treasury line under 12 words',
  !!treasuryLine && under12(treasuryLine.textAr), treasuryLine?.textAr);

// Possessions gold row (component face: source proof).
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('possessions gold row names gold and silver',
  palace.includes('formatGoldAmountAr(state.gold + (state.treasurySilver ?? 0) / 100)')
  && !palace.includes('{Math.floor(state.gold)}'));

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
