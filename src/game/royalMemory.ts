/**
 * Politics substrate — the decree-memory layer (political-economy
 * research note 2026-12-05, §0 foundational ruling made code).
 *
 * §0: there is NO global "policy stance" number, and none may ever
 * feed a citizen decision (م5: the Scale's gauges are descriptive
 * only). Politics reaches decisions exclusively through each citizen's
 * OWN memory of royal acts he personally experienced — a grant that
 * reached him, a take he suffered, a rate shock the whole realm felt,
 * an approval he won — weighted by HIS traits and decaying with age.
 * Two kings issuing identical decrees over different histories get
 * different results, because their peoples' memories differ.
 *
 * This module is pure: it records entries (immutably) and derives
 * readings at read time. It stores NO derived score anywhere, and the
 * one aggregation it offers (summarizePoliticsForDisplay) is a
 * read-time view for a future descriptive dashboard — computed on
 * demand, never persisted, never read by any decision.
 *
 * Every constant below is a م8 battery candidate (the note's rule:
 * directions are research-documented, magnitudes are not adopted
 * until the battery measures them).
 */
import type { Citizen, RoyalActKind, RoyalMemoryEntry } from './types';

/** Hard cap on stored entries per citizen (oldest merged/pruned). */
export const ROYAL_MEMORY_CAP = 24;
/** Entries older than this many months are pruned at record time. */
export const ROYAL_MEMORY_HORIZON_MONTHS = 24;
/** Impact half-life in months: credibility builds slowly, and even a
 * broken covenant's sting halves every 4 months — it never vanishes
 * instantly and never rules forever. */
export const ROYAL_MEMORY_HALF_LIFE_MONTHS = 4;
/** Compliance floor: however black the record, some of the decreed
 * withholding is always remitted (the deterrence baseline). */
export const TAX_COMPLIANCE_FLOOR = 0.35;

const ROYAL_ACT_KINDS: ReadonlySet<string> = new Set<RoyalActKind>([
  'grant_received',
  'take_suffered',
  'rate_raised',
  'rate_eased',
  'land_approved',
  'covenant_kept',
  'covenant_broken',
  'inspection_suffered',
  'elite_grant_witnessed',
]);

/**
 * This module's numeric reading of the two trait axes the decision
 * layer's TRAIT_STRENGTH does not cover (same 5-step convention:
 * strong pole 90, balanced 50, weak pole 20). "Caution" is read off
 * the generosity axis: a tight/stingy citizen guards his money — he
 * is the one who feels a take hardest and commits capital last.
 */
const GENEROSITY_STRENGTH = {
  generous: 20, giving: 35, balanced: 50, tight: 70, stingy: 90,
} as const;
const AMBITION_STRENGTH = {
  ambitious: 90, driven: 70, balanced: 50, easygoing: 35, content: 20,
} as const;

function cautionOf(citizen: Citizen): number {
  const g = citizen.traits?.generosity;
  return (g && GENEROSITY_STRENGTH[g]) || 50;
}
function ambitionOf(citizen: Citizen): number {
  const a = citizen.traits?.ambition;
  return (a && AMBITION_STRENGTH[a]) || 50;
}
function trustOf(citizen: Citizen): number {
  const o = typeof citizen.opinionOfKing === 'number' && Number.isFinite(citizen.opinionOfKing)
    ? citizen.opinionOfKing
    : 0;
  return Math.max(-100, Math.min(100, o));
}

function decayWeight(ageMonths: number): number {
  if (ageMonths <= 0) return 1;
  return Math.pow(0.5, ageMonths / ROYAL_MEMORY_HALF_LIFE_MONTHS);
}

function clampScore(v: number): number {
  return Math.max(-100, Math.min(100, Math.round(v)));
}

// ── Recording ────────────────────────────────────────────────────────

/**
 * Append a royal act to a citizen's memory, immutably. Acts in the
 * same month of the same kind merge (amounts sum) — a month of
 * payroll takes is ONE remembered take, at its real total. Entries
 * past the horizon are pruned and the list is capped (oldest first).
 * A zero/negative amount records nothing (no act, no memory).
 */
export function recordRoyalAct(
  entries: RoyalMemoryEntry[] | undefined,
  month: number,
  kind: RoyalActKind,
  amount: number
): RoyalMemoryEntry[] {
  const m = Math.max(0, Math.trunc(month));
  const amt = Math.floor(amount);
  if (!Number.isFinite(amt) || amt <= 0) {
    return entries ? [...entries] : [];
  }
  const kept: RoyalMemoryEntry[] = [];
  let merged = false;
  for (const e of entries ?? []) {
    if (m - e.month > ROYAL_MEMORY_HORIZON_MONTHS) continue;
    if (!merged && e.month === m && e.kind === kind) {
      kept.push({ month: e.month, kind: e.kind, amount: e.amount + amt });
      merged = true;
    } else {
      kept.push(e);
    }
  }
  if (!merged) kept.push({ month: m, kind, amount: amt });
  kept.sort((a, b) => a.month - b.month);
  return kept.length > ROYAL_MEMORY_CAP
    ? kept.slice(kept.length - ROYAL_MEMORY_CAP)
    : kept;
}

/** Hydrate cleaning: keep only well-formed entries; an empty/absent
 * memory stays absent (undefined) so old saves gain no invented past. */
export function sanitizeRoyalMemoryOnHydrate(
  raw: unknown
): RoyalMemoryEntry[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: RoyalMemoryEntry[] = [];
  for (const e of raw) {
    if (!e || typeof e !== 'object') continue;
    const o = e as { month?: unknown; kind?: unknown; amount?: unknown };
    if (typeof o.kind !== 'string' || !ROYAL_ACT_KINDS.has(o.kind)) continue;
    if (typeof o.month !== 'number' || !Number.isFinite(o.month) || o.month < 0) continue;
    if (typeof o.amount !== 'number' || !Number.isFinite(o.amount) || o.amount <= 0) continue;
    out.push({
      month: Math.trunc(o.month),
      kind: o.kind as RoyalActKind,
      amount: Math.floor(o.amount),
    });
  }
  if (out.length === 0) return undefined;
  out.sort((a, b) => a.month - b.month);
  return out.length > ROYAL_MEMORY_CAP
    ? out.slice(out.length - ROYAL_MEMORY_CAP)
    : out;
}

// ── Derived readings (never stored) ──────────────────────────────────

/** Signed impact of one entry on PERCEIVED SECURITY (note §1). */
function securityImpact(entry: RoyalMemoryEntry): number {
  const a = entry.amount;
  switch (entry.kind) {
    case 'grant_received': return Math.min(24, 4 + a / 10);
    case 'land_approved': return 9;
    case 'covenant_kept': return 10;
    case 'rate_eased': return 4 + Math.min(12, a / 2);
    case 'take_suffered': return -Math.min(24, 4 + a / 10);
    case 'rate_raised': return -(6 + Math.min(18, a));
    case 'inspection_suffered': return -7;
    case 'elite_grant_witnessed': return -9;
    // Credibility breaks fast and heals slowly (Sussman & Yafeh):
    // a broken covenant outweighs even a heavy single take.
    case 'covenant_broken': return -26;
    default: return 0;
  }
}

/** Signed impact of one entry on the JUSTICE balance (note §5). */
function justiceImpact(entry: RoyalMemoryEntry): number {
  const a = entry.amount;
  switch (entry.kind) {
    case 'grant_received': return Math.min(20, 3 + a / 12);
    case 'land_approved': return 6;
    case 'covenant_kept': return 9;
    case 'rate_eased': return 3 + Math.min(10, a / 2);
    // A take at the decreed rate is the law, not an injustice — it
    // stings a little; what corrodes compliance is arbitrariness.
    case 'take_suffered': return -Math.min(8, 1 + a / 25);
    case 'rate_raised': return -(6 + Math.min(18, a));
    case 'inspection_suffered': return -4;
    case 'elite_grant_witnessed': return -10;
    case 'covenant_broken': return -24;
    default: return 0;
  }
}

function weightedSum(
  citizen: Citizen,
  currentMonth: number,
  impact: (e: RoyalMemoryEntry) => number,
  negativeScale: number,
  positiveScale: number
): number {
  const entries = citizen.royalMemory;
  if (!entries || entries.length === 0) return 0;
  let sum = 0;
  for (const e of entries) {
    const raw = impact(e) * decayWeight(currentMonth - e.month);
    sum += raw * (raw < 0 ? negativeScale : positiveScale);
  }
  return sum;
}

/**
 * How safe this citizen feels his wealth is under this king (§1) —
 * from HIS memories only: negative acts are amplified by his caution,
 * positive acts land a little stronger when he already trusts the
 * king, and his standing trust tilts the whole reading. No memory at
 * all reads as the bare tilt (0 for a neutral citizen).
 */
export function perceivedSecurity(citizen: Citizen, currentMonth: number): number {
  const caution = cautionOf(citizen);
  const trust = trustOf(citizen);
  const sum = weightedSum(
    citizen,
    Math.max(0, Math.trunc(currentMonth)),
    securityImpact,
    0.6 + caution / 100,
    0.85 + 0.3 * (Math.max(0, trust) / 100)
  );
  return clampScore(trust * 0.15 + sum);
}

/**
 * The founding gate's question (§1): does this citizen commit capital
 * this month, or defer and keep his liquidity? A citizen who has
 * experienced NO royal act never defers — the substrate is inert
 * until the king acts. With a history, he defers when his perceived
 * security falls below HIS threshold: ambition lowers the bar (he
 * acts despite fear), caution raises it (he needs positive proof).
 */
export function founderDefers(citizen: Citizen, currentMonth: number): boolean {
  if (!citizen.royalMemory || citizen.royalMemory.length === 0) return false;
  // The threshold spans most of the security range on purpose:
  // ambition is the citizen's willingness to act DESPITE fear (the
  // ambitious founder needs only a not-catastrophic record), while
  // caution is his demand for positive proof before he commits.
  const threshold =
    10 - (ambitionOf(citizen) - 50) * 1.0 + (cautionOf(citizen) - 50) * 0.5;
  return perceivedSecurity(citizen, currentMonth) < threshold;
}

/** The fairness balance of this citizen's royal history (§5). */
export function justiceBalance(citizen: Citizen, currentMonth: number): number {
  const trust = trustOf(citizen);
  const sum = weightedSum(
    citizen,
    Math.max(0, Math.trunc(currentMonth)),
    justiceImpact,
    1,
    1
  );
  return clampScore(trust * 0.1 + sum);
}

/**
 * The share of the decreed withholding this payer actually remits
 * (§5: collected = decreed × compliance). Grievances lower it toward
 * the floor; a clean or positive record remits in full — justice can
 * never collect MORE than was decreed.
 */
export function taxCompliance(citizen: Citizen, currentMonth: number): number {
  if (!citizen.royalMemory || citizen.royalMemory.length === 0) return 1;
  const justice = justiceBalance(citizen, currentMonth);
  if (justice >= 0) return 1;
  return Math.max(TAX_COMPLIANCE_FLOOR, 1 + justice / 160);
}

// ── Descriptive display aggregation (م5: read-time only) ────────────

export interface PoliticsDisplaySummary {
  citizensWithMemory: number;
  meanPerceivedSecurity: number;
  meanTaxCompliance: number;
  meanJusticeBalance: number;
}

/**
 * The §9.2 dashboard's data source, in embryo: aggregates over REAL
 * per-citizen memories, computed at read time. It is never stored in
 * the state and no decision reads it — the king may look at it and
 * learn what his rule actually feels like from below.
 */
export function summarizePoliticsForDisplay(
  citizens: readonly Citizen[],
  currentMonth: number
): PoliticsDisplaySummary {
  const m = Math.max(0, Math.trunc(currentMonth));
  let withMemory = 0;
  let sec = 0;
  let comp = 0;
  let jus = 0;
  for (const c of citizens) {
    if (c.royalMemory && c.royalMemory.length > 0) withMemory += 1;
    sec += perceivedSecurity(c, m);
    comp += taxCompliance(c, m);
    jus += justiceBalance(c, m);
  }
  const n = Math.max(1, citizens.length);
  return {
    citizensWithMemory: withMemory,
    meanPerceivedSecurity: Math.round((sec / n) * 10) / 10,
    meanTaxCompliance: Math.round((comp / n) * 1000) / 1000,
    meanJusticeBalance: Math.round((jus / n) * 10) / 10,
  };
}
