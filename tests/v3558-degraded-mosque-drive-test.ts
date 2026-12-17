// V3.558: a degraded (stopped, unpaid upkeep) mosque still gave
// citizens a prayer drive on their card, although prayer selection
// excludes a degraded mosque — drive toward a prayer that cannot happen.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { explainCitizenDrive } from '../src/game/decisions';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.558', parseFloat(GAME_VERSION.slice(1)) >= 3.558, GAME_VERSION);

const base = createFreshGameState();
const citizen = { ...base.citizens[0], traits: { ...base.citizens[0].traits, piety: 'devout' as never } };
const state = (degraded: boolean) => ({
  ...base,
  citizens: [citizen],
  cubes: base.cubes.map((c, i) => i === 0
    ? { ...c, owner: 'player' as const, themeId: 'mosque' as never, secondThemeId: undefined, degraded }
    : { ...c, themeId: undefined, secondThemeId: undefined }),
});
ok('degraded mosque gives no prayer drive',
  explainCitizenDrive(citizen as never, state(true) as never).weights.prayer === 0,
  String(explainCitizenDrive(citizen as never, state(true) as never).weights.prayer));
ok('standing mosque still gives prayer drive',
  explainCitizenDrive(citizen as never, state(false) as never).weights.prayer > 0);

console.log(fails ? `${fails} FAIL` : 'v3558 ok');
process.exit(fails ? 1 : 0);
