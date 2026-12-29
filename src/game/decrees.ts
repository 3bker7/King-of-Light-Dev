import { computeMonthlyPayroll } from './payroll';
import { formatGoldAmountAr } from './silver';
import type {
  Cube,
  Decree,
  DecreeKind,
  LastMonthStats,
  PayrollRecord,
  PrivateAd,
  TaxPolicyMode,
} from './types';

export const MAX_DECREES = 40;
export const LONG_TERM_ACTUAL_AR = 'لسه الأثر بيبان مع الوقت.';


/**
 * Mega-audit Tier 6 (F4): deterministic reseed for the offline path —
 * sets the counter to EXACTLY the highest suffix among the decrees
 * being restored, so a replayed restore mints identical ids.
 */
function maxDecreeSeq(decrees: readonly Decree[] | undefined): number {
  let max = 1;
  if (Array.isArray(decrees)) {
    for (const d of decrees) {
      if (d && typeof d.id === 'string') {
        const match = /^dec-\d+-(\d+)/.exec(d.id);
        if (match) {
          const seq = Number(match[1]);
          if (Number.isFinite(seq) && seq > max) max = seq;
        }
      }
    }
  }
  return max;
}

/** Kept for save-path compatibility; ids now derive from the decree
 * list itself, so no module counter can leak across kingdoms/reruns. */
export function reseedDecreeCounter(_decrees: readonly Decree[] | undefined): void {}

export interface LogDecreeInput {
  month: number;
  kind: DecreeKind;
  labelAr: string;
  projectedAr: string;
  projectedValue: number | null;
  taxMode?: TaxPolicyMode;
}

// Element 3.2 & H3: Frozen projections created ONLY inside reducer decision actions.
// Never trims unmeasured decrees before month boundary measurement (trim happens after measurement,
// and only caps above MAX_DECREES dropping the oldest entries).
export function logDecree(
  existing: Decree[],
  input: LogDecreeInput
): Decree[] {
  // V3.688: the same advisor recommendation clicked again in the
  // same month is the same decision, not a new one — the register
  // showed it 4x in month 6 (Instinct V3.682). Identical
  // month/kind/label/projection advisor entries log once; other
  // kinds (land, loan, tax) are real repeated acts, never deduped.
  if (
    input.kind === 'advisor_action' &&
    existing.some(
      (d) =>
        d.kind === 'advisor_action' &&
        d.month === Math.max(0, Math.trunc(input.month)) &&
        d.labelAr === input.labelAr &&
        d.projectedAr === input.projectedAr
    )
  ) {
    return existing;
  }
  const entry: Decree = {
    id: `dec-${input.month}-${maxDecreeSeq(existing) + 1}`,
    month: Math.max(0, Math.trunc(input.month)),
    kind: input.kind,
    labelAr: input.labelAr,
    projectedAr: input.projectedAr,
    projectedValue: input.projectedValue,
    actualValue: null,
    actualAr: null,
    ...(input.taxMode !== undefined ? { taxMode: input.taxMode } : {}),
  };
  return [...existing, entry];
}

// Element 3.3 & H3: Single actuals-writer, invoked ONCE per month boundary BEFORE trimming.
// Writes actualValue & actualAr strictly once (only when d.actualAr === null and d.month === monthJustEnded).
// Never mutates projectedAr, projectedValue, or already-measured decrees.
export function measureDecreeActuals(
  decrees: Decree[],
  monthJustEnded: number,
  lastMonthStats: LastMonthStats,
  observedSatisfaction: number
): Decree[] {
  if (decrees.length === 0) return decrees;
  let changed = false;

  const next = decrees.map((d) => {
    if (d.actualAr !== null) return d;
    if (d.month !== monthJustEnded) return d;

    changed = true;
    if (d.kind === 'tax_policy') {
      const mode = d.taxMode ?? 'none';
      const actualValue =
        mode === 'take'
          ? lastMonthStats.taxWithheld
          : mode === 'grant'
            ? -lastMonthStats.grantsPaid
            : 0;
      const signPrefix = actualValue > 0 ? '+' : '';
      return {
        ...d,
        actualValue,
        actualAr: `الفعلي: ${signPrefix}${formatGoldAmountAr(Math.abs(actualValue))}، ومزاج الشعب ${observedSatisfaction} من 100`,
      };
    }

    const unmetFood = Math.max(0, Math.trunc(lastMonthStats.unmetFood ?? 0));
    const projectsClosed = Math.max(0, Math.trunc(lastMonthStats.projectsClosed ?? 0));
    return {
      ...d,
      actualValue: observedSatisfaction,
      actualAr: [
        `آخر الشهر: رضا الشعب ${observedSatisfaction} من 100.`,
        `أكل ناقص: ${unmetFood} وحدة، مشاريع مقفولة: ${projectsClosed}.`,
      ].join('\n'),
    };
  });

  return changed ? next : decrees;
}

// H3: Always called AFTER measureDecreeActuals so current month's unmeasured decrees are never dropped prematurely.
export function trimDecrees(
  decrees: Decree[],
  cap: number = MAX_DECREES
): Decree[] {
  if (decrees.length <= cap) return decrees;
  return decrees.slice(decrees.length - cap);
}

export function sanitizeDecreesOnHydrate(raw: Decree[] | undefined): Decree[] {
  if (!Array.isArray(raw)) return [];
  let nextSeq = maxDecreeSeq(raw);
  const seenIds = new Set<string>();
  const cleaned: Decree[] = [];
  for (const d of raw) {
    if (!d || typeof d !== 'object' || typeof d.id !== 'string') continue;
    const month =
      typeof d.month === 'number' && Number.isFinite(d.month)
        ? Math.max(0, Math.trunc(d.month))
        : 0;
    let id = d.id;
    if (!id || seenIds.has(id)) {
      nextSeq += 1;
      id = `dec-${month}-${nextSeq}`;
    }
    seenIds.add(id);
    // V3.688: collapse identical advisor repeats already saved
    // before the logDecree dedupe, keeping the first entry.
    if (
      d.kind === 'advisor_action' &&
      cleaned.some(
        (c) =>
          c.kind === 'advisor_action' &&
          c.month === month &&
          c.labelAr === d.labelAr &&
          c.projectedAr === d.projectedAr
      )
    ) {
      continue;
    }
    cleaned.push({
      id,
      month,
      kind: d.kind,
      labelAr: typeof d.labelAr === 'string' ? d.labelAr : '',
      projectedAr: typeof d.projectedAr === 'string' ? d.projectedAr : '',
      projectedValue:
        typeof d.projectedValue === 'number' && Number.isFinite(d.projectedValue)
          ? d.projectedValue
          : null,
      actualValue:
        typeof d.actualValue === 'number' && Number.isFinite(d.actualValue)
          ? d.actualValue
          : null,
      actualAr: typeof d.actualAr === 'string' ? d.actualAr : null,
      ...(d.taxMode !== undefined ? { taxMode: d.taxMode } : {}),
    });
  }
  return trimDecrees(cleaned);
}

// Shared selector used by BOTH Palace UI tax preview (Element 2.5) and SET_TAX_POLICY decree projection (Element 3.2).
export function getGrossPayrollBase(input: {
  lastPayroll: PayrollRecord | null;
  cubes: Cube[];
  population: number;
  privateAds: PrivateAd[];
}): number {
  const filledPrivateWages = input.privateAds.reduce(
    (sum, ad) => (ad.filledBy !== null ? sum + Math.max(0, Math.floor(ad.wage)) : sum),
    0
  );
  if (input.lastPayroll && input.lastPayroll.due > 0) {
    return input.lastPayroll.due + filledPrivateWages;
  }
  return computeMonthlyPayroll(input.cubes, input.population).due + filledPrivateWages;
}
