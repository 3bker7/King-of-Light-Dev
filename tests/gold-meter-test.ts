// Noor Al-Shaab — Programmers' Team (B64) gold-meter fix battery.
// Run: bun tests/gold-meter-test.ts
//
// Proves the fix specification of the AI team's gold-break diagnosis
// (ai-team-gold-leak-report-2026-12-01, section 9) against the REAL
// modules:
//  0. Meter units: totalWorldSilver sees every silver purse exactly
//     once — trusts and held estates are earmarks INSIDE palace
//     custody and are never double-counted.
//  1. The surgical settlement battery (the diagnosis's section 5
//     method, rebuilt): a real month-6 kingdom, every adult as the
//     deceased x an estate grid — mortality estate transfer, then
//     runInheritancePass, then the exited-citizen silver sweep,
//     exactly the three steps the monthly processor performs. The
//     corrected silver meter must read delta 0 in EVERY case; the
//     old gold meter's phantom is recorded, not asserted away.
//  2. Hand-built family shapes, incl. the k>=2 construction (three
//     adult sons, estate 101: remainders 67+67+66 = 200 silver leave
//     the gold counters in ONE settlement).
//  3. The small-sim pulse pattern: wage fractions migrating gold ->
//     silver purses across offline months read conserved on the new
//     meter.
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../repo/src/game/gameState';
import {
  totalWorldGold,
  totalWorldSilver,
  transferGold,
} from '../repo/src/game/goldLedger';
import {
  runInheritancePass,
  INHERITANCE_ADULT_AGE,
  type InheritanceStateSlice,
} from '../repo/src/game/inheritance';
import { createSeededRng } from '../repo/src/game/rng';
import { ageYears, sumCitizenWealth } from '../repo/src/game/citizens';
import { purseAdd } from '../repo/src/game/silver';
import { sweepExitedCitizenSilver } from '../repo/src/game/wageSettlement';
import { runLaborMatching } from '../repo/src/game/laborOffice';
import {
  serializeGameState,
  simulateOfflineProgress,
} from '../repo/src/game/save';
import type {
  Citizen,
  DeceasedRecord,
  GameState,
  PalaceOfPeople,
  PeoplesBank,
} from '../repo/src/game/types';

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

// ---------------------------------------------------------------------------
// The settlement machine: exactly what a month does with a death.
// Step 1 (mortality.ts): the estate's gold moves citizens -> palace
// (exact) and is earmarked as heldEstates. Step 2 (monthlyProcessor):
// runInheritancePass distributes from custody. Step 3 (monthlyPro-
// cessor's sweep): the exited citizen's own wageSilver fraction
// settles back into the treasury purse — moved, never destroyed.
// ---------------------------------------------------------------------------
interface MeterState {
  gold: number;
  treasurySilver: number;
  citizenWealth: number;
  palaceOfPeople: PalaceOfPeople;
  peoplesBank: PeoplesBank;
  citizens: Citizen[];
}

function settleOnce(
  base: MeterState & { cubes: GameState['cubes'] },
  deceased: Citizen,
  estateGold: number,
  totalMonths: number,
  sliceExtra: Partial<InheritanceStateSlice>
): { goldDelta: number; silverDelta: number } {
  const citizens = base.citizens.map((c) =>
    c.id === deceased.id ? { ...c, wealth: estateGold } : c
  );
  const before: MeterState = {
    ...base,
    citizens,
    citizenWealth: sumCitizenWealth(citizens),
  };

  // Step 1 — mortality estate transfer.
  let slice = {
    gold: before.gold,
    citizenWealth: before.citizenWealth,
    palaceOfPeople: before.palaceOfPeople,
    peoplesBank: before.peoplesBank,
    ledger: [] as GameState['ledger'],
    day: 1,
    citizens,
  };
  if (estateGold > 0) {
    const tx = transferGold(slice, {
      from: 'citizens',
      to: 'palace',
      citizenId: deceased.id,
      amount: estateGold,
      kind: 'gift',
      labelAr: `أمانة تركة — ${deceased.name}`,
      exact: true,
      day: 1,
    });
    if (!tx.ok) throw new Error(`estate transfer refused for ${deceased.id}`);
    slice = {
      ...tx.state,
      palaceOfPeople: {
        ...tx.state.palaceOfPeople,
        heldEstates:
          Math.max(0, Math.floor(tx.state.palaceOfPeople.heldEstates ?? 0)) +
          tx.moved,
      },
    };
  }

  // Step 2 — the inheritance pass over the living.
  const living = (slice.citizens ?? citizens).filter((c) => c.id !== deceased.id);
  const record: DeceasedRecord = {
    citizenId: deceased.id,
    name: deceased.name,
    gender: deceased.gender,
    birthMonth: deceased.birthMonth,
    deathMonth: totalMonths,
    ageAtDeath: ageYears(deceased, totalMonths),
    cause: 'old_age',
    lastJobThemeId: deceased.jobThemeId ?? null,
    homeCubeId: deceased.homeCubeId ?? null,
    spouseId: deceased.spouseId ?? null,
    parentIds: deceased.parentIds ? [...deceased.parentIds] : [],
    childrenCount: citizens.filter((c) =>
      (c.parentIds ?? []).includes(deceased.id)
    ).length,
    monthsWorked: 0,
    estateAmount: estateGold,
    wasMarried: deceased.spouseId != null,
    estateOutfits: (deceased.wardrobe?.outfits ?? []).map((o) => ({ ...o })),
  } as DeceasedRecord;
  const passSlice: InheritanceStateSlice = {
    citizens: living,
    cubes: base.cubes,
    privateAds: [],
    gold: slice.gold,
    citizenWealth: sumCitizenWealth(living),
    palaceOfPeople: slice.palaceOfPeople,
    peoplesBank: before.peoplesBank,
    ledger: [],
    day: 1,
    eternalRecord: [],
    estates: [],
    cemetery: { graves: [] },
    inheritanceTrusts: {},
    inheritanceTrustsSilver: {},
    assetShares: [],
    shareOffers: [],
    ...sliceExtra,
  };
  const res = runInheritancePass(passSlice, [record], totalMonths, createSeededRng(99));

  // Step 3 — the exited-citizen silver sweep into the treasury purse.
  let gold = before.gold;
  let treasurySilver = before.treasurySilver;
  const swept = sweepExitedCitizenSilver(before.citizens, res.state.citizens);
  if (swept > 0) {
    const p = purseAdd({ gold, silver: treasurySilver }, swept);
    gold = p.gold;
    treasurySilver = p.silver;
  }

  const after: MeterState = {
    gold,
    treasurySilver,
    citizenWealth: res.state.citizenWealth,
    palaceOfPeople: res.state.palaceOfPeople,
    peoplesBank: before.peoplesBank,
    citizens: res.state.citizens,
  };
  return {
    goldDelta: totalWorldGold(after) - totalWorldGold(before),
    silverDelta: totalWorldSilver(after) - totalWorldSilver(before),
  };
}

// ===========================================================================
// 0. Meter units
// ===========================================================================
{
  const s = createFreshGameState(15, undefined, createSeededRng(7));
  check(
    'meter: fresh kingdom — silver meter == 100 x gold meter (all purses empty)',
    totalWorldSilver(s) === totalWorldGold(s) * 100,
    `${totalWorldSilver(s)} vs ${totalWorldGold(s) * 100}`
  );

  const withPurses: MeterState = {
    gold: s.gold,
    treasurySilver: 37,
    citizenWealth: s.citizenWealth,
    palaceOfPeople: { ...s.palaceOfPeople, silver: 25 },
    peoplesBank: s.peoplesBank,
    citizens: s.citizens.map((c, i) =>
      i === 0 ? { ...c, wageSilver: 75 } : c
    ),
  };
  check(
    'meter: treasury 37 + palace 25 + one purse 75 counted exactly once (+137)',
    totalWorldSilver(withPurses) === totalWorldGold(withPurses) * 100 + 137,
    `${totalWorldSilver(withPurses)}`
  );

  const withTrusts = {
    ...withPurses,
    inheritanceTrustsSilver: { 1: 525 },
  };
  check(
    'meter: inheritanceTrustsSilver is NOT added (earmark inside palace custody — double count)',
    totalWorldSilver(withTrusts) === totalWorldSilver(withPurses)
  );

  const withHeld = {
    ...withPurses,
    palaceOfPeople: { ...withPurses.palaceOfPeople, heldEstates: 7 },
  };
  check(
    'meter: heldEstates is NOT added (earmark inside palace gold, already counted)',
    totalWorldSilver(withHeld) === totalWorldSilver(withPurses)
  );

  const dirty: MeterState = {
    ...withPurses,
    treasurySilver: Number.NaN,
    citizens: withPurses.citizens.map((c, i) =>
      i === 0 ? { ...c, wageSilver: Number.NaN } : c
    ),
  };
  check(
    'meter: NaN purses read as 0, never poison the total',
    Number.isFinite(totalWorldSilver(dirty)) &&
      totalWorldSilver(dirty) === totalWorldGold(dirty) * 100 + 25,
    `${totalWorldSilver(dirty)}`
  );
}

// ===========================================================================
// 1. The surgical battery on a real month-6 kingdom (diagnosis section 5)
// ===========================================================================
{
  // A real month-6 kingdom: pinned genesis (mulberry seed via
  // createSeededRng), then six offline months exactly as class-test
  // section 11 walks them.
  let s: GameState = createFreshGameState(15, undefined, createSeededRng(7));
  const cubeAt = (st: GameState, col: number, row: number) =>
    st.cubes.find((c) => c.col === col && c.row === row)!;
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 9, 10).id, themeId: 'sea' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 9, 11).id, themeId: 'farm' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 10, 11).id, themeId: 'well' });
  let savedAt = 1767225600000;
  let persisted = serializeGameState(s, savedAt);
  for (let m = 1; m <= 6; m++) {
    const stepMs = 30 * 3600 * 1000;
    const { restored } = simulateOfflineProgress(persisted, savedAt + stepMs);
    s = hydrateGameState(restored);
    savedAt += stepMs;
    persisted = serializeGameState(s, savedAt);
  }
  const TM = s.totalMonths;
  const adults = s.citizens.filter(
    (c) => ageYears(c, TM) >= INHERITANCE_ADULT_AGE
  );
  check(
    'surgical: month-6 kingdom has a meaningful adult pool (>= 8)',
    adults.length >= 8,
    `adults=${adults.length} pop=${s.citizens.length} TM=${TM}`
  );

  const base: MeterState & { cubes: GameState['cubes'] } = {
    gold: s.gold,
    treasurySilver: s.treasurySilver ?? 0,
    citizenWealth: s.citizenWealth,
    palaceOfPeople: s.palaceOfPeople,
    peoplesBank: s.peoplesBank,
    citizens: s.citizens,
    cubes: s.cubes,
  };
  const sliceExtra: Partial<InheritanceStateSlice> = {
    privateAds: s.privateAds ?? [],
    eternalRecord: s.eternalRecord ?? [],
    estates: s.estates ?? [],
    cemetery: s.cemetery ?? { graves: [] },
    inheritanceTrusts: s.inheritanceTrusts ?? {},
    inheritanceTrustsSilver: s.inheritanceTrustsSilver ?? {},
    assetShares: s.assetShares ?? [],
    shareOffers: s.shareOffers ?? [],
  };

  const grid = [7, 13, 21, 37, 50, 101];
  let cases = 0;
  let silverBad: string[] = [];
  const goldHist = new Map<number, number>();
  for (const deceased of adults) {
    for (const w of grid) {
      const r = settleOnce(structuredClone(base), deceased, w, TM, sliceExtra);
      cases++;
      if (r.silverDelta !== 0)
        silverBad.push(`id=${deceased.id} W=${w} dSilver=${r.silverDelta}`);
      goldHist.set(r.goldDelta, (goldHist.get(r.goldDelta) ?? 0) + 1);
    }
  }
  check(
    `surgical: silver meter delta == 0 in ALL ${cases} settlements (diagnosis seed: 84)`,
    silverBad.length === 0,
    silverBad.slice(0, 4).join(' | ')
  );
  const phantom = goldHist.get(-1) ?? 0;
  check(
    'surgical: the phantom is reproduced on the OLD gold meter (some cases read -1)',
    phantom > 0,
    `histogram=${JSON.stringify([...goldHist.entries()].sort())}`
  );
  console.log(
    `  [surgical] cases=${cases} gold-delta histogram=${JSON.stringify([...goldHist.entries()].sort((a, b) => a[0] - b[0]))}`
  );
}

// ===========================================================================
// 2. Hand-built family shapes
// ===========================================================================
{
  const TMH = 200;
  const fresh = createFreshGameState(21, undefined, createSeededRng(3));
  const template = fresh.citizens[0];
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
  const bank: PeoplesBank = {
    gold: 5000,
    portfolio: {},
    totalTrades: 0,
    lastTradeMonth: null,
    lastTradeAr: null,
  } as PeoplesBank;
  const mkBase = (citizens: Citizen[]): MeterState & { cubes: GameState['cubes'] } => ({
    gold: 1000,
    treasurySilver: 0,
    citizenWealth: sumCitizenWealth(citizens),
    palaceOfPeople: { gold: 5000, heldEstates: 0 },
    peoplesBank: bank,
    citizens,
    cubes: [],
  });

  const shapes: { name: string; build: () => { base: MeterState & { cubes: GameState['cubes'] }; deceased: Citizen } }[] = [
    {
      name: 'spouse only',
      build: () => {
        const wife = mkCitizen({ id: 2, gender: 'f', birthMonth: 160, spouseId: 1 });
        const deceased = mkCitizen({ id: 1, gender: 'm', birthMonth: 100, spouseId: 2 });
        return { base: mkBase([deceased, wife]), deceased };
      },
    },
    {
      name: 'spouse + adult son + adult daughter',
      build: () => {
        const wife = mkCitizen({ id: 2, gender: 'f', birthMonth: 160, spouseId: 1 });
        const son = mkCitizen({ id: 3, gender: 'm', birthMonth: 170, parentIds: [1, 2] });
        const daughter = mkCitizen({ id: 4, gender: 'f', birthMonth: 175, parentIds: [1, 2] });
        const deceased = mkCitizen({ id: 1, gender: 'm', birthMonth: 100, spouseId: 2 });
        return { base: mkBase([deceased, wife, son, daughter]), deceased };
      },
    },
    {
      name: 'spouse + minor children (trusts)',
      build: () => {
        const wife = mkCitizen({ id: 2, gender: 'f', birthMonth: 160, spouseId: 1 });
        const son = mkCitizen({ id: 3, gender: 'm', birthMonth: TMH - 5, parentIds: [1, 2] });
        const daughter = mkCitizen({ id: 4, gender: 'f', birthMonth: TMH - 9, parentIds: [1, 2] });
        const deceased = mkCitizen({ id: 1, gender: 'm', birthMonth: 100, spouseId: 2 });
        return { base: mkBase([deceased, wife, son, daughter]), deceased };
      },
    },
    {
      name: 'no heir at all',
      build: () => {
        const deceased = mkCitizen({ id: 1, gender: 'm', birthMonth: 100 });
        const stranger = mkCitizen({ id: 9, gender: 'm', birthMonth: 150 });
        return { base: mkBase([deceased, stranger]), deceased };
      },
    },
    {
      name: 'father + mother only',
      build: () => {
        const father = mkCitizen({ id: 5, gender: 'm', birthMonth: 60 });
        const mother = mkCitizen({ id: 6, gender: 'f', birthMonth: 65 });
        const deceased = mkCitizen({ id: 1, gender: 'm', birthMonth: 100, parentIds: [5, 6] });
        return { base: mkBase([deceased, father, mother]), deceased };
      },
    },
    {
      name: 'deceased wife: husband + adult children',
      build: () => {
        const husband = mkCitizen({ id: 2, gender: 'm', birthMonth: 155, spouseId: 1 });
        const son = mkCitizen({ id: 3, gender: 'm', birthMonth: 170, parentIds: [2, 1] });
        const daughter = mkCitizen({ id: 4, gender: 'f', birthMonth: 172, parentIds: [2, 1] });
        const deceased = mkCitizen({ id: 1, gender: 'f', birthMonth: 100, spouseId: 2 });
        return { base: mkBase([deceased, husband, son, daughter]), deceased };
      },
    },
  ];

  for (const shape of shapes) {
    for (const w of [7, 37, 101]) {
      const { base, deceased } = shape.build();
      const r = settleOnce(base, deceased, w, TMH, {});
      check(
        `shapes/${shape.name} W=${w}: silver delta == 0`,
        r.silverDelta === 0,
        `dSilver=${r.silverDelta} dGold=${r.goldDelta}`
      );
    }
  }

  // The deceased's own silver purse rides the sweep, not the estate:
  // give the deceased wageSilver 30 — value must still conserve.
  {
    const wife = mkCitizen({ id: 2, gender: 'f', birthMonth: 160, spouseId: 1 });
    const deceased = mkCitizen({ id: 1, gender: 'm', birthMonth: 100, spouseId: 2, wageSilver: 30 });
    const r = settleOnce(mkBase([deceased, wife]), deceased, 37, TMH, {});
    check(
      'shapes/deceased purse: his own 30 silver sweeps to the treasury — delta == 0',
      r.silverDelta === 0,
      `dSilver=${r.silverDelta}`
    );
  }

  // --- k>=2: three adult sons split the residue equally. Estate 101
  // -> pool 10,100 silver -> shares 3367/3367/3366 -> sub-gold
  // remainders 67+67+66 = 200 silver leave the gold counters in ONE
  // settlement: the old meter must drop by exactly 2, the corrected
  // meter by 0. Estate 100 -> remainders 34+33+33 = 100 -> drop 1.
  {
    const build = () => {
      const s1 = mkCitizen({ id: 3, gender: 'm', birthMonth: 170, parentIds: [1] });
      const s2 = mkCitizen({ id: 4, gender: 'm', birthMonth: 172, parentIds: [1] });
      const s3 = mkCitizen({ id: 5, gender: 'm', birthMonth: 174, parentIds: [1] });
      const deceased = mkCitizen({ id: 1, gender: 'm', birthMonth: 100 });
      return { base: mkBase([deceased, s1, s2, s3]), deceased };
    };
    const b101 = build();
    const rr101 = settleOnce(b101.base, b101.deceased, 101, TMH, {});
    check(
      'k>=2: estate 101 to 3 adult sons — OLD gold meter drops by exactly 2',
      rr101.goldDelta === -2,
      `dGold=${rr101.goldDelta}`
    );
    check(
      'k>=2: estate 101 to 3 adult sons — silver meter delta == 0',
      rr101.silverDelta === 0,
      `dSilver=${rr101.silverDelta}`
    );
    const b100 = build();
    const rr100 = settleOnce(b100.base, b100.deceased, 100, TMH, {});
    check(
      'k=1 boundary: estate 100 to 3 adult sons — gold drops by exactly 1, silver by 0',
      rr100.goldDelta === -1 && rr100.silverDelta === 0,
      `dGold=${rr100.goldDelta} dSilver=${rr100.silverDelta}`
    );
  }
}

// ===========================================================================
// 3. The small-sim pulse pattern: wage fractions migrating gold ->
//    silver. Day scale first (live ticks): the small-sim recorded
//    "-4 gold = +400 silver wage fractions" — here the same signature
//    is reproduced deterministically: at day boundaries the gold
//    counters dip by exactly the whole gold that wage fractions have
//    carried into the purses, the silver meter never moves, and a
//    later rollover carries a gold back (bounded, self-reversing).
// ===========================================================================
{
  let s: GameState = createFreshGameState(13, undefined, createSeededRng(5));
  const cubeAt2 = (st: GameState, row: number, col: number) => st.cubes[row * 12 + col];
  // Genesis fixture repair (world-placement fix round 2, 2026-12-06):
  // (9,10) is the genesis Diamond & Designs Store's own cube now — the
  // sea and the shop take the first two lawful owned plots by scan.
  const firstEmptyOwned2 = (st: GameState) =>
    st.cubes.find((c) => c.owner === 'player' && c.themeId === null && !c.isRocky)!;
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: firstEmptyOwned2(s).id, themeId: 'sea' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: firstEmptyOwned2(s).id, themeId: 'shop' });
  s = { ...s, citizens: runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths).citizens };
  const purses = (x: GameState) =>
    (x.treasurySilver ?? 0) +
    (x.palaceOfPeople.silver ?? 0) +
    x.citizens.reduce((a, c) => a + (c.wageSilver ?? 0), 0);
  const G0 = totalWorldGold(s);
  const S0 = totalWorldSilver(s);
  let lastDay = s.day;
  let ticks = 0;
  let silverAlways = true;
  let maxPurses = 0;
  let minG = G0;
  const dayLog: string[] = [];
  while (ticks < 400000) {
    s = gameReducer(s, { type: 'TICK' });
    ticks++;
    if (s.day !== lastDay) {
      lastDay = s.day;
      if (totalWorldSilver(s) !== S0) silverAlways = false;
      maxPurses = Math.max(maxPurses, purses(s));
      minG = Math.min(minG, totalWorldGold(s));
      dayLog.push(`day ${s.day}: G=${totalWorldGold(s)} purses=${purses(s)}`);
      if (s.day >= 4) break;
    }
  }
  check(
    'pulse/day: silver meter constant across 3 day rollovers of live wage settlement',
    silverAlways && totalWorldSilver(s) === S0,
    dayLog.join(' | ')
  );
  check(
    'pulse/day: migration visible — fractions sit in purses while gold counters dip',
    maxPurses >= 100 && minG < G0,
    `maxPurses=${maxPurses} minG=${minG} G0=${G0} :: ${dayLog.join(' | ')}`
  );
  console.log(`  [pulse/day] ${dayLog.join(' | ')}`);
}

// ===========================================================================
// 3b. The same pattern at month scale (offline months)
// ===========================================================================
{
  let s: GameState = createFreshGameState(15, undefined, createSeededRng(11));
  const cubeAt = (st: GameState, col: number, row: number) =>
    st.cubes.find((c) => c.col === col && c.row === row)!;
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 9, 10).id, themeId: 'sea' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 9, 11).id, themeId: 'farm' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 10, 11).id, themeId: 'well' });
  const silver0 = totalWorldSilver(s);
  const gold0 = totalWorldGold(s);
  let savedAt = 1767225600000;
  let persisted = serializeGameState(s, savedAt);
  let allZero = true;
  const monthly: string[] = [];
  for (let m = 1; m <= 6; m++) {
    const stepMs = 30 * 3600 * 1000;
    const { restored } = simulateOfflineProgress(persisted, savedAt + stepMs);
    const back = hydrateGameState(restored);
    const dS = totalWorldSilver(back) - silver0;
    if (dS !== 0) allZero = false;
    monthly.push(`m${m}: dGold=${totalWorldGold(back) - gold0} dSilver=${dS}`);
    savedAt += stepMs;
    persisted = serializeGameState(back, savedAt);
    s = back;
  }
  check(
    'pulse: 6 offline months — silver meter conserved exactly every month (wage fractions + settlements)',
    allZero,
    monthly.join(' | ')
  );
  console.log(`  [pulse] ${monthly.join(' | ')}`);
}

console.log(`\n==== GOLD-METER RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('failures:', failures.join(' | '));
