// Noor Al-Shaab — Chain Step 3 (B29) harness: faraid inheritance,
// AssetShare ledger, shuf'a trading, protected residence right.
// Run: bun tests/inheritance-test.ts
//
// ENGINE AGE CONVENTION: ageYears(c, totalMonths) === totalMonths -
// birthMonth, and every age threshold applies to that number.
//
// Proves, against the REAL modules:
//  - A. The faraid battery (the board's gate): spouse+children,
//    العمريتان, awl 6->10, radd, kalala with maternal siblings,
//    hajb (son blocks son's children), no heir -> Bayt al-Mal,
//    spouse alone (no radd to a spouse), الأكدرية, المشتركة,
//    grandfather muqasama, daughters+father residue, son's-daughter
//    completion, grandmother radd, sister + nephew, paternal-sister
//    completion — every case exact rational fractions summing to 1.
//  - B. Pass settlements: silver-exact distribution (largest
//    remainder), minors' silver trusts, AssetShare vesting of plots
//    AND the home, manager (وكيل) succession, no liquidation,
//    residence right creation, world value conserved to the silver.
//  - C. Trading red list: shuf'a window, protected-home outsider
//    ban, exact spot payment, 100% accumulation -> sole ownership.
//  - D. Idempotency, no retroactive pre-11 settlement, trust fold,
//    forged-save sanitizers, graves capacity.
//  - E. 1,000 random kinships (engine conservation) + 200 random
//    pass settlements (world silver conservation, shares sum to 1).
//  - F. Anchor: fresh-kingdom satisfaction EXACTLY 85; a settled
//    state survives serialize -> hydrate with its faraid state.
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../src/game/gameState';
import {
  getCemeteryStats,
  runInheritancePass,
  sanitizeEstatesOnHydrate,
  sanitizeTrustsSilverOnHydrate,
  type InheritanceStateSlice,
} from '../src/game/inheritance';
import {
  computeFaraidShares,
  silverByLargestRemainder,
  frac,
  fAdd,
  FRAC_ZERO,
  type FaraidKinship,
} from '../src/game/faraid';
import {
  acceptShareOffer,
  createShareOffer,
  sharesSumToOne,
  shareOf,
  sanitizeAssetSharesOnHydrate,
  sanitizeResidenceRight,
  sanitizeShareOffersOnHydrate,
  type ShareTradingSlice,
} from '../src/game/assetShares';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { serializeGameState } from '../src/game/save';
import { sumCitizenWealth } from '../src/game/citizens';
import type {
  Citizen,
  Cube,
  DeceasedRecord,
  GameState,
  PrivateAd,
  WardrobeOutfit,
} from '../src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const TM = 200;
const fresh = createFreshGameState(21);
const template = fresh.citizens[0];
const cubeTemplate = fresh.cubes[0];

const mkCitizen = (over: Partial<Citizen>): Citizen => ({
  ...template,
  spouseId: null,
  parentIds: null,
  jobCubeId: null,
  jobSlot: null,
  jobThemeId: null,
  employerId: null,
  homeCubeId: null,
  householdId: 1,
  wealth: 0,
  wageSilver: 0,
  memories: [],
  wardrobe: { outfits: [], current: -1 },
  ...over,
});

const mkCube = (over: Partial<Cube>): Cube => ({
  ...cubeTemplate,
  themeId: null,
  secondThemeId: null,
  privateOwnerId: null,
  privateIntendedTheme: null,
  collateralLoanId: null,
  residenceRight: null,
  ...over,
});

const mkRecord = (over: Partial<DeceasedRecord>): DeceasedRecord =>
  ({
    citizenId: 1,
    name: 'متوفى',
    gender: 'm',
    birthMonth: 100,
    deathMonth: TM,
    ageAtDeath: 100,
    cause: 'old_age',
    lastJobThemeId: null,
    homeCubeId: null,
    spouseId: null,
    parentIds: [],
    childrenCount: 0,
    monthsWorked: 0,
    estateAmount: 0,
    wasMarried: false,
    estateOutfits: [],
    ...over,
  }) as DeceasedRecord;

const outfit = (wear: number): WardrobeOutfit => ({
  palette: 0,
  style: 0,
  band: 1,
  wear,
  boughtMonth: 190,
});

function mkSlice(over: Partial<InheritanceStateSlice>): InheritanceStateSlice {
  const citizens = over.citizens ?? [];
  return {
    citizens,
    cubes: [],
    privateAds: [],
    gold: 0,
    citizenWealth: sumCitizenWealth(citizens),
    palaceOfPeople: { gold: 5000, heldEstates: 0 },
    peoplesBank: {
      gold: 0,
      portfolio: {},
      totalTrades: 0,
      lastTradeMonth: null,
      lastTradeAr: null,
    },
    ledger: [],
    day: 1,
    eternalRecord: [],
    estates: [],
    cemetery: { graves: [] },
    inheritanceTrusts: {},
    inheritanceTrustsSilver: {},
    assetShares: [],
    shareOffers: [],
    ...over,
  };
}

/** World value in silver: treasury + citizen purses + palace purse.
 *  Trusts and held estates are earmarks INSIDE the palace purse —
 *  counted once, through it. */
function worldSilver(s: {
  gold: number;
  citizens: Citizen[];
  palaceOfPeople: { gold: number; silver?: number };
}): number {
  let total = s.gold * 100 + s.palaceOfPeople.gold * 100 + (s.palaceOfPeople.silver ?? 0);
  for (const c of s.citizens) total += c.wealth * 100 + (c.wageSilver ?? 0);
  return total;
}

function custodySilver(s: { palaceOfPeople: { heldEstates: number; silver?: number } }): number {
  return s.palaceOfPeople.heldEstates * 100 + (s.palaceOfPeople.silver ?? 0);
}

// ===========================================================================
// A. THE FARAID BATTERY (pure engine, exact fractions)
// ===========================================================================

const emptyKin = (): FaraidKinship => ({
  husbandId: null,
  wifeIds: [],
  sonIds: [],
  daughterIds: [],
  sonSonIds: [],
  sonDaughterIds: [],
  fatherId: null,
  motherId: null,
  grandfatherId: null,
  grandmothers: [],
  fullBrotherIds: [],
  fullSisterIds: [],
  paternalBrotherIds: [],
  paternalSisterIds: [],
  maternalBrotherIds: [],
  maternalSisterIds: [],
  fullNephewIds: [],
  paternalNephewIds: [],
  fullUncleIds: [],
  paternalUncleIds: [],
  fullUncleSonIds: [],
  paternalUncleSonIds: [],
});

function expectShares(
  label: string,
  kin: FaraidKinship,
  expected: Map<number, [number, number]>,
  expectedBayt: [number, number] = [0, 1]
) {
  const res = computeFaraidShares(kin);
  let sum = FRAC_ZERO;
  for (const s of res.shares) sum = fAdd(sum, frac(s.num, s.den));
  sum = fAdd(sum, res.baytAlMal);
  check(`A/${label}: fractions + bayt sum to exactly 1`, sum.n === 1 && sum.d === 1,
    `got ${sum.n}/${sum.d}`);
  check(`A/${label}: bayt al-mal ${expectedBayt[0]}/${expectedBayt[1]}`,
    res.baytAlMal.n === expectedBayt[0] && res.baytAlMal.d === expectedBayt[1],
    `got ${res.baytAlMal.n}/${res.baytAlMal.d}`);
  for (const [id, [n, d]] of expected) {
    const got = res.shares.find((s) => s.id === id);
    check(`A/${label}: heir ${id} = ${n}/${d}`,
      !!got && got.num === n && got.den === d,
      `got ${got ? `${got.num}/${got.den}` : 'nothing'}`);
  }
  const extra = res.shares.filter((s) => !expected.has(s.id));
  check(`A/${label}: no unexpected heirs`, extra.length === 0,
    extra.map((s) => `${s.id}:${s.num}/${s.den}`).join(','));
  return res;
}

// A1: husband + son + daughter — husband 1/4, residue 3/4 by 2:1.
{
  const kin = emptyKin();
  kin.husbandId = 2; kin.sonIds = [3]; kin.daughterIds = [4];
  expectShares('زوج وابن وابنة', kin, new Map([[2, [1, 4]], [3, [1, 2]], [4, [1, 4]]]));
}
// A2: العمريتان (wife) — wife 1/4, mother 1/3 of remainder = 1/4, father 1/2.
{
  const kin = emptyKin();
  kin.wifeIds = [2]; kin.motherId = 5; kin.fatherId = 6;
  expectShares('العمرية بالزوجة', kin, new Map([[2, [1, 4]], [5, [1, 4]], [6, [1, 2]]]));
}
// A3: العمريتان (husband) — husband 1/2, mother 1/3 of remainder = 1/6, father 1/3.
{
  const kin = emptyKin();
  kin.husbandId = 2; kin.motherId = 5; kin.fatherId = 6;
  expectShares('العمرية بالزوج', kin, new Map([[2, [1, 2]], [5, [1, 6]], [6, [1, 3]]]));
}
// A4: awl 6 -> 10 — husband 3/10, two full sisters 2/10 each,
// mother 1/10, two maternal siblings 1/10 each.
{
  const kin = emptyKin();
  kin.husbandId = 2; kin.motherId = 5;
  kin.fullSisterIds = [7, 8]; kin.maternalBrotherIds = [9]; kin.maternalSisterIds = [10];
  const res = expectShares('عول ٦ إلى ١٠', kin, new Map([
    [2, [3, 10]], [7, [1, 5]], [8, [1, 5]], [5, [1, 10]], [9, [1, 10]], [10, [1, 10]],
  ]));
  check('A/عول: awlApplied flagged', res.awlApplied === true);
}
// A5: radd — daughter + mother: 3/4 and 1/4.
{
  const kin = emptyKin();
  kin.daughterIds = [4]; kin.motherId = 5;
  const res = expectShares('رد: ابنة وأم', kin, new Map([[4, [3, 4]], [5, [1, 4]]]));
  check('A/رد: raddApplied flagged', res.raddApplied === true);
}
// A6: kalala — two maternal siblings share 1/3 per capita; full brother takes 2/3.
{
  const kin = emptyKin();
  kin.maternalBrotherIds = [9]; kin.maternalSisterIds = [10]; kin.fullBrotherIds = [11];
  expectShares('كلالة بإخوة لأم', kin, new Map([[9, [1, 6]], [10, [1, 6]], [11, [2, 3]]]));
}
// A7: hajb — a living son blocks his dead brother's children entirely.
{
  const kin = emptyKin();
  kin.sonIds = [3]; kin.sonSonIds = [20]; kin.sonDaughterIds = [21];
  expectShares('حجب الابن للأحفاد', kin, new Map([[3, [1, 1]]]));
}
// A8: no heir at all — everything to Bayt al-Mal.
{
  expectShares('لا وارث', emptyKin(), new Map(), [1, 1]);
}
// A9: wife alone — she keeps 1/4 only (no radd to a spouse), 3/4 to Bayt al-Mal.
{
  const kin = emptyKin();
  kin.wifeIds = [2];
  expectShares('زوجة وحدها', kin, new Map([[2, [1, 4]]]), [3, 4]);
}
// A10: الأكدرية — canonical /27.
{
  const kin = emptyKin();
  kin.husbandId = 2; kin.motherId = 5; kin.grandfatherId = 6; kin.fullSisterIds = [7];
  expectShares('الأكدرية', kin, new Map([
    [2, [9, 27]], [5, [6, 27]], [6, [8, 27]], [7, [4, 27]],
  ]));
}
// A11: المشتركة — husband 1/2, mother 1/6, the third per capita
// over 2 maternal siblings + 1 full brother (each 1/9).
{
  const kin = emptyKin();
  kin.husbandId = 2; kin.motherId = 5;
  kin.maternalBrotherIds = [9, 11]; kin.fullBrotherIds = [12];
  expectShares('المشتركة', kin, new Map([
    [2, [1, 2]], [5, [1, 6]], [9, [1, 9]], [11, [1, 9]], [12, [1, 9]],
  ]));
}
// A12: grandfather + full brother alone — muqasama: half each.
{
  const kin = emptyKin();
  kin.grandfatherId = 6; kin.fullBrotherIds = [11];
  expectShares('مقاسمة الجد', kin, new Map([[6, [1, 2]], [11, [1, 2]]]));
}
// A13: wife + grandfather + full brother — wife 1/4; of the 3/4
// residue the grandfather's best is muqasama (3/8), brother 3/8.
{
  const kin = emptyKin();
  kin.wifeIds = [2]; kin.grandfatherId = 6; kin.fullBrotherIds = [11];
  expectShares('مقاسمة مع زوجة', kin, new Map([[2, [1, 4]], [6, [3, 8]], [11, [3, 8]]]));
}
// A14: two daughters + mother + father — 2/3, 1/6, 1/6 exactly.
{
  const kin = emptyKin();
  kin.daughterIds = [4, 14]; kin.motherId = 5; kin.fatherId = 6;
  expectShares('ابنتان وأبوان', kin, new Map([[4, [1, 3]], [14, [1, 3]], [5, [1, 6]], [6, [1, 6]]]));
}
// A15: one daughter + parents — father 1/6 + residue = 1/3.
{
  const kin = emptyKin();
  kin.daughterIds = [4]; kin.motherId = 5; kin.fatherId = 6;
  expectShares('ابنة وأبوان', kin, new Map([[4, [1, 2]], [5, [1, 6]], [6, [1, 3]]]));
}
// A16: son's daughters complete the two-thirds behind one daughter,
// then radd: daughter 3/4, son's daughters 1/4 (1/8 each).
{
  const kin = emptyKin();
  kin.daughterIds = [4]; kin.sonDaughterIds = [21, 22];
  expectShares('تكملة الثلثين ورد', kin, new Map([[4, [3, 4]], [21, [1, 8]], [22, [1, 8]]]));
}
// A17: grandmother + daughter with radd — 1/4 and 3/4.
{
  const kin = emptyKin();
  kin.daughterIds = [4]; kin.grandmothers = [{ id: 30, line: 'maternal' }];
  expectShares('جدة وابنة ورد', kin, new Map([[4, [3, 4]], [30, [1, 4]]]));
}
// A18: full sister (faraid 1/2) + full nephew (residue 1/2).
{
  const kin = emptyKin();
  kin.fullSisterIds = [7]; kin.fullNephewIds = [15];
  expectShares('أخت شقيقة وابن أخ', kin, new Map([[7, [1, 2]], [15, [1, 2]]]));
}
// A19: paternal sister completes behind one full sister, then radd:
// full 3/4, paternal 1/4.
{
  const kin = emptyKin();
  kin.fullSisterIds = [7]; kin.paternalSisterIds = [8];
  expectShares('تكملة الأخت لأب ورد', kin, new Map([[7, [3, 4]], [8, [1, 4]]]));
}
// A20: mother blocks the maternal grandmother; the paternal
// grandmother still stands: daughter 1/2, mother 1/6, gm 1/6,
// radd over 5/6 -> 3/5, 1/5, 1/5.
{
  const kin = emptyKin();
  kin.daughterIds = [4]; kin.motherId = 5;
  kin.grandmothers = [
    { id: 30, line: 'maternal' },
    { id: 31, line: 'paternal' },
  ];
  expectShares('حجب الجدة لأم', kin, new Map([[4, [3, 5]], [5, [1, 5]], [31, [1, 5]]]));
}
// A21: the silver converter — largest remainder, exact to the unit.
{
  const { perId, baytSilver } = silverByLargestRemainder(
    100,
    [
      { id: 1, num: 1, den: 3 },
      { id: 2, num: 1, den: 3 },
      { id: 3, num: 1, den: 3 },
    ],
    FRAC_ZERO
  );
  const total = [...perId.values()].reduce((a, b) => a + b, 0) + baytSilver;
  check('A/محول الفضة: 100 على أثلاث = 34+33+33', total === 100 &&
    perId.get(1) === 34 && perId.get(2) === 33 && perId.get(3) === 33,
    JSON.stringify([...perId.entries()]));
}

// ===========================================================================
// B. PASS SETTLEMENTS (silver-exact, AssetShare vesting)
// ===========================================================================

// B1: the classic family — widow + adult son + minor daughter,
// a shop, an intended plot, an employee, an ad, outfits, a home.
{
  const widow = mkCitizen({ id: 2, name: 'فاطمة', gender: 'f', birthMonth: 160, wealth: 100, householdId: 7, homeCubeId: 50 });
  const son = mkCitizen({ id: 3, name: 'عمر', gender: 'm', birthMonth: 170, wealth: 50, parentIds: [1, 2], householdId: 7, homeCubeId: 50, attrs: { ...template.attrs, intelligence: 60, social: 50 } });
  const daughter = mkCitizen({ id: 4, name: 'مريم', gender: 'f', birthMonth: 190, wealth: 0, parentIds: [1, 2], householdId: 7, homeCubeId: 50 });
  const employee = mkCitizen({ id: 5, name: 'سعيد', birthMonth: 175, wealth: 20, employerId: 1, jobCubeId: 60, jobThemeId: 'shop' });
  const citizens = [widow, son, daughter, employee];
  const cubes = [
    mkCube({ id: 50, themeId: 'house', owner: 'player' }),
    mkCube({ id: 60, themeId: 'shop', owner: 'player', privateOwnerId: 1 }),
    mkCube({ id: 61, themeId: null, owner: 'player', privateOwnerId: 1, privateIntendedTheme: 'cafe' }),
  ];
  const ads: PrivateAd[] = [{ id: 'ad1', ownerId: 1, cubeId: 60, themeId: 'shop', wage: 10, filledBy: 5 }];
  const record = mkRecord({
    citizenId: 1, name: 'الحاج سالم', spouseId: 2, homeCubeId: 50,
    estateAmount: 1000, estateOutfits: [outfit(10), outfit(20)],
  });
  const slice = mkSlice({
    citizens, cubes, privateAds: ads,
    palaceOfPeople: { gold: 5000, heldEstates: 1000 },
    eternalRecord: [record],
  });
  const worldBefore = worldSilver(slice);
  const res = runInheritancePass(slice, [record], TM, () => 0.999);
  const st = res.state;
  const estate = res.settled[0];
  const byId = (id: number) => st.citizens.find((c) => c.id === id)!;

  check('B1: one estate settled', res.settled.length === 1);
  check('B1: pool exact in silver (1000 gold = 100000)',
    estate?.poolSilver === 100000, `got ${estate?.poolSilver}`);
  check('B1: Σ shares.silver + toPalaceSilver === poolSilver',
    (estate?.shares.reduce((s, x) => s + x.silver, 0) ?? -1) + (estate?.toPalaceSilver ?? -1) === estate?.poolSilver);
  // faraid: wife 1/8 = 12500; son 7/12 = 58333; daughter 7/24 = 29167 (largest remainder)
  check('B1: widow paid exactly 125 gold', byId(2).wealth === 225 && (byId(2).wageSilver ?? 0) === 0,
    `got ${byId(2).wealth}/${byId(2).wageSilver}`);
  check('B1: son paid 583 gold + 33 silver', byId(3).wealth === 633 && (byId(3).wageSilver ?? 0) === 33,
    `got ${byId(3).wealth}/${byId(3).wageSilver}`);
  check('B1: minor daughter share NOT in her wealth', byId(4).wealth === 0 && (byId(4).wageSilver ?? 0) === 0);
  check('B1: daughter silver trust = 29167', st.inheritanceTrustsSilver[4] === 29167,
    `got ${st.inheritanceTrustsSilver[4]}`);
  check('B1: gold mirror = floor(29167/100) = 291', st.inheritanceTrusts[4] === 291);
  check('B1: custody == trust exactly (291 gold + 67 silver)',
    custodySilver(st) === 29167 && st.palaceOfPeople.heldEstates === 291 && st.palaceOfPeople.silver === 67,
    `got ${st.palaceOfPeople.heldEstates}/${st.palaceOfPeople.silver}`);
  check('B1: world silver conserved to the unit', worldSilver(st) === worldBefore,
    `${worldBefore} -> ${worldSilver(st)}`);
  check('B1: NO liquidation (B29 abolished it)', estate?.liquidationGold === 0);
  check('B1: manager = adult son (custodianId semantics)', estate?.custodianId === 3 && estate?.primaryHeirId === 3);
  const shopRec = st.assetShares.find((r) => r.cubeId === 60);
  const plotRec = st.assetShares.find((r) => r.cubeId === 61);
  check('B1: shop vested as AssetShare summing to 1', !!shopRec && sharesSumToOne(shopRec));
  check('B1: shop fractions are the faraid fractions (1/8, 7/12, 7/24)',
    !!shopRec &&
    shareOf(shopRec, 2).n === 1 && shareOf(shopRec, 2).d === 8 &&
    shareOf(shopRec, 3).n === 7 && shareOf(shopRec, 3).d === 12 &&
    shareOf(shopRec, 4).n === 7 && shareOf(shopRec, 4).d === 24);
  check('B1: intended plot vested too, manager operates both',
    !!plotRec && sharesSumToOne(plotRec) &&
    st.cubes.filter((c) => c.privateOwnerId === 3).length === 2 &&
    !st.cubes.some((c) => c.privateOwnerId === 1));
  check('B1: employee kept his job, employer = manager', byId(5).employerId === 3 && byId(5).jobCubeId === 60);
  check('B1: private ad follows the asset', st.privateAds[0]?.ownerId === 3);
  const homeRec = st.assetShares.find((r) => r.cubeId === 50);
  const homeCube = st.cubes.find((c) => c.id === 50)!;
  check('B1: home vested as shares, NO manager on a home',
    !!homeRec && sharesSumToOne(homeRec) && homeRec.managerId === null);
  check('B1: residence right on the home (widow + minor daughter)',
    homeCube.residenceRight?.widowId === 2 &&
    JSON.stringify(homeCube.residenceRight?.minorIds) === '[4]',
    JSON.stringify(homeCube.residenceRight));
  check('B1: widow NOT evicted (home + household untouched)',
    byId(2).homeCubeId === 50 && byId(2).householdId === 7);
  check('B1: manager received both outfits', (byId(3).wardrobe?.outfits.length ?? 0) === 2 &&
    estate?.shares.find((s) => s.heirId === 3)?.outfitCount === 2);
  check('B1: grave created, queued (no cemetery built)',
    st.cemetery.graves.length === 1 && st.cemetery.graves[0].cubeId === null);
}

// B2: no heir at all — everything reverts to the palace, plots released.
{
  const employee = mkCitizen({ id: 8, birthMonth: 170, wealth: 5, employerId: 9, jobCubeId: 62, jobThemeId: 'shop' });
  const record = mkRecord({ citizenId: 9, name: 'غريب', estateAmount: 700 });
  const slice = mkSlice({
    citizens: [employee],
    cubes: [mkCube({ id: 62, themeId: 'shop', owner: 'player', privateOwnerId: 9 })],
    palaceOfPeople: { gold: 5000, heldEstates: 700 },
    eternalRecord: [record],
  });
  const worldBefore = worldSilver(slice);
  const res = runInheritancePass(slice, [record], TM, () => 0.999);
  const st = res.state;
  check('B2: whole estate to the palace in silver', res.settled[0]?.toPalaceSilver === 70000,
    `got ${res.settled[0]?.toPalaceSilver}`);
  check('B2: custody released to free funds', custodySilver(st) === 0);
  check('B2: plot reverted, worker released',
    st.cubes[0].privateOwnerId === null && st.citizens[0].employerId === null);
  check('B2: world silver conserved', worldSilver(st) === worldBefore);
}

// B3: a wife dies leaving only her husband — he takes 1/2, palace 1/2.
{
  const husband = mkCitizen({ id: 12, gender: 'm', birthMonth: 160, wealth: 0 });
  const record = mkRecord({ citizenId: 11, gender: 'f', spouseId: 12, estateAmount: 400 });
  const slice = mkSlice({
    citizens: [husband],
    palaceOfPeople: { gold: 5000, heldEstates: 400 },
    eternalRecord: [record],
  });
  const res = runInheritancePass(slice, [record], TM, () => 0.999);
  const st = res.state;
  check('B3: husband paid exactly half (200 gold)',
    st.citizens[0].wealth === 200, `got ${st.citizens[0].wealth}`);
  check('B3: palace keeps the non-radd half', res.settled[0]?.toPalaceSilver === 20000);
  check('B3: world silver conserved', worldSilver(st) === worldSilver(slice));
}

// B4: minor-only heir — business PAUSES (no liquidation), shares
// vest; at majority the trust releases AND the manager is appointed.
{
  const son = mkCitizen({ id: 20, gender: 'm', birthMonth: TM - 10, wealth: 0, parentIds: [19] });
  const employee = mkCitizen({ id: 21, birthMonth: 170, wealth: 0, employerId: 19, jobCubeId: 63, jobThemeId: 'shop' });
  const record = mkRecord({ citizenId: 19, estateAmount: 300 });
  const slice = mkSlice({
    citizens: [son, employee],
    cubes: [mkCube({ id: 63, themeId: 'shop', owner: 'player', privateOwnerId: 19 })],
    palaceOfPeople: { gold: 5000, heldEstates: 300 },
    eternalRecord: [record],
  });
  const res1 = runInheritancePass(slice, [record], TM, () => 0.999);
  const st1 = res1.state;
  const rec1 = st1.assetShares.find((r) => r.cubeId === 63);
  check('B4: minor sole heir — trust holds the full 30000 silver',
    st1.inheritanceTrustsSilver[20] === 30000, `got ${st1.inheritanceTrustsSilver[20]}`);
  check('B4: business vested 1/1 to the minor, manager seat empty',
    !!rec1 && sharesSumToOne(rec1) && rec1.managerId === null &&
    shareOf(rec1, 20).n === 1);
  check('B4: business paused (no operator, worker released, NO liquidation)',
    st1.cubes[0].privateOwnerId === null &&
    st1.citizens.find((c) => c.id === 21)?.employerId === null &&
    res1.settled[0]?.liquidationGold === 0);
  // Nine years later: the heir is 19. A quiet month releases his
  // trust and — V3.2274 sole-ownership law — collapses his 1/1
  // record, seating him as plain sole owner of his own business.
  const TM2 = TM + 108;
  const res2 = runInheritancePass(st1, [], TM2, () => 0.999);
  const st2 = res2.state;
  check('B4: at majority the trust releases exactly (300 gold)',
    st2.citizens.find((c) => c.id === 20)?.wealth === 300 &&
    (st2.inheritanceTrustsSilver[20] ?? 0) === 0 &&
    res2.releasedTrusts.some((r) => r.citizenId === 20 && r.amount === 300),
    JSON.stringify(res2.releasedTrusts));
  check('B4: at majority sole record collapses, he owns his shop',
    st2.cubes[0].privateOwnerId === 20 &&
    !st2.assetShares.some((r) => r.cubeId === 63));
  check('B4: custody empty after release', custodySilver(st2) === 0);
}

// B5: THE HOUSE CASE (Halal Committee mandatory battery) — the house
// is nearly all the wealth: shares vest, the widow and the minor are
// protected, the palace buys NOTHING, outsiders can never buy in.
{
  const widow = mkCitizen({ id: 31, gender: 'f', birthMonth: 160, wealth: 10, homeCubeId: 70 });
  const minorSon = mkCitizen({ id: 32, gender: 'm', birthMonth: TM - 5, wealth: 0, parentIds: [30, 31], homeCubeId: 70 });
  const daughter = mkCitizen({ id: 33, gender: 'f', birthMonth: TM - 25, wealth: 0, parentIds: [30, 31], homeCubeId: 70 });
  const outsider = mkCitizen({ id: 34, gender: 'm', birthMonth: 150, wealth: 100 });
  const record = mkRecord({ citizenId: 30, spouseId: 31, homeCubeId: 70, estateAmount: 10 });
  const slice = mkSlice({
    citizens: [widow, minorSon, daughter, outsider],
    cubes: [mkCube({ id: 70, themeId: 'house', owner: 'player' })],
    palaceOfPeople: { gold: 5000, heldEstates: 10 },
    eternalRecord: [record],
  });
  const res = runInheritancePass(slice, [record], TM, () => 0.999);
  const st = res.state;
  const homeRec = st.assetShares.find((r) => r.cubeId === 70);
  const homeCube = st.cubes.find((c) => c.id === 70)!;
  check('B5: house entered the estate as faraid shares summing to 1',
    !!homeRec && sharesSumToOne(homeRec) &&
    shareOf(homeRec, 31).n === 1 && shareOf(homeRec, 31).d === 8 &&
    shareOf(homeRec, 32).n === 7 && shareOf(homeRec, 32).d === 12 &&
    shareOf(homeRec, 33).n === 7 && shareOf(homeRec, 33).d === 24);
  check('B5: residence right recorded (widow + minor son)',
    homeCube.residenceRight?.widowId === 31 &&
    JSON.stringify(homeCube.residenceRight?.minorIds) === '[32]');
  check('B5: NO palace buyout, NO liquidation, house untouched',
    res.settled[0]?.liquidationGold === 0 &&
    homeCube.themeId === 'house' && homeCube.owner === 'player' &&
    st.citizens.find((c) => c.id === 31)?.homeCubeId === 70);
  check('B5: nobody evicted — all residents keep the home',
    [31, 32, 33].every((id) => st.citizens.find((c) => c.id === id)?.homeCubeId === 70));

  // Trading on the protected home.
  const trade: ShareTradingSlice = {
    citizens: st.citizens.map((c) => ({ ...c })),
    cubes: st.cubes.map((c) => ({ ...c })),
    assetShares: st.assetShares.map((r) => ({ ...r, shares: r.shares.map((s) => ({ ...s })) })),
    shareOffers: [],
  };
  const offerRes = createShareOffer(trade, {
    sellerId: 33, cubeId: 70, num: 7, den: 24, priceSilver: 500, month: TM, nextOfferId: 1,
  });
  check('B5: daughter may OFFER her share', offerRes.ok === true);
  const purse = (id: number) => {
    const c = trade.citizens.find((x) => x.id === id)!;
    return c.wealth * 100 + (c.wageSilver ?? 0);
  };
  const outsiderBefore = purse(34);
  const blocked = acceptShareOffer(trade, { offerId: 1, buyerId: 34, month: TM + 5 });
  check('B5: outsider can NEVER buy into a protected home (even after the window)',
    blocked.ok === false && purse(34) === outsiderBefore);
  const widowBefore = purse(31);
  const daughterBefore = purse(33);
  const bought = acceptShareOffer(trade, { offerId: 1, buyerId: 31, month: TM + 5 });
  const recAfter = trade.assetShares.find((r) => r.cubeId === 70)!;
  check('B5: co-heir (widow) buys WITH the right standing',
    bought.ok === true &&
    shareOf(recAfter, 31).n === 5 && shareOf(recAfter, 31).d === 12 &&
    shareOf(recAfter, 33).n === 0 &&
    sharesSumToOne(recAfter));
  check('B5: spot payment exact (500 silver moved, nothing skimmed)',
    purse(31) === widowBefore - 500 && purse(33) === daughterBefore + 500);
  check('B5: the right still stands after the internal trade',
    trade.cubes.find((c) => c.id === 70)?.residenceRight?.widowId === 31);
}

// ===========================================================================
// C. TRADING RED LIST (shuf'a window, accumulation)
// ===========================================================================

// C1: shuf'a — an outsider is refused inside the creation month and
// accepted the month after; a co-heir is accepted inside it.
{
  const son = mkCitizen({ id: 41, gender: 'm', birthMonth: 160, wealth: 0 });
  const daughter = mkCitizen({ id: 42, gender: 'f', birthMonth: 165, wealth: 10 });
  const outsider = mkCitizen({ id: 43, gender: 'm', birthMonth: 150, wealth: 50 });
  const record = mkRecord({ citizenId: 40, estateAmount: 0 });
  const slice = mkSlice({
    citizens: [son, daughter, outsider],
    cubes: [mkCube({ id: 80, themeId: 'shop', owner: 'player', privateOwnerId: 40 })],
    palaceOfPeople: { gold: 5000, heldEstates: 0 },
    eternalRecord: [record],
  });
  // Wire the children to the deceased so the faraid derivation sees them.
  slice.citizens[0].parentIds = [40];
  slice.citizens[1].parentIds = [40];
  const res = runInheritancePass(slice, [record], TM, () => 0.999);
  const st = res.state;
  const trade: ShareTradingSlice = {
    citizens: st.citizens.map((c) => ({ ...c })),
    cubes: st.cubes.map((c) => ({ ...c })),
    assetShares: st.assetShares.map((r) => ({ ...r, shares: r.shares.map((s) => ({ ...s })) })),
    shareOffers: [],
  };
  const rec = () => trade.assetShares.find((r) => r.cubeId === 80)!;
  check('C1: children vest 2/3 + 1/3', shareOf(rec(), 41).n === 2 && shareOf(rec(), 41).d === 3 &&
    shareOf(rec(), 42).n === 1 && shareOf(rec(), 42).d === 3);
  check('C1: offer created', createShareOffer(trade, {
    sellerId: 41, cubeId: 80, num: 1, den: 6, priceSilver: 300, month: TM, nextOfferId: 1,
  }).ok === true);
  const early = acceptShareOffer(trade, { offerId: 1, buyerId: 43, month: TM });
  check('C1: outsider REFUSED inside the shuf\'a month', early.ok === false &&
    shareOf(rec(), 43).n === 0);
  check('C1: second offer created', createShareOffer(trade, {
    sellerId: 41, cubeId: 80, num: 1, den: 6, priceSilver: 300, month: TM, nextOfferId: 2,
  }).ok === true);
  const coHeir = acceptShareOffer(trade, { offerId: 2, buyerId: 42, month: TM });
  check('C1: co-heir ACCEPTED inside the window (shares 1/2 + 1/2)',
    coHeir.ok === true && shareOf(rec(), 41).n === 1 && shareOf(rec(), 41).d === 2 &&
    shareOf(rec(), 42).n === 1 && shareOf(rec(), 42).d === 2);
  const late = acceptShareOffer(trade, { offerId: 1, buyerId: 43, month: TM + 1 });
  const purse = (id: number) => {
    const c = trade.citizens.find((x) => x.id === id)!;
    return c.wealth * 100 + (c.wageSilver ?? 0);
  };
  check('C1: outsider ACCEPTED after the window; sums still 1',
    late.ok === true && sharesSumToOne(rec()) &&
    shareOf(rec(), 41).n === 1 && shareOf(rec(), 41).d === 3 &&
    shareOf(rec(), 43).n === 1 && shareOf(rec(), 43).d === 6);
  check('C1: money exact — seller +600 silver total, buyers -300 each',
    purse(41) === 600 && purse(42) === 700 && purse(43) === 4700,
    `${purse(41)}/${purse(42)}/${purse(43)}`);
  const overOffer = createShareOffer(trade, {
    sellerId: 41, cubeId: 80, num: 1, den: 2, priceSilver: 100, month: TM + 1, nextOfferId: 3,
  });
  check('C1: over-committing beyond real holdings refused', overOffer.ok === false);
  const minorOffer = createShareOffer(trade, {
    sellerId: 44, cubeId: 80, num: 1, den: 6, priceSilver: 100, month: TM + 1, nextOfferId: 4,
  });
  check('C1: non-shareholder offer refused', minorOffer.ok === false);
}

// C2: accumulating 100% restores sole ownership — the record
// collapses and the cube returns to single-owner operation.
{
  const a = mkCitizen({ id: 51, gender: 'm', birthMonth: 160, wealth: 20 });
  const b = mkCitizen({ id: 52, gender: 'f', birthMonth: 165, wealth: 0 });
  const trade: ShareTradingSlice = {
    citizens: [a, b],
    cubes: [mkCube({ id: 81, themeId: 'shop', owner: 'player', privateOwnerId: 52 })],
    assetShares: [{
      cubeId: 81, originCitizenId: 50, managerId: 52,
      shares: [
        { citizenId: 51, num: 1, den: 2 },
        { citizenId: 52, num: 1, den: 2 },
      ],
      palaceNum: 0, palaceDen: 1,
      createdMonth: TM - 3,
    }],
    shareOffers: [],
  };
  check('C2: offer created', createShareOffer(trade, {
    sellerId: 52, cubeId: 81, num: 1, den: 2, priceSilver: 1000, month: TM, nextOfferId: 1,
  }).ok === true);
  const res = acceptShareOffer(trade, { offerId: 1, buyerId: 51, month: TM });
  check('C2: 100% accumulation collapses the record to sole ownership',
    res.ok === true && res.collapsedToCitizenId === 51 &&
    trade.assetShares.length === 0 &&
    trade.cubes[0].privateOwnerId === 51);
}

// C3: the reducer wires the three actions end-to-end.
{
  const base = createFreshGameState(3);
  const a = mkCitizen({ id: 61, gender: 'm', birthMonth: 160, wealth: 20 });
  const b = mkCitizen({ id: 62, gender: 'f', birthMonth: 165, wealth: 0 });
  const cubeId = base.cubes[20].id;
  const st: GameState = {
    ...base,
    totalMonths: TM,
    citizens: [a, b],
    citizenWealth: 20,
    assetShares: [{
      cubeId, originCitizenId: 60, managerId: 62,
      shares: [
        { citizenId: 61, num: 1, den: 2 },
        { citizenId: 62, num: 1, den: 2 },
      ],
      palaceNum: 0, palaceDen: 1,
      createdMonth: 0,
    }],
    shareOffers: [],
  };
  const s1 = gameReducer(st, {
    type: 'CREATE_SHARE_OFFER', sellerId: 62, cubeId, num: 1, den: 2, priceSilver: 1000,
  });
  check('C3: reducer records the offer', s1.shareOffers.length === 1);
  const offerId = s1.shareOffers[0].id;
  const s2 = gameReducer(s1, { type: 'ACCEPT_SHARE_OFFER', offerId, buyerId: 61 });
  check('C3: reducer settles the spot trade and collapses the record',
    s2.assetShares.length === 0 &&
    s2.citizens.find((c) => c.id === 61)?.wealth === 10 &&
    s2.citizens.find((c) => c.id === 62)?.wealth === 10);
  const s3 = gameReducer(s1, { type: 'CANCEL_SHARE_OFFER', offerId, byCitizenId: 61 });
  check('C3: a non-seller cannot cancel another\'s offer', s3.shareOffers.length === 1);
  const s4 = gameReducer(s1, { type: 'CANCEL_SHARE_OFFER', offerId, byCitizenId: 62 });
  check('C3: the seller cancels his own offer', s4.shareOffers.length === 0);
}

// ===========================================================================
// D. ROBUSTNESS (idempotency, retroactivity, fold, forgery, graves)
// ===========================================================================

// D1: settling twice settles once; pre-11 deaths never settle.
{
  const widow = mkCitizen({ id: 72, gender: 'f', birthMonth: 160, wealth: 0 });
  const record = mkRecord({ citizenId: 71, spouseId: 72, estateAmount: 100 });
  const slice = mkSlice({
    citizens: [widow],
    palaceOfPeople: { gold: 5000, heldEstates: 100 },
    eternalRecord: [record],
  });
  const res1 = runInheritancePass(slice, [record], TM, () => 0.999);
  const res2 = runInheritancePass(res1.state, [record], TM, () => 0.999);
  check('D1: idempotent — second pass settles nothing, pays nothing twice',
    res1.settled.length === 1 && res2.settled.length === 0 &&
    res2.state.citizens[0].wealth === res1.state.citizens[0].wealth);
  const preRecord = mkRecord({ citizenId: 73, estateAmount: 100, estateOutfits: undefined });
  const res3 = runInheritancePass(
    mkSlice({ citizens: [widow], palaceOfPeople: { gold: 5000, heldEstates: 100 }, eternalRecord: [preRecord] }),
    [preRecord], TM, () => 0.999
  );
  check('D2: pre-Prompt-11 death is never settled retroactively', res3.settled.length === 0);
}

// D3: a dead minor's unclaimed trust folds into HIS estate in silver.
{
  const wife = mkCitizen({ id: 51 + 30, gender: 'f', birthMonth: 150, wealth: 0 });
  const record = mkRecord({ citizenId: 50, gender: 'm', spouseId: 81, estateAmount: 0 });
  const slice = mkSlice({
    citizens: [wife],
    palaceOfPeople: { gold: 5000, heldEstates: 50 },
    eternalRecord: [record],
    inheritanceTrustsSilver: { 50: 5000 },
  });
  const res = runInheritancePass(slice, [record], TM, () => 0.999);
  const estate = res.settled[0];
  check('D3: trust folded exactly (pool 5000 silver, fold display 50 gold)',
    estate?.poolSilver === 5000 && estate?.trustFoldedGold === 50,
    `pool ${estate?.poolSilver}`);
  check('D3: wife takes 1/4 of the folded trust, palace the rest (no radd to spouse)',
    estate?.shares.find((s) => s.heirId === 81)?.silver === 1250 &&
    estate?.toPalaceSilver === 3750);
  check('D3: world silver conserved through the fold',
    worldSilver(res.state) === worldSilver(slice));
}

// D4: forged saves cannot invent ownership, offers, rights or trusts.
{
  const citizens = [
    mkCitizen({ id: 91, birthMonth: 160 }),
    mkCitizen({ id: 92, birthMonth: 165 }),
    mkCitizen({ id: 93, birthMonth: TM - 5 }),
  ];
  const byId = new Map(citizens.map((c) => [c.id, c]));
  const cubeIds = new Set([90]);
  const forged = sanitizeAssetSharesOnHydrate(
    [
      { cubeId: 90, originCitizenId: 1, managerId: 91, createdMonth: 0,
        shares: [{ citizenId: 91, num: 1, den: 2 }] }, // sums to 1/2 — corrupt
      { cubeId: 90, originCitizenId: 1, managerId: 91, createdMonth: 0,
        shares: [{ citizenId: 91, num: 1, den: 2 }, { citizenId: 92, num: 1, den: 2 }] },
    ],
    cubeIds, byId, TM
  );
  check('D4: a record not summing to 1 is dropped; the valid one survives',
    forged.length === 1 && sharesSumToOne(forged[0]));
  const offers = sanitizeShareOffersOnHydrate(
    [
      { id: 1, cubeId: 90, sellerId: 91, num: 1, den: 2, priceSilver: 0, createdMonth: 0 },
      { id: 2, cubeId: 90, sellerId: 999, num: 1, den: 2, priceSilver: 100, createdMonth: 0 },
      { id: 3, cubeId: 90, sellerId: 91, num: 1, den: 2, priceSilver: 100, createdMonth: 0 },
    ],
    cubeIds, byId
  );
  check('D4: forged offers (free price, dead seller) dropped', offers.length === 1 && offers[0].id === 3);
  const rightForged = sanitizeResidenceRight(
    { deceasedId: 1, widowId: 999, minorIds: [91], sinceMonth: 0 }, byId, TM
  );
  check('D4: residence right with a dead widow and an adult "minor" is void',
    rightForged === null);
  const rightValid = sanitizeResidenceRight(
    { deceasedId: 1, widowId: 92, minorIds: [93], sinceMonth: 0 }, byId, TM
  );
  check('D4: a true residence right survives sanitization',
    rightValid?.widowId === 92 && JSON.stringify(rightValid?.minorIds) === '[93]');
  const legacy = sanitizeEstatesOnHydrate(
    [{
      citizenId: 5, name: 'قديم', deathMonth: 10, settledMonth: 10,
      goldFromWealth: 90, trustFoldedGold: 10, liquidationGold: 0,
      shares: [{ heirId: 6, relationAr: 'الابن', weight: 2, gold: 100, inTrust: false, cubeIds: [], outfitCount: 0 }],
      toPalace: 0, outfitsDonated: 0, homeCubeId: null,
    }],
    [mkRecord({ citizenId: 5 })]
  );
  check('D4: legacy estate hydrates silver = gold x 100 exactly',
    legacy.length === 1 && legacy[0].shares[0].silver === 10000 && legacy[0].poolSilver === 10000);
  const capped = sanitizeTrustsSilverOnHydrate(
    { 91: 5000 },
    citizens,
    100000,
    [{
      citizenId: 5, name: 'x', deathMonth: 1, settledMonth: 1,
      goldFromWealth: 10, trustFoldedGold: 0, liquidationGold: 0, goldTotal: 10,
      funeralSilver: 0, debtsSilver: 0, wasiyyaSilver: 0, poolSilver: 1000,
      toPalaceSilver: 0, awlApplied: false, raddApplied: false,
      primaryHeirId: null, custodianId: null,
      shares: [{ heirId: 91, relationAr: 'الابن', weight: 0, gold: 10, silver: 1000, fractionNum: 1, fractionDen: 1, inTrust: true, cubeIds: [], outfitCount: 0 }],
      toPalace: 0, outfitsDonated: 0, homeCubeId: null,
    }]
  );
  check('D4: forged silver trust beyond real in-trust backing (1000) is dropped, not clamped',
    (capped[91] ?? 0) === 0, `got ${capped[91]}`);
}

// D5: graves — 30 per plot, the 31st queues with an alert.
{
  const deaths = Array.from({ length: 31 }, (_, i) =>
    mkRecord({ citizenId: 100 + i, estateAmount: 0 })
  );
  const slice = mkSlice({
    citizens: [],
    cubes: [mkCube({ id: 95, themeId: 'cemetery', owner: 'player' })],
    palaceOfPeople: { gold: 5000, heldEstates: 0 },
    eternalRecord: deaths,
  });
  const res = runInheritancePass(slice, deaths, TM, () => 0.999);
  const stats = getCemeteryStats(res.state.cemetery, res.state.cubes);
  check('D5: 30 buried, 1 queued, capacity honest',
    stats.buried === 30 && stats.queued === 1 && res.unburied === 1,
    JSON.stringify(stats));
}

// ===========================================================================
// E. RANDOMIZED CON conservation — 1,000 kinships + 200 settlements
// ===========================================================================

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

{
  const rng = mulberry32(20261130);
  let nextId = 1000;
  const take = (p: number): number[] => {
    const out: number[] = [];
    const n = Math.floor(rng() * 3.4);
    for (let i = 0; i < n; i++) if (rng() < p + 0.55) out.push(nextId++);
    return out;
  };
  let bad = 0;
  for (let iter = 0; iter < 1000; iter++) {
    const kin = emptyKin();
    if (rng() < 0.5) kin.husbandId = nextId++;
    else if (rng() < 0.5) kin.wifeIds = [nextId++];
    kin.sonIds = take(0.3); kin.daughterIds = take(0.3);
    kin.sonSonIds = take(0.15); kin.sonDaughterIds = take(0.15);
    if (rng() < 0.4) kin.fatherId = nextId++;
    if (rng() < 0.4) kin.motherId = nextId++;
    if (kin.fatherId === null && rng() < 0.25) kin.grandfatherId = nextId++;
    if (rng() < 0.3) kin.grandmothers = [{ id: nextId++, line: rng() < 0.5 ? 'maternal' : 'paternal' }];
    kin.fullBrotherIds = take(0.2); kin.fullSisterIds = take(0.2);
    kin.paternalBrotherIds = take(0.15); kin.paternalSisterIds = take(0.15);
    kin.maternalBrotherIds = take(0.15); kin.maternalSisterIds = take(0.15);
    kin.fullNephewIds = take(0.1); kin.paternalNephewIds = take(0.1);
    kin.fullUncleIds = take(0.08); kin.paternalUncleIds = take(0.08);
    kin.fullUncleSonIds = take(0.06); kin.paternalUncleSonIds = take(0.06);
    const res = computeFaraidShares(kin);
    let sum = FRAC_ZERO;
    const seen = new Set<number>();
    let dup = false;
    for (const s of res.shares) {
      sum = fAdd(sum, frac(s.num, s.den));
      if (seen.has(s.id) || s.num <= 0) dup = true;
      seen.add(s.id);
    }
    sum = fAdd(sum, res.baytAlMal);
    if (!(sum.n === 1 && sum.d === 1) || dup) bad++;
  }
  check('E1: 1,000 random kinships — fractions + bayt always exactly 1, no dup heirs',
    bad === 0, `${bad} bad`);
}

{
  const rng = mulberry32(777);
  let bad = 0;
  for (let iter = 0; iter < 200; iter++) {
    const citizens: Citizen[] = [];
    const hasSpouse = rng() < 0.6;
    if (hasSpouse) {
      citizens.push(mkCitizen({ id: 2, gender: 'f', birthMonth: TM - 40, wealth: 0, homeCubeId: 90 }));
    }
    const childCount = Math.floor(rng() * 5);
    for (let i = 0; i < childCount; i++) {
      const age = 1 + Math.floor(rng() * 50);
      citizens.push(mkCitizen({
        id: 10 + i,
        gender: rng() < 0.5 ? 'm' : 'f',
        birthMonth: TM - age,
        wealth: 0,
        parentIds: hasSpouse ? [1, 2] : [1],
        homeCubeId: 90,
      }));
    }
    if (rng() < 0.35) citizens.push(mkCitizen({ id: 20, gender: 'm', birthMonth: TM - 70, wealth: 0 }));
    if (rng() < 0.35) citizens.push(mkCitizen({ id: 21, gender: 'f', birthMonth: TM - 68, wealth: 0 }));
    const estateAmount = Math.floor(rng() * 5000);
    const withPlot = rng() < 0.5;
    const parentIds: number[] = [];
    if (citizens.some((c) => c.id === 20)) parentIds.push(20);
    if (citizens.some((c) => c.id === 21)) parentIds.push(21);
    const record = mkRecord({
      citizenId: 1,
      spouseId: hasSpouse ? 2 : null,
      parentIds,
      homeCubeId: 90,
      estateAmount,
    });
    const cubes = [mkCube({ id: 90, themeId: 'house', owner: 'player' })];
    if (withPlot) {
      cubes.push(mkCube({ id: 91, themeId: 'shop', owner: 'player', privateOwnerId: 1 }));
    }
    const slice = mkSlice({
      citizens, cubes,
      palaceOfPeople: { gold: 100000, heldEstates: estateAmount },
      eternalRecord: [record],
    });
    const before = worldSilver(slice);
    const res = runInheritancePass(slice, [record], TM, rng);
    const st = res.state;
    const estate = res.settled[0];
    let ok = !!estate && res.settled.length === 1;
    if (estate) {
      const sumSilver = estate.shares.reduce((s, x) => s + x.silver, 0) + estate.toPalaceSilver;
      if (sumSilver !== estate.poolSilver) ok = false;
    }
    if (worldSilver(st) !== before) ok = false;
    const trustTotal = Object.values(st.inheritanceTrustsSilver).reduce((a, b) => a + b, 0);
    // Custody backs the trusts exactly, plus the documented residue:
    // the fraction of a palace-bound remainder stays in the palace
    // silver purse (palace money either way, <= 99 silver).
    if (estate && custodySilver(st) !== trustTotal + (estate.toPalaceSilver % 100)) ok = false;
    for (const rec of st.assetShares) if (!sharesSumToOne(rec)) ok = false;
    if (!ok) bad++;
  }
  check('E2: 200 random settlements — silver conserved, custody == trusts, shares sum to 1',
    bad === 0, `${bad} bad`);
}

// ===========================================================================
// F. ANCHOR + SAVE ROUND-TRIP + MONTHLY THREADING
// ===========================================================================

check('F1: fresh-kingdom satisfaction anchor EXACTLY 85', fresh.satisfaction === 85,
  `got ${fresh.satisfaction}`);

{
  const base = createFreshGameState(7);
  const c0 = base.citizens[0];
  const c1 = base.citizens[1];
  const cube = base.cubes[10];
  const withFaraid: GameState = {
    ...base,
    cubes: base.cubes.map((c) =>
      c.id === cube.id
        ? { ...c, residenceRight: { deceasedId: 999, widowId: c1.id, minorIds: [], sinceMonth: 1 } }
        : c
    ),
    assetShares: [{
      cubeId: cube.id, originCitizenId: 999, managerId: null,
      shares: [
        { citizenId: c0.id, num: 1, den: 2 },
        { citizenId: c1.id, num: 1, den: 2 },
      ],
      palaceNum: 0, palaceDen: 1,
      createdMonth: 3,
    }],
    shareOffers: [],
  };
  const saved = serializeGameState(withFaraid);
  const restored = hydrateGameState(saved);
  const rec = restored.assetShares.find((r) => r.cubeId === cube.id);
  check('F2: AssetShare record survives serialize -> hydrate, summing to 1',
    !!rec && sharesSumToOne(rec));
  check('F2: residence right survives the round-trip',
    restored.cubes.find((c) => c.id === cube.id)?.residenceRight?.widowId === c1.id);
}

{
  // One live month through the real processor on a fresh kingdom:
  // the faraid fields thread through and stay well-formed.
  const base = createFreshGameState(11);
  const res = runMonthlyProcessor({
    ...base,
    citizens: base.citizens,
    cubes: base.cubes,
    day: 30,
  } as never);
  check('F3: monthly processor threads faraid state',
    Array.isArray(res.assetShares) && Array.isArray(res.shareOffers) &&
    typeof res.inheritanceTrustsSilver === 'object');
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log(`FAILURES: ${failures.join(' | ')}`);
  process.exit(1);
}
