// V3.652 — sea crew pace reads raw job records: a minor's record,
// or a phantom-employer record on a crown sea, still made the boat
// fish at full crew pace (and bent the inspector ETA), though no
// wage, shift or registered seat reaches him. Same registered-seat
// law (V3.611/V3.632): only adult registered seats in a standing
// player sea slot are crew.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { advanceProductionTick, cyclePaceForSlot } from '../src/game/production';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.652', parseFloat(GAME_VERSION.slice(1)) >= 3.652, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const seaCube = fresh.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'sea')
  ?? fresh.cubes.find((c: any) => c.owner === 'player');
const mk = (over: any): any => ({
  ...template, gender: 'm', spouseId: null, parentIds: null, employerId: null,
  homeCubeId: null, jobCubeId: seaCube.id, jobSlot: 0, jobThemeId: 'sea',
  opinionOfKing: 0, illness: null, affinities: undefined,
  conversationLog: undefined, preferredVenueCubeId: null,
  wealthClass: 'working', wardrobe: { outfits: [], current: -1, shoes: null },
  skills: {}, foodHistory: undefined, birthMonth: TM - 30, ...over,
});
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === seaCube.id
    ? { ...c, owner: 'player', themeId: 'sea', secondThemeId: null,
        privateOwnerId: null, degraded: false, progress: 0, secondProgress: 0,
        shortage: null, secondShortage: null, ...patch }
    : { ...c, themeId: null, secondThemeId: null });
const progressAfterTick = (citizens: any[], cubes: any[], slot: 0 | 1 = 0): number => {
  const res: any = advanceProductionTick(
    cubes, { ...fresh.warehouse }, 1000, 50, citizens, {}, 0, TM, undefined);
  const cube = res.cubes.find((c: any) => c.id === seaCube.id);
  return slot === 0 ? cube.progress : cube.secondProgress;
};
const pace = (citizens: any[], cubes: any[], slot: 0 | 1 = 0): number =>
  cyclePaceForSlot({ cubes, citizens, totalMonths: TM, cubeId: seaCube.id, slot });

// Controls: standing adult crew fishes, first and second slot.
const standing = [mk({ id: 1 }), mk({ id: 2 })];
ok('standing crew progress advances', progressAfterTick(standing, cubesWith({})) > 0,
  String(progressAfterTick(standing, cubesWith({}))));
const second = [mk({ id: 1, jobSlot: 1 }), mk({ id: 2, jobSlot: 1 })];
const secondCubes = cubesWith({ themeId: 'house', secondThemeId: 'sea' });
ok('second-slot standing crew progress advances',
  progressAfterTick(second, secondCubes, 1) > 0,
  String(progressAfterTick(second, secondCubes, 1)));

// Defects: minor records and phantom-employer records are not crew.
const minors = [mk({ id: 1, birthMonth: TM - 10 }), mk({ id: 2, birthMonth: TM - 12 })];
ok('minor crew does not fish', progressAfterTick(minors, cubesWith({})) === 0,
  String(progressAfterTick(minors, cubesWith({}))));
const phantom = [mk({ id: 1, employerId: 99999 }), mk({ id: 2, employerId: 99999 })];
ok('phantom-employer crew does not fish', progressAfterTick(phantom, cubesWith({})) === 0,
  String(progressAfterTick(phantom, cubesWith({}))));
// One real fisherman + one minor = half crew pace, not full.
const mixed = [mk({ id: 1 }), mk({ id: 2, birthMonth: TM - 10 })];
const fullPace = progressAfterTick(standing, cubesWith({}));
const mixedPace = progressAfterTick(mixed, cubesWith({}));
ok('mixed crew half pace', mixedPace > 0 && mixedPace < fullPace * 0.75,
  `${mixedPace} vs ${fullPace}`);
// Inspector pace agrees: minor crew pace below standing crew pace
// share (sea factor 0 floored to the uncrewed display pace).
ok('inspector pace minor crew not full', pace(minors, cubesWith({})) <= pace(standing, cubesWith({})),
  `${pace(minors, cubesWith({}))} vs ${pace(standing, cubesWith({}))}`);

console.log(fails === 0 ? 'RESULT: all passed' : `RESULT: ${fails} failed`);
process.exit(fails === 0 ? 0 : 1);
