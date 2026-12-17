// V3.634 — conversation age gate divided the game's age by 12:
// ageYears law is totalMonths - birthMonth (birthMonth =
// totalMonths - age), so a real 30-year-old read as 2 and NO
// citizen ever reached the 14-year conversation minimum in real
// play (Instinct: conversationLog empty 18/18). Both the seed
// generator and the model pair selector carried the /12. Fixtures
// here use REAL game ages. Children still excluded.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { generateMonthlyConversations } from '../src/game/conversations';
import { selectModelConversationPairs } from '../src/game/modelWiring';
import { createSeededRng } from '../src/game/rng';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.634', parseFloat(GAME_VERSION.slice(1)) >= 3.634, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const mk = (over: any): any => ({
  ...template, spouseId: null, parentIds: null, employerId: null,
  homeCubeId: null, opinionOfKing: 0, illness: null,
  affinities: undefined, conversationLog: undefined,
  preferredVenueCubeId: null, birthMonth: TM - 30, ...over,
});
const farmCube = fresh.cubes.find((c: any) => c.themeId === 'farm' && c.owner === 'player');
const crew = (age: number): any[] => [
  mk({ id: 1, householdId: 901, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm', birthMonth: TM - age }),
  mk({ id: 2, householdId: 902, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm', birthMonth: TM - age }),
];
// V3.639: crew seats are registered adults only, so the age-14
// boundary is proven at a shared venue instead of a crew seat.
// V3.640: the shared venue must be a standing leisure venue.
const venueCubes = fresh.cubes.map((c: any) =>
  c.id === farmCube.id ? { ...c, themeId: 'theater', secondThemeId: null, degraded: false } : c);
const venuePair = (age: number): any[] => [
  mk({ id: 1, householdId: 901, jobCubeId: null, jobThemeId: null, preferredVenueCubeId: farmCube.id, birthMonth: TM - age }),
  mk({ id: 2, householdId: 902, jobCubeId: null, jobThemeId: null, preferredVenueCubeId: farmCube.id, birthMonth: TM - age }),
];
const gen = (citizens: any[], cubes: any[] = fresh.cubes) => generateMonthlyConversations({
  citizens, cubes, warehouse: fresh.warehouse,
  prices: fresh.prices, totalMonths: TM, rng: createSeededRng(7),
} as any);

ok('real 30-year-old crew converses', gen(crew(30)).conversations.length === 1,
  String(gen(crew(30)).conversations.length));
ok('age 14 boundary converses', gen(venuePair(14), venueCubes).conversations.length === 1,
  String(gen(venuePair(14), venueCubes).conversations.length));
ok('age 13 still excluded', gen(venuePair(13), venueCubes).conversations.length === 0);
ok('age 10 children still excluded', gen(venuePair(10), venueCubes).conversations.length === 0);
ok('model pairs: real 30-year-old crew selected',
  selectModelConversationPairs(crew(30), fresh.cubes, TM).length === 1,
  String(selectModelConversationPairs(crew(30), fresh.cubes, TM).length));
ok('model pairs: age 10 excluded',
  selectModelConversationPairs(crew(10), fresh.cubes, TM).length === 0);

console.log(fails ? `${fails} FAIL` : 'v3634 ok');
process.exit(fails ? 1 : 0);
