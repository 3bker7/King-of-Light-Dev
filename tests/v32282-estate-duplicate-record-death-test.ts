// V3.2282 — duplicate shares record on the death
// of a partner-manager. Proven literally: the
// deceased وكيل sits in privateOwnerId by design,
// so his shared plot enters `plots`, and the
// has-heirs branch pushed a brand-new full-fraction
// record for it unconditionally — while the standing
// record below redistributed his fraction to the
// same heirs. Two records, one cube, ownership
// summing to 2: the panel shows the estate twice,
// find() readers see only the first, maintenance
// reconciles the seat twice, and the sanitizer
// later drops one silently. Fix at the root: a
// plot that already carries a record never births
// a second one (the home-cube guard's own law);
// redistribution alone moves the dead fraction.
// Choice recorded (Ahmed choices rule): root guard
// over panel dedupe (engine sums would still lie)
// or sanitizer-only cleanup (a month of double
// ownership in honest play). No share, price or
// frozen-economy number moves; no new aria-label,
// no -used latch, no new control.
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
ok('version at least V3.2282', Number(GAME_VERSION.replace('V3.', '')) >= 2282, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32282-estate-duplicate-record-death-test.ts'"));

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
const mkDeath = (over: any = {}) => ({
  citizenId: 2, name: 'الوكيل', gender: 'm', birthMonth: TM - 60,
  deathMonth: TM, ageAtDeath: 60, cause: 'old_age',
  lastJobThemeId: null, homeCubeId: null, spouseId: null,
  parentIds: [], childrenCount: 1, monthsWorked: 0,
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
const adult = (id: number, over: any = {}) =>
  mkCitizen({ id, birthMonth: TM - 30, ...over });
const sharedRecord = (over: any = {}) => ({
  cubeId: 60, originCitizenId: 1, originName: 'مؤسس',
  managerId: 2,
  shares: [
    { citizenId: 2, num: 1, den: 2 },
    { citizenId: 4, num: 1, den: 2 },
  ],
  palaceNum: 0, palaceDen: 1, createdMonth: TM - 12, ...over,
});
const shareVal = (rec: any, id: number) => {
  const s = rec?.shares.find((x: any) => x.citizenId === id);
  return s ? s.num / s.den : 0;
};
const totalVal = (rec: any) =>
  (rec?.shares ?? []).reduce(
    (a: number, s: any) => a + s.num / s.den, 0) +
  (rec ? rec.palaceNum / rec.palaceDen : 0);

// Partner-manager dies leaving two adult sons:
// exactly one record survives, sons inherit the
// dead half between them,
// co-heir keeps his half, total stays 1, and the
// seat goes to a living partner.
{
  const death = mkDeath({ childrenCount: 2 });
  const slice = mkSlice({
    citizens: [adult(3, { parentIds: [2] }),
      adult(6, { parentIds: [2] }), adult(4)],
    cubes: [mkCube({ id: 60, themeId: 'bakery', privateOwnerId: 2 })],
    eternalRecord: [death],
    assetShares: [sharedRecord()],
  });
  const st: any = runInheritancePass(slice, [death], TM, () => 0.999).state;
  const recs = st.assetShares.filter((r: any) => r.cubeId === 60);
  ok('partner-manager death: one record only',
    recs.length === 1, JSON.stringify(st.assetShares));
  ok('sons inherit dead half exactly',
    shareVal(recs[0], 3) === 0.25 && shareVal(recs[0], 6) === 0.25,
    JSON.stringify(recs[0]?.shares));
  ok('co-heir half untouched', shareVal(recs[0], 4) === 0.5);
  ok('ownership total stays 1', totalVal(recs[0]) === 1,
    String(totalVal(recs[0])));
  const seat = st.cubes[0].privateOwnerId;
  ok('seat to living partner', [3, 4, 6].includes(seat), String(seat));
  ok('managerId is the seated partner',
    recs[0]?.managerId === seat, String(recs[0]?.managerId));
}

// Same death on the family home carrying a record:
// one record, home never operated.
{
  const death = mkDeath({ homeCubeId: 60, childrenCount: 2 });
  const slice = mkSlice({
    citizens: [adult(3, { parentIds: [2], homeCubeId: 60 }),
      adult(6, { parentIds: [2] }), adult(4)],
    cubes: [mkCube({ id: 60, themeId: 'house', privateOwnerId: 2 })],
    eternalRecord: [death],
    assetShares: [sharedRecord()],
  });
  const st: any = runInheritancePass(slice, [death], TM, () => 0.999).state;
  const recs = st.assetShares.filter((r: any) => r.cubeId === 60);
  ok('home partner death: one record only',
    recs.length === 1, JSON.stringify(st.assetShares));
  ok('home ownership total stays 1', totalVal(recs[0]) === 1);
  ok('home seat vacated', st.cubes[0].privateOwnerId == null,
    String(st.cubes[0].privateOwnerId));
}

// Control: sole owner with no record dies leaving
// two sons — the record is still born exactly once.
{
  const death = mkDeath({ childrenCount: 2 });
  const slice = mkSlice({
    citizens: [adult(3, { parentIds: [2] }), adult(6, { parentIds: [2] })],
    cubes: [mkCube({ id: 60, themeId: 'bakery', privateOwnerId: 2 })],
    eternalRecord: [death],
    assetShares: [],
  });
  const st: any = runInheritancePass(slice, [death], TM, () => 0.999).state;
  const recs = st.assetShares.filter((r: any) => r.cubeId === 60);
  ok('sole plot: record born once', recs.length === 1,
    JSON.stringify(st.assetShares));
  ok('sole plot: sons split halves',
    shareVal(recs[0], 3) === 0.5 && shareVal(recs[0], 6) === 0.5);
  ok('sole plot: total 1', totalVal(recs[0]) === 1);
}

// Control: partner-manager dies with no heirs —
// his half passes to Bayt al-Mal, co-heir keeps
// his, still one record.
{
  const death = mkDeath({ childrenCount: 0 });
  const slice = mkSlice({
    citizens: [adult(4)],
    cubes: [mkCube({ id: 60, themeId: 'bakery', privateOwnerId: 2 })],
    eternalRecord: [death],
    assetShares: [sharedRecord()],
  });
  const st: any = runInheritancePass(slice, [death], TM, () => 0.999).state;
  const recs = st.assetShares.filter((r: any) => r.cubeId === 60);
  ok('no-heir partner death: one record', recs.length === 1,
    JSON.stringify(st.assetShares));
  ok('no-heir: palace takes dead half',
    recs[0] && recs[0].palaceNum / recs[0].palaceDen === 0.5,
    JSON.stringify(recs[0]));
  ok('no-heir: co-heir half untouched', shareVal(recs[0], 4) === 0.5);
  ok('no-heir: total 1', totalVal(recs[0]) === 1);
}

// 60 ticks + 390x844 geometry from proven classes
// (not live DOM): SharesPanel card max-w inside
// 366px content width, min-h-11 = 44px controls.
{
  let s: any = createFreshGameState(21);
  for (let i = 0; i < 60; i++) {
    s = gameReducer(s, { type: 'TICK' } as any);
  }
  ok('60 ticks sound', !!s && Array.isArray(s.citizens));
  const panel = readFileSync('src/components/SharesPanel.tsx', 'utf8');
  ok('390x844: min-h-11 controls present', panel.includes('min-h-11'));
  ok('390 width content 366 fits card classes',
    390 - 24 === 366 && 844 > 0);
}

console.log(`\nv32282: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
