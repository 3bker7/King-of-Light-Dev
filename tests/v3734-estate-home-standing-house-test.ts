// V3.734: the estate pass read the deceased's raw homeCubeId as
// "the family home" — a stale home record on a farm/foreign plot
// (roofless by V3.704 law, e.g. a hotel tenant V3.722 lodged)
// created family-home asset shares and a protected residence
// right on that plot, and vacated its private operator seat with
// no manager succession. The family home is a standing house
// only (either slot, player land; degraded keeps residents).
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  runInheritancePass,
  type InheritanceStateSlice,
} from '../src/game/inheritance';
import { sumCitizenWealth } from '../src/game/citizens';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, DeceasedRecord, ThemeId } from '../src/game/types';

let fails = 0;
const ok = (n: string, c: boolean, d = '') => { if (!c) { fails++; console.log('FAIL', n, d); } };
ok('version >=V3.734', parseFloat(GAME_VERSION.slice(1)) >= 3.734, GAME_VERSION);

const TM = 200;
const fresh = createFreshGameState(21);
const template = fresh.citizens[0];
const cubeTemplate = fresh.cubes[0];

const mkCitizen = (over: Partial<Citizen>): Citizen => ({
  ...template, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, hotelCubeId: null, householdId: 7, wealth: 0,
  wageSilver: 0, memories: [], wardrobe: { outfits: [], current: -1 },
  ...over,
});
const mkCube = (over: Partial<Cube>): Cube => ({
  ...cubeTemplate, themeId: null, secondThemeId: null,
  privateOwnerId: null, privateIntendedTheme: null,
  collateralLoanId: null, residenceRight: null, degraded: false,
  ...over,
});
const mkRecord = (over: Partial<DeceasedRecord>): DeceasedRecord =>
  ({
    citizenId: 1, name: 'متوفى', gender: 'm', birthMonth: 100,
    deathMonth: TM, ageAtDeath: 100, cause: 'old_age',
    lastJobThemeId: null, homeCubeId: null, spouseId: null,
    parentIds: [], childrenCount: 0, monthsWorked: 0,
    estateAmount: 0, wasMarried: false, estateOutfits: [],
    ...over,
  }) as DeceasedRecord;

function settle(homeTheme: ThemeId | null, owner: string, second = false, degraded = false) {
  const widow = mkCitizen({ id: 2, gender: 'f', birthMonth: 160, homeCubeId: 50 });
  const son = mkCitizen({ id: 3, gender: 'm', birthMonth: 170, parentIds: [1, 2], homeCubeId: 50 });
  const daughter = mkCitizen({ id: 4, gender: 'f', birthMonth: TM - 10, parentIds: [1, 2], homeCubeId: 50 });
  const citizens = [widow, son, daughter];
  const cubes = [mkCube({
    id: 50, owner: owner as Cube['owner'], degraded,
    themeId: second ? null : homeTheme,
    secondThemeId: second ? homeTheme : null,
    // the deceased privately operated the plot his stale record names
    privateOwnerId: 1,
  })];
  const record = mkRecord({ citizenId: 1, spouseId: 2, homeCubeId: 50, estateAmount: 100 });
  const slice: InheritanceStateSlice = {
    citizens, cubes, privateAds: [], gold: 0,
    citizenWealth: sumCitizenWealth(citizens),
    palaceOfPeople: { gold: 5000, heldEstates: 100 },
    peoplesBank: { gold: 0, portfolio: {}, totalTrades: 0, lastTradeMonth: null, lastTradeAr: null },
    ledger: [], day: 1, eternalRecord: [record], estates: [],
    cemetery: { graves: [] }, inheritanceTrusts: {},
    inheritanceTrustsSilver: {}, assetShares: [], shareOffers: [],
  };
  const st = runInheritancePass(slice, [record], TM, () => 0.999).state;
  const cube = st.cubes.find((c) => c.id === 50)!;
  return {
    shares: st.assetShares.filter((r) => r.cubeId === 50),
    residenceRight: cube.residenceRight,
    privateOwnerId: cube.privateOwnerId,
  };
}

// Stale record on a farm: no family-home shares, no residence
// right; the farm is an ordinary operated plot — manager
// succession seats an heir instead of vacating the seat.
const farm = settle('farm', 'player');
ok('stale farm home: exactly the operated-plot record, manager seated',
  farm.shares.length === 1 && farm.shares[0].managerId !== null,
  JSON.stringify(farm.shares.map((s) => s.managerId)));
ok('stale farm home: no residence right on a farm',
  farm.residenceRight === null, JSON.stringify(farm.residenceRight));
ok('stale farm home: operator seat passes to manager, not vacated',
  farm.privateOwnerId !== null && farm.privateOwnerId !== 1,
  String(farm.privateOwnerId));

// Foreign house: not our family home either.
const foreign = settle('house', 'neighbor');
ok('foreign house: no family-home shares', foreign.shares.length === 0,
  JSON.stringify(foreign.shares.length));
ok('foreign house: no residence right', foreign.residenceRight === null);

// Controls: standing house (either slot, degraded keeps
// residents) is still the family home — shares with no manager,
// residence right for widow + minor, operator seat vacated.
for (const [name, r] of [
  ['standing house', settle('house', 'player')],
  ['second-slot house', settle('house', 'player', true)],
  ['degraded house', settle('house', 'player', false, true)],
] as const) {
  ok(`${name}: family-home shares, no manager`,
    r.shares.length === 1 && r.shares[0].managerId === null,
    JSON.stringify(r.shares.map((s) => s.managerId)));
  ok(`${name}: residence right widow+minor`,
    r.residenceRight?.widowId === 2 &&
    JSON.stringify(r.residenceRight?.minorIds) === '[4]',
    JSON.stringify(r.residenceRight));
  ok(`${name}: home operator seat vacated`, r.privateOwnerId === null,
    String(r.privateOwnerId));
}

const src = readFileSync(new URL('../src/game/inheritance.ts', import.meta.url), 'utf8');
ok('estate home reads standing house', src.includes('standingEstateHomeCube'));

if (fails) { console.log(`${fails} FAIL`); process.exit(1); }
console.log('v3734 estate home standing house OK');
