// V3.595: upkeep exemption read only the first slot. The signal
// tower is half-footprint, so a real building beside it escaped
// upkeep entirely, while a signal tower in the second slot beside
// a real building was charged as if it were a second building.
// Exemption is per slot: palace/diamond/tower slots pay nothing,
// every other built slot pays its own upkeep.
import { GAME_VERSION } from '../src/game/updateGuard';
import { computeUpkeepDue, UPKEEP_PER_BUILT_SLOT } from '../src/game/classes';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.595', parseFloat(GAME_VERSION.slice(1)) >= 3.595, GAME_VERSION);

const cube = (over: Record<string, unknown> = {}) => ({
  id: 1, owner: 'player', themeId: null, secondThemeId: null, ...over,
}) as never;
const due = (cubes: never[]) => computeUpkeepDue(cubes, 0, 5);

ok('building beside signal tower pays its upkeep',
  due([cube({ themeId: 'signal_tower', secondThemeId: 'shop' })]).perCube.get(1)
    === UPKEEP_PER_BUILT_SLOT);
ok('signal tower in second slot adds no upkeep',
  due([cube({ themeId: 'shop', secondThemeId: 'signal_tower' })]).perCube.get(1)
    === UPKEEP_PER_BUILT_SLOT);
ok('palace alone exempt (control)',
  !due([cube({ themeId: 'palace' })]).perCube.has(1));
ok('two real buildings pay both slots (control)',
  due([cube({ themeId: 'shop', secondThemeId: 'house' })]).perCube.get(1)
    === 2 * UPKEEP_PER_BUILT_SLOT);

console.log(fails ? `${fails} FAIL` : 'v3595 ok');
process.exit(fails ? 1 : 0);
