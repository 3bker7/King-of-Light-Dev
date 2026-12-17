// V3.578: cemetery stats counted a degraded stopped plot's 30
// graves as capacity, though burial refuses it (V3.568) and the
// advisor excludes it — the offices panel promised space that
// receives nobody while the queue grew unexplained. Capacity is
// standing plots' space plus graves already buried in stopped
// plots (they stay buried, never phantom free space).
import { GAME_VERSION } from '../src/game/updateGuard';
import { getCemeteryStats } from '../src/game/inheritance';
import { createFreshGameState } from '../src/game/gameState';
import type { Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.578', parseFloat(GAME_VERSION.slice(1)) >= 3.578, GAME_VERSION);

function cube(patch: Partial<Cube>): Cube {
  return {
    id: 0, row: 0, col: 0, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1,
    ...patch,
  } as Cube;
}
const grave = (citizenId: number, cubeId: number | null) =>
  ({ citizenId, cubeId, slot: cubeId === null ? null : 0, visits: 0 }) as never;
const cemetery = (graves: never[]) =>
  ({ graves, nextGraveId: graves.length + 1 }) as never;

// Only a degraded empty plot, one queued: no capacity promised.
{
  const stopped = cube({ id: 10, themeId: 'cemetery' as ThemeId, degraded: true });
  const stats = getCemeteryStats(cemetery([grave(1, null)]), [stopped]);
  ok('degraded empty plot capacity 0', stats.capacity === 0, String(stats.capacity));
  ok('queued still 1', stats.queued === 1, String(stats.queued));
}

// Degraded plot with 2 buried + standing empty plot: capacity is
// the standing 30 plus the 2 already buried, buried never above it.
{
  const stopped = cube({ id: 10, themeId: 'cemetery' as ThemeId, degraded: true });
  const standing = cube({ id: 11, themeId: 'cemetery' as ThemeId });
  const stats = getCemeteryStats(
    cemetery([grave(1, 10), grave(2, 10)]), [stopped, standing]);
  ok('capacity standing+buried-stopped', stats.capacity === 32, String(stats.capacity));
  ok('buried 2', stats.buried === 2, String(stats.buried));
}

// Control: standing plot alone keeps its 30.
{
  const standing = cube({ id: 11, secondThemeId: 'cemetery' as ThemeId });
  const stats = getCemeteryStats(cemetery([]), [standing]);
  ok('control capacity 30', stats.capacity === 30, String(stats.capacity));
  ok('control plots 1', stats.plots === 1, String(stats.plots));
}

console.log(fails ? `${fails} FAIL` : 'v3578 ok');
if (fails) process.exit(1);
