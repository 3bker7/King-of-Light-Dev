// Complaints bundle (2026-12-05), FIX 5: event-driven daily labor matching.
//
// A workplace built, a worker arrived, a job lost, or an 18th birthday
// during the day is matched TODAY — not at month-end. This runs the
// monthly processor's matching rules VERBATIM, only sooner:
//   (a) CV filing for citizens who turned 18 (aging.ts milestone 1 rule;
//       housing requests at 15 stay monthly),
//   (b) crown matching (runLaborMatching) with the monthly processor's
//       job_gained / job_lost memory wrap,
//   (c) private matching (runPrivateLaborMatching) with the same wrap.
// Payroll, wages, taxes and every other monthly duty stay monthly —
// only the MOMENT of matching moves. Re-running on an unchanged world
// is a no-op (matching is deterministic in totalMonths, and attributes
// never change, so a challenger who cannot clear the bar today cannot
// clear it tomorrow either).
import { MIN_WORK_SEEKING_AGE_YEARS, ageYears } from './citizens';
import { runLaborMatching } from './laborOffice';
import { addCitizenMemory } from './personality';
import { runPrivateLaborMatching } from './privateJobs';
import type { Citizen, Cube, PrivateAd, ThemeId } from './types';

export interface DailyLaborMatchingInput {
  citizens: Citizen[];
  cubes: Cube[];
  population: number;
  totalMonths: number;
  privateAds: PrivateAd[];
  /** Live minimum-wage floor (default: the genesis floor inside the sync). */
  minimumWageGold?: number;
  /** Live م4 market factors for the month (fixed within the month, so
   *  the daily ad sync re-derives the same wage — no ratchet). */
  wagePressure?: Partial<Record<ThemeId, number>>;
}

export interface DailyLaborMatchingResult {
  citizens: Citizen[];
  privateAds: PrivateAd[];
  crownAssigned: number;
  privateFilled: number;
  cvsFiled: number;
}

export function runDailyLaborMatching(
  input: DailyLaborMatchingInput
): DailyLaborMatchingResult {
  const totalMonths = Math.max(0, Math.trunc(input.totalMonths));

  // (a) CV filing at adulthood — the aging milestone-1 rule, applied daily so
  // a birthday mid-month is visible to matching the same day.
  let next: Citizen[] = input.citizens.map((c) => ({
    ...c,
    attrs: { ...c.attrs },
    parentIds: c.parentIds
      ? ([c.parentIds[0], c.parentIds[1]] as [number, number])
      : null,
  }));
  let cvsFiled = 0;
  for (const c of next) {
    if (ageYears(c, totalMonths) >= MIN_WORK_SEEKING_AGE_YEARS && !c.cvFiled) {
      c.cvFiled = true;
      c.cvFiledMonth = totalMonths;
      cvsFiled += 1;
    }
  }

  // (b) Crown matching, with the monthly processor's memory wrap.
  const prevCrownJobById = new Map<number, number | null>();
  for (const c of next) {
    prevCrownJobById.set(c.id, c.jobCubeId);
  }
  const laborRes = runLaborMatching(
    next,
    input.cubes,
    input.population,
    totalMonths
  );
  next = laborRes.citizens.map((c) => {
    const prevJob = prevCrownJobById.get(c.id) ?? null;
    if (prevJob === null && c.jobCubeId !== null) {
      return addCitizenMemory(c, {
        month: totalMonths,
        kind: 'job_gained',
        cubeId: c.jobCubeId,
        amount: null,
      });
    }
    if (prevJob !== null && c.jobCubeId === null) {
      return addCitizenMemory(c, {
        month: totalMonths,
        kind: 'job_lost',
        cubeId: prevJob,
        amount: null,
      });
    }
    return c;
  });

  // (c) Private matching, with the same memory wrap.
  const prevPrivJobById = new Map<number, number | null>();
  for (const c of next) {
    prevPrivJobById.set(c.id, c.jobCubeId);
  }
  const privRes = runPrivateLaborMatching({
    cubes: input.cubes,
    citizens: next,
    privateAds: input.privateAds,
    totalMonths,
    minimumWageGold: input.minimumWageGold,
    wagePressure: input.wagePressure,
  });
  next = privRes.citizens.map((c) => {
    const prevJob = prevPrivJobById.get(c.id) ?? null;
    if (prevJob === null && c.jobCubeId !== null) {
      return addCitizenMemory(c, {
        month: totalMonths,
        kind: 'job_gained',
        cubeId: c.jobCubeId,
        amount: null,
      });
    }
    if (prevJob !== null && c.jobCubeId === null) {
      return addCitizenMemory(c, {
        month: totalMonths,
        kind: 'job_lost',
        cubeId: prevJob,
        amount: null,
      });
    }
    return c;
  });

  return {
    citizens: next,
    privateAds: privRes.privateAds,
    crownAssigned: laborRes.assignedCount,
    privateFilled: privRes.filledCount,
    cvsFiled,
  };
}
