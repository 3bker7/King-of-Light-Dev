// V3.267 — marriage never merges a family over a real house's
// capacity. A fitting current/free house houses the merged family;
// otherwise the couple waits in the housing queue with a plain reason.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { getHousingQueue } from '../src/game/housingOffice';
import { marryCitizens } from '../src/game/marriageOffice';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const TM = 120;
const fresh = createFreshGameState(267);
const template = fresh.citizens[0];
const houseCube = fresh.cubes.find((c) => c.owner === 'player' && c.themeId === 'house')!;
const emptyCube = fresh.cubes.find(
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

function cubesWithHouses(secondHouse = false): Cube[] {
  return fresh.cubes.map((c) => {
    const base = {
      ...c,
      themeId: c.themeId === 'house' ? null : c.themeId,
      secondThemeId: c.secondThemeId === 'house' ? null : c.secondThemeId,
    };
    if (c.id === houseCube.id) {
      return {
        ...base,
        themeId: 'house' as const,
        secondThemeId: secondHouse ? ('house' as const) : base.secondThemeId,
      };
    }
    return base;
  });
}

function coupleWithChild(): Citizen[] {
  return [
    citizen({ id: 1, name: 'العريس', gender: 'm', birthMonth: TM - 32 }),
    citizen({ id: 2, name: 'العروسة', gender: 'f', birthMonth: TM - 30 }),
    citizen({
      id: 3,
      name: 'الابن',
      gender: 'm',
      birthMonth: TM - 5,
      parentIds: [2, 999],
      householdId: 9002,
      cvFiled: false,
      cvFiledMonth: null,
    }),
  ];
}

function residents(count: number, householdId = 7000): Citizen[] {
  return Array.from({ length: count }, (_, i) =>
    citizen({
      id: 100 + i,
      name: `ساكن ${i + 1}`,
      gender: i % 2 ? 'f' : 'm',
      birthMonth: TM - 25 - i,
      householdId,
      homeCubeId: houseCube.id,
    })
  );
}

// Over capacity: groom's house already holds 4; bride + her child
// would make 6 in a 5-person house. They must wait, not merge in.
{
  const [groom, bride, child] = coupleWithChild();
  groom.householdId = 7000;
  groom.homeCubeId = houseCube.id;
  const citizens = [groom, bride, child, ...residents(3)];
  const cubes = cubesWithHouses();
  const res = marryCitizens(citizens, 1, 2, TM, [], cubes);
  const byId = new Map(res.citizens.map((c) => [c.id, c]));
  ok(res.ok, 'over-capacity marriage itself is recorded');
  ok(byId.get(1)?.homeCubeId === null && byId.get(2)?.homeCubeId === null,
    'couple does not merge over house capacity',
    `${byId.get(1)?.homeCubeId}/${byId.get(2)?.homeCubeId}`);
  ok(byId.get(3)?.homeCubeId === null && byId.get(3)?.householdId === byId.get(1)?.householdId,
    'dependent child waits with the merged family');
  ok(res.citizens.filter((c) => c.homeCubeId === houseCube.id).length === 3,
    'existing residents stay housed');
  const queue = getHousingQueue(res.citizens, TM, cubes);
  const item = queue.find((q) => q.applicantId === 1 || q.spouseId === 2);
  ok(!!item, 'over-capacity couple enters housing queue', JSON.stringify(queue));
  ok(item?.householdSize === 3, 'queue names merged family size', `${item?.householdSize}`);
  ok(!!item?.waitingReasonAr?.includes('مفيش مكان فاضي يكفي الأسرة كلها'),
    'queue explains no fitting free space', item?.waitingReasonAr);
  ok(!!item?.waitingReasonAr?.includes('دورهم وأولويتهم محفوظين'),
    'queue names largest real free space', item?.waitingReasonAr);
}

// Exact fit in the groom's current house: 3 residents + bride + child = 5.
{
  const [groom, bride, child] = coupleWithChild();
  groom.householdId = 7000;
  groom.homeCubeId = houseCube.id;
  const citizens = [groom, bride, child, ...residents(2)];
  const res = marryCitizens(citizens, 1, 2, TM, [], cubesWithHouses());
  const byId = new Map(res.citizens.map((c) => [c.id, c]));
  ok([1, 2, 3].every((id) => byId.get(id)?.homeCubeId === houseCube.id),
    'exact-fit merged family is housed in current house');
  ok(res.citizens.filter((c) => c.homeCubeId === houseCube.id).length === 5,
    'exact fit reaches capacity without exceeding it');
  ok(getHousingQueue(res.citizens, TM, cubesWithHouses()).length === 0,
    'exact-fit family does not wait');
}

// A free suitable house houses a homeless couple immediately when
// nobody is already waiting ahead of them.
{
  const citizens = coupleWithChild();
  const cubes = cubesWithHouses();
  const res = marryCitizens(citizens, 1, 2, TM, [], cubes);
  const byId = new Map(res.citizens.map((c) => [c.id, c]));
  ok([1, 2, 3].every((id) => byId.get(id)?.homeCubeId === houseCube.id),
    'free suitable house houses merged family');
  ok(byId.get(1)?.housingRequestMonth === null && byId.get(2)?.housingRequestMonth === null,
    'housed couple carries no stale housing request');
}

// Queue fairness (V3.354): an earlier family that cannot fit the
// small free space keeps its turn and request, while a later couple
// that fits it is housed instead of the place staying empty.
{
  const citizens = [
    ...coupleWithChild(),
    citizen({
      id: 50,
      name: 'منتظر أقدم',
      gender: 'm',
      birthMonth: TM - 40,
      householdId: 7050,
      housingRequestMonth: TM - 8,
    }),
    citizen({
      id: 51,
      name: 'زوجة المنتظر',
      gender: 'f',
      birthMonth: TM - 38,
      householdId: 7050,
      spouseId: 50,
      marriedMonth: TM - 20,
    }),
    ...Array.from({ length: 4 }, (_, i) =>
      citizen({
        id: 52 + i,
        name: `ابن منتظر ${i + 1}`,
        gender: i % 2 ? 'f' : 'm',
        birthMonth: TM - 4 - i,
        parentIds: [50, 51],
        householdId: 7050,
        cvFiled: false,
        cvFiledMonth: null,
      })
    ),
    ...residents(2, 7060),
  ];
  citizens.find((c) => c.id === 50)!.spouseId = 51;
  const cubes = cubesWithHouses();
  const res = marryCitizens(citizens, 1, 2, TM, [], cubes);
  const byId = new Map(res.citizens.map((c) => [c.id, c]));
  ok(byId.get(1)?.homeCubeId === houseCube.id && byId.get(2)?.homeCubeId === houseCube.id,
    'later couple housed in place the earlier larger family cannot use');
  const queue = getHousingQueue(res.citizens, TM, cubes);
  ok(queue[0]?.applicantId === 50, 'earlier family stays first', JSON.stringify(queue));
  ok(byId.get(50)?.housingRequestMonth === TM - 8
    && !!queue[0]?.waitingReasonAr?.includes('دورهم وأولويتهم محفوظين'),
    'earlier family request and turn preserved after the skip',
    queue[0]?.waitingReasonAr);
}

// No house at all: plain reason, no invented home.
{
  const citizens = coupleWithChild();
  const cubes = fresh.cubes.map((c) => ({
    ...c,
    themeId: c.themeId === 'house' ? null : c.themeId,
    secondThemeId: c.secondThemeId === 'house' ? null : c.secondThemeId,
  }));
  const res = marryCitizens(citizens, 1, 2, TM, [], cubes);
  const queue = getHousingQueue(res.citizens, TM, cubes);
  ok(res.citizens.every((c) => c.homeCubeId === null), 'no house means no invented home');
  ok(!!queue[0]?.waitingReasonAr?.includes('مفيش بيت مبني'),
    'queue explains there is no built house', queue[0]?.waitingReasonAr);
}

// Two house units on one land unit really hold 10: 8 residents +
// bride + child fits exactly; capacity is not a flat five per cube.
{
  const [groom, bride, child] = coupleWithChild();
  groom.householdId = 7000;
  groom.homeCubeId = houseCube.id;
  const citizens = [groom, bride, child, ...residents(7)];
  const res = marryCitizens(citizens, 1, 2, TM, [], cubesWithHouses(true));
  ok(res.citizens.filter((c) => c.homeCubeId === houseCube.id).length === 10,
    'two house units hold ten after marriage');
  ok(getHousingQueue(res.citizens, TM, cubesWithHouses(true)).length === 0,
    'two-unit exact fit does not wait');
}

// Player-facing wiring: monthly marriage receives real cubes and the
// housing office shows the waiting reason.
{
  const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
  ok(/runMarriageOffice\([\s\S]*?bereavedSpouseSet,\s*cubes\s*\)/.test(monthly),
    'monthly marriage receives real house cubes');
  const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
  // V3.314: the queue now comes from the one housingCapacityView,
  // which derives it from the same real citizens/cubes/month.
  ok(overlay.includes('housingCapacityView(citizens, state.cubes, totalMonths)')
    && overlay.includes('const housingQueue = housingView.queue'),
    'housing office queue reads real cubes');
  ok(overlay.includes('item.waitingReasonAr'), 'housing office shows waiting reason');
  ok(overlay.includes('سبب الانتظار'), 'waiting reason is labelled plainly');
  void emptyCube;
}

console.log(`v3267-marriage-housing-capacity ${pass}/${pass + fail}`);
if (fail) process.exit(1);
