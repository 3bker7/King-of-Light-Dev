// V3.559: a degraded (stopped, unpaid upkeep) preferred leisure
// venue still showed as the citizen's favourite place on his card
// and added +25 leisure drive, although spending already excludes
// degraded venues — drive toward leisure that cannot happen there.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { resolvePreferredLeisureTheme, formatCitizenCardNeeds } from '../src/game/needs';
import { explainCitizenDrive } from '../src/game/decisions';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.559', parseFloat(GAME_VERSION.slice(1)) >= 3.559, GAME_VERSION);

const base = createFreshGameState();
const venueCube = { ...base.cubes[0], owner: 'player' as const, themeId: 'cafe' as never, secondThemeId: undefined };
const citizen = { ...base.citizens[0], preferredVenueCubeId: venueCube.id };
const cubes = (degraded: boolean) => base.cubes.map((c, i) => i === 0
  ? { ...venueCube, degraded }
  : { ...c, themeId: undefined, secondThemeId: undefined });
const state = (degraded: boolean) => ({ ...base, citizens: [citizen], cubes: cubes(degraded) });

ok('degraded venue resolves to no preferred theme',
  resolvePreferredLeisureTheme(citizen as never, cubes(true) as never) === null,
  String(resolvePreferredLeisureTheme(citizen as never, cubes(true) as never)));
ok('degraded venue not shown as favourite on card',
  formatCitizenCardNeeds(citizen as never, state(true) as never).preferredVenueNameAr === null);
ok('standing venue still resolves',
  resolvePreferredLeisureTheme(citizen as never, cubes(false) as never) === 'cafe');
const leisureDegraded = explainCitizenDrive(citizen as never, state(true) as never).weights.leisure;
const leisureStanding = explainCitizenDrive(citizen as never, state(false) as never).weights.leisure;
ok('degraded venue adds no leisure drive', leisureStanding - leisureDegraded === 25,
  `${leisureStanding} vs ${leisureDegraded}`);

console.log(fails ? `${fails} FAIL` : 'v3559 ok');
process.exit(fails ? 1 : 0);
