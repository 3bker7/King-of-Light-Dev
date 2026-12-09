/**
 * Shadow Kingdoms — the world orchestrator.
 *
 * One monthly advance, in a fixed deterministic order:
 *   1. retirement triggers (arrival / completed defection)
 *   2. ring growth (player levels 3 and 5, cap 5)
 *   3. each live kingdom's engine month (persona → runner), in
 *      stagger order; a retiring kingdom also runs its season's
 *      stock sale, and settles at season end
 *   4. world-market intents + listing expiry
 *   5. visa exchange under the unchanged constants
 *
 * The player record: in the live game the human drives his own
 * kingdom through the App and this module owns only shadows. For
 * tests and the battery, createWorldWithPlayer adds a local player
 * record driven by a persona policy — a declared scripted stand-in
 * (the battery's scripted kings, B54/B56 pattern), never presented
 * as a human.
 */
import { createFreshGameState } from '../gameState';
import { createSeededRng, hashSeedString } from '../rng';
import {
  PERSONA_PARAMS,
  SHADOW_RING_AT_GENESIS,
  SHADOW_RING_CAP,
  SHADOW_RING_GROWTH_LEVELS,
  SHADOW_TIME_BASE_MS,
  type PersonaId,
} from './shadowConfig';
import {
  addGenesisShadows,
  pinGenesisAttrs,
  buildShadowSummary,
  createEmptyShadowWorld,
  growShadowRing,
  jitterParams,
  occupiedCells,
} from './shadowGenesis';
import { createPersonaPolicy, registerPersonaPolicies } from './shadowPersonas';
import { stepShadowMonth, type MonthStepResult } from './shadowRunner';
import { exchangeVisasForMonth } from './shadowVisas';
import { expireListings, mirrorBourseVolumes, runMarketIntents } from './shadowMarket';
import {
  beginRetirement,
  finalizeSettlement,
  pickRetirementCandidate,
  runSeasonStockSale,
  type SettlementReport,
} from './shadowRetirement';
import { RETIREMENT_SEASON_MONTHS } from './shadowConfig';
import type {
  ShadowKingdomRecord,
  ShadowSummary,
  ShadowWorldState,
} from './shadowTypes';
import type { GameState } from '../types';

export const PLAYER_UID = 'player';

/** Total value in SILVER of one kingdom across every purse the
 *  ledger knows — the recorder battery's conservation definition
 *  (Mizan §8-1), with ONE measured correction:
 *
 *  DISSECTION (Phase 2 battery, 2026-12-01, estate of citizen 9,
 *  shadow:3, month 31): the faraid pool was 16,400 silver and the
 *  shares summed to exactly 16,400 — the engine conserves to the
 *  silver. But this meter rose by exactly +6,834, the new balance
 *  of inheritanceTrustsSilver (two minor heirs' shares). Cause: a
 *  minor's trust is palace CUSTODY — it physically sits inside the
 *  palace purse as the heldEstates earmark (68 gold) plus the
 *  palace silver fraction (34) — and the verbatim recorder meter
 *  counted it TWICE: once inside palaceOfPeople.gold/silver, once
 *  again as the itemised trust record. (Mirror image of the AI
 *  team's gold-break finding: their meter was blind to silver
 *  purses; this one double-counted a custody purse.) The trust
 *  record is an ITEMISATION of palace custody, not a purse, so it
 *  is excluded here; silver purses are counted at face value (the
 *  recorder's ≤99 clamps assumed remainder semantics that custody
 *  fractions do not obey). */
export function kingdomSilverValue(s: GameState): number {
  let v =
    (s.gold +
      s.citizens.reduce((a, c) => a + (c.wealth || 0), 0) +
      (s.palaceOfPeople?.gold ?? 0) +
      (s.peoplesBank?.gold ?? 0)) *
    100;
  v += s.citizens.reduce((a, c) => a + (c.wageSilver ?? 0), 0);
  v += s.treasurySilver ?? 0;
  v += s.palaceOfPeople?.silver ?? 0;
  v += s.peoplesBank?.silver ?? 0;
  return v;
}

/** The whole local world's silver value, world palace purse
 *  included. The conservation gate: this number's drift over any
 *  run, retirements included, is exactly 0. */
export function shadowWorldSilverValue(world: ShadowWorldState): number {
  return (
    world.kingdoms.reduce((a, k) => a + kingdomSilverValue(k.state), 0) +
    world.worldPalaceGold * 100
  );
}

/** Deterministic fingerprint of a kingdom's reign (determinism
 *  gate): identical (seed, decisions) ⇒ identical fingerprint. */
export function kingdomFingerprint(rec: ShadowKingdomRecord): string {
  const s = rec.state;
  const parts = [
    rec.uid, rec.status, s.gold, s.population, s.totalMonths,
    s.citizens.map((c) => `${c.id}:${c.wealth}:${c.jobCubeId ?? '-'}`).join(','),
    s.cubes.map((c) => `${c.owner}:${c.themeId ?? ''}:${c.secondThemeId ?? ''}`).join(','),
    JSON.stringify(s.warehouse),
    Math.round(s.reputation * 1000), Math.round(s.satisfaction * 1000),
  ];
  return `${hashSeedString(parts.join('|'))}`;
}

/** Add a local player record at the origin (battery/test stand-in,
 *  driven by the given persona). BFS then places shadows beside it,
 *  exactly as it will place them beside a real player. */
export function createWorldWithPlayer(
  worldSeed: number,
  playerPersona: PersonaId = 'steward',
  playerNameAr: string = 'مملكة اللاعب'
): ShadowWorldState {
  registerPersonaPolicies();
  const world = createEmptyShadowWorld(worldSeed);
  const rng = createSeededRng(hashSeedString(`shadow-player:${worldSeed}`));
  const state = pinGenesisAttrs(
    createFreshGameState(SHADOW_TIME_BASE_MS),
    `shadow-genesis-attrs:${worldSeed}:player`
  );
  const player: ShadowKingdomRecord = {
    uid: PLAYER_UID,
    kind: 'player',
    status: 'active',
    nameAr: playerNameAr,
    rulerName: 'الملك',
    pos: { wx: 0, wy: 0 },
    personaId: playerPersona,
    params: jitterParams(PERSONA_PARAMS[playerPersona], rng),
    state,
    genesisMonth: 0,
    nowMs: SHADOW_TIME_BASE_MS,
    monthsRun: 0,
    staggerHour: 0,
    decisionSeq: 0,
    decisionLog: [],
    interactions: {},
    peakPopulation: state.population,
    retireStartMonth: null,
    retireCause: null,
    retireSeasonStartGold: null,
    retireBourseProceeds: 0,
    quarantinedMonth: null,
  };
  // The player holds the origin FIRST; the genesis ring is then
  // placed by BFS around him — the identical rule that will place
  // shadows beside a real player, and never on his cell.
  world.kingdoms.push(player);
  // The player's own kingdom name is an explicit exclusion, not just
  // a set member: no shadow may ever twin it (owner law 2026-12-05).
  addGenesisShadows(world, [playerNameAr]);
  return world;
}

export function worldSummaries(
  world: ShadowWorldState,
  month: number
): ShadowSummary[] {
  return world.kingdoms
    .filter((k) => k.status !== 'retired')
    .map((k) => buildShadowSummary(k, month));
}

export interface MonthAdvanceReport {
  month: number;
  steps: Array<{ uid: string; result: MonthStepResult }>;
  visasMoved: number;
  settlements: SettlementReport[];
  grewUid: string | null;
  /** Kingdoms born this month, with their genesis silver value
   *  measured at birth (before their first engine month). The world
   *  is OPEN at genesis — a new kingdom enters with the full genesis
   *  endowment, exactly as a newly joined player does — so the
   *  conservation gate is: world value − (baseline + Σ birth values)
   *  ≡ 0. Measured, not assumed (Phase 2 battery dissection: one
   *  birth = 750,000 silver of endowment across all purses). */
  births: Array<{ uid: string; genesisSilverValue: number }>;
  retirementAnnouncedUid: string | null;
}

export function advanceShadowWorldMonth(
  world: ShadowWorldState,
  playerLevel: number
): MonthAdvanceReport {
  registerPersonaPolicies();
  const month = world.monthsAdvanced + 1;
  const report: MonthAdvanceReport = {
    month,
    steps: [],
    visasMoved: 0,
    settlements: [],
    grewUid: null,
    births: [],
    retirementAnnouncedUid: null,
  };

  // 1. Retirement triggers.
  if (world.arrivalPending) {
    const candidate = pickRetirementCandidate(world, month);
    if (candidate) {
      beginRetirement(world, candidate, 'arrival', month);
      report.retirementAnnouncedUid = candidate.uid;
    }
    world.arrivalPending = false;
  }
  for (const rec of world.kingdoms) {
    if (rec.kind === 'shadow' && rec.status === 'active' && rec.state.population <= 0) {
      beginRetirement(world, rec, 'defection', month);
      report.retirementAnnouncedUid = rec.uid;
    }
  }

  // 2. Ring growth at the player's levels 3 and 5 (cap 5 shadows).
  const shadowCount = world.kingdoms.filter((k) => k.kind === 'shadow').length;
  const growthDue =
    SHADOW_RING_AT_GENESIS +
    SHADOW_RING_GROWTH_LEVELS.filter((l) => playerLevel >= l).length;
  if (shadowCount < Math.min(SHADOW_RING_CAP, growthDue)) {
    const grew = growShadowRing(world, month);
    if (grew) {
      report.grewUid = grew.uid;
      report.births.push({
        uid: grew.uid,
        genesisSilverValue: kingdomSilverValue(grew.state),
      });
    }
  }

  // 3. Engine months, in stagger order (Element 2 scheduling).
  const live = world.kingdoms
    .filter((k) => k.status !== 'retired')
    .sort((a, b) => a.staggerHour - b.staggerHour || a.uid.localeCompare(b.uid));
  for (const rec of live) {
    const policy = createPersonaPolicy(rec.personaId, rec.params);
    const result = stepShadowMonth(rec, world.worldSeed, policy);
    report.steps.push({ uid: rec.uid, result });
    if (!result.ok) {
      world.events.push({ kind: 'quarantine', month, uid: rec.uid });
    }
    mirrorBourseVolumes(world, rec, result.trades, month);
    if (rec.status === 'retiring' && rec.retireStartMonth !== null) {
      const seasonIndex = month - rec.retireStartMonth + 1;
      runSeasonStockSale(rec, month, seasonIndex);
      if (seasonIndex >= RETIREMENT_SEASON_MONTHS) {
        const settlement = finalizeSettlement(world, rec, month);
        report.settlements.push(settlement);
        if (settlement.identityHolds) {
          const entry = world.historyBook[world.historyBook.length - 1];
          if (entry && entry.uid === rec.uid) {
            entry.citizensMigrated = world.events.filter(
              (e) =>
                e.kind === 'visa' &&
                e.fromUid === rec.uid &&
                e.month >= (rec.retireStartMonth ?? 0) &&
                e.month <= month
            ).length;
          }
        }
      }
    }
  }

  // 4. World-market intents + expiry.
  for (const rec of live) {
    if (rec.status === 'active') runMarketIntents(world, rec, month);
  }
  expireListings(world, month);

  // 5. Visa exchange (unchanged constants).
  const visaEvents = exchangeVisasForMonth(world, month);
  report.visasMoved = visaEvents.length;

  world.monthsAdvanced = month;
  return report;
}

export { occupiedCells };
