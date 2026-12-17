// V3.659 — monthly peer contact (crew affinity) read a standing
// seat only (V3.625), not a REGISTERED seat: a phantom-employer
// record on a crown cube, a crown claim on a private cube, a
// private second-slot record, the owner seated as his own
// employee, the owner's spouse, a dead employer, or a 16-year-old
// holder each gained crew contact affinity monthly as if they
// attended work, though no registered seat pays them a wage or
// walks them to a shift. Same registered-seat law as
// workingCitizenIds (V3.611).
import { computeMonthlyContactDeltas, pairKey } from '../src/game/personality';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.659', parseFloat(GAME_VERSION.slice(1)) >= 3.659, GAME_VERSION);

const TM = 200;
const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  ...template,
  id: 1, name: 'مواطن', householdId: 10, birthMonth: TM - 30,
  homeCubeId: null, inCamp: false, spouseId: null, parentIds: null,
  jobThemeId: 'farm', jobCubeId: 7, jobSlot: 0, employerId: null,
  jobSinceMonth: TM - 8, wealth: 50, memories: [], opinionOfKing: 0,
  preferredVenueCubeId: null, affinities: undefined,
  traits: { generosity: 'balanced', sociability: 'balanced', ambition: 'balanced', honesty: 'balanced', piety: 'balanced' },
  ...patch,
} as Citizen);
const mate = (patch: Partial<Citizen> = {}): Citizen =>
  citizen({ id: 2, householdId: 20, ...patch });
const cube = (over: Partial<Cube> = {}): Cube => ({
  id: 7, owner: 'player', themeId: 'farm', secondThemeId: null,
  row: 0, col: 0, degraded: false, privateOwnerId: null, ...over,
} as Cube);
const owner = citizen({
  id: 900, householdId: 900, jobCubeId: null, jobSlot: null,
  jobThemeId: null, employerId: null,
});

const contact = (citizens: Citizen[], cubes: Cube[], a = 1, b = 2) =>
  (computeMonthlyContactDeltas as any)(citizens, cubes, TM).has(pairKey(a, b));

// Controls: real registered crew still bonds.
ok('crown crew bonds', contact([citizen(), mate()], [cube()]));
ok('crown second-slot crew bonds',
  contact([citizen({ jobSlot: 1 }), mate({ jobSlot: 1 })],
    [cube({ themeId: 'garden', secondThemeId: 'farm' })]));
ok('registered private crew bonds',
  contact([owner, citizen({ employerId: 900 }), mate({ employerId: 900 })],
    [cube({ privateOwnerId: 900 })]));

// Defects: phantom records gain no crew contact.
ok('phantom employer no contact',
  !contact([citizen({ employerId: 999 }), mate()], [cube()]));
ok('crown claim on private cube no contact',
  !contact([owner, citizen(), mate({ employerId: 900 })],
    [cube({ privateOwnerId: 900 })]));
ok('private second-slot no contact',
  !contact([owner, citizen({ employerId: 900, jobSlot: 1 }),
    mate({ employerId: 900, jobSlot: 1 })],
    [cube({ themeId: 'garden', secondThemeId: 'farm', privateOwnerId: 900 })]));
ok('owner as own employee no contact',
  !contact([
    { ...owner, jobCubeId: 7, jobSlot: 0, jobThemeId: 'farm', employerId: 900 },
    mate({ employerId: 900 }),
  ], [cube({ privateOwnerId: 900 })], 900, 2));
ok('owner spouse no contact',
  !contact([{ ...owner, spouseId: 1 },
    citizen({ employerId: 900, spouseId: 900 }), mate({ employerId: 900 })],
    [cube({ privateOwnerId: 900 })]));
ok('dead employer no contact',
  !contact([citizen({ employerId: 900 }), mate({ employerId: 900 })],
    [cube({ privateOwnerId: 900 })]));
ok('teen holder no contact',
  !contact([citizen({ birthMonth: TM - 16 }), mate()], [cube()]));

console.log(fails === 0 ? 'v3659 PASS' : `v3659 ${fails} FAIL`);
if (fails) process.exit(1);
