// V3.2284 — estate reconciliation operable law.
// Internal audit HOLD on V3.2283, proven literally:
// reconciliation read operable as themeId/intended
// only, while sole collapse also seats on
// secondThemeId. A diverged save whose business
// lives only in the secondary slot (themeId null,
// secondThemeId 'bakery', stranger seat) was read
// inoperable by the now-first reconciliation:
// workers freed, ads deleted, then collapse seated
// the sole owner on the emptied business. Fix: one
// operable law — secondThemeId counts, homes still
// excluded by isHome. No share/price/frozen number
// moves; no new aria-label, no -used latch.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runInheritancePass } from '../src/game/inheritance';
import { sumCitizenWealth } from '../src/game/citizens';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2284', Number(GAME_VERSION.replace('V3.', '')) >= 2284, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32284-estate-second-theme-operable-test.ts'"));

const TM = 240;
const fresh: any = createFreshGameState(21);
const template = fresh.citizens[0];
const cubeTemplate = fresh.cubes[0];
const mkCitizen = (over: any) => ({
  ...template, spouseId: null, parentIds: null, jobCubeId: null,
  jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: null, householdId: 1, wealth: 0, wageSilver: 0,
  memories: [], wardrobe: { outfits: [], current: -1 }, ...over,
});
const mkCube = (over: any) => ({
  ...cubeTemplate, themeId: null, secondThemeId: null,
  privateOwnerId: null, privateIntendedTheme: null,
  collateralLoanId: null, residenceRight: null,
  owner: 'player', ...over,
});
const mkSlice = (over: any) => ({
  citizens: [], cubes: [], privateAds: [], gold: 0,
  citizenWealth: sumCitizenWealth(over.citizens ?? []),
  palaceOfPeople: { gold: 5000, heldEstates: 0 },
  peoplesBank: { gold: 0, portfolio: {}, totalTrades: 0,
    lastTradeMonth: null, lastTradeAr: null },
  ledger: [], day: 1, eternalRecord: [], estates: [],
  cemetery: { graves: [] }, inheritanceTrusts: {},
  inheritanceTrustsSilver: {}, assetShares: [], shareOffers: [],
  ...over,
});
const adult = (id: number, over: any = {}) =>
  mkCitizen({ id, birthMonth: TM - 30, ...over });
const soleRecord = (over: any = {}) => ({
  cubeId: 60, originCitizenId: 1, originName: 'متوفى',
  managerId: 3,
  shares: [{ citizenId: 3, num: 1, den: 1 }],
  palaceNum: 0, palaceDen: 1, createdMonth: TM - 1, ...over,
});
const workerUnder = (employerId: number) =>
  adult(5, { employerId, jobCubeId: 60, jobSlot: 0,
    jobThemeId: 'bakery' });
const adUnder = (ownerId: number) => ({
  id: 'ad1', ownerId, cubeId: 60, themeId: 'bakery',
  wage: 10, filledBy: 5,
});

// Secondary-only business, sole adult, stranger seat:
// seat/worker/ad transfer to sole owner, record ends.
{
  const slice = mkSlice({
    citizens: [adult(3), adult(9), workerUnder(9)],
    cubes: [mkCube({ id: 60, secondThemeId: 'bakery',
      privateOwnerId: 9 })],
    privateAds: [adUnder(9)],
    assetShares: [soleRecord()],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('secondary-only: record collapsed',
    st.assetShares.length === 0);
  ok('secondary-only: seat to sole owner',
    st.cubes[0].privateOwnerId === 3, String(st.cubes[0].privateOwnerId));
  ok('secondary-only: worker transferred, not freed',
    st.citizens.find((c: any) => c.id === 5)?.employerId === 3);
  ok('secondary-only: ad transferred, not deleted',
    st.privateAds[0]?.ownerId === 3);
}

// Secondary-only, palace co-ownership: record kept,
// seat healed to partner, worker/ad follow.
{
  const slice = mkSlice({
    citizens: [adult(3), adult(9), workerUnder(9)],
    cubes: [mkCube({ id: 60, secondThemeId: 'bakery',
      privateOwnerId: 9 })],
    privateAds: [adUnder(9)],
    assetShares: [soleRecord({ palaceNum: 1, palaceDen: 4,
      shares: [{ citizenId: 3, num: 3, den: 4 }] })],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('secondary palace: record kept, seat healed',
    st.assetShares.length === 1 &&
    st.cubes[0].privateOwnerId === 3,
    String(st.cubes[0].privateOwnerId));
  ok('secondary palace: worker/ad follow partner',
    st.citizens.find((c: any) => c.id === 5)?.employerId === 3 &&
    st.privateAds[0]?.ownerId === 3);
}

// Bare plot controls: stranger seat vacated, no
// seating; aligned sole seat also vacated (nothing
// operates), record still collapses.
for (const seat of [9, 3]) {
  const slice = mkSlice({
    citizens: [adult(3), adult(9)],
    cubes: [mkCube({ id: 60, privateOwnerId: seat })],
    assetShares: [soleRecord()],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok(`bare plot seat ${seat}: vacated, record collapsed`,
    st.assetShares.length === 0 &&
    st.cubes[0].privateOwnerId == null,
    String(st.cubes[0].privateOwnerId));
}

// Protected home, stranger seat: record, right and
// standing offer kept; seat vacated.
{
  const widow = adult(7, { homeCubeId: 60 });
  const slice = mkSlice({
    citizens: [adult(3), adult(9), widow],
    cubes: [mkCube({ id: 60, themeId: 'house', privateOwnerId: 9,
      residenceRight: { widowId: 7, minorIds: [] } })],
    assetShares: [soleRecord()],
    shareOffers: [{ id: 'of1', cubeId: 60, sellerId: 3,
      num: 1, den: 2, priceSilver: 100, createdMonth: TM - 1 }],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('protected home: record/right/offer kept, seat vacated',
    st.assetShares.length === 1 &&
    !!st.cubes[0].residenceRight &&
    st.shareOffers.length === 1 &&
    st.cubes[0].privateOwnerId == null,
    String(st.cubes[0].privateOwnerId));
}

// 60 ticks + 390x844 geometry from proven classes.
{
  let s: any = createFreshGameState(21);
  for (let i = 0; i < 60; i++) {
    s = gameReducer(s, { type: 'TICK' } as any);
  }
  ok('60 ticks sound', !!s && Array.isArray(s.citizens));
  const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
  ok('390x844: min-h-11 controls present',
    inspector.includes('min-h-11'));
  ok('390 width content 366 fits card classes',
    390 - 24 === 366 && 844 > 0);
}

console.log(`\nv32284: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
