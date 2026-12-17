// V3.651 — default work dress reads raw jobThemeId: a worker in a
// degraded stopped workplace, a demolished/repurposed seat, or a
// minor's record still wore 'work' tier dress in the 3D world, the
// published visit appearance and the citizen card ('ملابس عمل'),
// though no wage, shift or production reaches him. Same
// workingCitizenIds law (V3.611/V3.650).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getCitizenRenderWardrobe, wardrobeRenderKey } from '../src/game/wardrobe';
import { citizenAppearance } from '../src/game/kingdomShape';
import { workingCitizenIds } from '../src/game/workerCounts';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.651', parseFloat(GAME_VERSION.slice(1)) >= 3.651, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const farmCube = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'farm');
const mk = (over: any): any => ({
  ...template, gender: 'm', spouseId: null, parentIds: null, employerId: null,
  homeCubeId: null, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm',
  opinionOfKing: 0, illness: null, affinities: undefined,
  conversationLog: undefined, preferredVenueCubeId: null,
  wealthClass: 'working', wardrobe: { outfits: [], current: -1, shoes: null },
  birthMonth: TM - 30, ...over,
});
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === farmCube.id
    ? { ...c, themeId: 'farm', secondThemeId: null, privateOwnerId: null, degraded: false, ...patch }
    : c);
const tier = (citizens: any[], cubes: any[]) =>
  (getCitizenRenderWardrobe as any)(citizens[0], workingCitizenIds(cubes, citizens, TM)).tier;
const key = (citizens: any[], cubes: any[]) =>
  (wardrobeRenderKey as any)(citizens[0], workingCitizenIds(cubes, citizens, TM));

const standing = [mk({ id: 1 })];
ok('standing worker work dress', tier(standing, cubesWith({})) === 'work', tier(standing, cubesWith({})));
const second = [mk({ id: 1, jobSlot: 1 })];
ok('second-slot standing work dress',
  tier(second, cubesWith({ themeId: 'house', secondThemeId: 'farm' })) === 'work');

const degraded = cubesWith({ degraded: true });
ok('degraded worker no work dress', tier(standing, degraded) !== 'work', tier(standing, degraded));
ok('degraded appearance not work robe',
  citizenAppearance(standing[0], TM, false, workingCitizenIds(degraded, standing, TM) as any).robe
    !== (getCitizenRenderWardrobe as any)(standing[0]).robeColor);

const demolished = [mk({ id: 1, jobCubeId: 99999 })];
ok('demolished worker no work dress', tier(demolished, cubesWith({})) !== 'work');
const repurposed = cubesWith({ themeId: 'house' });
ok('repurposed worker no work dress', tier(standing, repurposed) !== 'work');
const minor = [mk({ id: 1, birthMonth: TM - 10 })];
ok('minor record no work dress', tier(minor, cubesWith({})) !== 'work', tier(minor, cubesWith({})));

// Render key must change when the workplace stops, so the 3D body
// re-dresses in the same sync instead of keeping work dress.
ok('render key changes on degrade', key(standing, cubesWith({})) !== key(standing, degraded));

// Wiring: real callers pass the working set.
const agents = readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
ok('peopleAgents passes workingIds to wardrobe',
  /getCitizenRenderWardrobe\(citizen, this\.workingIds\)/.test(agents));
ok('peopleAgents render key passes workingIds',
  /wardrobeRenderKey\(citizen, this\.workingIds\)/.test(agents));
const shape = readFileSync(new URL('../src/game/kingdomShape.ts', import.meta.url), 'utf8');
ok('citizenAppearance passes workingIds to wardrobe',
  /getCitizenRenderWardrobe\(citizen, workingIds\)/.test(shape));
const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
ok('citizen card passes workingIds to wardrobe',
  /getCitizenRenderWardrobe\(registryCitizen,/.test(card) && /workingCitizenIds\(/.test(card));

console.log(fails === 0 ? 'RESULT: all passed' : `RESULT: ${fails} failed`);
process.exit(fails === 0 ? 0 : 1);
