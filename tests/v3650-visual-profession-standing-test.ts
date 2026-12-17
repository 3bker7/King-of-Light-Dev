// V3.650 — visual profession reads raw jobThemeId: a worker in a
// degraded stopped workplace, a demolished/repurposed seat, or a
// minor's record still wore his profession uniform/role in the 3D
// world, the published visit appearance and the carrier body,
// though no wage, shift or production reaches him. Same
// workingCitizenIds law (V3.611).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { visualIdentityForCitizen, displayRoleForIdentity } from '../src/game/citizenLook';
import { citizenAppearance } from '../src/game/kingdomShape';
import { workingCitizenIds } from '../src/game/workerCounts';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.650', parseFloat(GAME_VERSION.slice(1)) >= 3.650, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const farmCube = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'farm');
const mk = (over: any): any => ({
  ...template, gender: 'm', spouseId: null, parentIds: null, employerId: null,
  homeCubeId: null, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm',
  opinionOfKing: 0, illness: null, affinities: undefined,
  conversationLog: undefined, preferredVenueCubeId: null,
  birthMonth: TM - 30, ...over,
});
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === farmCube.id
    ? { ...c, themeId: 'farm', secondThemeId: null, privateOwnerId: null, degraded: false, ...patch }
    : c);
const identity = (citizens: any[], cubes: any[]) =>
  visualIdentityForCitizen(citizens[0], TM, workingCitizenIds(cubes, citizens, TM) as any);
const role = (citizens: any[], cubes: any[]) =>
  displayRoleForIdentity(identity(citizens, cubes));
const appRole = (citizens: any[], cubes: any[]) =>
  citizenAppearance(citizens[0], TM, false, workingCitizenIds(cubes, citizens, TM) as any).role;

const standing = [mk({ id: 1 })];
ok('standing worker wears profession', identity(standing, cubesWith({})).profession === 'farmer',
  String(identity(standing, cubesWith({})).profession));
ok('standing worker role farmer', role(standing, cubesWith({})) === 'farmer');
ok('standing appearance role farmer', appRole(standing, cubesWith({})) === 'farmer');
const second = [mk({ id: 1, jobSlot: 1 })];
const secondCubes = cubesWith({ themeId: 'house', secondThemeId: 'farm' });
ok('second-slot standing wears profession', identity(second, secondCubes).profession === 'farmer');
ok('second-slot appearance farmer', appRole(second, secondCubes) === 'farmer');

const degraded = cubesWith({ degraded: true });
ok('degraded worker no profession', identity(standing, degraded).profession === null,
  String(identity(standing, degraded).profession));
ok('degraded worker civilian role', role(standing, degraded) === 'man', role(standing, degraded));
ok('degraded appearance civilian', appRole(standing, degraded) === 'man', appRole(standing, degraded));

const demolished = [mk({ id: 1, jobCubeId: 99999 })];
ok('demolished worker no profession', identity(demolished, cubesWith({})).profession === null);
ok('demolished appearance civilian', appRole(demolished, cubesWith({})) === 'man');

const repurposed = cubesWith({ themeId: 'house' });
ok('repurposed worker no profession', identity(standing, repurposed).profession === null);
ok('repurposed appearance civilian', appRole(standing, repurposed) === 'man');

const minor = [mk({ id: 1, birthMonth: TM - 16 })];
ok('minor record no profession', identity(minor, cubesWith({})).profession === null);
ok('minor appearance not farmer', appRole(minor, cubesWith({})) !== 'farmer');

// Real callers must pass the working set, not the raw record.
const agents = readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
ok('peopleAgents wires working ids', agents.includes('workingCitizenIds(this.lastCubes'));
const shape = readFileSync(new URL('../src/game/kingdomShape.ts', import.meta.url), 'utf8');
ok('publish wires working ids', shape.includes('workingCitizenIds(cubes as'));
const transport = readFileSync(new URL('../src/world3d/transportVisuals.ts', import.meta.url), 'utf8');
ok('carrier wires working ids', transport.includes('workingCitizenIds(cubes'));

console.log(fails ? `${fails} FAIL` : 'v3650 ok');
process.exit(fails ? 1 : 0);
