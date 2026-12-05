// ── Shared snapshot contracts (sandbox/ai-local-model) ─────────────
// The interfaces the whole crew builds against. A snapshot is a
// READ-ONLY, plain-data view of a citizen's real state at one
// moment. The simulation environment produces them; the decision
// engine and the conversation generator consume them. Nobody
// invents state that is not in the snapshot — that is the
// structural root of the «لا ذاكرة، لا ادعاء» law (mission 8):
// a generator that can only read a snapshot cannot cite an event
// the citizen never lived.

import type { CitizenTraitAxis, CitizenTraits } from '../types';

/** Trait steps per axis, -2..+2 (personality.ts AXIS_STEPS order:
 *  +2 is the positive pole). Derived from CitizenTraits by the
 *  adapter; the engine never reads trait NAMES, only steps. */
export type TraitSteps = Record<CitizenTraitAxis, number>;

/** NB-034 (E9): the speech stance — the situation as this
 *  speaker's dispositions make it, all 0..1. Built by the adapter
 *  (modelWiring.speakerSnapshotOf) from the base stance and the
 *  NB-032 dispositions; closeness and rank pass through untouched
 *  so the NB-019/NB-027 length and register rules stay valid. */
export interface SpeechStance {
  /** how pressed he is to speak now (scaled haste) */
  urgency: number;
  /** how afraid he is of this listener */
  fear: number;
  /** how much he wants (scaled want) */
  need: number;
  /** closeness to the listener (pass-through) */
  closeness: number;
  /** his own standing (pass-through) */
  rank: number;
}

/** NB-032 (E8): six seeded dispositions, all 0..1 — how a citizen
 *  is made, derived from his five traits plus a seeded personal
 *  residual (adapters.dispositionsOf). A disposition measures
 *  stance; it never replaces a decision. */
export interface Dispositions {
  /** how afraid he gets, 0..1 */
  fear: number;
  /** how much a gain pulls him, 0..1 */
  greed: number;
  /** how firmly he holds to the people and promises he has taken on, 0..1 */
  loyalty: number;
  /** how much being above others matters to him, 0..1 */
  pride: number;
  /** how much he will wait for a later, larger thing, 0..1 */
  patience: number;
  /** how fast he goes from calm to hot, 0..1 */
  anger: number;
}

/** Everything needed to instantiate one citizen's model (mission 3:
 *  one definition, per-citizen instances). */
export interface CitizenSeedInput {
  citizenId: number;
  traits: CitizenTraits;
  /** attrs.intelligence, 0–100 bell (citizens.ts rollBellStat). */
  intelligence: number;
  birthMonth: number;
  /** D3: the parents' learned priors at this citizen's birth. */
  motherPriors?: Readonly<Record<string, { weight: number; evidence: number }>>;
  fatherPriors?: Readonly<Record<string, { weight: number; evidence: number }>>;
  /** D4 culture bias per context key at birth (derived from the
   *  kingdom culture vector by the distribution layer). */
  cultureBias?: Readonly<Record<string, number>>;
}

/** One candidate action in a decision (mission 6, B12: a decision
 *  is a choice among alternatives, each scored from real state).
 *  Every component is an integer in [-100, 100]. `trait` is the
 *  trait affinity — READ-ONLY forever: learning never writes it. */
export interface CandidateInput {
  /** Also the D1 prior context key, e.g. 'venue:3' / 'job:baker'. */
  contextKey: string;
  need: number;
  trait: number;
  mood: number;
  memory: number;
  relationship: number;
  goal: number;
  /** Live labor-market signal for this candidate's category
   *  (Cycle 8, B49 — m4 wage pressure): read from the world view
   *  AT decision time, in outcome units, never from memory.
   *  Absent = this decision carries no wage dimension (Cycle-5
   *  behaviour bit-for-bit). A base component like `need` — world
   *  truth, not a learned conviction, so it sits outside the Q2
   *  umbrella. Only craft (trade) candidates ever carry it. */
  wage?: number;
}

// ── Conversation generation (mission 8) ────────────────────────────

/** A memory the speaker actually carries — the ONLY events a
 *  generated line may ever refer to. */
export interface SpeakerMemoryView {
  kind: string;
  month: number;
  /** Mood weight of the event (decisions.ts MOOD_MEMORY_WEIGHTS). */
  valence: number;
  subjectName?: string;
  placeKey?: string;
}

/** A plain-data view of one citizen for conversation generation.
 *  Built by the sim environment (sandbox) or, at Chain-5 link time,
 *  from a live Citizen. The generator reads NOTHING else. */
export interface SpeakerSnapshot {
  id: number;
  name: string;
  gender: 'm' | 'f';
  traitSteps: TraitSteps;
  /** -100..100 (decisions.ts computeCitizenMood scale). */
  mood: number;
  /** Current needs, most urgent first: key + level 0..100. */
  needs: readonly { key: string; level: number }[];
  memories: readonly SpeakerMemoryView[];
  /** The speaker's strongest learned priors (D1), any order. */
  priors: readonly { contextKey: string; weight: number; evidence: number }[];
  /** Named opinions (D6) the speaker holds, with scores. */
  opinions: readonly { personName: string; score: number }[];
  /** D6/affinity warmth toward the listener, -100..100. */
  affinityToListener: number;
  /** NB-019 (E6): closeness to the listener, 0..1 — his own axis,
   *  never derived from affinity. Present when the snapshot was
   *  built by the Chain-5 adapter; absent in the model's own
   *  hand-built snapshots (legacy behaviour then). */
  closenessToListener?: number;
  /** NB-019: politeness distance to the listener, 1 - closeness.
   *  When present, the generator reads its politeness band from
   *  this, not from affinity. */
  distanceToListener?: number;
  /** NB-019: the speech register toward the listener — everyday
   *  speech for a close listener of no higher rank, plain formal
   *  otherwise (the king / high-rank always formal). */
  registerToListener?: 'colloquial' | 'plain' | 'formal';
  /** NB-034 (E9): the speech stance as his dispositions make it
   *  (scaled urgency/fear/need; closeness and rank pass through).
   *  Present when the snapshot was built by the Chain-5 adapter;
   *  absent in the model's own hand-built snapshots (the urgency
   *  then falls back to the needs derivation, as before). */
  speechStance?: SpeechStance;
  /** NB-042 (E13): the speaker's deference to the player-king,
   *  0..1 — how much respect he actually gives the king (1 when
   *  the king is doing well and the man holds no grudge, falling
   *  with a grudge and with boldness). A property of the SPEAKER,
   *  not of the pair: it moves what he dares to say about the
   *  king (the complaint threshold) and, when the listener IS
   *  the king, his fear and his length. Present when the snapshot
   *  was built by the Chain-5 adapter; absent in hand-built
   *  snapshots (the thresholds then keep their legacy values). */
  deferenceToKing?: number;
  /** NB-042 (E13): true when the listener is the player-king
   *  (id 0), false for a citizen listener. The generator reads
   *  it for the king-only length factor; absent in hand-built
   *  snapshots (treated as false). */
  listenerIsPlayer?: boolean;
  /** NB-036 (E10): the memory he likes to bring up WITH THIS
   *  listener — the adapter's party-filtered, heaviest-first
   *  selection over his memories (never a memory about an absent
   *  third person). selectTopic's memory tier reads it when
   *  present; absent in hand-built snapshots (most-recent then). */
  preferredMemory?: SpeakerMemoryView;
  /** A real named illness, or null. Never invented. */
  illnessNameAr: string | null;
  /** The speaker's real job theme label, or null when jobless. */
  jobLabelAr: string | null;
  wealth: number;
  /** The speaker's opinion of the king, -100..100. */
  opinionOfKing: number;
}

export interface ConversationContext {
  placeLabelAr: string;
  placeKind: string;
  timeOfDay: 'morning' | 'noon' | 'evening' | 'night';
  month: number;
}

export interface GeneratedLine {
  speakerId: number;
  textAr: string;
  /** Component kinds in assembly order — the structure signature
   *  the similarity metric reads. */
  components: readonly string[];
}

export interface ConversationOutput {
  lines: readonly GeneratedLine[];
  topicKind: string;
  /** The fact keys this conversation actually cited — the audit
   *  trail of the «لا ذاكرة، لا ادعاء» law. Every key must trace
   *  to a field of the input snapshots. */
  citedFacts: readonly string[];
  /** Whole-conversation structure signature (component kinds of
   *  all lines, joined). */
  structureSignature: string;
  /** NB-027 (E7): the generator's own length accounting — the word
   *  target the chat budget was measured against (null for a
   *  legacy snapshot without closeness, i.e. no budget), the total
   *  words shipped, and how many of them are explanation vs chat.
   *  Gates ignore this field; it exists so the length law is
   *  testable on the output itself. */
  length?: {
    target: number | null;
    words: number;
    explanationWords: number;
    chatWords: number;
    /** NB-028 (E7b): the redraw attempt that shipped this output
     *  (0 = the first draw). Set by generateConversation. */
    attempt?: number;
  };
}
