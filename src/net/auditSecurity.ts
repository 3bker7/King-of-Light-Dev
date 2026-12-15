/**
 * Audit security slice AUD-01/02/03/12/13/14/15/16/17/23
 * (docs/audits/2026-12-14-collected-audit-reports-and-no-recurrence.md).
 *
 * One pure source for the fail-closed shared-world guards that the
 * client can enforce today, mirrored by firestore.rules. The honest
 * boundary: a browser client can never prove that local treasury
 * silver or warehouse stock existed, that a save was not forged with
 * the shipped HMAC key, or that a traveller really departed with the
 * wealth a visa document claims. Those proofs need a server
 * authority (Cloud Functions / Admin SDK) plus App Check enforcement
 * and an admin custom claim — all console/server steps that are NOT
 * done here and must not be claimed as done.
 *
 * Until that authority exists the shared market is EXIT-ONLY:
 *   closed  — new silver deposits, new stock deposits, new listings
 *             backed by a fresh deposit, client bourse day-roll,
 *             client bourse volume writes;
 *   open    — withdraw/collect/cancel and buying a listing that is
 *             already backed by escrow with an already-proven wallet
 *             (every silver/unit in those paths was conserved by the
 *             receipt ledger before this closure).
 * Reopening ingress is a server-authority decision, not a flag flip:
 * flipping SHARED_MARKET_INGRESS_CLOSED alone would re-admit
 * client-asserted money/stock, and firestore.rules denies those
 * receipt kinds independently of this constant.
 */

/** AUD-01/02: no client-asserted money or stock enters the market. */
export const SHARED_MARKET_INGRESS_CLOSED = true;

export const MARKET_INGRESS_CLOSED_AR =
  'السوق المشترك موقوف مؤقتًا عن الإيداعات والعروض الجديدة لحماية أموال الممالك — ' +
  'يمكنك سحب رصيدك الحالي وتحصيل مستحقاتك وإلغاء عروضك القائمة، ولن يضيع شيء منها.';

/** AUD-03/12: no client writes the shared bourse day, prices or volumes. */
export const SHARED_BOURSE_CLIENT_WRITES_CLOSED = true;

/** Player-facing truth for that lock (V3.271): the displayed world
 *  price is the last saved one; current player trades settle in
 *  their own kingdom but record no volume into the world bourse
 *  and do not move its price until a server authority exists. */
export const SHARED_BOURSE_CLOSED_AR =
  'ده آخر سعر عالم محفوظ: صفقاتك الحالية بتتسوى في مملكتك، بس مش بتسجل حجمها في بورصة العالم ومش بتحرك سعر العالم دلوقتي.';

/** Largest single shared-market sale: 10,000 qty x 2,200 silver. */
export const MAX_MARKET_SALE_SILVER = 22_000_000;
/** Proven-wallet / claim ceiling (1,000,000 gold in silver). */
export const MAX_MARKET_WALLET_SILVER = 100_000_000;
/** Per-receipt quantity ceiling, identical to the listing qty cap. */
export const MAX_MARKET_RECEIPT_QTY = 10_000;

/**
 * AUD-14: a visa document is written by the sending client, so its
 * carried wealth is a claim, not a departure record. The shared cap
 * is therefore a small traveller bound (1,000 gold), not the old
 * 100,000 plausibility ceiling: even a fully forged visa can inject
 * at most this much into a receiving kingdom, and the receiving
 * client clamps to the same bound. Binding wealth to a server-side
 * departure record remains the real fix.
 */
export const MAX_SHARED_VISA_CARRIED_WEALTH = 1_000;

export function clampSharedVisaWealth(wealth: unknown): number {
  if (typeof wealth !== 'number' || !Number.isFinite(wealth)) return 0;
  return Math.min(
    MAX_SHARED_VISA_CARRIED_WEALTH,
    Math.max(0, Math.floor(wealth))
  );
}

/** True when a snapshot may travel as-is; richer citizens stay home
 *  rather than departing locally and arriving clamped (wealth burned). */
export function sharedVisaWealthAllowed(wealth: unknown): boolean {
  return (
    typeof wealth === 'number' &&
    Number.isFinite(wealth) &&
    Math.floor(wealth) >= 0 &&
    Math.floor(wealth) <= MAX_SHARED_VISA_CARRIED_WEALTH
  );
}

/**
 * AUD-23: promo codes are bearer secrets that any signed-in player
 * may GET by guessing (listing is developer-only in rules, and rules
 * cannot rate-limit guesses). New codes must therefore be long and
 * mixed; short memorable codes are refused at creation. Existing
 * codes keep redeeming — this gate is creation-only.
 */
export const PROMO_CODE_MIN_LENGTH = 12;
export const PROMO_CODE_MAX_LENGTH = 32;
export const PROMO_MAX_REDEMPTIONS_CAP = 100_000;
export const PROMO_MAX_VALIDITY_MS = 366 * 86_400_000;
export const PROMO_MAX_GOLD_REWARD = 100_000;
export const PROMO_MAX_DIAMONDS_REWARD = 1_000;
export const PROMO_MAX_RESOURCE_REWARD = 100_000;

export function isStrongPromoCode(code: string): boolean {
  return (
    typeof code === 'string' &&
    code.length >= PROMO_CODE_MIN_LENGTH &&
    code.length <= PROMO_CODE_MAX_LENGTH &&
    /^[A-Z0-9_-]+$/.test(code) &&
    /[A-Z]/.test(code) &&
    /[0-9]/.test(code)
  );
}

const PROMO_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** 16-char random code (~79 bits) for the admin to hand out. Uses
 *  WebCrypto; `randomBytes` is injectable for deterministic tests. */
export function generatePromoCode(
  randomBytes: (n: number) => Uint8Array = (n) =>
    crypto.getRandomValues(new Uint8Array(n))
): string {
  const bytes = randomBytes(16);
  let out = '';
  for (let i = 0; i < 16; i++) {
    out += PROMO_CODE_ALPHABET[bytes[i] % PROMO_CODE_ALPHABET.length];
  }
  // Guarantee the letter+digit mix isStrongPromoCode requires even
  // for a degenerate byte source.
  if (!/[0-9]/.test(out)) out = `${out.slice(0, 15)}7`;
  if (!/[A-Z]/.test(out)) out = `N${out.slice(1)}`;
  return out;
}

/**
 * AUD-17 (client half): the admin gate accepts a future `admin`
 * custom claim in addition to the developer email, so the claim can
 * be minted server-side and the email literal later removed from
 * rules without a client change. The claim can only be set by a
 * server/Admin SDK — this function recognizing it does not create it.
 */
export function hasAdminClaim(claims: unknown): boolean {
  return (
    typeof claims === 'object' &&
    claims !== null &&
    (claims as Record<string, unknown>).admin === true
  );
}
