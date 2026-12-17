// V3.689: general-production pace (tick progress + Inspector ETA)
// read raw slot records — the private owner's spouse, a record
// naming a dead employer, the owner seated as his own employee, a
// crown record claiming a private employer, or a private
// second-slot record bent production pace though no registered
// seat exists (workerCounts law, V3.611; chain pace fixed V3.663).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { advanceProductionTick, cyclePaceForSlot } from '../src/game/production';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.689', parseFloat(GAME_VERSION.slice(1)) >= 3.689, GAME_VERSION);

const state = createFreshGameState();
const TM = 36;
const baseCube = state.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId)!;
function citizen(id: number, patch: Partial<Citizen>): Citizen {
  return {
    ...state.citizens[0],
    id, spouseId: null, parentIds: null, birthMonth: TM - 30,
    jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
    jobSinceMonth: null, cvFiled: false, cvFiledMonth: null,
    needHistory7: [0], skills: { forest: 25 }, illness: null,
    prayerBuffUntil: 0,
    ...patch,
  } as Citizen;
}
function cubes(patch: Partial<Cube>): Cube[] {
  return state.cubes.map((c) => c.id === baseCube.id
    ? { ...c, themeId: 'forest' as const, secondThemeId: null, degraded: false, privateOwnerId: null, progress: 10, secondProgress: 0, ...patch }
    : { ...c, themeId: null, secondThemeId: null });
}
const seated = (id: number, patch: Partial<Citizen> = {}) =>
  citizen(id, { jobCubeId: baseCube.id, jobSlot: 0, jobThemeId: 'forest', ...patch });
const pace = (cs: Citizen[], csCubes: Cube[], slot: 0 | 1 = 0) =>
  cyclePaceForSlot({ cubes: csCubes, citizens: cs, totalMonths: TM, cubeId: baseCube.id, slot });

// Owner's spouse bends no pace.
{
  const priv = cubes({ privateOwnerId: 50 });
  const owner = citizen(50, { spouseId: 51 });
  const spouse = seated(51, { spouseId: 50, employerId: 50 });
  ok('spouse pace 1', pace([owner, spouse], priv) === 1, String(pace([owner, spouse], priv)));
}
// Dead/absent employer bends no pace.
{
  const priv = cubes({ privateOwnerId: 99 });
  const worker = seated(52, { employerId: 99 });
  ok('dead employer pace 1', pace([worker], priv) === 1, String(pace([worker], priv)));
}
// Owner seated as his own employee bends no pace.
{
  const priv = cubes({ privateOwnerId: 50 });
  const owner = seated(50, { employerId: 50 });
  ok('owner-self pace 1', pace([owner], priv) === 1, String(pace([owner], priv)));
}
// Crown record claiming a private employer bends no pace —
// neither the Inspector ETA nor the tick progress itself.
{
  const crown = cubes({});
  const worker = seated(53, { employerId: 77 });
  ok('crown fake employer pace 1', pace([worker], crown) === 1, String(pace([worker], crown)));
  const ticked = advanceProductionTick(
    crown, { ...state.warehouse }, state.gold, 6, [worker], {}, 0, TM,
  );
  const delta = ticked.cubes[baseCube.id].progress - 10;
  ok('crown fake employer tick delta 1', Math.abs(delta - 1) < 1e-9, String(delta));
}
// Private second-slot record bends no pace.
{
  const priv = cubes({ privateOwnerId: 50, themeId: null, secondThemeId: 'forest' });
  const owner = citizen(50, {});
  const worker = seated(54, { jobSlot: 1, employerId: 50 });
  ok('private second slot pace 1', pace([owner, worker], priv, 1) === 1, String(pace([owner, worker], priv, 1)));
}
// Controls: crown first/second slot and registered private
// employee still bend pace; tick delta equals panel pace.
{
  const crown = cubes({});
  const worker = seated(2);
  ok('crown pace bends', pace([worker], crown) !== 1, String(pace([worker], crown)));
  const ticked = advanceProductionTick(
    crown, { ...state.warehouse }, state.gold, 6, [worker], {}, 0, TM,
  );
  const delta = ticked.cubes[baseCube.id].progress - 10;
  ok('crown tick delta equals pace', Math.abs(delta - pace([worker], crown)) < 1e-9,
    `delta ${delta} pace ${pace([worker], crown)}`);
  const second = cubes({ themeId: null, secondThemeId: 'forest' });
  const worker2 = seated(3, { jobSlot: 1 });
  ok('second slot pace bends', pace([worker2], second, 1) !== 1, String(pace([worker2], second, 1)));
  const priv = cubes({ privateOwnerId: 50 });
  const owner = citizen(50, {});
  const emp = seated(55, { employerId: 50 });
  ok('private pace bends', pace([owner, emp], priv) !== 1, String(pace([owner, emp], priv)));
}

console.log(fails ? `${fails} FAIL` : 'v3689 ok');
if (fails) process.exit(1);
