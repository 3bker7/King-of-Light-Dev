// V3.354 — housing head-of-queue empty-place defect proven by
// execution (2026-12-16, ChatGPT code review): a family of 4 at the
// head of the queue could not fit the 3 free places, so the office
// granted nobody and a later single stayed homeless month after
// month beside empty places. The office (and instant marriage
// housing) now grants in queue order to the first household that
// fits a real free place, best-fit first; a household that fits
// nowhere keeps its request month, waiting time, priority and turn
// for a suitable place in full. Priority/capacity/6-month numbers
// unchanged.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  getHousingQueue,
  housingCapacityView,
  runHousingOffice,
} from '../src/game/housingOffice';
import { marryCitizens } from '../src/game/marriageOffice';
import { HOUSE_CAPACITY } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.354 (${GAME_VERSION})`);
ok(HOUSE_CAPACITY === 5, 'house capacity number unchanged at 5');

const fresh = createFreshGameState(Date.UTC(2026, 11, 15, 12));
const TM = fresh.totalMonths;
const template = fresh.citizens[0];
const houseCube = fresh.cubes.find(
  (c) => c.owner === 'player' && c.themeId === 'house'
)!;
const otherCube = fresh.cubes.find(
  (c) => c.owner === 'player' && c.id !== houseCube.id && c.themeId !== 'palace'
)!;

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
    cvFiled: true,
    cvFiledMonth: TM - 12,
    housingRequestMonth: null,
    marriedMonth: null,
    birthMonth: TM - 30,
    ...over,
  };
}

// houses: map cubeId -> house units (1 or 2); every other house removed.
function cubesWith(unitsByCube: Map<number, 1 | 2>): Cube[] {
  return fresh.cubes.map((c) => {
    const base = {
      ...c,
      themeId: c.themeId === 'house' ? null : c.themeId,
      secondThemeId: c.secondThemeId === 'house' ? null : c.secondThemeId,
      degraded: false,
    };
    const units = unitsByCube.get(c.id);
    if (!units) return base;
    return {
      ...base,
      themeId: 'house' as const,
      secondThemeId: units === 2 ? ('house' as const) : base.secondThemeId,
    };
  });
}

function residents(count: number, cubeId: number, startId: number): Citizen[] {
  return Array.from({ length: count }, (_, i) =>
    citizen({
      id: startId + i,
      name: `ساكن ${startId + i}`,
      gender: i % 2 ? 'f' : 'm',
      birthMonth: TM - 25 - i,
      householdId: 7000 + cubeId,
      homeCubeId: cubeId,
    })
  );
}

function family(
  headId: number,
  children: number,
  requestMonth: number
): Citizen[] {
  const out = [
    citizen({
      id: headId, name: 'الأب', gender: 'm', spouseId: headId + 1,
      householdId: 8000 + headId, housingRequestMonth: requestMonth,
    }),
    citizen({
      id: headId + 1, name: 'الأم', gender: 'f', spouseId: headId,
      householdId: 8000 + headId,
    }),
  ];
  for (let i = 0; i < children; i++) {
    out.push(citizen({
      id: headId + 2 + i,
      name: `ابن ${i + 1}`,
      gender: i % 2 ? 'f' : 'm',
      birthMonth: TM - 5 - i,
      parentIds: [headId, headId + 1],
      householdId: 8000 + headId,
      cvFiled: false,
      cvFiledMonth: null,
    }));
  }
  return out;
}

// Proven scenario: 2 units (capacity 10), 7 residents, 3 free.
// Head family of 4 waiting 8 months; later single waiting 1.
{
  const cubes = cubesWith(new Map([[houseCube.id, 2]]));
  const citizens = [
    ...residents(7, houseCube.id, 100),
    ...family(1, 2, TM - 8),
    citizen({ id: 5, name: 'منتظر أصغر', housingRequestMonth: TM - 1 }),
  ];
  const view = housingCapacityView(citizens, cubes, TM);
  const text = view.linesAr.join(' ');
  ok(view.freePlaces === 3 && view.largestFree === 3
    && view.queue[0].applicantId === 1 && view.queue[0].householdSize === 4
    && view.queue[0].waitingMonths === 8 && view.queue[0].priority === 110
    && view.queue[1].applicantId === 5 && view.queue[1].priority === 10,
    'head family first by 6-month tier, priority numbers unchanged',
    JSON.stringify(view.queue));
  ok(view.queue[0].waitingReasonAr.includes('دورهم وأولويتهم محفوظين')
    && view.queue[0].waitingReasonAr.includes('بدل ما يفضل فاضي')
    && view.queue[1].waitingReasonAr.includes('هيتخطاهم مؤقتًا')
    && view.queue[1].waitingReasonAr.includes('محفوظين لمكان يناسبهم'),
    'reasons name the temporary skip and the preserved turn',
    `${view.queue[0].waitingReasonAr} | ${view.queue[1].waitingReasonAr}`);
  ok(text.includes('دورها وأولويتها يفضلوا محفوظين')
    && text.includes('بدل ما يفضل فاضي')
    && !text.includes('محدش وراها هيتخطاها'),
    'capacity view declares skip-with-preserved-turn, not strict blocking');

  const result = runHousingOffice(citizens, cubes, TM, [], []);
  const byId = new Map(result.citizens.map((c) => [c.id, c]));
  ok(result.housingGranted === 1
    && byId.get(5)?.homeCubeId === houseCube.id
    && byId.get(5)?.housingRequestMonth === null,
    'smaller later applicant is housed in the place the head cannot use');
  ok(byId.get(1)?.homeCubeId === null
    && byId.get(1)?.housingRequestMonth === TM - 8,
    'head family keeps its original request month untouched');
  const nextQueue = getHousingQueue(result.citizens, TM + 1, cubes);
  ok(nextQueue.length === 1 && nextQueue[0].applicantId === 1
    && nextQueue[0].waitingMonths === 9 && nextQueue[0].priority === 120,
    'head family still first next month with full waiting priority',
    JSON.stringify(nextQueue));
}

// A suitable place appearing later goes to the preserved head
// before a newer fitting applicant: one free place of 4 only.
{
  const cubes = cubesWith(new Map([[houseCube.id, 2]]));
  const citizens = [
    ...residents(6, houseCube.id, 100),
    ...family(1, 2, TM - 8),
    citizen({ id: 5, name: 'منتظر أصغر', housingRequestMonth: TM - 1 }),
  ];
  const result = runHousingOffice(citizens, cubes, TM, [], []);
  const byId = new Map(result.citizens.map((c) => [c.id, c]));
  ok(result.housingGranted === 1
    && [1, 2, 3, 4].every((id) => byId.get(id)?.homeCubeId === houseCube.id)
    && byId.get(5)?.homeCubeId === null
    && byId.get(5)?.housingRequestMonth === TM - 1,
    'fitting head family is granted before the later applicant');
}

// An earlier family that itself fits is never jumped: free 3,
// earlier family of 3, later single — only the earlier is housed.
{
  const cubes = cubesWith(new Map([[houseCube.id, 2]]));
  const citizens = [
    ...residents(7, houseCube.id, 100),
    ...family(1, 1, TM - 8),
    citizen({ id: 5, name: 'منتظر أصغر', housingRequestMonth: TM - 1 }),
  ];
  const view = housingCapacityView(citizens, cubes, TM);
  ok(view.queue[1].waitingReasonAr.includes('طلبات قبلهم في الدور'),
    'later applicant behind a fitting earlier family still waits in turn',
    view.queue[1].waitingReasonAr);
  const result = runHousingOffice(citizens, cubes, TM, [], []);
  const byId = new Map(result.citizens.map((c) => [c.id, c]));
  ok(result.housingGranted === 1
    && [1, 2, 3].every((id) => byId.get(id)?.homeCubeId === houseCube.id)
    && byId.get(5)?.homeCubeId === null,
    'earlier fitting family granted, later applicant not jumped ahead');
}

// Best fit: free 5 on one land unit, free 3 on another; head family
// of 6 fits nowhere, later single takes the tight free-3 place and
// the free-5 place stays whole for a larger family.
{
  const cubes = cubesWith(new Map([[houseCube.id, 2], [otherCube.id, 1]]));
  const citizens = [
    ...residents(5, houseCube.id, 100),
    ...residents(2, otherCube.id, 200),
    ...family(1, 4, TM - 8),
    citizen({ id: 7, name: 'منتظر أصغر', housingRequestMonth: TM - 1 }),
  ];
  const result = runHousingOffice(citizens, cubes, TM, [], []);
  const byId = new Map(result.citizens.map((c) => [c.id, c]));
  const view = housingCapacityView(result.citizens, cubes, TM);
  ok(result.housingGranted === 1 && byId.get(7)?.homeCubeId === otherCube.id
    && view.largestFree === 5
    && byId.get(1)?.housingRequestMonth === TM - 8,
    'best fit uses the tight place and preserves the larger free place',
    `home=${byId.get(7)?.homeCubeId} largestFree=${view.largestFree}`);
}

// Marriage instant housing follows the same rule: earlier family of
// 6 fits nowhere (free 3), the merged couple+child of 3 is housed;
// the earlier request is preserved.
{
  const cubes = cubesWith(new Map([[houseCube.id, 1]]));
  const citizens = [
    ...residents(2, houseCube.id, 100),
    ...family(50, 4, TM - 8),
    citizen({ id: 1, name: 'العريس', gender: 'm', birthMonth: TM - 32 }),
    citizen({ id: 2, name: 'العروسة', gender: 'f', birthMonth: TM - 30 }),
    citizen({
      id: 3, name: 'الابن', birthMonth: TM - 5, parentIds: [2, 999],
      householdId: 9002, cvFiled: false, cvFiledMonth: null,
    }),
  ];
  const res = marryCitizens(citizens, 1, 2, TM, [], cubes);
  const byId = new Map(res.citizens.map((c) => [c.id, c]));
  ok(res.ok && [1, 2, 3].every((id) => byId.get(id)?.homeCubeId === houseCube.id),
    'new couple housed in place the earlier larger family cannot use');
  ok(byId.get(50)?.homeCubeId === null
    && byId.get(50)?.housingRequestMonth === TM - 8,
    'earlier larger family keeps its request after marriage skip');
}

// Marriage still never jumps an earlier family that itself fits:
// free 3, earlier family of 3 waiting, couple+child of 3 waits.
{
  const cubes = cubesWith(new Map([[houseCube.id, 1]]));
  const citizens = [
    ...residents(2, houseCube.id, 100),
    ...family(50, 1, TM - 8),
    citizen({ id: 1, name: 'العريس', gender: 'm', birthMonth: TM - 32 }),
    citizen({ id: 2, name: 'العروسة', gender: 'f', birthMonth: TM - 30 }),
    citizen({
      id: 3, name: 'الابن', birthMonth: TM - 5, parentIds: [2, 999],
      householdId: 9002, cvFiled: false, cvFiledMonth: null,
    }),
  ];
  const res = marryCitizens(citizens, 1, 2, TM, [], cubes);
  const byId = new Map(res.citizens.map((c) => [c.id, c]));
  ok(res.ok && byId.get(1)?.homeCubeId === null && byId.get(2)?.homeCubeId === null
    && byId.get(50)?.housingRequestMonth === TM - 8,
    'new couple does not jump an earlier family that itself fits');
}

// One-minute simulation still healthy.
{
  let sim: any = createFreshGameState(3);
  for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
  ok(sim.population === sim.citizens.length,
    'simulation: population equals registered citizens',
    `${sim.population} vs ${sim.citizens.length}`);
  console.log(
    `simulation 60 ticks: population ${sim.population}, citizens ${sim.citizens.length}, ` +
    `satisfaction ${sim.satisfaction}, gold ${sim.gold}`);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
