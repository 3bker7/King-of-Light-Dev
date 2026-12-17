// V3.658 — «أكثر ما يشغله» (explainCitizenDrive) read a standing
// seat only (V3.614), not a REGISTERED seat: a phantom-employer
// record on a crown cube, a crown claim on a private cube, a
// private second-slot record, the owner seated as his own
// employee, the owner's spouse, a dead employer, or a 16-year-old
// holder each read as employed (work weight 40, line «عمله في…»)
// though no registered seat pays them a wage. Same registered-seat
// law as workingCitizenIds (V3.611).
import { readFileSync } from 'node:fs';
import { explainCitizenDrive } from '../src/game/decisions';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.658', parseFloat(GAME_VERSION.slice(1)) >= 3.658, GAME_VERSION);

const TM = 200;
const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  ...template,
  id: 1, name: 'مواطن', householdId: 10, birthMonth: TM - 30,
  homeCubeId: null, inCamp: false, spouseId: null, parentIds: null,
  jobThemeId: 'farm', jobCubeId: 7, jobSlot: 0, employerId: null,
  jobSinceMonth: TM - 8, wealth: 50, memories: [], opinionOfKing: 0,
  preferredVenueCubeId: null,
  traits: { generosity: 'balanced', sociability: 'balanced', ambition: 'balanced', honesty: 'balanced', piety: 'balanced' },
  ...patch,
} as Citizen);
const cube = (over: Partial<Cube> = {}): Cube => ({
  id: 7, owner: 'player', themeId: 'farm', secondThemeId: null,
  row: 0, col: 0, degraded: false, privateOwnerId: null, ...over,
} as Cube);
const owner = citizen({
  id: 900, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
});

const drive = (citizens: Citizen[], cubes: Cube[], id = 1) => {
  const state = {
    ...fresh, totalMonths: TM, citizens, cubes,
    population: citizens.length,
  } as GameState;
  return explainCitizenDrive(
    citizens.find((c) => c.id === id) as Citizen, state);
};
// Balanced ambition: employed work weight = 20 + 50*0.4 = 40;
// jobless adult = 70 (searching dominates).
const searching = (n: string, citizens: Citizen[], cubes: Cube[], id = 1) => {
  const ex = drive(citizens, cubes, id);
  ok(n, ex.weights.work === 70 && !ex.lineAr.includes('عمله في'),
    `work=${ex.weights.work} line=${ex.lineAr}`);
};
const employed = (n: string, citizens: Citizen[], cubes: Cube[]) => {
  const ex = drive(citizens, cubes);
  ok(n, ex.weights.work === 40, `work=${ex.weights.work} line=${ex.lineAr}`);
};

// Controls: real registered seats still read as employed.
employed('crown standing seat employed', [citizen()], [cube()]);
employed('crown second-slot seat employed',
  [citizen({ jobSlot: 1 })], [cube({ themeId: 'garden', secondThemeId: 'farm' })]);
employed('registered private employee employed',
  [owner, citizen({ employerId: 900 })], [cube({ privateOwnerId: 900 })]);

// Defects: phantom records are not employment for the drive.
searching('phantom employer on crown cube', [citizen({ employerId: 999 })], [cube()]);
searching('crown claim on private cube', [owner, citizen()], [cube({ privateOwnerId: 900 })]);
searching('private second-slot record',
  [owner, citizen({ employerId: 900, jobSlot: 1 })],
  [cube({ themeId: 'garden', secondThemeId: 'farm', privateOwnerId: 900 })]);
searching('owner as own employee',
  [{ ...owner, jobCubeId: 7, jobSlot: 0, jobThemeId: 'farm', employerId: 900 }],
  [cube({ privateOwnerId: 900 })], 900);
searching('owner spouse record',
  [{ ...owner, spouseId: 1 }, citizen({ employerId: 900, spouseId: 900 })],
  [cube({ privateOwnerId: 900 })]);
searching('dead employer record',
  [citizen({ employerId: 900 })], [cube({ privateOwnerId: 900 })]);
searching('teen holder record', [citizen({ birthMonth: TM - 16 })], [cube()]);
searching('degraded workplace record', [citizen()], [cube({ degraded: true })]);

// Wiring: drive employment reads workingCitizenIds.
const decisions = readFileSync(new URL('../src/game/decisions.ts', import.meta.url), 'utf8');
ok('drive uses workingCitizenIds',
  decisions.includes('workingCitizenIds(\n    state.cubes, state.citizens, totalMonths\n  ).has(citizen.id)'));

console.log(fails === 0 ? 'v3658 OK' : `v3658 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
