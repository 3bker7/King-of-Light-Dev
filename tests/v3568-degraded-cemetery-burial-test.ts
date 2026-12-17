// V3.568: a degraded (maintenance-stopped) cemetery still
// received new burials in the inheritance pass, and the advisor
// counted its 30 slots as standing space, silencing the
// unburied warning — although a stopped building serves no one
// (same class as V3.552-V3.567). Existing graves stay buried;
// new burials and advisor space read standing plots only.
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { runInheritancePass, type InheritanceStateSlice } from '../src/game/inheritance';
import * as advisor from '../src/game/advisor';
import { sumCitizenWealth } from '../src/game/citizens';
import type { Cube, DeceasedRecord } from '../src/game/types';
let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.568', parseFloat(GAME_VERSION.slice(1)) >= 3.568, GAME_VERSION);

const fresh = createFreshGameState(21);
const cubeTemplate = fresh.cubes[0];
const TM = 200;
const mkCube = (over: Partial<Cube>): Cube => ({
  ...cubeTemplate, themeId: null, secondThemeId: null,
  privateOwnerId: null, privateIntendedTheme: null,
  collateralLoanId: null, residenceRight: null, ...over,
});
const mkRecord = (over: Partial<DeceasedRecord>): DeceasedRecord => ({
  citizenId: 1, name: 'متوفى', gender: 'm', birthMonth: 100,
  deathMonth: TM, ageAtDeath: 100, cause: 'old_age',
  lastJobThemeId: null, homeCubeId: null, spouseId: null,
  parentIds: [], childrenCount: 0, monthsWorked: 0,
  estateAmount: 0, wasMarried: false, estateOutfits: [], ...over,
}) as DeceasedRecord;

function bury(degraded: boolean) {
  const deaths = [mkRecord({ citizenId: 100 })];
  const slice: InheritanceStateSlice = {
    citizens: [], cubes: [mkCube({ id: 95, themeId: 'cemetery', owner: 'player', degraded })],
    privateAds: [], gold: 0, citizenWealth: sumCitizenWealth([]),
    palaceOfPeople: { gold: 5000, heldEstates: 0 },
    peoplesBank: { gold: 0, portfolio: {}, totalTrades: 0, lastTradeMonth: null, lastTradeAr: null },
    ledger: [], day: 1, eternalRecord: deaths, estates: [],
    cemetery: { graves: [] }, inheritanceTrusts: {}, inheritanceTrustsSilver: {},
    assetShares: [], shareOffers: [],
  };
  return runInheritancePass(slice, deaths, TM, () => 0.999);
}

const stopped = bury(true);
ok('degraded cemetery receives no new burial',
  stopped.state.cemetery.graves.length === 1 &&
  stopped.state.cemetery.graves[0].cubeId === null && stopped.unburied === 1,
  JSON.stringify(stopped.state.cemetery.graves));
const standing = bury(false);
ok('standing cemetery still buries',
  standing.state.cemetery.graves[0]?.cubeId === 95 && standing.unburied === 0,
  JSON.stringify(standing.state.cemetery.graves));

const lacks = (advisor as Record<string, unknown>).cemeteryLacksSpace as
  | ((cubes: unknown, graves: unknown) => boolean) | undefined;
ok('cemeteryLacksSpace exported', typeof lacks === 'function');
if (lacks) {
  const degradedPlot = mkCube({ id: 95, themeId: 'cemetery', owner: 'player', degraded: true });
  const standingPlot = mkCube({ id: 96, themeId: 'cemetery', owner: 'player', degraded: false });
  const queued = [{ cubeId: null }];
  ok('advisor: degraded-only cemetery lacks standing space', lacks([degradedPlot], queued) === true);
  ok('advisor: standing cemetery has space', lacks([standingPlot], queued) === false);
  // 30 already buried in the stopped plot + 1 queued + empty standing
  // plot: standing space exists, no false expansion warning.
  const buriedStopped = Array.from({ length: 30 }, () => ({ cubeId: 95 }));
  ok('advisor: buried in stopped plot does not fake fullness',
    lacks([degradedPlot, standingPlot], [...buriedStopped, ...queued]) === false);
}
console.log(fails ? `${fails} FAIL` : 'v3568 ok');
process.exit(fails ? 1 : 0);
