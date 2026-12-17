// V3.631: living-allowance income measurement read the CURRENT slot
// theme of any job record — a worker whose building was repurposed
// (slot theme no longer his job), whose cube is no longer the
// player's, or a 14-17 holder was measured as earning a wage nobody
// pays (registered seats are adult, player-owned, theme-matched —
// workerCounts law), shrinking the household allowance gap.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { measureHouseholdIncome } from '../src/game/livingAllowance';
import type { Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.631', parseFloat(GAME_VERSION.slice(1)) >= 3.631, GAME_VERSION);

function fixture(opts: { repurposed?: boolean; foreign?: boolean; teen?: boolean; second?: boolean } = {}) {
  const s = createFreshGameState(3);
  const cube = s.cubes.filter((c) => c.owner === 'player')[0];
  const cubes: Cube[] = s.cubes.map((c) =>
    c.id === cube.id
      ? {
          ...c,
          owner: opts.foreign ? ('none' as const) : c.owner,
          themeId: opts.second ? ('house' as const) : opts.repurposed ? ('quarry' as const) : ('farm' as const),
          secondThemeId: opts.second ? (opts.repurposed ? ('quarry' as const) : ('farm' as const)) : null,
          degraded: false,
        }
      : c
  );
  const worker = {
    ...s.citizens[0], wealth: 0, householdId: 900,
    jobCubeId: cube.id, jobSlot: (opts.second ? 1 : 0) as 0 | 1,
    jobThemeId: 'farm' as const, employerId: null,
    // ageYears = totalMonths - birthMonth; TM=36, teen is 16
    birthMonth: opts.teen ? 36 - 16 : -30 * 12,
  };
  return { members: [worker], cubes };
}

const measure = (f: ReturnType<typeof fixture>) =>
  measureHouseholdIncome({
    members: f.members, cubes: f.cubes,
    minimumWageGold: 12, totalMonths: 36,
  });

ok('repurposed slot earns no measured wage',
  measure(fixture({ repurposed: true })) === 0, `income=${measure(fixture({ repurposed: true }))}`);
ok('second-slot repurposed earns no measured wage',
  measure(fixture({ repurposed: true, second: true })) === 0, `income=${measure(fixture({ repurposed: true, second: true }))}`);
ok('foreign cube earns no measured wage',
  measure(fixture({ foreign: true })) === 0, `income=${measure(fixture({ foreign: true }))}`);
ok('teen holder earns no measured wage',
  measure(fixture({ teen: true })) === 0, `income=${measure(fixture({ teen: true }))}`);
ok('standing farm worker keeps floored wage 12',
  measure(fixture()) === 12, `income=${measure(fixture())}`);
ok('second-slot standing worker keeps wage 12',
  measure(fixture({ second: true })) === 12, `income=${measure(fixture({ second: true }))}`);

console.log(fails ? `${fails} FAIL` : 'v3631 ok');
process.exit(fails ? 1 : 0);
