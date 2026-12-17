// V3.611: open-goal employment counted raw job records — a worker
// seated in a degraded stopped building, a demolished workplace,
// or a child holder advanced «شغّل X مواطن» though nobody works.
// Employment goals must count citizens actually working in a
// standing workplace (registered seat, non-degraded cube).
import { readFileSync } from 'node:fs';
import { countWorkingCitizens } from '../src/game/workerCounts';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.611', parseFloat(GAME_VERSION.slice(1)) >= 3.611, GAME_VERSION);

const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  id: 1, name: 'مواطن', householdId: 1, birthMonth: -360,
  jobThemeId: 'farm', jobCubeId: 7, jobSlot: 0, employerId: null,
  spouseId: null, wealth: 500, memories: [],
  traits: { ambition: 'balanced' } as Citizen['traits'],
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);
const cube = (over: Partial<Cube>): Cube => ({
  id: 7, owner: 'player', themeId: 'farm', secondThemeId: null,
  degraded: false, ...over,
} as Cube);
const count = (cs: Citizen[], cubes: Cube[]) => countWorkingCitizens(cubes, cs, 10);

ok('degraded workplace is not working', count([citizen()], [cube({ degraded: true })]) === 0);
ok('degraded second-slot is not working',
  count([citizen({ jobSlot: 1 })], [cube({ themeId: 'garden', secondThemeId: 'farm', degraded: true })]) === 0);
ok('demolished workplace is not working', count([citizen()], [cube({ themeId: 'garden' })]) === 0);
ok('child holder is not working', count([citizen({ birthMonth: 0 })], [cube({})]) === 0);
ok('standing workplace works', count([citizen()], [cube({})]) === 1);
ok('standing second-slot works',
  count([citizen({ jobSlot: 1 })], [cube({ themeId: 'garden', secondThemeId: 'farm' })]) === 1);

// Every open-goal employment read uses the one helper.
for (const f of ['src/game/gameState.ts', 'src/components/Objectives.tsx', 'src/components/AdvisorOverlay.tsx']) {
  const src = readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  ok(`${f} uses countWorkingCitizens`, src.includes('countWorkingCitizens('));
  ok(`${f} has no raw employed filter`, !/filter\(\(c\) => c\.jobCubeId !== null/.test(src));
}

console.log(fails === 0 ? 'v3611 OK' : `v3611 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
