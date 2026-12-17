// V3.648 — citizen influence («نفوذه ووزن رأيه») office score read
// raw jobThemeId: a worker in a degraded stopped building, a
// demolished/repurposed workplace, or a child holding a record
// carried office weight (and bent kingdom standing) though no wage
// or office reaches him. Same workingCitizenIds law (V3.611).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { computeCitizenInfluence, computeKingdomStanding } from '../src/game/people';
import { readFileSync } from 'node:fs';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.648', parseFloat(GAME_VERSION.slice(1)) >= 3.648, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const cube = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'farm');
const mk = (over: any): any => ({
  ...template, spouseId: null, parentIds: null, employerId: null,
  homeCubeId: null, jobCubeId: null, jobSlot: null, jobThemeId: null,
  birthMonth: TM - 30, wealth: 0, wealthClass: 'unemployed',
  memories: [], opinionOfKing: 0, ...over,
});
const guard = (over: any = {}): any => mk({
  id: 1, householdId: 901, jobCubeId: cube.id, jobSlot: 0,
  jobThemeId: 'palace', ...over,
});
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === cube.id
    ? { ...c, themeId: 'palace', secondThemeId: null, privateOwnerId: null, degraded: false, ...patch }
    : c);
const inf = (citizen: any, cubes: any[]) =>
  (computeCitizenInfluence as any)(citizen, [citizen], cubes, TM);
const plain = inf(mk({ id: 1, householdId: 901 }), cubesWith({}));

ok('standing palace office adds weight', inf(guard(), cubesWith({})) === plain + 12,
  `${inf(guard(), cubesWith({}))} vs plain ${plain}`);
ok('second-slot standing office adds weight',
  inf(guard({ jobSlot: 1 }), cubesWith({ themeId: 'farm', secondThemeId: 'palace' })) === plain + 12);
ok('degraded office adds no weight',
  inf(guard(), cubesWith({ degraded: true })) === plain,
  `${inf(guard(), cubesWith({ degraded: true }))} vs plain ${plain}`);
ok('demolished office adds no weight',
  inf(guard({ jobCubeId: 99999 }), cubesWith({})) === plain);
ok('repurposed office adds no weight',
  inf(guard(), cubesWith({ themeId: 'farm' })) === plain);
ok('child office record adds no weight',
  inf(guard({ birthMonth: TM - 10 }), cubesWith({})) === plain);

// Kingdom standing: stale office must not outweigh an equal citizen.
const furious = guard({ opinionOfKing: -100 });
const content = mk({ id: 2, householdId: 902, opinionOfKing: 100 });
const standing = (cubes: any[]) =>
  (computeKingdomStanding as any)([furious, content], cubes, TM);
ok('stale office does not bend standing', standing(cubesWith({ degraded: true })) === 50,
  String(standing(cubesWith({ degraded: true }))));
ok('standing office still bends standing', standing(cubesWith({})) < 50,
  String(standing(cubesWith({}))));

const card = readFileSync(new URL('../src/components/CitizenCard.tsx', import.meta.url), 'utf8');
ok('card influence reads cubes+month',
  card.includes('computeCitizenInfluence(registryCitizen, state.citizens, state.cubes, state.totalMonths)'));
const people = readFileSync(new URL('../src/game/people.ts', import.meta.url), 'utf8');
ok('day rollover standing reads cubes+month',
  people.includes('computeKingdomStanding(citizens, cubes, totalMonths)'));

console.log(fails ? `${fails} FAIL` : 'v3648 ok');
process.exit(fails ? 1 : 0);
