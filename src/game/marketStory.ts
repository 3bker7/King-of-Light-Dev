// «السوق يعضّ بالدفتر» (4-ج): the market-story / forensic audit log.
//
// The board's rule: a price that explodes WITHOUT a recorded cause
// chain is a defect the gate rejects, not a feature. So entries are
// built by the same code paths that move prices and settle
// bankruptcies, from the measured values of that exact moment —
// stock at close, days of cover, the rollover's own three components
// (reversion / trade pressure / daily fluctuation), the ceiling the
// scarcity band actually applied. Nothing here invents a narrative:
// a builder that cannot name its numbers does not get called.
import { PRICE_BANDS, TRADED_RESOURCES } from './constants';
import { daysCountAr, unitsCountAr, unitsOfAr } from './countNounAr';
import { scarcityCeilingMultiplier, type BourseMoveDetail } from './economy';
import { STRINGS } from './strings';
import type {
  MarketStoryEntry,
  MarketStoryKind,
  TradedResourceKey,
} from './types';

/** Board 4-ج threshold: a daily move at or beyond ±15% is a story. */
export const MARKET_STORY_MOVE_THRESHOLD_PCT = 15;
/** The log is a reading surface, not an archive: the last 200 events. */
export const MARKET_STORY_CAP = 200;

function fmt1(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

function fmt2(n: number): string {
  const r = Math.round(n * 100) / 100;
  return Number.isInteger(r) ? String(r) : String(r);
}

function signed(n: number): string {
  return `${n >= 0 ? '+' : '−'}${fmt1(Math.abs(n))}`;
}

/** Cover days counted («3 أيام»); a fraction stays singular («0.8 يوم»). */
function coverDaysAr(n: number): string {
  return Number.isInteger(n) ? daysCountAr(n) : `${fmt1(n)} يوم`;
}

export interface StoryContext {
  day: number;
  month: number;
  /** The good's warehouse stock at the day's close (the bourse snapshot). */
  stockOf: (resource: TradedResourceKey) => number;
}

/**
 * Price-move entries: every move at or beyond the board's threshold,
 * with the rollover's own decomposition as the cause chain.
 */
export function buildPriceMoveEntries(
  moves: readonly BourseMoveDetail[],
  ctx: StoryContext
): MarketStoryEntry[] {
  const out: MarketStoryEntry[] = [];
  for (const m of moves) {
    if (Math.abs(m.percentChange) < MARKET_STORY_MOVE_THRESHOLD_PCT) continue;
    const causes: string[] = [];
    if (m.coverDays !== null) {
      causes.push(`تغطية المخزون: ${coverDaysAr(m.coverDays)}`);
    }
    causes.push(`مخزون المملكة عند الإغلاق: ${unitsCountAr(ctx.stockOf(m.resource))}`);
    causes.push(`عودة نحو القيمة الأساسية: ${signed(m.reversionComponent)} ذهب`);
    causes.push(`ضغط التداول (بيع/شراء): ${signed(m.pressureComponent)} ذهب`);
    causes.push(`تذبذب السوق اليومي: ${signed(m.noiseComponent)} ذهب`);
    out.push({
      day: ctx.day,
      month: ctx.month,
      kind: 'price_move',
      resource: m.resource,
      causes,
      textAr:
        m.percentChange >= 0
          ? STRINGS.marketStory.priceMoveUp(
              m.resource,
              m.previousPrice,
              m.newPrice,
              Math.round(m.percentChange)
            )
          : STRINGS.marketStory.priceMoveDown(
              m.resource,
              m.previousPrice,
              m.newPrice,
              Math.round(m.percentChange)
            ),
    });
  }
  return out;
}

/**
 * Scarcity entries: a good ENTERS extreme scarcity when its cover
 * crosses below 1 day, or its ceiling first reaches the hard 2.0 cap.
 * Crossing-based (not level-based), so a good that stays scarce for a
 * month writes one entry, not thirty.
 */
export function buildScarcityEntries(
  prevCover: Partial<Record<TradedResourceKey, number>>,
  nextCover: Partial<Record<TradedResourceKey, number>>,
  level: 1 | 2,
  ctx: StoryContext
): MarketStoryEntry[] {
  const baseHi = level === 2 ? PRICE_BANDS.level2.hi : PRICE_BANDS.level1.hi;
  const out: MarketStoryEntry[] = [];
  for (const resource of TRADED_RESOURCES) {
    const next = nextCover[resource];
    if (typeof next !== 'number' || !Number.isFinite(next)) continue;
    const prev = prevCover[resource];
    const prevVal =
      typeof prev === 'number' && Number.isFinite(prev)
        ? prev
        : Number.POSITIVE_INFINITY;
    const ceiling = scarcityCeilingMultiplier(next, baseHi);
    const prevCeiling = scarcityCeilingMultiplier(
      prevVal === Number.POSITIVE_INFINITY ? 999 : prevVal,
      baseHi
    );
    const crossedCritical = prevVal >= 1 && next < 1;
    const reachedCap = ceiling >= 2 && prevCeiling < 2;
    if (!crossedCritical && !reachedCap) continue;
    out.push({
      day: ctx.day,
      month: ctx.month,
      kind: 'scarcity',
      resource,
      causes: [
        `تغطية المخزون: ${coverDaysAr(next)} (كانت ${prevVal === Number.POSITIVE_INFINITY ? 'غير مقاسة' : coverDaysAr(prevVal)})`,
        `مخزون المملكة عند الإغلاق: ${unitsCountAr(ctx.stockOf(resource))}`,
      ],
      textAr: STRINGS.marketStory.scarcity(
        resource,
        Math.round(next * 10) / 10
      ),
    });
  }
  return out;
}

/** Append entries, keeping only the newest MARKET_STORY_CAP. */
export function appendMarketStory(
  log: readonly MarketStoryEntry[],
  entries: readonly MarketStoryEntry[]
): MarketStoryEntry[] {
  if (entries.length === 0) return log as MarketStoryEntry[];
  const next = [...log, ...entries];
  return next.length > MARKET_STORY_CAP
    ? next.slice(next.length - MARKET_STORY_CAP)
    : next;
}

const STORY_KINDS: readonly MarketStoryKind[] = [
  'price_move',
  'scarcity',
  'illiquid',
  'insolvent',
  'liquidated',
];

/**
 * Hydrate whitelist for the story log: well-formed entries only, real
 * resources only, bounded strings, capped at the ring size. A forged
 * entry can invent neither a crash nor a bankruptcy — and even a valid
 * entry is display-only data: no decision system reads this log.
 */
/**
 * V3.826: old saves carry the liquidation unsold cause joined on one
 * line with raw English resource keys. Rebuild it from its own saved
 * amounts/keys into Arabic short lines; unknown keys are declared,
 * never shown raw, and unparsable text is left exactly as saved.
 */
function rebuildUnsoldCauseAr(cause: string): string {
  const title = 'بضاعة لم تُبع وبقيت للإنقاذ:';
  const names = STRINGS.resources as Record<string, string>;
  const extra: Record<string, string> = { meal: 'وجبة', drink: 'مشروب' };
  // V3.1985: quantities name their units in every rebuilt form.
  if (cause.startsWith(`${title} `) && !cause.includes('\n')) {
    const parts = cause.slice(title.length + 1).split('، ');
    const lines: string[] = [];
    for (const part of parts) {
      const m = /^(\d+(?:\.\d+)?) (\S+)$/.exec(part.trim());
      if (!m) return cause;
      lines.push(
        unitsOfAr(Number(m[1]), names[m[2]] ?? extra[m[2]] ?? 'سلعة غير معروفة')
      );
    }
    return [title, ...lines].join('\n');
  }
  // Multi-line bare form saved since V3.826 («5 القمح» per line):
  // rebuild each bare line with its units; anything else is left
  // exactly as saved.
  if (cause.startsWith(`${title}\n`)) {
    const known = new Set([
      ...Object.values(names),
      ...Object.values(extra),
      'سلعة غير معروفة',
    ]);
    const lines: string[] = [];
    for (const line of cause.slice(title.length + 1).split('\n')) {
      const m = /^(\d+(?:\.\d+)?) (.+)$/.exec(line.trim());
      if (!m) return cause;
      // V3.2011: saves since V3.1985 carry «2 وحدتان وجبة» — the
      // dual kept its ن before the governed name; rebuild those
      // lines too, anything unknown stays exactly as saved.
      const governed = m[2].trim().replace(/^(?:وحدة|وحدتان|وحدتين|وحدات) /, '');
      if (!known.has(governed)) return cause;
      lines.push(unitsOfAr(Number(m[1]), governed));
    }
    return [title, ...lines].join('\n');
  }
  return cause;
}

export function sanitizeMarketStoryOnHydrate(raw: unknown): MarketStoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: MarketStoryEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const e = item as Record<string, unknown>;
    const day = e.day;
    const month = e.month;
    const kind = e.kind;
    const textAr = e.textAr;
    if (typeof day !== 'number' || !Number.isFinite(day) || day < 0) continue;
    if (typeof month !== 'number' || !Number.isFinite(month) || month < 0)
      continue;
    if (typeof kind !== 'string' || !STORY_KINDS.includes(kind as MarketStoryKind))
      continue;
    if (typeof textAr !== 'string' || textAr.length === 0) continue;
    const causes: string[] = [];
    if (Array.isArray(e.causes)) {
      for (const c of e.causes) {
        if (typeof c === 'string' && c.length > 0) {
          causes.push(rebuildUnsoldCauseAr(c.slice(0, 200)));
        }
        if (causes.length >= 8) break;
      }
    }
    const entry: MarketStoryEntry = {
      day: Math.floor(day),
      month: Math.floor(month),
      kind: kind as MarketStoryKind,
      causes,
      textAr: textAr.slice(0, 300),
    };
    if (
      typeof e.resource === 'string' &&
      (TRADED_RESOURCES as readonly string[]).includes(e.resource)
    ) {
      entry.resource = e.resource as TradedResourceKey;
    }
    if (typeof e.cubeId === 'number' && Number.isFinite(e.cubeId)) {
      entry.cubeId = Math.floor(e.cubeId);
    }
    if (typeof e.ownerId === 'number' && Number.isFinite(e.ownerId)) {
      entry.ownerId = Math.floor(e.ownerId);
    }
    out.push(entry);
  }
  return out.length > MARKET_STORY_CAP
    ? out.slice(out.length - MARKET_STORY_CAP)
    : out;
}
