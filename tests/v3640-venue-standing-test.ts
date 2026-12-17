// V3.640 — venue co-location read the raw preferredVenueCubeId:
// citizens whose favourite venue was degraded stopped (serves
// nobody, V3.559), demolished, or repurposed to a non-leisure
// building still conversed and gained monthly contact affinity
// as if they met there. Same standing-venue law as
// resolvePreferredLeisureTheme (V3.559).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { generateMonthlyConversations } from '../src/game/conversations';
import { selectModelConversationPairs } from '../src/game/modelWiring';
import { computeMonthlyContactDeltas, pairKey } from '../src/game/personality';
import { createSeededRng } from '../src/game/rng';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.640', parseFloat(GAME_VERSION.slice(1)) >= 3.640, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const venueCube = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'farm');
const mk = (over: any): any => ({
  ...template, spouseId: null, parentIds: null, employerId: null,
  homeCubeId: null, jobCubeId: null, jobSlot: null, jobThemeId: null,
  opinionOfKing: 0, illness: null, affinities: undefined,
  conversationLog: undefined, birthMonth: TM - 30, ...over,
});
const pair = (venueId: number): any[] => [
  mk({ id: 1, householdId: 901, preferredVenueCubeId: venueId }),
  mk({ id: 2, householdId: 902, preferredVenueCubeId: venueId }),
];
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === venueCube.id ? { ...c, ...patch } : c);
const standing = cubesWith({ themeId: 'theater', secondThemeId: null, degraded: false });
const gen = (citizens: any[], cubes: any[]) => generateMonthlyConversations({
  citizens, cubes, warehouse: fresh.warehouse,
  prices: fresh.prices, totalMonths: TM, rng: createSeededRng(7),
} as any).conversations.length;
const contact = (citizens: any[], cubes: any[]) =>
  computeMonthlyContactDeltas(citizens, cubes).has(pairKey(1, 2));
const model = (citizens: any[], cubes: any[]) =>
  selectModelConversationPairs(citizens, cubes, TM).length;

ok('standing venue pair converses', gen(pair(venueCube.id), standing) === 1,
  String(gen(pair(venueCube.id), standing)));
ok('standing venue pair gains contact', contact(pair(venueCube.id), standing));
ok('standing venue pair model-selected', model(pair(venueCube.id), standing) === 1);

const degraded = cubesWith({ themeId: 'theater', secondThemeId: null, degraded: true });
ok('degraded venue pair does not converse', gen(pair(venueCube.id), degraded) === 0,
  String(gen(pair(venueCube.id), degraded)));
ok('degraded venue pair gains no contact', !contact(pair(venueCube.id), degraded));
ok('degraded venue pair not model-selected', model(pair(venueCube.id), degraded) === 0);

ok('demolished venue pair does not converse', gen(pair(99999), standing) === 0);
ok('demolished venue pair gains no contact', !contact(pair(99999), standing));
ok('demolished venue pair not model-selected', model(pair(99999), standing) === 0);

const repurposed = cubesWith({ themeId: 'farm', secondThemeId: null, degraded: false });
ok('repurposed venue pair does not converse', gen(pair(venueCube.id), repurposed) === 0,
  String(gen(pair(venueCube.id), repurposed)));
ok('repurposed venue pair gains no contact', !contact(pair(venueCube.id), repurposed));
ok('repurposed venue pair not model-selected', model(pair(venueCube.id), repurposed) === 0);

const secondSlot = cubesWith({ themeId: 'house', secondThemeId: 'cafe', degraded: false });
ok('standing second-slot venue converses', gen(pair(venueCube.id), secondSlot) === 1,
  String(gen(pair(venueCube.id), secondSlot)));
ok('standing second-slot venue gains contact', contact(pair(venueCube.id), secondSlot));

console.log(fails ? `${fails} FAIL` : 'v3640 ok');
process.exit(fails ? 1 : 0);
