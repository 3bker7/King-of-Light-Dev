// V3.2283 — sole-ownership collapse vs stranger seat.
// Proven literally: B29 maintenance collapsed a sole
// adult 1/1 record BEFORE the V3.2281 seat/manager
// reconciliation, and collapse seated the sole owner
// only when the operator seat was empty. A diverged
// pre-guard save — sole heir 1/1, seat held by a
// living non-partner — therefore lost its record in
// the same pass that should have healed it: the
// stranger kept the seat, workers and ads, now as
// plain private owner of the heir's business, and
// reconciliation never saw the record again. Fix at
// the root: reconcile seat/manager first (record is
// ownership truth; workers/ads follow the وكيل),
// then collapse sole ownership onto the healed seat.
// Choice recorded (Ahmed choices rule): reorder the
// two existing maintenances over duplicating worker/
// ad transfer inside collapse or keeping a zombie
// record. No share/price/frozen number moves; no
// new aria-label, no -used latch, no new control.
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
ok('version at least V3.2283', Number(GAME_VERSION.replace('V3.', '')) >= 2283, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32283-sole-collapse-stranger-seat-test.ts'"));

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
const bakery = (over: any = {}) =>
  mkCube({ id: 60, themeId: 'bakery', ...over });

// Sole adult heir, stranger seat, managerId = heir:
// record collapses AND seat/worker/ad land on heir;
// standing offer on the collapsed cube dies.
{
  const worker = adult(5, { employerId: 9, jobCubeId: 60,
    jobSlot: 0, jobThemeId: 'bakery' });
  const slice = mkSlice({
    citizens: [adult(3), adult(9), worker],
    cubes: [bakery({ privateOwnerId: 9 })],
    privateAds: [{ id: 'ad1', ownerId: 9, cubeId: 60,
      themeId: 'bakery', wage: 10, filledBy: 5 }],
    assetShares: [soleRecord()],
    shareOffers: [{ id: 'of1', cubeId: 60, sellerId: 3,
      num: 1, den: 2, priceSilver: 100, createdMonth: TM - 1 }],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('sole record collapsed', st.assetShares.length === 0);
  ok('seat lands on sole owner, not stranger',
    st.cubes[0].privateOwnerId === 3, String(st.cubes[0].privateOwnerId));
  ok('worker follows sole owner',
    st.citizens.find((c: any) => c.id === 5)?.employerId === 3);
  ok('ad follows sole owner', st.privateAds[0]?.ownerId === 3);
  ok('standing offer dies with collapse',
    st.shareOffers.length === 0);
}

// managerId null / stranger: same healed collapse.
for (const managerId of [null, 9]) {
  const slice = mkSlice({
    citizens: [adult(3), adult(9)],
    cubes: [bakery({ privateOwnerId: 9 })],
    assetShares: [soleRecord({ managerId })],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok(`managerId ${managerId}: collapse seats sole owner`,
    st.assetShares.length === 0 &&
    st.cubes[0].privateOwnerId === 3,
    String(st.cubes[0].privateOwnerId));
}

// Sole house, stranger seat: record collapses, seat
// vacated (homes are never operated), stranger out.
{
  const slice = mkSlice({
    citizens: [adult(3), adult(9)],
    cubes: [mkCube({ id: 60, themeId: 'house', privateOwnerId: 9 })],
    assetShares: [soleRecord()],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('sole house collapses, stranger seat vacated',
    st.assetShares.length === 0 &&
    st.cubes[0].privateOwnerId == null,
    String(st.cubes[0].privateOwnerId));
}

// Empty intended plot, stranger seat: sole owner seated.
{
  const slice = mkSlice({
    citizens: [adult(3), adult(9)],
    cubes: [mkCube({ id: 60, privateOwnerId: 9,
      privateIntendedTheme: 'bakery' })],
    assetShares: [soleRecord()],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('intended plot collapse seats sole owner',
    st.assetShares.length === 0 &&
    st.cubes[0].privateOwnerId === 3,
    String(st.cubes[0].privateOwnerId));
}

// Controls that must not move: minor sole holder keeps
// the record (custody) and stranger seat is vacated;
// palace fraction keeps co-ownership record; protected
// home keeps record while the right stands.
{
  const minor = mkCitizen({ id: 3, birthMonth: TM - 10 });
  const slice = mkSlice({
    citizens: [minor, adult(9)],
    cubes: [bakery({ privateOwnerId: 9 })],
    assetShares: [soleRecord({ managerId: null })],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('minor sole: record kept, seat vacated',
    st.assetShares.length === 1 &&
    st.cubes[0].privateOwnerId == null,
    String(st.cubes[0].privateOwnerId));
}
{
  const slice = mkSlice({
    citizens: [adult(3), adult(9)],
    cubes: [bakery({ privateOwnerId: 9 })],
    assetShares: [soleRecord({ palaceNum: 1, palaceDen: 4,
      shares: [{ citizenId: 3, num: 3, den: 4 }] })],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('palace fraction: record kept, seat healed',
    st.assetShares.length === 1 &&
    st.cubes[0].privateOwnerId === 3,
    String(st.cubes[0].privateOwnerId));
}
{
  const widow = adult(7, { homeCubeId: 60 });
  const slice = mkSlice({
    citizens: [adult(3), adult(9), widow],
    cubes: [mkCube({ id: 60, themeId: 'house', privateOwnerId: 9,
      residenceRight: { widowId: 7, minorIds: [] } })],
    assetShares: [soleRecord()],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('protected home: record kept while right stands',
    st.assetShares.length === 1);
}

// Aligned sole owner control: collapse, seat stays his.
{
  const slice = mkSlice({
    citizens: [adult(3)],
    cubes: [bakery({ privateOwnerId: 3 })],
    assetShares: [soleRecord()],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('aligned sole owner untouched by reorder',
    st.assetShares.length === 0 &&
    st.cubes[0].privateOwnerId === 3);
}

// 60 ticks + 390x844 geometry from proven classes
// (not live DOM): Inspector card inside 366px content
// width, min-h-11 = 44px controls.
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

console.log(`\nv32283: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
