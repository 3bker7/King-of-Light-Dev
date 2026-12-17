// V3.653 — satisfaction fix routes read raw job records as crew:
// a phantom-employer record on a crown shop, a null-slot record, or
// the private owner seated in his own second slot made the shop /
// cafe read "operating", so the food / daily-life advice routed the
// player there as the cure though no registered seat, wage or shift
// reaches anyone. Same registered-seat law (V3.611): only a full
// registered crew in a standing slot is operating.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { satisfactionReasons } from '../src/game/hudDetails';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => {
  if (!c) { fails++; console.log('FAIL', n, d); }
};
ok('version >=V3.653', parseFloat(GAME_VERSION.slice(1)) >= 3.653, GAME_VERSION);

const TM = 200;
const fresh: any = createFreshGameState(41);
const template = fresh.citizens[0];
const shopCube = fresh.cubes.find((c: any) => c.owner === 'player')
  ?? fresh.cubes[0];
const mk = (over: any): any => ({
  ...template, gender: 'm', spouseId: null, parentIds: null,
  employerId: null, homeCubeId: null, jobCubeId: shopCube.id,
  jobSlot: 0, jobThemeId: 'shop', opinionOfKing: 0, illness: null,
  affinities: undefined, conversationLog: undefined,
  preferredVenueCubeId: null, wealthClass: 'working',
  wardrobe: { outfits: [], current: -1, shoes: null },
  skills: {}, foodHistory: undefined, birthMonth: TM - 30, ...over,
});
const cubesWith = (patch: any): any[] =>
  fresh.cubes.map((c: any) => c.id === shopCube.id
    ? { ...c, owner: 'player', themeId: 'shop', secondThemeId: null,
        privateOwnerId: null, degraded: false, ...patch }
    : { ...c, themeId: null, secondThemeId: null, privateOwnerId: null });
const food = (citizens: any[], cubes: any[]): any =>
  satisfactionReasons({
    ...fresh, cubes, citizens, totalMonths: TM,
    needs: { ...fresh.needs, food: 0 },
  }).find((r: any) => r.id === 'food');
const stoppedAdvice = (r: any): boolean =>
  !!r && r.adviceAr.includes('واقف');

// Controls: a standing registered shopkeeper (slot 0 and slot 1)
// is operating — advice does not call the shop stopped.
const standing = food([mk({ id: 1 })], cubesWith({}));
ok('standing shopkeeper operating', !!standing && !stoppedAdvice(standing),
  JSON.stringify(standing));
const second = food(
  [mk({ id: 1, jobSlot: 1 })],
  cubesWith({ themeId: 'house', secondThemeId: 'shop' }));
ok('second-slot shopkeeper operating', !!second && !stoppedAdvice(second),
  JSON.stringify(second));

// Defects: phantom records are not an operating crew — the route
// must name the shop stopped instead of presenting it as the cure.
const phantom = food([mk({ id: 1, employerId: 99999 })], cubesWith({}));
ok('phantom-employer shop named stopped', stoppedAdvice(phantom),
  JSON.stringify(phantom));
const nullSlot = food([mk({ id: 1, jobSlot: null })], cubesWith({}));
ok('null-slot shop named stopped', stoppedAdvice(nullSlot),
  JSON.stringify(nullSlot));
const owner = mk({ id: 7, jobCubeId: null, jobThemeId: null, jobSlot: null });
const selfSeated = food(
  [owner, mk({ id: 7, jobSlot: 1, employerId: 7 })],
  cubesWith({ themeId: 'house', secondThemeId: 'shop', privateOwnerId: 7 }));
ok('owner self-seated second slot named stopped', stoppedAdvice(selfSeated),
  JSON.stringify(selfSeated));

console.log(fails === 0 ? 'RESULT: all passed' : `RESULT: ${fails} failed`);
process.exit(fails === 0 ? 0 : 1);
