/**
 * Personal actionable notifications (owner addition 2026-12-05 23:28, folded
 * into the «إشعارات» build, decision 125).
 *
 * The «إشعارات» panel hosts TWO streams:
 *  (a) developer news broadcasts (src/game/devNews.ts), and
 *  (b) THIS stream — anything awaiting the king's action, each item carrying
 *      the exact surface where he acts (accept/reject/reply/collect).
 *
 * Sources that exist in this tree (nothing invented):
 *  - unread office faxes — the in-game messages (local GameState, ZERO
 *    reads, always live). Target: the advisor.
 *  - pending incoming embassy proposals (hostUid == me, status 'pending')
 *    — a friend/alliance request AND the inter-kingdom contract awaiting
 *    his confirmation (accept/reject). There is no standalone contracts
 *    system in this tree; embassy agreements ARE the contracts. When one
 *    lands, it feeds this same aggregator through the same source shape.
 *    Target: the embassies surface.
 *  - collectable gold: pending market-claim gold and pending embassy-payment
 *    gold. Target: the market / embassies surface (collect).
 *
 * PURE module (no Firebase import, no React): the builder takes already-
 * fetched state and returns items. The online sources are refreshed by the
 * light fetch in src/net/actionNotifications.ts (panel open only) and by
 * the session hydration + the embassies/market refreshes that already run
 * for their own surfaces. NOTHING here fetches.
 *
 * QUOTA: the badge's fax component is live local state (0 reads); the
 * online components are App state, refreshed at session hydration (the
 * sign-in block already fetches these same three sources), at panel open
 * (the light fetch), and by the embassies/market refreshes for their own
 * surfaces — zero extra reads for the badge itself. A proposal published
 * after the last refresh is discovered at the next panel open, exactly
 * like a dev-news broadcast. No snapshot is persisted: the App state IS
 * the last-known state, re-hydrated at every sign-in.
 */
import type { EmbassyAgreement } from '../net/worldTypes';
import { formatSilverAr } from './silver';
import type { OfficeFax } from './types';

export type ActionTarget = 'advisor' | 'embassies' | 'market';

export type ActionKind = 'fax' | 'embassy' | 'claim';

export interface ActionNotificationItem {
  /** Stable id: kind + source id (fax id / agreement id / claim pot). */
  id: string;
  kind: ActionKind;
  target: ActionTarget;
  titleAr: string;
  bodyAr: string;
  /** Collectable gold (embassy claim items only). */
  amountGold?: number;
  /** Collectable silver (market claim items only; currency v2). */
  amountSilver?: number;
}

/** Arabic label of the surface each item opens. */
export const ACTION_TARGET_AR: Record<ActionTarget, string> = {
  advisor: 'المستشار',
  embassies: 'السفارات',
  market: 'السوق',
};

/**
 * Office labels, twinned with AdvisorOverlay.tsx OFFICE_LABELS (the same
 * four labels; kept here so this pure module never imports a component).
 */
const OFFICE_LABELS: Record<OfficeFax['office'], string> = {
  housing: 'مكتب الإسكان',
  labor: 'مكتب العمل',
  bank: 'قصر الشعب وبنك الشعب',
  registry: 'السجل المدني',
};

/** Entry badge: unread dev news + actionable items. */
export function totalNotificationCount(
  devNewsUnread: number,
  actionItems: ReadonlyArray<ActionNotificationItem>
): number {
  return Math.max(0, Math.floor(devNewsUnread)) + actionItems.length;
}

function cleanName(raw: string | null | undefined, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
  return cleaned.length > 0 ? cleaned : fallback;
}

export interface BuildActionNotificationsInput {
  faxes: ReadonlyArray<OfficeFax>;
  embassyAgreements: ReadonlyArray<EmbassyAgreement>;
  pendingMarketClaimSilver: number;
  pendingEmbassyPaymentGold: number;
  /** Null for guests: online sources cannot be attributed, so they are excluded. */
  myUid: string | null;
}

/**
 * Builds the actionable list from already-fetched state. Order is urgency:
 * proposals awaiting a decision first, then unread messages, then
 * collectable gold (market, then embassy payment). A notification clears
 * when the king ACTS (fax acted/dismissed, proposal accepted/rejected,
 * gold collected) — merely opening a surface does not clear it.
 */
export function buildActionNotifications(
  input: BuildActionNotificationsInput
): ActionNotificationItem[] {
  const items: ActionNotificationItem[] = [];

  // 1. Embassy proposals awaiting MY confirmation (incoming only: I am
  // the host. My own outgoing proposals await the OTHER king, not me).
  if (input.myUid) {
    for (const agreement of input.embassyAgreements) {
      if (agreement.hostUid !== input.myUid) continue;
      if (agreement.status !== 'pending') continue;
      const guest = cleanName(agreement.guestNameAr, 'مملكة أخرى');
      items.push({
        id: `embassy:${agreement.id}`,
        kind: 'embassy',
        target: 'embassies',
        titleAr: `طلب سفارة من مملكة «${guest}»`,
        bodyAr:
          'اتفاقية سفارة بانتظار تأكيدك — افتح السفارات للقبول أو الرفض.',
      });
    }
  }

  // 2. Unread office faxes (messages awaiting the king).
  // Labor faxes can arrive in a batch; notify once with their
  // count, while advisor mail keeps every full fax.
  const unreadLabor = input.faxes.filter(
    (fax) => fax.status === 'unread' && fax.office === 'labor'
  );
  if (unreadLabor.length > 0) {
    const countAr = unreadLabor.length === 1
      ? 'برقية واحدة جديدة'
      : unreadLabor.length === 2
        ? 'برقيتان جديدتان'
        : `${unreadLabor.length} برقيات جديدة`;
    items.push({
      id: 'fax:labor-group',
      kind: 'fax',
      target: 'advisor',
      titleAr: 'برقية من مكتب العمل',
      bodyAr: `${countAr} في بريد المستشار.`,
    });
  }
  for (const fax of input.faxes) {
    if (fax.status !== 'unread' || fax.office === 'labor') continue;
    items.push({
      id: `fax:${fax.id}`,
      kind: 'fax',
      target: 'advisor',
      titleAr: `برقية من ${OFFICE_LABELS[fax.office]}`,
      bodyAr: fax.textAr,
    });
  }

  // 3. Collectable gold.
  // V3.1630: market claims settle in half-silver steps; flooring
  // named a real 0.5 claim «0 فضة» and hid every half. Keep the
  // exact half step; display only, no economy number changed.
  const claimSilver =
    typeof input.pendingMarketClaimSilver === 'number' &&
    Number.isFinite(input.pendingMarketClaimSilver)
      ? Math.max(0, Math.round(input.pendingMarketClaimSilver * 2) / 2)
      : 0;
  if (claimSilver > 0) {
    items.push({
      id: 'claim:market',
      kind: 'claim',
      target: 'market',
      titleAr: 'مستحقات فضة في السوق',
      bodyAr: `لديك ${formatSilverAr(claimSilver)} بانتظار التحصيل — افتح السوق لتحصيلها.`,
      amountSilver: claimSilver,
    });
  }
  if (
    typeof input.pendingEmbassyPaymentGold === 'number' &&
    Number.isFinite(input.pendingEmbassyPaymentGold) &&
    input.pendingEmbassyPaymentGold > 0
  ) {
    items.push({
      id: 'claim:embassy',
      kind: 'claim',
      target: 'embassies',
      titleAr: 'مستحقات سفارات بانتظار التحصيل',
      bodyAr: `لديك ${Math.floor(input.pendingEmbassyPaymentGold)} ذهب من السفارات بانتظار التحصيل.`,
      amountGold: Math.floor(input.pendingEmbassyPaymentGold),
    });
  }

  // Sync dedupe (close-workers, 2026-12-09): a duplicated synced
  // record (same fax / same proposal delivered twice) raises ONE
  // notification — the stable id is the identity, first wins.
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}
