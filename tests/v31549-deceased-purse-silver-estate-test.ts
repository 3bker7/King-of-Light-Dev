// V3.1549 — a deceased citizen's silver purse vanished at death:
// mortality deposited only whole-gold wealth into palace custody,
// so wageSilver (half-silver steps to 99.5) never reached the
// estate pool or the heirs.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  processDeaths, sanitizeEternalRecordOnHydrate, formatEstateHeldLineAr,
} from '../src/game/mortality';
import {
  runInheritancePass, sanitizeEstatesOnHydrate,
  sanitizeTrustsSilverOnHydrate, formatSilverAmountAr,
  getInheritanceReceivedBy,
} from '../src/game/inheritance';
import { silverByLargestRemainder, frac } from '../src/game/faraid';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, DeceasedRecord, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1549, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31549-deceased-purse-silver-estate-test.ts'"));

const base = createFreshGameState(1_700_000_000_000, 4242);
const template = base.citizens[0];
const mkCitizen = (over: Partial<Citizen>): Citizen => ({
  ...template, spouseId: null, parentIds: null,
  jobCubeId: null, jobThemeId: null, ...over,
});
const custody = (s: GameState) =>
  (s.palaceOfPeople.heldEstates ?? 0) * 100 + (s.palaceOfPeople.silver ?? 0);
const palaceTotal = (s: GameState) =>
  s.palaceOfPeople.gold * 100 + (s.palaceOfPeople.silver ?? 0);

// Death with gold + half-silver purse, palace purse already 50.
{
  const man = mkCitizen({
    id: 1, name: 'الحاج محمود', birthMonth: 5, wealth: 2, wageSilver: 99.5,
    spouseId: 2, attrs: { ...template.attrs, health: 50 },
  });
  const wife = mkCitizen({
    id: 2, name: 'الحاجة فاطمة', birthMonth: 40, wealth: 100, wageSilver: 0,
    spouseId: 1, attrs: { ...template.attrs, health: 50 },
  });
  const state: GameState = {
    ...base, totalMonths: 100, citizens: [man, wife], population: 2,
    citizenWealth: 102,
    palaceOfPeople: { gold: 1000, heldEstates: 0, silver: 50 },
  };
  const rolls = [0, 0.999]; let ri = 0;
  const { state: after, deaths } = processDeaths(state,
    () => rolls[Math.min(ri++, rolls.length - 1)]);
  ok('estate silver recorded', (deaths[0] as any)?.estateSilver === 99.5,
    String((deaths[0] as any)?.estateSilver));
  ok('estate gold recorded', deaths[0]?.estateAmount === 2,
    String(deaths[0]?.estateAmount));
  ok('custody gains whole estate silver', custody(after) === 349.5,
    String(custody(after)));
  ok('palace total gains whole estate silver',
    palaceTotal(after) === 100050 + 299.5, String(palaceTotal(after)));
  const line = formatEstateHeldLineAr(
    deaths[0]?.estateAmount ?? 0, (deaths[0] as any)?.estateSilver);
  ok('held line names gold and silver',
    line === 'تركة محفوظة لدى قصر الشعب: 2 ذهب و99.5 فضة', String(line));
  ok('held line under 12 words',
    (line ?? '').split(/\s+/).filter(Boolean).length < 12, String(line));
}

// Silver-only estate: no whole gold at all.
{
  const man = mkCitizen({
    id: 1, name: 'فقير', birthMonth: 5, wealth: 0, wageSilver: 0.5,
    attrs: { ...template.attrs, health: 50 },
  });
  const state: GameState = {
    ...base, totalMonths: 100, citizens: [man], population: 1,
    citizenWealth: 0,
    palaceOfPeople: { gold: 1000, heldEstates: 0, silver: 0 },
  };
  const { state: after, deaths } = processDeaths(state, () => 0);
  ok('silver-only estate recorded',
    deaths[0]?.estateAmount === 0 && (deaths[0] as any)?.estateSilver === 0.5,
    JSON.stringify(deaths[0]));
  ok('silver-only custody held', custody(after) === 0.5, String(custody(after)));
  const line = formatEstateHeldLineAr(0, 0.5);
  ok('silver-only line shown',
    line === 'تركة محفوظة لدى قصر الشعب: 0.5 فضة', String(line));
}

// Hydrate: estate silver survives, forged clipped to cap half-step.
{
  const rec = {
    citizenId: 7, name: 'متوفى', gender: 'm', birthMonth: 0, deathMonth: 100,
    ageAtDeath: 100, cause: 'old_age', lastJobThemeId: null, homeCubeId: null,
    spouseId: null, parentIds: [], childrenCount: 0, monthsWorked: 0,
    estateAmount: 2, estateSilver: 99.5, wasMarried: false, estateOutfits: [],
  };
  const clean = sanitizeEternalRecordOnHydrate([rec] as any);
  ok('estate silver survives hydrate',
    (clean[0] as any)?.estateSilver === 99.5,
    String((clean[0] as any)?.estateSilver));
  const forged = sanitizeEternalRecordOnHydrate(
    [{ ...rec, citizenId: 8, estateSilver: 150.74 }] as any);
  ok('forged estate silver clipped',
    (forged[0] as any)?.estateSilver === 99.5,
    String((forged[0] as any)?.estateSilver));
}

// Faraid distribution keeps the half: pool 299.5 split 1/4 + bayt.
{
  const { perId, baytSilver } = silverByLargestRemainder(
    299.5, [{ id: 2, num: 1, den: 4 }], frac(3, 4));
  ok('faraid pool half distributed',
    (perId.get(2) ?? 0) + baytSilver === 299.5,
    `${perId.get(2)}+${baytSilver}`);
  const whole = silverByLargestRemainder(
    300, [{ id: 2, num: 1, den: 4 }], frac(3, 4));
  ok('faraid whole pool unchanged',
    whole.perId.get(2) === 75 && whole.baytSilver === 225,
    `${whole.perId.get(2)}+${whole.baytSilver}`);
}

// Settlement: purse silver reaches pool, shares and palace exactly.
{
  const wife = mkCitizen({
    id: 2, name: 'فاطمة', gender: 'f', birthMonth: 160, wealth: 100,
    wageSilver: 0, householdId: 7,
  });
  const record = {
    citizenId: 1, name: 'الحاج سالم', gender: 'm', birthMonth: 100,
    deathMonth: 200, ageAtDeath: 100, cause: 'old_age', lastJobThemeId: null,
    homeCubeId: null, spouseId: 2, parentIds: [], childrenCount: 0,
    monthsWorked: 0, estateAmount: 2, estateSilver: 99.5,
    wasMarried: true, estateOutfits: [],
  } as unknown as DeceasedRecord;
  const slice: any = {
    citizens: [wife], cubes: [], privateAds: [], gold: 0,
    citizenWealth: 100,
    palaceOfPeople: { gold: 1000, heldEstates: 3, silver: 49.5 },
    peoplesBank: { gold: 0, portfolio: {}, totalTrades: 0,
      lastTradeMonth: null, lastTradeAr: null },
    ledger: [], day: 1, eternalRecord: [record], estates: [],
    cemetery: { graves: [] }, inheritanceTrusts: {},
    inheritanceTrustsSilver: {}, assetShares: [], shareOffers: [],
  };
  const res = runInheritancePass(slice, [record], 200, () => 0.999);
  const estate = res.settled[0];
  ok('pool includes purse silver', estate?.poolSilver === 299.5,
    String(estate?.poolSilver));
  ok('shares plus palace equal pool',
    (estate?.shares.reduce((s, x) => s + x.silver, 0) ?? -1) +
      (estate?.toPalaceSilver ?? -1) === 299.5,
    JSON.stringify(estate?.shares));
  ok('received share keeps half',
    getInheritanceReceivedBy(res.settled, 2)[0]?.silver ===
      estate?.shares[0]?.silver &&
    String(estate?.shares[0]?.silver).endsWith('.5'),
    String(estate?.shares[0]?.silver));
  ok('amount formatter names half',
    formatSilverAmountAr(299.5) === '2 ذهب و99.5 فضة',
    formatSilverAmountAr(299.5));
  const cleanEstates = sanitizeEstatesOnHydrate(res.settled, [record]);
  ok('estate shares survive hydrate with half',
    cleanEstates[0]?.poolSilver === 299.5 &&
    cleanEstates[0]?.shares[0]?.silver === estate?.shares[0]?.silver,
    JSON.stringify(cleanEstates[0]?.shares));
  const trusts = sanitizeTrustsSilverOnHydrate(
    { 2: 99.5 }, [wife], 349.5);
  ok('silver trust keeps half', trusts[2] === 99.5, String(trusts[2]));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31549 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
