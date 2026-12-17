// V3.716: orphan guardian choice read raw homeCubeId — a
// standing-hotel tenant sibling (lodged everywhere since
// V3.702-V3.715) ranked homeless, a stale home id on a plot with
// no house ranked housed, and the orphan inherited only
// guardian.homeCubeId, so a hotel-lodged guardian left the child
// roofless on paper.
import { createFreshGameState } from '../src/game/gameState';
import { processDeaths } from '../src/game/mortality';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.716', parseFloat(GAME_VERSION.slice(1)) >= 3.716, GAME_VERSION);

const fresh = createFreshGameState(99);
const template = fresh.citizens[0];
const TM = 100;
const mk = (over: Partial<Citizen>): Citizen => ({
  ...template, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, wealth: 50,
  attrs: { ...template.attrs, health: 90 },
  ...over,
});
const emptyIdx = 0;
const empty2Idx = 1;
const plotId = fresh.cubes[emptyIdx].id;
const plot2Id = fresh.cubes[empty2Idx].id;
const cubesWith = (a: Partial<Cube>, b: Partial<Cube> = {}): Cube[] =>
  fresh.cubes.map((c, i) =>
    i === emptyIdx ? { ...c, owner: 'player' as Cube['owner'], themeId: null, secondThemeId: null, degraded: false, ...a }
    : i === empty2Idx ? { ...c, owner: 'player' as Cube['owner'], themeId: null, secondThemeId: null, degraded: false, ...b } : c);

// Parents 1,2 die (forced); orphan 5 (age 8); adult siblings
// 3 (lower id) and 4 share parent 1.
function run(sib3: Partial<Citizen>, sib4: Partial<Citizen>, cubes: Cube[]) {
  const citizens = [
    mk({ id: 1, birthMonth: TM - 60, householdId: 900 }),
    mk({ id: 2, birthMonth: TM - 58, householdId: 900 }),
    mk({ id: 3, birthMonth: TM - 30, householdId: 901, parentIds: [1, 2], ...sib3 }),
    mk({ id: 4, birthMonth: TM - 28, householdId: 902, parentIds: [1, 2], ...sib4 }),
    mk({ id: 5, birthMonth: TM - 8, householdId: 900, parentIds: [1, 2] }),
  ];
  const state: GameState = {
    ...fresh, totalMonths: TM, citizens, population: 5,
    citizenWealth: 250, cubes, eternalRecord: [], lastDeathMonth: TM - 1,
  };
  const res = processDeaths(state, () => 0.999,
    new Map([[1, 'مرض'], [2, 'مرض']]));
  return res.state.citizens.find((c) => c.id === 5)!;
}

// Stale home (farm) lower id vs standing-hotel tenant: hotel wins,
// orphan lodges with guardian.
let child = run(
  { homeCubeId: plotId },
  { hotelCubeId: plot2Id },
  cubesWith({ themeId: 'farm' }, { themeId: 'hotel' })
);
ok('hotel guardian beats stale-home sibling', child.householdId === 902, `hh=${child.householdId}`);
ok('orphan lodges in guardian hotel', child.hotelCubeId === plot2Id && child.homeCubeId === null,
  `hotel=${child.hotelCubeId} home=${child.homeCubeId}`);

// Second-slot hotel also lodges.
child = run(
  { homeCubeId: plotId },
  { hotelCubeId: plot2Id },
  cubesWith({ themeId: 'farm' }, { themeId: 'garden', secondThemeId: 'hotel' })
);
ok('second-slot hotel guardian wins + lodges',
  child.householdId === 902 && child.hotelCubeId === plot2Id);

// Degraded hotel roofs nobody: stale-home sibling (also roofless)
// wins by lower id, orphan gets no hotel link.
child = run(
  { homeCubeId: plotId },
  { hotelCubeId: plot2Id },
  cubesWith({ themeId: 'farm' }, { themeId: 'hotel', degraded: true })
);
ok('degraded-hotel guardian not preferred', child.householdId === 901, `hh=${child.householdId}`);
ok('orphan no degraded hotel link', child.hotelCubeId == null);

// Foreign house is roofless vs standing hotel.
child = run(
  { homeCubeId: plotId },
  { hotelCubeId: plot2Id },
  cubesWith({ themeId: 'house', owner: 'neighbor' as Cube['owner'] }, { themeId: 'hotel' })
);
ok('hotel guardian beats foreign-house sibling', child.householdId === 902);

// Controls: standing house lower id still wins, orphan housed there;
// degraded house keeps residents.
child = run(
  { homeCubeId: plotId },
  { hotelCubeId: plot2Id },
  cubesWith({ themeId: 'house' }, { themeId: 'hotel' })
);
ok('standing-house guardian wins (control)',
  child.householdId === 901 && child.homeCubeId === plotId && child.hotelCubeId == null);
child = run(
  { homeCubeId: plotId },
  {},
  cubesWith({ themeId: 'house', degraded: true })
);
ok('degraded-house guardian wins (control)',
  child.householdId === 901 && child.homeCubeId === plotId);
child = run(
  {},
  { homeCubeId: plot2Id },
  cubesWith({}, { themeId: 'garden', secondThemeId: 'house' })
);
ok('second-slot house guardian wins (control)',
  child.householdId === 902 && child.homeCubeId === plot2Id);

console.log(fails === 0 ? 'v3716 OK' : `v3716 ${fails} FAILS`);
process.exit(fails === 0 ? 0 : 1);
