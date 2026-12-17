// V3.610: the citizen card named a crown wage for a worker seated
// in a degraded (stopped, unpaid upkeep) workplace, though staffing
// excludes degraded buildings and no wage is paid (V3.552 class).
// A wage line must name a wage that actually reaches him.
import { citizenWageAmbitionView } from '../src/game/payroll';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.610', parseFloat(GAME_VERSION.slice(1)) >= 3.610, GAME_VERSION);

const citizen = (patch: Partial<Citizen> = {}): Citizen => ({
  id: 1, name: 'مواطن', householdId: 1, birthMonth: -360,
  jobThemeId: 'farm', jobCubeId: 7, jobSlot: 0, employerId: null,
  spouseId: null, wealth: 500, memories: [],
  traits: { ambition: 'balanced' } as Citizen['traits'],
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);
type ViewState = Pick<GameState, 'citizens' | 'cubes' | 'privateAds' | 'salarySystem' | 'minimumWageGold' | 'wagePressure' | 'totalMonths'>;
const cube = (over: Partial<Cube>): Cube => ({
  id: 7, owner: 'player', themeId: 'farm', secondThemeId: null,
  degraded: false, ...over,
} as Cube);
const view = (c: Citizen, cubes: Cube[]) => citizenWageAmbitionView(c, {
  citizens: [c], cubes, privateAds: [],
  salarySystem: { mode: 'daily' } as GameState['salarySystem'],
  minimumWageGold: 12,
  wagePressure: { factors: {}, ratioRing: {} },
  totalMonths: 10,
} as ViewState);

// Degraded stopped workplace: no wage named, stoppage named instead.
const stopped = view(citizen(), [cube({ degraded: true })]);
ok('degraded workplace names no wage', stopped.wageGold === null, String(stopped.wageGold));
ok('degraded workplace is not crown-paid', stopped.employerKind === 'none', stopped.employerKind);
ok('stoppage named on card', stopped.linesAr.join(' ').includes('واقف صيانة'), stopped.linesAr.join(' | '));

// Degraded second-slot workplace: same.
const stoppedSecond = view(
  citizen({ jobSlot: 1 }),
  [cube({ themeId: 'garden', secondThemeId: 'farm', degraded: true })],
);
ok('degraded second-slot names no wage', stoppedSecond.wageGold === null, String(stoppedSecond.wageGold));

// Workplace gone / repurposed: no wage for a job that is not there.
const gone = view(citizen(), [cube({ themeId: 'garden' })]);
ok('repurposed workplace names no wage', gone.wageGold === null, String(gone.wageGold));

// Control: standing workplace still names the crown wage.
const standing = view(citizen(), [cube({})]);
ok('standing workplace names wage', standing.wageGold !== null && standing.employerKind === 'crown',
  `${standing.wageGold} ${standing.employerKind}`);

// Control: standing second-slot workplace still names the wage.
const standingSecond = view(
  citizen({ jobSlot: 1 }),
  [cube({ themeId: 'garden', secondThemeId: 'farm' })],
);
ok('standing second-slot names wage', standingSecond.wageGold !== null, String(standingSecond.wageGold));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3610 ok');
