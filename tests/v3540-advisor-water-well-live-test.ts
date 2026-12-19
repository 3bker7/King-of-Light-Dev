// V3.540 — monthly advisor water warning was gated on ANY well
// existing: a degraded (stopped) well, or a working well whose
// production cannot cover drinking, silenced the warning while
// computeWaterDaysOfSupply already read <5 days. Warn on the live
// days-of-supply figure, like food.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing, filterStaleAdvisorLines } from '../src/game/advisor';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
const [vmaj540, vmin540] = GAME_VERSION.replace('V', '').split('.').map(Number);
ok('version >=V3.540', vmaj540 > 3 || (vmaj540 === 3 && vmin540 >= 540), GAME_VERSION);

function briefing(well: 'none' | 'degraded' | 'working', water: number, population = 20) {
  const s = createFreshGameState();
  const cubes = s.cubes.map((c) => ({ ...c }));
  const i = cubes.findIndex((c) => c.owner === 'player' && c.themeId === 'well');
  if (well === 'none') cubes[i] = { ...cubes[i], themeId: null as never };
  else cubes[i] = { ...cubes[i], degraded: well === 'degraded' };
  return computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens: [], totalMonths: 1, peoplesBank: s.peoplesBank, cubes,
    prices: createInitialPrices(), gold: 500, citizenWealth: 0,
    population, satisfaction: 85,
    warehouse: { ...s.warehouse, water },
  });
}
const waterLine = (b: ReturnType<typeof briefing>) =>
  b.lines.some((l) => l.textAr.includes('الماء') && l.action.type === 'arm_theme');

ok('no well, no water warns', waterLine(briefing('none', 0)));
ok('degraded well, no water warns', waterLine(briefing('degraded', 0)));
ok('working well covering drinking stays quiet', !waterLine(briefing('working', 0, 10)));
const s = createFreshGameState();
const line = { severity: 'high', textAr: 'الماء يكفي 0 أيام — ابنِ بئرًا.', action: { type: 'none' } } as never;
const degradedCubes = s.cubes.map((c) => c.themeId === 'well' ? { ...c, degraded: true } : c);
ok('stale filter keeps line beside degraded well',
  filterStaleAdvisorLines([line], degradedCubes, 20, []).length === 1);
ok('stale filter drops line beside working well',
  filterStaleAdvisorLines([line], s.cubes, 20, []).length === 0);
console.log(fails ? `${fails} FAIL` : 'v3540 ok');
process.exit(fails ? 1 : 0);
