// V3.729: birth eligibility read raw homeCubeId — a couple whose
// home record sits on a farm / foreign house (roofless by the
// V3.704 standing-shelter law) counted as a housed couple, and the
// newborn inherited the fake home. Birth must read the standing
// house (either slot, degraded residents keep their home); a hotel
// lodging is shelter, not a house, so it never makes a housed
// couple either (marriage-head law V3.720).
import { readFileSync } from 'node:fs';
import * as citizensNs from '../src/game/citizens';
import { countHouseUnitsByCube, reconcileCitizens } from '../src/game/citizens';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.729', parseFloat(GAME_VERSION.slice(1)) >= 3.729, GAME_VERSION);

const homeMap = (citizensNs as Record<string, unknown>).standingHomeCubeIdByCitizenId as
  ((cubes: Cube[], citizens: Citizen[]) => Map<number, number>) | undefined;
ok('standingHomeCubeIdByCitizenId exported', typeof homeMap === 'function');

const fresh = createFreshGameState(99);
const template: any = fresh.citizens[0];
const [a, b, c] = fresh.cubes;
const mkCube = (base: Cube, extra: Partial<Cube>) => ({ ...base, ...extra }) as Cube;
const house = mkCube(a, { owner: 'player', themeId: 'house', secondThemeId: null, degraded: false });
const house2 = mkCube(a, { owner: 'player', themeId: 'farm', secondThemeId: 'house', degraded: true });
const hotel = mkCube(b, { owner: 'player', themeId: 'hotel', secondThemeId: null, degraded: false });
const farm = mkCube(c, { owner: 'player', themeId: 'farm', secondThemeId: null, degraded: false });
const foreignHouse = mkCube(c, { owner: 'foreign' as Cube['owner'], themeId: 'house', secondThemeId: null, degraded: false });

const TM = 12;
function mk(over: any): any {
  return {
    ...template, spouseId: null, parentIds: null, jobCubeId: null,
    homeCubeId: house.id, hotelCubeId: null, wealth: 0, memories: [],
    housingRequestMonth: null, marriedMonth: null, ...over,
  };
}
const couple = (homeCubeId: number | null, hotelCubeId: number | null = null) => [
  mk({ id: 1, gender: 'm', birthMonth: TM - 30, householdId: 1, spouseId: 2, marriedMonth: TM - 6, homeCubeId, hotelCubeId }),
  mk({ id: 2, gender: 'f', birthMonth: TM - 28, householdId: 1, spouseId: 1, marriedMonth: TM - 6, homeCubeId, hotelCubeId }),
];
let seed = 7;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const base = { nextCitizenId: 100, totalMonths: TM, citizenWealth: 0, policeRecords: [] as never[] };

function grow(cubes: Cube[], citizens: any[]) {
  return reconcileCitizens({
    ...base, citizens: citizens.map((x) => ({ ...x })), population: citizens.length + 1, rng,
    houseUnitsByCube: countHouseUnitsByCube(cubes),
    ...(homeMap ? { standingHomeCubeIdByCitizenId: homeMap(cubes, citizens) } : {}),
  } as never);
}

if (homeMap) {
  ok('standing house mapped', homeMap([house], couple(house.id)).get(1) === house.id);
  ok('degraded second-slot house mapped', homeMap([house2], couple(house2.id)).get(2) === house2.id);
  ok('stale farm home unmapped', homeMap([farm], couple(farm.id)).size === 0);
  ok('foreign house unmapped', homeMap([foreignHouse], couple(foreignHouse.id)).size === 0);
  ok('hotel lodging is not a house', homeMap([hotel], couple(null, hotel.id)).size === 0);
  ok('stale home + hotel still no house', homeMap([farm, hotel], couple(farm.id, hotel.id)).size === 0);
}

// Control: a couple in a standing house still has a real birth and
// the newborn lives in that house.
{
  const r = grow([house], couple(house.id));
  const child = r.citizens.find((x) => x.parentIds !== null);
  ok('standing-house couple: birth', r.birthsCount === 1 && r.arrivalsCount === 0,
    `births ${r.birthsCount} arr ${r.arrivalsCount}`);
  ok('newborn home is the standing house', child?.homeCubeId === house.id, String(child?.homeCubeId));
}
// Degraded second-slot house: residents keep their home, birth too.
{
  const r = grow([house2], couple(house2.id));
  ok('degraded second-slot house couple: birth', r.birthsCount === 1, `births ${r.birthsCount}`);
}
// Defect: stale farm home record — roofless couple, growth is an
// arrival, never a birth into a fake home.
{
  const r = grow([farm], couple(farm.id));
  ok('stale farm home couple: no birth', r.birthsCount === 0 && r.arrivalsCount === 1,
    `births ${r.birthsCount} arr ${r.arrivalsCount}`);
}
// Defect: foreign house record — same.
{
  const r = grow([foreignHouse], couple(foreignHouse.id));
  ok('foreign house couple: no birth', r.birthsCount === 0 && r.arrivalsCount === 1,
    `births ${r.birthsCount} arr ${r.arrivalsCount}`);
}
// Hotel-lodged couple with a stale home record: shelter, not a
// house — no housed-couple birth (unchanged law, now also when a
// stale record rides along).
{
  const r = grow([farm, hotel], couple(farm.id, hotel.id));
  ok('hotel couple with stale record: no birth', r.birthsCount === 0 && r.arrivalsCount === 1,
    `births ${r.birthsCount} arr ${r.arrivalsCount}`);
}

// Real callers wire the standing-home map (no raw-record birth in
// live play): every reconcile call site that passes house units
// also passes the map.
for (const f of ['gameState.ts', 'monthlyProcessor.ts', 'save.ts', 'visas.ts']) {
  const src = readFileSync(new URL(`../src/game/${f}`, import.meta.url), 'utf8');
  const units = (src.match(/houseUnitsByCube: countHouseUnitsByCube/g) ?? []).length;
  const maps = (src.match(/standingHomeCubeIdByCitizenId: standingHomeCubeIdByCitizenId\(/g) ?? []).length;
  ok(`${f} wires standing-home map at every reconcile`, units > 0 && maps === units, `${maps}/${units}`);
}

console.log(fails ? `${fails} FAIL` : 'v3729 ok');
process.exit(fails ? 1 : 0);
