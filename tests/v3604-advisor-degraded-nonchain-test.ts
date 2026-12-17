// V3.604: the daily advisor named a degraded (maintenance-stopped)
// non-chain workplace «بلا عمال» — staffing excludes degraded
// buildings, so the unstaffed branch fired with the wrong cause and
// the wrong remedy. Chain buildings already name degraded first
// (chains.ts precedence). A stopped workplace must be named stopped
// maintenance; a standing unstaffed one keeps the workers line.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { computeDailyBriefing } from '../src/game/advisor';
import type { Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.604', parseFloat(GAME_VERSION.slice(1)) >= 3.604, GAME_VERSION);

function briefing(cubes: Cube[]) {
  const s = createFreshGameState();
  return computeDailyBriefing({
    day: 2, snapshot: null, cubes, citizens: [], warehouse: s.warehouse,
    prices: s.prices, gold: s.gold, population: 0,
    satisfaction: s.satisfaction, hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex: 100, pendingArrivals: 0,
    totalMonths: 1, chains: s.chains, peoplesBank: s.peoplesBank,
    palaceGold: s.palaceOfPeople.gold, lastMonthStats: s.lastMonthStats,
  });
}
const lines = (cubes: Cube[]) => {
  const b = briefing(cubes);
  return [...b.events, ...b.missing, ...b.guidance].map((l) => l.textAr);
};
function withClinic(degraded: boolean, second = false): Cube[] {
  const s = createFreshGameState();
  const base = s.cubes.find(
    (c) => c.owner === 'player' && c.themeId === null && !c.isRocky
  )!;
  return [second
    ? { ...base, themeId: 'house' as never, secondThemeId: 'clinic' as never, degraded }
    : { ...base, themeId: 'clinic' as never, degraded }];
}

{
  const ls = lines(withClinic(true));
  ok('stopped clinic not blamed on workers',
    !ls.some((t) => t.includes('عيادة بلا عمال')), ls.join(' | '));
  ok('stopped clinic named maintenance',
    ls.some((t) => t.includes('عيادة') && t.includes('صيانة')), ls.join(' | '));
}
{
  const ls = lines(withClinic(true, true));
  ok('second-slot stopped clinic not blamed on workers',
    !ls.some((t) => t.includes('عيادة بلا عمال')), ls.join(' | '));
  ok('second-slot stopped clinic named maintenance',
    ls.some((t) => t.includes('عيادة') && t.includes('صيانة')), ls.join(' | '));
}
{
  const ls = lines(withClinic(false));
  ok('standing unstaffed clinic keeps workers line',
    ls.some((t) => t.includes('عيادة بلا عمال')), ls.join(' | '));
}

console.log(fails ? `${fails} FAIL` : 'v3604 ok');
process.exit(fails ? 1 : 0);
