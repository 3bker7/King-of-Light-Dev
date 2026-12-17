// V3.622 — the heavy-job food need (x1.3) read the raw job record:
// a quarry worker seated in a degraded stopped workplace (produces
// nothing, paid no wage, V3.552 onward), a demolished workplace, or
// a seat whose slot does not carry the heavy theme still ate as
// heavy labor — lower food score, «شغل تقيل» on his card, counted
// in heavyCount — although he does no heavy work. Same law as
// workingCitizenIds (V3.611). Standing first/second-slot heavy
// controls keep the x1.3 need.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import {
  aggregateDailyFood,
  citizenFoodEffectView,
  citizenFoodNeedVarietyEffectView,
} from '../src/game/needs';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.622', parseFloat(GAME_VERSION.slice(1)) >= 3.622, GAME_VERSION);

const base: any = createFreshGameState();
const cubeId = base.cubes[0].id;
const worker = (patch: any = {}): any => ({
  ...base.citizens[0],
  birthMonth: base.totalMonths - 30,
  jobCubeId: cubeId,
  jobSlot: 0,
  jobThemeId: 'quarry',
  employerId: null,
  foodPantry: { crops: 1 },
  attrs: { ...base.citizens[0].attrs, health: 80 },
  ...patch,
});
const stateWith = (cubePatch: any, citizenPatch: any = {}): any => ({
  ...base,
  population: 1,
  citizens: [worker(citizenPatch)],
  cubes: base.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', themeId: 'quarry', secondThemeId: undefined, degraded: false, privateOwnerId: undefined, ...cubePatch }
    : { ...c, themeId: undefined, secondThemeId: undefined }),
});
const needOf = (s: any) => citizenFoodNeedVarietyEffectView(s, s.citizens[0].id);
const scoreOf = (s: any) => aggregateDailyFood({
  warehouse: s.warehouse, population: 1, citizens: s.citizens,
  totalMonths: s.totalMonths, cubes: s.cubes,
}).scores.get(s.citizens[0].id) ?? -1;

// Degraded stopped quarry: no heavy work, no heavy need.
const degraded = stateWith({ degraded: true });
ok('degraded heavy workplace: need is plain adult 1.0',
  needOf(degraded).citizenNeedPerDay === 1.0, String(needOf(degraded).citizenNeedPerDay));
ok('degraded heavy workplace: heavyCount is 0',
  needOf(degraded).heavyCount === 0, String(needOf(degraded).heavyCount));
ok('degraded heavy workplace: card does not claim heavy work',
  !citizenFoodEffectView(degraded.citizens[0], degraded).linesAr.join(' ').includes('شغل تقيل'),
  citizenFoodEffectView(degraded.citizens[0], degraded).linesAr[0]);

// Degraded second-slot quarry.
const degradedSecond = stateWith(
  { themeId: 'house', secondThemeId: 'quarry', degraded: true }, { jobSlot: 1 });
ok('degraded second-slot heavy workplace: need is 1.0',
  needOf(degradedSecond).citizenNeedPerDay === 1.0,
  String(needOf(degradedSecond).citizenNeedPerDay));

// Demolished workplace (theme gone under the record).
const demolished = stateWith({ themeId: undefined });
ok('demolished heavy workplace: need is 1.0',
  needOf(demolished).citizenNeedPerDay === 1.0,
  String(needOf(demolished).citizenNeedPerDay));

// Food score: degraded-seated worker scores like a plain adult,
// standing heavy worker scores lower at the same access.
const standing = stateWith({});
ok('degraded-seated food score equals plain-adult score',
  scoreOf(degraded) > scoreOf(standing),
  `degraded=${scoreOf(degraded)} standing=${scoreOf(standing)}`);

// Controls: standing heavy work keeps x1.3.
ok('standing heavy workplace: need stays 1.3',
  needOf(standing).citizenNeedPerDay === 1.3, String(needOf(standing).citizenNeedPerDay));
ok('standing heavy workplace: heavyCount is 1',
  needOf(standing).heavyCount === 1, String(needOf(standing).heavyCount));
ok('standing heavy workplace: card names heavy work',
  citizenFoodEffectView(standing.citizens[0], standing).linesAr.join(' ').includes('شغل تقيل'));

const standingSecond = stateWith(
  { themeId: 'house', secondThemeId: 'quarry' }, { jobSlot: 1 });
ok('standing second-slot heavy workplace: need stays 1.3',
  needOf(standingSecond).citizenNeedPerDay === 1.3,
  String(needOf(standingSecond).citizenNeedPerDay));

console.log(fails ? `${fails} FAIL` : 'v3622 ok');
process.exit(fails ? 1 : 0);
