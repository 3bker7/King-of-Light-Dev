// V3.585: the citizen conversation seed named a vacant job in a
// degraded stopped workplace — a building that hires nobody
// (staffing V3.576, worker counts V3.581) — as if the seat were
// really open. A stopped workplace offers no vacancy to talk about.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { generateMonthlyConversations } from '../src/game/conversations';
import { createSeededRng } from '../src/game/rng';
import { BASE_BUY_PRICES } from '../src/game/constants';
import type { Citizen, ThemeId } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.585', parseFloat(GAME_VERSION.slice(1)) >= 3.585, GAME_VERSION);

const TM = 200;
function topicWithBakery(mode: 'absent' | 'degraded' | 'standing'): string {
  const state = createFreshGameState(41);
  for (const c of state.cubes) { c.themeId = null; c.secondThemeId = null; c.degraded = false; c.privateOwnerId = null; }
  const place = (t: ThemeId, row: number, col: number) => {
    const c = state.cubes.find((x) => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = t; c.secondThemeId = null; c.builtAt = 1;
    return c;
  };
  const farm = place('farm', 9, 9);
  if (mode !== 'absent') {
    const bakery = place('bakery', 10, 9);
    if (mode === 'degraded') bakery.degraded = true;
  }
  const template = state.citizens[0];
  const mk = (over: Partial<Citizen>): Citizen => ({
    ...template, spouseId: null, parentIds: null,
    jobCubeId: farm.id, jobSlot: 0, jobThemeId: 'farm', employerId: null,
    homeCubeId: null, wealth: 0, opinionOfKing: 0, memories: [],
    illness: null, skills: undefined, affinities: undefined,
    conversationLog: undefined, preferredVenueCubeId: null,
    birthMonth: TM - 360, ...over,
  });
  const pair = [mk({ id: 1, householdId: 901 }), mk({ id: 2, householdId: 902 })];
  const res = generateMonthlyConversations({
    citizens: pair, cubes: state.cubes, warehouse: state.warehouse,
    prices: { ...BASE_BUY_PRICES }, totalMonths: TM, rng: createSeededRng(7),
  });
  return res.conversations[0]?.topic ?? 'none';
}

const absent = topicWithBakery('absent');
const degraded = topicWithBakery('degraded');
const standing = topicWithBakery('standing');
// A degraded bakery is no vacancy: same topic as no bakery at all.
ok('degraded workplace is no conversation vacancy', degraded === absent,
  `absent=${absent} degraded=${degraded}`);
// Control: a standing vacant bakery really is talked about.
ok('standing vacant workplace is the topic', standing === 'vacancy_job',
  `standing=${standing}`);

console.log(fails ? `${fails} FAIL` : 'v3585 ok');
process.exit(fails ? 1 : 0);
