/**
 * Level-2 materials grant — RETROACTIVE (owner ruling 2026-12-05
 * 23:45, decision 136 in the Scribe's book).
 *
 * On reaching LEVEL 2 a kingdom receives +500 of EVERY raw material —
 * a milestone grant. By the owner's dynamic-updates law applied to
 * rewards, the grant is retroactive and automatic: a silent migration
 * on load credits any kingdom already at level >= 2 whose real record
 * does not yet show the credit. Nobody restarts, nobody is skipped.
 *
 * The «فحص» claim-check (the fallback button beside the «إشعارات»
 * notice) verifies entitlement against the REAL record — level
 * reached + grant-not-yet-credited: if the automatic mechanism missed
 * the player, pressing it grants IMMEDIATELY; if already credited it
 * reports «تم الاستلام» and grants NOTHING. It can never double-pay,
 * because the credit writes the record in the same step that pays.
 *
 * The grant is a system milestone grant by owner ruling: it is
 * recorded visibly in the kingdom ledger as a grant and announced as
 * a system notice (data in state; the «إشعارات» panel displays it).
 * It is NOT a market mint: no gold is created, and the goods are
 * bounded by MAX_WAREHOUSE_STOCK like every warehouse write. The one
 * conservation-sensitive good is hide: its slaughter-cycle cap at
 * hydrate takes this grant as a documented source (gameState.ts
 * passes the credited amount into capHideToDocumentedCycles), so a
 * granted hide is never confiscated on reload — and a forged hide
 * beyond cycles + grant is still cut.
 */
import { appendGoldLedgerEntry } from './goldLedger';
import { MAX_WAREHOUSE_STOCK } from './constants';
import type {
  GameState,
  Level2GrantCheckResult,
  Level2GrantRecord,
  ResourceKey,
  SystemNoticeRecord,
} from './types';

export const LEVEL2_GRANT_AMOUNT = 500;
export const LEVEL2_GRANT_NOTICE_ID = 'level2-materials-grant';

/**
 * The raw-material set, enumerated from the game's real resource
 * definitions (types.ts ResourceKey / constants.ts ALL_RESOURCES):
 * every good a kingdom obtains DIRECTLY from land, sea and herds —
 * harvested crops and fruit, fished fish, well water, pasture meat,
 * felled wood, quarried stone, mined iron / copper / gold ore / gems,
 * drilled oil, picked cotton and flax, and the pasture's raw hide
 * (chains.ts GOODS_FAMILY_BY_RESOURCE: 'raw_material').
 *
 * Excluded — manufactured goods, each the output of a transforming
 * recipe that consumes another warehouse good: flour (mill), bread
 * (bakery), cloth (weaver), clothes (factory), leather (tannery),
 * shoes (shoe workshop), tools (smith / carpenter / workshop),
 * jewelry (jeweler). Granting those would mint finished products,
 * not raw materials.
 */
export const RAW_MATERIALS: readonly ResourceKey[] = [
  'fish',
  'crops',
  'wheat',
  'fruit',
  'lamb',
  'beef',
  'wood',
  'water',
  'stone',
  'iron',
  'copper',
  'goldOre',
  'gem',
  'oil',
  'cotton',
  'flax',
  'hide',
];

export const LEVEL2_GRANT_NOTICE_TITLE_AR = 'منحة المستوى الثاني';
export const LEVEL2_GRANT_NOTICE_BODY_AR =
  'تحديث: بمناسبة بلوغ مملكتك المستوى الثاني، أُضيف إلى مخزن المملكة +500 من كل مادة خام (خشب وحديد ونحاس وكل المواد الخام). إن لم تصلك المنحة تلقائيًا فاضغط «فحص» لاستلامها حالًا.';
export const LEVEL2_GRANT_LEDGER_LABEL_AR =
  'منحة المستوى الثاني — +500 من كل مادة خام (قرار المالك 136)';

/** Reads the REAL record: what a «فحص» press would find. */
export function checkLevel2Grant(state: GameState): Level2GrantCheckResult {
  if (state.level2Grant?.credited === true) return 'already_received';
  if (state.level !== 2) return 'not_entitled';
  return 'entitled_uncredited';
}

export function buildLevel2GrantNotice(day: number): SystemNoticeRecord {
  return {
    id: LEVEL2_GRANT_NOTICE_ID,
    kind: 'level2_grant',
    titleAr: LEVEL2_GRANT_NOTICE_TITLE_AR,
    bodyAr: LEVEL2_GRANT_NOTICE_BODY_AR,
    day,
    checkable: true,
  };
}

/**
 * Credits the grant iff entitled and not yet credited. Idempotent by
 * construction: the record is written in the same step that pays, so
 * any later call — automatic or «فحص» — sees 'already_received' and
 * pays nothing.
 */
export function creditLevel2Grant(
  state: GameState,
  via: 'auto' | 'check'
): { state: GameState; result: Level2GrantCheckResult } {
  const entitlement = checkLevel2Grant(state);
  if (entitlement !== 'entitled_uncredited') {
    return { state, result: entitlement };
  }
  const warehouse = { ...state.warehouse };
  for (const resource of RAW_MATERIALS) {
    warehouse[resource] = Math.min(
      MAX_WAREHOUSE_STOCK,
      (warehouse[resource] ?? 0) + LEVEL2_GRANT_AMOUNT
    );
  }
  const record: Level2GrantRecord = {
    credited: true,
    day: state.day,
    via,
    amountPerMaterial: LEVEL2_GRANT_AMOUNT,
  };
  const notices = state.systemNotices ?? [];
  const systemNotices = notices.some((n) => n.id === LEVEL2_GRANT_NOTICE_ID)
    ? notices
    : [...notices, buildLevel2GrantNotice(state.day)];
  return {
    state: {
      ...state,
      warehouse,
      level2Grant: record,
      systemNotices,
      ledger: appendGoldLedgerEntry(
        state.ledger,
        state.day,
        'gift',
        LEVEL2_GRANT_AMOUNT * RAW_MATERIALS.length,
        LEVEL2_GRANT_LEDGER_LABEL_AR
      ),
    },
    result: 'granted',
  };
}

/**
 * The retroactive automatic migration: credits a level-2 kingdom
 * whose record lacks the grant; a no-op (same object) otherwise.
 */
export function ensureLevel2Grant(state: GameState): GameState {
  return creditLevel2Grant(state, 'auto').state;
}

/** Hydrate sanitizer for the persisted grant record: only the exact
 *  credited shape survives; anything else reads as not-credited (the
 *  migration then re-credits an entitled kingdom — never a forged
 *  record blocking a real grant, never a forged record faking one:
 *  a record that survives this shape check IS the entitlement proof
 *  the whole feature reads, and the save's integrity stamp guards it
 *  upstream exactly like every other persisted field). */
export function sanitizeLevel2GrantOnHydrate(
  raw: unknown
): Level2GrantRecord | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const row = raw as Record<string, unknown>;
  if (row.credited !== true) return undefined;
  if (row.amountPerMaterial !== LEVEL2_GRANT_AMOUNT) return undefined;
  if (row.via !== 'auto' && row.via !== 'check') return undefined;
  const day =
    typeof row.day === 'number' && Number.isFinite(row.day)
      ? Math.max(0, Math.floor(row.day))
      : 0;
  return {
    credited: true,
    day,
    via: row.via,
    amountPerMaterial: LEVEL2_GRANT_AMOUNT,
  };
}

/** Hydrate sanitizer for persisted system notices. */
export function sanitizeSystemNoticesOnHydrate(
  raw: unknown
): SystemNoticeRecord[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: SystemNoticeRecord[] = [];
  for (const item of raw) {
    if (typeof item !== 'object' || item === null) continue;
    const row = item as Record<string, unknown>;
    if (row.kind !== 'level2_grant' || typeof row.id !== 'string') continue;
    out.push({
      id: row.id.slice(0, 64),
      kind: 'level2_grant',
      titleAr:
        typeof row.titleAr === 'string' && row.titleAr.length > 0
          ? row.titleAr.slice(0, 120)
          : LEVEL2_GRANT_NOTICE_TITLE_AR,
      bodyAr:
        typeof row.bodyAr === 'string' && row.bodyAr.length > 0
          ? row.bodyAr.slice(0, 600)
          : LEVEL2_GRANT_NOTICE_BODY_AR,
      day:
        typeof row.day === 'number' && Number.isFinite(row.day)
          ? Math.max(0, Math.floor(row.day))
          : 0,
      checkable: row.checkable === true,
    });
    if (out.length >= 20) break;
  }
  return out.length > 0 ? out : undefined;
}
