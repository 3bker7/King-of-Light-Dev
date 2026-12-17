// Mega-audit Tier 3 (EXPLOITS E2/E4/E8): the shared cleaning pass for
// every value that crosses a trust boundary (a loaded save, the offline
// restore, a cloud-sync payload). One rule everywhere: a value is a
// finite number or it is worthless — strings are NEVER coerced (the old
// `Math.max(0, saved.gold)` silently turned "5000" into gold and let
// NaN/Infinity through), amounts are floored to integers, and every
// account is capped at a plausibility ceiling no honest game can reach
// (constants.ts). Cleaning only ever clamps or zeroes forged value; it
// never mints and never burns honest value below the caps.
import {
  BASE_BUY_PRICES,
  createEmptyTradeVolumes,
  createEmptyWarehouse,
  HOUSE_CAPACITY,
  LEVEL_1_POPULATION_FLOOR,
  MAX_GOLD,
  MAX_PLAUSIBLE_TOTAL_MONTHS,
  MAX_WAREHOUSE_STOCK,
  MONTH_DAYS,
  POPULATION_CHANGE_STEP,
  PRICE_BANDS,
  SCARCITY_CEILING_CAP,
  STARTING_POPULATION,
  TOTAL_CUBES,
  TRADED_RESOURCES,
} from './constants';
import { roundToCopperStep } from './silver';
import { isPackageId, type PackageId } from './themePackages';
import type {
  Cube,
  HotelGuestRecord,
  PriceMap,
  TradeVolumeMap,
  TradedResourceKey,
  Warehouse,
} from './types';

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

/** Gold account value: finite -> floor -> [0, MAX_GOLD]; anything else -> fallback. */
export function cleanAmount(v: unknown, fallback = 0): number {
  if (!isFiniteNumber(v)) return fallback;
  return Math.max(0, Math.min(MAX_GOLD, Math.floor(v)));
}

/** Signed display/record amount (ledger entries, gold-denominated):
 *  finite -> copper-step precision (0.005 gold = 0.5 silver, so a
 *  silver settlement's ledger line survives hydrate exactly instead
 *  of truncating to whole gold) -> [-MAX_GOLD, MAX_GOLD]. */
export function cleanSignedAmount(v: unknown, fallback = 0): number {
  if (!isFiniteNumber(v)) return fallback;
  const copperExact = Math.round(v * 200) / 200;
  return Math.max(-MAX_GOLD, Math.min(MAX_GOLD, copperExact));
}

/** Silver-denominated record amount: finite -> copper half-step
 *  (0.5 silver) -> [0, MAX_GOLD in silver]; anything else -> 0.
 *  Month money stats recorded in silver revive exactly instead of
 *  flooring away the half-silver on every re-entry (V3.464). */
export function cleanSilverAmount(v: unknown): number {
  if (!isFiniteNumber(v)) return 0;
  return Math.max(0, Math.min(MAX_GOLD * 100, Math.round(v * 2) / 2));
}

/** Stock quantity: finite -> floor -> [0, MAX_WAREHOUSE_STOCK]; anything else -> 0. */
export function cleanStock(v: unknown): number {
  if (!isFiniteNumber(v)) return 0;
  return Math.max(0, Math.min(MAX_WAREHOUSE_STOCK, Math.floor(v)));
}

/** Small counter: finite -> trunc -> [0, max]; anything else -> fallback. */
/** V3.281: recorded diamond credit ceiling — anti-forgery only.
 *  Honest grants/rewards are single digits (promo grants cap at
 *  1,000 in the rules); no honest kingdom approaches this. */
export const MAX_DIAMOND_CREDIT = 1_000_000;

/** Recorded diamond balance: a non-negative integer or worthless.
 *  Fractional/string/negative/non-finite values are forged (every
 *  honest credit path adds whole diamonds) and clean to zero;
 *  an absurd integer is capped, never trusted as-is. */
export function cleanDiamondCredit(v: unknown): number {
  if (!isFiniteNumber(v) || !Number.isInteger(v) || v < 0) return 0;
  return Math.min(MAX_DIAMOND_CREDIT, v);
}

export function cleanCounter(v: unknown, max: number, fallback = 0): number {
  if (!isFiniteNumber(v)) return fallback;
  return Math.max(0, Math.min(max, Math.trunc(v)));
}

/**
 * RED-05: the warehouse used to pass hydrate verbatim — negative,
 * Infinity, 1e12 and even string quantities survived into needs,
 * production and trade. Every known resource key is cleaned; unknown
 * keys are dropped; missing keys start empty.
 */
export function sanitizeWarehouseOnHydrate(raw: unknown): Warehouse {
  const out = createEmptyWarehouse();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const obj = raw as Record<string, unknown>;
  for (const key of Object.keys(out) as Array<keyof Warehouse>) {
    out[key] = cleanStock(obj[key as string]);
  }
  // Chain Step 3, chain-plan element 0 (meat split migration): a legacy
  // save's unnamed meat stock becomes LAMB 1:1 — every existing pasture
  // was a sheep pasture, so no unit changes kind, none is created and
  // none is lost. The legacy key itself is dropped (unknown keys never
  // survive this pass).
  const legacyMeat = cleanStock(obj['meat']);
  if (legacyMeat > 0) out.lamb = Math.min(MAX_WAREHOUSE_STOCK, out.lamb + legacyMeat);
  return out;
}

/** Daily trade volumes get the warehouse treatment (same forgery class). */
export function sanitizeTradeVolumesOnHydrate(raw: unknown): TradeVolumeMap {
  const out = createEmptyTradeVolumes();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const obj = raw as Record<string, unknown>;
  for (const key of Object.keys(out) as Array<keyof TradeVolumeMap>) {
    out[key] = cleanStock(obj[key as string]);
  }
  return out;
}

/** Market escrow (Tier 3 E5): stock reserved by world-market listings. */
export function sanitizeReservedOnHydrate(
  raw: unknown
): Partial<Record<TradedResourceKey, number>> {
  const out: Partial<Record<TradedResourceKey, number>> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const obj = raw as Record<string, unknown>;
  for (const res of TRADED_RESOURCES) {
    const qty = cleanStock(obj[res]);
    if (qty > 0) out[res] = qty;
  }
  return out;
}

/**
 * RED-10: prices pass through their own PRICE_BANDS interval — the same
 * bands the daily rollover enforces and the Firestore bourse rules
 * enforce server-side. A forged price (1, 1e9, -5) lands on the nearest
 * honest edge; a missing/non-finite price falls back to the base price.
 */
export function sanitizePricesOnHydrate(raw: unknown, level: 1 | 2): PriceMap {
  const out: PriceMap = { ...BASE_BUY_PRICES };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const obj = raw as Record<string, unknown>;
  void level;
  for (const res of TRADED_RESOURCES) {
    const base = BASE_BUY_PRICES[res];
    const v = obj[res];
    if (!isFiniteNumber(v)) continue;
    // Silver prices with copper half-steps (2026-12-08). Old saves carry
    // the same numeric anchors, now read as silver (migration mints no
    // money). Floor 1 silver; ceiling is anti-forgery only so persistent
    // demand can carry a price beyond its starting range.
    const max = Math.max(base * 20, 400);
    out[res] = Math.max(1, Math.min(max, roundToCopperStep(v)));
  }
  return out;
}

export const MAX_PLAUSIBLE_DAY = (MAX_PLAUSIBLE_TOTAL_MONTHS + 1) * MONTH_DAYS;

/**
 * RED-09: the save's own clock counters are cross-checked against each
 * other and a hard plausibility ceiling. totalMonths is derived from
 * day when it claims less, and neither counter may exceed 1,000 game
 * years — a forged day = 30,000,001 can no longer mint 1,000,001 months
 * of ages, cooldowns and loan history. (The integrity stamp is the
 * primary defense; this bounds legacy unstamped saves.)
 */
export function cleanDayAndMonths(
  dayRaw: unknown,
  totalMonthsRaw: unknown
): { day: number; totalMonths: number } {
  const day = isFiniteNumber(dayRaw)
    ? Math.max(1, Math.min(MAX_PLAUSIBLE_DAY, Math.floor(dayRaw)))
    : 1;
  const derivedMonths = Math.floor((day - 1) / MONTH_DAYS);
  const givenMonths = isFiniteNumber(totalMonthsRaw)
    ? Math.max(0, Math.trunc(totalMonthsRaw))
    : 0;
  const totalMonths = Math.min(
    MAX_PLAUSIBLE_TOTAL_MONTHS,
    Math.max(givenMonths, derivedMonths)
  );
  return { day: Math.min(day, (totalMonths + 1) * MONTH_DAYS), totalMonths };
}

/**
 * RED-07: population is finite-checked and capped by the game's own
 * real ceiling. Organic growth is housing-gated (people.ts grows only
 * while population < house capacity, in steps of POPULATION_CHANGE_STEP),
 * and a save can never honestly claim more citizens than it lists — so
 * the cap is max(housing capacity + one growth step, citizens actually
 * listed, the level-1 floor). A forged population = Infinity used to
 * hang hydrate forever in the reconcile growth loop; 100,000 used to
 * invent 100,000 citizens quadratically. Non-finite input falls back
 * to the listed count (or the founding size when nothing is listed).
 */
export function capPopulationForHydrate(
  populationRaw: unknown,
  cubes: Cube[],
  listedCount: number
): number {
  let houseUnits = 0;
  if (Array.isArray(cubes)) {
    for (const c of cubes) {
      if (!c || c.owner !== 'player') continue;
      if (c.themeId === 'house') houseUnits += 1;
      if (c.secondThemeId === 'house') houseUnits += 1;
    }
  }
  const housingCap = houseUnits * HOUSE_CAPACITY;
  // Listed citizens raise the cap only within a generous transient
  // slack (arrival-camp and homeless citizens honestly number in the
  // dozens): a save LISTING 100,000 records must not raise the ceiling
  // to 100,000 — the records themselves are bounded again inside the
  // citizens sanitizer (MAX_HYDRATE_CITIZEN_RECORDS).
  const cap = Math.max(
    housingCap + POPULATION_CHANGE_STEP,
    Math.min(Math.max(0, Math.floor(listedCount) || 0), housingCap + 1024),
    LEVEL_1_POPULATION_FLOOR
  );
  if (!isFiniteNumber(populationRaw)) {
    return Math.min(listedCount > 0 ? listedCount : STARTING_POPULATION, cap);
  }
  return Math.max(0, Math.min(cap, Math.floor(populationRaw)));
}

/** villagesJoined is a pure counter: bounded by the board itself (RED-14). */
export function cleanVillagesJoined(v: unknown): number {
  return cleanCounter(v, TOTAL_CUBES, 0);
}

/** V3.91: exactly-once market receipt ring — strings only, deduped,
 *  bounded to the last 300. Anything else hydrates to empty. */
export function sanitizeAppliedReceiptIdsOnHydrate(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v !== 'string' || v.length === 0 || v.length > 200) continue;
    if (seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return out.slice(-300);
}

/** V3.457: recorded-grant replay guard — clean string ids only,
 *  deduped, bounded. Anything else hydrates to empty. */
export function sanitizeClaimedGrantIdsOnHydrate(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v !== 'string' || v.length === 0 || v.length > 200) continue;
    if (seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return out.slice(-500);
}

/** V3.475: temporary grants cap at 3650 days when written
 *  (validateGrantReward), so no honest lapse instant sits more
 *  than that past the present. */
export const MAX_TEMP_GRANT_DAYS = 3650;

/** V3.457: a promo-PRO lapse/revocation instant — a positive finite
 *  epoch-ms number or absent. A forged string grants nothing.
 *  V3.475: an instant beyond now + the grant cap is impossible
 *  honestly (a forged 1e15 loaded as permanent PRO/skin) and is
 *  dropped — never clamped into a free decade. */
export function cleanPromoInstant(v: unknown, now: number = Date.now()): number | undefined {
  if (!isFiniteNumber(v) || v <= 0) return undefined;
  const cap = now + MAX_TEMP_GRANT_DAYS * 86400000;
  return v <= cap ? Math.trunc(v) : undefined;
}

/** V3.476: market/embassy claim replay guards are stamped with
 *  Date.now() by the collect paths, so no honest guard sits in the
 *  future beyond device clock skew. A forged far-future guard
 *  (1e15) loaded as a lock no real claim could ever beat — every
 *  later collection refused forever. Beyond now + skew it is
 *  dropped; the server transaction already zeroed the pending
 *  amount, so dropping a forged guard mints nothing. */
export const CLAIM_CLOCK_SKEW_MS = 7 * 86400000;

export function cleanClaimInstant(v: unknown, now: number = Date.now()): number | undefined {
  if (!isFiniteNumber(v) || v <= 0) return undefined;
  return v <= now + CLAIM_CLOCK_SKEW_MS ? Math.trunc(v) : undefined;
}

/** V3.480: warning month guards are stamped only with a month the
 *  kingdom lived (bank fax at most totalMonths; inflation toast
 *  at most totalMonths + 1, warned at the day-31 rollover before
 *  the monthly processor lifts the total). Hydrate accepted any
 *  finite month, so one forged record (1e9) silenced both
 *  warnings forever — neither guard could ever pass again. A
 *  stamp past its honest bound drops to never-warned (0), never
 *  clamped into a free silence; the honest stamp is exact. */
export function cleanWarnMonth(v: unknown, maxMonth: number): number {
  const max = isFiniteNumber(maxMonth) ? Math.max(0, Math.trunc(maxMonth)) : 0;
  if (!isFiniteNumber(v)) return 0;
  const month = Math.trunc(v);
  return month >= 0 && month <= max ? month : 0;
}

/** V3.477: the absence return shield is granted only by the offline
 *  return path, ending at most 7 kingdom days past the return day
 *  with a floor under the population then alive. Hydrate accepted
 *  any finite day/floor, so one forged record (until day 1e9)
 *  loaded as a permanent defection shield in live play and in
 *  every later absence settlement. A shield ending past the
 *  granted window, or floored above every citizen id ever issued,
 *  is impossible honestly and is dropped whole — never clamped
 *  into a free shield. The honest full-window shield is exact. */
export const ABSENCE_SHIELD_MAX_DAYS = 7;

export function cleanAbsenceShield(
  floorRaw: unknown,
  untilRaw: unknown,
  currentDay: number,
  maxFloor: number
): { floor: number; untilDay: number } | undefined {
  if (!isFiniteNumber(floorRaw) || !isFiniteNumber(untilRaw)) return undefined;
  const floor = Math.floor(floorRaw);
  const untilDay = Math.floor(untilRaw);
  if (floor < 0 || untilDay < 0) return undefined;
  if (untilDay > currentDay + ABSENCE_SHIELD_MAX_DAYS) return undefined;
  if (floor > maxFloor) return undefined;
  return { floor, untilDay };
}

/** V3.457: temporary skin grants — known packages only, expiry null
 *  (permanent record) or a positive finite instant; anything else
 *  is dropped, never upgraded to permanent. */
export function sanitizePromoSkinGrantsOnHydrate(
  raw: unknown
): Array<{ packageId: PackageId; expiresAt: number | null }> {
  if (!Array.isArray(raw)) return [];
  const out: Array<{ packageId: PackageId; expiresAt: number | null }> = [];
  for (const v of raw) {
    if (!v || typeof v !== 'object') continue;
    const g = v as { packageId?: unknown; expiresAt?: unknown };
    if (!isPackageId(g.packageId)) continue;
    if (g.expiresAt === null) {
      out.push({ packageId: g.packageId, expiresAt: null });
    } else {
      const exp = cleanPromoInstant(g.expiresAt);
      if (exp === undefined) continue;
      out.push({ packageId: g.packageId, expiresAt: exp });
    }
  }
  return out.slice(-50);
}

/** V3.457: recorded hotel guests — bounded integer records only
 *  (the monthly processor already caps the ring at 200). */
export function sanitizeHotelGuestsOnHydrate(raw: unknown): HotelGuestRecord[] {
  if (!Array.isArray(raw)) return [];
  const out: HotelGuestRecord[] = [];
  for (const v of raw) {
    if (!v || typeof v !== 'object') continue;
    const g = v as Record<string, unknown>;
    if (!isFiniteNumber(g.citizenId) || !isFiniteNumber(g.cubeId) ||
        !isFiniteNumber(g.slot) || !isFiniteNumber(g.month) ||
        !isFiniteNumber(g.paidSilver)) continue;
    const rec: HotelGuestRecord = {
      citizenId: Math.trunc(g.citizenId),
      cubeId: Math.trunc(g.cubeId),
      slot: Math.trunc(g.slot),
      month: Math.trunc(g.month),
      paidSilver: Math.max(0, Math.min(1_000_000, Math.trunc(g.paidSilver))),
    };
    if (rec.citizenId < 0 || rec.cubeId < 0 || rec.slot < 0 ||
        rec.slot > 50 || rec.month < 0) continue;
    out.push(rec);
  }
  return out.slice(-200);
}
