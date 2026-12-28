// V3.621 — a degraded (stopped, unpaid upkeep) workplace still sent
// its seated worker on a work shift: he walked to the stopped
// building, read 'working' at noon, and his card said «يعمل في …
// الآن في عمله», although the building produces nothing and pays
// him no wage (V3.552 onward; degraded school shift fixed V3.556).
// A seat whose slot does not carry the job theme is likewise no
// shift. Standing first/second-slot controls keep their shift.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import {
  formatCitizenScheduleLineAr,
  getCitizenShift,
  getSchedulePhase,
} from '../src/game/schedules';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.621', Number(GAME_VERSION.replace('V3.', '')) >= 621, GAME_VERSION);

const base: any = createFreshGameState();
const cubeId = base.cubes[0].id;
const withCube = (patch: any) => ({
  ...base,
  clock: { secondsOfDay: 12 * 60 * 60, totalGameSeconds: 0 },
  cubes: base.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', themeId: 'bakery', secondThemeId: undefined, degraded: false, ...patch }
    : { ...c, themeId: undefined, secondThemeId: undefined }),
});
const worker = (patch: any = {}): any => ({
  ...base.citizens[0],
  birthMonth: base.totalMonths - 30,
  jobCubeId: cubeId,
  jobSlot: 0,
  jobThemeId: 'bakery',
  employerId: null,
  ...patch,
});

const degraded = withCube({ degraded: true });
ok('degraded workplace gives no work shift',
  getCitizenShift(worker(), degraded) === null,
  JSON.stringify(getCitizenShift(worker(), degraded)));
ok('degraded-seated worker is not working at noon',
  getSchedulePhase(worker(), degraded) !== 'working',
  getSchedulePhase(worker(), degraded));
ok('schedule line does not claim he is at work',
  !formatCitizenScheduleLineAr(worker(), degraded).includes('الآن في عمله'),
  formatCitizenScheduleLineAr(worker(), degraded));

const degradedSecond = withCube({ themeId: 'house', secondThemeId: 'bakery', degraded: true });
ok('degraded second-slot workplace gives no work shift',
  getCitizenShift(worker({ jobSlot: 1 }), degradedSecond) === null);

const slotMismatch = withCube({ themeId: 'house', secondThemeId: 'bakery' });
ok('seat slot not carrying the job theme gives no shift',
  getCitizenShift(worker({ jobSlot: 0 }), slotMismatch) === null);

const standing = withCube({});
ok('standing workplace keeps the shift',
  getCitizenShift(worker(), standing)?.template === 'EARLY',
  JSON.stringify(getCitizenShift(worker(), standing)));
ok('standing-seated worker is working at noon',
  getSchedulePhase(worker(), standing) === 'working');

const standingSecond = withCube({ themeId: 'house', secondThemeId: 'bakery' });
ok('standing second-slot workplace keeps the shift',
  getCitizenShift(worker({ jobSlot: 1 }), standingSecond)?.template === 'EARLY');
ok('standing second-slot worker is working at noon',
  getSchedulePhase(worker({ jobSlot: 1 }), standingSecond) === 'working');

console.log(fails ? `${fails} FAIL` : 'v3621 ok');
process.exit(fails ? 1 : 0);
