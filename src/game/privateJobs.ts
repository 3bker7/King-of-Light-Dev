import { GENESIS_MINIMUM_WAGE_GOLD, THEMES, WAGE_BY_THEME } from './constants';
import { MIN_WORK_SEEKING_AGE_YEARS, ageYears, createPoliceRecord, sumCitizenWealth } from './citizens';
import { scoreCitizenForTheme } from './laborOffice';
import { workingCitizenIds } from './workerCounts';
import { wageFactorFor } from './wagePressure';
import { applyWageTaxTransform, DEFAULT_TAX_POLICY, normalizeTaxPolicy } from './taxPolicy';
import { recordRoyalAct, taxCompliance } from './royalMemory';
import { creditCitizenSilver, dailyWageSilver, purseAdd, purseValueSilver } from './silver';
import { pickShareManager, shareManagerScore } from './assetShares';
import type {
  AssetShareRecord,
  Citizen,
  Cube,
  PoliceRecord,
  PrivateAd,
  ShareOffer,
  TaxPolicy,
  ThemeId,
} from './types';

export const PRIVATE_WAGE_MULTIPLIER = 1.15;

let privateAdSeq = 1;

/**
 * Mega-audit Tier 6 (F4): deterministic reseed for the offline path —
 * sets the counter to EXACTLY the highest suffix among the ads being
 * restored, so a replayed restore mints identical ids.
 */
export function privateAdSeqHighWater(): number { return privateAdSeq; }
export function reseedPrivateAdSeq(
  ads: readonly PrivateAd[] | undefined, floor = 1
): void {
  let max = Math.max(1, Math.floor(floor) || 1);
  if (Array.isArray(ads)) {
    for (const ad of ads) {
      if (ad && typeof ad.id === 'string') {
        const match = /^pad-\d+-\d+-(\d+)$/.exec(ad.id);
        if (match) {
          const seq = Number(match[1]);
          if (Number.isFinite(seq) && seq > max) max = seq;
        }
      }
    }
  }
  privateAdSeq = max;
}

/**
 * Chain Step 3 (element 2 M4/M5): the private ad wage is the theme
 * wage × 1.15, FLOORED at the live minimum wage (12 at genesis, more
 * when the king raises it by decree). A private owner may never pay
 * below the crown floor — the old formula paid a farm hand 12 only by
 * rounding luck (10 × 1.15 = 11.5 → 12) and a well keeper 9 outright.
 * The floor is the law, not the arithmetic.
 *
 * Mizan م4 (sandbox/m4-wage-pressure): the market factor enters in
 * the plan's own order — table × factor × 1.15, floor outermost:
 * one law for the kingdom's labour market, the private premium
 * riding above the MARKET wage, not above the raw table. Factor 1
 * (or absent) reproduces the pre-م4 formula exactly.
 */
export function getPrivateAdWage(
  themeId: ThemeId,
  minimumWageGold: number = GENESIS_MINIMUM_WAGE_GOLD,
  factor = 1
): number {
  const base = WAGE_BY_THEME[themeId] ?? 0;
  const floor = Math.max(
    0,
    Math.floor((Number.isFinite(minimumWageGold) ? minimumWageGold : GENESIS_MINIMUM_WAGE_GOLD) * 2) / 2
  );
  // The premium must survive wage-floor indexation: when the floor
  // rises above the table wage, private work still pays 15% above
  // the floor instead of collapsing to exactly the crown wage.
  const premiumFloor = Math.ceil(floor * PRIVATE_WAGE_MULTIPLIER);
  if (factor === 1) {
    return Math.max(premiumFloor, Math.round(base * PRIVATE_WAGE_MULTIPLIER));
  }
  return Math.max(premiumFloor, Math.round(base * factor * PRIVATE_WAGE_MULTIPLIER));
}

// Element 4.2: Sync private ads with live private businesses (post missing slots, close invalid/orphaned ads)
export function syncPrivateAds(input: {
  cubes: Cube[];
  citizens: Citizen[];
  privateAds: PrivateAd[];
  totalMonths: number;
  /** The live minimum wage (default: the genesis floor, 12) — every
   * ad's wage is refreshed against it on each sync. */
  minimumWageGold?: number;
  /** Mizan م4: the market factor map — every ad's wage is refreshed
   * against its theme's factor on each sync, in the same pass that
   * refreshes it against the floor. Absent ⇒ every factor 1. */
  wagePressure?: Partial<Record<ThemeId, number>>;
}): {
  privateAds: PrivateAd[];
  citizens: Citizen[];
} {
  const currentMonth = Math.max(0, Math.trunc(input.totalMonths));
  const minimumWageGold = input.minimumWageGold ?? GENESIS_MINIMUM_WAGE_GOLD;
  const nextCitizens: Citizen[] = input.citizens.map((c) => ({
    ...c,
    attrs: { ...c.attrs },
    parentIds: c.parentIds ? ([c.parentIds[0], c.parentIds[1]] as [number, number]) : null,
  }));
  const citizenById = new Map<number, Citizen>();
  for (const c of nextCitizens) {
    citizenById.set(c.id, c);
  }

  // Build map of live private workplaces (cubeId -> { ownerId, themeId, workers })
  // V3.580: a degraded stopped building serves no one — it is not a
  // live workplace, so its employees are released below, no ad is
  // posted or kept filled for it, and matching hires nobody into it.
  // An ad carrying an unpaid wage debt survives unfilled (keptAds)
  // so payroll still settles the creditor.
  const livePrivateWorkplaces = new Map<
    number,
    { ownerId: number; themeId: ThemeId; workers: number }
  >();
  const stoppedPrivateWorkplaces = new Map<
    number,
    { ownerId: number; themeId: ThemeId }
  >();
  for (const cube of input.cubes) {
    if (cube.owner !== 'player') continue;
    if (typeof cube.privateOwnerId !== 'number') continue;
    if (!citizenById.has(cube.privateOwnerId)) continue;
    if (!cube.themeId) continue;
    const def = THEMES[cube.themeId];
    if (def.workers <= 0) continue;
    if (cube.degraded) {
      stoppedPrivateWorkplaces.set(cube.id, {
        ownerId: cube.privateOwnerId,
        themeId: cube.themeId,
      });
      continue;
    }
    livePrivateWorkplaces.set(cube.id, {
      ownerId: cube.privateOwnerId,
      themeId: cube.themeId,
      workers: def.workers,
    });
  }

  // Release any citizen whose private employment no longer matches a live private workplace
  for (const c of nextCitizens) {
    if (c.employerId == null) continue;
    const wp = c.jobCubeId !== null ? livePrivateWorkplaces.get(c.jobCubeId) : null;
    if (!wp || wp.ownerId !== c.employerId || c.jobThemeId !== wp.themeId) {
      c.jobCubeId = null;
      c.jobSlot = null;
      c.jobThemeId = null;
      c.employerId = null;
      c.jobSinceMonth = null;
      if (ageYears(c, currentMonth) >= MIN_WORK_SEEKING_AGE_YEARS) {
        c.cvFiled = true;
        c.cvFiledMonth = currentMonth;
      }
    }
  }

  // Keep valid existing ads up to each workplace's required worker count
  const adsByCube = new Map<number, PrivateAd[]>();
  const claimedWorkers = new Set<number>();
  // V3.580: debt-carrying ads of a stopped workplace, kept unfilled
  // only so the unpaid wage still settles to its creditor.
  const keptDebtAds: PrivateAd[] = [];

  for (const ad of input.privateAds) {
    const wp = livePrivateWorkplaces.get(ad.cubeId);
    if (!wp || wp.ownerId !== ad.ownerId || wp.themeId !== ad.themeId) {
      const stopped = stoppedPrivateWorkplaces.get(ad.cubeId);
      const debtSilver =
        Math.max(0, Math.floor(ad.unpaidWage ?? 0)) * 100 +
        Math.min(99.5, Math.max(0, Math.round((ad.unpaidWageSilver ?? 0) * 2) / 2));
      if (
        stopped &&
        stopped.ownerId === ad.ownerId &&
        stopped.themeId === ad.themeId &&
        debtSilver > 0 &&
        typeof ad.unpaidWorkerId === 'number'
      ) {
        keptDebtAds.push({ ...ad, filledBy: null });
      }
      continue;
    }
    const list = adsByCube.get(ad.cubeId) ?? [];
    if (list.length >= wp.workers) continue;

    let filledBy: number | null = null;
    if (ad.filledBy !== null && !claimedWorkers.has(ad.filledBy)) {
      const worker = citizenById.get(ad.filledBy);
      const owner = citizenById.get(wp.ownerId);
      const isSelfOrSpouse =
        !worker ||
        worker.id === wp.ownerId ||
        worker.spouseId === wp.ownerId ||
        owner?.spouseId === worker.id;
      if (
        worker &&
        !isSelfOrSpouse &&
        worker.jobCubeId === ad.cubeId &&
        // V3.686: a phantom second-slot record never claims the ad —
        // the private seat is slot 0 (workerCounts law, V3.611).
        worker.jobSlot === 0 &&
        worker.employerId === wp.ownerId &&
        worker.jobThemeId === wp.themeId
      ) {
        filledBy = worker.id;
        claimedWorkers.add(worker.id);
      }
    }

    list.push({
      ...ad,
      wage: getPrivateAdWage(
        wp.themeId,
        minimumWageGold,
        wageFactorFor(input.wagePressure, wp.themeId)
      ),
      filledBy,
    });
    adsByCube.set(ad.cubeId, list);
  }

  // Post missing ads automatically for any unfilled worker slots
  const finalAds: PrivateAd[] = [];
  const sortedCubeIds = Array.from(livePrivateWorkplaces.keys()).sort((a, b) => a - b);

  for (const cubeId of sortedCubeIds) {
    const wp = livePrivateWorkplaces.get(cubeId)!;
    const list = adsByCube.get(cubeId) ?? [];

    // Re-attach any living private worker on this cube not yet bound to an ad
    const owner = citizenById.get(wp.ownerId);
    const unboundWorkers = nextCitizens
      .filter(
        (c) =>
          c.jobCubeId === cubeId &&
          c.jobSlot === 0 &&
          c.employerId === wp.ownerId &&
          c.id !== wp.ownerId &&
          c.spouseId !== wp.ownerId &&
          owner?.spouseId !== c.id &&
          !claimedWorkers.has(c.id)
      )
      .sort((a, b) => a.id - b.id);

    while (list.length < wp.workers) {
      privateAdSeq += 1;
      const attach = unboundWorkers.shift() ?? null;
      if (attach) claimedWorkers.add(attach.id);
      list.push({
        id: `pad-${cubeId}-${list.length}-${privateAdSeq}`,
        ownerId: wp.ownerId,
        cubeId,
        themeId: wp.themeId,
        wage: getPrivateAdWage(
          wp.themeId,
          minimumWageGold,
          wageFactorFor(input.wagePressure, wp.themeId)
        ),
        filledBy: attach ? attach.id : null,
      });
    }

    finalAds.push(...list);
  }
  finalAds.push(...keptDebtAds);

  return {
    privateAds: finalAds,
    citizens: nextCitizens,
  };
}

// Element 4.3: Match open private ads AFTER crown matching, drawing ONLY from unemployed CV pool.
// Hardening 4: Owner cannot employ himself or his spouse.
export function runPrivateLaborMatching(input: {
  cubes: Cube[];
  citizens: Citizen[];
  privateAds: PrivateAd[];
  totalMonths: number;
  /** Passed through to the ad sync: the live minimum wage floor. */
  minimumWageGold?: number;
  /** Passed through to the ad sync: the م4 market factor map. */
  wagePressure?: Partial<Record<ThemeId, number>>;
}): {
  privateAds: PrivateAd[];
  citizens: Citizen[];
  filledCount: number;
} {
  const currentMonth = Math.max(0, Math.trunc(input.totalMonths));
  const synced = syncPrivateAds(input);
  const nextCitizens = synced.citizens;
  const nextAds = synced.privateAds.map((a) => ({ ...a }));

  const citizenById = new Map<number, Citizen>();
  for (const c of nextCitizens) {
    citizenById.set(c.id, c);
  }

  let filledCount = 0;

  // V3.686: poaching protection reads a registered working seat
  // only (workerCounts law, V3.611) — a fake-crown, degraded-crown,
  // crown-on-private, private-second-slot, owner's-wife or slotless
  // record no longer keeps a CV holder out of private hiring, like
  // crown matching V3.672. Hires join the set so nobody is hired
  // twice in one matching run.
  const workingIds = new Set(
    workingCitizenIds(input.cubes, nextCitizens, currentMonth)
  );

  // R11 (owner ruling 2026-12-05, staffing distribution law): SPREAD
  // first — one hire per workplace per round across the ad groups (each
  // group's ads share one cube), so an empty private plot is served
  // before a staffed one gets a second hand. Same candidate rule per
  // ad as before (best score, never the owner or his spouse, never a
  // poach); only the order across workplaces changes.
  const adsByCube: PrivateAd[][] = [];
  const groupByCube = new Map<number, PrivateAd[]>();
  for (const ad of nextAds) {
    let group = groupByCube.get(ad.cubeId);
    if (!group) {
      group = [];
      groupByCube.set(ad.cubeId, group);
      adsByCube.push(group);
    }
    group.push(ad);
  }
  // V3.580: never hire into a degraded stopped workplace — its only
  // surviving ads are unfilled wage-debt records awaiting settlement.
  const stoppedCubeIds = new Set(
    input.cubes.filter((c) => c.degraded).map((c) => c.id)
  );
  let hiredThisRound = true;
  while (hiredThisRound) {
    hiredThisRound = false;
    for (const group of adsByCube) {
      if (group.length > 0 && stoppedCubeIds.has(group[0].cubeId)) continue;
      const ad = group.find((a) => a.filledBy === null);
      if (!ad) continue;
      const owner = citizenById.get(ad.ownerId);
      if (!owner) continue;
      let bestCandidate: Citizen | null = null;
      let bestScore = -Infinity;

      for (const c of nextCitizens) {
        // Only citizens with active CVs and no registered working
        // seat (no poaching from crown or other private jobs)
        if (workingIds.has(c.id)) continue;
        if (!c.cvFiled || ageYears(c, currentMonth) < MIN_WORK_SEEKING_AGE_YEARS) continue;
        // Hardening 4: Owner cannot employ himself or his spouse
        if (
          c.id === ad.ownerId ||
          c.spouseId === ad.ownerId ||
          owner.spouseId === c.id
        ) {
          continue;
        }

        const score = scoreCitizenForTheme(c, ad.themeId, currentMonth, workingIds);
        if (
          bestCandidate === null ||
          score > bestScore ||
          (score === bestScore && c.id < bestCandidate.id)
        ) {
          bestCandidate = c;
          bestScore = score;
        }
      }

      if (bestCandidate) {
        bestCandidate.jobCubeId = ad.cubeId;
        bestCandidate.jobSlot = 0;
        bestCandidate.jobThemeId = ad.themeId;
        bestCandidate.employerId = ad.ownerId;
        bestCandidate.jobSinceMonth = currentMonth;
        bestCandidate.cvFiledMonth = null;
        ad.filledBy = bestCandidate.id;
        workingIds.add(bestCandidate.id);
        filledCount += 1;
        hiredThisRound = true;
      }
    }
  }

  return {
    privateAds: nextAds,
    citizens: nextCitizens,
    filledCount,
  };
}

// Element 4.5 & Prompt 6 Element 2.2: Private payroll — owners pay exact gross wage w from personal wealth;
// tax/grant transform redistributes worker credit & treasury delta without owner ever paying extra or going negative.
export function runPrivatePayroll(input: {
  citizens: Citizen[];
  privateAds: PrivateAd[];
  totalMonths: number;
  taxPolicy?: TaxPolicy;
  availableGrantGold?: number;
  /** Politics substrate (note §0/§5): when on, workers remember the
   * takes/grants they actually received, and the OWNER's remittance
   * of the decreed withholding runs through his justice memory —
   * collected != decreed, emerging per-citizen (the collection gap
   * lives in private, self-declared books; crown payroll never
   * evades). Absent/false = the legacy behavior, exactly. */
  politicsEnabled?: boolean;
  /** V3.205 (Ahmed): private citizens follow the king's cadence too.
   * daily = one exact-silver installment for dayOfMonth;
   * monthlyAdvance = full wage at month start (legacy default). */
  cadence?: 'daily' | 'monthlyAdvance';
  dayOfMonth?: number;
  availableGrantSilver?: number;
}): {
  citizens: Citizen[];
  privateAds: PrivateAd[];
  citizenWealth: number;
  privateWagesPaid: number;
  releasedWorkers: number;
  taxWithheld: number;
  /** Withheld from workers but never remitted (the owner's pocket) —
   * reported, never hidden. Always 0 when the substrate is off. */
  taxEvaded: number;
  grantsPaid: number;
  taxWithheldSilver: number;
  taxEvadedSilver: number;
  grantsPaidSilver: number;
  /** Chain Step 3 (element 2 M4/M5): wages paid per business cube —
   * the books' wages line, recorded at the moment the money moves. */
  wagesByCube: Record<number, number>;
} {
  const currentMonth = Math.max(0, Math.trunc(input.totalMonths));
  const policy = input.taxPolicy ?? DEFAULT_TAX_POLICY;
  let remainingGrantSilver =
    typeof input.availableGrantSilver === 'number'
      ? Math.max(0, Math.floor(input.availableGrantSilver))
      : Infinity;
  let remainingGrantGold =
    typeof input.availableGrantGold === 'number'
      ? Math.max(0, Math.floor(input.availableGrantGold))
      : Infinity;

  const nextCitizens: Citizen[] = input.citizens.map((c) => ({
    ...c,
    wealth: Math.max(0, Math.floor(c.wealth)),
    attrs: { ...c.attrs },
    parentIds: c.parentIds ? ([c.parentIds[0], c.parentIds[1]] as [number, number]) : null,
  }));
  const nextAds: PrivateAd[] = input.privateAds.map((a) => ({ ...a }));

  const citizenById = new Map<number, Citizen>();
  for (const c of nextCitizens) {
    citizenById.set(c.id, c);
  }

  let privateWagesPaid = 0;
  const wagesByCube: Record<number, number> = {};
  // V3.161/V3.190: recorded overdue wages are settled by a later
  // payroll, old creditor first, never only at closure while the
  // business keeps trading — in full when the owner covers debt +
  // current wage, partially (above the current-wage reserve) when
  // he cannot. Gross settlement mirrors the closure sale; exact
  // purse deduction, no mint. If the creditor is gone, the claim
  // ends with him (same rule as closure).
  for (const ad of nextAds) {
    const debtSilver = Math.max(0, Math.floor(ad.unpaidWage ?? 0)) * 100 + Math.min(99.5, Math.max(0, Math.round((ad.unpaidWageSilver ?? 0) * 2) / 2));
    const debt = debtSilver / 100;
    if (debt <= 0) continue;
    const owner = citizenById.get(ad.ownerId);
    if (!owner) continue;
    const creditor = typeof ad.unpaidWorkerId === 'number'
      ? citizenById.get(ad.unpaidWorkerId)
      : undefined;
    if (!creditor) {
      ad.unpaidWage = 0;
      ad.unpaidWageSilver = 0;
      ad.unpaidWorkerId = null;
      continue;
    }
    const currentWageSilver = ad.filledBy !== null ? (input.cadence === 'daily' ? dailyWageSilver(Math.max(0, Math.floor(ad.wage)), input.dayOfMonth ?? 1) : Math.max(0, Math.floor(ad.wage)) * 100) : 0;
    const ownerPurseSilver = purseValueSilver({
      gold: owner.wealth,
      silver: owner.wageSilver ?? 0,
    });
    // V3.190: partial settlement of recorded wage debt. The old
    // all-or-nothing gate (owner must cover debt + current wage)
    // left a creditor at an empty purse for months while the owner
    // held real gold below the combined threshold and the debt kept
    // growing (seed42 welfare: palm/orchard/apiary debts 14-42 gold
    // beside wallet poverty 45.83%). Pay what the owner can above
    // the filled seat's current-wage reserve, oldest claim first;
    // the remainder stays recorded on the ad. Exact purse
    // deduction, no mint, current wage still protected.
    // V3.1551: the owner's purse settles in half-silver steps —
    // flooring it withheld a half silver he truly held from the
    // creditor while the debt stood.
    const payableSilver = Math.min(debtSilver, ownerPurseSilver - currentWageSilver);
    const payable = payableSilver / 100;
    if (payableSilver <= 0) continue;
    const afterDebt = purseAdd(
      { gold: owner.wealth, silver: owner.wageSilver ?? 0 },
      -payableSilver
    );
    owner.wealth = afterDebt.gold;
    owner.wageSilver = afterDebt.silver;
    const creditedDebt = creditCitizenSilver(creditor.wageSilver ?? 0, payableSilver);
    creditor.wealth += creditedDebt.gold;
    creditor.wageSilver = creditedDebt.fraction;
    const remainingDebtSilver = debtSilver - payableSilver;
    ad.unpaidWage = Math.floor(remainingDebtSilver / 100);
    ad.unpaidWageSilver = remainingDebtSilver % 100;
    if (remainingDebtSilver <= 0) ad.unpaidWorkerId = null;
    privateWagesPaid += payable;
    wagesByCube[ad.cubeId] = (wagesByCube[ad.cubeId] ?? 0) + payable;
  }
  let releasedWorkers = 0;
  let taxWithheldSilver = 0;
  let taxEvadedSilver = 0;
  let grantsPaidSilver = 0;

  for (const ad of nextAds) {
    if (ad.filledBy === null) continue;
    const owner = citizenById.get(ad.ownerId);
    const worker = citizenById.get(ad.filledBy);

    if (
      !owner ||
      !worker ||
      worker.jobCubeId !== ad.cubeId ||
      worker.employerId !== ad.ownerId
    ) {
      ad.filledBy = null;
      if (worker && worker.employerId === ad.ownerId && worker.jobCubeId === ad.cubeId) {
        worker.jobCubeId = null;
        worker.jobSlot = null;
        worker.jobThemeId = null;
        worker.employerId = null;
        worker.jobSinceMonth = null;
        if (ageYears(worker, currentMonth) >= MIN_WORK_SEEKING_AGE_YEARS) {
          worker.cvFiled = true;
          worker.cvFiledMonth = currentMonth;
        }
      }
      continue;
    }

    const wage = Math.max(0, Math.floor(ad.wage));
    const dueSilver = input.cadence === 'daily' ? dailyWageSilver(wage, input.dayOfMonth ?? 1) : wage * 100;
    const ownerPurseSilver = purseValueSilver({ gold: owner.wealth, silver: owner.wageSilver ?? 0 });
    const paidDueSilver = input.cadence === 'daily' ? Math.min(ownerPurseSilver, dueSilver) : dueSilver;
    if (ownerPurseSilver >= dueSilver || (input.cadence === 'daily' && paidDueSilver > 0)) {
      const afterWage = purseAdd({ gold: owner.wealth, silver: owner.wageSilver ?? 0 }, -paidDueSilver);
      owner.wealth = afterWage.gold; owner.wageSilver = afterWage.silver;
      let creditSilver = paidDueSilver, withheldSilver = 0, bonusSilver = 0;
      if (input.cadence === 'daily') {
        const safe = normalizeTaxPolicy(policy.mode, policy.percent);
        if (safe.mode === 'take') { creditSilver = Math.round(paidDueSilver * (1 - safe.percent / 100)); withheldSilver = paidDueSilver - creditSilver; }
        if (safe.mode === 'grant') {
          const taper = worker.wealth <= 140 ? 1 : worker.wealth >= 420 ? 0 : (420 - worker.wealth) / 280;
          bonusSilver = Math.min(Number.isFinite(remainingGrantSilver) ? remainingGrantSilver : Infinity, Math.floor(paidDueSilver * safe.percent / 100 * taper));
          creditSilver = paidDueSilver + bonusSilver;
          if (Number.isFinite(remainingGrantSilver)) remainingGrantSilver -= bonusSilver;
        }
      } else {
        const tr = applyWageTaxTransform(wage, policy, remainingGrantGold, worker.wealth);
        creditSilver = tr.credit * 100; withheldSilver = tr.withheld * 100; bonusSilver = tr.bonus * 100;
        if (Number.isFinite(remainingGrantGold)) remainingGrantGold = Math.max(0, remainingGrantGold - tr.bonus);
      }
      const credited = creditCitizenSilver(worker.wageSilver ?? 0, creditSilver);
      worker.wealth += credited.gold; worker.wageSilver = credited.fraction;
      if (input.politicsEnabled === true && withheldSilver > 0) {
        const remittedSilver = Math.round(withheldSilver * taxCompliance(owner, currentMonth));
        const pocketedSilver = withheldSilver - remittedSilver;
        const afterPocket = purseAdd({ gold: owner.wealth, silver: owner.wageSilver ?? 0 }, pocketedSilver);
        owner.wealth = afterPocket.gold; owner.wageSilver = afterPocket.silver;
        taxWithheldSilver += remittedSilver; taxEvadedSilver += pocketedSilver;
        worker.royalMemory = recordRoyalAct(worker.royalMemory, currentMonth, 'take_suffered', withheldSilver / 100);
      } else taxWithheldSilver += withheldSilver;
      if (input.politicsEnabled === true && bonusSilver > 0) worker.royalMemory = recordRoyalAct(worker.royalMemory, currentMonth, 'grant_received', bonusSilver / 100);
      grantsPaidSilver += bonusSilver;
      privateWagesPaid += paidDueSilver / 100;
      wagesByCube[ad.cubeId] = (wagesByCube[ad.cubeId] ?? 0) + paidDueSilver / 100;
      if (paidDueSilver < dueSilver) { const d = Math.max(0, Math.floor(ad.unpaidWage ?? 0)) * 100 + Math.min(99.5, Math.max(0, Math.round((ad.unpaidWageSilver ?? 0) * 2) / 2)) + (dueSilver - paidDueSilver); ad.unpaidWage = Math.floor(d / 100); ad.unpaidWageSilver = d % 100; ad.unpaidWorkerId = worker.id; }
    } else {
      const debtSilver = Math.max(0, Math.floor(ad.unpaidWage ?? 0)) * 100 + Math.min(99.5, Math.max(0, Math.round((ad.unpaidWageSilver ?? 0) * 2) / 2)) + dueSilver;
      ad.unpaidWage = Math.floor(debtSilver / 100); ad.unpaidWageSilver = debtSilver % 100;
      ad.unpaidWorkerId = worker.id;
      if (input.cadence !== 'daily' || debtSilver >= wage * 100) { ad.filledBy = null; releasedWorkers += 1; worker.jobCubeId = null; worker.jobSlot = null; worker.jobThemeId = null; worker.employerId = null; worker.jobSinceMonth = null; if (ageYears(worker, currentMonth) >= MIN_WORK_SEEKING_AGE_YEARS) { worker.cvFiled = true; worker.cvFiledMonth = currentMonth; } }
    }
  }

  return {
    citizens: nextCitizens,
    privateAds: nextAds,
    citizenWealth: sumCitizenWealth(nextCitizens),
    privateWagesPaid,
    releasedWorkers,
    taxWithheld: taxWithheldSilver / 100,
    taxEvaded: taxEvadedSilver / 100,
    grantsPaid: grantsPaidSilver / 100,
    taxWithheldSilver,
    taxEvadedSilver,
    grantsPaidSilver,
    wagesByCube,
  };
}

// Element 7.2: Cleanup when any private plot owner emigrates (called right after reconcileCitizens)
export function cleanupEmigratedPrivateOwners(input: {
  cubes: Cube[];
  previousCitizens: Citizen[];
  citizens: Citizen[];
  privateAds: PrivateAd[];
  policeRecords: PoliceRecord[];
  totalMonths: number;
  /** V3.2267: standing share-sale offers; a departed
   *  seller's offer dies here, mirroring the dead
   *  seller's in the inheritance pass (V3.2257). */
  shareOffers?: ShareOffer[];
  /** V3.2280: the live estate ledger. A plot with
   *  a share record is the co-heirs' property, not
   *  the departed وكيل's — his emigration triggers
   *  succession, never crown reversion. */
  assetShares?: AssetShareRecord[];
}): {
  cubes: Cube[];
  citizens: Citizen[];
  privateAds: PrivateAd[];
  policeRecords: PoliceRecord[];
  shareOffers: ShareOffer[];
  assetShares: AssetShareRecord[];
  revertedPlots: number;
} {
  const currentMonth = Math.max(0, Math.trunc(input.totalMonths));
  const livingIds = new Set<number>(input.citizens.map((c) => c.id));
  const livingById = new Map(input.citizens.map((c) => [c.id, c]));
  // V3.2267: an offer whose seller is no longer
  // living is a zombie contract — the panel read
  // «مواطن غير معروف يعرض…» with an accept button
  // that could only fail. Filtered before the
  // no-emigrated-owner early return: a departed
  // seller who owned no private plot still leaves
  // his offer behind.
  const nextShareOffers = (input.shareOffers ?? []).filter(
    (o) => livingIds.has(o.sellerId)
  );
  const prevById = new Map<number, Citizen>();
  for (const c of input.previousCitizens) {
    prevById.set(c.id, c);
  }
  const records = input.assetShares ?? [];
  const recordByCube = new Map(records.map((r) => [r.cubeId, r]));

  const emigratedOwnerIds = new Set<number>();
  for (const cube of input.cubes) {
    if (
      cube.owner === 'player' &&
      typeof cube.privateOwnerId === 'number' &&
      !livingIds.has(cube.privateOwnerId)
    ) {
      emigratedOwnerIds.add(cube.privateOwnerId);
    }
  }
  // V3.2280: an estate plot needs succession when
  // its وكيل departed, even if the seat already
  // sits with a living co-heir.
  const estateActions = new Map<number, {
    successorId: number | null;
    departedIds: Set<number>;
    isHome: boolean;
  }>();
  for (const rec of records) {
    const cube = input.cubes.find((c) => c.id === rec.cubeId);
    if (!cube || cube.owner !== 'player') continue;
    const departedIds = new Set<number>();
    if (rec.managerId !== null && !livingIds.has(rec.managerId)) {
      departedIds.add(rec.managerId);
    }
    if (
      typeof cube.privateOwnerId === 'number' &&
      !livingIds.has(cube.privateOwnerId)
    ) {
      departedIds.add(cube.privateOwnerId);
    }
    if (departedIds.size === 0) continue;
    const isHome =
      cube.themeId === 'house' || cube.secondThemeId === 'house';
    // A living adult-shareholder manager keeps his
    // post; only the seat is restored to him. The
    // family home is never operated: no successor.
    const managerAlive =
      rec.managerId !== null && livingById.has(rec.managerId) &&
      rec.shares.some((s) => s.citizenId === rec.managerId);
    const successorId = isHome
      ? null
      : managerAlive
        ? rec.managerId
        : pickShareManager(
            rec,
            livingById,
            (c) => shareManagerScore(
              c,
              currentMonth,
              workingCitizenIds(input.cubes, input.citizens, currentMonth)
            ),
            currentMonth
          );
    estateActions.set(rec.cubeId, { successorId, departedIds, isHome });
  }

  if (emigratedOwnerIds.size === 0 && estateActions.size === 0) {
    return {
      cubes: input.cubes,
      citizens: input.citizens,
      privateAds: input.privateAds,
      policeRecords: input.policeRecords,
      shareOffers: nextShareOffers,
      assetShares: records,
      revertedPlots: 0,
    };
  }

  let revertedPlots = 0;
  const nextPoliceRecords = [...input.policeRecords];
  const nameOf = (id: number) =>
    livingById.get(id)?.name ?? prevById.get(id)?.name ?? 'مواطن';

  const nextAssetShares = records.map((rec) => {
    const action = estateActions.get(rec.cubeId);
    if (!action) return rec;
    return rec.managerId === action.successorId
      ? rec
      : { ...rec, managerId: action.successorId };
  });

  const nextCubes = input.cubes.map((cube) => {
    const action = estateActions.get(cube.id);
    if (action) {
      const departedId = [...action.departedIds][0];
      if (action.successorId !== null) {
        if (action.successorId !== departedId) {
          nextPoliceRecords.push(
            createPoliceRecord(
              currentMonth,
              'housing',
              `تولى ${nameOf(action.successorId)} وكالة تركة ${nameOf(departedId)}`,
              [action.successorId, departedId]
            )
          );
        }
        return { ...cube, privateOwnerId: action.successorId };
      }
      // No adult shareholder (or the family home):
      // the estate pauses under the palace, the
      // intended theme survives for the day a
      // shareholder is adult — it never reverts.
      if (!action.isHome) {
        nextPoliceRecords.push(
          createPoliceRecord(
            currentMonth,
            'housing',
            `توقف مشروع تركة ${nameOf(departedId)} لهجرة وكيله`,
            [departedId]
          )
        );
      }
      return {
        ...cube,
        privateOwnerId: null,
        privateBuildRetries: 0,
      };
    }
    if (
      cube.owner === 'player' &&
      typeof cube.privateOwnerId === 'number' &&
      emigratedOwnerIds.has(cube.privateOwnerId) &&
      !recordByCube.has(cube.id)
    ) {
      revertedPlots += 1;
      const ownerName = prevById.get(cube.privateOwnerId)?.name ?? 'مواطن';
      nextPoliceRecords.push(
        createPoliceRecord(
          currentMonth,
          'housing',
          `عادت أرض ${ownerName} للتاج لهجرته`,
          [cube.privateOwnerId]
        )
      );
      return {
        ...cube,
        privateOwnerId: null,
        privateIntendedTheme: null,
        privateBuildRetries: 0,
      };
    }
    return cube;
  });

  // Workers/ads of a succeeded estate follow the
  // successor; of a paused estate they release
  // exactly like a dead owner's paused plot; of a
  // sole emigrated owner they release as before.
  const releaseCitizen = (c: Citizen): Citizen => ({
    ...c,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    cvFiled: ageYears(c, currentMonth) >= MIN_WORK_SEEKING_AGE_YEARS ? true : c.cvFiled,
    cvFiledMonth:
      ageYears(c, currentMonth) >= MIN_WORK_SEEKING_AGE_YEARS ? currentMonth : c.cvFiledMonth,
  });
  const nextCitizens = input.citizens.map((c) => {
    if (c.employerId == null) return c;
    const action =
      c.jobCubeId != null ? estateActions.get(c.jobCubeId) : undefined;
    if (action && action.departedIds.has(c.employerId)) {
      return action.successorId !== null
        ? { ...c, employerId: action.successorId }
        : releaseCitizen(c);
    }
    if (emigratedOwnerIds.has(c.employerId)) {
      return releaseCitizen(c);
    }
    return c;
  });

  const nextAds = input.privateAds.flatMap((ad) => {
    const action = estateActions.get(ad.cubeId);
    if (action && action.departedIds.has(ad.ownerId)) {
      return action.successorId !== null
        ? [{ ...ad, ownerId: action.successorId }]
        : [];
    }
    return emigratedOwnerIds.has(ad.ownerId) ? [] : [ad];
  });

  return {
    cubes: nextCubes,
    citizens: nextCitizens,
    privateAds: nextAds,
    policeRecords: nextPoliceRecords,
    shareOffers: nextShareOffers,
    assetShares: nextAssetShares,
    revertedPlots,
  };
}
