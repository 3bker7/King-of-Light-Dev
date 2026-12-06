/**
 * Shadow Kingdoms — Elements 0 (identity & occupancy) and 1 (genesis).
 *
 * Element 0: a shadow registers as a WorldKingdom in the same
 * registry real kingdoms use and occupies its cell in the same BFS
 * occupancy set. The `kind` discriminator is the ONLY branch, used
 * solely by the retirement scheduler. Summaries publish only the 10
 * privacy-contract fields and pass through the same sanitizer remote
 * kingdoms pass (parseWorldKingdomSummary) — a corrupted local record
 * degrades to safe defaults, never crashes the world map.
 *
 * Element 1: genesis is a pure function of (worldSeed, ringIndex) —
 * placement by the existing BFS spawn, endowment by the player's own
 * genesis template (createFreshGameState, classic endowment: grant
 * exactly 1,500 = STARTING_GOLD = the player's), personas under the
 * spread rule. The seed chooses WHICH personas, never WHETHER the
 * ring holds a threat and an opportunity (exploit lens).
 */
import { createFreshGameState } from '../gameState';
import { generateBellAttrs } from '../citizens';
import { computeProvinces } from '../provinces';
import type { GameState } from '../types';
import { createSeededRng, hashSeedString } from '../rng';
import { MALE_NAMES } from '../names';
import { computeGoldBand } from '../../net/worldTypes';
import { parseWorldKingdomSummary } from '../../net/worldMap';
import { pickSpawnCellBFS } from '../../net/worldSpawn';
import {
  PERSONAS_ABOVE_MEDIAN,
  PERSONAS_ALL,
  PERSONAS_BELOW_MEDIAN,
  PERSONA_PARAMS,
  SHADOW_KINGDOM_NAMES_AR,
  SHADOW_RING_AT_GENESIS,
  SHADOW_RING_CAP,
  SHADOW_STAGGER_HOURS_PER_INDEX,
  SHADOW_TIME_BASE_MS,
  type PersonaId,
  type PersonaParams,
} from './shadowConfig';
import type {
  ShadowKingdomRecord,
  ShadowSummary,
  ShadowWorldState,
} from './shadowTypes';

export function shadowUid(index: number): string {
  return `shadow:${index}`;
}

function seededShuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Persona assignment for a ring of `count` (DESIGN §1.5 spread rule).
 * For count >= 2 the result ALWAYS contains at least one above-median
 * and at least one below-median persona — for every seed, by
 * construction, not by luck. Deterministic in (worldSeed, count).
 */
export function assignPersonas(worldSeed: number, count: number): PersonaId[] {
  const rng = createSeededRng(hashSeedString(`shadow-personas:${worldSeed}`));
  const above = seededShuffle(PERSONAS_ABOVE_MEDIAN, rng);
  const below = seededShuffle(PERSONAS_BELOW_MEDIAN, rng);
  const middle = seededShuffle(
    PERSONAS_ALL.filter((p) => !PERSONAS_ABOVE_MEDIAN.includes(p) && !PERSONAS_BELOW_MEDIAN.includes(p)),
    rng
  );
  const ordered: PersonaId[] = [];
  if (count >= 1 && above.length) ordered.push(above[0]);
  if (count >= 2 && below.length) ordered.push(below[0]);
  const rest = seededShuffle(
    [...above.slice(1), ...below.slice(1), ...middle].filter(
      (p) => !ordered.includes(p)
    ),
    rng
  );
  while (ordered.length < count && rest.length > 0) ordered.push(rest.shift()!);
  // Seeded final shuffle: the seed also decides WHO stands where.
  return seededShuffle(ordered, rng).slice(0, count);
}

/** Apply the seeded ±10% posture jitter (Element 3) to a persona's
 *  declared parameters. Law constants are not in here to jitter. */
export function jitterParams(base: PersonaParams, rng: () => number): PersonaParams {
  const j = (v: number): number => {
    if (v >= 9000) return v; // sentinel "effectively never" stays itself
    return Math.max(0, Math.round(v * (1 + (rng() * 2 - 1) * 0.1)));
  };
  return {
    ...base,
    taxPercent: Math.min(100, j(base.taxPercent)),
    reserveGold: j(base.reserveGold),
    buyFoodBelow: j(base.buyFoodBelow),
    sellFoodAbove: j(base.sellFoodAbove),
  };
}

/** Ordinal rounds for derived names, used ONLY when the base pool is
 *  exhausted: «مملكة الواحة الثانية» is derived from the existing pool
 *  name, never invented from a parallel naming system. */
const SHADOW_NAME_ROUND_SUFFIXES_AR: readonly string[] = [
  '',
  ' الثانية',
  ' الثالثة',
  ' الرابعة',
  ' الخامسة',
  ' السادسة',
  ' السابعة',
  ' الثامنة',
  ' التاسعة',
  ' العاشرة',
];

/**
 * Pick a shadow kingdom name that is DISTINCT by construction
 * (owner law, 2026-12-05 23:28 — a shadow carried the player's own
 * kingdom name «مملكة نور الشعب» in his embassy panel):
 * - never a name in `used` (other kingdoms, alive or retired);
 * - never a name in `excludedNames` (the player's own kingdom name);
 * - never a duplicate of another shadow: when every base pool name is
 *   taken, a distinct derived name (pool name + ordinal round) is
 *   minted instead of the old fallback, which re-picked from the FULL
 *   pool and so guaranteed a duplicate.
 * Determinism: with a non-exhausted pool this consumes exactly one
 * rng() call and picks from the same free list as before, so existing
 * seeds keep their names bit-for-bit.
 */
export function pickKingdomName(
  rng: () => number,
  used: ReadonlySet<string>,
  excludedNames: readonly string[] = []
): string {
  const blocked = new Set<string>([...used, ...excludedNames]);
  for (const suffix of SHADOW_NAME_ROUND_SUFFIXES_AR) {
    const free = SHADOW_KINGDOM_NAMES_AR.map((n) => n + suffix).filter(
      (n) => !blocked.has(n)
    );
    if (free.length > 0) return free[Math.floor(rng() * free.length)];
  }
  // Unreachable in any real ring (cap 5, pool 12 × 10 rounds); the
  // numbered derivation still honours the never-duplicate law.
  for (let i = 2; ; i++) {
    const candidate = `${SHADOW_KINGDOM_NAMES_AR[0]} ${i}`;
    if (!blocked.has(candidate)) return candidate;
  }
}

/** Pin the founders' bell attrs to a seeded stream.
 *
 *  MEASURED ENGINE FACT (Phase 2 determinism dissection, 2026-12-01):
 *  createFreshGameState rolls the founders' attrs (physical /
 *  professional / social / health / intelligence) from Math.random —
 *  the same unpinned-genesis behaviour the AI team's gold-break
 *  dissection found in the founders' traits. Names and traits are
 *  already stable across runs; attrs are the one unpinned field, and
 *  they feed competence matching, so unpinned attrs cascade into
 *  different jobs, wages and marriages per process. A human player's
 *  fresh founders SHOULD roll fresh; a shadow's reign must replay
 *  bit-for-bit from the world seed (DESIGN determinism gate), so the
 *  shadow layer re-rolls attrs with the ENGINE'S OWN generator
 *  (generateBellAttrs — same bell distribution) on a seeded stream.
 *  Nothing else about genesis changes: grant, band, kit untouched. */
export function pinGenesisAttrs(state: GameState, seedText: string): GameState {
  const rng = createSeededRng(hashSeedString(seedText));
  return {
    ...state,
    citizens: state.citizens.map((c) => ({ ...c, attrs: generateBellAttrs(rng) })),
  };
}

/** Create one shadow record at genesis (or ring growth). Pure in
 *  (worldSeed, index): the same pair always births the same kingdom. */
export function createShadowRecord(
  worldSeed: number,
  index: number,
  personaId: PersonaId,
  pos: { wx: number; wy: number },
  usedNames: ReadonlySet<string>,
  genesisMonth: number,
  excludedNames: readonly string[] = []
): ShadowKingdomRecord {
  const rng = createSeededRng(hashSeedString(`shadow-genesis:${worldSeed}:${index}`));
  const nowMs = SHADOW_TIME_BASE_MS + index * 30 * 3600 * 1000;
  // The player's own genesis template, imported not copied: classic
  // endowment — grant exactly STARTING_GOLD (1,500), starting citizen
  // band and building kit identical to a fresh player's.
  const state = pinGenesisAttrs(
    createFreshGameState(nowMs),
    `shadow-genesis-attrs:${worldSeed}:${index}`
  );
  const nameAr = pickKingdomName(rng, usedNames, excludedNames);
  const rulerName = MALE_NAMES[Math.floor(rng() * MALE_NAMES.length)];
  return {
    uid: shadowUid(index),
    kind: 'shadow',
    status: 'active',
    nameAr,
    rulerName,
    pos,
    personaId,
    params: jitterParams(PERSONA_PARAMS[personaId], rng),
    state,
    genesisMonth,
    nowMs,
    monthsRun: 0,
    staggerHour: (index * SHADOW_STAGGER_HOURS_PER_INDEX) % 24,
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
}

/** Element 0: the public summary — exactly the privacy-contract
 *  fields, round-tripped through the remote-kingdom sanitizer so a
 *  corrupted local record degrades identically to a corrupted remote
 *  one. Gold appears as a band, never an amount. */
export function buildShadowSummary(
  rec: ShadowKingdomRecord,
  updatedAt: number
): ShadowSummary {
  const raw: Record<string, unknown> = {
    uid: rec.uid,
    nameAr: rec.nameAr,
    rulerName: rec.rulerName,
    wx: rec.pos.wx,
    wy: rec.pos.wy,
    reputation: Math.round(rec.state.reputation),
    population: rec.state.population,
    provincesCount: computeProvinces(rec.state).length,
    goldBand: computeGoldBand(rec.state.gold),
    updatedAt,
  };
  const parsed = parseWorldKingdomSummary(rec.uid, raw);
  // parseWorldKingdomSummary returns null only for a non-object raw;
  // raw here is always an object, so the fallback is unreachable —
  // but the type demands a value, and a hand-built safe default is
  // the honest one (never the live state).
  return (
    parsed ?? {
      uid: rec.uid,
      nameAr: rec.nameAr,
      rulerName: rec.rulerName,
      wx: rec.pos.wx,
      wy: rec.pos.wy,
      reputation: 50,
      population: 0,
      provincesCount: 0,
      goldBand: 'mid',
      updatedAt,
    }
  );
}

/** Occupied world cells: every non-retired local kingdom holds its
 *  cell by the same right a player does (arrival order). */
export function occupiedCells(world: ShadowWorldState): { wx: number; wy: number }[] {
  return world.kingdoms
    .filter((k) => k.status !== 'retired')
    .map((k) => ({ ...k.pos }));
}

/** An empty world state (no kingdoms yet). */
export function createEmptyShadowWorld(worldSeed: number): ShadowWorldState {
  return {
    worldSeed,
    kingdoms: [],
    worldPalaceGold: 0,
    listings: [],
    listingEscrow: {},
    listingSeq: 0,
    embassies: [],
    bourseVolumes: [],
    washMemory: {},
    events: [],
    historyBook: [],
    retiredNames: [],
    arrivalPending: false,
    monthsAdvanced: 0,
  };
}

/** Place the genesis ring of shadows by BFS around whatever already
 *  occupies the world (the player's origin cell in the real game).
 *  Occupancy is a set: a shadow NEVER lands on an occupied cell. */
export function addGenesisShadows(
  world: ShadowWorldState,
  excludedNames: readonly string[] = []
): void {
  const personas = assignPersonas(world.worldSeed, SHADOW_RING_AT_GENESIS);
  // Retired names join the used set here too (growShadowRing already
  // did): DESIGN §1.6.5 — a retired kingdom's name is NEVER reused.
  // Genesis used to omit them, so a re-genesis could reissue one.
  const usedNames = new Set([
    ...world.kingdoms.map((k) => k.nameAr),
    ...world.retiredNames,
  ]);
  for (let i = 0; i < SHADOW_RING_AT_GENESIS; i++) {
    const pos = pickSpawnCellBFS(occupiedCells(world));
    const rec = createShadowRecord(
      world.worldSeed, i, personas[i], pos, usedNames, 0, excludedNames
    );
    usedNames.add(rec.nameAr);
    world.kingdoms.push(rec);
    world.events.push({ kind: 'genesis', month: 0, uid: rec.uid });
  }
}

/** Create a world with its genesis ring of shadows. With no player
 *  record, the first shadow takes the origin by the BFS rule itself. */
export function createShadowWorld(
  worldSeed: number,
  excludedNames: readonly string[] = []
): ShadowWorldState {
  const world = createEmptyShadowWorld(worldSeed);
  addGenesisShadows(world, excludedNames);
  return world;
}

/** Add the next shadow when the ring grows (player levels 3 and 5).
 *  Returns the new record, or null when the cap is already met. The
 *  persona is the next of the seeded assignment — the spread chosen
 *  at genesis extends, never re-rolled. */
export function growShadowRing(
  world: ShadowWorldState,
  month: number
): ShadowKingdomRecord | null {
  const shadows = world.kingdoms.filter((k) => k.kind === 'shadow');
  if (shadows.length >= SHADOW_RING_CAP) return null;
  const nextIndex = shadows.length; // uids are shadow:<genesis order>
  // The new persona is drawn, seeded, from the archetypes NOT already
  // in the ring (a ring never holds the same king twice — the five
  // archetypes are the ring's whole cast, which is why the cap is 5).
  const inRing = new Set(shadows.map((k) => k.personaId));
  const remaining = PERSONAS_ALL.filter((p) => !inRing.has(p));
  if (remaining.length === 0) return null;
  const growthRng = createSeededRng(
    hashSeedString(`shadow-growth:${world.worldSeed}:${nextIndex}`)
  );
  const personaId = seededShuffle(remaining, growthRng)[0];
  const usedNames = new Set([
    ...world.kingdoms.map((k) => k.nameAr),
    ...world.retiredNames,
  ]);
  const pos = pickSpawnCellBFS(occupiedCells(world));
  const rec = createShadowRecord(
    world.worldSeed,
    nextIndex,
    personaId,
    pos,
    usedNames,
    month
  );
  world.kingdoms.push(rec);
  world.events.push({ kind: 'ring-growth', month, uid: rec.uid });
  return rec;
}
