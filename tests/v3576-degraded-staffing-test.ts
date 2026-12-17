// V3.576: computeStaffing counted degraded stopped buildings in the
// labour pool — a stopped wheat farm (higher priority, 2 workers)
// consumed both workers and left a standing bakery unstaffed,
// although the stopped farm produces nothing (production returns
// early on degraded). Same class as V3.552-V3.575: a degraded
// building grants no standing benefit and makes no standing demand.
import { GAME_VERSION } from '../src/game/updateGuard';
import { computeStaffing, makeSlotKey } from '../src/game/production';
import type { Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.576', parseFloat(GAME_VERSION.slice(1)) >= 3.576, GAME_VERSION);

function cube(patch: Partial<Cube>): Cube {
  return {
    id: 0, row: 0, col: 0, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1,
    ...patch,
  } as Cube;
}

// Degraded wheat farm (2 workers, priority above bakery) + standing
// bakery (1 worker), pool of 2: bakery must be staffed, farm not.
{
  const farm = cube({ id: 10, themeId: 'wheat_farm' as ThemeId, degraded: true });
  const bakery = cube({ id: 11, themeId: 'bakery' as ThemeId });
  const s = computeStaffing([farm, bakery], 2);
  ok('standing bakery staffed', s.staffedSlots.has(makeSlotKey(11, 0)),
    JSON.stringify([...s.staffedSlots]));
  ok('degraded farm not staffed', !s.staffedSlots.has(makeSlotKey(10, 0)));
  ok('needed counts standing only', s.totalWorkersNeeded === 1,
    `needed=${s.totalWorkersNeeded}`);
  ok('employed counts standing only', s.totalWorkersEmployed === 1,
    `employed=${s.totalWorkersEmployed}`);
  ok('no partial crew in degraded farm', !s.partialSlots.has(makeSlotKey(10, 0)));
}

// Control: standing farm + bakery, pool of 3 — both staffed as before.
{
  const farm = cube({ id: 10, themeId: 'wheat_farm' as ThemeId });
  const bakery = cube({ id: 11, themeId: 'bakery' as ThemeId });
  const s = computeStaffing([farm, bakery], 3);
  ok('control both staffed',
    s.staffedSlots.has(makeSlotKey(10, 0)) && s.staffedSlots.has(makeSlotKey(11, 0)));
  ok('control needed 3 employed 3',
    s.totalWorkersNeeded === 3 && s.totalWorkersEmployed === 3,
    `needed=${s.totalWorkersNeeded} employed=${s.totalWorkersEmployed}`);
}

console.log(fails ? `${fails} FAIL` : 'v3576 ok');
if (fails) process.exit(1);
