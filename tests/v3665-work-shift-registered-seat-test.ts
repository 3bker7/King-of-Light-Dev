// V3.665 — the work shift read a standing workplace only
// (V3.621 degraded), not a registered seat: a fake-employer
// record on a crown cube, a crown claim on a private cube, a
// private second-slot record, the owner seated as his own
// employee, his spouse, or a dead employer still sent the
// citizen walking to work, read 'working' at noon, and his card
// said «الآن في عمله», although no registered seat, wage or
// production reaches him. Same law as workingCitizenIds V3.611.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import {
  formatCitizenScheduleLineAr,
  getCitizenShift,
  getSchedulePhase,
} from '../src/game/schedules';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.665', Number(GAME_VERSION.replace('V3.', '')) >= 665, GAME_VERSION);

const base: any = createFreshGameState();
const cubeId = base.cubes[0].id;
const TM = base.totalMonths;
const person = (id: number, patch: any = {}): any => ({
  ...base.citizens[0],
  id,
  birthMonth: TM - 30,
  spouseId: null,
  jobCubeId: null,
  jobSlot: null,
  jobThemeId: null,
  employerId: null,
  ...patch,
});
const owner = person(900);
const wife = person(901, { spouseId: 900 });
const stateWith = (cubePatch: any, citizens: any[]) => ({
  ...base,
  clock: { secondsOfDay: 12 * 60 * 60, totalGameSeconds: 0 },
  cubes: base.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', themeId: 'bakery', secondThemeId: undefined, degraded: false, privateOwnerId: undefined, ...cubePatch }
    : { ...c, themeId: undefined, secondThemeId: undefined, privateOwnerId: undefined }),
  citizens,
});
const seated = (id: number, patch: any = {}) =>
  person(id, { jobCubeId: cubeId, jobSlot: 0, jobThemeId: 'bakery', ...patch });

// Fake employer on a crown cube.
{
  const w = seated(910, { employerId: 999 });
  const st = stateWith({}, [w]);
  ok('fake-employer record gets no work shift', getCitizenShift(w, st) === null,
    JSON.stringify(getCitizenShift(w, st)));
  ok('fake-employer record is not working at noon',
    getSchedulePhase(w, st) !== 'working', getSchedulePhase(w, st));
  ok('schedule line does not claim he is at work',
    !formatCitizenScheduleLineAr(w, st).includes('الآن في عمله'),
    formatCitizenScheduleLineAr(w, st));
}
// Crown claim (no employer) on a private cube.
{
  const w = seated(911);
  const st = stateWith({ privateOwnerId: 900 }, [owner, w]);
  ok('crown claim on private cube gets no shift', getCitizenShift(w, st) === null);
}
// Private second-slot record.
{
  const w = seated(912, { jobSlot: 1, employerId: 900 });
  const st = stateWith({ themeId: 'house', secondThemeId: 'bakery', privateOwnerId: 900 }, [owner, w]);
  ok('private second-slot record gets no shift', getCitizenShift(w, st) === null);
}
// Owner seated as his own employee.
{
  const w = seated(900, { employerId: 900 });
  const st = stateWith({ privateOwnerId: 900 }, [w]);
  ok('owner as own employee gets no shift', getCitizenShift(w, st) === null);
}
// Owner's spouse.
{
  const w = seated(901, { spouseId: 900, employerId: 900 });
  const st = stateWith({ privateOwnerId: 900 }, [owner, w]);
  ok("owner's spouse gets no shift", getCitizenShift(w, st) === null);
  void wife;
}
// Dead/absent employer.
{
  const w = seated(913, { employerId: 900 });
  const st = stateWith({ privateOwnerId: 900 }, [w]);
  ok('dead-employer record gets no shift', getCitizenShift(w, st) === null);
}
// Controls: crown first/second slot and registered private employee.
{
  const w = seated(920);
  const st = stateWith({}, [w]);
  ok('standing crown seat keeps the shift', getCitizenShift(w, st)?.template === 'EARLY');
  ok('standing crown seat is working at noon', getSchedulePhase(w, st) === 'working');
}
{
  const w = seated(921, { jobSlot: 1 });
  const st = stateWith({ themeId: 'house', secondThemeId: 'bakery' }, [w]);
  ok('standing crown second seat keeps the shift', getCitizenShift(w, st)?.template === 'EARLY');
}
{
  const w = seated(922, { employerId: 900 });
  const st = stateWith({ privateOwnerId: 900 }, [owner, w]);
  ok('registered private employee keeps the shift', getCitizenShift(w, st)?.template === 'EARLY');
  ok('registered private employee is working at noon', getSchedulePhase(w, st) === 'working');
}

console.log(fails ? `${fails} FAIL` : 'v3665 ok');
process.exit(fails ? 1 : 0);
