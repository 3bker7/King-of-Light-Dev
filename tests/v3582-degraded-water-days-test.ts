// V3.582: computeWaterDaysOfSupply counted a degraded stopped
// building's water consumption although its production already
// excluded degraded — a stopped tea farm drank warehouse water in
// the advisor/needs water-days figure while producing nothing, so
// the kingdom read a false water shortage. Consumption now reads
// standing buildings only; a standing building is unchanged.
import { GAME_VERSION } from '../src/game/updateGuard';
import { computeWaterDaysOfSupply } from '../src/game/people';
import type { Cube, ThemeId, Warehouse } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.582', parseFloat(GAME_VERSION.slice(1)) >= 3.582, GAME_VERSION);

function cube(patch: Partial<Cube>): Cube {
  return {
    id: 0, row: 0, col: 0, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1,
    ...patch,
  } as Cube;
}
const warehouse = { water: 100 } as Warehouse;
const theme = 'tea_farm' as ThemeId;

// No buildings: people only (10 people / 2 per water = 5/day) -> 20 days.
const baseline = computeWaterDaysOfSupply(warehouse, [], 10);
ok('baseline 20 days', baseline === 20, String(baseline));

// Degraded tea farm alone: stopped, drinks nothing -> baseline.
{
  const stopped = cube({ id: 10, themeId: theme, degraded: true });
  const days = computeWaterDaysOfSupply(warehouse, [stopped], 10);
  ok('degraded drinks nothing', days === baseline, String(days));
}

// Degraded second slot likewise.
{
  const stopped = cube({ id: 10, themeId: 'house' as ThemeId, secondThemeId: theme, degraded: true });
  const days = computeWaterDaysOfSupply(warehouse, [stopped], 10);
  ok('degraded second slot drinks nothing', days === baseline, String(days));
}

// Mixed: only the standing farm's consumption counts.
{
  const stopped = cube({ id: 10, themeId: theme, degraded: true });
  const standing = cube({ id: 11, themeId: theme });
  const mixed = computeWaterDaysOfSupply(warehouse, [stopped, standing], 10);
  const standingOnly = computeWaterDaysOfSupply(warehouse, [standing], 10);
  ok('mixed equals standing only', mixed === standingOnly, `${mixed} vs ${standingOnly}`);
  ok('standing farm does drink', standingOnly < baseline, String(standingOnly));
}

console.log(fails ? `${fails} FAIL` : 'v3582 ok');
if (fails) process.exit(1);
