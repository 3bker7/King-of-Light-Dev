// V3.593: a degraded house (stopped, unpaid upkeep) still counted
// as housing capacity — phantom capacity in the housing score,
// newcomer growth and the migration panel (getHouseCapacity), and
// a "vacant home" conversation topic — while a degraded hotel
// already grants no lodging (V3.557). Capacity reads standing
// houses only; residents already home are not evicted by this.
import { GAME_VERSION } from '../src/game/updateGuard';
import { getHouseCapacity } from '../src/game/people';
import { createFreshGameState } from '../src/game/gameState';
import { generateMonthlyConversations } from '../src/game/conversations';
import { createSeededRng } from '../src/game/rng';
import { BASE_BUY_PRICES, HOUSE_CAPACITY } from '../src/game/constants';
import type { Citizen, ThemeId } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.593', parseFloat(GAME_VERSION.slice(1)) >= 3.593, GAME_VERSION);

const cube = (over: Record<string, unknown>) => ({
  id: 1, owner: 'player', themeId: null, secondThemeId: null, degraded: false, ...over,
}) as never;

ok('degraded house is no capacity',
  getHouseCapacity([cube({ themeId: 'house', degraded: true })]) === 0,
  String(getHouseCapacity([cube({ themeId: 'house', degraded: true })])));
ok('degraded second-slot house is no capacity',
  getHouseCapacity([cube({ themeId: 'shop', secondThemeId: 'house', degraded: true })]) === 0);
ok('mixed: only the standing house counts',
  getHouseCapacity([
    cube({ id: 1, themeId: 'house', degraded: true }),
    cube({ id: 2, themeId: 'house' }),
  ]) === HOUSE_CAPACITY);
ok('control: standing houses count both slots',
  getHouseCapacity([cube({ themeId: 'house', secondThemeId: 'house' })]) === 2 * HOUSE_CAPACITY);
ok('control: no house is zero', getHouseCapacity([]) === 0);

const TM = 200;
function topicWithHouse(mode: 'absent' | 'degraded' | 'standing'): string {
  const state = createFreshGameState(41);
  for (const c of state.cubes) { c.themeId = null; c.secondThemeId = null; c.degraded = false; c.privateOwnerId = null; }
  const place = (t: ThemeId, row: number, col: number) => {
    const c = state.cubes.find((x) => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = t; c.secondThemeId = null; c.builtAt = 1;
    return c;
  };
  const farm = place('farm', 8, 9);
  if (mode !== 'absent') {
    const house = place('house', 9, 9);
    if (mode === 'degraded') house.degraded = true;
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
const absent = topicWithHouse('absent');
const degraded = topicWithHouse('degraded');
const standing = topicWithHouse('standing');
ok('degraded house is no vacant-home topic', degraded === absent,
  `absent=${absent} degraded=${degraded}`);
ok('control: standing empty house is the topic', standing === 'vacancy_home',
  `standing=${standing}`);

console.log(fails ? `${fails} FAIL` : 'v3593 ok');
process.exit(fails ? 1 : 0);
