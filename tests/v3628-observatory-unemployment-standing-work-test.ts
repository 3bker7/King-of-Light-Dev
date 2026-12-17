// V3.628 — observatory unemployment counted raw job records:
// an adult seated in a degraded stopped workplace (produces
// nothing, paid no wage, walks to no shift — V3.552/V3.621), a
// demolished/repurposed workplace, or a degraded second slot was
// read as employed, so the advisor observatory understated
// unemployment. Same law as workingCitizenIds (V3.611): only a
// registered seat in a standing workplace is work. Standing
// first/second-slot controls keep counting as employed.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { measureKingdom } from '../src/game/integrationAudit';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.628', parseFloat(GAME_VERSION.slice(1)) >= 3.628, GAME_VERSION);

const base: any = createFreshGameState();
const totalMonths = base.totalMonths;
const cubeId = base.cubes.find((c: any) => c.owner === 'player').id;

const measure = (citizenPatch: any, cubePatch: any) => {
  const citizen = {
    ...base.citizens[0], id: 9101, householdId: 9101, spouseId: null,
    birthMonth: totalMonths - 30 * 12,
    jobCubeId: cubeId, jobSlot: 0, jobThemeId: 'farm', employerId: null,
    ...citizenPatch,
  };
  const cubes = base.cubes.map((c: any) =>
    c.id === cubeId
      ? { ...c, owner: 'player', themeId: 'farm', secondThemeId: null, degraded: false, privateOwnerId: null, ...cubePatch }
      : c);
  return measureKingdom({
    citizens: [citizen], cubes, totalMonths,
    gold: base.gold, arrears: 0, landRequests: [],
    taxPolicy: base.taxPolicy, satisfaction: base.satisfaction,
    reputation: base.reputation,
  } as any).unemployment;
};

const standing = measure({}, {});
const degraded = measure({}, { degraded: true });
const degradedSecond = measure({ jobSlot: 1 },
  { themeId: 'garden', secondThemeId: 'farm', degraded: true });
const demolished = measure({}, { themeId: 'garden' });
const jobless = measure({ jobCubeId: null, jobThemeId: null }, {});
const standingSecond = measure({ jobSlot: 1 },
  { themeId: 'garden', secondThemeId: 'farm' });

ok('standing worker not unemployed', standing.numerator === 0 && standing.denominator === 1,
  JSON.stringify(standing));
ok('degraded workplace counts unemployed', degraded.numerator === 1,
  JSON.stringify(degraded));
ok('degraded second-slot counts unemployed', degradedSecond.numerator === 1,
  JSON.stringify(degradedSecond));
ok('demolished workplace counts unemployed', demolished.numerator === 1,
  JSON.stringify(demolished));
ok('jobless counts unemployed', jobless.numerator === 1, JSON.stringify(jobless));
ok('standing second-slot still employed', standingSecond.numerator === 0,
  JSON.stringify(standingSecond));

console.log(fails ? `${fails} FAIL` : 'v3628 ok');
process.exit(fails ? 1 : 0);
