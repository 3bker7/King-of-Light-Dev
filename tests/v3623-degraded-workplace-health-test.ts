// V3.623 — workplace health risks read the raw job record: a quarry
// worker seated in a degraded stopped workplace (produces nothing,
// paid no wage, walks to no shift — V3.552/V3.621), a demolished
// workplace, or a degraded second slot still risked work injury and
// the heavy-work heat-fever multiplier, and coworkers there still
// spread contagion to each other although nobody attends. Same law
// as workingCitizenIds (V3.611). Standing controls keep every risk;
// household contagion is untouched.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { createEmptyHealthState, runHealthPass } from '../src/game/health';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.623', Number(GAME_VERSION.replace('V3.', '')) >= 623, GAME_VERSION);

const base: any = createFreshGameState();
const TM = base.totalMonths;
const cubeId = base.cubes[0].id;
const worker = (patch: any = {}): any => ({
  ...base.citizens[0],
  birthMonth: TM - 30, // V3.2772 working age under registered-seat law
  jobCubeId: cubeId,
  jobSlot: 0,
  jobThemeId: 'quarry',
  employerId: null,
  illness: null,
  needHistory7: [80, 80, 80, 80, 80, 80, 80],
  attrs: { ...base.citizens[0].attrs, health: 80 },
  ...patch,
});
const sliceWith = (cubePatch: any, citizens: any[]): any => ({
  citizens,
  cubes: base.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', themeId: 'quarry', secondThemeId: undefined, degraded: false, privateOwnerId: undefined, ...cubePatch }
    : { ...c, themeId: undefined, secondThemeId: undefined }),
  population: citizens.length,
  gold: 0,
  citizenWealth: 0,
  palaceOfPeople: { ...base.palaceOfPeople, gold: 0 },
  peoplesBank: base.peoplesBank,
  ledger: [],
  day: 1,
  health: createEmptyHealthState(),
});
const seq = (rolls: number[]) => { let i = 0; return () => rolls[Math.min(i++, rolls.length - 1)]; };
const diseaseOf = (cubePatch: any, citizens: any[], rng: () => number, id = citizens[0].id) =>
  runHealthPass(sliceWith(cubePatch, citizens), TM, new Set<string>(), rng)
    .state.citizens.find((c: any) => c.id === id)?.illness?.diseaseId ?? null;

// Work injury: rng 0 contracts it first for a real heavy worker.
ok('degraded workplace: no work injury',
  diseaseOf({ degraded: true }, [worker()], () => 0) !== 'work_injury');
ok('degraded second-slot workplace: no work injury',
  diseaseOf({ themeId: 'house', secondThemeId: 'quarry', degraded: true },
    [worker({ jobSlot: 1 })], () => 0) !== 'work_injury');
ok('demolished workplace: no work injury',
  diseaseOf({ themeId: undefined }, [worker()], () => 0) !== 'work_injury');
ok('standing workplace: work injury still contracts',
  diseaseOf({}, [worker()], () => 0) === 'work_injury');
ok('standing second-slot workplace: work injury still contracts',
  diseaseOf({ themeId: 'house', secondThemeId: 'quarry' },
    [worker({ jobSlot: 1 })], () => 0) === 'work_injury');

// Heat fever heavy multiplier: roll 0.01 is under the heavy p
// (0.008 x2.5 x0.7) but over the plain p (0.008 x0.7).
ok('degraded workplace: no heavy heat-fever multiplier',
  diseaseOf({ degraded: true }, [worker()], seq([0.99, 0.01, 0.99])) !== 'heat_fever');
ok('standing workplace: heavy heat fever still contracts',
  diseaseOf({}, [worker()], seq([0.99, 0.01, 0.99])) === 'heat_fever');

// Coworker contagion: flu source + healthy coworker, other household.
// Onset rolls all miss (0.99); the contagion roll hits (0).
const fluSource = worker({
  id: 9001, householdId: 9001,
  illness: { diseaseId: 'flu', contractedMonth: TM - 2, monthsSick: 2, stage: 1, treatedMonths: 0, origin: 'contagion' },
});
const coworker = worker({ id: 9002, householdId: 9002 });
const contagionRolls = () => seq([0.99, 0.99, 0.99, 0.99, 0.99, 0.99, 0.99, 0]);
ok('degraded workplace: coworkers do not spread contagion',
  diseaseOf({ degraded: true }, [fluSource, coworker], contagionRolls(), 9002) === null);
ok('standing workplace: coworkers still spread contagion',
  diseaseOf({}, [fluSource, coworker], contagionRolls(), 9002) === 'flu');

console.log(fails ? `${fails} FAIL` : 'v3623 ok');
process.exit(fails ? 1 : 0);
