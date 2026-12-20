import { formatSilverAr, purseValueSilver, SILVER_PER_GOLD } from './silver';
import { minutesCountAr, typesCountAr } from './countNounAr';
import type {
  Citizen,
  KingsCoinMissionPayment,
  KingsCoinState,
} from './types';

/**
 * S1 — King's Currency (عملة الملك, MASTER item 31) with TWO funds.
 *
 * Spec: files/scenario-system-design-2026-12-01.md §1 (board-approved
 * with conditions) over the LOCKED owner formula (post-v5 vision,
 * 2026-11-27): the coin is the king's salary for real management —
 * earned by real play (>= 1 real hour per real day, in ~10-minute
 * chunks of SIGNED, DIVERSE play actions, never by open time alone),
 * funded by a small automatic deduction from citizens' wages that the
 * SYSTEM computes from the kingdom's own economy (the king never sets
 * the rate; the deduction is its own mechanism, independent of the
 * tax/grant mood system), spendable on everything except Diamond and
 * decoration, unlocked when the village stands (level 2), and never
 * convertible back to gold/diamond nor tradable between players.
 *
 * THE ONE-BUDGET RULE (design §1): the coin is a CLAIM on real gold,
 * never minted from nothing. New coins enter the world at exactly one
 * moment — when gold already held in a fund converts into the reserve
 * at today's published price. Two funds share ONE real source:
 *  - the SALARY fund takes 75% of the wage-deduction stream;
 *  - the MISSION fund takes 25% of the same stream + 50% of any
 *    market/bourse fees actually collected + a conditional treasury
 *    surplus transfer (only when treasury cover > 9 months: 2% of the
 *    excess). Inside the mission fund, a MILESTONE RESERVE earmark
 *    accumulates for the catalogue's structural milestones (S2/S3).
 *
 * COVERAGE (hard rule): B = reserveSilver / (outstandingCoins x
 * price). No conversion may make B < 1.0. Conversion transfers
 * ceil(cents x price / 100) silver per payment, so B >= 1 holds
 * exactly, not approximately; the soak suite asserts it monthly.
 *
 * PRICE (design §1.2, with one recorded correction): the design text
 * prints price = clamp(reserve / outstanding x 10, 8, 12); read
 * literally that makes B identically 0.1 and blocks all issuance
 * forever, contradicting the design's own "fully backed, always"
 * rule. The coherent reading — the one that satisfies every other
 * sentence of §1.2 — is price = clamp(reserve / outstanding, 8, 12)
 * gold per coin around the owner's 1 = 10 anchor. Recorded in
 * SANDBOX-REPORT.md as a design-formula correction, not a deviation
 * of intent.
 *
 * MONEY: everything here is integer silver (1 gold = 100) and
 * hundredths of a coin (cents). Funds and the reserve are REAL
 * segregated purses in state (the palace-gold precedent), counted by
 * kingsCoinWorldSilver(); the adoption step adds them to the world
 * meter in goldLedger.ts (see SANDBOX-REPORT adoption items).
 */

// ------------------------------------------------------------------
// Constants (declared; calibration belongs to S5's battery)
// ------------------------------------------------------------------

export const COIN_CENTS = 100;
export const PRICE_ANCHOR_SILVER = 10 * SILVER_PER_GOLD; // 1 coin = 10 gold
export const PRICE_MIN_SILVER = 8 * SILVER_PER_GOLD;
export const PRICE_MAX_SILVER = 12 * SILVER_PER_GOLD;

export const DEDUCTION_CAP_PCT = 5;
export const DEDUCTION_MIN_PCT = 2;
export const SALARY_SHARE_PCT = 75;
export const MISSION_SHARE_PCT = 25;
export const FEE_SHARE_PCT = 50;

export const SURPLUS_COVER_MONTHS = 9;
export const SURPLUS_RATE_PCT = 2;

/** Daily salary entitlement cap by rank (hundredths of a coin). */
export const DAILY_SALARY_CAP_CENTS: readonly number[] = [100, 300, 800];
/** Monthly commitment bonus by rank (+50 at village rank, scaling
 * with rank per the locked formula's scaling sentence). */
export const MONTHLY_BONUS_CENTS: readonly number[] = [5000, 7500, 10000];
export const BONUS_QUALIFIED_DAYS = 28;
export const BONUS_WINDOW_DAYS = 30;

export const QUALIFY_MS = 60 * 60 * 1000; // 1 real hour
export const QUALIFY_CHUNK_MS = 10 * 60 * 1000; // ~10-minute chunks
export const QUALIFY_MIN_CHUNKS = 6;
export const QUALIFY_MIN_KINDS = 3;
export const TICK_CREDIT_CAP_MS = 2000; // per live tick (TICK_MS = 1000)

/** Share of the mission fund's FREE part earmarked to the milestone
 * reserve at each boundary. The reserve accumulates inside the fund
 * (design §1.3) without ever starving recurring payments outright:
 * half of what is free stays free. */
export const MILESTONE_EARMARK_SHARE_PCT = 50;
export const SPEND_CAP_PCT = 50; // of a purchase's gold cost (قفل بيرو 2, provisional per design §6.1)

const QUALIFIED_KEYS_CAP = 40;
const PLAY_KINDS_CAP = 16;
const MISSION_QUEUE_CAP = 200;

// ------------------------------------------------------------------
// Genesis + hydrate
// ------------------------------------------------------------------

export function createKingsCoinState(): KingsCoinState {
  return {
    unlocked: false,
    coinCents: 0,
    reserveSilver: 0,
    salaryFundSilver: 0,
    missionFundSilver: 0,
    milestoneSilver: 0,
    priceSilver: PRICE_ANCHOR_SILVER,
    deductionRatePct: DEDUCTION_MIN_PCT,
    rankIndex: -1,
    play: { dayKey: '', playedMs: 0, kinds: [], lastTickRealMs: 0 },
    qualifiedDayKeys: [],
    salaryOwedCents: 0,
    bonusOwedCents: 0,
    missionQueue: [],
    lifetimeIssuedCents: 0,
    lifetimeBurnedCents: 0,
    lastBonusMonth: -1,
    nextPaymentSeq: 1,
  };
}

function cleanNonNegInt(v: unknown, fallback = 0): number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0
    ? Math.floor(v)
    : fallback;
}

function cleanDayKey(v: unknown): string {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
}

/** Hydrate sanitizer (م7 pattern): shape and range clamps only — the
 * save integrity stamp is the anti-forgery layer. A forged balance
 * can at most mimic a rich fund; every flow re-derives from real
 * purses at the next boundary. */
export function sanitizeKingsCoinOnHydrate(
  raw: unknown,
  totalMonths?: number
): KingsCoinState {
  const base = createKingsCoinState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Record<string, unknown>;
  const priceRaw = cleanNonNegInt(r.priceSilver, PRICE_ANCHOR_SILVER);
  const queue: KingsCoinMissionPayment[] = [];
  if (Array.isArray(r.missionQueue)) {
    for (const e of r.missionQueue.slice(0, MISSION_QUEUE_CAP)) {
      if (!e || typeof e !== 'object') continue;
      const q = e as Record<string, unknown>;
      const coins = cleanNonNegInt(q.coinsCents);
      const locked = cleanNonNegInt(q.lockedPriceSilver);
      if (coins <= 0 || locked <= 0) continue;
      queue.push({
        id: typeof q.id === 'string' && q.id ? q.id : `kc-pay-${queue.length + 1}`,
        coinsCents: coins,
        lockedPriceSilver: Math.min(PRICE_MAX_SILVER, Math.max(PRICE_MIN_SILVER, locked)),
        milestone: q.milestone === true,
        labelAr: typeof q.labelAr === 'string' ? q.labelAr.slice(0, 80) : '',
      });
    }
  }
  const kinds: string[] = [];
  const playRaw = (r.play ?? {}) as Record<string, unknown>;
  if (Array.isArray(playRaw.kinds)) {
    for (const k of playRaw.kinds) {
      if (typeof k === 'string' && k && !kinds.includes(k)) kinds.push(k);
      if (kinds.length >= PLAY_KINDS_CAP) break;
    }
  }
  const qualified: string[] = [];
  if (Array.isArray(r.qualifiedDayKeys)) {
    for (const k of r.qualifiedDayKeys) {
      const key = cleanDayKey(k);
      if (key && !qualified.includes(key)) qualified.push(key);
    }
  }
  const missionFund = cleanNonNegInt(r.missionFundSilver);
  return {
    unlocked: r.unlocked === true,
    coinCents: cleanNonNegInt(r.coinCents),
    reserveSilver: cleanNonNegInt(r.reserveSilver),
    salaryFundSilver: cleanNonNegInt(r.salaryFundSilver),
    missionFundSilver: missionFund,
    milestoneSilver: Math.min(missionFund, cleanNonNegInt(r.milestoneSilver)),
    priceSilver: Math.min(PRICE_MAX_SILVER, Math.max(PRICE_MIN_SILVER, priceRaw)),
    deductionRatePct: Math.min(
      DEDUCTION_CAP_PCT,
      Math.max(0, cleanNonNegInt(r.deductionRatePct, DEDUCTION_MIN_PCT))
    ),
    rankIndex: Math.min(2, Math.max(-1, Math.floor(
      typeof r.rankIndex === 'number' && Number.isFinite(r.rankIndex) ? r.rankIndex : -1
    ))),
    play: {
      dayKey: cleanDayKey(playRaw.dayKey),
      playedMs: cleanNonNegInt(playRaw.playedMs),
      kinds,
      lastTickRealMs: cleanNonNegInt(playRaw.lastTickRealMs),
    },
    qualifiedDayKeys: qualified.slice(-QUALIFIED_KEYS_CAP),
    salaryOwedCents: cleanNonNegInt(r.salaryOwedCents),
    bonusOwedCents: cleanNonNegInt(r.bonusOwedCents),
    missionQueue: queue,
    lifetimeIssuedCents: cleanNonNegInt(r.lifetimeIssuedCents),
    lifetimeBurnedCents: cleanNonNegInt(r.lifetimeBurnedCents),
    // V3.482: the bonus stamp is bounded by the months lived. A
    // forged future stamp collapses to the saved month — never to
    // -1 (never granted), which would mint this month's bonus a
    // second time on re-entry. Below genesis is genesis.
    lastBonusMonth: (() => {
      if (typeof r.lastBonusMonth !== 'number' || !Number.isFinite(r.lastBonusMonth)) return -1;
      const stamp = Math.floor(r.lastBonusMonth);
      if (stamp < -1) return -1;
      if (
        typeof totalMonths === 'number' &&
        Number.isFinite(totalMonths) &&
        stamp > Math.floor(totalMonths)
      ) {
        return Math.max(-1, Math.floor(totalMonths));
      }
      return stamp;
    })(),
    nextPaymentSeq: Math.max(1, cleanNonNegInt(r.nextPaymentSeq, 1)),
  };
}

// ------------------------------------------------------------------
// Rank, rate, price, coverage — the published numbers
// ------------------------------------------------------------------

/** Rank ladder: -1 locked (no village yet) · 0 village · 1 district
 * (>= 1 province) · 2 wilaya (>= 6 provinces, plan-14's derived
 * layer). Unlock = the village stands: the engine's level 2. */
export function kingsCoinRank(level: number, provinceCount: number): number {
  if (level !== 2) return -1;
  if (provinceCount >= 6) return 2;
  if (provinceCount >= 1) return 1;
  return 0;
}

/** The system-computed deduction rate: scales with the kingdom's own
 * mean wage (richer wage mass bears the full 5% cap; a poor village
 * bears 2%), never set by the king, never above the owner's cap. */
export function computeDeductionRatePct(meanWageGold: number): number {
  if (!Number.isFinite(meanWageGold) || meanWageGold <= 0) return DEDUCTION_MIN_PCT;
  const scaled = 5 * Math.min(1, Math.max(0.4, meanWageGold / 32));
  return Math.min(DEDUCTION_CAP_PCT, Math.max(DEDUCTION_MIN_PCT, Math.round(scaled)));
}

/** Published price in silver per coin: the reserve's gold per
 * outstanding coin, clamped to the declared [8, 12] gold band around
 * the owner's 1 = 10 anchor. No outstanding coins -> the anchor. */
export function computePriceSilver(reserveSilver: number, outstandingCents: number): number {
  if (outstandingCents <= 0) return PRICE_ANCHOR_SILVER;
  const raw = Math.round((Math.max(0, reserveSilver) * COIN_CENTS) / outstandingCents);
  return Math.min(PRICE_MAX_SILVER, Math.max(PRICE_MIN_SILVER, raw));
}

/** Coverage ratio B. No outstanding coins = no claims = Infinity. */
export function coverageB(
  reserveSilver: number,
  outstandingCents: number,
  priceSilver: number
): number {
  if (outstandingCents <= 0) return Infinity;
  const liabilitySilver = (outstandingCents * priceSilver) / COIN_CENTS;
  if (liabilitySilver <= 0) return Infinity;
  return Math.max(0, reserveSilver) / liabilitySilver;
}

/** All coin-system gold, in silver — for world conservation sums.
 * The milestone reserve is an earmark INSIDE the mission fund and is
 * never counted twice. */
export function kingsCoinWorldSilver(coin: KingsCoinState): number {
  return (
    Math.max(0, coin.reserveSilver) +
    Math.max(0, coin.salaryFundSilver) +
    Math.max(0, coin.missionFundSilver)
  );
}

// ------------------------------------------------------------------
// E3 — the wage levy (the deduction stream)
// ------------------------------------------------------------------

/** Exact 75/25 split of a levied total: the mission share floors,
 * the salary fund keeps the remainder — the two always sum to the
 * total, to the silver. */
export function splitLevy(totalSilver: number): { salary: number; mission: number } {
  const total = Math.max(0, Math.floor(totalSilver));
  const mission = Math.floor((total * MISSION_SHARE_PCT) / 100);
  return { salary: total - mission, mission };
}

export interface WageLevyResult {
  citizens: Citizen[];
  coin: KingsCoinState;
  leviedSilver: number;
}

/**
 * The automatic wage deduction, applied as a levy on wages ACTUALLY
 * PAID in a settlement (before/after purse diff per citizen). It is
 * deliberately NOT the tax/grant transform (locked accounting
 * independence): it never touches taxPolicy, it applies to the
 * monthly advance and the daily cadence only — the arrears pool is
 * never levied (م4-C1: a completed day's wage is a fixed debt, paid
 * at its own terms). Before unlock it is the identity. Per-citizen
 * levy floors, so the funds gain exactly what citizens lose.
 */
export function applyWageLevy(
  before: Citizen[],
  after: Citizen[],
  coin: KingsCoinState,
  ratePct: number
): WageLevyResult {
  const rate = Math.min(DEDUCTION_CAP_PCT, Math.max(0, Math.floor(ratePct)));
  if (!coin.unlocked || rate <= 0 || after.length === 0) {
    return { citizens: after, coin, leviedSilver: 0 };
  }
  const beforeById = new Map<number, Citizen>();
  for (const c of before) beforeById.set(c.id, c);
  let levied = 0;
  const changed = new Map<number, Citizen>();
  for (const c of after) {
    const prev = beforeById.get(c.id);
    if (!prev) continue;
    const prevValue = purseValueSilver({ gold: prev.wealth, silver: prev.wageSilver ?? 0 });
    const nowValue = purseValueSilver({ gold: c.wealth, silver: c.wageSilver ?? 0 });
    const received = nowValue - prevValue;
    if (received <= 0) continue;
    const levy = Math.floor((received * rate) / 100);
    if (levy <= 0) continue;
    const newValue = nowValue - levy;
    changed.set(c.id, {
      ...c,
      wealth: Math.floor(newValue / SILVER_PER_GOLD),
      wageSilver: newValue % SILVER_PER_GOLD,
    });
    levied += levy;
  }
  if (levied <= 0) return { citizens: after, coin, leviedSilver: 0 };
  const split = splitLevy(levied);
  return {
    citizens: after.map((c) => changed.get(c.id) ?? c),
    coin: {
      ...coin,
      salaryFundSilver: coin.salaryFundSilver + split.salary,
      missionFundSilver: coin.missionFundSilver + split.mission,
    },
    leviedSilver: levied,
  };
}

// ------------------------------------------------------------------
// E5 — the mission fund's other two inflows
// ------------------------------------------------------------------

/** 50% of any market/bourse fee ACTUALLY collected flows to the
 * mission fund. (No transaction fee exists in the game today — this
 * is the ready hook; while no fee is collected the flow is honestly
 * zero. Inventing a fee is an economy decision outside S1.) */
export function creditFeesToMissionFund(
  coin: KingsCoinState,
  feeSilverCollected: number
): { coin: KingsCoinState; creditedSilver: number } {
  const fees = Math.max(0, Math.floor(feeSilverCollected));
  const credited = Math.floor((fees * FEE_SHARE_PCT) / 100);
  if (credited <= 0) return { coin, creditedSilver: 0 };
  return {
    coin: { ...coin, missionFundSilver: coin.missionFundSilver + credited },
    creditedSilver: credited,
  };
}

// ------------------------------------------------------------------
// E4 — signed real play: accrual, qualification, entitlement
// ------------------------------------------------------------------

export function realDayKey(nowMs: number): string {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function playDayQualifies(playedMs: number, kindsCount: number): boolean {
  return (
    playedMs >= QUALIFY_MS &&
    Math.floor(playedMs / QUALIFY_CHUNK_MS) >= QUALIFY_MIN_CHUNKS &&
    kindsCount >= QUALIFY_MIN_KINDS
  );
}

/** Day rollover for the play record: a finished day that met the
 * signed-play bar becomes a qualified day and accrues that day's
 * salary entitlement (rank-capped). Days with no play simply never
 * qualify — offline time accrues nothing, ever. */
function rollPlayDay(coin: KingsCoinState, nowMs: number): KingsCoinState {
  const today = realDayKey(nowMs);
  if (coin.play.dayKey === today) return coin;
  let next = coin;
  if (
    coin.unlocked &&
    coin.play.dayKey &&
    playDayQualifies(coin.play.playedMs, coin.play.kinds.length)
  ) {
    const rank = Math.min(2, Math.max(0, coin.rankIndex));
    next = {
      ...next,
      qualifiedDayKeys: [...next.qualifiedDayKeys, coin.play.dayKey].slice(-QUALIFIED_KEYS_CAP),
      salaryOwedCents: next.salaryOwedCents + DAILY_SALARY_CAP_CENTS[rank],
    };
  }
  return {
    ...next,
    play: { dayKey: today, playedMs: 0, kinds: [], lastTickRealMs: nowMs },
  };
}

/** Live-tick accrual: real elapsed seconds while the game runs,
 * capped per tick so a backgrounded tab cannot bank a day. Only the
 * live reducer calls this — offline processing never does. */
export function accruePlayTick(coin: KingsCoinState, nowMs: number): KingsCoinState {
  // Real play time is recorded even before the coin unlocks; only the
  // salary entitlement in rollPlayDay is gated on `unlocked`.
  const rolled = rollPlayDay(coin, nowMs);
  const delta = nowMs - rolled.play.lastTickRealMs;
  const credit = Math.min(TICK_CREDIT_CAP_MS, Math.max(0, delta));
  if (credit <= 0 && rolled.play.lastTickRealMs === nowMs) return rolled;
  return {
    ...rolled,
    play: { ...rolled.play, playedMs: rolled.play.playedMs + credit, lastTickRealMs: nowMs },
  };
}

/** Every non-TICK king action signs its kind into today. Diversity
 * is the AFK defence: time alone, or one repeated kind, never
 * qualifies a day. */
export function signPlayAction(
  coin: KingsCoinState,
  kind: string,
  nowMs: number
): KingsCoinState {
  if (!kind) return coin;
  const rolled = rollPlayDay(coin, nowMs);
  if (rolled.play.kinds.includes(kind)) return rolled;
  if (rolled.play.kinds.length >= PLAY_KINDS_CAP) return rolled;
  return { ...rolled, play: { ...rolled.play, kinds: [...rolled.play.kinds, kind] } };
}

// ------------------------------------------------------------------
// E2/E4 — conversion (the ONLY mint) and the FIFO mission queue
// ------------------------------------------------------------------

interface ConversionOutcome {
  paidCents: number;
  transferSilver: number;
}

/** Convert up to `owedCents` from a fund at `priceSilver`, gated by
 * the fund's real balance and the hard coverage rule. Transfer uses
 * ceil so post-conversion B >= 1 holds exactly. */
function convertFromFund(
  fundSilver: number,
  reserveSilver: number,
  outstandingCents: number,
  owedCents: number,
  priceSilver: number
): ConversionOutcome {
  if (owedCents <= 0 || fundSilver <= 0 || priceSilver <= 0) {
    return { paidCents: 0, transferSilver: 0 };
  }
  let cents = Math.min(owedCents, Math.floor((fundSilver * COIN_CENTS) / priceSilver));
  let transfer = Math.ceil((cents * priceSilver) / COIN_CENTS);
  if (transfer > fundSilver) {
    cents = Math.floor((fundSilver * COIN_CENTS) / priceSilver);
    transfer = Math.ceil((cents * priceSilver) / COIN_CENTS);
    if (transfer > fundSilver) {
      transfer = fundSilver;
      cents = Math.floor((transfer * COIN_CENTS) / priceSilver);
    }
  }
  // Hard coverage gate (defence in depth: the transfer-at-price
  // invariant already keeps B >= 1; if a forged state ever broke the
  // invariant, conversion shrinks rather than breach the rule).
  let guard = 0;
  while (
    cents > 0 &&
    coverageB(reserveSilver + transfer, outstandingCents + cents, priceSilver) < 1 &&
    guard < 8
  ) {
    cents -= 1;
    transfer = Math.ceil((cents * priceSilver) / COIN_CENTS);
    guard += 1;
  }
  if (cents <= 0) return { paidCents: 0, transferSilver: 0 };
  return { paidCents: cents, transferSilver: transfer };
}

/** One mission payment actually made by a conversion, with the
 * exact silver that moved fund -> reserve (S2's fund book records
 * its payout lines from these — never from a re-derivation). */
export interface KingsCoinMissionPaymentRecord {
  id: string;
  coinsCents: number;
  transferSilver: number;
  milestone: boolean;
  /** The part of the transfer that drew the milestone earmark. */
  milestoneSilver: number;
}

export interface ConversionSummary {
  salaryPaidCents: number;
  bonusPaidCents: number;
  missionPaidCents: number;
  issuedCents: number;
  /** Per-payment detail for the mission queue, in payment order. */
  missionPayments: KingsCoinMissionPaymentRecord[];
}

/**
 * Pay what is owed, in the design's binding priority (§1.4):
 *  1. the salary — an earned entitlement, debt-like, never deferred
 *     in favour of anything else;
 *  2. the monthly commitment bonus;
 *  3. the mission queue, FIFO, each entry at ITS acceptance-locked
 *     price (no retroactive repricing, ever). Recurring entries draw
 *     only the mission fund's free part; milestone entries may draw
 *     the milestone reserve first. A head that cannot be fully paid
 *     is paid as far as the fund reaches and keeps the remainder at
 *     the head of the queue.
 */
export function convertOwed(coin: KingsCoinState): { coin: KingsCoinState; summary: ConversionSummary } {
  const summary: ConversionSummary = {
    salaryPaidCents: 0,
    bonusPaidCents: 0,
    missionPaidCents: 0,
    issuedCents: 0,
    missionPayments: [],
  };
  if (!coin.unlocked) return { coin, summary };
  let next: KingsCoinState = { ...coin, missionQueue: [...coin.missionQueue] };

  const payOwed = (
    fund: 'salaryFundSilver' | 'missionFundSilver',
    owedCents: number,
    priceSilver: number,
    drawCapSilver?: number
  ): ConversionOutcome => {
    const available = Math.max(
      0,
      Math.min(next[fund], drawCapSilver ?? next[fund])
    );
    const out = convertFromFund(
      available,
      next.reserveSilver,
      next.coinCents,
      owedCents,
      priceSilver
    );
    if (out.paidCents <= 0) return out;
    next = {
      ...next,
      [fund]: next[fund] - out.transferSilver,
      reserveSilver: next.reserveSilver + out.transferSilver,
      coinCents: next.coinCents + out.paidCents,
      lifetimeIssuedCents: next.lifetimeIssuedCents + out.paidCents,
    };
    summary.issuedCents += out.paidCents;
    return out;
  };

  if (next.salaryOwedCents > 0) {
    const out = payOwed('salaryFundSilver', next.salaryOwedCents, next.priceSilver);
    if (out.paidCents > 0) {
      next = { ...next, salaryOwedCents: next.salaryOwedCents - out.paidCents };
      summary.salaryPaidCents = out.paidCents;
    }
  }
  if (next.bonusOwedCents > 0) {
    const out = payOwed('salaryFundSilver', next.bonusOwedCents, next.priceSilver);
    if (out.paidCents > 0) {
      next = { ...next, bonusOwedCents: next.bonusOwedCents - out.paidCents };
      summary.bonusPaidCents = out.paidCents;
    }
  }
  while (next.missionQueue.length > 0) {
    const head = next.missionQueue[0];
    const freeMission = Math.max(0, next.missionFundSilver - next.milestoneSilver);
    const cap = head.milestone ? next.missionFundSilver : freeMission;
    if (cap <= 0) break;
    const out = payOwed('missionFundSilver', head.coinsCents, head.lockedPriceSilver, cap);
    const paid = out.paidCents;
    if (paid <= 0) break;
    summary.missionPaidCents += paid;
    let milestoneSilverDrawn = 0;
    if (head.milestone) {
      // Milestone payments consume the earmark first, by the exact
      // silver that actually moved.
      const fromReserve = Math.min(next.milestoneSilver, out.transferSilver);
      milestoneSilverDrawn = fromReserve;
      next = { ...next, milestoneSilver: next.milestoneSilver - fromReserve };
    }
    summary.missionPayments.push({
      id: head.id,
      coinsCents: paid,
      transferSilver: out.transferSilver,
      milestone: head.milestone,
      milestoneSilver: milestoneSilverDrawn,
    });
    const rest = head.coinsCents - paid;
    next = {
      ...next,
      missionQueue:
        rest > 0
          ? [{ ...head, coinsCents: rest }, ...next.missionQueue.slice(1)]
          : next.missionQueue.slice(1),
    };
    if (rest > 0) break;
  }
  return { coin: next, summary };
}

/** S2's entry point (built here because the queue is fund law):
 * accept a mission payment at TODAY's price, locked forever. S2's
 * engine passes `lockedPriceSilver` when the price was locked
 * earlier (at the mission's activation) — the entry then carries
 * THAT price, clamped to the published band like hydrate does. */
export function enqueueMissionPayment(
  coin: KingsCoinState,
  coinsCents: number,
  labelAr: string,
  milestone: boolean,
  lockedPriceSilver?: number
): KingsCoinState {
  const cents = Math.max(0, Math.floor(coinsCents));
  if (cents <= 0 || coin.missionQueue.length >= MISSION_QUEUE_CAP) return coin;
  const entry: KingsCoinMissionPayment = {
    id: `kc-pay-${coin.nextPaymentSeq}`,
    coinsCents: cents,
    lockedPriceSilver:
      typeof lockedPriceSilver === 'number' && Number.isFinite(lockedPriceSilver) && lockedPriceSilver > 0
        ? Math.min(PRICE_MAX_SILVER, Math.max(PRICE_MIN_SILVER, Math.floor(lockedPriceSilver)))
        : coin.priceSilver,
    milestone,
    labelAr: labelAr.slice(0, 80),
  };
  return {
    ...coin,
    missionQueue: [...coin.missionQueue, entry],
    nextPaymentSeq: coin.nextPaymentSeq + 1,
  };
}

/** Whether new mission offers may open (§1.4 yield degree أ): the
 * free mission fund covers a one-coin reference payment and coverage
 * is whole. The reason is part of the answer — the card shows it. */
export function missionOffersOpen(coin: KingsCoinState): { open: boolean; reasonAr: string } {
  if (!coin.unlocked) return { open: false, reasonAr: 'عملة الملك لم تُفتح بعد — تُفتح حين تقوم القرية' };
  const free = Math.max(0, coin.missionFundSilver - coin.milestoneSilver);
  if (free < coin.priceSilver) {
    return { open: false, reasonAr: 'صندوق المهام ناقص — العروض متوقفة' };
  }
  if (coverageB(coin.reserveSilver, coin.coinCents, coin.priceSilver) < 1) {
    return { open: false, reasonAr: 'تغطية العملة دون الكاملة — الإصدار متوقف حتى تتعافى' };
  }
  return { open: true, reasonAr: 'الصندوق يغطي مكافآت جديدة' };
}

// ------------------------------------------------------------------
// E6 — spending: burn the coin, the reserve pays the seller
// ------------------------------------------------------------------

export type KingsCoinSpendCategory =
  | 'construction'
  | 'market'
  | 'bourse'
  | 'diamond'
  | 'decoration'
  | 'other';

export interface SpendOutcome {
  coin: KingsCoinState;
  coinsUsedCents: number;
  goldOutSilver: number;
  refused: boolean;
}

/**
 * Pay (part of) a gold-priced purchase in coins: at most SPEND_CAP_PCT
 * of the cost (قفل بيرو 2, provisionally adopted per design §5/§6.1),
 * never for Diamond or decoration (the owner's own exclusion), never
 * more than the balance, never more than the reserve can honour.
 * The coins BURN; the seller is paid goldOutSilver from the reserve —
 * value moves, nothing is minted. The caller credits the seller.
 */
export function spendCoins(
  coin: KingsCoinState,
  category: KingsCoinSpendCategory,
  goldCostSilver: number
): SpendOutcome {
  const refused: SpendOutcome = { coin, coinsUsedCents: 0, goldOutSilver: 0, refused: true };
  if (!coin.unlocked) return refused;
  if (category === 'diamond' || category === 'decoration') return refused;
  const cost = Math.max(0, Math.floor(goldCostSilver));
  if (cost <= 0 || coin.coinCents <= 0) return { ...refused, refused: false };
  const capCents = Math.floor((SPEND_CAP_PCT * cost) / coin.priceSilver);
  let coinsUsed = Math.min(coin.coinCents, capCents);
  let goldOut = Math.floor((coinsUsed * coin.priceSilver) / COIN_CENTS);
  if (goldOut > coin.reserveSilver) {
    coinsUsed = Math.floor((coin.reserveSilver * COIN_CENTS) / coin.priceSilver);
    goldOut = Math.floor((coinsUsed * coin.priceSilver) / COIN_CENTS);
  }
  if (coinsUsed <= 0 || goldOut <= 0) return { ...refused, refused: false };
  return {
    coin: {
      ...coin,
      coinCents: coin.coinCents - coinsUsed,
      reserveSilver: coin.reserveSilver - goldOut,
      lifetimeBurnedCents: coin.lifetimeBurnedCents + coinsUsed,
    },
    coinsUsedCents: coinsUsed,
    goldOutSilver: goldOut,
    refused: false,
  };
}

// ------------------------------------------------------------------
// E1/E5 — the monthly boundary step (processor-threaded)
// ------------------------------------------------------------------

export interface KingsCoinBoundaryFacts {
  level: number;
  provinceCount: number;
  meanWageGold: number;
  /** Cover value: treasury purse + palace-reachable valve. Measures
   * whether a surplus exists; it is NOT all spendable cash. */
  treasuryValueSilver: number;
  /** Silver actually sitting in the treasury purse — the only cash
   * the surplus transfer may draw (V3.263: capping at the combined
   * cover value minted the difference, because the caller's purse
   * floor truncated the debit while the fund was credited in full). */
  treasuryPurseSilver: number;
  monthlyOutflowSilver: number;
  totalMonths: number;
}

export interface KingsCoinBoundaryResult {
  coin: KingsCoinState;
  /** Silver the caller must move OUT of the treasury purse into the
   * mission fund (already credited inside the returned coin state). */
  surplusTransferSilver: number;
  summary: ConversionSummary;
}

/**
 * One month boundary for the coin system, in binding order:
 * rank/unlock refresh -> deduction-rate recomputation from the real
 * wage book -> treasury surplus transfer (cover > 9 months only) ->
 * milestone earmark top-up -> price publication -> monthly bonus
 * accrual (28 of the last 30 real days) -> conversion by priority.
 * Pure and deterministic: no wall clock anywhere — the bonus window
 * is measured against the latest recorded play day.
 */
export function kingsCoinMonthlyBoundary(
  coin: KingsCoinState,
  facts: KingsCoinBoundaryFacts
): KingsCoinBoundaryResult {
  const rank = kingsCoinRank(facts.level, facts.provinceCount);
  // Unlock is a ratchet (a village that stood does not un-stand);
  // rank follows the CURRENT kingdom shape.
  let next: KingsCoinState = {
    ...coin,
    rankIndex: rank,
    unlocked: coin.unlocked || rank >= 0,
  };
  const summary0: ConversionSummary = {
    salaryPaidCents: 0,
    bonusPaidCents: 0,
    missionPaidCents: 0,
    issuedCents: 0,
    missionPayments: [],
  };
  if (!next.unlocked) {
    return { coin: next, surplusTransferSilver: 0, summary: summary0 };
  }

  next = { ...next, deductionRatePct: computeDeductionRatePct(facts.meanWageGold) };

  // Treasury surplus (design §1.2 flow 3): only the excess over a
  // 9-month cover, only 2% of it, only from a real treasury — and
  // (V3.263) never more than the treasury purse actually holds, so
  // the credited transfer always equals the caller's real debit.
  let surplusTransferSilver = 0;
  const outflow = Math.max(0, Math.floor(facts.monthlyOutflowSilver));
  const treasuryValue = Math.max(0, Math.floor(facts.treasuryValueSilver));
  const treasuryPurse = Math.max(0, Math.floor(facts.treasuryPurseSilver));
  if (outflow > 0 && treasuryValue > SURPLUS_COVER_MONTHS * outflow) {
    const excess = treasuryValue - SURPLUS_COVER_MONTHS * outflow;
    surplusTransferSilver = Math.min(
      treasuryPurse,
      Math.floor((excess * SURPLUS_RATE_PCT) / 100)
    );
    if (surplusTransferSilver > 0) {
      next = { ...next, missionFundSilver: next.missionFundSilver + surplusTransferSilver };
    }
  }

  // Price publication for the new month (before conversions, so the
  // month's issuance prices at the fresh published price; queued
  // mission entries keep their locked prices by construction).
  next = {
    ...next,
    priceSilver: computePriceSilver(next.reserveSilver, next.coinCents),
  };

  // Milestone earmark: half of the mission fund's free part is
  // earmarked to the milestone reserve; the other half stays
  // available for recurring mission payments.
  const freePart = Math.max(0, next.missionFundSilver - next.milestoneSilver);
  const earmarkMove = Math.floor((freePart * MILESTONE_EARMARK_SHARE_PCT) / 100);
  if (earmarkMove > 0) {
    next = { ...next, milestoneSilver: next.milestoneSilver + earmarkMove };
  }

  // Monthly commitment bonus: >= 28 qualified days inside the last
  // 30 real days (2-day grace, locked formula), once per game month.
  // V3.482: strictly before the boundary month — a future stamp
  // (forged into live state) differs from this month but must mint
  // nothing; only a past stamp is due.
  if (next.lastBonusMonth < facts.totalMonths && next.qualifiedDayKeys.length > 0) {
    const keys = [...next.qualifiedDayKeys].sort();
    const latest = keys[keys.length - 1];
    const latestMs = Date.parse(`${latest}T00:00:00Z`);
    const inWindow = keys.filter((k) => {
      const ms = Date.parse(`${k}T00:00:00Z`);
      return Number.isFinite(ms) && latestMs - ms <= BONUS_WINDOW_DAYS * 24 * 3600 * 1000;
    }).length;
    if (inWindow >= BONUS_QUALIFIED_DAYS) {
      const rankIdx = Math.min(2, Math.max(0, next.rankIndex));
      next = {
        ...next,
        bonusOwedCents: next.bonusOwedCents + MONTHLY_BONUS_CENTS[rankIdx],
        lastBonusMonth: facts.totalMonths,
      };
    }
  }

  const converted = convertOwed(next);
  return {
    coin: converted.coin,
    surplusTransferSilver,
    summary: converted.summary,
  };
}

// ------------------------------------------------------------------
// E7 — one honest funding / reserve / spending view (V3.309)
// ------------------------------------------------------------------

export interface KingsCoinFundingView {
  unlocked: boolean;
  coverageFull: boolean;
  freeMissionSilver: number;
  owedCents: number;
  linesAr: string[];
}

/**
 * Player-facing truth about where King's Coin money comes from,
 * what backs it, and where it can actually be spent. Derived from
 * the same constants and state the engine reads — no new numbers,
 * no invented income stream. In particular: the market/bourse fee
 * share is a ready hook with no fee reaching it today, goal-reward
 * coins are a game grant recorded with reserve at claim time, with
 * no treasury deduction (owner law V3.409; they do not come out of
 * the two funds), and spending exists only on the
 * construction / land-with-building path, capped at half the cost.
 */
export function kingsCoinFundingView(coin: KingsCoinState): KingsCoinFundingView {
  const b = coverageB(coin.reserveSilver, coin.coinCents, coin.priceSilver);
  const coverageFull = coin.coinCents <= 0 || b >= 1;
  const freeMissionSilver = Math.max(0, coin.missionFundSilver - coin.milestoneSilver);
  const owedCents =
    Math.max(0, coin.salaryOwedCents) +
    Math.max(0, coin.bonusOwedCents) +
    coin.missionQueue.reduce((sum, q) => sum + Math.max(0, q.coinsCents), 0);
  const linesAr: string[] = [];
  if (!coin.unlocked) {
    linesAr.push('عملة الملك لسه مقفولة حتى المستوى ٢.');
    linesAr.push('قبلها مفيش خصم أجور ولا صرف بالبناء.');
    if (coin.coinCents > 0) {
      linesAr.push('عملات الجائزة محفوظة؛ صرفها يستنى فتح العملة.');
    }
  } else {
    linesAr.push(
      `خصم آلي ${coin.deductionRatePct}٪ من الأجر اللي اتدفع فعلًا`
    );
    linesAr.push(
      `النظام يحسبه بين ${DEDUCTION_MIN_PCT}٪ و${DEDUCTION_CAP_PCT}٪، مش الملك.`
    );
    linesAr.push(
      `${SALARY_SHARE_PCT}٪ لصندوق الراتب و${MISSION_SHARE_PCT}٪ لصندوق المهام`
    );
  }
  linesAr.push(
    `فائض الخزينة للمهام لو غطاها عدّى ${SURPLUS_COVER_MONTHS} شهور.`
  );
  linesAr.push(`${SURPLUS_RATE_PCT}٪ من الزيادة، بحد محفظة الخزينة فعلًا.`);
  linesAr.push('رسوم السوق والبورصة لصندوق المهام صفر دلوقتي.');
  linesAr.push('عملات جوائز الأهداف منحة من اللعبة وقت الاستلام.');
  linesAr.push('من غير خصم من الخزينة.');
  linesAr.push('الاحتياطي ذهب يغطي العملات القائمة.');
  linesAr.push('ذهب الصندوق يتحول لاحتياطي وعملات عند الدفع.');
  linesAr.push('المستحق اللي الصندوق مش مكفيه بيستنى.');
  linesAr.push(
    `السعر بين ${PRICE_MIN_SILVER / SILVER_PER_GOLD} ذهب و${PRICE_MAX_SILVER / SILVER_PER_GOLD} ذهب حوالين ${PRICE_ANCHOR_SILVER / SILVER_PER_GOLD} ذهب.`
  );
  linesAr.push('مكافأة المهمة بسعر يوم قبولها.');
  linesAr.push('ذخيرة المعالم محجوزة؛ العادية من الجزء الحر.');
  if (!coverageFull) {
    linesAr.push('التغطية دون الكاملة؛ عروض مهام جديدة واقفة.');
  }
  linesAr.push(
    `الصرف بالبناء أو الأرض مع مبناها، بحد أقصى ${SPEND_CAP_PCT}٪ من الكلفة.`
  );
  linesAr.push('وبحد رصيدك والاحتياطي؛ العملات تتحرق عند الصرف.');
  linesAr.push('مش وسيلة دفع في السوق أو البورصة دلوقتي.');
  linesAr.push('لا ماس ولا زخارف، ولا بتتحول لذهب في إيدك.');
  // V3.930: lifetime issued/burned counters are shown in
  // kingsCoinLines, but there is no per-movement coin ledger —
  // declare that instead of implying a full history exists.
  linesAr.push('مفيش دفتر حركات مستقل للعملة دلوقتي.');
  return { unlocked: coin.unlocked, coverageFull, freeMissionSilver, owedCents, linesAr };
}

// ------------------------------------------------------------------
// E7 — inspector/card lines (real counts as the reasons)
// ------------------------------------------------------------------

// V3.1496: coin amounts are exact hundredths — name whole coins
// and their parts («عملة واحدة و25 جزءًا») instead of bare decimals
// («1.25 عملة»); parts are already «أجزاء عملة ملكية» to the player.
export function formatCoinsAr(cents: number): string {
  const safe = Math.max(0, Math.floor(cents));
  const whole = Math.floor(safe / COIN_CENTS);
  const part = safe % COIN_CENTS;
  const coinWord = whole === 1 ? 'عملة واحدة'
    : whole === 2 ? 'عملتان'
    : whole >= 3 && whole <= 10 ? `${whole} عملات`
    : `${whole} عملة`;
  const partWord = part === 1 ? 'جزء واحد'
    : part === 2 ? 'جزآن'
    : part >= 3 && part <= 10 ? `${part} أجزاء`
    : `${part} جزءًا`;
  if (whole === 0 && part === 0) return '0 عملة';
  if (part === 0) return coinWord;
  if (whole === 0) return `${partWord} من عملة الملك`;
  return `${coinWord} و${partWord}`;
}

export function kingsCoinLines(coin: KingsCoinState, nowMs: number = Date.now()): Array<{ labelAr: string; valueAr: string }> {
  const fmtCoins = formatCoinsAr;
  const fmtGold = (silver: number) => formatSilverAr(silver);
  const b = coverageB(coin.reserveSilver, coin.coinCents, coin.priceSilver);
  const offers = missionOffersOpen(coin);
  const playedMsToday = coin.play.dayKey === realDayKey(nowMs) ? coin.play.playedMs : 0;
  const playedMin = Math.floor(playedMsToday / 60000);
  const playedLabel = playedMsToday > 0 && playedMin === 0 ? 'أقل من دقيقة' : minutesCountAr(playedMin);
  const kindsToday = coin.play.dayKey === realDayKey(nowMs) ? coin.play.kinds.length : 0;
  return [
    { labelAr: 'رصيدك من عملة الملك', valueAr: fmtCoins(coin.coinCents) },
    {
      labelAr: 'سعر اليوم',
      valueAr: `${formatSilverAr(coin.priceSilver)} للعملة (بين 8 ذهب و12 ذهب)`,
    },
    {
      labelAr: 'تغطية العملة',
      valueAr: coin.coinCents <= 0 ? 'لا عملات قائمة بعد' : b >= 1 ? 'كاملة ✓' : 'دون الكاملة ✗',
    },
    { labelAr: 'احتياطي التغطية', valueAr: fmtGold(coin.reserveSilver) },
    { labelAr: 'صندوق الراتب', valueAr: fmtGold(coin.salaryFundSilver) },
    {
      labelAr: 'صندوق المهام',
      valueAr: `${fmtGold(coin.missionFundSilver)} (منها ذخيرة معالم ${fmtGold(coin.milestoneSilver)})`,
    },
    {
      // V3.275 honesty: no market/bourse transaction fee is
      // collected today, so this declared fund stream is zero —
      // never present it as current income.
      labelAr: 'رسوم السوق والبورصة لصندوق المهام',
      valueAr: 'صفر دلوقتي —\nمفيش رسم معاملة بيتحصل',
    },
    {
      labelAr: 'خصم الأجور التلقائي',
      valueAr: `${coin.deductionRatePct}٪ من الأجر المدفوع —\nيتحسب من حال مملكتك`,
    },
    {
      labelAr: 'راتب مستحق لم يُصرف',
      valueAr: fmtCoins(coin.salaryOwedCents + coin.bonusOwedCents),
    },
    {
      labelAr: 'لعب اليوم الحقيقي',
      // V3.1794: kind count takes its counted-noun form
      // («1 نوع», «2 نوعان», «11 نوعًا»), not a fixed plural.
      valueAr: `${playedLabel} موقعة · ${typesCountAr(kindsToday)} من الأفعال\n(يلزم 60 دقيقة و3 أنواع)`,
    },
    {
      labelAr: 'عروض المهام',
      valueAr: offers.open ? 'مفتوحة' : `متوقفة — ${offers.reasonAr}`,
    },
    {
      labelAr: 'مكافآت في طابور الدفع',
      valueAr: `${coin.missionQueue.length}`,
    },
    {
      // V3.930: lifetime counters existed in state but were never
      // shown; display the real recorded totals.
      labelAr: 'إجمالي ما صدر من العملة',
      valueAr: fmtCoins(coin.lifetimeIssuedCents),
    },
    {
      labelAr: 'إجمالي ما اتحرق بالصرف',
      valueAr: fmtCoins(coin.lifetimeBurnedCents),
    },
  ];
}
