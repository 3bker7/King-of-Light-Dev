// V3.606: living-allowance income measurement counted the table wage
// of a worker seated in a degraded (maintenance-stopped) building —
// staffing excludes degraded buildings, so he is paid no wage, yet
// his household was measured as earning it and the allowance gap
// shrank by a phantom wage. Standing workplaces keep their wage.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { measureHouseholdIncome } from '../src/game/livingAllowance';
import type { Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.606', parseFloat(GAME_VERSION.slice(1)) >= 3.606, GAME_VERSION);

function fixture(degraded: boolean, second = false) {
  const s = createFreshGameState(3);
  const empty = s.cubes.filter((c) => c.owner === 'player');
  const cube = empty[0];
  const cubes: Cube[] = s.cubes.map((c) =>
    c.id === cube.id
      ? second
        ? { ...c, themeId: 'house' as const, secondThemeId: 'farm' as const, degraded }
        : { ...c, themeId: 'farm' as const, secondThemeId: null, degraded }
      : c
  );
  const worker = {
    ...s.citizens[0], wealth: 0, householdId: 900,
    jobCubeId: cube.id, jobSlot: (second ? 1 : 0) as 0 | 1,
    jobThemeId: 'farm' as const, employerId: null,
    birthMonth: -30 * 12,
  };
  return { members: [worker], cubes };
}

const measure = (f: ReturnType<typeof fixture>) =>
  measureHouseholdIncome({
    members: f.members, cubes: f.cubes,
    minimumWageGold: 12, totalMonths: 36,
  });

ok('stopped farm worker earns no measured wage',
  measure(fixture(true)) === 0, `income=${measure(fixture(true))}`);
ok('second-slot stopped worker earns no measured wage',
  measure(fixture(true, true)) === 0, `income=${measure(fixture(true, true))}`);
ok('standing farm worker keeps floored wage 12',
  measure(fixture(false)) === 12, `income=${measure(fixture(false))}`);

console.log(fails ? `${fails} FAIL` : 'v3606 ok');
process.exit(fails ? 1 : 0);
