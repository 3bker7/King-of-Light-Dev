/**
 * System / update notices (owner ruling 2026-12-05 23:45, decision 136).
 *
 * The «إشعارات» panel renders SYSTEM NOTICES stored as DATA in the
 * kingdom's own record — `state.systemNotices` (SystemNoticeRecord,
 * src/game/types.ts). The first such notice announces the level-2
 * materials grant (kind 'level2_grant', checkable: true): the player
 * taps «فحص» and App dispatches the reducer action CHECK_LEVEL2_GRANT;
 * the outcome rides the transient `state.level2GrantCheckResult` and
 * the panel reports it («تم الاستلام» when already credited).
 *
 * OWNERSHIP (the seam, read this before touching anything here):
 *  - The RECORD + the claim-check LOGIC live on the grant branch
 *    (sandbox/level2-grant, src/game/level2Grant.ts): buildLevel2GrantNotice,
 *    creditLevel2Grant, ensureLevel2Grant, the hydrate sanitizers, the
 *    CHECK_LEVEL2_GRANT reducer case, the save serialization. NOTHING
 *    of that is built here and nothing here may duplicate it.
 *  - The TYPE CONTRACT lives in src/game/types.ts and is SHARED: the
 *    three grant interfaces (Level2GrantRecord, Level2GrantCheckResult,
 *    SystemNoticeRecord) + the GameState / PersistedSaveData fields
 *    were applied to this branch VERBATIM from the grant branch, so the
 *    adoption merge takes them once with no conflict. The GameAction
 *    union variant CHECK_LEVEL2_GRANT is likewise mirrored verbatim;
 *    the reducer case itself arrives with the grant branch.
 *  - THIS module is the panel side only: the notice id, the «فحص»
 *    label rule (a notice carries the button iff checkable), and the
 *    Arabic line for each claim-check outcome.
 *  - PRE-ADOPTION (this branch alone): the reducer has no
 *    CHECK_LEVEL2_GRANT case yet, so the dispatch falls through the
 *    reducer's default (returns state unchanged — verified by test);
 *    and state.systemNotices is undefined without the grant, so no
 *    notice is shown. The button cannot fire before the grant exists.
 *
 * This module is pure (no Firebase import, no React, no GameState
 * import — type imports only): the panel renders, App dispatches.
 */
import type {
  Level2GrantCheckResult,
  SystemNoticeRecord,
} from './types';

/** The level-2 materials grant notice id (grant branch, level2Grant.ts). */
export const LEVEL2_GRANT_NOTICE_ID = 'level2-materials-grant';

/** The claim-check button's label for a checkable notice. */
export const SYSTEM_NOTICE_CHECK_LABEL_AR = 'فحص';

/**
 * A notice carries the «فحص» claim-check button iff it is checkable.
 * Non-checkable notices (none exist yet) render as information only.
 */
export function isCheckableNotice(notice: SystemNoticeRecord): boolean {
  return notice.checkable === true;
}

/** Arabic result line shown under the notice after the check runs. */
export const GRANT_CLAIM_RESULT_AR: Record<Level2GrantCheckResult, string> = {
  granted: 'تم منح مواد المستوى الثاني — تحقّق من مخزونك.',
  already_received: 'تم الاستلام — المنحة في مخزونك بالفعل.',
  not_entitled: 'المنحة للمستوى الثاني — أكمل أهداف المستوى الأول أولًا.',
  entitled_uncredited:
    'المنحة مستحقة ولم تُستلم بعد — اضغط «فحص» للاستلام.',
};

/** The line the panel shows for a claim-check outcome, if any. */
export function grantClaimResultAr(
  result: Level2GrantCheckResult | undefined
): string | null {
  if (typeof result !== 'string') return null;
  return GRANT_CLAIM_RESULT_AR[result] ?? null;
}
