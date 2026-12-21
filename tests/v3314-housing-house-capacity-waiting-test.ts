// V3.314 — housing house / capacity / waiting honesty: the one
// player view derives from real house units, residents recorded on
// each land unit and the ordered housing queue (V3.354: a family
// that fits nowhere keeps its turn while a smaller later family
// uses a place it cannot), and declares that
// homeless people differ from queue requests, a degraded house
// still counts today, and no housing date is guaranteed. The camp
// texts no longer promise the oldest family when priority decides.
// No numbers or housing logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { HOUSE_CAPACITY } from '../src/game/constants';
import { housingCapacityView } from '../src/game/housingOffice';
import { getHouseCapacity } from '../src/game/people';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.315 (${GAME_VERSION})`);
ok(HOUSE_CAPACITY === 5, 'house capacity number unchanged at 5');

const NOW = Date.UTC(2026, 11, 15, 12);
const fresh = createFreshGameState(NOW);
const TM = fresh.totalMonths;
const template = fresh.citizens[0];
const houseCube = fresh.cubes.find(
  (c) => c.owner === 'player' && c.themeId === 'house'
)!;
const palaceCube = fresh.cubes.find((c) => c.themeId === 'palace')!;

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

function cubesWithHouses(units: 0 | 1 | 2, degraded = false): Cube[] {
  return fresh.cubes.map((c) => {
    const base = {
      ...c,
      themeId: c.themeId === 'house' ? null : c.themeId,
      secondThemeId: c.secondThemeId === 'house' ? null : c.secondThemeId,
      degraded: false,
    };
    if (c.id !== houseCube.id || units === 0) return base;
    return {
      ...base,
      themeId: 'house' as const,
      secondThemeId: units === 2 ? ('house' as const) : base.secondThemeId,
      degraded,
    };
  });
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

// Founding kingdom: the view is the real units/residents/queue.
{
  const view = housingCapacityView(fresh.citizens, fresh.cubes, TM);
  const text = view.linesAr.join(' ');
  ok(view.houseUnits === 4 && view.capacity === 20
    && view.capacity === getHouseCapacity(fresh.cubes),
    'founding units and capacity derive from real houses');
  ok(view.housed === fresh.citizens.length && view.homeless === 0
    && view.freePlaces === 10 && view.largestFree === 10
    && view.queue.length === 0,
    'founding residents, free places and empty queue are real');
  ok(text.includes('كل بيت يسع 5 مواطن') && text.includes('السعة 20 مواطن')
    && text.includes('الفندق سكن مؤقت لخمسة، يؤويهم فعلًا')
    && text.includes('مفيش طلب سكن في الدور دلوقتي'),
    'capacity and hotel limit declared');
  ok(text.includes('لو فيها بيتين تسع 10 مواطنين معًا')
    && text.includes('كذا أسرة ممكن تسكن معًا')
    && text.includes('مش أسرة لكل بيت'),
    'per-land aggregate capacity and sharing declared');
}

// Two degraded units on one land grant nobody new (V3.600, capacity
// 0); 12 residents already home are
// over capacity, a stale home record is not housed, and one person
// is homeless. Nothing is silently rounded back to capacity.
{
  const citizens = [
    ...residents(12),
    citizen({ id: 200, name: 'قيد قديم', homeCubeId: palaceCube.id }),
    citizen({ id: 201, name: 'بلا سكن' }),
  ];
  const view = housingCapacityView(citizens, cubesWithHouses(2, true), TM);
  const text = view.linesAr.join(' ');
  ok(view.houseUnits === 2 && view.capacity === 0 && view.housed === 12
    && view.overCapacity === 2 && view.freePlaces === 0
    && view.largestFree === 0,
    'two units aggregate to 10 and over-capacity is named');
  // V3.731: the stale record is also homeless by standing shelter
  // (V3.704 law) — still named, still not counted housed.
  ok(view.staleHomeRecords === 1 && view.homeless === 2
    && text.includes('قيد سكن قديم')
    && text.includes('مش محسوبين ساكنين'),
    'stale home record named and not counted housed');
  ok(view.degradedHouseUnits === 2
    && text.includes('2 بيتان متوقفان صيانة، مش بيستقبل سكان جداد')
    && text.includes('مش بتتطرد عشان طفل'),
    'degraded houses and birth over-capacity limits declared');
}

// Queue: a family waiting 8 months outranks a newer employed single;
// homeless people (4) are not the request count (2), and the first
// family cannot fit the full house.
{
  const citizens = [
    ...residents(5),
    citizen({
      id: 1, name: 'الأب', gender: 'm', spouseId: 2, householdId: 8000,
      housingRequestMonth: TM - 8,
    }),
    citizen({
      id: 2, name: 'الأم', gender: 'f', spouseId: 1, householdId: 8000,
    }),
    citizen({
      id: 3, name: 'الابن', birthMonth: TM - 5, parentIds: [1, 2],
      householdId: 8000, cvFiled: false, cvFiledMonth: null,
    }),
    citizen({
      id: 4, name: 'منتظر جديد', jobCubeId: houseCube.id,
      housingRequestMonth: TM - 1,
    }),
  ];
  const view = housingCapacityView(citizens, cubesWithHouses(1), TM);
  const text = view.linesAr.join(' ');
  ok(view.queue.length === 2 && view.queue[0].applicantId === 1
    && view.waitingPeople === 4 && view.longestWaitMonths === 8,
    'long-wait tier first, waiting people and longest wait derived');
  ok(view.homeless === 4 && view.queue.length === 2
    && text.includes('بلا بيت دائم 4 مواطنين، منهم 0 مواطن في فندق') && text.includes('4 مواطنين بلا أي سقف، مش عدد الطلبات')
    && text.includes('الزوجين لهم طلب واحد'),
    'homeless count distinguished from queue requests');
  ok(view.queue[0].waitingReasonAr.includes('مفيش مكان فاضي يكفي الأسرة كلها')
    && text.includes('أول طلب: مفيش مكان فاضي يكفي الأسرة كلها'),
    'first waiting reason comes from real free space');
  ok(text.includes('اللي مستني ٦ شهور أو أكتر ييجي قبل الأقل')
    && text.includes('دورها وأولويتها يفضلوا محفوظين')
    && text.includes('بدل ما يفضل فاضي')
    && text.includes('مفيش معاد مضمون للسكن'),
    'priority, skip-with-preserved-turn and no guaranteed date declared');
}

// V3.354: a smaller later request is housed in a free place the
// first family cannot fit, while the first family's turn and
// priority stay preserved for a suitable place.
{
  const citizens = [
    ...residents(7),
    citizen({
      id: 1, name: 'الأب', gender: 'm', spouseId: 2, householdId: 8000,
      housingRequestMonth: TM - 8,
    }),
    citizen({
      id: 2, name: 'الأم', gender: 'f', spouseId: 1, householdId: 8000,
    }),
    citizen({
      id: 3, name: 'الابن', birthMonth: TM - 5, parentIds: [1, 2],
      householdId: 8000, cvFiled: false, cvFiledMonth: null,
    }),
    citizen({
      id: 4, name: 'الابنة', gender: 'f', birthMonth: TM - 3,
      parentIds: [1, 2], householdId: 8000, cvFiled: false,
      cvFiledMonth: null,
    }),
    citizen({ id: 5, name: 'منتظر أصغر', housingRequestMonth: TM - 1 }),
  ];
  const view = housingCapacityView(citizens, cubesWithHouses(2), TM);
  ok(view.freePlaces === 3 && view.largestFree === 3
    && view.queue[0].householdSize === 4
    && view.queue[0].waitingReasonAr.includes('دورهم وأولويتهم محفوظين')
    && view.queue[1].waitingReasonAr.includes('هيتخطاهم مؤقتًا'),
    'later smaller request skips only the unusable place, turn preserved');
}

// The housing tab reads the one view; camp texts promise the first
// suitable queue request, never simply the oldest family.
{
  const panel = readFileSync(
    new URL('../src/components/PalaceOfficesOverlay.tsx', import.meta.url),
    'utf8'
  );
  const advisor = readFileSync(
    new URL('../src/components/AdvisorOverlay.tsx', import.meta.url), 'utf8'
  );
  const chains = readFileSync(
    new URL('../src/game/chains.ts', import.meta.url), 'utf8'
  );
  ok(panel.includes('السكن — بيت وسعة وانتظار')
    && panel.includes('housingCapacityView(citizens, state.cubes, totalMonths)')
    && panel.includes('housingView.linesAr.map')
    && panel.includes('const housingQueue = housingView.queue'),
    'housing tab reads the one view and its queue');
  ok(!advisor.includes('لأقدم أسرة') && !chains.includes('لأقدم أسرة')
    && advisor.includes('لأول طلب مناسب في الدور')
    && chains.includes('لأول طلب مناسب في الدور'),
    'camp wording fixed from oldest family to queue order');
}

console.log(`${pass}/${pass + fail} housing checks passed`);
if (fail > 0) process.exit(1);
