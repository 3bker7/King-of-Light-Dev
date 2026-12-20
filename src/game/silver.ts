// Mega-audit Tier 4 — SILVER (فضة), the sub-gold denomination
// (owner spec 2026-11-30). 1 gold = 100 silver.
//
// REPRESENTATION CHOICE (recorded per the owner's instruction):
// silver amounts are INTEGERS counting single silver coins — the
// atomic unit. No floats anywhere in money math, so there is no
// drift and no rounding mint/burn: every division that must stay
// exact uses the cumulative-floor method below, whose parts always
// sum EXACTLY to the whole. Since board repair V1, wages SETTLE in
// silver too (wageSettlement.ts): the treasury carries a silver
// purse (GameState.treasurySilver, 0-99) beside its gold, and every
// citizen carries his fractional silver (Citizen.wageSilver, 0-99)
// beside his gold wealth. An account's value is gold x 100 + silver
// at all times, and every settlement moves value exactly — the
// treasury loses precisely what citizens gain, to the coin.

export const SILVER_PER_GOLD = 100;

// Owner ruling 2026-12-08: copper is the denomination below silver.
// The simplest exact relation that allows prices such as 1.5 silver:
// 2 copper = 1 silver, therefore 200 copper = 1 gold. Prices move in
// copper steps (0.5 silver); strong demand moves a full silver.
export const COPPER_PER_SILVER = 2;
export const COPPER_PER_GOLD = SILVER_PER_GOLD * COPPER_PER_SILVER;

/** Round a silver amount to the nearest copper (half-silver) step. */
export function roundToCopperStep(silver: number): number {
  if (!Number.isFinite(silver)) return 0;
  return Math.round(silver * COPPER_PER_SILVER) / COPPER_PER_SILVER;
}

/** Player-facing commodity price: "1.5 فضة" / "5 فضة". */
export function formatPriceSilverAr(priceSilver: number): string {
  const v = roundToCopperStep(Math.max(0, priceSilver));
  const text = Number.isInteger(v) ? String(v) : v.toFixed(1);
  return `${text} فضة`;
}

/** Days in the wage month (mirrors MONTH_DAYS in constants). */
export const WAGE_MONTH_DAYS = 30;

export function goldToSilver(gold: number): number {
  // Copper-exact: a half-gold wage floor (12.5) is 1,250 silver,
  // never floored away to 1,200.
  return roundToCopperStep(Math.max(0, gold) * SILVER_PER_GOLD);
}

/** Split an integer silver amount into its gold and silver parts. */
export function splitSilver(totalSilver: number): {
  gold: number;
  silver: number;
} {
  const t = Math.max(0, Math.floor(totalSilver));
  return { gold: Math.floor(t / SILVER_PER_GOLD), silver: t % SILVER_PER_GOLD };
}

/** Player-facing split: "33 ذهب و33 فضة" / "1250 ذهب" / "40 فضة".
 *  Copper-exact (V3.1522): purses settle in half-silver steps, so
 *  199.5 names "1 ذهب و99.5 فضة", never floored to 99. */
export function formatSilverAr(totalSilver: number): string {
  const t = roundToCopperStep(Math.max(0, totalSilver || 0));
  const gold = Math.floor(t / SILVER_PER_GOLD);
  const silver = t - gold * SILVER_PER_GOLD;
  const silverText = Number.isInteger(silver)
    ? String(silver)
    : silver.toFixed(1);
  if (gold > 0 && silver > 0) return `${gold} ذهب و${silverText} فضة`;
  if (gold > 0) return `${gold} ذهب`;
  return `${silverText} فضة`;
}

/** V3.1545: citizens' true wealth in exact silver — whole-gold
 *  wealth plus each wageSilver purse (half-silver steps, forged
 *  clamped at the 99.5 fraction cap). Faces naming citizen wealth
 *  from whole gold alone hid every purse. Absent citizens keep
 *  the recorded whole-gold total, never invented silver. */
export function citizenWealthSilver(
  citizens: readonly { wealth?: number; wageSilver?: number }[] | undefined,
  recordedGold: number
): number {
  if (!Array.isArray(citizens)) {
    return Math.max(0, Math.floor(recordedGold) || 0) * SILVER_PER_GOLD;
  }
  let total = 0;
  for (const c of citizens) {
    total += Math.max(0, Math.floor(c?.wealth ?? 0) || 0) * SILVER_PER_GOLD
      + Math.min(99.5, Math.max(0,
        Math.round((c?.wageSilver ?? 0) * 2) / 2));
  }
  return total;
}

/** V3.1603: average citizen wealth in exact gold — the recorded
 *  whole-gold total plus every wageSilver purse (half-silver
 *  steps, forged clamped at the 99.5 fraction cap), divided by
 *  population without flooring. Flooring whole gold alone named
 *  19 gold for citizens averaging 19 gold and 99.5 silver, and
 *  could keep a poverty line alive above its own 20-gold line. */
export function averageCitizenWealthGold(
  citizens: readonly { wageSilver?: number }[] | undefined,
  recordedGold: number,
  population: number
): number {
  const recordedSilver =
    Math.max(0, Math.floor(recordedGold) || 0) * SILVER_PER_GOLD;
  let purseSilver = 0;
  if (Array.isArray(citizens)) {
    for (const c of citizens) {
      const purse = c?.wageSilver;
      if (typeof purse === 'number' && Number.isFinite(purse)) {
        purseSilver += Math.min(99.5, Math.max(0,
          Math.round(purse * 2) / 2));
      }
    }
  }
  const people = Math.max(1, Math.floor(population) || 1);
  return (recordedSilver + purseSilver) / SILVER_PER_GOLD / people;
}

/** Player-facing gold amount that may carry silver fractions (tax
 *  statements): "12 ذهب و34 فضة", never a bare decimal gold. */
export function formatGoldAmountAr(gold: number): string {
  // Copper-exact (V3.1523): 50.995 gold is 50 gold + 99.5 silver,
  // never rounded up to "51 ذهب".
  const silver = roundToCopperStep(Math.abs(gold) * SILVER_PER_GOLD);
  return (gold < 0 ? '-' : '') + formatSilverAr(silver);
}

/** V3.1613: exact treasury for display — whole gold plus the
 *  treasurySilver fraction in half-silver steps (forged clamped
 *  at the 99.5 fraction cap, NaN counts as zero). Whole-gold
 *  payment gates keep reading gold alone; shortfall faces must
 *  not name a negative amount when silver already covers it. */
export function treasuryExactGold(
  gold: number,
  treasurySilver: number | undefined
): number {
  const whole = Number.isFinite(gold) ? Math.max(0, gold) : 0;
  const silver = typeof treasurySilver === 'number' &&
    Number.isFinite(treasurySilver)
    ? Math.min(99.5, Math.max(0, Math.round(treasurySilver * 2) / 2))
    : 0;
  return whole + silver / SILVER_PER_GOLD;
}

/**
 * The monthly system's advance for a wage, in exact silver:
 * 125% of the monthly wage (100% + the 25% monthly-system premium,
 * علاوة النظام الشهري). Computed per worker in silver, where it is
 * always exact — the crew total is then exact too (a farm crew of 2
 * at wage 10 advances 2 x 1,250 = 2,500 silver = 25 gold, never the
 * old per-worker gold rounding's 26).
 * Owner's anchor example: a 1,000-gold salary advances 1,250 gold
 * = 125,000 silver.
 */
export function monthlyAdvanceSilver(monthlyWageGold: number): number {
  return roundToCopperStep(Math.max(0, monthlyWageGold) * 125);
}

/**
 * The daily system's pay for one day of a monthly wage, in exact
 * silver — cumulative-floor division: the pay for day d is
 * floor(total x d / 30) - floor(total x (d-1) / 30), so the 30 daily
 * payments sum EXACTLY to the monthly wage in silver. Nothing is
 * minted on good days or burned on bad ones; the fraction simply
 * lands on the day the cumulative floor crosses it.
 * Owner's anchor example: 1,000 gold/month -> day 1 pays 3,333
 * silver = 33 gold + 33 silver (the remaining third of a silver
 * carries into later days).
 */
export function dailyWageSilver(
  monthlyWageGold: number,
  dayOfMonth: number
): number {
  const total = goldToSilver(monthlyWageGold);
  const d = Math.min(WAGE_MONTH_DAYS, Math.max(1, Math.floor(dayOfMonth)));
  return (
    Math.floor((total * d) / WAGE_MONTH_DAYS) -
    Math.floor((total * (d - 1)) / WAGE_MONTH_DAYS)
  );
}

// ---------------------------------------------------------------------------
// Board repair V1 — purse arithmetic for silver-exact settlement.
// A purse is { gold, silver } with silver in [0, 99]; its VALUE is
// gold x 100 + silver. Every helper below preserves value exactly:
// gold is only ever the whole-gold part of a silver-denominated
// move, and the fraction rides in the purse. Because a full month
// of cumulative-floor daily dues sums to a whole number of gold,
// a citizen paid daily for a full month ends with the same gold
// and the same fraction he started with — the cycle is carry-
// neutral, which the payroll suite proves to the coin.
// ---------------------------------------------------------------------------

export interface SilverPurse {
  gold: number;
  silver: number;
}

export function purseValueSilver(purse: SilverPurse): number {
  return Math.max(0, Math.floor(purse.gold)) * SILVER_PER_GOLD +
    Math.min(SILVER_PER_GOLD - 0.5, Math.max(0, roundToCopperStep(purse.silver)));
}

/** Add (or remove, when negative) silver value to a purse, exactly. */
export function purseAdd(purse: SilverPurse, deltaSilver: number): SilverPurse {
  const value = Math.max(0, purseValueSilver(purse) + roundToCopperStep(deltaSilver));
  return {
    gold: Math.floor(value / SILVER_PER_GOLD),
    silver: value % SILVER_PER_GOLD,
  };
}

/**
 * Pay up to `amountSilver` out of a purse. Returns the purse after
 * payment and the silver actually paid (less than requested only
 * when the purse cannot cover it — the caller books the rest as
 * arrears; nothing is invented to make up the difference).
 */
export function pursePay(
  purse: SilverPurse,
  amountSilver: number
): { purse: SilverPurse; paidSilver: number } {
  const want = Math.max(0, roundToCopperStep(amountSilver));
  const paidSilver = Math.min(want, purseValueSilver(purse));
  return { purse: purseAdd(purse, -paidSilver), paidSilver };
}

/**
 * Credit silver to a citizen's held fraction: returns the whole
 * gold that rolls into his wealth and his new fraction (0-99).
 */
export function creditCitizenSilver(
  currentFraction: number,
  amountSilver: number
): { gold: number; fraction: number } {
  const total =
    Math.min(SILVER_PER_GOLD - 0.5, Math.max(0, roundToCopperStep(currentFraction))) +
    Math.max(0, roundToCopperStep(amountSilver));
  return {
    gold: Math.floor(total / SILVER_PER_GOLD),
    fraction: total % SILVER_PER_GOLD,
  };
}
