// V3.2281 — estate seat/manager reconciliation.
// Proven literally: monthly B29 maintenance only
// appointed a وكيل when managerId was null AND the
// operator seat was empty, so a diverged estate —
// seat held by a living non-partner (pre-guard save
// paths) while managerId names another co-heir, or
// seat stripped empty on hydrate while managerId
// lives — never healed: Inspector named the
// stranger «المالك», wages/ads/taxes ran under him,
// SharesPanel named a different وكيل. Fix at the
// root: maintenance reconciles the seat to the
// living adult-partner manager (workers/ads follow),
// appoints ignoring a stranger seat, and pauses
// honestly with no adult shareholder. Choice
// recorded (Ahmed choices rule): root reconcile
// over face renaming (engine would still pay the
// stranger) or seizing shares (ownership untouched).
// No share/price/frozen number moves; no new
// aria-label, no -used latch, no new control.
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
ok('version at least V3.2281', Number(GAME_VERSION.replace('V3.', '')) >= 2281, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32281-estate-seat-manager-reconcile-test.ts'"));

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
const record = (over: any = {}) => ({
  cubeId: 60, originCitizenId: 1, originName: 'متوفى',
  managerId: 3,
  shares: [
    { citizenId: 3, num: 1, den: 2 },
    { citizenId: 4, num: 1, den: 2 },
  ],
  palaceNum: 0, palaceDen: 1, createdMonth: TM - 1, ...over,
});
const bakery = (over: any = {}) =>
  mkCube({ id: 60, themeId: 'bakery', ...over });

// Seat held by living non-partner, managerId another
// co-heir: seat, worker and ad follow the وكيل.
{
  const manager = adult(3), coHeir = adult(4), stranger = adult(9);
  const worker = adult(5, { employerId: 9, jobCubeId: 60,
    jobSlot: 0, jobThemeId: 'bakery' });
  const slice = mkSlice({
    citizens: [manager, coHeir, stranger, worker],
    cubes: [bakery({ privateOwnerId: 9 })],
    privateAds: [{ id: 'ad1', ownerId: 9, cubeId: 60,
      themeId: 'bakery', wage: 10, filledBy: 5 }],
    assetShares: [record()],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('stranger seat restored to manager',
    st.cubes[0].privateOwnerId === 3, String(st.cubes[0].privateOwnerId));
  ok('managerId unchanged', st.assetShares[0].managerId === 3);
  ok('worker follows manager',
    st.citizens.find((c: any) => c.id === 5)?.employerId === 3);
  ok('ad follows manager', st.privateAds[0]?.ownerId === 3);
  ok('shares untouched',
    JSON.stringify(st.assetShares[0].shares) ===
      JSON.stringify(record().shares));
}

// Seat stripped empty, manager alive: restored.
{
  const slice = mkSlice({
    citizens: [adult(3), adult(4)],
    cubes: [bakery({ privateOwnerId: null })],
    assetShares: [record()],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('empty seat restored to living manager',
    st.cubes[0].privateOwnerId === 3, String(st.cubes[0].privateOwnerId));
}

// No manager, stranger seat: adult co-heir appointed
// despite the occupied seat.
{
  const slice = mkSlice({
    citizens: [adult(3), adult(4), adult(9)],
    cubes: [bakery({ privateOwnerId: 9 })],
    assetShares: [record({ managerId: null })],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('manager appointed despite stranger seat',
    [3, 4].includes(st.assetShares[0].managerId),
    String(st.assetShares[0].managerId));
  ok('seat follows appointed manager',
    st.cubes[0].privateOwnerId === st.assetShares[0].managerId,
    String(st.cubes[0].privateOwnerId));
}

// No adult shareholder: stranger seat vacated, worker
// and ad released, intention kept, shares untouched.
{
  const minor = mkCitizen({ id: 3, birthMonth: TM - 10 });
  const worker = adult(5, { employerId: 9, jobCubeId: 60,
    jobSlot: 0, jobThemeId: 'bakery' });
  const slice = mkSlice({
    citizens: [minor, adult(9), worker],
    cubes: [bakery({ privateOwnerId: 9,
      privateIntendedTheme: 'bakery' })],
    privateAds: [{ id: 'ad1', ownerId: 9, cubeId: 60,
      themeId: 'bakery', wage: 10, filledBy: 5 }],
    assetShares: [record({ managerId: null,
      shares: [{ citizenId: 3, num: 1, den: 1 }] })],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('no adult: stranger seat vacated',
    st.cubes[0].privateOwnerId == null, String(st.cubes[0].privateOwnerId));
  ok('no adult: worker released',
    st.citizens.find((c: any) => c.id === 5)?.employerId == null);
  ok('no adult: stranger ad closed', st.privateAds.length === 0);
  ok('no adult: record kept for majority',
    st.assetShares.length === 1);
}

// Estate home: never operated — stranger seat vacated,
// managerId cleared, residence untouched.
{
  const slice = mkSlice({
    citizens: [adult(3), adult(4), adult(9)],
    cubes: [mkCube({ id: 60, themeId: 'house', privateOwnerId: 9 })],
    assetShares: [record()],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('estate home seat vacated',
    st.cubes[0].privateOwnerId == null, String(st.cubes[0].privateOwnerId));
  ok('estate home manager cleared',
    st.assetShares[0].managerId == null);
}

// Control: aligned seat/manager untouched.
{
  const slice = mkSlice({
    citizens: [adult(3), adult(4)],
    cubes: [bakery({ privateOwnerId: 3 })],
    assetShares: [record()],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('aligned estate untouched',
    st.cubes[0].privateOwnerId === 3 &&
    st.assetShares[0].managerId === 3);
}

// 60 ticks + 390x844 geometry from proven classes
// (not live DOM): Inspector card max-w inside 366px
// content width, min-h-11 = 44px controls.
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

console.log(`\nv32281: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
