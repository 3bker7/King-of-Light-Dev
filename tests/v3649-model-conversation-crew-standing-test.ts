// V3.649 — model conversation crew co-location + job label read
// raw job records: crew in a degraded stopped workplace, a
// demolished/repurposed seat, or a minor's record still met as
// working crew and claimed «أعمل المزارع» though no wage, shift
// or production reaches them. Seed path fixed V3.639/V3.644;
// same workingCitizenIds law (V3.611).
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { selectModelConversationPairs, speakerSnapshotOf } from '../src/game/modelWiring';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.649', parseFloat(GAME_VERSION.slice(1)) >= 3.649, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const farmCube = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'farm');
const mk = (over: any): any => ({
  ...template, spouseId: null, parentIds: null, employerId: null,
  homeCubeId: null, jobCubeId: null, jobSlot: null, jobThemeId: null,
  opinionOfKing: 0, illness: null, affinities: undefined,
  conversationLog: undefined, preferredVenueCubeId: null,
  birthMonth: TM - 30, ...over,
});
const crew = (over: any = {}): any[] => [
  mk({ id: 1, householdId: 901, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm', ...over }),
  mk({ id: 2, householdId: 902, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm', ...over }),
];
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === farmCube.id
    ? { ...c, themeId: 'farm', secondThemeId: null, privateOwnerId: null, degraded: false, ...patch }
    : c);
const pairs = (citizens: any[], cubes: any[]) =>
  selectModelConversationPairs(citizens, cubes, TM);
const label = (citizens: any[], cubes: any[]) => speakerSnapshotOf(
  citizens[0], citizens[1],
  { citizens, cubes, totalMonths: TM, eternalRecord: [] } as any,
).jobLabelAr;

ok('standing crew model-selected', pairs(crew(), cubesWith({})).length === 1,
  String(pairs(crew(), cubesWith({})).length));
ok('standing crew place is workplace',
  pairs(crew(), cubesWith({}))[0]?.place.placeThemeId === 'farm');
ok('standing worker claims job label', label(crew(), cubesWith({})) === 'المزارع',
  String(label(crew(), cubesWith({}))));
ok('second-slot standing crew selected',
  pairs(crew({ jobSlot: 1 }), cubesWith({ themeId: 'house', secondThemeId: 'farm' })).length === 1);
ok('second-slot standing label', label(crew({ jobSlot: 1 }),
  cubesWith({ themeId: 'house', secondThemeId: 'farm' })) === 'المزارع');

const degraded = cubesWith({ degraded: true });
ok('degraded crew not model-selected', pairs(crew(), degraded).length === 0,
  String(pairs(crew(), degraded).length));
ok('degraded worker claims no job label', label(crew(), degraded) === null,
  String(label(crew(), degraded)));

ok('demolished crew not model-selected',
  pairs(crew({ jobCubeId: 99999 }), cubesWith({})).length === 0);
ok('demolished worker claims no job label',
  label(crew({ jobCubeId: 99999 }), cubesWith({})) === null);

const repurposed = cubesWith({ themeId: 'house' });
ok('repurposed crew not model-selected', pairs(crew(), repurposed).length === 0);
ok('repurposed worker claims no job label', label(crew(), repurposed) === null);

// Minor record holder (16: conversation age ok, seat age not).
ok('minor crew not model-selected',
  pairs(crew({ birthMonth: TM - 16 }), cubesWith({})).length === 0);
ok('minor claims no job label',
  label(crew({ birthMonth: TM - 16 }), cubesWith({})) === null);

console.log(fails ? `${fails} FAIL` : 'v3649 ok');
process.exit(fails ? 1 : 0);
