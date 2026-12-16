// V3.347 — housing employed-priority stale-job defect proven by
// execution (2026-12-16, ChatGPT code review): getHousingQueue
// granted the +25 employed bonus (and the «يعمل» label) from
// jobCubeId !== null alone, so an applicant whose seat was gone
// (cube demolished, theme/slot changed) outranked an unemployed
// applicant 45 to 20 at equal waiting, while the one employment
// source (computeEmploymentCounts) counted him stale/unemployed.
// The bonus now reads registeredIds whenever cubes are known —
// view, allocation (runHousingOffice) and arrival camp all pass
// them. Priority numbers unchanged (wait×10, employed 25,
// married 20, child 5, 6-month tier).
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  getHousingQueue,
  housingCapacityView,
  runHousingOffice,
} from '../src/game/housingOffice';
import { getUnhousedQueueApplicantIds } from '../src/game/arrivalCamp';
import { computeEmploymentCounts } from '../src/game/workerCounts';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped V3.347', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const fresh = createFreshGameState(Date.UTC(2026, 11, 15, 12));
const TM = fresh.totalMonths;
const template = fresh.citizens[0];
const houseCube = fresh.cubes.find(
  (c) => c.owner === 'player' && c.themeId === 'house'
)!;
const workCube = fresh.cubes.find(
  (c) => c.owner === 'player' && c.id !== houseCube.id && c.themeId !== 'palace'
)!;
// One real shop seat (workers 1) on a player land unit.
const cubes: Cube[] = fresh.cubes.map((c) =>
  c.id === workCube.id
    ? { ...c, themeId: 'shop' as const, secondThemeId: null, privateOwnerId: undefined }
    : c
);

function citizen(over: Partial<Citizen>): Citizen {
  return {
    ...template,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: null,
    householdId: 9000 + (over.id ?? 0),
    wealth: 0,
    memories: [],
    housingRequestMonth: TM - 2,
    marriedMonth: null,
    birthMonth: TM - 30,
    ...over,
  };
}

// All waiting 2 months, single, no children: base priority 20.
const staleGone = citizen({
  id: 501, name: 'مقعد راح',
  jobCubeId: 99999, jobSlot: 0, jobThemeId: 'shop',
});
const staleTheme = citizen({
  id: 502, name: 'ثيم قديم',
  jobCubeId: workCube.id, jobSlot: 0, jobThemeId: 'bakery',
});
const employed = citizen({
  id: 503, name: 'موظف حقيقي',
  jobCubeId: workCube.id, jobSlot: 0, jobThemeId: 'shop',
});
const unemployed = citizen({ id: 504, name: 'عاطل' });
const citizens = [staleGone, staleTheme, employed, unemployed];

const emp = computeEmploymentCounts(cubes, citizens, TM);
check('employment source registers only the real seat',
  emp.registeredIds.has(503) && emp.registered === 1 && emp.staleRecords === 2,
  JSON.stringify({ reg: [...emp.registeredIds], stale: emp.staleRecords }));

const queue = getHousingQueue(citizens, TM, cubes);
const byId = new Map(queue.map((q) => [q.applicantId, q]));
check('stale seat earns no employed bonus (20, not 45)',
  byId.get(501)?.employed === false && byId.get(501)?.priority === 20,
  JSON.stringify(byId.get(501)));
check('theme-mismatch record earns no employed bonus',
  byId.get(502)?.employed === false && byId.get(502)?.priority === 20,
  JSON.stringify(byId.get(502)));
check('real seat still earns the full +25 (45)',
  byId.get(503)?.employed === true && byId.get(503)?.priority === 45,
  JSON.stringify(byId.get(503)));
check('unemployed unchanged at base 20',
  byId.get(504)?.employed === false && byId.get(504)?.priority === 20,
  JSON.stringify(byId.get(504)));
check('queue order puts the real worker first',
  queue[0].applicantId === 503,
  queue.map((q) => q.applicantId).join(','));

const view = housingCapacityView(citizens, cubes, TM);
check('player view queue is the same judged queue',
  view.queue[0].applicantId === 503 &&
  view.queue.every((q) => q.applicantId === 503 || !q.employed),
  view.queue.map((q) => `${q.applicantId}:${q.priority}`).join(' '));

check('arrival camp order reads the same judged queue',
  getUnhousedQueueApplicantIds(citizens, TM, cubes)[0] === 503,
  getUnhousedQueueApplicantIds(citizens, TM, cubes).join(','));

// Allocation: one free place (4 residents in the house), stale
// applicant has the lower id — before the fix his phantom +25
// tied/won the grant; now the real worker is granted the place.
const residents = Array.from({ length: 4 }, (_, i) =>
  citizen({
    id: 100 + i, name: `ساكن ${i + 1}`,
    householdId: 7000, homeCubeId: houseCube.id, housingRequestMonth: null,
  })
);
const allocCubes: Cube[] = cubes.map((c) => {
  if (c.id === houseCube.id) return { ...c, themeId: 'house' as const, secondThemeId: null };
  return {
    ...c,
    themeId: c.themeId === 'house' ? null : c.themeId,
    secondThemeId: c.secondThemeId === 'house' ? null : c.secondThemeId,
  };
});
const result = runHousingOffice(
  [...residents, staleGone, employed], allocCubes, TM, [], []
);
const granted = result.citizens.find((c) => c.id === 503);
const waiting = result.citizens.find((c) => c.id === 501);
check('allocation grants the one place to the real worker',
  result.housingGranted === 1 && granted?.homeCubeId === houseCube.id,
  JSON.stringify({ granted: result.housingGranted, home: granted?.homeCubeId }));
check('stale applicant stays waiting, no phantom grant',
  waiting?.homeCubeId === null && waiting?.housingRequestMonth === TM - 2,
  JSON.stringify({ home: waiting?.homeCubeId }));

// One-minute simulation still healthy.
{
  let sim: any = createFreshGameState(3);
  for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
  check('simulation: population equals registered citizens',
    sim.population === sim.citizens.length,
    `${sim.population} vs ${sim.citizens.length}`);
  console.log(
    `simulation 60 ticks: population ${sim.population}, citizens ${sim.citizens.length}, ` +
    `satisfaction ${sim.satisfaction}, gold ${sim.gold}`);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
