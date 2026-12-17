// V3.643 — the conversation vacancy topic read raw job records as
// a seated set: a child holding a record, a repurposed-theme
// record, or one worker in a three-seat workplace hid the real
// open seat, so citizens never talked about the vacancy that the
// alerts/advisor show. Seated now reads workingCitizenIds and
// counts crew against THEMES[theme].workers (V3.611/V3.629 law).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { generateMonthlyConversations } from '../src/game/conversations';
import { createSeededRng } from '../src/game/rng';
import { BASE_BUY_PRICES } from '../src/game/constants';
import type { Citizen, ThemeId } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.643', parseFloat(GAME_VERSION.slice(1)) >= 3.643, GAME_VERSION);

const TM = 200;
function farmPairTopic(extra: (mk: any, workshop: any) => any[], secondSlot = false): string {
  const state = createFreshGameState(41);
  for (const c of state.cubes) { c.themeId = null; c.secondThemeId = null; c.degraded = false; c.privateOwnerId = null; }
  const place = (t: ThemeId, row: number, col: number) => {
    const c = state.cubes.find((x) => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = t; c.secondThemeId = null; c.builtAt = 1;
    return c;
  };
  const farm = place('farm', 9, 9);
  const workshop = place(secondSlot ? 'house' : 'workshop', 10, 9);
  if (secondSlot) workshop.secondThemeId = 'workshop';
  const template = state.citizens[0];
  const mk = (over: Partial<Citizen>): Citizen => ({
    ...template, spouseId: null, parentIds: null,
    jobCubeId: farm.id, jobSlot: 0, jobThemeId: 'farm', employerId: null,
    homeCubeId: null, wealth: 0, opinionOfKing: 0, memories: [],
    illness: null, skills: undefined, affinities: undefined,
    conversationLog: undefined, preferredVenueCubeId: null,
    birthMonth: TM - 30, ...over,
  });
  const citizens = [
    mk({ id: 1, householdId: 901 }),
    mk({ id: 2, householdId: 902 }),
    ...extra(mk, workshop),
  ];
  const res = generateMonthlyConversations({
    citizens, cubes: state.cubes, warehouse: state.warehouse,
    prices: { ...BASE_BUY_PRICES }, totalMonths: TM, rng: createSeededRng(7),
  });
  const rec = res.conversations.find(
    (r) => r.participantIds.includes(1) && r.participantIds.includes(2)
  );
  return rec?.topic ?? 'none';
}
const holder = (id: number, workshop: any, over: any = {}) => (mk: any) => [
  mk({ id, householdId: 900 + id, jobCubeId: workshop.id, jobSlot: 0, jobThemeId: 'workshop', ...over }),
];

// Control: empty three-seat workshop is talked about.
ok('empty workshop is vacancy topic', farmPairTopic(() => []) === 'vacancy_job',
  farmPairTopic(() => []));
// A child record seats nobody — the seat is still open.
ok('child record does not hide vacancy',
  farmPairTopic((mk, w) => holder(3, w, { birthMonth: TM - 10 })(mk)) === 'vacancy_job',
  farmPairTopic((mk, w) => holder(3, w, { birthMonth: TM - 10 })(mk)));
// A repurposed-theme record seats nobody.
ok('repurposed record does not hide vacancy',
  farmPairTopic((mk, w) => holder(3, w, { jobThemeId: 'farm' })(mk)) === 'vacancy_job',
  farmPairTopic((mk, w) => holder(3, w, { jobThemeId: 'farm' })(mk)));
// One real worker in a three-seat workplace: two seats still open.
ok('partial crew still vacancy',
  farmPairTopic((mk, w) => holder(3, w)(mk)) === 'vacancy_job',
  farmPairTopic((mk, w) => holder(3, w)(mk)));
// Full real crew: no vacancy to talk about.
const full = farmPairTopic((mk, w) => [3, 4, 5].flatMap((id) => holder(id, w)(mk)));
ok('full crew is not vacancy', full !== 'vacancy_job', full);
// Second-slot workshop with only a child record: still open.
ok('second-slot child record does not hide vacancy',
  farmPairTopic((mk, w) => holder(3, w, { jobSlot: 1, birthMonth: TM - 10 })(mk), true) === 'vacancy_job',
  farmPairTopic((mk, w) => holder(3, w, { jobSlot: 1, birthMonth: TM - 10 })(mk), true));

console.log(fails ? `${fails} FAIL` : 'v3643 ok');
process.exit(fails ? 1 : 0);
