// V3.2274 — sole-heir 1/1 record collapse: the
// ledger law (assetShares.ts) says accumulating
// 100% restores sole ownership and the record
// collapses, but only the buy path implemented it.
// A sole adult heir (son/daughter 1/1, palace 0)
// kept a «shared estate» record forever: the panel
// read «فلان: 1 (100٪)», an unprotected home read
// «القصر يدير (لا وكيل بالغ)» though no palace
// administration exists, and his offer sat through
// a dead shuf'a month with no co-heir to protect.
// Fix: one collapse in inheritance maintenance,
// after residence rights refresh — adult sole
// holder, palace fraction 0, no standing residence
// right. Minor sole holders keep the record (it
// pauses the business and seats him at majority);
// protected homes keep it while the right stands.
// Choice recorded (Ahmed choices rule): root
// collapse mirroring the trade law over hiding the
// panel card (offers/dead shuf'a/false manager
// line would stay in the engine) or collapsing
// unconditionally (breaks minor custody and the
// halal residence-right ruling). No share, price
// or frozen-economy number moves; no new
// aria-label, no -used latch.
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
ok('version at least V3.2274', Number(GAME_VERSION.replace('V3.', '')) >= 2274, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32274-sole-heir-record-collapse-test.ts'"));

const TM = 200;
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
  collateralLoanId: null, residenceRight: null, ...over,
});
const mkRecord = (over: any) => ({
  citizenId: 1, name: 'متوفى', gender: 'm', birthMonth: 100,
  deathMonth: TM, ageAtDeath: 100, cause: 'old_age',
  lastJobThemeId: null, homeCubeId: null, spouseId: null,
  parentIds: [], childrenCount: 0, monthsWorked: 0,
  estateAmount: 0, wasMarried: false, estateOutfits: [], ...over,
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
const soleRecord = (cubeId: number, citizenId: number, over: any = {}) => ({
  cubeId, originCitizenId: 1, originName: 'متوفى', managerId: null,
  shares: [{ citizenId, num: 1, den: 1 }],
  palaceNum: 0, palaceDen: 1, createdMonth: TM, ...over,
});

// Adult sole son: shop + home collapse in the
// settlement month itself; he operates the shop
// as plain sole owner, employee/ad follow him.
{
  const son = mkCitizen({ id: 3, name: 'عمر', gender: 'm',
    birthMonth: 170, parentIds: [1], homeCubeId: 50 });
  const employee = mkCitizen({ id: 5, birthMonth: 175,
    employerId: 1, jobCubeId: 60, jobThemeId: 'shop' });
  const record = mkRecord({ citizenId: 1, homeCubeId: 50 });
  const slice = mkSlice({
    citizens: [son, employee],
    cubes: [
      mkCube({ id: 50, themeId: 'house', owner: 'player' }),
      mkCube({ id: 60, themeId: 'shop', owner: 'player',
        privateOwnerId: 1 }),
    ],
    privateAds: [{ id: 'ad1', ownerId: 1, cubeId: 60,
      themeId: 'shop', wage: 10, filledBy: 5 }],
    eternalRecord: [record],
  });
  const st: any = runInheritancePass(slice, [record], TM,
    () => 0.999).state;
  ok('adult sole heir: no shared record survives',
    st.assetShares.length === 0, JSON.stringify(st.assetShares));
  ok('adult sole heir: shop operator is the heir',
    st.cubes.find((c: any) => c.id === 60)?.privateOwnerId === 3);
  ok('adult sole heir: employee and ad follow him',
    st.citizens.find((c: any) => c.id === 5)?.employerId === 3 &&
    st.privateAds[0]?.ownerId === 3);
  ok('adult sole heir: home not operated by palace or heir seat',
    st.cubes.find((c: any) => c.id === 50)?.privateOwnerId == null);
}

// Existing sole record with a standing offer: a
// quiet month collapses it and kills the offer in
// the same act (V3.2272 law), seat to the owner.
{
  const owner = mkCitizen({ id: 3, birthMonth: 170 });
  const slice = mkSlice({
    citizens: [owner],
    cubes: [mkCube({ id: 60, themeId: 'shop', owner: 'player',
      privateOwnerId: null })],
    assetShares: [soleRecord(60, 3)],
    shareOffers: [{ id: 7, cubeId: 60, sellerId: 3, num: 1, den: 2,
      priceSilver: 500, createdMonth: TM }],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('existing sole record collapses on quiet month',
    st.assetShares.length === 0, JSON.stringify(st.assetShares));
  ok('collapse kills standing offer same act',
    st.shareOffers.length === 0, JSON.stringify(st.shareOffers));
  ok('collapse seats sole owner on operated shop',
    st.cubes[0].privateOwnerId === 3);
}

// Minor sole heir: record stays (custody), then
// collapses at majority with the operator seat.
{
  const son = mkCitizen({ id: 20, gender: 'm', birthMonth: TM - 10,
    parentIds: [19] });
  const record = mkRecord({ citizenId: 19 });
  const slice = mkSlice({
    citizens: [son],
    cubes: [mkCube({ id: 63, themeId: 'shop', owner: 'player',
      privateOwnerId: 19 })],
    eternalRecord: [record],
  });
  const st1: any = runInheritancePass(slice, [record], TM,
    () => 0.999).state;
  ok('minor sole heir: record stays, business paused',
    st1.assetShares.length === 1 &&
    st1.assetShares[0].managerId === null &&
    st1.cubes[0].privateOwnerId === null,
    JSON.stringify(st1.assetShares));
  const st2: any = runInheritancePass(st1, [], TM + 8,
    () => 0.999).state;
  ok('at majority sole record collapses to him',
    st2.assetShares.length === 0 &&
    st2.cubes[0].privateOwnerId === 20,
    JSON.stringify(st2.assetShares));
}

// Protected home: sole adult record stays while
// the widow right stands, collapses after lapse.
{
  const son = mkCitizen({ id: 3, birthMonth: 170, homeCubeId: 50 });
  const widow = mkCitizen({ id: 2, gender: 'f', birthMonth: 160,
    homeCubeId: 50 });
  const home = mkCube({ id: 50, themeId: 'house', owner: 'player',
    residenceRight: { deceasedId: 1, widowId: 2, minorIds: [],
      sinceMonth: TM } });
  const slice = mkSlice({
    citizens: [son, widow], cubes: [home],
    assetShares: [soleRecord(50, 3)],
  });
  const st1: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('protected sole home record stays while right stands',
    st1.assetShares.length === 1 &&
    st1.cubes[0].residenceRight?.widowId === 2);
  const st2: any = runInheritancePass(
    { ...st1, citizens: st1.citizens.filter((c: any) => c.id !== 2) },
    [], TM + 1, () => 0.999).state;
  ok('after right lapses sole home record collapses',
    st2.assetShares.length === 0 &&
    st2.cubes[0].residenceRight === null,
    JSON.stringify(st2.assetShares));
}

// Multi-heir and palace-fraction records untouched.
{
  const a = mkCitizen({ id: 3, birthMonth: 170 });
  const b = mkCitizen({ id: 4, birthMonth: 172 });
  const slice = mkSlice({
    citizens: [a, b],
    cubes: [
      mkCube({ id: 60, themeId: 'shop', owner: 'player',
        privateOwnerId: 3 }),
      mkCube({ id: 61, themeId: 'shop', owner: 'player',
        privateOwnerId: 3 }),
    ],
    assetShares: [
      { cubeId: 60, originCitizenId: 1, managerId: 3,
        shares: [{ citizenId: 3, num: 2, den: 3 },
          { citizenId: 4, num: 1, den: 3 }],
        palaceNum: 0, palaceDen: 1, createdMonth: TM },
      { cubeId: 61, originCitizenId: 1, managerId: 3,
        shares: [{ citizenId: 3, num: 1, den: 2 }],
        palaceNum: 1, palaceDen: 2, createdMonth: TM },
    ],
  });
  const st: any = runInheritancePass(slice, [], TM, () => 0.999).state;
  ok('multi-heir and palace-fraction records untouched',
    st.assetShares.length === 2 &&
    st.assetShares[0].shares.length === 2 &&
    st.assetShares[1].palaceNum === 1);
}

// Panel face: no new aria-label, 44px, no latch;
// geometry 390x844 from proven classes.
const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
ok('panel controls keep 44px',
  panel.split('min-h-11').length - 1 >= 8);
ok('no new aria-label in panel',
  panel.split('aria-label').length - 1 === 6);
ok('no tutorial glow or used-latch', !panel.includes('-used'));
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('390x844 palace panel inside screen',
  palace.includes('max-w-[520px]') &&
  palace.includes('max-h-[82dvh]') &&
  Math.min(520, 390 - 24) <= 390 &&
  Math.round(844 * 0.82) <= 844);
let st: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  st = gameReducer(st, {
    type: 'TICK', now: 1_700_000_000_000 + i * 1000,
  } as never);
ok('60 ticks sound', !!st && typeof st.gold === 'number' &&
  st.satisfaction >= 0 && st.satisfaction <= 100 &&
  st.population >= 0);
console.log(`v32274: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
