// V3.660 — monthly skill practice read a standing workplace only
// (V3.609), not a REGISTERED seat: a phantom-employer record on a
// crown cube, a crown claim on a private cube, a private
// second-slot record, the owner seated as his own employee, the
// owner's spouse, a dead employer, or a 16-year-old holder each
// earned a practice month (skill level + pace) as if they worked,
// though no registered seat pays them a wage or walks them to a
// shift. Same registered-seat law as workingCitizenIds (V3.611).
import { growSkillsForMonth, practiceMonthsFor } from '../src/game/skills';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.660', parseFloat(GAME_VERSION.slice(1)) >= 3.660, GAME_VERSION);

const TM = 200;
const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  ...template,
  id: 1, name: 'مواطن', householdId: 10, birthMonth: TM - 30,
  homeCubeId: null, inCamp: false, spouseId: null, parentIds: null,
  jobThemeId: 'farm', jobCubeId: 7, jobSlot: 0, employerId: null,
  jobSinceMonth: TM - 8, wealth: 50, memories: [], opinionOfKing: 0,
  preferredVenueCubeId: null, skills: { farm: 3 },
  traits: { generosity: 'balanced', sociability: 'balanced', ambition: 'balanced', honesty: 'balanced', piety: 'balanced' },
  ...patch,
} as Citizen);
const cube = (over: Partial<Cube> = {}): Cube => ({
  id: 7, owner: 'player', themeId: 'farm', secondThemeId: null,
  row: 0, col: 0, degraded: false, privateOwnerId: null, ...over,
} as Cube);
const owner = citizen({
  id: 900, householdId: 900, jobCubeId: null, jobSlot: null,
  jobThemeId: null, employerId: null, skills: {},
});

// Practice earned by citizen id 1 (or `id`) in the month ending TM-1.
const practice = (citizens: Citizen[], cubes: Cube[], id = 1) => {
  const grown = growSkillsForMonth(citizens, TM - 1, cubes);
  const c = grown.find((x) => x.id === id);
  return c ? practiceMonthsFor(c, 'farm') : -1;
};

// Controls: real registered seats still earn the month.
ok('crown seat earns', practice([citizen()], [cube()]) === 4);
ok('crown second-slot seat earns',
  practice([citizen({ jobSlot: 1 })],
    [cube({ themeId: 'garden', secondThemeId: 'farm' })]) === 4);
ok('registered private seat earns',
  practice([owner, citizen({ employerId: 900 })],
    [cube({ privateOwnerId: 900 })]) === 4);

// Defects: phantom records earn no practice.
ok('phantom employer no practice',
  practice([citizen({ employerId: 999 })], [cube()]) === 3);
ok('crown claim on private cube no practice',
  practice([owner, citizen()], [cube({ privateOwnerId: 900 })]) === 3);
ok('private second-slot no practice',
  practice([owner, citizen({ employerId: 900, jobSlot: 1 })],
    [cube({ themeId: 'garden', secondThemeId: 'farm', privateOwnerId: 900 })]) === 3);
ok('owner as own employee no practice',
  practice([
    { ...owner, jobCubeId: 7, jobSlot: 0, jobThemeId: 'farm', employerId: 900, skills: { farm: 3 } },
  ], [cube({ privateOwnerId: 900 })], 900) === 3);
ok('owner spouse no practice',
  practice([{ ...owner, spouseId: 1 },
    citizen({ employerId: 900, spouseId: 900 })],
    [cube({ privateOwnerId: 900 })]) === 3);
ok('dead employer no practice',
  practice([citizen({ employerId: 900 })],
    [cube({ privateOwnerId: 900 })]) === 3);
ok('teen holder no practice',
  practice([citizen({ birthMonth: TM - 16 })], [cube()]) === 3);

console.log(fails === 0 ? 'v3660 PASS' : `v3660 ${fails} FAIL`);
if (fails) process.exit(1);
