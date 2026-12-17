// V3.581: computeWorkerCounts counted a degraded stopped
// building's crew posts as needed/vacant seats although staffing
// (V3.576), newcomer seats (V3.561) and the wage market (V3.579)
// already read standing buildings only — the labor office promised
// vacant seats in a building hiring nobody. Needed/vacant now read
// standing buildings only; a standing building is unchanged.
import { GAME_VERSION } from '../src/game/updateGuard';
import { THEMES } from '../src/game/constants';
import { computeWorkerCounts } from '../src/game/workerCounts';
import type { Cube, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.581', parseFloat(GAME_VERSION.slice(1)) >= 3.581, GAME_VERSION);

function cube(patch: Partial<Cube>): Cube {
  return {
    id: 0, row: 0, col: 0, owner: 'player', themeId: null,
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1,
    ...patch,
  } as Cube;
}
const theme = 'bakery' as ThemeId;
const crew = THEMES[theme].workers;

// Degraded bakery alone: no needed seats, no vacant promise.
{
  const stopped = cube({ id: 10, themeId: theme, degraded: true });
  const counts = computeWorkerCounts([stopped], [], 0, 12);
  ok('degraded needed 0', counts.needed === 0, String(counts.needed));
  ok('degraded vacant 0', counts.vacant === 0, String(counts.vacant));
}

// Degraded second slot likewise.
{
  const stopped = cube({ id: 10, themeId: 'house' as ThemeId, secondThemeId: theme, degraded: true });
  const counts = computeWorkerCounts([stopped], [], 0, 12);
  ok('degraded second slot needed 0', counts.needed === 0, String(counts.needed));
}

// Mixed: only the standing bakery's seats are needed/vacant.
{
  const stopped = cube({ id: 10, themeId: theme, degraded: true });
  const standing = cube({ id: 11, themeId: theme });
  const counts = computeWorkerCounts([stopped, standing], [], 0, 12);
  ok('mixed needed standing only', counts.needed === crew, String(counts.needed));
  ok('mixed vacant standing only', counts.vacant === crew, String(counts.vacant));
}

// Control: standing bakery alone unchanged.
{
  const standing = cube({ id: 11, themeId: theme });
  const counts = computeWorkerCounts([standing], [], 0, 12);
  ok('control needed crew', counts.needed === crew, String(counts.needed));
  ok('control vacant crew', counts.vacant === crew, String(counts.vacant));
}

console.log(fails ? `${fails} FAIL` : 'v3581 ok');
if (fails) process.exit(1);
