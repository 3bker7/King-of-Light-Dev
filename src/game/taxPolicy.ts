import type {
  ProjectTaxStatement,
  TaxPolicy,
  TaxPolicyMode,
} from './types';

export const DEFAULT_TAX_POLICY: TaxPolicy = {
  mode: 'none',
  percent: 0,
};

export const TAX_POLICY_MIN_PERCENT = 0;
export const TAX_POLICY_MAX_PERCENT = 50;
export const TAX_POLICY_STEP = 5;

const VALID_MODES: ReadonlySet<TaxPolicyMode> = new Set(['none', 'grant', 'take']);

// Element 2.1 & H2: Normalize & clamp strictly inside reducer/hydrate (forged 500% -> 50).
export function normalizeTaxPolicy(
  mode: unknown,
  percent: unknown
): TaxPolicy {
  const safeMode: TaxPolicyMode =
    typeof mode === 'string' && VALID_MODES.has(mode as TaxPolicyMode)
      ? (mode as TaxPolicyMode)
      : 'none';
  if (safeMode === 'none') {
    return { mode: 'none', percent: 0 };
  }
  const rawPct =
    typeof percent === 'number' && Number.isFinite(percent) ? percent : 0;
  const clamped = Math.max(
    TAX_POLICY_MIN_PERCENT,
    Math.min(TAX_POLICY_MAX_PERCENT, rawPct)
  );
  const stepped = Math.round(clamped / TAX_POLICY_STEP) * TAX_POLICY_STEP;
  return {
    mode: safeMode,
    percent: Math.max(
      TAX_POLICY_MIN_PERCENT,
      Math.min(TAX_POLICY_MAX_PERCENT, stepped)
    ),
  };
}

export function sanitizeTaxPolicyOnHydrate(raw: unknown): TaxPolicy {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_TAX_POLICY };
  }
  const obj = raw as { mode?: unknown; percent?: unknown };
  return normalizeTaxPolicy(obj.mode, obj.percent);
}

/** V3.97 need taper, shared by every wage-grant path (V3.900):
 * full below middle band (140), linearly to zero at rich entry
 * (420) — same bands as classes. */
export function wageGrantTaperFactor(citizenWealthGold: number): number {
  const wealth = Math.max(0, citizenWealthGold);
  return wealth <= 140 ? 1 : wealth >= 420 ? 0 : (420 - wealth) / 280;
}

export interface WageTaxTransformResult {
  credit: number;
  withheld: number;
  bonus: number;
}

// Element 2.2 & H2: Exact per-holder wage transform with zero rounding leakage.
// take:  credit = round(w * (1 - p/100)); withheld = w - credit (>= 0); credit + withheld === w
// grant: desiredCredit = round(w * (1 + p/100)); bonus = min(availableTreasuryGold, desiredCredit - w);
//        credit = w + bonus; credit - bonus === w
// none:  credit = w, withheld = 0, bonus = 0
export function applyWageTaxTransform(
  grossWage: number,
  policy: TaxPolicy,
  availableTreasuryGold: number = Infinity,
  citizenWealthGold: number = 0
): WageTaxTransformResult {
  const w = Math.max(0, Math.floor(grossWage));
  if (w === 0 || policy.mode === 'none' || policy.percent <= 0) {
    return { credit: w, withheld: 0, bonus: 0 };
  }

  const safePolicy = normalizeTaxPolicy(policy.mode, policy.percent);
  if (safePolicy.mode === 'take') {
    const credit = Math.max(
      0,
      Math.min(w, Math.round(w * (1 - safePolicy.percent / 100)))
    );
    const withheld = w - credit;
    return { credit, withheld, bonus: 0 };
  }

  if (safePolicy.mode === 'grant') {
    const desiredCredit = Math.max(
      w,
      Math.round(w * (1 + safePolicy.percent / 100))
    );
    const taper = wageGrantTaperFactor(citizenWealthGold);
    const desiredBonus = Math.floor((desiredCredit - w) * taper);
    const cap = Number.isFinite(availableTreasuryGold)
      ? Math.max(0, Math.floor(availableTreasuryGold))
      : desiredBonus;
    const bonus = Math.min(cap, desiredBonus);
    return { credit: w + bonus, withheld: 0, bonus };
  }

  return { credit: w, withheld: 0, bonus: 0 };
}

// Element 2.4: Mood of the realm from current taxPolicy.
// take:  -round(percent * (avgCitizenWealth >= 100 ? 0.35 : 0.5))
// grant: +min(10, floor(percent / 2))
// none:  0
export function computeTaxMoodDelta(
  policy: TaxPolicy,
  citizenWealth: number,
  population: number
): number {
  const safe = normalizeTaxPolicy(policy.mode, policy.percent);
  if (safe.mode === 'none' || safe.percent <= 0) return 0;

  if (safe.mode === 'take') {
    const avgCitizenWealth = Math.floor(
      Math.max(0, citizenWealth) / Math.max(1, population)
    );
    const factor = avgCitizenWealth >= 100 ? 0.35 : 0.5;
    return -Math.round(safe.percent * factor);
  }

  if (safe.mode === 'grant') {
    return Math.min(10, Math.floor(safe.percent / 2));
  }

  return 0;
}

// Projected monthly treasury impact for Palace UI preview & Decree logging (signed: + for take, - for grant).
export function projectTaxPolicyMonthlyImpact(
  policy: TaxPolicy,
  grossPayrollBase: number
): number {
  const safe = normalizeTaxPolicy(policy.mode, policy.percent);
  const gross = Math.max(0, Math.floor(grossPayrollBase));
  if (safe.mode === 'none' || safe.percent <= 0 || gross === 0) return 0;
  const amount = Math.round((gross * safe.percent) / 100);
  return safe.mode === 'take' ? amount : -amount;
}

/**
 * V3.306 — one honest tax-collection view for the project tax
 * statement. The monthly settlement already measured due /
 * compliance / collected / uncollected / reserve per project; this
 * view only splits WHY part was not collected, from the same stored
 * numbers: the compliance shortfall (due minus compliant due — the
 * kingdom-wide compliance share, one percent for every project,
 * never below 45%) and the reserve shortfall (compliant due minus
 * collected — the owner's protected reserve is never taxed). Rows
 * from older saves carry no compliant due, so their split is
 * declared unknown, never guessed. Uncollected tax is not carried
 * as a debt into next month and is never minted: next month's due
 * is measured fresh (8 + 2 per actual employee). No tax number or
 * collection logic changes here.
 */
export interface TaxCollectionView {
  projects: number;
  dueGold: number;
  collectedGold: number;
  uncollectedGold: number;
  /** Uncollected because compliance is below 100%. */
  complianceShortfallGold: number;
  /** Uncollected because the owner's reserve is protected. */
  reserveShortfallGold: number;
  /** Uncollected whose split older saves did not record. */
  unknownSplitGold: number;
  linesAr: string[];
}

export function taxCollectionView(
  statements: readonly ProjectTaxStatement[] | undefined
): TaxCollectionView {
  const rows = statements ?? [];
  let dueGold = 0;
  let collectedGold = 0;
  let complianceShortfallGold = 0;
  let reserveShortfallGold = 0;
  let unknownSplitGold = 0;
  for (const row of rows) {
    dueGold += row.dueGold;
    collectedGold += row.collectedGold;
    if (typeof row.compliantDueGold === 'number') {
      complianceShortfallGold += Math.max(0, row.dueGold - row.compliantDueGold);
      reserveShortfallGold += Math.max(0, row.compliantDueGold - row.collectedGold);
    } else {
      unknownSplitGold += Math.max(0, row.dueGold - row.collectedGold);
    }
  }
  const uncollectedGold = Math.max(0, dueGold - collectedGold);
  const linesAr: string[] = [];
  if (rows.length === 0) {
    linesAr.push(
      'مفيش مشاريع خاصة اتفرضت عليها ضريبة الشهر اللي\nفات، فمفيش جباية ولا غير محصّل.'
    );
  } else {
    linesAr.push(
      `المستحق ${dueGold} ذهب، اتحصّل فعلًا ${collectedGold} ذهب، وغير المحصّل ${uncollectedGold} ذهب.`
    );
    if (complianceShortfallGold > 0) {
      linesAr.push(
        `من غير المحصّل: ${complianceShortfallGold} ذهب بسبب نسبة الامتثال\n— نسبة واحدة للمملكة كلها على كل المشاريع،\nبتتأثر بروح الضريبة وقدرة الإدارة والإكراه، وأقلها 45%.`
      );
    }
    if (reserveShortfallGold > 0) {
      linesAr.push(
        `ومن غير المحصّل: ${reserveShortfallGold} ذهب لأن احتياطي المالك\nمحمي ومش بيتفرض عليه ضريبة أبدًا — الخصم\nمن اللي فوق الاحتياطي بس.`
      );
    }
    if (unknownSplitGold > 0) {
      linesAr.push(
        `و${unknownSplitGold} ذهب غير محصّل من كشف قديم\nمش مسجل سببه، فمش هنخمّن تقسيمه.`
      );
    }
    linesAr.push(
      'غير المحصّل مش بيترحّل دين للشهر الجاي ومش\nبيتصنع من العدم — مستحق كل شهر بيتحسب\nمن جديد: 8 ذهب + 2 ذهب عن\nكل موظف فعلي.'
    );
  }
  return {
    projects: rows.length,
    dueGold,
    collectedGold,
    uncollectedGold,
    complianceShortfallGold,
    reserveShortfallGold,
    unknownSplitGold,
    linesAr,
  };
}
