/**
 * Shadow Kingdoms — shared types (DESIGN.md Elements 0–9).
 *
 * A shadow kingdom is a full GameState driven by a persona policy,
 * registered in the same world registry real kingdoms use. This file
 * holds only types; all behaviour lives in the element modules.
 */
import type { GameAction } from '../gameState';
import type { GameState } from '../types';
import type {
  EmbassyAgreement,
  MarketListing,
  WorldBourseKingdomVolume,
  WorldKingdom,
  WorldPos,
} from '../../net/worldTypes';
import type { PersonaId, PersonaParams } from './shadowConfig';

export type ShadowKind = 'shadow' | 'player';
export type ShadowStatus = 'active' | 'retiring' | 'retired';

/**
 * One king decision — the trace recorder's dispatch vocabulary
 * (DESIGN §4, D-3): a real reducer action plus the reason the policy
 * took it, in the policy's own terms. Shadow decisions enter the
 * training corpus in exactly this shape (B56).
 */
export interface KingDecision {
  action: GameAction;
  reason: string;
}

/** A decision as logged for a shadow reign (recorder-compatible core:
 *  runId = kingdom uid, seq is per-kingdom monotonic). */
export interface ShadowDecisionLogEntry {
  v: 1;
  runId: string;
  persona: string;
  month: number;
  seq: number;
  actionType: string;
  reason: string;
  accepted: boolean;
}

/** Trailing interaction counters vs one other kingdom (DESIGN §1.6:
 *  visas exchanged + market volume + active embassies). */
export interface InteractionMonth {
  month: number;
  visas: number;
  marketVolume: number;
}

export interface ShadowKingdomRecord {
  uid: string;
  kind: ShadowKind;
  status: ShadowStatus;
  nameAr: string;
  rulerName: string;
  pos: WorldPos;
  personaId: PersonaId;
  /** Jittered posture actually in force for this reign (Element 3). */
  params: PersonaParams;
  /** The full simulated kingdom — the same GameState a player runs. */
  state: GameState;
  genesisMonth: number;
  /** Deterministic clock base for this kingdom's drive path. */
  nowMs: number;
  /** Months fully processed by the runner. */
  monthsRun: number;
  /** Processing hour offset within the month (Element 2 stagger). */
  staggerHour: number;
  decisionSeq: number;
  decisionLog: ShadowDecisionLogEntry[];
  /** Per-other-kingdom trailing interaction months (retirement). */
  interactions: Record<string, InteractionMonth[]>;
  peakPopulation: number;
  /** Retirement season bookkeeping (Element 7). */
  retireStartMonth: number | null;
  retireCause: 'arrival' | 'defection' | null;
  /** Treasury at the moment retirement was announced (season audit). */
  retireSeasonStartGold: number | null;
  /** Gold raised by settlement stock sales during the season. */
  retireBourseProceeds: number;
  /** Set when a month failed and was quarantined (Element 2). */
  quarantinedMonth: number | null;
}

/** A chapter of the Kingdom History Book for a retired shadow
 *  (DESIGN §1.6.5): name, ruler, years, peak, cause — kept forever. */
export interface ShadowHistoryEntry {
  uid: string;
  nameAr: string;
  rulerName: string;
  personaId: PersonaId;
  genesisMonth: number;
  retiredMonth: number;
  peakPopulation: number;
  cause: 'arrival' | 'defection';
  finalDividendGold: number;
  citizensMigrated: number;
  citizensRemained: number;
}

/** Events are the ONLY source the presence layer may speak from
 *  (Element 6: no memory, no claim — every line traces to one). */
export type ShadowWorldEvent =
  | { kind: 'genesis'; month: number; uid: string }
  | { kind: 'ring-growth'; month: number; uid: string }
  | { kind: 'trade'; month: number; uid: string; resource: string; side: 'buy' | 'sell'; qty: number }
  | { kind: 'market-sale'; month: number; fromUid: string; toUid: string; resource: string; qty: number; gold: number }
  | { kind: 'listing-created'; month: number; uid: string; resource: string; qty: number; unitPrice: number }
  | { kind: 'embassy'; month: number; aUid: string; bUid: string }
  | { kind: 'visa'; month: number; fromUid: string; toUid: string; citizenName: string; reasonAr: string }
  | { kind: 'retirement-announced'; month: number; uid: string; cause: 'arrival' | 'defection' }
  | { kind: 'retirement-settled'; month: number; uid: string; dividendGold: number }
  | { kind: 'quarantine'; month: number; uid: string };

export interface ShadowWorldState {
  worldSeed: number;
  /** All local kingdoms, insertion-ordered (player first if present). */
  kingdoms: ShadowKingdomRecord[];
  /** The world palace purse: visa fees land here (visas.ts settles a
   *  departure as carried + fee, the fee owed to the world office).
   *  Counted in world conservation — it is a purse, not a void. */
  worldPalaceGold: number;
  /** World market book (Element 4): listings escrow real stock. */
  listings: MarketListing[];
  /** Goods escrowed out of sellers' warehouses, by listing id. */
  listingEscrow: Record<string, number>;
  /** Monotonic listing counter — listing ids must never collide,
   *  even as listings are bought and expire (escrow is keyed by id). */
  listingSeq: number;
  embassies: EmbassyAgreement[];
  /** Per-kingdom world-bourse volume records (Element 4 mirror of
   *  the online layer's WorldBourseKingdomVolume docs). */
  bourseVolumes: WorldBourseKingdomVolume[];
  /** Wash-trade guard memory (Element 4): pair|resource|month →
   *  direction taken. Lives in the world state — never in module
   *  scope — so two worlds replayed in one process stay identical. */
  washMemory: Record<string, string>;
  events: ShadowWorldEvent[];
  historyBook: ShadowHistoryEntry[];
  /** Names of retired kingdoms — never reused (DESIGN §1.6.5). */
  retiredNames: string[];
  /** Set by the caller when a real player arrives in the local
   *  world: the next monthly advance retires the least-interacted
   *  shadow (Element 7). */
  arrivalPending: boolean;
  monthsAdvanced: number;
}

/** The privacy-safe public summary of a local kingdom — exactly the
 *  WorldKingdom shape real neighbours publish (Element 0). */
export type ShadowSummary = WorldKingdom;
