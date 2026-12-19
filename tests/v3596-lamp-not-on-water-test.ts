// V3.596: street-lamp placement read only the first slot for sea,
// so a sea built in the second slot (or natural sea) counted as
// owned land: it inflated the every-6-lands count and the fallback
// could plant a lamp post on water. Lamps stand on land only.
import { GAME_VERSION } from '../src/game/updateGuard';
import { computeStreetLampPlacements } from '../src/world3d/streetLamps';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.596', Number(GAME_VERSION.match(/^V3\.(\d+)$/)?.[1]) >= 596, GAME_VERSION); // V3.1058 parseFloat read 3.1058<3.596

const cube = (id: number, over: Record<string, unknown> = {}) => ({
  id, row: Math.floor((id - 1) / 4), col: (id - 1) % 4,
  owner: 'player', isRocky: false, themeId: 'house', secondThemeId: null,
  naturalFeature: null, ...over,
}) as never;
const kingdom = (over6: Record<string, unknown>) =>
  Array.from({ length: 12 }, (_, i) => cube(i + 1, i === 5 ? over6 : {}));

const seaSecond = computeStreetLampPlacements(
  kingdom({ secondThemeId: 'sea' }));
ok('no lamp on second-slot sea', seaSecond.every((p) => p.cubeId !== 6),
  JSON.stringify(seaSecond.map((p) => p.cubeId)));
ok('second-slot sea not counted as land (11 lands = 1 lamp)',
  seaSecond.length === 1, `${seaSecond.length}`);

const naturalSea = computeStreetLampPlacements(
  kingdom({ naturalFeature: 'sea' }));
ok('no lamp on natural sea', naturalSea.every((p) => p.cubeId !== 6),
  JSON.stringify(naturalSea.map((p) => p.cubeId)));
ok('natural sea not counted as land (11 lands = 1 lamp)',
  naturalSea.length === 1, `${naturalSea.length}`);

const dry = computeStreetLampPlacements(kingdom({}));
ok('12 dry lands = 2 lamps (control)', dry.length === 2, `${dry.length}`);

console.log(fails ? `${fails} FAIL` : 'v3596 ok');
process.exit(fails ? 1 : 0);
