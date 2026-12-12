// V3.64 — investment-grant rhythm (measured V3.62: grant requests
// flooded with no rhythm — six grant-bearing requests can be born in
// one month — draining the treasury at -61 gold/month net of land
// sales in balanced months 25-36). Law: at most ONE grant-bearing
// request is generated per month and none while a grant request is
// still pending; a grant is capped at a share of the treasury surplus
// above three months of payroll cover; the founder's self-contribution
// share rises from 50% to 65% of land+project. Self-funded requests
// (grant 0) are never rhythm-limited.
// Run: bun tests/v364-grant-rhythm-test.ts
import { createFreshGameState } from '../src/game/gameState';
import {
  SELF_CONTRIBUTION_SHARE,
  grantCapGold,
  runMonthlyLandRequests,
} from '../src/game/privateLand';
import { computeStaffing } from '../src/game/production';
import { createZeroLastMonthStats } from '../src/game/spending';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

check('self-contribution share raised to 65%', SELF_CONTRIBUTION_SHARE >= 0.65, String(SELF_CONTRIBUTION_SHARE));
// Surplus cap: 25% of treasury above 3 months payroll cover.
check('grant cap = 25% of surplus above payroll cover',
  grantCapGold({ treasuryGold: 1500, payrollDueGold: 370 }) === Math.floor(0.25 * (1500 - 3 * 370)),
  String(grantCapGold({ treasuryGold: 1500, payrollDueGold: 370 })));
check('grant cap = 0 at/below payroll cover',
  grantCapGold({ treasuryGold: 1000, payrollDueGold: 370 }) === 0);
check('grant cap never negative on forged inputs',
  grantCapGold({ treasuryGold: Number.NaN, payrollDueGold: -5 }) === 0);

function scenario(wealth: number, extra: Record<string, unknown> = {}) {
  const s: any = createFreshGameState(3);
  const citizens = s.citizens.map((c: any, i: number) => ({
    ...c, wealth: i < 6 ? wealth : c.wealth,
    traits: { ...c.traits, ambition: 'driven' },
  }));
  const stats: any = { ...createZeroLastMonthStats(), unmetFood: 10, stalledChainSlots: [], leisureRevenue: 50 };
  const staffing = computeStaffing(s.cubes, s.population, citizens);
  return runMonthlyLandRequests({
    cubes: s.cubes, citizens, landRequests: [], totalMonths: 60,
    population: s.population, chains: s.chains,
    warehouse: { ...s.warehouse, flour: 50, wheat: 50, cotton: 50, cloth: 50, clothes: 50 },
    lastMonthStats: stats, staffedSlots: staffing.staffedSlots, ...extra,
  } as any);
}

// Rhythm: many live signals, one grant slot per month.
{
  const res = scenario(90, { treasuryGold: 5000, payrollDueGold: 100 });
  const grants = res.generated.filter((r: any) => (r.grantAsk ?? 0) > 0);
  check('at most one grant-bearing request generated per month',
    grants.length <= 1, JSON.stringify(res.generated.map((r: any) => [r.businessThemeId, r.grantAsk])));
  check('the month still generates its one grant request', grants.length === 1);
}
// Surplus cap binds: tiny surplus -> no grant request this month.
{
  const res = scenario(90, { treasuryGold: 320, payrollDueGold: 100 });
  const grants = res.generated.filter((r: any) => (r.grantAsk ?? 0) > 0);
  check('grant above surplus cap is not generated', grants.length === 0,
    JSON.stringify(res.generated.map((r: any) => [r.businessThemeId, r.grantAsk])));
}
// Self-funded founders are not rhythm-limited.
{
  const res = scenario(100000, { treasuryGold: 5000, payrollDueGold: 100 });
  check('self-funded requests still generate freely',
    res.generated.length >= 2 && res.generated.every((r: any) => (r.grantAsk ?? 0) === 0),
    JSON.stringify(res.generated.map((r: any) => [r.businessThemeId, r.grantAsk])));
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
