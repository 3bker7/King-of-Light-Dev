// ── Chain Step 5: the model wiring (فريق الذكاء الاصطناعي + فريق
// المبرمجين, CREW-LOG §0.4) ────────────────────────────────────────
//
// The ONLY live-path importer of src/game/localModel/. Everything
// the model does to the live game flows through here, behind the
// persisted citizenLearningEnabled flag (GameState; absent = OFF =
// the pre-wiring game bit-for-bit: no entry point in this module is
// even called). Two deliverables live here:
//
//  D2 — THE LEARNING FOLD (the dormant loop, closed). Each month,
//  the decision records written through the single write point
//  (priors.appendDecisionLog) are joined back to THEIR citizen —
//  the decision-id -> outcome join, generalized from the bank
//  lending pattern — and each citizen's priors update from HIS OWN
//  outcomes only, through the planted hooks (adapters
//  .hookApplyOutcome -> priors.applyPriorEvidence, the ONLY write
//  path). Monthly decay rides the same fold through the hook's
//  decay entry point (priors.decayCitizenPriors). Learning is
//  personal and from his own record — there is no kingdom-wide
//  update (that would contradict the variance that makes a market),
//  and NO aggregate or gauge (poverty, culture, satisfaction) ever
//  feeds a decision here: the fold reads only the citizen's own
//  decision records (م5 descriptive-only law).
//
//  D1 — THE REAL OPPORTUNITY SET. evaluateVenueChoice scores only
//  the candidates the caller built from the live world — venues
//  that truly exist and can serve this month, at their real prices,
//  under the citizen's real gates — with the legacy preference as
//  the base score, so zero priors reproduce the legacy winner
//  exactly and learned priors speak only under the engine's Q2
//  umbrella (a prior below the evidence threshold can never flip a
//  decision; a dense one can, and the flip is reported).
//
// Determinism (hook 4): no randomness, no Date, no I/O anywhere in
// this module — the fold and the choice are pure functions of the
// state they are handed.

import { ageYears } from './citizens';
import {
  conversationDelta,
  generateMonthlyConversations,
  CONVERSATION_MIN_AGE_YEARS,
  MAX_CONVERSATIONS_PER_MONTH,
  MAX_CONVERSATION_LOG,
  type ConversationGenInput,
  type ConversationGenResult,
} from './conversations';
import {
  computeCitizenMood,
  MOOD_MEMORY_WEIGHTS,
  TRAIT_STRENGTH,
} from './decisions';
import { getFamilyView } from './family';
import { DISEASE_BY_ID } from './health';
import { meanNeedHistory7, resolvePreferredLeisureTheme } from './needs';
import { CLASS_RANK } from './classes';
import { THEME_PROFESSION_AR } from './constants';
import {
  affinityScoreBetween,
  applyAffinityDeltas,
  applyClosenessContacts,
  areKin,
  closenessOf,
  decayCloseness,
  distanceOf,
  hasCloseness,
  meetCloseness,
  pairKey,
} from './personality';
import { decayCitizenPriors, getPrior, isLearningEnabled } from './priors';
import { runMizanDetectors, type MizanDetectorReport } from './mizanDetectors';
import { hashSeedString } from './rng';
import { STRINGS, translateQuotedThemeIds } from './strings';
import { dispositionsOf, fearOf, hookApplyOutcome, stanceFor, strongestPriorsOf, strongPriorsOfSnapshot, traitStepsOf } from './localModel/adapters';
import {
  generateConversation,
  MOOD_ADJ,
  NEED_LABEL,
  PRIOR_SUBJECT_LABEL,
  type GeneratorTopicKind,
} from './localModel/conversationGen';
import { MODEL_CONFIG } from './localModel/config';
import type { CopyGateVerdict } from './localModel/gateCopy';
import {
  scoreCandidates,
  type CitizenModelState,
  type DecisionEvaluation,
} from './localModel/engine';
import type {
  CandidateInput,
  ConversationContext,
  ConversationOutput,
  SpeakerMemoryView,
  SpeakerSnapshot,
  SpeechStance,
} from './localModel/snapshots';
import type {
  Citizen,
  CitizenPriors,
  ConversationRecord,
  ConversationTopicKind,
  Cube,
  DeceasedRecord,
  DecisionRecord,
  GameState,
  MizanMonthSnapshot,
  ThemeId,
} from './types';

// ── D2: the action -> learned-context map (v1) ─────────────────────
// The record's action names what the citizen decided; the context
// names what he learns ABOUT. A record whose action is not in this
// map teaches nothing — the fold is conservative by construction.

const LEISURE_THEMES: ReadonlySet<string> = new Set([
  'restaurant',
  'cafe',
  'theater',
  'hotel',
]);

export function contextForDecisionRecord(record: DecisionRecord): string | null {
  switch (record.action) {
    case 'mood_opinion':
      return 'king_opinion';
    case 'leisure_skipped_mourning':
    case 'leisure_guaranteed_celebration':
      return 'leisure';
    case 'leisure_visit': {
      const theme = record.factors[0]?.key;
      return typeof theme === 'string' && LEISURE_THEMES.has(theme)
        ? `leisure:${theme}`
        : 'leisure';
    }
    default:
      return null;
  }
}

/**
 * The monthly learning fold. `records` are THIS month's fresh
 * decision records (the exact arrays monthlyProcessor appended to
 * the log this call — each record is folded exactly once, in the
 * month it was written). Every citizen's relevant records are
 * applied in log order through the hook adapter; afterwards every
 * citizen's priors decay one month through the hook's decay entry
 * point (MODEL_CONFIG grace/rate). Returns the SAME array when
 * learning is calibration-disabled or nothing changed anywhere.
 */
export function foldMonthlyLearning(
  citizens: Citizen[],
  records: readonly DecisionRecord[],
  currentMonth: number
): Citizen[] {
  if (!isLearningEnabled()) return citizens;
  const month = Math.max(0, Math.trunc(currentMonth) || 0);
  const byCitizen = new Map<number, { record: DecisionRecord; context: string }[]>();
  for (const record of records) {
    const context = contextForDecisionRecord(record);
    if (!context) continue;
    const list = byCitizen.get(record.citizenId);
    if (list) list.push({ record, context });
    else byCitizen.set(record.citizenId, [{ record, context }]);
  }
  let changed = false;
  const next = citizens.map((citizen) => {
    let cur = citizen;
    const own = byCitizen.get(citizen.id);
    if (own) {
      for (const { record, context } of own) {
        cur = hookApplyOutcome(
          cur,
          context,
          record.outcome,
          record.month,
          ageYears(cur, month)
        );
      }
    }
    cur = decayCitizenPriors(
      cur,
      month,
      MODEL_CONFIG.decayGraceMonths,
      MODEL_CONFIG.decayPerMonth
    );
    if (cur !== citizen) changed = true;
    return cur;
  });
  // NB-019 (E6): closeness rides the same monthly fold (this
  // function runs only behind the flag): every known pair fades
  // one month apart, and kin pairs with NO closeness history yet
  // take their one kin step. Favour/quarrel contacts have no
  // emitting event in the game yet — the steps exist, unwired.
  let closenessChanged = false;
  const decayed = next.map((c) => {
    const d = decayCloseness(c, 1);
    if (d !== c) closenessChanged = true;
    return d;
  });
  const kinContacts: { aId: number; bId: number; contact: 'kin' }[] = [];
  for (let i = 0; i < decayed.length; i++) {
    for (let j = i + 1; j < decayed.length; j++) {
      const x = decayed[i];
      const y = decayed[j];
      if (areKin(x, y) && !hasCloseness(x, y.id) && !hasCloseness(y, x.id)) {
        kinContacts.push({ aId: x.id, bId: y.id, contact: 'kin' });
      }
    }
  }
  let out = decayed;
  if (kinContacts.length > 0) {
    out = applyClosenessContacts(out, kinContacts);
    closenessChanged = true;
  }
  if (closenessChanged) changed = true;
  return changed ? out : citizens;
}

// ── D1: the venue-choice evaluation over a real candidate set ─────

export interface VenueChoiceCandidate {
  /** The venue theme — becomes the learned context `leisure:<theme>`. */
  theme: string;
  /** The legacy preference for this citizen, as a score: with zero
   *  priors the highest baseScore wins, reproducing legacy order. */
  baseScore: number;
}

/**
 * Score a citizen's REAL leisure options (built by the caller from
 * live state: existing, servable venues he passes the real gates
 * for) and choose under the Q2 umbrella. The mood component is the
 * citizen's real current mood, identical across candidates — the
 * differentiators are the legacy base score and his learned prior.
 * Returns null on an empty candidate set (no choice exists).
 */
export function evaluateVenueChoice(
  citizen: Citizen,
  candidates: readonly VenueChoiceCandidate[],
  mood: number
): DecisionEvaluation | null {
  if (candidates.length === 0) return null;
  // The citizen's learned weights enter ONLY through the hook's
  // read path (getPrior) — and only the candidate contexts are
  // read: they are all this decision may legitimately know about.
  const priors: CitizenPriors = {};
  for (const c of candidates) {
    const key = `leisure:${c.theme}`;
    const entry = getPrior(citizen, key);
    if (entry) priors[key] = entry;
  }
  const state: CitizenModelState = {
    citizenId: citizen.id,
    priors,
    knowledge: [],
    opinions: {},
  };
  const inputs: CandidateInput[] = candidates.map((c) => ({
    contextKey: `leisure:${c.theme}`,
    need: c.baseScore,
    trait: 0,
    mood,
    memory: 0,
    relationship: 0,
    goal: 0,
  }));
  return scoreCandidates(state, inputs, citizen.id);
}

// ── E4: the world snapshot + detailAr read-time translation ────────
// (§0.4.5) ──────────────────────────────────────────────────────────
//
// The model's view of the KINGDOM at one moment — a READ-TIME view,
// never a copy of record. B50 truth law: every field traces to a
// real state field (month ← totalMonths; population ← the citizens
// array itself; the balance boundary and the detectors ← the STORED
// mizan snapshot ring). The stored ring stays RAW — the profession
// detector's detailAr embeds theme ids («bakery») because its module
// is purity-barred from the text layer — so translation happens
// HERE, at the model's consumption point, on fresh objects only:
// stored summaries are never mutated by translation or by snapshot
// building (the E4 suite proves byte-identity of the input state
// before/after, on a deep-frozen input, and that mutating the
// returned view cannot reach back into the ring).
//
// م5 descriptive-only law: the detectors in this view are speakable
// facts for the model (the same reports the Mizan panel displays) —
// no decision in this module reads them, and the snapshot carries
// no culture vector and no citizen priors: what a citizen has
// learned is read per-citizen through the hooks (D1/D2), never in
// bulk through the world view.

/**
 * Read-time translation of stored detector text: raw theme ids in
 * «» quotes become their Arabic names. Delegates to the display
 * layer's single implementation (strings.translateQuotedThemeIds) —
 * it can only ever translate, never invent: unknown ids and
 * unquoted text pass through untouched.
 */
export function translateDetailArAtRead(detailAr: string): string {
  return translateQuotedThemeIds(detailAr);
}

/**
 * A stored detector report, read: a NEW object (numbers copied too)
 * with its detailAr translated. The stored report is never touched.
 */
export function translateDetectorReportAtRead(
  report: MizanDetectorReport
): MizanDetectorReport {
  return {
    ...report,
    numbers: { ...report.numbers },
    detailAr: translateDetailArAtRead(report.detailAr),
  };
}

export interface ModelWorldSnapshot {
  /** The kingdom's current month (state.totalMonths). */
  month: number;
  /** Living citizens, counted from the real citizens array. */
  population: number;
  /** The newest stored month-boundary balance, deep-copied so the
   *  view can never alias (and so never mutate) stored data. Null
   *  before the first boundary exists. */
  latestBalance: MizanMonthSnapshot | null;
  /** The six Mizan detector reports derived at read from the stored
   *  ring, detailAr translated at read. Fresh objects on every
   *  build; descriptive only — display/speech truth, never a
   *  decision input. */
  detectors: readonly MizanDetectorReport[];
}

function copyBalanceSnapshot(s: MizanMonthSnapshot): MizanMonthSnapshot {
  return {
    ...s,
    entities: s.entities.map((e) => ({ ...e })),
    waitingByTheme: { ...s.waitingByTheme },
    vacantThemes: [...s.vacantThemes],
    treasuryOutflow: s.treasuryOutflow ? { ...s.treasuryOutflow } : s.treasuryOutflow,
  };
}

/**
 * Build the model's world snapshot from live state. Pure reader:
 * no writes, no RNG, no Date — building one cannot change any run,
 * flag on or off, which is why the OFF≡ON soak is untouched by E4.
 */
export function buildWorldSnapshot(
  state: Pick<GameState, 'totalMonths' | 'citizens' | 'mizanSnapshots'>
): ModelWorldSnapshot {
  const ring = state.mizanSnapshots;
  const last = ring[ring.length - 1];
  return {
    month: Math.max(0, Math.trunc(state.totalMonths) || 0),
    population: state.citizens.length,
    latestBalance: last ? copyBalanceSnapshot(last) : null,
    detectors: runMizanDetectors(ring).map(translateDetectorReportAtRead),
  };
}

// ── E5: the conversation adapter (§0.4.6) ──────────────────────────
//
// Live citizens -> model snapshots -> generateConversation for the
// monthly conversation book, behind the same flag discipline as
// D1/D2/E4: monthlyProcessor calls this ONLY when the persisted
// citizenLearningEnabled flag is on (flag off = the seed generator
// runs untouched, bit-for-bit), and under calibration-off this
// adapter IS the seed generator, byte-for-byte (the model's silence
// under calibration, mirroring the fold's no-op).
//
// The adapter's laws, all inherited, none reinvented:
//  - PAIRS come from the seed's real co-location sources (the same
//    crew groups and venue rings, the same kin/age gates, the same
//    caps) — selection parity with generateMonthlyConversations is
//    suite-proven. Ordering is the seed's content-hash order, always:
//    the model consumes NO rng, so an ON month is a pure function
//    of (state, month) and replays identically for identical saves.
//  - The participant who carries the more pressing real fact speaks
//    first: both directions are generated and the model's own topic
//    tiers (illness > memory > need > prior > king > job >
//    smalltalk) pick the speaker — the seed's "either participant
//    may hold the fact" behaviour, in the model's vocabulary.
//  - AFFINITY moves by the seed's ONE delta law (conversationDelta,
//    exported for this) through the ONE write path
//    (applyAffinityDeltas), and every record's delta is rewritten
//    to the movement the bond actually kept — the seed's truth
//    rule, verbatim.
//  - SNAPSHOTS trace field-by-field to real state (B50): mood is
//    decisions.computeCitizenMood itself; memory valences are the
//    MOOD_MEMORY_WEIGHTS table the snapshot contract names; needs
//    follow the game's own drive law (the explainCitizenDrive
//    weights) plus two declared E5 derivations below; the job
//    label is a profession noun ONLY where the game's own tables
//    name the craft (TOOL_PROFESSIONS + the toolRecipes maker
//    crafts) — a theme with no noun in the data yields null and
//    the model's job tier simply never fires for it (no claim).
//  - The world snapshot (E4) is consumed, not recomputed: the
//    result reports the view's month + population. The detectors
//    are NOT spoken — a conversation's cited facts must trace to
//    the SPEAKER's snapshot (the generator's no-claim law), never
//    to the kingdom view. The conversation month itself stays the
//    processing month, the seed's convention.
//  - Stored data is never mutated: snapshots are fresh plain data,
//    generation is pure, and the monthly entry returns new citizen
//    objects exactly as the seed generator does.

/** The shared live context a snapshot is built against. */
export interface ModelConversationShared {
  citizens: Citizen[];
  cubes: readonly Cube[];
  totalMonths: number;
  eternalRecord: DeceasedRecord[];
}

function clampNeedLevel(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

/**
 * The citizen's current needs, most pressing first — the game's
 * OWN drive law (decisions.explainCitizenDrive) wherever a drive
 * factor exists, computed from the same real inputs:
 *  food    = 100 - the mean of his OWN recorded daily food scores
 *            (needHistory7 — the per-citizen record of the drive's
 *            food score; no history, no food need is claimed)
 *  work    = employed: 20 + ambitionStrength*0.4; jobless 14+: 70
 *  prayer  = pietyStrength*0.8, only while a player mosque exists
 *  leisure = sociabilityStrength*0.5 + 25 with a real preferred
 *            venue + mood/5
 *  family  = spouse 30 + 8 per living child (cap 24) + 20 with a
 *            family memory inside the last 2 months
 *  rest    = elder 45; health < 30 -> 50; child 20; else 10
 * Plus the two declared E5 derivations (no drive factor exists):
 *  housing = homeless 14+: 85 with a filed housing request, else 75
 *  health  = ill: 60 + 10 x the disease table's own severity
 * Zero-level needs are omitted — the snapshot lists what presses.
 */
function needsOfCitizen(
  citizen: Citizen,
  shared: ModelConversationShared
): { key: string; level: number }[] {
  const { citizens, cubes, totalMonths, eternalRecord } = shared;
  const age = ageYears(citizen, totalMonths);
  const needs: { key: string; level: number }[] = [];
  const push = (key: string, level: number) => {
    const v = clampNeedLevel(level);
    if (v > 0) needs.push({ key, level: v });
  };
  const foodMean = meanNeedHistory7(citizen.needHistory7);
  if (foodMean !== null) push('food', 100 - foodMean);
  const employed = citizen.jobCubeId !== null && citizen.jobThemeId !== null;
  if (age >= 14) {
    push(
      'work',
      employed
        ? 20 + TRAIT_STRENGTH.ambition[citizen.traits.ambition] * 0.4
        : 70
    );
  }
  const mosqueExists = cubes.some(
    (c) =>
      c.owner === 'player' &&
      (c.themeId === 'mosque' || c.secondThemeId === 'mosque')
  );
  if (mosqueExists) {
    push('prayer', TRAIT_STRENGTH.piety[citizen.traits.piety] * 0.8);
  }
  push(
    'leisure',
    TRAIT_STRENGTH.sociability[citizen.traits.sociability] * 0.5 +
      (resolvePreferredLeisureTheme(citizen, cubes) !== null ? 25 : 0) +
      computeCitizenMood(citizen, totalMonths) / 5
  );
  const family = getFamilyView(citizen, citizens, eternalRecord, totalMonths);
  const livingChildren = family.children.filter((ch) => ch.alive).length;
  const recentFamilyMemory = citizen.memories.some(
    (m) =>
      (m.kind === 'married' || m.kind === 'child_born') &&
      totalMonths - m.month <= 2
  );
  push(
    'family',
    (family.spouse ? 30 : 0) +
      Math.min(24, livingChildren * 8) +
      (recentFamilyMemory ? 20 : 0)
  );
  push('rest', age >= 60 ? 45 : citizen.attrs.health < 30 ? 50 : age < 14 ? 20 : 10);
  if (citizen.homeCubeId === null && age >= 14) {
    push('housing', citizen.housingRequestMonth != null ? 85 : 75);
  }
  if (citizen.illness) {
    const def = DISEASE_BY_ID.get(citizen.illness.diseaseId);
    if (def) push('health', 60 + def.severity * 10);
  }
  needs.sort(
    (a, b) => b.level - a.level || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
  );
  return needs;
}

/**
 * Build the model's SpeakerSnapshot for one live citizen, against
 * one listener. Pure reader — the citizen is never mutated, and
 * every field traces to his real state (see the section header).
 */
/** NB-019 (E6): the speech register toward a listener — everyday
 *  speech for a close listener of no higher rank, plain formal
 *  otherwise. The rule is COPIED from NoorBrain Closeness.ts
 *  registerFor (commit 2a46b88): the king and the high-standing
 *  are addressed formally however well he knows them. ADAPTED:
 *  the `who === 0` king clause had no counterpart in our pair
 *  space when E6 was built — NB-042 (E13) now gives it one:
 *  KING_ID = 0 is the player's identity (genesis starts citizen
 *  ids at 1, so no citizen ever carries 0), and the pin below
 *  is keyed on that IDENTITY, not on a standing threshold. The
 *  standing > 0.75 / rank > 0.65 rule below stays for NON-king
 *  high-rank listeners. */
export type SpeechRegister = 'colloquial' | 'plain' | 'formal';

/** NB-042 (E13): the player's identity — the king in the pair
 *  space. Genesis starts citizen ids at 1 (citizens.ts), so 0
 *  is free, exactly as in NoorBrain (their KING). */
export const KING_ID = 0;

/** NB-042 (E13): the standing the player is spoken to with,
 *  whatever the kingdom's own standing reads. COPIED from
 *  NoorBrain Deference.ts (commit 14fd1b7). */
export const PLAYER_STANDING = 1;

/** NB-042 (E13): is this listener the player? COPIED. */
export const isPlayer = (listenerId: number): boolean => listenerId === KING_ID;

/** NB-042 (E13): the standing to use for this listener — the
 *  top of the world for the player, his own otherwise. COPIED. */
export function standingTo(listenerId: number, standing: number): number {
  return isPlayer(listenerId) ? PLAYER_STANDING : standing;
}

function clamp01Deference(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

/** NB-042 (E13): how much deference this citizen actually gives
 *  the king, 0..1. The formula is COPIED VERBATIM from NoorBrain
 *  Deference.ts deferenceOf (commit 14fd1b7), including the
 *  clamp01 on the boldness term — the boldness term is
 *  subtract-only (0..0.2): a shy man gains no deference, a bold
 *  man loses up to 0.2. ADAPTED inputs: grudge <- the citizen's
 *  own opinion of the king (-opinion/100, 0 when the opinion is
 *  >= 0 — the source reads a royal-memory burden, which does
 *  not exist on this branch); boldness <- n(ambition) =
 *  (ambitionStep + 2)/4 (the NB-032 n() shape); kingStanding is
 *  PINNED at 1 in the live wiring (the player IS rank 1) — the
 *  parameter stays for the general case. Pure reader: it never
 *  touches the citizen or any record. */
export function deferenceOf(citizen: Citizen, kingStanding: number = PLAYER_STANDING): number {
  const grudge = Math.max(0, -citizen.opinionOfKing / 100);
  const bold = (traitStepsOf(citizen).ambition + 2) / 4;
  return clamp01Deference(
    0.45 + 0.55 * clamp01Deference(kingStanding) - 0.35 * clamp01Deference(grudge) - 0.2 * clamp01Deference(bold - 0.5) * 2,
  );
}

/** NB-042 (E13): 1 = full deference, 0 = none. COPIED. */
export const contemptOf = (citizen: Citizen, kingStanding: number = PLAYER_STANDING): number =>
  1 - deferenceOf(citizen, kingStanding);

export function standingOf(citizen: Citizen): number {
  return (CLASS_RANK[citizen.wealthClass ?? 'unemployed'] ?? 0) / 4;
}

export function registerForPair(speaker: Citizen, listener: Citizen): SpeechRegister {
  // NB-042 (E13): ruler protection keyed by IDENTITY, not a rank
  // threshold — the player-king is addressed formally however
  // close the two are. (A king double whose standing reads 0
  // still gets 'formal': the pin, not the threshold below.)
  if (isPlayer(listener.id)) return 'formal';
  const c = closenessOf(speaker, listener.id);
  const listenerStanding = standingOf(listener);
  const rank = Math.max(
    0,
    Math.min(1, (listenerStanding - standingOf(speaker)) * 0.5 + 0.5)
  );
  if (listenerStanding > 0.75 || rank > 0.65) return 'formal';
  if (c > 0.6) return 'colloquial';
  return 'plain';
}

export function speakerSnapshotOf(
  citizen: Citizen,
  listener: Citizen,
  shared: ModelConversationShared
): SpeakerSnapshot {
  const byId = new Map<number, Citizen>();
  for (const c of shared.citizens) byId.set(c.id, c);
  const opinions: { personName: string; score: number }[] = [];
  const strongAffinities = [...(citizen.affinities ?? [])]
    .filter((p) => Math.abs(p.score) >= 20)
    .sort(
      (a, b) => Math.abs(b.score) - Math.abs(a.score) || a.citizenId - b.citizenId
    )
    .slice(0, 3);
  for (const p of strongAffinities) {
    const other = byId.get(p.citizenId);
    if (other) opinions.push({ personName: other.name, score: p.score });
  }
  const illnessDef = citizen.illness
    ? DISEASE_BY_ID.get(citizen.illness.diseaseId)
    : undefined;
  const needs = needsOfCitizen(citizen, shared);
  const affinityToListener = affinityScoreBetween(citizen, listener.id);
  const closenessToListener = closenessOf(citizen, listener.id);
  // NB-042 (E13): the speaker's deference to the king (a
  // property of the SPEAKER, not of the pair) and the listener's
  // standing with the player's pin applied — the king is spoken
  // to with standing 1, whatever his kingdom reads.
  const deferenceToKing = deferenceOf(citizen);
  const listenerStanding = standingTo(listener.id, standingOf(listener));
  // NB-034 (E9): the speech stance — the base stance (urgency and
  // need both the top need level / 100; base fear the listener's
  // frighteningness; rank the listener's seniority relative to
  // the speaker) scaled by the NB-032 dispositions (world seed 0
  // live — see dispositionsOf). Closeness and rank pass through.
  const needLevel = needs.length ? Math.max(...needs.map((x) => x.level)) / 100 : 0;
  const trust = Math.max(-1, Math.min(1, affinityToListener / 100));
  const stanceRank = Math.max(0, Math.min(1, listenerStanding - standingOf(citizen)));
  const baseStance: SpeechStance = {
    urgency: needLevel,
    fear: fearOf(stanceRank, listenerStanding, trust),
    need: needLevel,
    closeness: closenessToListener,
    rank: stanceRank,
  };
  const stanceScaled = stanceFor(
    dispositionsOf(traitStepsOf(citizen), citizen.id, 0),
    baseStance,
    listenerStanding,
    trust,
  );
  // NB-042 (E13), contempt channel (1): fear of the king x
  // deference — a man who has lost respect for the king answers
  // him more frankly. Only when the listener IS the king.
  const speechStance = isPlayer(listener.id)
    ? { ...stanceScaled, fear: stanceScaled.fear * deferenceToKing }
    : stanceScaled;
  const memories: SpeakerMemoryView[] = citizen.memories.map((m) => ({
    kind: m.kind,
    month: m.month,
    valence: MOOD_MEMORY_WEIGHTS[m.kind],
  }));
  return {
    id: citizen.id,
    name: citizen.name,
    gender: citizen.gender,
    traitSteps: traitStepsOf(citizen),
    mood: computeCitizenMood(citizen, shared.totalMonths),
    needs,
    memories,
    priors: strongestPriorsOf(citizen, 4),
    opinions,
    affinityToListener,
    // NB-019 (E6): the listener reading carries closeness as its
    // own axis (never derived from the affinity score above).
    closenessToListener,
    distanceToListener: distanceOf(citizen, listener.id),
    registerToListener: registerForPair(citizen, listener),
    speechStance,
    // NB-042 (E13): the speaker's deference to the king + whether
    // the listener IS the king (the generator reads both: the
    // complaint threshold and the king-only length factor).
    deferenceToKing,
    listenerIsPlayer: isPlayer(listener.id),
    // NB-036 (E10): the memory he likes to bring up WITH THIS
    // listener — computed here, where both citizens are known
    // (the party test needs their households). The generator's
    // memory tier reads it when present.
    preferredMemory: preferredMemoryPick(memories, citizen, listener, shared.totalMonths)?.memory,
    illnessNameAr: illnessDef ? illnessDef.nameAr : null,
    jobLabelAr: citizen.jobThemeId
      ? (THEME_PROFESSION_AR[citizen.jobThemeId] ?? null)
      : null,
    wealth: citizen.wealth + (citizen.wageSilver ?? 0) / 100,
    opinionOfKing: citizen.opinionOfKing,
  };
}

/** The model's topic kinds, in the record's vocabulary. */
export function modelTopicToRecordTopic(kind: string): ConversationTopicKind {
  switch (kind) {
    case 'illness':
      return 'health';
    case 'king':
      return 'king';
    case 'job':
      return 'work';
    case 'memory':
      return 'memory';
    case 'need':
      return 'need';
    case 'prior':
      return 'prior';
    default:
      return 'smalltalk';
  }
}

export interface ModelConversationPlace {
  placeThemeId: ThemeId | null;
  placeLabelAr: string;
  placeKind: string;
}

export interface ModelPairConversation {
  output: ConversationOutput;
  speaker: Citizen;
  listener: Citizen;
  topic: ConversationTopicKind;
  /** NB-013: true when the first direction failed the quality gate
   *  and this conversation is the redrawn other direction. */
  redrawn: boolean;
  /** NB-019 (E6): the register the speaker uses toward the
   *  listener for this conversation (closeness + rank). */
  register: SpeechRegister;
  /** NB-043 (E14): the grammar layer re-drew this conversation
   *  (the picked output failed grammar on line 1). */
  grammarRedrawn: boolean;
  /** NB-043 (E14): the grammar layer flagged this conversation
   *  (it failed grammar and shipped anyway — never silenced). */
  grammarFlagged: boolean;
}

/** The generator's topic tiers (its rule table's order): the lower
 *  rank is the more pressing fact. */
const TOPIC_TIER_RANK: Record<string, number> = {
  illness: 1,
  memory: 2,
  need: 3,
  prior: 4,
  king: 5,
  job: 6,
  smalltalk: 7,
};

const TIME_OF_DAY_ORDER: readonly ConversationContext['timeOfDay'][] = [
  'morning',
  'noon',
  'evening',
  'night',
];

/**
 * NB-013 (owner-approved partial link from the NoorBrain harvest,
 * 2026-12-05; built as item E5b — E5 was already verified and
 * committed when the link was approved): the QUALITY GATE,
 * redraw-or-silence. Before a generated conversation ships to a
 * citizen's book it must pass a check set adapted to OUR honest-
 * text law (the Chain-4 ع-series defects):
 *  (i)   every cited fact traces to the speaker snapshot, at the
 *        generator's own thresholds (memory |valence| >= 15, need
 *        level >= 70, prior |weight| >= 40 with evidence >= 4,
 *        king |opinion| >= 40 — conversationGen's selectTopic law);
 *  (ii)  no invented numbers: any digit run in the text must come
 *        from a snapshot-derived string (names, place, illness,
 *        profession);
 *  (iii) speaker/place consistency: the first line is the
 *        speaker's, every line belongs to the pair, an addressed
 *        name or referenced place actually appears in the text;
 *  (iv)  the stated topic IS the snapshot's strongest fact by the
 *        same tier law — the conversation's «لماذا؟» must be true;
 *  (v)   no text for a state that did not occur — (i)+(iv);
 *  (vi)  silence is a valid output (see pickGatedConversation).
 * The gate is a pure reader: it never edits a line. A softened lie
 * is not an option — a failing conversation is redrawn once (the
 * other direction) and then silenced.
 */
export interface ConversationGateVerdict {
  ok: boolean;
  failures: readonly string[];
}

/** The topic kind the generator's tier law must choose for this
 *  snapshot — the gate's mirror of selectTopic (kind level; the
 *  specific fact is verified by the citation trace). */
function expectedTopicKind(sp: SpeakerSnapshot): string {
  if (sp.illnessNameAr !== null) return 'illness';
  if (sp.memories.some((m) => Math.abs(m.valence) >= 15)) return 'memory';
  if (sp.needs.some((n) => n.level >= 70)) return 'need';
  // Read through the sanctioned surface (fs-gate law: this file
  // must never spell the priors accessor).
  if (strongPriorsOfSnapshot(sp).length > 0) return 'prior';
  if (Math.abs(sp.opinionOfKing) >= 40) return 'king';
  if (sp.jobLabelAr !== null) return 'job';
  return 'smalltalk';
}

function citedFactTraces(
  key: string,
  sp: SpeakerSnapshot,
  li: SpeakerSnapshot
): boolean {
  // The generator's one listener citation: a generous speaker
  // offers help with the LISTENER's urgent need (level >= 70, the
  // same bar) — it traces to the listener's snapshot, not his.
  if (key.startsWith('listenerNeed:')) {
    const needKey = key.slice('listenerNeed:'.length);
    return li.needs.some((n) => n.key === needKey && n.level >= 70);
  }
  if (key === 'illness') return sp.illnessNameAr !== null;
  if (key === 'opinion:king') return Math.abs(sp.opinionOfKing) >= 40;
  if (key === 'job') return sp.jobLabelAr !== null;
  if (key === 'affinity') return true; // the bond itself is a snapshot field
  if (key.startsWith('memory:')) {
    const kind = key.slice('memory:'.length);
    return sp.memories.some((m) => m.kind === kind && Math.abs(m.valence) >= 15);
  }
  if (key.startsWith('need:')) {
    const needKey = key.slice('need:'.length);
    return sp.needs.some((n) => n.key === needKey && n.level >= 70);
  }
  if (key.startsWith('prior:')) {
    const ctxKey = key.slice('prior:'.length);
    // Read through the sanctioned surface (fs-gate law: this file
    // must never spell the priors accessor).
    return strongPriorsOfSnapshot(sp).some((p) => p.contextKey === ctxKey);
  }
  return false; // an unknown citation form traces to nothing
}

function topicKindOfCitedFact(key: string): string | null {
  if (key === 'illness') return 'illness';
  if (key === 'opinion:king') return 'king';
  if (key === 'job') return 'job';
  if (key === 'affinity') return 'smalltalk';
  if (key.startsWith('memory:')) return 'memory';
  if (key.startsWith('need:')) return 'need';
  if (key.startsWith('prior:')) return 'prior';
  return null;
}

// ── NB-022 (E6b): the four meaning checks on the speech gate ──────
// Source: NoorBrain GateMeaning.ts (commit b466f18), READ.
// ADAPTED, not copied: a verbatim copy is impossible — the source
// reads ThoughtModel registers (skeleton/fill tables), LM bigrams
// and a names list that do not exist in our tree. The four RULES
// are reimplemented on OUR vocabularies, layered on the NB-013
// gate as additive checks with `meaning:`-prefixed failures
// (mirroring their verifyAll reporting, so the two kinds of
// failure are never confused). Thresholds copied where they are
// pure numbers: FRAME_MIN 0.8, TOPIC_PER_WORDS 4, the register
// note's closeness > 0.7.
//
// Harvests (from src/game/localModel/conversationGen.ts, run
// 2026-12-05 — literals extracted, interpolations blanked):
//  * frame corpus: the 3-word function chains attested in our
//    templates — exactly ONE: «من هنا في» (smalltalk cold clause).
//  * template pairs: the 231 adjacent word pairs attested in our
//    templates (register note's "everyday-speech tables").
//  * act set: the clause vocabulary's action words (see below).
// Their ACT_WORDS set (Egyptian colloquial) was MEASURED against
// our live battery corpus and false-positives on most real lines
// (it has no «يا» — our lines address by name constantly — and
// none of our clause verbs); our set is harvested from our own
// clause vocabulary instead. The measurement lives in
// sandbox-tests/chain5-meaning-gate-test.ts.

/** Copied threshold (their FRAME_MIN): a line's function-word
 *  runs must be corpus-used at least this often. */
const MEANING_FRAME_MIN = 0.8;
/** Copied constant (their TOPIC_PER_WORDS): at most one topic
 *  word per this many words of line. */
const MEANING_TOPIC_PER_WORDS = 4;
/** Copied threshold: the register note fires above this closeness. */
const MEANING_REGISTER_CLOSENESS = 0.7;

/** Arabic function words (closed class) — the same set the
 *  harvest used to find the frame corpus. */
const MEANING_FUNC_WORDS = new Set([
  'في', 'من', 'إلى', 'على', 'عن', 'مع', 'أن', 'إن', 'ما', 'لا', 'لم', 'لن',
  'قد', 'هل', 'يا', 'و', 'أو', 'ثم', 'بعد', 'قبل', 'عند', 'بين', 'تحت',
  'فوق', 'حتى', 'منذ', 'غير', 'كل', 'هذا', 'هذه', 'ذلك', 'تلك', 'كان',
  'يكون', 'ليس', 'لك', 'لي', 'به', 'فيه', 'منها', 'هنا', 'كما', 'هي',
  'هو', 'هم', 'أنا', 'نحن', 'أنت', 'أنتم', 'إنه', 'إنها', 'إني', 'أني',
  'بأن', 'فإن', 'لكن', 'بل', 'إذ', 'إذا', 'لو', 'لما', 'كلما', 'حين',
  'بينما', 'أين', 'متى', 'كيف', 'ماذا', 'أي', 'أية', 'ذو', 'ذات',
  'أولئك', 'هؤلاء', 'التي', 'الذي', 'الذين',
]);

/** The frame corpus: every 3-word function chain our generator's
 *  templates attest. Harvested 2026-12-05: exactly one. */
const MEANING_FRAME_TRIPLES = new Set(['من هنا في']);

/** Action words harvested from our clause vocabulary: every
 *  greeting, verb, offer, ambition, honesty, piety and farewell
 *  word the generator's clauses can print. A spoken line must
 *  carry one — it states the act it means. */
const MEANING_ACT_WORDS = new Set([
  'صباح', 'مساء', 'طاب', 'أهلًا', 'عساك', 'أرجو', 'كيف', 'أشعر', 'أرى',
  'أراك', 'أقول', 'أقولها', 'أطمح', 'أتقدّم', 'أحتاج', 'احتجتَ', 'احتجتِ',
  'صدقت', 'تعلّمت', 'تعلّم', 'وجدت', 'فقدت', 'فقدنا', 'تزوّجت', 'رُزقت',
  'حصلت', 'حضرت', 'اشتريت', 'رُفض', 'أصابني', 'تعافيت', 'مررت', 'أعاني',
  'يشغلني', 'يشغلنا', 'ضاق', 'صار', 'أقضي', 'أعمل', 'يأخذ', 'بابي',
  'مفتوح', 'أخالفك', 'سمعتك', 'أعرف', 'فهمت', 'أسمعك', 'أشاركك', 'أعانك',
  'عافاك', 'عونك', 'أفهم', 'للقاء', 'لقاؤك', 'نظرته', 'أعلم', 'نلتقي',
  'سررت', 'بارك', 'أسعدني', 'أعتذر', 'تلحّ', 'يا', 'هل', 'لماذا',
]);

/** Adjacent word pairs attested in our templates — the register
 *  note's "everyday-speech tables". Harvested 2026-12-05
 *  (126 literals: template literals + single-quoted texts). */
const MEANING_TEMPLATE_PAIRS = new Set(
  [
    'أتقدّم في', 'أثرٌ فيه', 'أحتاج إلى', 'أحسن حال', 'أخالفك الرأي',
    'أراك قريبًا', 'أرجو أن', 'أرجو أنك', 'أرض وأنا', 'أرى أن', 'أرى الأمر',
    'أسعدني اليوم', 'أسمعك وأشاركك', 'أصابني المرض', 'أعانك الله',
    'أعاني من', 'أعتذر إن', 'أعرف هذا', 'أعلم بما', 'أفهم ما', 'أقضي بعض',
    'أقولها صراحة', 'أن أتقدّم', 'أن أكون', 'أن الأمور', 'أن الثقة',
    'أن الحذر', 'أن الملك', 'أن بعض', 'أن تتحسّن', 'أنساه وأنا', 'أنك في',
    'أهلًا بك', 'أهلًا يا', 'إن بدا', 'اشتريتُ قطعة', 'الأرض وأنا',
    'الأسرة وأنا', 'الأكبر وأنا', 'الأمر في', 'الأمر كما', 'الأمر نفسه',
    'الأمور بحكمة', 'الأمور في', 'الأيام وأنا', 'التجارب تعلّم',
    'التعامل مع', 'التفكير فيه', 'الثقة في', 'الثقة وأنا', 'الجماعة وأنا',
    'الحذر واجب', 'الدرس نفسه', 'الرأي في', 'الشعور مررتُ', 'الصلاة في',
    'الطرق تستحق', 'العمل يشغلنا', 'الفرج قريب', 'اللقاء هنا', 'الله أرجو',
    'الله على', 'الله في', 'الله فيك', 'المرض قبل', 'الملك تثقل',
    'الملك لا', 'الملك يدير', 'الوقت هنا', 'بإذن الله', 'بارك الله',
    'بالتجربة أن', 'بحدث لا', 'بحديثك أراك', 'بحكمة وأنا', 'بحكمة والحال',
    'بدا عليّ', 'بشدة هذه', 'بشدة وأنا', 'بصراحة كما', 'بعض الطرق',
    'بعض الوقت', 'بك يا', 'بما يكون', 'بمثل ذلك', 'بمولود وأنا',
    'به بنفسي', 'بي الأمر', 'بينك وبيني', 'تتحسّن قريبًا', 'تثقل علينا',
    'تزوّجتُ حديثًا', 'تستحق الثقة', 'تعافيتُ من', 'تعلّم صاحبها',
    'تعلّمتُ الدرس', 'تعلّمتُ بالتجربة', 'تلحّ عليّ', 'ثمة حاجة',
    'جديدًا وأنا', 'جميعًا هذه', 'حاجة تلحّ', 'حالنا مع', 'حتى أنني',
    'حديثًا وأنا', 'حصلتُ على', 'حضرتُ الصلاة', 'ذلك أيضًا',
    'رُزقتُ بمولود', 'رُفض طلبي', 'سررت بحديثك', 'سررت بلقائك',
    'سكن وأنا', 'سمعتك والله', 'شيئًا فبابي', 'شيئًا في', 'صاحبها فعلًا',
    'صار همّي', 'صباح الخير', 'صدقت وأنا', 'صراحة الملك', 'صراحة حالنا',
    'ضاق بي', 'طاب لي', 'طاب يومك', 'طلبي في', 'طيب للقاء', 'عافاك الله',
    'عزيزًا من', 'عساك بخير', 'على سكن', 'على عملك', 'على كل',
    'عليّ التعب', 'عليّ بشدة', 'عليّ وأنا', 'عملي أكثر', 'عملي وأنا',
    'عملًا جديدًا', 'عن حالنا', 'عهد الملك', 'عونك الفرج', 'فبابي مفتوح',
    'فقدتُ عملي', 'فقدنا عزيزًا', 'فهمت عليك', 'في أحسن', 'في أمر',
    'في الأرض', 'في التعامل', 'في الجماعة', 'في خطواتي', 'في عملي',
    'في عهد', 'في عونك', 'في محلها', 'في هذا', 'فيك والحمد', 'قبل مدة',
    'قريب بإذن', 'قطعة أرض', 'كان الله', 'كذلك يشغلني', 'كل حال',
    'كم سررت', 'كما تراه', 'كما هي', 'كيف حالك', 'كيف مرّ', 'لا أنساه',
    'لا يسرّني', 'لقاؤك أسعدني', 'لك بصراحة', 'لكلٍّ منا', 'للقاء فعلًا',
    'لله على', 'لي اللقاء', 'ما تقول', 'محلها وأنا', 'مدة وأنا',
    'مررتُ بحدث', 'مررتُ بمثل', 'مررتُ به', 'مررتُ من', 'مرضي وأنا',
    'مرّ يومك', 'مساء الخير', 'مساء النور', 'مع الملك', 'مفتوح لك',
    'من الأسرة', 'من التفكير', 'من قلّته', 'من مرضي', 'من هنا',
    'منا نظرته', 'منذ مدة', 'نظرته في', 'نفسه بالتجربة', 'نلتقي هنا',
    'هذا الأمر', 'هذا الشعور', 'هذا بصراحة', 'هذه الأيام', 'همّي الأكبر',
    'هنا في', 'وأشاركك الشعور', 'وأشعر أنني', 'وأطمح أن', 'وأقولها لك',
    'وأنا أرى', 'وأنا تعلّمتُ', 'وأنا كذلك', 'وأنا مررتُ', 'وأنت كيف',
    'واجب وأنا', 'والأمور تثقل', 'والحال يتحسّن', 'والحمد لله',
    'والله أعلم', 'وبيني أرى', 'وجدتُ عملًا', 'وقتي وأنا', 'وكان لـ',
    'يأخذ وقتي', 'يدير الأمور', 'يسرّني والأمور', 'يشغلنا جميعًا',
    'يشغلني أمر', 'يشغلني الأمر', 'يومٌ طيب',
  ]
);

/** Words the generator can print that are NOT names: the
 *  template words plus every interpolated vocabulary (mood
 *  adjectives, need labels, prior subjects, theme names, disease
 *  names, profession nouns). A name token coinciding with one of
 *  these is ambiguous — the text used the word, not the name —
 *  so it is excluded from the names check. */
function meaningNonNameWords(): Set<string> {
  const words = new Set<string>();
  for (const pair of MEANING_TEMPLATE_PAIRS) {
    for (const w of pair.split(' ')) words.add(w);
  }
  for (const [m, f] of Object.values(MOOD_ADJ)) {
    words.add(m);
    words.add(f);
  }
  for (const label of Object.values(NEED_LABEL)) words.add(label);
  for (const label of Object.values(PRIOR_SUBJECT_LABEL)) words.add(label);
  for (const theme of Object.values(STRINGS.themes)) words.add(theme.name);
  for (const disease of Object.values(DISEASE_BY_ID)) words.add(disease.nameAr);
  for (const label of Object.values(THEME_PROFESSION_AR)) words.add(label);
  return words;
}
const MEANING_NON_NAME_WORDS = meaningNonNameWords();

/** Topic words per memory kind — the clause's distinctive noun
 *  or verb (harvested from memoryClause). */
const MEMORY_TOPIC_WORDS: Record<string, readonly string[]> = {
  job_gained: ['عمل'],
  job_lost: ['عملي', 'عمل'],
  married: ['تزوّجت', 'زواج'],
  child_born: ['مولود'],
  got_housing: ['سكن'],
  prayer_attended: ['الصلاة'],
  death_in_family: ['عزيز', 'الأسرة'],
  land_bought: ['أرض'],
  land_denied: ['الأرض'],
  fell_ill: ['المرض'],
  recovered: ['مرضي', 'تعافيت'],
};

/** Split a line into tokens (letters + combining marks kept, so
 *  diacritic words like «تزوّجتُ» stay whole; punctuation dropped). */
function meaningTokens(text: string): string[] {
  return text.split(/[^\p{L}\p{M}]+/u).filter((w) => w.length > 0);
}

/** Strip one leading clitic (و/ف/ب/ل/ك/س) so «وأشعر» matches
 *  «أشعر» — Arabic prefixes attach to the word. */
function meaningBare(token: string): string {
  return token.replace(/^[وفبلكس]/, '');
}

/** Strip Arabic diacritics (tashkeel + tanwin) so «تزوّجتُ»
 *  matches the lexicon's «تزوّجت» — the generator prints
 *  inflected forms; the lexicon holds the bare form. Applied to
 *  BOTH sides of every comparison. */
function meaningStripDiacritics(token: string): string {
  return token.replace(/[\u064B-\u0652\u0670]/g, '');
}

/** Full normalisation for lexicon comparison: diacritics off,
 *  plus a trailing tanwin-alef dropped — «عملًا» is
 *  ع-م-ل-ً-ا (the tanwin sits BEFORE the alef, so the token
 *  ends in alef, not tanwin): stripping the tanwin alone leaves
 *  «عملا», not «عمل»; the accusative indefinite's alef goes
 *  with its tanwin. (Found by codepoint inspection, 2026-12-05.) */
function meaningNormalise(token: string): string {
  const hadTanwin = token.includes('ً');
  const s = meaningStripDiacritics(token);
  return hadTanwin && s.endsWith('ا') ? s.slice(0, -1) : s;
}

export interface MeaningGateInput {
  /** Name tokens the text may legitimately use: the two
   *  participants' names + the place label. */
  allowedNameTokens: readonly string[];
  /** Name tokens from every OTHER citizen + every other place
   *  label — a token from these appearing in the text is a name
   *  used as vocabulary. */
  forbiddenNameTokens: readonly string[];
}

export interface MeaningGateVerdict {
  ok: boolean;
  /** 'meaning:frame' | 'meaning:act' | 'meaning:topic' | 'meaning:names'. */
  failures: string[];
  /** Notes only, never failures: 'register_pairs: …'. */
  notes: string[];
}

/** The topic lexicon for this snapshot — the words the topic's
 *  own clause prints, read from the same laws the generator uses
 *  (selectTopic's tier law for which need/prior is strongest). */
export function topicLexiconFor(
  topic: GeneratorTopicKind,
  speaker: SpeakerSnapshot,
  placeLabelAr: string
): string[] {
  switch (topic) {
    case 'illness':
      return [
        ...(speaker.illnessNameAr ? [speaker.illnessNameAr] : []),
        'مريض', 'مريضة', 'المرض', 'مرضي',
      ];
    case 'memory': {
      // Mirror selectTopic exactly. NB-036 (E10): when the
      // snapshot carries the preferred memory for this listener,
      // the generator speaks THAT one — the lexicon follows it.
      // Otherwise most RECENT first, then strongest, then kind.
      if (speaker.preferredMemory !== undefined) {
        return [...(MEMORY_TOPIC_WORDS[speaker.preferredMemory.kind] ?? ['حدث'])];
      }
      const strong = speaker.memories.filter((m) => Math.abs(m.valence) >= 15);
      const top = [...strong].sort(
        (a, b) =>
          b.month - a.month ||
          Math.abs(b.valence) - Math.abs(a.valence) ||
          (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0)
      )[0];
      return [...(top ? (MEMORY_TOPIC_WORDS[top.kind] ?? ['حدث']) : ['حدث'])];
    }
    case 'need': {
      const urgent = speaker.needs.filter((n) => n.level >= 70);
      const top = [...urgent].sort(
        (a, b) => b.level - a.level || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)
      )[0];
      return top ? [NEED_LABEL[top.key] ?? 'حاجة'] : Object.values(NEED_LABEL);
    }
    case 'prior': {
      // The sanctioned surface returns the strong priors in
      // selectTopic order already (fs-gate law: this file must
      // never spell the priors accessor).
      const top = strongPriorsOfSnapshot(speaker)[0];
      if (!top) return ['الثقة', 'الحذر'];
      const parts = top.contextKey.split(':');
      const subject = PRIOR_SUBJECT_LABEL[parts[parts.length - 1]];
      return subject ? [subject] : ['الثقة', 'الحذر'];
    }
    case 'king':
      return ['الملك'];
    case 'job':
      return speaker.jobLabelAr ? [speaker.jobLabelAr] : ['عمل'];
    case 'smalltalk':
      return [placeLabelAr];
  }
}

/**
 * NB-022: the four meaning checks, layered on the NB-013 gate.
 * Pure reader — never edits a line. The topic check reads LINE 1
 * only (their utterance is one line; our conversation's topic
 * lives in line 1, lines 2–3 are responses/offers); frame, act
 * and names read every line. The register note is notes-only.
 */
export function meaningGateVerdict(
  lines: readonly string[],
  topic: GeneratorTopicKind,
  speaker: SpeakerSnapshot,
  placeLabelAr: string,
  input: MeaningGateInput
): MeaningGateVerdict {
  const failures: string[] = [];
  const notes: string[] = [];
  const allowed = new Set(input.allowedNameTokens);
  const forbidden = new Set(
    input.forbiddenNameTokens.filter(
      (t) => !allowed.has(t) && !MEANING_NON_NAME_WORDS.has(t)
    )
  );
  const lexicon = new Set(topicLexiconFor(topic, speaker, placeLabelAr));
  const lineTokens = lines.map((l) => meaningTokens(l));

  // (1) frame — every 3-word function chain must be corpus-used.
  let frames = 0;
  let framesOk = 0;
  for (const toks of lineTokens) {
    for (let i = 2; i < toks.length; i++) {
      if (!MEANING_FUNC_WORDS.has(toks[i - 2]) || !MEANING_FUNC_WORDS.has(toks[i - 1]) || !MEANING_FUNC_WORDS.has(toks[i])) continue;
      frames++;
      if (MEANING_FRAME_TRIPLES.has(`${toks[i - 2]} ${toks[i - 1]} ${toks[i]}`)) framesOk++;
    }
  }
  if (frames > 0 && framesOk / frames < MEANING_FRAME_MIN) {
    failures.push('meaning:frame');
  }

  // (2) act — every line carries a word stating the action.
  // Compared diacritic-stripped: the printed «تزوّجتُ» is the
  // lexicon's «تزوّجت».
  const actStripped = new Set([...MEANING_ACT_WORDS].map((w) => meaningNormalise(w)));
  for (const toks of lineTokens) {
    if (toks.length === 0) continue;
    const hasAct = toks.some((t) => {
      const bare = meaningNormalise(meaningBare(t));
      return actStripped.has(bare) || actStripped.has(meaningNormalise(t));
    });
    if (!hasAct) {
      failures.push('meaning:act');
      break;
    }
  }

  // (3) topic — line 1 answers the subject, it does not recite it.
  // Compared diacritic-stripped («عملًا» is the lexicon's «عمل»).
  if (lineTokens.length > 0) {
    const first = lineTokens[0];
    const lexStripped = new Set([...lexicon].map((w) => meaningNormalise(w)));
    const hits = first.filter((t) => {
      const bare = meaningNormalise(meaningBare(t));
      return lexStripped.has(bare) || lexStripped.has(meaningNormalise(t));
    }).length;
    const cap = Math.max(1, Math.floor(first.length / MEANING_TOPIC_PER_WORDS));
    if (first.length > 3 && hits === 0) failures.push('meaning:topic');
    else if (hits > cap) failures.push('meaning:topic');
  }

  // (4) names — no person/place name used as a vocabulary word.
  for (const toks of lineTokens) {
    const bad = toks.find((t) => forbidden.has(t));
    if (bad !== undefined) {
      failures.push('meaning:names');
      break;
    }
  }

  // Register note (never a failure): at closeness > 0.7 with a
  // colloquial register, adjacent pairs the template pair set
  // does not attest are novel colloquial pairs. Pairs touching a
  // name or the place label are runtime insertions, not novel
  // pairings, and are excluded.
  if (
    (speaker.closenessToListener ?? 0) > MEANING_REGISTER_CLOSENESS &&
    speaker.registerToListener === 'colloquial'
  ) {
    let total = 0;
    let novel = 0;
    for (const toks of lineTokens) {
      for (let i = 1; i < toks.length; i++) {
        if (allowed.has(toks[i - 1]) || allowed.has(toks[i])) continue;
        total++;
        if (!MEANING_TEMPLATE_PAIRS.has(`${toks[i - 1]} ${toks[i]}`)) novel++;
      }
    }
    if (novel > 0) {
      notes.push(`register_pairs: ${novel} of ${total} pairs are novel colloquial pairs (not in the template pair set)`);
    }
  }

  return { ok: failures.length === 0, failures, notes };
}

/** Build the names input for a pair from the live shared state:
 *  allowed = the two participants' names + the place label +
 *  the memory subjects both snapshots cite (a memory line may
 *  name the person its memory is about — «وكان لـX أثرٌ فيه» —
 *  a real cited fact, not a name used as vocabulary);
 *  forbidden = every other citizen's name tokens + every other
 *  place label's tokens. (The checker itself excludes tokens
 *  that coincide with the generator's own vocabulary.) */
export function meaningNamesInput(
  shared: ModelConversationShared,
  a: Citizen,
  b: Citizen,
  place: ModelConversationPlace,
  extraAllowedTokens: readonly string[] = []
): MeaningGateInput {
  const allowed = new Set<string>();
  for (const t of meaningTokens(a.name)) allowed.add(t);
  for (const t of meaningTokens(b.name)) allowed.add(t);
  for (const t of meaningTokens(place.placeLabelAr)) allowed.add(t);
  for (const t of extraAllowedTokens) allowed.add(t);
  const forbidden = new Set<string>();
  for (const c of shared.citizens) {
    if (c.id === a.id || c.id === b.id) continue;
    for (const t of meaningTokens(c.name)) forbidden.add(t);
  }
  for (const cube of shared.cubes) {
    if (!cube.themeId) continue;
    const label = STRINGS.themes[cube.themeId]?.name;
    if (!label || label === place.placeLabelAr) continue;
    for (const t of meaningTokens(label)) forbidden.add(t);
  }
  return { allowedNameTokens: [...allowed], forbiddenNameTokens: [...forbidden] };
}

// ── NB-028 (E7b): novelty guard by fingerprint ───────────────────
// Source: NoorBrain Thought.ts think wrapper (commit a0c9aee),
// READ (origin/main, tip eaaeec67 — the code is unchanged there).
// COPIED fingerprint + retry shape, ADAPTED training set + wiring:
// the source fingerprints its LM's training sentences (m.seen)
// and re-draws up to 20 times with a seed per attempt
// (hashInts(seed, attempt, 61)), else null — the 'no stored line'
// rule enforced by a check, not by intent. The source has no
// self-test file for Thought.ts (only the mechanism + its doc
// comment); verification is the suite's verbatim oracle — the
// source's normHash pasted there and compared on diacritic-free
// inputs — plus the failing-first checks and the OFF≡ON gate.
/** The diacritic range our tashkeel text carries (same range as
 *  meaningNormalise): stripped before hashing so the same spoken
 *  line with and without diacritics is the same line. */
const FINGERPRINT_DIACRITICS = /[ً-ْٰ]/g;

/** NB-028: the fingerprint of one generated line. The FNV-1a
 *  core is the source's normHash VERBATIM (offset 0x811c9dc5,
 *  prime 0x01000193, ؟ spaced, whitespace collapsed, hex out);
 *  the only adaptation is the diacritic strip above — on
 *  diacritic-free input this returns the source's value exactly. */
export function fingerprintLine(text: string): string {
  const stripped = text.replace(FINGERPRINT_DIACRITICS, '');
  const normalized = stripped.replace(/؟/g, ' ؟').split(/\s+/).filter(Boolean).join(' ');
  let a = 0x811c9dc5;
  for (const ch of normalized) a = Math.imul(a ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return a.toString(16);
}

/** NB-028: at most 20 draws, a seed per attempt (the source's
 *  number — their think() tries attempt 0..19 and returns null).
 *  generateConversation's attempt param moves every pick seed, so
 *  each attempt is a different deterministic draw. */
export const NOVELTY_MAX_ATTEMPTS = 20;

/** NB-039 (E11) + NB-037 (E12): repair a generated conversation
 *  — joins first, then frames (the source's order: repairJoins,
 *  then repairFrames, both inside the generation, before the
 *  finished line is ever checked). Each line is repaired on its
 *  own words; components, topic and citations never move (the
 *  repairs move grammar, never content — frames may add or drop
 *  a word, so the length report's total is recounted; the
 *  explanation/chat split stays the generator's accounting). */
export function repairConversationOutput(output: ConversationOutput): ConversationOutput {
  const lines = output.lines.map((line) => {
    const words = line.textAr.split(/\s+/).filter(Boolean);
    const repaired = repairFramesLine(repairJoinsLine(words));
    return { ...line, textAr: repaired.join(' ') };
  });
  const length = output.length
    ? {
        ...output.length,
        words: lines.reduce((n, l) => n + l.textAr.split(/\s+/).filter(Boolean).length, 0),
      }
    : undefined;
  return { ...output, lines, length };
}

/** NB-028: the generator-side novelty wrapper — a pure envelope
 *  over any generator draw. Tries attempts 0..19 and returns the
 *  first draw whose OPENING line's fingerprint is outside the
 *  training set; all 20 fail ⇒ null (silence, never a stored
 *  line). Stateless: the caller hands the set in; nothing is
 *  remembered here. The pair function passes the book — the
 *  fingerprints of the two citizens' conversationLog OPENINGS —
 *  so an opening the pair already used is never said again word
 *  for word. Cross-pair duplicates are NB-023's territory.
 *
 *  WHY THE OPENING ONLY (adaptation, proven by the failing-first
 *  suite): the source guards its single generated utterance, and
 *  the attempt seed re-samples the whole of it. Our generator's
 *  redraw dimension lives in line 1 alone — the attempt moves the
 *  illness/need/job variant picks and the greeting wish, all in
 *  the opening. Lines 2–3 are a deterministic frame (the
 *  listener's ack/share and the speaker's closing formula) — no
 *  redraw can change them, so checking them rejects EVERY redraw
 *  the moment any past conversation shares the frame (the suite
 *  proved it: 6 distinct draws, all sharing lines 2–3, so the
 *  attempt-0 set rejected all 20). The guarded unit is therefore
 *  the opening — the generated utterance — exactly as in the
 *  source. The repeated-frame concern stays covered at the gate
 *  by NB-023's Bloom-filter sibling (6-word chains over the whole
 *  output).
 *
 *  NB-039: each attempt's draw is REPAIRED before the
 *  fingerprint — the source's order (repairs run inside
 *  thinkOnce, think() checks the FINISHED line). The fingerprint
 *  therefore guarantees the SHIPPED opening, not the raw draw. */
export function redrawNovelConversation(
  speaker: SpeakerSnapshot,
  listener: SpeakerSnapshot,
  ctx: ConversationContext,
  training: ReadonlySet<string>,
): ConversationOutput | null {
  for (let attempt = 0; attempt < NOVELTY_MAX_ATTEMPTS; attempt++) {
    const out = repairConversationOutput(generateConversation(speaker, listener, ctx, attempt));
    const opening = out.lines[0];
    if (opening && !training.has(fingerprintLine(opening.textAr))) return out;
  }
  return null;
}

// ── NB-036 (E10): preferred-memory read rule ────────────────────
// Source: NoorBrain Self.ts preferredMemory + storiesToTell
// (commit eaaeec6), READ. COPIED rule shape, ADAPTED inputs (see
// the suite header for the full record): our store is
// CitizenMemory (month, kind, cubeId, amount — no by/to/present/
// told, no retention, no raise gate), so canRaise is the
// generator's own strong-memory threshold (|valence| >= 15),
// strength is the normalised mood weight, and the party test is
// derived from the KIND + the citizens (subjectName when present;
// family kinds are household-shared; any other kind is the
// speaker's own story, raisable to anyone). Score = strength +
// 0.3 if the listener is a party - 0.002 x months elapsed;
// heaviest wins; storiesToTell orders by score (the commission's
// spec + the source's doc comment — the source's CODE sorts by
// raw strength; this copy follows the spec + the comment).
/** NB-036: the kinds whose clause names the family (spouse, child,
 *  'من الأسرة') — their parties are the household. Every other
 *  kind is the speaker's own story. */
export const FAMILY_MEMORY_KINDS: ReadonlySet<string> = new Set([
  'married',
  'child_born',
  'death_in_family',
]);

/** NB-036: the strongest mood weight the game records
 *  (MOOD_MEMORY_WEIGHTS: death_in_family, -40) — the strength
 *  normaliser, so the strongest event scores 1.0. Computed from
 *  the table, not a literal, so a new strongest kind moves it. */
export const MEMORY_STRENGTH_MAX: number = Math.max(
  ...Object.values(MOOD_MEMORY_WEIGHTS).map((w) => Math.abs(w)),
);

/** NB-036: is the listener a party to this memory at all? A memory
 *  naming a subject is about that person (party iff it names the
 *  listener); a family kind belongs to the household (party iff
 *  the listener shares it); any other kind is the speaker's own
 *  story — the listener is not a party, but there is no absent
 *  third person in it either, so it stays raisable. */
export function memoryListenerIsParty(
  memory: { kind: string; subjectName?: string },
  speaker: Citizen,
  listener: Citizen,
): boolean {
  if (memory.subjectName !== undefined) return memory.subjectName === listener.name;
  if (FAMILY_MEMORY_KINDS.has(memory.kind)) return speaker.householdId === listener.householdId;
  return false;
}

/** NB-036: does this memory name an absent third person — someone
 *  who is neither the speaker nor this listener? Only then is it
 *  gossip and never retold to this listener. */
export function memoryNamesAbsentThird(
  memory: { kind: string; subjectName?: string },
  speaker: Citizen,
  listener: Citizen,
): boolean {
  if (memory.subjectName !== undefined) return memory.subjectName !== listener.name;
  if (FAMILY_MEMORY_KINDS.has(memory.kind)) return speaker.householdId !== listener.householdId;
  return false;
}

export interface PreferredMemoryPick {
  memory: SpeakerMemoryView;
  /** score = strength + 0.3 if the listener is a party - 0.002 x months elapsed */
  score: number;
  /** |valence| / MEMORY_STRENGTH_MAX, 0..1 */
  strength: number;
  monthsAgo: number;
}

/** NB-036: the score of one memory for this listener at this
 *  month — the copied formula on our normalised strength. */
export function preferredMemoryScore(
  memory: SpeakerMemoryView,
  listenerIsParty: boolean,
  month: number,
): number {
  const strength = Math.max(0, Math.min(1, Math.abs(memory.valence) / MEMORY_STRENGTH_MAX));
  const monthsAgo = Math.max(0, month - memory.month);
  return strength + (listenerIsParty ? 0.3 : 0) - monthsAgo * 0.002;
}

function preferredMemoryPick(
  memories: readonly SpeakerMemoryView[],
  speaker: Citizen,
  listener: Citizen,
  month: number,
): PreferredMemoryPick | null {
  let best: PreferredMemoryPick | null = null;
  for (const m of memories) {
    if (Math.abs(m.valence) < 15) continue; // canRaise: the strong-memory threshold
    if (memoryNamesAbsentThird(m, speaker, listener)) continue; // anti-gossip: never retold
    const party = memoryListenerIsParty(m, speaker, listener);
    const strength = Math.max(0, Math.min(1, Math.abs(m.valence) / MEMORY_STRENGTH_MAX));
    const monthsAgo = Math.max(0, month - m.month);
    const score = strength + (party ? 0.3 : 0) - monthsAgo * 0.002;
    if (best === null || score > best.score) best = { memory: m, score, strength, monthsAgo };
  }
  return best;
}

/** NB-036: the memory he likes to bring up with this listener —
 *  the heaviest raisable memory the listener is a party to (or
 *  the speaker's own story, which has no absent third person).
 *  Null when nothing may be raised. */
export function preferredMemory(
  memories: readonly SpeakerMemoryView[],
  speaker: Citizen,
  listener: Citizen,
  month: number,
): PreferredMemoryPick | null {
  return preferredMemoryPick(memories, speaker, listener, month);
}

/** NB-036: every memory he would happily tell again to this
 *  listener — the preferred one first, then the rest he is
 *  allowed to raise, heaviest first (by score). */
export function storiesToTell(
  memories: readonly SpeakerMemoryView[],
  speaker: Citizen,
  listener: Citizen,
  month: number,
): PreferredMemoryPick[] {
  const allowed: PreferredMemoryPick[] = [];
  for (const m of memories) {
    if (Math.abs(m.valence) < 15) continue;
    if (memoryNamesAbsentThird(m, speaker, listener)) continue;
    const party = memoryListenerIsParty(m, speaker, listener);
    const strength = Math.max(0, Math.min(1, Math.abs(m.valence) / MEMORY_STRENGTH_MAX));
    const monthsAgo = Math.max(0, month - m.month);
    allowed.push({ memory: m, score: strength + (party ? 0.3 : 0) - monthsAgo * 0.002, strength, monthsAgo });
  }
  allowed.sort((a, b) => b.score - a.score);
  return allowed;
}

// ── NB-039 (E11): repair joins ────────────────────────────────────
// Source: NoorBrain Thought.ts repairJoins + nextWords (commit
// 7f9ffd3), READ. COPIED repair shape, ADAPTED evidence tables:
// the source's tables (fill, fillR, skeleton) are learned from
// its LM corpus; ours do not exist. Our evidence is the NB-022
// harvest — DERIVED from MEANING_TEMPLATE_PAIRS at module load
// (one source of truth, no duplicated table). The source picks
// the replacement by rng-weighted count; we have no counts (the
// harvest is a set), so the pick is deterministic: the FIRST
// attested follower in harvest order. Our pipeline is
// deterministic everywhere — no rng here. The law: "content is
// fixed, grammar moves" — the content word is never touched.
// Where: inside redrawNovelConversation (the NB-028 wrapper),
// repairing each attempt's draw BEFORE the fingerprint — the
// source's order (repairs run inside thinkOnce, think() checks
// the FINISHED line).
/** Words attested directly after each word, in harvest order. */
const REPAIR_FILL = new Map<string, string[]>();
/** Words attested directly before each word, in harvest order. */
const REPAIR_FILL_R = new Map<string, string[]>();
for (const pair of MEANING_TEMPLATE_PAIRS) {
  const [a, b] = pair.split(' ');
  if (a === undefined || b === undefined) continue;
  const after = REPAIR_FILL.get(a) ?? [];
  after.push(b);
  REPAIR_FILL.set(a, after);
  const before = REPAIR_FILL_R.get(b) ?? [];
  before.push(a);
  REPAIR_FILL_R.set(b, before);
}
/** Inverse table from fillR (the source's nextWords): for each
 *  CONTENT word, the function words the corpus puts directly
 *  after it, in harvest order. */
const REPAIR_NEXT = new Map<string, string[]>();
for (const [a, followers] of REPAIR_FILL) {
  if (MEANING_FUNC_WORDS.has(a)) continue;
  const funcs = followers.filter((w) => MEANING_FUNC_WORDS.has(w));
  if (funcs.length > 0) REPAIR_NEXT.set(a, funcs);
}

/** Split a token into its word and trailing punctuation (، . ؟ !)
 *  — the evidence lookup uses the word; a replacement carries
 *  the punctuation, so a repaired line keeps its full stop. */
function splitWordPunct(token: string): [string, string] {
  const m = /^(.*?)([،.؟!]+)$/.exec(token);
  return m ? [m[1], m[2]] : [token, ''];
}

/** Does the corpus attest this adjacent pair — by fill, by fillR,
 *  or as the first two words of an attested frame triple (the
 *  source's three evidences, all three checked)? */
function repairPairAttested(a: string, b: string): boolean {
  if (REPAIR_FILL.get(a)?.includes(b)) return true;
  if (REPAIR_FILL_R.get(b)?.includes(a)) return true;
  for (const triple of MEANING_FRAME_TRIPLES) {
    const [t0, t1] = triple.split(' ');
    if (t0 === a && t1 === b) return true;
  }
  return false;
}

/** NB-039: repair the joins of one line (word array in, new word
 *  array out — the input is never mutated). A content word
 *  followed by a function word the corpus NEVER put after it is
 *  repaired by replacing the FUNCTION word with the first
 *  function word the corpus DOES put after that content word.
 *  Where the corpus names no alternative, the line stands as
 *  written. Pure and deterministic. */
export function repairJoinsLine(words: readonly string[]): string[] {
  const out = [...words];
  for (let i = 1; i < out.length; i++) {
    const [aWord] = splitWordPunct(out[i - 1]);
    const [bWord, bPunct] = splitWordPunct(out[i]);
    if (MEANING_FUNC_WORDS.has(aWord) || !MEANING_FUNC_WORDS.has(bWord)) continue;
    if (repairPairAttested(aWord, bWord)) continue;
    const alternatives = REPAIR_NEXT.get(aWord);
    if (!alternatives || alternatives.length === 0) continue;
    out[i] = alternatives[0] + bPunct;
  }
  return out;
}

// ── NB-037 (E12): repair frames ───────────────────────────────────
// Source: NoorBrain Thought.ts repairFrames (commit 7f9ffd3),
// READ. COPIED repair shape, ADAPTED evidence tables: the
// source's tables (fill, fillR, skeleton, func) are learned from
// its LM corpus; ours are the NB-039 tables derived from the
// 231 template pairs + MEANING_FRAME_TRIPLES (exactly one
// triple: 'من هنا في'). Both registers together = our single
// function set (one register here). The source picks by
// rng-weighted count; we have no counts, so the pick is
// deterministic: the FIRST candidate in harvest order. `used` =
// the line's own words (a replacement never duplicates a word
// already in the line). Up to three passes, deterministic order
// repair, not an output filter — a fixed point by construction.
// Where: inside repairConversationOutput, AFTER repairJoins —
// the source's order.
/** NB-037: repair the frames of one line (word array in, new word
 *  array out — the input is never mutated). Every three
 *  consecutive function words must be a frame-triple the corpus
 *  learned; where unused, the third is replaced by a content word
 *  the corpus puts in that position (from fill x fillR) or
 *  dropped if none. Pure and deterministic. */
export function repairFramesLine(words: readonly string[]): string[] {
  const out = [...words];
  const used = new Set(words.map((w) => splitWordPunct(w)[0]));
  const isFunc = (token: string) => MEANING_FUNC_WORDS.has(splitWordPunct(token)[0]);
  const tripleKnown = (a: string, b: string, c: string) =>
    MEANING_FRAME_TRIPLES.has(`${splitWordPunct(a)[0]} ${splitWordPunct(b)[0]} ${splitWordPunct(c)[0]}`);
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (let i = 2; i < out.length; i++) {
      if (!isFunc(out[i - 2]) || !isFunc(out[i - 1]) || !isFunc(out[i])) continue;
      if (tripleKnown(out[i - 2], out[i - 1], out[i])) continue;
      const [left] = splitWordPunct(out[i - 1]);
      const [right] = i + 1 < out.length ? splitWordPunct(out[i + 1]) : ['</s>', ''];
      const followers = REPAIR_FILL.get(left) ?? [];
      const predecessors = right === '</s>' ? [] : (REPAIR_FILL_R.get(right) ?? []);
      const both = followers.filter(
        (k) => !MEANING_FUNC_WORDS.has(k) && !used.has(k) && predecessors.includes(k),
      );
      const one = followers.filter((k) => !MEANING_FUNC_WORDS.has(k) && !used.has(k));
      const w = both[0] ?? one[0];
      const [, punct] = splitWordPunct(out[i]);
      if (w !== undefined) {
        out[i] = w + punct;
        used.add(w);
      } else {
        out.splice(i, 1);
        i--;
      }
      changed = true;
    }
    if (!changed) break;
  }
  return out;
}

// ── NB-043 (E14): grammar checks as constraints ──────────────────
// Source: NoorBrain Grammar.ts (commit af4c6ac), READ. The
// checkGrammar + featuresOf functions below are COPIED VERBATIM
// (tables, regexes, comments — including the source's own
// "AUTHORED" and "measured" notes), attributed NB-043. ADAPTED
// only: the `meaning` param is typed as { act: string } (the
// source reads NoorBrain's Intent; our gate passes the act
// derived from the output's components — see
// grammarGateVerdict); the checkLine convenience (Utterance-
// based) is DROPPED (our entry point is grammarGateVerdict over
// a ConversationOutput). The six checks read from the line
// surface, no lexicon: AGR person/number agreement, NEG ما...ش
// licensing, QST question marking, BND-04 clause completion,
// BND-01..03 max 2 independent clauses per line. What the
// source left out (GRA verb class/tense, adjective agreement,
// transitivity, register, pragmatics) stays left out — the
// reasons are in the source's header, and a hand-authored
// Arabic lexicon is not verifiable here either.
// The source's own measurement (25/33 corrupted caught, 15
// real lines wrongly flagged) is why this is a FLAG-FOR-REDRAW
// layer, never a hard silence — see applyGrammarLayer.

export type GrammarError =
  | 'PERSON_MISMATCH' | 'NUMBER_MISMATCH' | 'INVALID_NEGATION' | 'INVALID_QUESTION'
  | 'INCOMPLETE_CLAUSE' | 'BOUNDARY_ERROR';

export interface GrammarVerdict {
  pass: boolean;
  /** the rule ids the line breaks, in the order the checks ran */
  rules: string[];
  /** one short reason per broken rule, for a report a person can read */
  reasons: string[];
  /** what the checks could read off the line; useful when a number looks wrong */
  features: LineFeatures;
}

export interface LineFeatures {
  /** the explicit subject pronoun, if one is written */
  subject: string | null;
  /** the present-tense verb next to it, if one is written */
  presentVerb: string | null;
  /** ما...ش present, مش present, or both */
  negation: 'none' | 'circumfix' | 'mish' | 'double';
  /** the interrogative word the line carries, if any */
  questionWord: string | null;
  /** the line asks something: a question mark, or an interrogative word and a question mark */
  isQuestion: boolean;
  /** independent clauses, counted from conjunctions and punctuation */
  clauses: number;
  /** the last word, when it cannot end a sentence */
  dangling: string | null;
}

/** AUTHORED: the subject pronouns of Egyptian colloquial and the present-tense prefix each one requires. */
const PRESENT_PREFIX: Record<string, string[]> = {
  'أنا': ['ب'], 'انا': ['ب'],
  'إنت': ['بت'], 'انت': ['بت'], 'إنتي': ['بت'], 'انتي': ['بت'], 'إنتِ': ['بت'],
  'هو': ['بي'], 'هي': ['بت'], 'إحنا': ['بن'], 'احنا': ['بن'],
  'إنتوا': ['بت'], 'انتوا': ['بت'], 'هم': ['بي'], 'هما': ['بي'],
};
/** AUTHORED: negations that carry their own ش and need no ما (NEG-07, NEG-08). */
const FUSED_NEGATION = (t: string) => t === 'مفيش' || t === 'مش' || t.startsWith('معند') || t.startsWith('معد');
/** AUTHORED: pronouns whose verb also carries the plural ـوا suffix (إحنا takes بن with no suffix: "إحنا بنزرع"). */
const PLURAL = new Set(['إنتوا', 'انتوا', 'هم', 'هما']);
/** AUTHORED: words that begin like a present-tense verb but are prepositions or nouns (ب + the article, بين, بعد, قبل, بشكل). */
const NOT_A_VERB_PREFIX = ['بال', 'بأ', 'بإ']; // ب + the article or a hamza stem
const NOT_A_VERB = new Set(['بين', 'بعد', 'قبل', 'بلا', 'بشكل', 'بعض', 'بيت', 'بيض', 'بنت', 'برضه', 'برضو']);
/** AUTHORED: words that cannot end a sentence because they need something after them. */
const NEEDS_COMPLEMENT = new Set(('في من على عن إلى الي مع لأن عشان علشان إن أن اللي الذي التي و أو ثم لكن ل في_ حين بين عند'.split(' ')));
/** AUTHORED: words that start a new clause. */
const CONJUNCTION = new Set(['و', 'ف', 'ثم', 'لكن', 'بس', 'عشان', 'علشان', 'لأن', 'لان']);
/** AUTHORED: the interrogative words of Egyptian colloquial. */
const QUESTION_WORD = new Set(['مين', 'إيه', 'ايه', 'فين', 'إمتى', 'امتى', 'ليه', 'إزاي', 'ازاي', 'كام', 'بكام', 'أنهي', 'انهي', 'هل', 'أي', 'اي']);
/** AUTHORED: how many independent clauses one line may carry (the design material proposes 1 for a short line and 2 for a long one). */
export const MAX_CLAUSES = 2;

const grammarWords = (text: string) => text.replace(/([؟?!.،,])/g, ' $1 ').split(/\s+/).filter(Boolean);
const grammarBare = (text: string) => text.replace(/[؟?!.،,]/g, '').split(/\s+/).filter(Boolean);

/** A token that reads as a present-tense verb: بـ + stem, or بـ + person consonant + stem. بال... is the preposition ب + الله etc. */
function presentVerbOf(tok: string): string | null {
  if (tok.length < 4) return null;
  if (NOT_A_VERB.has(tok) || NOT_A_VERB_PREFIX.some((x) => tok.startsWith(x))) return null;
  if (/ة$/.test(tok)) return null; // a feminine noun, not a verb
  if (/^ب(ت|ي|ن)[\u0621-\u064A]{2,}$/.test(tok)) return tok.slice(0, 2);
  if (/^ب(?!أ|إ|آ|ال)[\u0621-\u064A]{3,}$/.test(tok)) return 'ب'; // ب + a stem: باكل, بدفع, بيقعد
  return null;
}

/** Read off a line what the grammar checks need. Nothing here is inferred from a lexicon; it is all on the surface. */
export function grammarFeaturesOf(text: string): LineFeatures {
  const w = grammarBare(text);
  const marks = /[؟?]/.test(text);
  let subject: string | null = null, presentVerb: string | null = null;
  // the verb is read only when it sits directly after the pronoun: two words away it usually belongs to another clause
  // (measured: a 3-token window rejected 90 real corpus lines, e.g. "أنا شايف إنك بتشتغل", where the verb is إنك's)
  for (let i = 0; i + 1 < w.length; i++) {
    if (PRESENT_PREFIX[w[i]] && presentVerbOf(w[i + 1])) { subject = w[i]; presentVerb = w[i + 1]; break; }
  }
  // ما ... ش circumfix: ما within four tokens before a ش-closed token
  let circum = false;
  for (let i = 0; i < w.length; i++) {
    if (w[i] !== 'ما' && w[i] !== 'م') continue;
    for (let j = i + 1; j < Math.min(w.length, i + 5); j++) if (/ش$/.test(w[j]) && w[j].length >= 4 && !FUSED_NEGATION(w[j])) { circum = true; break; }
  }
  const mish = w.includes('مش');
  const negation: LineFeatures['negation'] = circum && mish ? 'double' : circum ? 'circumfix' : mish ? 'mish' : 'none';
  const qw = w.find((x) => QUESTION_WORD.has(x)) ?? null;
  // a conjunction starts a clause only when a subject or a verb comes right after it. Counting every و as a clause start
  // rejected 136 real corpus lines that are one clause with a joined noun phrase ("ذكر أخلاق أهل مصر و طبائعهم و أمزجتهم").
  // Egyptian writes the conjunction onto the next word (وأنا, وقال), so a token is read as conjunction + word
  const clauseStart = (t: string) => {
    if (PRESENT_PREFIX[t] || presentVerbOf(t)) return true;
    if (t.length >= 3 && (t[0] === 'و' || t[0] === 'ف') && (PRESENT_PREFIX[t.slice(1)] || presentVerbOf(t.slice(1)))) return true;
    return false;
  };
  let clauses = 0;
  for (let i = 0; i < w.length; i++) {
    const startsClause = i > 0 && ((CONJUNCTION.has(w[i]) && w[i].length <= 4 && i + 1 < w.length && clauseStart(w[i + 1]))
      || ((w[i][0] === 'و' || w[i][0] === 'ف') && w[i].length >= 3 && clauseStart(w[i].slice(1))));
    if (i === 0 || startsClause) clauses++;
  }
  if (/[.؟?!]/.test(text)) clauses = Math.max(1, clauses);
  const last = w[w.length - 1] ?? null;
  const dangling = last && NEEDS_COMPLEMENT.has(last) ? last : null;
  return { subject, presentVerb, negation, questionWord: qw, isQuestion: marks || (qw !== null && marks), clauses, dangling };
}

/**
 * Check one line. `meaning` is what the speaker meant; only its act is read, to know whether the line was supposed to ask something.
 * A rule that fires adds its id and a reason. Nothing is repaired and nothing is relabelled.
 */
export function checkGrammar(text: string, meaning?: { act: string }): GrammarVerdict {
  const f = grammarFeaturesOf(text);
  const rules: string[] = [], reasons: string[] = [];
  const bad = (r: string, why: string) => { rules.push(r); reasons.push(why); };

  // AGR-02..07: the explicit pronoun and the present verb beside it must agree
  if (f.subject && f.presentVerb) {
    const want = PRESENT_PREFIX[f.subject];
    const got = presentVerbOf(f.presentVerb);
    if (want && got && !want.includes(got)) bad('AGR-02..07', `"${f.subject}" takes a verb in ${want.join('/')}, the line has ${got}`);
    if (PLURAL.has(f.subject) && !/(وا|و)$/.test(f.presentVerb)) bad('AGR-06..07', `"${f.subject}" takes a plural verb, "${f.presentVerb}" has no plural ending`);
  }
  // NEG-01..05: one negation per clause, licensed by its own construction
  {
    // negation is counted inside a clause, not across the line: "مش عارف ليه ما وصلش" is two clauses, each negated once
    const clauses = text.split(/[،؛.؟!]|\s+(?=(?:و|ف|ثم|لكن|بس|عشان|علشان|لأن|ليه|إمتى|امتى|إزاي|ازاي|فين|مين|إيه|ايه)\s)/);
    for (const c of clauses) {
      const cw = c.split(/\s+/).filter(Boolean);
      const mish = cw.includes('مش');
      const circum = cw.some((x, i) => (x === 'ما' || x === 'م') && cw.slice(i + 1, i + 5).some((y) => /ش$/.test(y) && y.length >= 4 && !FUSED_NEGATION(y)));
      if (mish && circum) bad('NEG-03', 'two negations in one clause');
      // ما with no ش and a present-tense verb right after it: the ش was dropped. A past verb cannot be told from a noun without a
      // verb lexicon, so a dropped ش after a past verb is not caught (honest limit at the head of this file).
      for (let i = 0; i + 1 < cw.length; i++) {
        if ((cw[i] !== 'ما' && cw[i] !== 'م') || !presentVerbOf(cw[i + 1])) continue;
        const closed = cw.slice(i + 1, i + 5).some((y) => /ش$/.test(y) && y.length >= 4 && !FUSED_NEGATION(y));
        if (!closed) bad('NEG-01..02', `"${cw[i]}" opens a negation that "${cw[i + 1]}" never closes`);
      }
    }
  }
  // QST-01..09: a line meant to ask must carry a question word or a question mark. A question word with no mark is NOT a failure:
  // spoken Egyptian asks by intonation and the cleaned text carries no marks at all (measured: 604 corpus lines, 290 of them with a
  // street marker, would have been rejected by that rule alone).
  if (meaning && meaning.act === 'ask' && !/[؟?]/.test(text) && !f.questionWord) bad('QST-01..09', 'meant to ask, but carries no question word and no question mark');
  // SYN-10 / BND-04: a line may not stop on a word that needs something after it
  if (f.dangling) bad('BND-04', `ends on "${f.dangling}", which needs a complement`);
  // BND-01..03: independent clauses per line
  if (f.clauses > MAX_CLAUSES) bad('BND-01..03', `${f.clauses} independent clauses in one line`);
  return { pass: rules.length === 0, rules, reasons, features: f };
}

/** NB-043: one line's grammar failure inside a generated output. */
export interface GrammarLineFailure {
  /** 0-based line index in the output. */
  line: number;
  /** The rule ids the line breaks. */
  rules: string[];
  /** One short reason per broken rule. */
  reasons: string[];
}

export interface GrammarGateVerdict {
  ok: boolean;
  failures: GrammarLineFailure[];
}

/** NB-043: the grammar gate over a whole generated output. The
 *  intended act is derived from the line's own components: line
 *  1 carries 'ask:listenerState' exactly when it was MEANT to
 *  ask (the generator's question); lines 2-3 are never
 *  questions, so no meaning is passed for them and the QST rule
 *  cannot fire there. */
export function grammarGateVerdict(output: ConversationOutput): GrammarGateVerdict {
  const failures: GrammarLineFailure[] = [];
  output.lines.forEach((line, i) => {
    const meaning = i === 0 && line.components.includes('ask:listenerState') ? { act: 'ask' } : undefined;
    const v = checkGrammar(line.textAr, meaning);
    if (!v.pass) failures.push({ line: i, rules: v.rules, reasons: v.reasons });
  });
  return { ok: failures.length === 0, failures };
}

// ── NB-044 (E15): per-register pair judge ────────────────────────
// Source: NoorBrain Judge.ts (commits 7ac4c7b, 716a21f), READ.
// registerOf + the STREET set below are COPIED VERBATIM.
// ADAPTED scope (see the NB-044 suite header): the source judges
// a line by an LM trained on its register; OUR judge is the E5
// similarity battery, so the per-register rule lives there —
// each register is measured against ITS OWN pool, the
// cross-register number is INFO, and the caps apply within each
// register. The split uses the snapshot register
// (registerToListener), not this text classifier: our colloquial
// register is social, not lexical. REFUSED: splitting the NB-022
// template pair set by register (the pairs are register-neutral;
// a colloquial pair set would be nearly empty and the frame
// check would false-fail every colloquial line).

export type RegisterName = 'everyday' | 'formal';

/** The words that make a line everyday speech rather than formal, taken from the same set Gate.ts uses for its register check. */
const STREET = new Set('مش ده دي دا ايه إيه ازاي إزاي كده كدا عايز عاوز بقى بقا اللي اللى الي دلوقتي لسه فين ليه امتى بتاع اهو أهو خالص قوي اوي يلا خلاص برضه برده كمان مفيش فيه عشان علشان بس ماشي طيب يعني'.split(' '));

export function registerOf(text: string): RegisterName {
  const w = text.split(/\s+/).filter(Boolean);
  return w.some((x) => STREET.has(x)) ? 'everyday' : 'formal';
}

export function conversationQualityGate(
  output: ConversationOutput,
  speaker: SpeakerSnapshot,
  listener: SpeakerSnapshot,
  place: ModelConversationPlace,
  /** NB-022: the meaning verdict for this output, computed by the
   *  caller (the pair function, which holds the names input).
   *  Absent → the gate runs its six NB-013 checks only. */
  meaning?: MeaningGateVerdict,
  /** NB-023 (S8): the copy/relevance verdict for this output,
   *  computed by the caller (who owns the corpus filter and
   *  the topic lexicon). Absent → this family does not run,
   *  the same absence law as the meaning verdict. */
  copy?: CopyGateVerdict
): ConversationGateVerdict {
  const failures: string[] = [];
  // NB-022: the four meaning checks, additive, failures prefixed
  // 'meaning:' so the two kinds are never confused.
  if (meaning && !meaning.ok) failures.push(...meaning.failures);
  // NB-023: copy/relevance checks, additive, failures already
  // prefixed 'copy:' by their own verdict.
  if (copy && !copy.ok) failures.push(...copy.failures);
  // (iv) the stated topic matches the actual weights.
  const expected = expectedTopicKind(speaker);
  if (output.topicKind !== expected) {
    failures.push(`topic-mismatch:${output.topicKind}!=${expected}`);
  }
  // (i) every cited fact traces; the first citation is the topic's.
  if (output.citedFacts.length === 0) {
    failures.push('cite-missing');
  } else {
    if (topicKindOfCitedFact(output.citedFacts[0]) !== output.topicKind) {
      failures.push(`cite-topic-mismatch:${output.citedFacts[0]}`);
    }
    for (const key of output.citedFacts) {
      if (!citedFactTraces(key, speaker, listener)) failures.push(`cite-untraced:${key}`);
    }
  }
  // (iii) speakers and referenced things are really in the text.
  if (output.lines.length === 0) {
    failures.push('lines-empty');
  } else {
    if (output.lines[0].speakerId !== speaker.id) failures.push('speaker-first');
    const allowedStrings: string[] = [
      speaker.name,
      listener.name,
      place.placeLabelAr,
      ...(speaker.illnessNameAr ? [speaker.illnessNameAr] : []),
      ...(speaker.jobLabelAr ? [speaker.jobLabelAr] : []),
    ];
    for (const line of output.lines) {
      if (line.speakerId !== speaker.id && line.speakerId !== listener.id) {
        failures.push('speaker-stranger');
      }
      for (const comp of line.components) {
        if (comp.startsWith('placeRef:') && !line.textAr.includes(place.placeLabelAr)) {
          failures.push('place-missing');
        }
        if (comp === 'addr:listenerName' && !line.textAr.includes(listener.name)) {
          failures.push('name-missing');
        }
      }
      // (ii) no invented numbers.
      const runs = line.textAr.match(/[0-9]+|[٠-٩]+/g) ?? [];
      for (const run of runs) {
        if (!allowedStrings.some((s) => s.includes(run))) {
          failures.push(`number-invented:${run}`);
        }
      }
    }
  }
  return { ok: failures.length === 0, failures };
}

export interface GatedConversationCandidate {
  output: ConversationOutput;
  speaker: SpeakerSnapshot;
  listener: SpeakerSnapshot;
  /** NB-022: this candidate's meaning verdict (absent → the gate
   *  runs its six NB-013 checks only). */
  meaning?: MeaningGateVerdict;
}

export interface PickedConversation {
  output: ConversationOutput;
  speaker: SpeakerSnapshot;
  listener: SpeakerSnapshot;
  /** True when the first candidate failed and this is the redraw. */
  redrawn: boolean;
  /** The first candidate's gate failures (empty when it passed). */
  firstFailures: readonly string[];
}

/**
 * Redraw-or-silence: candidates are tried in order — the first
 * that passes the gate ships; at most ONE redraw is attempted; if
 * both fail, the result is null: SILENCE, never a softened lie.
 */
export function pickGatedConversation(
  candidates: readonly GatedConversationCandidate[],
  place: ModelConversationPlace
): PickedConversation | null {
  let firstFailures: readonly string[] = [];
  const tries = Math.min(2, candidates.length);
  for (let i = 0; i < tries; i++) {
    const c = candidates[i];
    const verdict = conversationQualityGate(c.output, c.speaker, c.listener, place, c.meaning);
    if (i === 0) firstFailures = verdict.failures;
    if (verdict.ok) {
      return {
        output: c.output,
        speaker: c.speaker,
        listener: c.listener,
        redrawn: i > 0,
        firstFailures,
      };
    }
  }
  return null;
}

/** NB-043: the grammar layer's result. `redrawn` = a re-draw
 *  shipped (the picked output failed grammar on line 1);
 *  `flagged` = the picked output failed grammar and shipped
 *  anyway — the layer NEVER hard-silences valid speech. */
export interface GrammarLayerResult {
  output: ConversationOutput;
  speaker: SpeakerSnapshot;
  listener: SpeakerSnapshot;
  redrawn: boolean;
  flagged: boolean;
  /** The grammar failures of the picked output (empty when it passed). */
  failures: readonly GrammarLineFailure[];
}

/** NB-043: how many fresh attempts the grammar layer tries
 *  before it ships the picked output flagged. Bounded: the
 *  attempt seed moves line-1 picks only, so four draws cover
 *  the variant space the layer can actually change. */
const GRAMMAR_MAX_REDRAWS = 4;

/** NB-043: the grammar layer — flag-for-redraw, never
 *  hard-silence. Runs AFTER pickGatedConversation (truth +
 *  meaning already passed). Only a LINE-1 failure is
 *  redraw-able: the attempt seed moves line-1 picks only
 *  (NB-028 — the illness/need/job variants and the wish), while
 *  lines 2-3 are a deterministic frame no redraw can change, so
 *  a line-2/3 failure ships flagged at once. A re-draw must pass
 *  novelty (the NB-028 fingerprint — never ship a stored
 *  opening), truth (NB-013) AND meaning (NB-022) again before
 *  it ships; when none passes, the picked output ships anyway,
 *  flagged, with its failures carried for the report. */
export function applyGrammarLayer(
  picked: PickedConversation,
  ctx: ConversationContext,
  place: ModelConversationPlace,
  training: ReadonlySet<string>,
  namesInput: MeaningGateInput,
): GrammarLayerResult {
  const verdict = grammarGateVerdict(picked.output);
  if (verdict.ok) {
    return { output: picked.output, speaker: picked.speaker, listener: picked.listener, redrawn: false, flagged: false, failures: [] };
  }
  const failures = verdict.failures;
  if (!failures.some((f) => f.line === 0)) {
    return { output: picked.output, speaker: picked.speaker, listener: picked.listener, redrawn: false, flagged: true, failures };
  }
  const baseAttempt = picked.output.length?.attempt ?? 0;
  for (let k = 1; k <= GRAMMAR_MAX_REDRAWS; k++) {
    const draw = repairConversationOutput(generateConversation(picked.speaker, picked.listener, ctx, baseAttempt + k));
    const opening = draw.lines[0];
    if (!opening || training.has(fingerprintLine(opening.textAr))) continue;
    // ConversationOutput.topicKind is typed string; the generator
    // only ever returns the seven GeneratorTopicKind values
    // (selectTopic's tiers), so the cast is exact, not a widening.
    const meaning = meaningGateVerdict(
      draw.lines.map((l) => l.textAr), draw.topicKind as GeneratorTopicKind, picked.speaker, place.placeLabelAr, namesInput,
    );
    if (!conversationQualityGate(draw, picked.speaker, picked.listener, place, meaning).ok) continue;
    if (!grammarGateVerdict(draw).ok) continue;
    return { output: draw, speaker: picked.speaker, listener: picked.listener, redrawn: true, flagged: false, failures };
  }
  return { output: picked.output, speaker: picked.speaker, listener: picked.listener, redrawn: false, flagged: true, failures };
}

/**
 * Generate ONE model conversation for a co-located pair: both
 * directions are generated from the pair's real snapshots and the
 * model's topic tiers choose who speaks first (ties keep the
 * lower-id citizen as speaker); the winner must pass the NB-013
 * quality gate — on failure the other direction is the redraw,
 * and if it also fails the pair is SILENT (null). The time of day
 * is a deterministic colour derived from the pair + month (a hash,
 * never an rng draw). Pure: no mutation, no rng, no Date.
 */
export function generateModelConversationForPair(
  a: Citizen,
  b: Citizen,
  place: ModelConversationPlace,
  shared: ModelConversationShared
): ModelPairConversation | null {
  const month = shared.totalMonths;
  const todSeed = hashSeedString(
    `convtime:${month}:${Math.min(a.id, b.id)}:${Math.max(a.id, b.id)}`
  );
  const ctx: ConversationContext = {
    placeLabelAr: place.placeLabelAr,
    placeKind: place.placeKind,
    timeOfDay: TIME_OF_DAY_ORDER[Math.abs(todSeed) % TIME_OF_DAY_ORDER.length],
    month,
  };
  const snapA = speakerSnapshotOf(a, b, shared);
  const snapB = speakerSnapshotOf(b, a, shared);
  // NB-028: the book is the training set — the fingerprints of
  // the OPENING line of every conversation the pair already had
  // (both citizens' logs; see redrawNovelConversation for why the
  // opening only). Empty in real play (the age-gate finding), so
  // the wrapper passes on attempt 0 live and changes nothing until
  // a book exists. A direction whose 20 openings are all stored is
  // OUT (null) before the gate ever sees it; the other direction
  // is the redraw.
  const training = new Set<string>();
  for (const c of [a, b]) {
    for (const rec of c.conversationLog ?? []) {
      if (rec.lines.length > 0) training.add(fingerprintLine(rec.lines[0].textAr));
    }
  }
  const outAB = redrawNovelConversation(snapA, snapB, ctx, training);
  const outBA = redrawNovelConversation(snapB, snapA, ctx, training);
  if (!outAB && !outBA) return null; // silence — every draw was a stored line
  // NB-022: each SURVIVING direction's meaning verdict, from the
  // live names input (the pair + place may be named; every other
  // citizen and place name is vocabulary). A meaning failure fails
  // the gate exactly like an NB-013 failure: redraw once, then
  // silence. Memory subjects are allowed names: both snapshots'
  // cited subjects (see meaningNamesInput). A direction the
  // novelty guard already silenced is not a candidate at all.
  const subjectTokens: string[] = [];
  for (const snap of [snapA, snapB]) {
    for (const m of snap.memories) {
      if (m.subjectName) for (const t of meaningTokens(m.subjectName)) subjectTokens.push(t);
    }
  }
  const namesInput = meaningNamesInput(shared, a, b, place, subjectTokens);
  // ConversationOutput.topicKind is typed string; the generator
  // only ever returns the seven GeneratorTopicKind values
  // (selectTopic's tiers), so the cast is exact, not a widening.
  const candidates: GatedConversationCandidate[] = [];
  if (outAB) {
    const meaningAB = meaningGateVerdict(
      outAB.lines.map((l) => l.textAr), outAB.topicKind as GeneratorTopicKind, snapA, place.placeLabelAr, namesInput
    );
    candidates.push({ output: outAB, speaker: snapA, listener: snapB, meaning: meaningAB });
  }
  if (outBA) {
    const meaningBA = meaningGateVerdict(
      outBA.lines.map((l) => l.textAr), outBA.topicKind as GeneratorTopicKind, snapB, place.placeLabelAr, namesInput
    );
    candidates.push({ output: outBA, speaker: snapB, listener: snapA, meaning: meaningBA });
  }
  const rankOf = (c: GatedConversationCandidate) =>
    TOPIC_TIER_RANK[c.output.topicKind] ?? TOPIC_TIER_RANK.smalltalk;
  candidates.sort((x, y) => rankOf(x) - rankOf(y));
  const picked = pickGatedConversation(candidates, place);
  if (!picked) return null; // silence — both directions failed the gate
  // NB-043: the grammar layer — flag-for-redraw, never
  // hard-silence. A re-drawn output is still a redraw for the
  // monthly accounting (it is not the first draw).
  const layered = applyGrammarLayer(picked, ctx, place, training, namesInput);
  const speakerIsA = layered.speaker.id === a.id;
  return {
    output: layered.output,
    speaker: speakerIsA ? a : b,
    listener: speakerIsA ? b : a,
    topic: modelTopicToRecordTopic(layered.output.topicKind),
    redrawn: picked.redrawn || layered.redrawn,
    register: layered.speaker.registerToListener ?? 'plain',
    grammarRedrawn: layered.redrawn,
    grammarFlagged: layered.flagged,
  };
}

export interface ModelConversationPair {
  a: Citizen;
  b: Citizen;
  place: ModelConversationPlace;
}

function placeForTheme(theme: ThemeId): ModelConversationPlace {
  return {
    placeThemeId: theme,
    placeLabelAr: STRINGS.themes[theme]?.name ?? theme,
    placeKind: theme,
  };
}

/**
 * The candidate pairs for a month — the seed generator's selection,
 * mirrored source-for-source (same crew groups by cube+slot, same
 * venue rings, same kin exclusion, same minimum age), in the seed's
 * content-hash order. Each pair carries its meeting place: the
 * shared job theme when the pair shares a job cube (the seed's
 * place rule), else the venue cube's theme.
 */
export function selectModelConversationPairs(
  citizens: readonly Citizen[],
  cubes: readonly Cube[],
  totalMonths: number
): ModelConversationPair[] {
  const ageOk = (c: Citizen) =>
    Math.floor(Math.max(0, totalMonths - c.birthMonth) / 12) >=
    CONVERSATION_MIN_AGE_YEARS;
  const pairMap = new Map<string, ModelConversationPair>();
  const addPair = (a: Citizen, b: Citizen, place: ModelConversationPlace) => {
    if (a.id === b.id || areKin(a, b)) return;
    if (!ageOk(a) || !ageOk(b)) return;
    const [x, y] = a.id < b.id ? [a, b] : [b, a];
    pairMap.set(pairKey(x.id, y.id), { a: x, b: y, place });
  };
  const crewGroups = new Map<string, Citizen[]>();
  const venueGroups = new Map<number, Citizen[]>();
  for (const c of citizens) {
    if (c.jobCubeId !== null && c.jobThemeId !== null) {
      const key = `${c.jobCubeId}:${c.jobSlot ?? 0}`;
      const group = crewGroups.get(key) ?? [];
      group.push(c);
      crewGroups.set(key, group);
    }
    if (c.preferredVenueCubeId !== null && c.preferredVenueCubeId !== undefined) {
      const group = venueGroups.get(c.preferredVenueCubeId) ?? [];
      group.push(c);
      venueGroups.set(c.preferredVenueCubeId, group);
    }
  }
  for (const group of crewGroups.values()) {
    const theme = group[0].jobThemeId;
    if (!theme) continue;
    const place = placeForTheme(theme);
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) addPair(group[i], group[j], place);
    }
  }
  const cubeById = new Map<number, Cube>();
  for (const c of cubes) cubeById.set(c.id, c);
  for (const [cubeId, group] of venueGroups) {
    const cube = cubeById.get(cubeId);
    const theme = cube ? (cube.themeId ?? cube.secondThemeId) : null;
    // The seed selects venue pairs regardless of the cube's theme
    // (its record just leaves placeThemeId null) — parity demands
    // the same selection here. A themeless cube (a stale venue
    // pointer) gets the truthful generic place: his usual spot,
    // which is all preferredVenueCubeId itself claims.
    const place: ModelConversationPlace = theme
      ? placeForTheme(theme)
      : { placeThemeId: null, placeLabelAr: 'مكانه المعتاد', placeKind: 'venue' };
    const sorted = [...group].sort((x, y) => x.id - y.id);
    for (let i = 0; i < sorted.length; i++) {
      addPair(sorted[i], sorted[(i + 1) % sorted.length], place);
      if (sorted.length > 2) addPair(sorted[i], sorted[(i + 2) % sorted.length], place);
    }
  }
  // The seed's place rule wins over the group origin: a pair that
  // shares a job cube met at work, wherever the pair was found.
  for (const pair of pairMap.values()) {
    if (
      pair.a.jobCubeId !== null &&
      pair.a.jobCubeId === pair.b.jobCubeId &&
      pair.a.jobThemeId
    ) {
      pair.place = placeForTheme(pair.a.jobThemeId);
    }
  }
  const pairs = [...pairMap.values()];
  pairs.sort((p, q) => {
    const hp = hashSeedString(`conv:${totalMonths}:${p.a.id}:${p.b.id}`);
    const hq = hashSeedString(`conv:${totalMonths}:${q.a.id}:${q.b.id}`);
    return hp - hq || p.a.id - q.a.id || p.b.id - q.b.id;
  });
  return pairs;
}

export interface ModelConversationInput extends ConversationGenInput {
  eternalRecord: DeceasedRecord[];
  /** The E4 world view, built by the caller from the pre-month
   *  state — consumed here (its month + population are reported on
   *  the result), never recomputed and never spoken. */
  world: ModelWorldSnapshot;
}

export interface ModelConversationResult extends ConversationGenResult {
  worldMonth: number;
  worldPopulation: number;
  /** NB-013 gate accounting for the month (all zeros on the
   *  calibration-off fallback path, where the gate never runs):
   *  checked = candidate outputs the gate evaluated; shipped =
   *  records written; redrawn = pairs shipped via the redraw;
   *  silenced = selected pairs whose both directions failed.
   *  NB-043: grammar = the grammar layer's accounting on the
   *  shipped pairs — checked = pairs the grammar gate ran on;
   *  redrawn = pairs shipped via a grammar re-draw; flagged =
   *  pairs shipped DESPITE a grammar failure (never silenced). */
  gateStats: {
    checked: number;
    shipped: number;
    redrawn: number;
    silenced: number;
    grammar: { checked: number; redrawn: number; flagged: number };
  };
}

/**
 * The monthly conversation book, model-generated (see the section
 * header for the laws). Mirrors the seed generator's flow after
 * selection: caps, one conversation per citizen, the ONE affinity
 * write path, the truth-rule delta rewrite, both books written.
 */
export function generateModelMonthlyConversations(
  input: ModelConversationInput
): ModelConversationResult {
  const worldPart = {
    worldMonth: input.world.month,
    worldPopulation: input.world.population,
  };
  const zeroGate = { checked: 0, shipped: 0, redrawn: 0, silenced: 0, grammar: { checked: 0, redrawn: 0, flagged: 0 } };
  if (!isLearningEnabled()) {
    // Calibration off: the model is silent — the seed generator,
    // byte-for-byte (the rng is forwarded untouched on this path).
    return { ...generateMonthlyConversations(input), ...worldPart, gateStats: zeroGate };
  }
  const { citizens, cubes, totalMonths } = input;
  const shared: ModelConversationShared = {
    citizens,
    cubes,
    totalMonths,
    eternalRecord: input.eternalRecord,
  };
  const pairs = selectModelConversationPairs(citizens, cubes, totalMonths);
  const byId = new Map<number, Citizen>();
  for (const c of citizens) byId.set(c.id, c);

  const spoken = new Set<number>();
  const records: ConversationRecord[] = [];
  const deltas = new Map<string, number>();
  const recordByParticipant = new Map<number, ConversationRecord[]>();
  const gateStats = { checked: 0, shipped: 0, redrawn: 0, silenced: 0, grammar: { checked: 0, redrawn: 0, flagged: 0 } };

  for (const pair of pairs) {
    if (records.length >= MAX_CONVERSATIONS_PER_MONTH) break;
    if (spoken.has(pair.a.id) || spoken.has(pair.b.id)) continue;
    const gen = generateModelConversationForPair(pair.a, pair.b, pair.place, shared);
    if (!gen) {
      // NB-013 silence: both directions failed the quality gate —
      // the pair writes no record and neither citizen is marked
      // spoken (they never conversed); a later pair may still ship.
      gateStats.silenced++;
      gateStats.checked += 2;
      continue;
    }
    gateStats.checked += gen.redrawn ? 2 : 1;
    if (gen.redrawn) gateStats.redrawn++;
    // NB-043: the grammar layer ran on this pair's picked output.
    gateStats.grammar.checked++;
    if (gen.grammarRedrawn) gateStats.grammar.redrawn++;
    if (gen.grammarFlagged) gateStats.grammar.flagged++;
    const delta = conversationDelta(gen.topic, pair.a, pair.b, gen.listener);
    const record: ConversationRecord = {
      id: `conv-${totalMonths}-${Math.min(pair.a.id, pair.b.id)}-${Math.max(pair.a.id, pair.b.id)}`,
      month: totalMonths,
      participantIds: [pair.a.id, pair.b.id],
      topic: gen.topic,
      lines: gen.output.lines.map((l) => ({
        speakerId: l.speakerId,
        textAr: l.textAr,
      })),
      affinityDelta: delta,
      placeThemeId: pair.place.placeThemeId,
    };
    records.push(record);
    spoken.add(pair.a.id);
    spoken.add(pair.b.id);
    deltas.set(pairKey(pair.a.id, pair.b.id), delta);
    for (const p of [pair.a, pair.b]) {
      const arr = recordByParticipant.get(p.id) ?? [];
      arr.push(record);
      recordByParticipant.set(p.id, arr);
    }
  }

  if (records.length === 0) return { citizens, conversations: [], ...worldPart, gateStats };

  // The seed's truth rule, verbatim in spirit: a record claims only
  // the movement the bond actually kept — rewrite each delta to
  // (stored after - stored before) BEFORE the books are written.
  const beforeScores = new Map<string, number>();
  for (const record of records) {
    const [x, y] = record.participantIds;
    const holderCitizen = byId.get(x);
    beforeScores.set(
      record.id,
      holderCitizen ? affinityScoreBetween(holderCitizen, y) : 0
    );
  }
  let next = applyAffinityDeltas(citizens, deltas);
  const nextById = new Map<number, Citizen>();
  for (const c of next) nextById.set(c.id, c);
  for (const record of records) {
    const [x, y] = record.participantIds;
    const after = nextById.get(x);
    const applied = after ? affinityScoreBetween(after, y) : 0;
    record.affinityDelta = applied - (beforeScores.get(record.id) ?? 0);
  }
  next = next.map((c) => {
    const mine = recordByParticipant.get(c.id);
    if (!mine) return c;
    const log = [...(c.conversationLog ?? []), ...mine];
    return {
      ...c,
      conversationLog:
        log.length > MAX_CONVERSATION_LOG
          ? log.slice(log.length - MAX_CONVERSATION_LOG)
          : log,
    };
  });
  gateStats.shipped = records.length;
  // NB-019 (E6): every shipped conversation is a 'talk' contact
  // for its pair — both sides gain closeness from the meeting.
  // (Flag-ON path only; the calibration-off fallback returns above.)
  const withTalk = applyClosenessContacts(
    next,
    records.map((r) => ({ aId: r.participantIds[0], bId: r.participantIds[1], contact: 'talk' as const }))
  );
  return { citizens: withTalk, conversations: records, ...worldPart, gateStats };
}
