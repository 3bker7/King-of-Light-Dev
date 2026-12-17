// V3.625 — monthly peer-contact affinity reads the raw job
// record: crew mates in a degraded stopped workplace (produces
// nothing, paid no wage, walks to no shift — V3.552/V3.621), a
// demolished workplace, or a degraded second slot still bonded
// as workmates although nobody attends. Same law as
// workingCitizenIds (V3.611). Standing controls keep bonding.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { runPeerContactsPass, affinityScoreBetween } from '../src/game/personality';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.625', parseFloat(GAME_VERSION.slice(1)) >= 3.625, GAME_VERSION);

const base: any = createFreshGameState();
const cubeId = base.cubes[0].id;
const mate = (src: any, patch: any = {}): any => ({
  ...src,
  spouseId: null, parentIds: null, householdId: 900 + src.id,
  jobCubeId: cubeId, jobSlot: 0, jobThemeId: 'quarry', employerId: null,
  preferredVenueCubeId: null, affinities: [],
  ...patch,
});
const pair = (patchA: any = {}, patchB: any = {}): any[] => [
  mate(base.citizens[2], patchA),
  mate(base.citizens[3], patchB),
];
const cubesWith = (cubePatch: any): any[] =>
  base.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', themeId: 'quarry', secondThemeId: undefined, degraded: false, privateOwnerId: undefined, ...cubePatch }
    : { ...c, themeId: undefined, secondThemeId: undefined });
const bond = (cubePatch: any, citizens: any[]): number => {
  const after = (runPeerContactsPass as any)(citizens, cubesWith(cubePatch));
  return affinityScoreBetween(after[0], after[1].id);
};

ok('degraded workplace: no crew bond', bond({ degraded: true }, pair()) === 0,
  String(bond({ degraded: true }, pair())));
ok('degraded second-slot workplace: no crew bond',
  bond({ themeId: 'house', secondThemeId: 'quarry', degraded: true },
    pair({ jobSlot: 1 }, { jobSlot: 1 })) === 0);
ok('demolished workplace: no crew bond',
  bond({ themeId: undefined }, pair()) === 0);
ok('standing workplace: crew bond kept', bond({}, pair()) > 0,
  String(bond({}, pair())));
ok('standing second-slot workplace: crew bond kept',
  bond({ themeId: 'house', secondThemeId: 'quarry' },
    pair({ jobSlot: 1 }, { jobSlot: 1 })) > 0);

console.log(fails ? `${fails} FAIL` : 'v3625 ok');
process.exit(fails ? 1 : 0);
