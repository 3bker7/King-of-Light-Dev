/**
 * Shadow Kingdoms — Element 7: retirement & settlement (the yield
 * protocol, DESIGN §1.6).
 *
 * A shadow leaves the way a kingdom should — obligations honoured,
 * citizens free to choose, memory kept. The world never blinks a
 * neighbour out of existence.
 *
 * Triggers (the ONLY two; no player action can evict a shadow):
 * a real player's arrival, or population reaching 0 by completed
 * defection. The retiring shadow is the one with the lowest
 * interaction score (visas + market volume + embassies over the
 * trailing 12 months) — the neighbour the player actually knows is
 * the last to go.
 *
 * Settlement order, declared and audited:
 *  (a) outstanding wage obligations (arrears) paid to citizens;
 *  (b) istisna' obligations settled at contract terms
 *      (repayable - paidSoFar, a number fixed at contract time and
 *      never grown — the engine's own istisna' law);
 *  (c) remaining stock sold on the bourse at market prices across
 *      the season (buyers pay — transfer, not minting);
 *  (d) the residual treasury paid to the kingdom's own citizens as
 *      a final dividend, pro-rata to lifetime tax contribution
 *      where a contribution record exists. THE ENGINE KEEPS NO
 *      PER-CITIZEN TAX RECORD (tax is withheld in monthly
 *      aggregates), so the board's declared fallback (DESIGN §3,
 *      E-c) is the operative rule in this build: EQUAL shares among
 *      current citizens, declared in every settlement report —
 *      never silent. If no citizens remain, the residual passes to
 *      the world palace purse (بيت المال) — counted, not voided.
 * After settlement the shadow's treasury reads exactly 0.
 */
import { transferGold } from '../goldLedger';
import { appendGoldLedgerEntry } from '../goldLedger';
import { INTERACTION_WINDOW_MONTHS, RETIREMENT_SEASON_MONTHS } from './shadowConfig';
import { applyDecisions } from './shadowRunner';
import type { GameState, TradedResourceKey } from '../types';
import type {
  KingDecision,
  ShadowKingdomRecord,
  ShadowWorldState,
} from './shadowTypes';

/** An active embassy weighs 5 interaction units — declared here:
 *  heavier than a single visa (a standing relationship), lighter
 *  than a month of real trade. */
export const EMBASSY_INTERACTION_WEIGHT = 5;

export function interactionScore(
  world: ShadowWorldState,
  rec: ShadowKingdomRecord,
  month: number
): number {
  let score = 0;
  const windowStart = month - INTERACTION_WINDOW_MONTHS;
  for (const list of Object.values(rec.interactions)) {
    for (const e of list) {
      if (e.month > windowStart && e.month <= month) {
        score += e.visas + e.marketVolume;
      }
    }
  }
  const embassies = world.embassies.filter(
    (e) =>
      e.status === 'active' && (e.hostUid === rec.uid || e.guestUid === rec.uid)
  ).length;
  return score + embassies * EMBASSY_INTERACTION_WEIGHT;
}

/** The least-interacted active shadow, or null. Deterministic:
 *  score ascending, then uid ascending. */
export function pickRetirementCandidate(
  world: ShadowWorldState,
  month: number
): ShadowKingdomRecord | null {
  const candidates = world.kingdoms.filter(
    (k) => k.kind === 'shadow' && k.status === 'active'
  );
  if (candidates.length === 0) return null;
  return [...candidates].sort((a, b) => {
    const d = interactionScore(world, a, month) - interactionScore(world, b, month);
    return d !== 0 ? d : a.uid.localeCompare(b.uid);
  })[0];
}

export function beginRetirement(
  world: ShadowWorldState,
  rec: ShadowKingdomRecord,
  cause: 'arrival' | 'defection',
  month: number
): void {
  if (rec.status !== 'active') return;
  rec.status = 'retiring';
  rec.retireStartMonth = month;
  rec.retireCause = cause;
  rec.retireSeasonStartGold = rec.state.gold;
  rec.retireBourseProceeds = 0;
  world.events.push({ kind: 'retirement-announced', month, uid: rec.uid, cause });
}

/** Exact integer shares summing to `total` (largest-remainder), so a
 *  dividend or arrears payment leaves a treasury of exactly 0 —
 *  rounding never strands a coin. */
export function exactShares(
  total: number,
  weights: ReadonlyArray<{ id: number; weight: number }>
): Array<{ citizenId: number; amount: number }> {
  const t = Math.max(0, Math.floor(total));
  if (t === 0 || weights.length === 0) return [];
  const wSum = weights.reduce((a, w) => a + Math.max(0, w.weight), 0);
  const eff = weights.map((w) => ({
    id: w.id,
    weight: wSum > 0 ? Math.max(0, w.weight) : 1,
  }));
  const effSum = eff.reduce((a, w) => a + w.weight, 0);
  const raw = eff.map((w) => (t * w.weight) / effSum);
  const base = raw.map((r) => Math.floor(r));
  let remainder = t - base.reduce((a, b) => a + b, 0);
  const byFrac = eff
    .map((w, i) => ({ id: w.id, frac: raw[i] - base[i], i }))
    .sort((a, b) => b.frac - a.frac || a.id - b.id);
  const amounts = new Map(eff.map((w, i) => [w.id, base[i]]));
  for (const f of byFrac) {
    if (remainder <= 0) break;
    amounts.set(f.id, (amounts.get(f.id) ?? 0) + 1);
    remainder--;
  }
  return [...amounts.entries()]
    .filter(([, amount]) => amount > 0)
    .map(([citizenId, amount]) => ({ citizenId, amount }));
}

export interface SettlementReport {
  uid: string;
  treasuryBefore: number;
  arrearsPaid: number;
  istisnaPaid: number;
  istisnaShortfall: number;
  dividendGold: number;
  dividendToWorldPalace: number;
  residualAfter: number;
  /** The audited identity: treasuryBefore = arrears + istisna +
   *  dividend + palace + 0 residual. */
  identityHolds: boolean;
  dividendBasis: 'equal-shares-fallback (no per-citizen tax record exists in the engine)';
}

/**
 * The settlement chain (single audited pass at season end). Any
 * step's shortfall is reported in the open — the chain never
 * half-settles silently; a treasury that cannot reach 0 stops the
 * retirement (the shadow persists) and the report says why.
 */
export function finalizeSettlement(
  world: ShadowWorldState,
  rec: ShadowKingdomRecord,
  month: number
): SettlementReport {
  let state: GameState = rec.state;
  const treasuryBefore = state.gold;
  const citizens = state.citizens;
  let arrearsPaid = 0;
  let istisnaPaid = 0;
  let istisnaShortfall = 0;

  // (a) Wage obligations: the arrears pool is owed to the workforce.
  const arrears = Math.max(0, Math.floor(state.arrears ?? 0));
  if (arrears > 0 && citizens.length > 0 && state.gold > 0) {
    const pay = Math.min(arrears, state.gold);
    const shares = exactShares(pay, citizens.map((c) => ({ id: c.id, weight: 1 })));
    const res = transferGold(state, {
      from: 'treasury', to: 'citizens', amount: pay, kind: 'payroll',
      labelAr: `تصفية مملكة ظل ← أجور متأخرة — ${rec.nameAr}`,
      citizenShares: shares, exact: true,
    });
    if (res.ok) {
      state = res.state;
      arrearsPaid = res.moved;
      state = { ...state, arrears: arrears - arrearsPaid };
    }
  }

  // (b) Istisna' at contract terms: repayable was fixed at contract
  // time and never grows; pay what the treasury holds, declare any
  // shortfall — the contract is NOT forgiven silently.
  const ci = state.constructionIstisna;
  if (ci && (ci.status === 'active' || ci.status === 'frozen')) {
    const due = Math.max(0, Math.floor(ci.repayable - ci.paidSoFar));
    if (due > 0) {
      const pay = Math.min(due, state.gold);
      if (pay > 0) {
        const res = transferGold(state, {
          from: 'treasury', to: 'bank', amount: pay, kind: 'build',
          labelAr: `تصفية مملكة ظل ← سداد استصناع — ${rec.nameAr}`,
          exact: true,
        });
        if (res.ok) {
          state = res.state;
          istisnaPaid = res.moved;
        }
      }
      istisnaShortfall = due - istisnaPaid;
      const fullyPaid = istisnaShortfall === 0;
      state = {
        ...state,
        constructionIstisna: {
          ...ci,
          paidSoFar: ci.paidSoFar + istisnaPaid,
          status: fullyPaid ? 'settled' : ci.status,
          settledContracts: ci.settledContracts + (fullyPaid ? 1 : 0),
        },
      };
    }
  }

  // (d) The residual to the citizens (equal-share fallback, above),
  // or to the world palace purse when no citizen remains.
  let dividendGold = 0;
  let dividendToWorldPalace = 0;
  const residual = state.gold;
  if (residual > 0) {
    if (citizens.length > 0) {
      const shares = exactShares(residual, citizens.map((c) => ({ id: c.id, weight: 1 })));
      const res = transferGold(state, {
        from: 'treasury', to: 'citizens', amount: residual, kind: 'gift',
        labelAr: `تصفية مملكة ظل ← توزيع أخير على المواطنين — ${rec.nameAr}`,
        citizenShares: shares, exact: true,
      });
      if (res.ok) {
        state = res.state;
        dividendGold = res.moved;
      }
    } else {
      world.worldPalaceGold += residual;
      dividendToWorldPalace = residual;
      state = {
        ...state,
        gold: 0,
        ledger: appendGoldLedgerEntry(
          state.ledger, month * 30, 'gift', -residual,
          `تصفية مملكة ظل ← بيت المال — ${rec.nameAr}`
        ),
      };
    }
  }

  rec.state = state;
  const residualAfter = state.gold;
  const identityHolds =
    residualAfter === 0 &&
    treasuryBefore === arrearsPaid + istisnaPaid + dividendGold + dividendToWorldPalace;

  if (identityHolds) {
    rec.status = 'retired';
    // Embassies dissolve; listings return their escrow to the
    // wilderness stock the remaining citizens inherit.
    for (const e of world.embassies) {
      if (e.status === 'active' && (e.hostUid === rec.uid || e.guestUid === rec.uid)) {
        e.status = 'dissolved';
        e.dissolveEffectiveMonth = month;
      }
    }
    world.listings = world.listings.filter((l) => {
      if (l.sellerUid !== rec.uid) return true;
      const w = rec.state.warehouse as unknown as Record<string, number>;
      rec.state = {
        ...rec.state,
        warehouse: {
          ...rec.state.warehouse,
          [l.resource]: (w[l.resource] ?? 0) + (world.listingEscrow[l.id] ?? l.qty),
        },
      };
      delete world.listingEscrow[l.id];
      return false;
    });
    world.retiredNames.push(rec.nameAr);
    world.historyBook.push({
      uid: rec.uid,
      nameAr: rec.nameAr,
      rulerName: rec.rulerName,
      personaId: rec.personaId,
      genesisMonth: rec.genesisMonth,
      retiredMonth: month,
      peakPopulation: rec.peakPopulation,
      cause: rec.retireCause ?? 'arrival',
      finalDividendGold: dividendGold,
      citizensMigrated: 0, // filled by the orchestrator from visa events
      citizensRemained: rec.state.population,
    });
    world.events.push({
      kind: 'retirement-settled', month, uid: rec.uid, dividendGold,
    });
  }

  return {
    uid: rec.uid,
    treasuryBefore,
    arrearsPaid,
    istisnaPaid,
    istisnaShortfall,
    dividendGold,
    dividendToWorldPalace,
    residualAfter,
    identityHolds,
    dividendBasis: 'equal-shares-fallback (no per-citizen tax record exists in the engine)',
  };
}

/**
 * One month of the retirement season's stock wind-down (step c):
 * sell a season-share of every stocked good on the kingdom's own
 * bourse at market prices, through the reducer — buyers pay, the
 * proceeds are measured from the treasury delta, nothing is minted.
 */
export function runSeasonStockSale(
  rec: ShadowKingdomRecord,
  month: number,
  seasonMonthIndex: number
): void {
  const remaining = Math.max(1, RETIREMENT_SEASON_MONTHS - seasonMonthIndex + 1);
  const w = rec.state.warehouse as unknown as Record<string, number>;
  const decisions: KingDecision[] = [];
  for (const key of Object.keys(w)) {
    const stock = Math.floor(w[key] ?? 0);
    if (stock <= 0) continue;
    const qty = Math.max(1, Math.ceil(stock / remaining));
    decisions.push({
      action: {
        type: 'TRADE_RESOURCE',
        resource: key as TradedResourceKey,
        side: 'sell',
        quantity: qty,
      },
      reason: `retirement settlement sale: ${key} stock ${stock}, season share 1/${remaining}`,
    });
  }
  if (decisions.length === 0) return;
  const goldBefore = rec.state.gold;
  const applied = applyDecisions(rec, decisions, month);
  rec.state = applied.state;
  rec.retireBourseProceeds += Math.max(0, rec.state.gold - goldBefore);
}
