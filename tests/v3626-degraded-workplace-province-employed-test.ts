// V3.626 — province employedCitizens (ProvincePanel) reads raw
// job records: a worker in a degraded stopped workplace (produces
// nothing, paid no wage, walks to no shift — V3.552/V3.621), a
// demolished workplace, a degraded second slot, or a child holder
// still counted as employed in his province. Same law as
// workingCitizenIds (V3.611). Standing controls keep counting.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { computeProvinces } from '../src/game/provinces';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.626', parseFloat(GAME_VERSION.slice(1)) >= 3.626, GAME_VERSION);

const base: any = createFreshGameState();
const workCube = base.cubes.find((c: any) => c.owner === 'player' && !c.themeId);
const employedTotal = (cubePatch: any, citizenPatch: any = {}): number => {
  const cubes = base.cubes.map((c: any) => c.id === workCube.id
    ? { ...c, themeId: 'quarry', secondThemeId: null, degraded: false, privateOwnerId: undefined, ...cubePatch }
    : c);
  const citizens = base.citizens.map((c: any, i: number) => i === 0
    ? { ...c, jobCubeId: workCube.id, jobSlot: 0, jobThemeId: 'quarry', employerId: null, ...citizenPatch }
    : { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null });
  const provinces = computeProvinces({
    cubes, citizens, population: citizens.length, totalMonths: base.totalMonths,
  } as any);
  return provinces.reduce((s: number, p: any) => s + p.employedCitizens, 0);
};

ok('degraded workplace: not employed', employedTotal({ degraded: true }) === 0,
  String(employedTotal({ degraded: true })));
ok('degraded second-slot workplace: not employed',
  employedTotal({ themeId: 'house', secondThemeId: 'quarry', degraded: true }, { jobSlot: 1 }) === 0);
ok('demolished workplace: not employed',
  employedTotal({ themeId: null }) === 0);
ok('child job holder: not employed',
  employedTotal({}, { birthMonth: base.totalMonths - 10 }) === 0);
ok('standing workplace: employed kept', employedTotal({}) === 1,
  String(employedTotal({})));
ok('standing second-slot workplace: employed kept',
  employedTotal({ themeId: 'house', secondThemeId: 'quarry' }, { jobSlot: 1 }) === 1);

console.log(fails ? `${fails} FAIL` : 'v3626 ok');
process.exit(fails ? 1 : 0);
