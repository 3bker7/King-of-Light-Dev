// V3.712: province housed-share read raw homeCubeId — a standing-
// hotel tenant (lodged per V3.702-V3.711) fell into the palace
// province denominator as camp homeless instead of his hotel's
// province, and a stale/foreign home id vanished from every
// province denominator instead of counting roofless at the palace.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getProvinceHousedShare } from '../src/game/provinces';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.712', parseFloat(GAME_VERSION.slice(1)) >= 3.712, GAME_VERSION);

const base: any = createFreshGameState();
const palace = base.cubes.find((c: any) => c.owner === 'player' && c.themeId === 'palace');
const shelterCube = base.cubes.find((c: any) => c.owner === 'player' && !c.themeId && c.id !== palace.id);
const palaceProv: any = { centerCubeId: palace.id, cubeIds: [palace.id] };
const shelterProv: any = { centerCubeId: shelterCube.id, cubeIds: [shelterCube.id] };
const shares = (cubePatch: any, citizenPatch: any = {}) => {
  const cubes = base.cubes.map((c: any) => c.id === shelterCube.id
    ? { ...c, themeId: 'farm', secondThemeId: null, degraded: false, privateOwnerId: undefined, ...cubePatch }
    : c);
  const citizens = [{
    ...base.citizens[0],
    homeCubeId: null, hotelCubeId: null, inCamp: false,
    ...citizenPatch,
  }];
  return {
    palace: getProvinceHousedShare(palaceProv, cubes, citizens as any),
    shelter: getProvinceHousedShare(shelterProv, cubes, citizens as any),
  };
};
const eq = (n: string, got: any, housed: number, total: number) =>
  ok(n, got.housed === housed && got.total === total, JSON.stringify(got));

// Roofless: palace denominator, not housed.
let s = shares({ themeId: 'house' });
eq('roofless palace', s.palace, 0, 1);
eq('roofless shelter', s.shelter, 0, 0);
// Standing hotel tenant: hotel province denominator, not house-housed.
s = shares({ themeId: 'hotel' }, { hotelCubeId: shelterCube.id });
eq('hotel tenant palace', s.palace, 0, 0);
eq('hotel tenant shelter', s.shelter, 0, 1);
s = shares({ secondThemeId: 'hotel' }, { hotelCubeId: shelterCube.id });
eq('second-slot hotel tenant shelter', s.shelter, 0, 1);
// Degraded hotel: roofless at palace.
s = shares({ themeId: 'hotel', degraded: true }, { hotelCubeId: shelterCube.id });
eq('degraded hotel palace', s.palace, 0, 1);
eq('degraded hotel shelter', s.shelter, 0, 0);
// Stale home id on farm: roofless at palace, not shelter denominator.
s = shares({}, { homeCubeId: shelterCube.id });
eq('stale home palace', s.palace, 0, 1);
eq('stale home shelter', s.shelter, 0, 0);
// Foreign house: roofless at palace.
s = shares({ themeId: 'house', owner: 'neighbor' }, { homeCubeId: shelterCube.id });
eq('foreign house palace', s.palace, 0, 1);
eq('foreign house shelter', s.shelter, 0, 0);
// Standing house (either slot, degraded keeps home): housed there.
s = shares({ themeId: 'house' }, { homeCubeId: shelterCube.id });
eq('standing house shelter', s.shelter, 1, 1);
eq('standing house palace', s.palace, 0, 0);
s = shares({ secondThemeId: 'house' }, { homeCubeId: shelterCube.id });
eq('second-slot house shelter', s.shelter, 1, 1);
s = shares({ themeId: 'house', degraded: true }, { homeCubeId: shelterCube.id });
eq('degraded house shelter', s.shelter, 1, 1);

console.log(fails ? `v3712 FAIL ${fails}` : 'v3712 PASS');
process.exit(fails ? 1 : 0);
