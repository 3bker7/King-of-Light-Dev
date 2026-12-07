// Noor Al-Shaab — Politics channels harness (political-economy note
// §1 security gate, §5 collection gap, §0 history-dependence).
// Run: bun sandbox-tests/politics-channels-test.ts
//
// The note's core claim, made executable: TWO KINGS ISSUE THE SAME
// DECREES TODAY and get DIFFERENT results, because their citizens'
// memories differ. Both channel fixtures hold the present identical
// (same policy, same wage, same candidate) and vary only the past.
//
// Channel 1 (security gate): a founder candidate with a reassuring
// royal past files his land request; the same man with a scarred past
// (sudden rate raises + a broken covenant) defers and keeps his
// liquidity. With the politics flag OFF he files in both pasts
// (disable-arm: the outcome distribution returns to baseline).
//
// Channel 2 (collection gap): a private owner remits the decreed wage
// withholding in full when his justice memory is clean, and pockets
// part of it when the king's record with him is arbitrary — collected
// != decreed, emerging per-citizen. Conservation is exact in every
// arm: owner delta + worker delta + remitted == 0. Palace wages are
// untouched by the channel (the gap lives in private books only).
import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyLandRequests, resolveLandRequest } from '../src/game/privateLand';
import { runPrivatePayroll } from '../src/game/privateJobs';
import { validateFreeSpaceForCandidate } from '../src/world3d/freeSpace';
import { createZeroLastMonthStats } from '../src/game/spending';
import { taxCompliance } from '../src/game/royalMemory';
import type {
  Citizen,
  LandRequest,
  PrivateAd,
  RoyalMemoryEntry,
  TaxPolicy,
} from '../src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; failures.push(name); console.log(`FAIL  ${name} ${detail}`); }
}

const M = 24;
const e = (month: number, kind: RoyalMemoryEntry['kind'], amount: number): RoyalMemoryEntry => ({ month, kind, amount });
const FAIR_PAST: RoyalMemoryEntry[] = [e(M - 1, 'grant_received', 200), e(M - 2, 'covenant_kept', 0)];
const SCARRED_PAST: RoyalMemoryEntry[] = [
  e(M, 'rate_raised', 25), e(M - 1, 'rate_raised', 25), e(M, 'covenant_broken', 0), e(M, 'take_suffered', 150),
];
const MODERATE_PAST: RoyalMemoryEntry[] = [e(M - 3, 'rate_raised', 15), e(M, 'take_suffered', 80)];

function genesisCitizen(idx: number): Citizen {
  const s = createFreshGameState(13, undefined, () => 0.5);
  return s.citizens[idx];
}

// ── Channel 2 fixture: one owner, one worker, one private ad ───────
function payrollArm(ownerPast: RoyalMemoryEntry[] | undefined, politics: boolean, policy: TaxPolicy) {
  const owner: Citizen = {
    ...genesisCitizen(0),
    wealth: 1000,
    royalMemory: ownerPast,
  };
  const worker: Citizen = {
    ...genesisCitizen(1),
    wealth: 100,
    jobCubeId: 42,
    jobSlot: 0,
    jobThemeId: 'shop',
    employerId: owner.id,
    royalMemory: undefined,
  };
  const ad: PrivateAd = {
    id: 'ad-1', ownerId: owner.id, cubeId: 42, themeId: 'shop', wage: 200, filledBy: worker.id,
  };
  const res = runPrivatePayroll({
    citizens: [owner, worker],
    privateAds: [ad],
    totalMonths: M,
    taxPolicy: policy,
    politicsEnabled: politics,
  });
  const o = res.citizens.find((c) => c.id === owner.id)!;
  const w = res.citizens.find((c) => c.id === worker.id)!;
  return { res, owner: o, worker: w };
}

const TAKE20: TaxPolicy = { mode: 'take', percent: 20 }; // wage 200 -> withheld 40, credit 160
{
  const fair = payrollArm(FAIR_PAST, true, TAKE20);
  check('fair past: the decreed withholding is remitted in full', fair.res.taxWithheld === 40, `got ${fair.res.taxWithheld}`);
  check('fair past: nothing evaded', fair.res.taxEvaded === 0);
  check('fair past: owner paid the gross wage only', fair.owner.wealth === 800, `got ${fair.owner.wealth}`);
  check('fair past: conservation exact', (fair.owner.wealth - 1000) + (fair.worker.wealth - 100) + fair.res.taxWithheld === 0);

  const scarred = payrollArm(SCARRED_PAST, true, TAKE20);
  check('scarred past: compliance of the owner is below 1', taxCompliance({ ...genesisCitizen(0), royalMemory: SCARRED_PAST }, M) < 1);
  check('scarred past: collected != decreed (a real gap opens)', scarred.res.taxWithheld < 40, `got ${scarred.res.taxWithheld}`);
  check('scarred past: the evaded part is reported, not hidden', scarred.res.taxEvaded === 40 - scarred.res.taxWithheld && scarred.res.taxEvaded > 0);
  check('scarred past: the owner pockets the evaded part (no minting)', scarred.owner.wealth === 800 + scarred.res.taxEvaded, `got ${scarred.owner.wealth}`);
  check('scarred past: the worker is paid identically (withholding is the owner\'s declaration)',
    scarred.worker.wealth === fair.worker.wealth, `scarred=${scarred.worker.wealth} fair=${fair.worker.wealth}`);
  check('scarred past: conservation exact', (scarred.owner.wealth - 1000) + (scarred.worker.wealth - 100) + scarred.res.taxWithheld === 0);

  const off = payrollArm(SCARRED_PAST, false, TAKE20);
  check('disable-arm: flag OFF remits in full whatever the past', off.res.taxWithheld === 40 && off.res.taxEvaded === 0);
  check('disable-arm: flag OFF owner ends where the fair owner ends', off.owner.wealth === 800);

  check('two kings, same decree: fair past collects more than scarred past',
    fair.res.taxWithheld > scarred.res.taxWithheld);
}

// ── Recording at the private payroll (substrate feed) ────────────────
{
  const on = payrollArm(undefined, true, TAKE20);
  const wEntry = (on.worker.royalMemory ?? []).find((x) => x.kind === 'take_suffered');
  check('ON: the worker remembers the take he suffered, with its amount',
    !!wEntry && wEntry.amount === 40 && wEntry.month === M, JSON.stringify(on.worker.royalMemory));
  const off = payrollArm(undefined, false, TAKE20);
  check('OFF: no royal memory is recorded', off.worker.royalMemory === undefined);
  const grant = payrollArm(undefined, true, { mode: 'grant', percent: 20 });
  const gEntry = (grant.worker.royalMemory ?? []).find((x) => x.kind === 'grant_received');
  check('ON: a grant bonus is remembered as a grant received', !!gEntry && gEntry.amount === 40,
    JSON.stringify(grant.worker.royalMemory));
}

// ── Channel 1 fixture: one founder candidate, one food signal ───────
function founderArm(past: RoyalMemoryEntry[] | undefined, politics: boolean, timid: boolean) {
  const s = createFreshGameState(13, undefined, () => 0.5);
  const founder: Citizen = {
    ...genesisCitizen(2),
    birthMonth: M - 300,
    wealth: 5000,
    jobCubeId: null,
    jobThemeId: null,
    employerId: null,
    deniedLandMonth: undefined,
    traits: timid
      ? { generosity: 'stingy', sociability: 'balanced', ambition: 'content', honesty: 'balanced', piety: 'balanced' }
      : { generosity: 'balanced', sociability: 'balanced', ambition: 'ambitious', honesty: 'balanced', piety: 'balanced' },
    // The timid founder passes the character test through a practised
    // skill (his ambition alone would not) — so the ONLY thing that
    // can stop him in the ON arm is the security gate itself.
    skills: timid ? { wheat_farm: 30 } : undefined,
    royalMemory: past,
  };
  const stats = { ...createZeroLastMonthStats(), unmetFood: 5, stalledChainSlots: [] as string[] };
  const res = runMonthlyLandRequests({
    cubes: s.cubes,
    citizens: [founder],
    landRequests: [],
    totalMonths: M,
    population: s.population,
    prices: s.prices,
    chains: s.chains,
    warehouse: { ...s.warehouse, wheat: 0, flour: 0, bread: 0 },
    lastMonthStats: stats,
    staffedSlots: new Set<string>(),
    politicsEnabled: politics,
  });
  return res;
}
{
  const fair = founderArm(FAIR_PAST, true, false);
  check('fair past: the founder files his request', fair.generated.length === 1, `generated=${fair.generated.length}`);
  const scarred = founderArm(SCARRED_PAST, true, true);
  check('scarred past: the same present, the founder defers (keeps his liquidity)',
    scarred.generated.length === 0, `generated=${scarred.generated.length}`);
  const scarredBold = founderArm(MODERATE_PAST, true, false);
  check('moderately scarred past but ambitious: ambition still carries him to file',
    scarredBold.generated.length === 1, `generated=${scarredBold.generated.length}`);
  const off = founderArm(SCARRED_PAST, false, true);
  check('disable-arm: flag OFF, the scarred timid founder files as before',
    off.generated.length === 1, `generated=${off.generated.length}`);
  const legacy = founderArm(SCARRED_PAST, undefined as unknown as boolean, true);
  check('legacy callers (no flag passed) are untouched', legacy.generated.length === 1);
}

// ── Land approval is a royal act the citizen remembers ──────────────
{
  const s = createFreshGameState(13, undefined, () => 0.5);
  const buyer: Citizen = { ...genesisCitizen(3), wealth: 5000, royalMemory: undefined };
  // Farm-spacing gate-fix (2026-12-07): the first empty plot (119)
  // breaks the widened 2.6 seam for a shop, so approval would lapse
  // on spacing, not politics. Pick the first plot the game's own
  // free-space law accepts for the requested shop (141).
  const cube = s.cubes.find(
    (c) =>
      c.owner === 'player' &&
      c.themeId === null &&
      c.privateOwnerId == null &&
      !c.isRocky &&
      validateFreeSpaceForCandidate(s.cubes, c, 'shop', 0).ok
  )!;
  const req: LandRequest = {
    id: 'lreq-test-1', citizenId: buyer.id, cubeId: cube.id, price: 30, month: M,
    businessThemeId: 'shop', signal: 'work', source: 'unmet_demand',
    reasonAr: 'اختبار', selfContribution: 5000, totalCost: 100, crewNeeded: 1,
  };
  const on = resolveLandRequest({
    cubes: s.cubes, citizens: [buyer], landRequests: [req], policeRecords: [],
    gold: 0, totalMonths: M, requestId: req.id, approve: true, politicsEnabled: true,
  });
  const onBuyer = on.citizens.find((c) => c.id === buyer.id)!;
  check('approval under the flag is remembered as a royal act',
    on.approved && (onBuyer.royalMemory ?? []).some((x) => x.kind === 'land_approved'),
    JSON.stringify(onBuyer.royalMemory));
  const off = resolveLandRequest({
    cubes: s.cubes, citizens: [{ ...buyer, royalMemory: undefined }], landRequests: [req], policeRecords: [],
    gold: 0, totalMonths: M, requestId: req.id, approve: true,
  });
  const offBuyer = off.citizens.find((c) => c.id === buyer.id)!;
  check('approval without the flag records nothing', offBuyer.royalMemory === undefined);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) { console.log('FAILURES:', failures.join(' | ')); process.exit(1); }
