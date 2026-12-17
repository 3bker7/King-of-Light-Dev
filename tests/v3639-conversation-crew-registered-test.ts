// V3.639 — monthly conversation crew groups read raw job records:
// coworkers in a degraded stopped workplace (no production, no
// wage, no shift V3.621), a demolished workplace, or a repurposed
// seat conversed as a working crew though nobody attends. Same
// workingCitizenIds law V3.611/V3.625.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { generateMonthlyConversations } from '../src/game/conversations';
import { createSeededRng } from '../src/game/rng';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.639', parseFloat(GAME_VERSION.slice(1)) >= 3.639, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const farmCube = fresh.cubes.find((c: any) => c.themeId === 'farm' && c.owner === 'player');
const mk = (over: any): any => ({
  ...template, spouseId: null, parentIds: null, employerId: null,
  homeCubeId: null, opinionOfKing: 0, illness: null,
  affinities: undefined, conversationLog: undefined,
  preferredVenueCubeId: null, birthMonth: TM - 30, ...over,
});
const crew = (over: any = {}): any[] => [
  mk({ id: 1, householdId: 901, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm', ...over }),
  mk({ id: 2, householdId: 902, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm', ...over }),
];
const gen = (citizens: any[], cubes: any[] = fresh.cubes) => generateMonthlyConversations({
  citizens, cubes, warehouse: fresh.warehouse,
  prices: fresh.prices, totalMonths: TM, rng: createSeededRng(7),
} as any).conversations.length;

ok('standing crew converses', gen(crew()) === 1, String(gen(crew())));
const degraded = fresh.cubes.map((c: any) => c.id === farmCube.id ? { ...c, degraded: true } : c);
ok('degraded stopped crew does not converse as crew', gen(crew(), degraded) === 0, String(gen(crew(), degraded)));
ok('demolished workplace crew does not converse', gen(crew({ jobCubeId: 99999 })) === 0);
ok('repurposed seat crew does not converse', gen(crew({ jobThemeId: 'bakery' })) === 0);
const secondSlot = fresh.cubes.map((c: any) => c.id === farmCube.id ? { ...c, themeId: 'house', secondThemeId: 'farm' } : c);
ok('standing second-slot crew converses', gen(crew({ jobSlot: 1 }), secondSlot) === 1,
  String(gen(crew({ jobSlot: 1 }), secondSlot)));

console.log(fails ? `${fails} FAIL` : 'v3639 ok');
process.exit(fails ? 1 : 0);
