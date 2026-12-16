/**
 * Personal actionable notifications — light online fetch (owner addition
 * 2026-12-05 23:28, decision 125).
 *
 * QUOTA DISCIPLINE (same law as dev news): the online sources are fetched
 * on PANEL OPEN only, in ONE light round — three small calls, never the
 * heavy neighbours:
 *  - fetchMyEmbassyAgreements (2 queries: host + guest; a kingdom holds
 *    at most 4 agreements by the rules matrix, so at most ~8 docs),
 *  - fetchMyEmbassyPayment (1 doc),
 *  - fetchMyMarketClaimSilver (1 doc).
 * Upper bound per open: ~10 document reads. Deliberately NOT fetched:
 * fetchWorldKingdomsNearest (up to 200 docs) and the market listings —
 * the notification badge needs counts, not the world directory.
 * No listener, no polling. Faxes need no fetch at all (local GameState).
 *
 * The session hydration already fetches these same three sources at
 * sign-in, and the embassies/market refreshes fetch them for their own
 * surfaces — the panel-open fetch is a refresh of that same data, not a
 * new pattern. The OnlineActionStore interface exists so the round is
 * countable in tests (a fake store counts calls); the real store wraps
 * the three existing fetchers.
 */
import type { EmbassyAgreement } from './worldTypes';
import { fetchMyEmbassyAgreements, fetchMyEmbassyPayment } from './worldEmbassies';
import { fetchMyMarketClaimSilver } from './worldMarket';

/**
 * The ONLY store surface this stream touches. No subscribe method exists
 * on purpose — see the header note.
 */
export interface OnlineActionStore {
  listMyEmbassyAgreements(uid: string): Promise<EmbassyAgreement[] | null>;
  getMyEmbassyPaymentGold(uid: string): Promise<number>;
  getMyMarketClaimSilver(uid: string): Promise<number>;
}

/** The real store: the three existing fetchers, nothing else. */
export function getOnlineActionStore(): OnlineActionStore {
  return {
    listMyEmbassyAgreements: (uid: string) => fetchMyEmbassyAgreements(uid),
    getMyEmbassyPaymentGold: (uid: string) => fetchMyEmbassyPayment(uid),
    getMyMarketClaimSilver: (uid: string) => fetchMyMarketClaimSilver(uid),
  };
}

export interface OnlineActionState {
  /** V3.360: null = fetch failed/unknown — caller keeps last-known. */
  agreements: EmbassyAgreement[] | null;
  embassyPaymentGold: number;
  marketClaimSilver: number;
  /**
   * Billed reads for this round: 1 doc per returned agreement + 1 payment
   * doc + 1 claim doc. The true billed count can be at most 8 + 2 = 10
   * (agreements are capped at 4 per kingdom by the rules matrix, and the
   * host+guest queries each return at most that many).
   */
  docsRead: number;
}

/**
 * One light round. A null store (guest / local mode) returns empty values
 * with zero reads — the caller must not invoke this when offline.
 */
export async function fetchOnlineActionState(
  store: OnlineActionStore | null,
  uid: string
): Promise<OnlineActionState> {
  if (!store || !uid) {
    return { agreements: [], embassyPaymentGold: 0, marketClaimSilver: 0, docsRead: 0 };
  }
  const [agreements, embassyPaymentGold, marketClaimSilver] = await Promise.all([
    store.listMyEmbassyAgreements(uid),
    store.getMyEmbassyPaymentGold(uid),
    store.getMyMarketClaimSilver(uid),
  ]);
  return {
    agreements,
    embassyPaymentGold: Number.isFinite(embassyPaymentGold)
      ? Math.max(0, Math.floor(embassyPaymentGold))
      : 0,
    marketClaimSilver: Number.isFinite(marketClaimSilver)
      ? Math.max(0, Math.floor(marketClaimSilver))
      : 0,
    docsRead: (agreements?.length ?? 0) + 2,
  };
}
