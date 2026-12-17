// V3.663: chain pace (tick progress + Inspector ETA) read raw
// slot records — the private owner's spouse, a record naming a
// dead employer, the owner seated as his own employee, or a crown
// record claiming a private employer bent production pace though
// no registered seat exists (workerCounts law, V3.611/V3.632).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getChainBuildingStatus } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.663', parseFloat(GAME_VERSION.slice(1)) >= 3.663, GAME_VERSION);

const state = createFreshGameState();
const TM = 36;
function citizen(id: number, patch: Partial<Citizen>): Citizen {
  return {
    ...state.citizens[0],
    id, spouseId: null, parentIds: null, birthMonth: TM - 30,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    jobSinceMonth: null, cvFiled: false, cvFiledMonth: null,
    needHistory7: [0], skills: { bakery: 25 }, illness: null,
    ...patch,
  } as Citizen;
}
function cube(patch: Partial<Cube>): Cube {
  return {
    id: 11, row: 0, col: 0, owner: 'player', themeId: 'bakery',
    secondThemeId: null, naturalFeature: null, degraded: false,
    privateOwnerId: null, builtAt: 1, secondBuiltAt: 1,
    ...patch,
  } as Cube;
}
const pace = (cs: Citizen[], cubes: Cube[], slot: 0 | 1 = 0) =>
  getChainBuildingStatus(
    cubes, state.chains, state.warehouse, cubes[0].id, slot,
    new Set([makeSlotKey(cubes[0].id, slot)]), undefined,
    { citizens: cs, totalMonths: TM },
  )?.pace ?? -1;
const seated = (id: number, patch: Partial<Citizen> = {}) =>
  citizen(id, { jobCubeId: 11, jobSlot: 0, jobThemeId: 'bakery', ...patch });

// Owner's spouse bends no pace.
{
  const priv = cube({ privateOwnerId: 50 });
  const owner = citizen(50, { spouseId: 51 });
  const spouse = seated(51, { spouseId: 50, employerId: 50 });
  ok('spouse pace 1', pace([owner, spouse], [priv]) === 1, String(pace([owner, spouse], [priv])));
}
// Dead/absent employer bends no pace.
{
  const priv = cube({ privateOwnerId: 99 });
  const worker = seated(52, { employerId: 99 });
  ok('dead employer pace 1', pace([worker], [priv]) === 1, String(pace([worker], [priv])));
}
// Owner seated as his own employee bends no pace.
{
  const priv = cube({ privateOwnerId: 50 });
  const owner = seated(50, { employerId: 50 });
  ok('owner-self pace 1', pace([owner], [priv]) === 1, String(pace([owner], [priv])));
}
// Crown record claiming a private employer bends no pace.
{
  const crown = cube({});
  const worker = seated(53, { employerId: 77 });
  ok('crown fake employer pace 1', pace([worker], [crown]) === 1, String(pace([worker], [crown])));
}
// Controls: crown first/second slot and registered private
// employee still bend pace.
{
  const crown = cube({});
  ok('crown pace bends', pace([seated(2)], [crown]) !== 1, String(pace([seated(2)], [crown])));
  const second = cube({ themeId: null, secondThemeId: 'bakery' });
  const worker2 = seated(3, { jobSlot: 1 });
  ok('second slot pace bends', pace([worker2], [second], 1) !== 1, String(pace([worker2], [second], 1)));
  const priv = cube({ privateOwnerId: 50 });
  const owner = citizen(50, {});
  const emp = seated(54, { employerId: 50 });
  ok('private pace bends', pace([owner, emp], [priv]) !== 1, String(pace([owner, emp], [priv])));
}

console.log(fails ? `${fails} FAIL` : 'v3663 ok');
if (fails) process.exit(1);
