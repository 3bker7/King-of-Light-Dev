// ── Compositional conversation generation (mission 8) ─────────────
// Sentences are ASSEMBLED from grammatical components (greeting
// forms, gender-agreed predicate adjectives, topic clauses, feeling
// clauses, closings) chosen by deterministic rules over the two
// snapshots and the context. There are NO ready-made sentence
// templates and NO randomness of any kind: the same speaker +
// listener + context always yields byte-identical output, forever.
// Variation comes ONLY from state variation (trait steps, mood,
// affinity, needs, memories, priors, opinions, names, ids).
//
// «لا ذاكرة، لا ادعاء» by construction: topic selection iterates
// ONLY facts present in the speaker snapshot, every fact a line
// uses is appended to citedFacts, and a fact that is absent cannot
// be cited because no code path ever reaches for it.
//
// TOPIC RULE TABLE (first matching tier wins; inside a tier the
// strongest candidate wins, ties broken by fact-key string order):
//   1. illness        speaker.illnessNameAr !== null
//   2. memory         newest memory with |valence| >= 15
//                     (max month, then max |valence|, then kind a→z)
//   3. need           need with level >= 70 (max level, then key a→z)
//   4. prior          prior with |weight| >= 40 and evidence >= 4
//                     (max |weight|, then contextKey a→z)
//   5. king opinion   |opinionOfKing| >= 40
//   6. job            speaker.jobLabelAr !== null
//   7. smalltalk      always available; coloured by affinity only
//
// ASSEMBLY (component kinds are recorded per line, in order):
//   line 1 (speaker): greeting(timeOfDay × warmth band of
//     affinityToListener × sociability step) [+ address by name]
//     [+ place reference] + topic clause (gender-agreed verbs and
//     adjectives) [+ feeling clause from mood band]
//     [+ question to listener when sociability >= 1]
//   line 2 (listener): acknowledgement (listener affinity band)
//     + agreement colour (shares-the-concern check against the
//     LISTENER's own needs / memories / priors / king opinion)
//     [+ listener feeling clause when |listener mood| >= 40]
//   line 3 (speaker, optional): present iff at least one closing
//     driver fires — piety >= 1 (religious closing), honesty >= 1
//     (directness), generosity >= 1 with an urgent listener need
//     (offer of help), ambition >= 1 on a job topic (goal framing),
//     |mood| >= 50 (emotional farewell), sociability >= 1 (warm
//     farewell), affinity >= 40 (affectionate farewell).

import type {
  ConversationContext,
  ConversationOutput,
  GeneratedLine,
  SpeakerMemoryView,
  SpeakerSnapshot,
} from './snapshots';

// ── Deterministic helpers (pure arithmetic on snapshot data) ──────

/** Sum of char codes — a stable, tiny hash of a fact key. */
function keySum(key: string): number {
  let s = 0;
  for (let i = 0; i < key.length; i++) s += key.charCodeAt(i);
  return s;
}

/** Pick a variant by a seed derived ONLY from snapshot/context data. */
function pick<T>(variants: readonly T[], seed: number): T {
  const n = variants.length;
  return variants[((seed % n) + n) % n];
}

/** NB-019 (E6): the politeness band from closeness-distance.
 *  Authored thresholds (declared): distance reads the FORMALITY
 *  of address, not hostility — a stranger is distant, not an
 *  enemy. 'cold' (nameless — the generator drops the address)
 *  requires BOTH great distance AND a hostile bond (affinity
 *  < 0); a merely distant stranger is 'cool' (named, reserved).
 *  An old friend (distance < 0.2) is greeted like family. The
 *  distance reading replaces the trust reading wherever the
 *  snapshot carries it.
 *  CORRECTION (E6b, battery evidence): the first version read
 *  distance >= 0.8 as 'cold' outright, so every stranger was
 *  greeted namelessly — and two different strangers with the
 *  same facts then produced byte-identical conversation text
 *  (the battery's cross-pair duplicate check caught 2). A
 *  stranger is not an enemy; 'cold' keeps its legacy meaning
 *  (hostility — the legacy law also gated it at affinity < 0). */
function bandFromDistance(distance: number, affinity: number): 'cold' | 'cool' | 'neutral' | 'warm' | 'close' {
  if (distance >= 0.8) return affinity < 0 ? 'cold' : 'cool';
  if (distance >= 0.6) return 'cool';
  if (distance >= 0.4) return 'neutral';
  if (distance >= 0.2) return 'warm';
  return 'close';
}

/** The politeness band for this speaker toward this listener.
 *  NB-019: when the snapshot carries a closeness distance (the
 *  Chain-5 adapter always supplies it), politeness reads from
 *  closeness, not from trust; hand-built snapshots without it keep
 *  the legacy trust reading. */
function politenessBand(sp: SpeakerSnapshot): 'cold' | 'cool' | 'neutral' | 'warm' | 'close' {
  return sp.distanceToListener !== undefined
    ? bandFromDistance(sp.distanceToListener, sp.affinityToListener)
    : warmthBand(sp.affinityToListener);
}

function warmthBand(affinity: number): 'cold' | 'cool' | 'neutral' | 'warm' | 'close' {
  if (affinity <= -60) return 'cold';
  if (affinity <= -20) return 'cool';
  if (affinity < 20) return 'neutral';
  if (affinity < 60) return 'warm';
  return 'close';
}

function moodBand(mood: number): 'deepLow' | 'low' | 'flat' | 'high' | 'deepHigh' {
  if (mood <= -60) return 'deepLow';
  if (mood <= -25) return 'low';
  if (mood < 25) return 'flat';
  if (mood < 60) return 'high';
  return 'deepHigh';
}

/** Gender-agreed predicate adjective: [masculine, feminine]. */
function adj(pair: readonly [string, string], gender: 'm' | 'f'): string {
  return gender === 'm' ? pair[0] : pair[1];
}

// ── Component lexicon (fragments, never whole canned sentences) ───

const TIME_GREETING: Record<ConversationContext['timeOfDay'], string> = {
  morning: 'صباح الخير',
  noon: 'طاب يومك',
  evening: 'مساء الخير',
  night: 'مساء النور',
};

const WARMTH_SUFFIX: Record<string, string> = {
  cold: '',
  cool: '',
  neutral: '',
  warm: '، سررت بلقائك',
  close: '، كم سررت بلقائك',
};

const SOC_WISH: readonly string[] = [
  'عساك بخير',
  'أرجو أنك في أحسن حال',
  'كيف مرّ يومك',
];

/** NB-022 (E6b): exported for the meaning gate's topic lexicon
 *  (the gate reads the same label the clause cites). */
export const NEED_LABEL: Record<string, string> = {
  food: 'الطعام',
  housing: 'السكن',
  shelter: 'السكن',
  work: 'العمل',
  health: 'الصحة',
  family: 'الأسرة',
  rest: 'الراحة',
  leisure: 'الترفيه',
  prayer: 'العبادة',
  money: 'المال',
  clothing: 'الكسوة',
  water: 'الماء',
  safety: 'الأمان',
};

/** NB-022 (E6b): exported for the meaning gate's topic lexicon. */
export const PRIOR_SUBJECT_LABEL: Record<string, string> = {
  baker: 'الخبّاز',
  farmer: 'الفلاح',
  market: 'السوق',
  mosque: 'المسجد',
  well: 'البئر',
  farm: 'المزرعة',
};

// Feeling adjectives by mood band: [masculine, feminine].
/** NB-022 (E6b): exported for the meaning gate's exclusion set. */
export const MOOD_ADJ: Record<string, readonly [string, string]> = {
  deepLow: ['منهك', 'منهكة'],
  low: ['متعب', 'متعبة'],
  high: ['نشيط', 'نشيطة'],
  deepHigh: ['مبتهج', 'مبتهجة'],
};

// ── Topic selection (present facts only — see rule table above) ───

type Topic =
  | { kind: 'illness'; factKey: 'illness' }
  | { kind: 'memory'; factKey: string; memory: SpeakerMemoryView }
  | { kind: 'need'; factKey: string; needKey: string; level: number }
  | { kind: 'prior'; factKey: string; contextKey: string; weight: number }
  | { kind: 'king'; factKey: 'opinion:king' }
  | { kind: 'job'; factKey: 'job' }
  | { kind: 'smalltalk'; factKey: 'affinity' };

/** The generator's topic kinds (selectTopic's tiers) — distinct
 *  from the record's ConversationTopicKind (types.ts), which
 *  holds the seed generator's kinds plus the model's personal
 *  ones. NB-022 (E6b): the meaning gate reads THIS kind. */
export type GeneratorTopicKind = Topic['kind'];

/** NB-048 (E16): the decision layer's own type — a D2 decision
 *  action (a DecisionRecord action / context key), BRANDED so it
 *  can never be assigned where a dialogue topic is expected
 *  without going through decisionActionToTopic below. The
 *  decision vocabulary and the dialogue vocabulary are separate
 *  types with an explicit map between them — the source's law
 *  (NoorBrain Self.ts SelfAct + toDialogueAct, commit 0014550):
 *  a decision pretending to be a game act is a quiet lie that
 *  surfaces later as a character pleading when asked to present
 *  something. */
export type DecisionAction = string & { readonly __decisionAction: unique symbol };

/** NB-048 (E16): what a decision action becomes in dialogue —
 *  either the topic that speaks about it, or a NAMED GAP (never
 *  a silent cast, never an invented topic). */
export type DecisionToDialogue =
  | { topic: 'prior'; contextKey: string }
  | { gap: string };

/** NB-048 (E16): the D2/E5 boundary map. A decision action the
 *  citizen actually learned from (a prior exists for it) maps to
 *  the 'prior' topic; a decision action with no learned prior has
 *  NO dialogue counterpart — the gap names the action, so the
 *  absence is visible, not silent. The other topic kinds
 *  (illness/memory/need/king/job/smalltalk) are STATE readings,
 *  not decisions, and are outside this map. */
export function decisionActionToTopic(
  action: DecisionAction,
  priors: readonly { contextKey: string }[],
): DecisionToDialogue {
  const found = priors.some((p) => p.contextKey === action);
  if (!found) return { gap: `unlearned decision — no prior for '${action}', so no dialogue counterpart` };
  return { topic: 'prior', contextKey: action };
}

function selectTopic(sp: SpeakerSnapshot): Topic {
  if (sp.illnessNameAr !== null) return { kind: 'illness', factKey: 'illness' };

  // NB-036 (E10): when the adapter carried the preferred memory
  // for THIS listener (party-filtered, heaviest-first — never a
  // memory about an absent third person), it speaks. Hand-built
  // snapshots without one keep the legacy most-recent sort.
  if (sp.preferredMemory !== undefined) {
    const m = sp.preferredMemory;
    return { kind: 'memory', factKey: `memory:${m.kind}`, memory: m };
  }
  const strongMem = sp.memories.filter((m) => Math.abs(m.valence) >= 15);
  if (strongMem.length > 0) {
    const sorted = [...strongMem].sort(
      (a, b) =>
        b.month - a.month ||
        Math.abs(b.valence) - Math.abs(a.valence) ||
        (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : 0),
    );
    const m = sorted[0];
    return { kind: 'memory', factKey: `memory:${m.kind}`, memory: m };
  }

  const urgent = sp.needs.filter((n) => n.level >= 70);
  if (urgent.length > 0) {
    const sorted = [...urgent].sort(
      (a, b) => b.level - a.level || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0),
    );
    const n = sorted[0];
    return { kind: 'need', factKey: `need:${n.key}`, needKey: n.key, level: n.level };
  }

  const strongPriors = sp.priors.filter((p) => Math.abs(p.weight) >= 40 && p.evidence >= 4);
  if (strongPriors.length > 0) {
    const sorted = [...strongPriors].sort(
      (a, b) =>
        Math.abs(b.weight) - Math.abs(a.weight) ||
        (a.contextKey < b.contextKey ? -1 : a.contextKey > b.contextKey ? 1 : 0),
    );
    const p = sorted[0];
    // NB-048 (E16): the decision crosses into dialogue ONLY
    // through the boundary map. A strong prior IS learned, so
    // the map always finds it here — the gap branch is the law
    // itself (an unlearned decision can never be spoken as a
    // 'prior' topic), and the tier falls through to the next
    // tier instead of speaking about it.
    const mapped = decisionActionToTopic(p.contextKey as DecisionAction, sp.priors);
    if ('topic' in mapped) return { kind: 'prior', factKey: `prior:${p.contextKey}`, contextKey: p.contextKey, weight: p.weight };
  }

  // NB-042 (E13): the complaint threshold falls with deference.
  // Praise still needs the full +40; blame triggers at -40 x
  // deference — a man who has lost respect for the king
  // complains about him sooner. A snapshot without deference
  // keeps the legacy -40 (hand-built snapshots). Contempt never
  // manufactures praise.
  if (sp.opinionOfKing >= 40) return { kind: 'king', factKey: 'opinion:king' };
  if (sp.opinionOfKing <= -40 * (sp.deferenceToKing ?? 1)) return { kind: 'king', factKey: 'opinion:king' };
  if (sp.jobLabelAr !== null) return { kind: 'job', factKey: 'job' };
  return { kind: 'smalltalk', factKey: 'affinity' };
}

// ── Topic clauses (built from the cited fact + gender + bands) ────

function memoryClause(sp: SpeakerSnapshot, m: SpeakerMemoryView): { text: string; kindTag: string } {
  const g = sp.gender;
  const pos = m.valence >= 0;
  const feel = pos ? adj(['سعيد', 'سعيدة'], g) : adj(['حزين', 'حزينة'], g);
  const base: Record<string, string> = {
    job_gained: `وجدتُ عملًا جديدًا وأنا ${feel} بذلك`,
    job_lost: `فقدتُ عملي وأنا ${feel} لذلك`,
    married: `تزوّجتُ حديثًا وأنا ${feel} بذلك`,
    child_born: `رُزقتُ بمولود وأنا ${feel} به`,
    got_housing: `حصلتُ على سكن وأنا ${feel} بذلك`,
    prayer_attended: `حضرتُ الصلاة في الجماعة وأنا ${feel} بذلك`,
    death_in_family: `فقدنا عزيزًا من الأسرة وأنا ${feel} لذلك`,
    land_bought: `اشتريتُ قطعة أرض وأنا ${feel} بذلك`,
    land_denied: `رُفض طلبي في الأرض وأنا ${feel} لذلك`,
    fell_ill: `أصابني المرض قبل مدة وأنا ${feel} لذلك`,
    recovered: `تعافيتُ من مرضي وأنا ${feel} بذلك`,
  };
  const text = base[m.kind] ?? `مررتُ بحدث لا أنساه وأنا ${feel} به`;
  const withSubject =
    m.subjectName !== undefined ? `${text}، وكان لـ${m.subjectName} أثرٌ فيه` : text;
  return { text: withSubject, kindTag: `topic:memory:${m.kind}:${pos ? 'pos' : 'neg'}` };
}

function topicClause(
  sp: SpeakerSnapshot,
  topic: Topic,
  ctx: ConversationContext,
  attempt = 0,
): { text: string; kindTag: string } {
  const g = sp.gender;
  switch (topic.kind) {
    case 'illness': {
      const sick = adj(['مريض', 'مريضة'], g);
      const variants = [
        `أعاني من ${sp.illnessNameAr} وأنا ${sick} هذه الأيام`,
        `يشغلني ${sp.illnessNameAr} فأنا ${sick} منذ مدة`,
      ];
      return { text: pick(variants, sp.id + keySum(sp.illnessNameAr ?? '') + attempt), kindTag: 'topic:illness' };
    }
    case 'memory':
      return memoryClause(sp, topic.memory);
    case 'need': {
      const label = NEED_LABEL[topic.needKey];
      const desperate = topic.level >= 85;
      const tired = adj(['مُجهد', 'مُجهدة'], g);
      const worried = adj(['قلق', 'قلقة'], g);
      const variants = label
        ? desperate
          ? [
              `ضاق بي الأمر في ${label} حتى أنني ${worried}`,
              `${label} صار همّي الأكبر وأنا ${tired} من التفكير فيه`,
            ]
          : [
              `أحتاج إلى ${label} بشدة هذه الأيام وأنا ${worried}`,
              `يشغلني أمر ${label} وأنا ${tired} من قلّته`,
            ]
        : desperate
          ? [`ثمة حاجة تلحّ عليّ بشدة وأنا ${worried}`]
          : [`ثمة حاجة تلحّ عليّ وأنا ${tired} بسببها`];
      return {
        text: pick(variants, sp.id + keySum(topic.needKey) + attempt),
        kindTag: `topic:need:${topic.needKey}:${desperate ? 'desperate' : 'urgent'}`,
      };
    }
    case 'prior': {
      const parts = topic.contextKey.split(':');
      const subject = PRIOR_SUBJECT_LABEL[parts[parts.length - 1]];
      const trusting = adj(['مقتنع', 'مقتنعة'], g);
      const wary = adj(['حذر', 'حذرة'], g);
      const text =
        topic.weight >= 0
          ? subject
            ? `تعلّمتُ بالتجربة أن الثقة في ${subject} في محلها، وأنا ${trusting} بذلك`
            : `تعلّمتُ بالتجربة أن بعض الطرق تستحق الثقة، وأنا ${trusting} بذلك`
          : subject
            ? `تعلّمتُ بالتجربة أن أكون ${wary} في التعامل مع ${subject}`
            : `تعلّمتُ بالتجربة أن الحذر واجب، وأنا ${wary} في خطواتي`;
      return { text, kindTag: `topic:prior:${topic.contextKey}:${topic.weight >= 0 ? 'pos' : 'neg'}` };
    }
    case 'king': {
      const praise = sp.opinionOfKing >= 40;
      const blunt = sp.traitSteps.honesty >= 1;
      const content = adj(['راضٍ', 'راضية'], g);
      const text = praise
        ? blunt
          ? `أقولها صراحة: الملك يدير الأمور بحكمة وأنا ${content} عن حالنا`
          : 'أرى أن الملك يدير الأمور بحكمة، والحال يتحسّن'
        : blunt
          ? 'أقولها صراحة: حالنا مع الملك لا يسرّني، والأمور تثقل علينا'
          : 'بينك وبيني، أرى أن الأمور في عهد الملك تثقل علينا';
      return { text, kindTag: `topic:king:${praise ? 'praise' : 'blame'}:${blunt ? 'blunt' : 'soft'}` };
    }
    case 'job': {
      const proud = adj(['فخور', 'فخورة'], g);
      const busy = adj(['مشغول', 'مشغولة'], g);
      const variants = [
        `أعمل ${sp.jobLabelAr} وأنا ${busy} هذه الأيام`,
        `عملي ${sp.jobLabelAr} يأخذ وقتي وأنا ${proud} به`,
      ];
      return { text: pick(variants, sp.id + keySum(sp.jobLabelAr ?? '') + attempt), kindTag: 'topic:job' };
    }
    case 'smalltalk': {
      const band = politenessBand(sp);
      const text =
        band === 'close' || band === 'warm'
          ? `طاب لي اللقاء هنا في ${ctx.placeLabelAr}`
          : band === 'cold' || band === 'cool'
            ? `مررتُ من هنا في ${ctx.placeLabelAr}`
            : `أقضي بعض الوقت هنا في ${ctx.placeLabelAr}`;
      return { text, kindTag: `topic:smalltalk:${band}` };
    }
  }
}

// ── Listener agreement colour: does the listener share it? ────────

function listenerShares(li: SpeakerSnapshot, topic: Topic): boolean {
  switch (topic.kind) {
    case 'illness':
      return li.illnessNameAr !== null || li.memories.some((m) => m.kind === 'fell_ill' || m.kind === 'recovered');
    case 'memory':
      return li.memories.some((m) => m.kind === topic.memory.kind);
    case 'need':
      return li.needs.some((n) => n.key === topic.needKey && n.level >= 50);
    case 'prior':
      return li.priors.some((p) => p.contextKey === topic.contextKey);
    case 'king':
      return false; // king agreement is coloured separately in line 2
    case 'job':
      return li.jobLabelAr !== null;
    case 'smalltalk':
      return false;
  }
}

// ── NB-027 (E7): closeness lengthens speech ───────────────────────
// Source: NoorBrain Generator.ts targetLength (commit a0c9aee),
// READ. COPIED formula, ADAPTED base + wiring: the source
// samples one-line utterances from an n-gram LM (LENGTH_BASE
// 4.2, their 4.05-word mean); our generator assembles
// multi-line template conversations, so the base is OUR
// measured mean (see below) and the formula's factors are
// copied verbatim — urgency 0.82 (tightened from 0.75),
// closeness 0.6, the 0.7 haste-takes-most-of-it term.

/** NB-027: the mean words of the 27-conversation battery corpus
 *  (2026-12-05: mean 26.59, min 16, max 47, median 18) — the
 *  analogue of their LENGTH_BASE (their sample's 4.05-word mean). */
export const CONVERSATION_LENGTH_BASE = 26.6;

/** NB-027: the word target for this speaker's conversation.
 *  Copied formula: BASE · (1 − 0.82·urgency) ·
 *  (1 + 0.6·closeness·(1 − 0.7·urgency)). A close friend gets
 *  more words; the hurried stay terse even with a friend. */
export function targetLengthWords(closeness: number, urgency: number): number {
  const c = Math.max(0, Math.min(1, closeness));
  const u = Math.max(0, Math.min(1, urgency));
  return Math.max(
    1,
    Math.round(CONVERSATION_LENGTH_BASE * (1 - 0.82 * u) * (1 + 0.6 * c * (1 - 0.7 * u)))
  );
}

/** NB-027: the speaker's urgency — his most pressing need level
 *  / 100, 0 when he wants for nothing. A DECLARED derivation:
 *  our snapshot has no separate haste field; a level-90 need IS
 *  a pressed man. (Illness sets no urgency of its own — the
 *  illness clause states it; haste is about what presses him.)
 *  NB-034 (E9): when the adapter carried a scaled speech stance
 *  on the snapshot, its urgency is the one that speaks — the
 *  disposition-scaled haste (patience calms, anger sharpens).
 *  Hand-built snapshots without a stance keep the derivation. */
export function conversationUrgencyOf(sp: SpeakerSnapshot): number {
  if (sp.speechStance !== undefined) return sp.speechStance.urgency;
  if (sp.needs.length === 0) return 0;
  return Math.max(...sp.needs.map((n) => n.level)) / 100;
}

/** NB-042 (E13): contempt channel (3) — the length factor for
 *  speech TO the king: x (1 - 0.35*(1-deference)). COPIED from
 *  NoorBrain Deference.ts (commit 14fd1b7): a failing king is
 *  answered briefly. 1 at full deference, 0.65 at none. */
export function kingLengthFactor(deference: number): number {
  const d = Math.max(0, Math.min(1, deference));
  return 1 - 0.35 * (1 - d);
}

/** Word count of a chunk (whitespace split — the budget's unit). */
function chunkWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

// ── Main entry ─────────────────────────────────────────────────────

export function generateConversation(
  speaker: SpeakerSnapshot,
  listener: SpeakerSnapshot,
  ctx: ConversationContext,
  // NB-028 (E7b): the redraw attempt (0 = the draw as before).
  // Each pick site adds the attempt to its seed, so a redraw is a
  // different deterministic draw — same state + seed, same line.
  attempt = 0,
): ConversationOutput {
  const sp = speaker;
  const li = listener;
  const cited: string[] = [];
  const cite = (k: string) => {
    if (!cited.includes(k)) cited.push(k);
  };

  const topic = selectTopic(sp);
  cite(topic.factKey);

  // ── NB-027: the length budget ──
  // The target is a WORD BUDGET for the CHAT components only.
  // Each component is classified by its communicative function:
  //   spine (mandatory): greeting base, topic clause, line-2 ack
  //     + share/sympathy — always ships.
  //   explanation (trait-gated, EXEMPT): the place reference and
  //     the mood-feel clauses — what a stranger needs spelled
  //     out; a stranger's words ARE explanation. (NB-013's gate
  //     reads only cited facts + components, so the budget never
  //     changes what is CITED — it only drops un-cited chat.)
  //   chat (trait-gated + budgeted): the greeting wish, the
  //     question, line-3 ambition / honesty / piety / farewell.
  // Line-3's offer and mood part are EXEMPT too: the offer is a
  // moral act driven by the LISTENER's need (the NB-013
  // listenerNeed law), the mood part explains his state.
  // A snapshot WITHOUT closenessToListener gets no budget at all
  // (legacy — the model's hand-built snapshots keep byte-
  // identical behaviour).
  const closeness = sp.closenessToListener;
  // NB-042 (E13): speech TO the king is shortened by contempt
  // (the NB-027 budget x the king factor). Only when the
  // listener IS the king — a formal-register citizen gets no
  // shortening (identity, not register).
  const target =
    closeness === undefined
      ? null
      : sp.listenerIsPlayer === true
        ? Math.max(1, Math.round(targetLengthWords(closeness, conversationUrgencyOf(sp)) * kingLengthFactor(sp.deferenceToKing ?? 1)))
        : targetLengthWords(closeness, conversationUrgencyOf(sp));

  // ── Line 1: greeting + topic (+ feeling / question) ──
  const band = politenessBand(sp);
  const soc = sp.traitSteps.sociability;
  const mb = moodBand(sp.mood);
  const tc = topicClause(sp, topic, ctx, attempt);
  if (band === 'warm' || band === 'close') cite('affinity');

  // Spine + explanation chunks (built first — their word count
  // is what the chat budget is measured against).
  let greetBase = TIME_GREETING[ctx.timeOfDay] + WARMTH_SUFFIX[band];
  const addressed = soc >= 0 && band !== 'cold';
  if (addressed) greetBase += ` يا ${li.name}`;
  const hasPlaceRef = (soc >= 1 || topic.kind === 'smalltalk') && topic.kind !== 'smalltalk';
  const placeRefText = hasPlaceRef ? `نلتقي هنا في ${ctx.placeLabelAr}.` : null;
  const feelText = mb !== 'flat' ? `، وأشعر أنني ${adj(MOOD_ADJ[mb], sp.gender)} اليوم` : null;

  const lines: GeneratedLine[] = [];
  // Line 2 is built here too (it has no chat parts): its words
  // count into the non-chat floor the budget measures against.
  const liBand = politenessBand(li);
  const comps2: string[] = [`resp:ack:${liBand}`];
  const ack =
    liBand === 'close' || liBand === 'warm'
      ? `أهلًا بك يا ${sp.name}`
      : liBand === 'cold'
        ? 'أهلًا'
        : `أهلًا يا ${sp.name}`;
  let line2 = ack;
  const shares = listenerShares(li, topic);
  if (topic.kind === 'king') {
    const agree = Math.abs(li.opinionOfKing) >= 25 && Math.sign(li.opinionOfKing) === Math.sign(sp.opinionOfKing);
    const diverge = Math.abs(li.opinionOfKing) >= 25 && !agree;
    if (agree) {
      line2 += '، صدقت، وأنا أرى الأمر كما تراه';
      comps2.push('resp:agree:king');
    } else if (diverge) {
      line2 +=
        li.traitSteps.honesty >= 1
          ? '، أخالفك الرأي في هذا بصراحة'
          : '، لكلٍّ منا نظرته في هذا الأمر';
      comps2.push(`resp:diverge:king:${li.traitSteps.honesty >= 1 ? 'blunt' : 'soft'}`);
    } else {
      line2 += '، سمعتك، والله أعلم بما يكون';
      comps2.push('resp:neutral:king');
    }
  } else if (shares) {
    const shareText: Record<string, string> = {
      illness: '، أعرف هذا الشعور، مررتُ به بنفسي',
      memory: '، وأنا مررتُ بمثل ذلك أيضًا',
      need: '، وأنا كذلك يشغلني الأمر نفسه',
      prior: '، وأنا تعلّمتُ الدرس نفسه بالتجربة',
      job: '، العمل يشغلنا جميعًا هذه الأيام',
    };
    line2 += shareText[topic.kind] ?? '، أفهم ما تقول';
    comps2.push(`resp:share:${topic.kind}`);
  } else if (liBand === 'cold' || liBand === 'cool') {
    line2 += '، فهمت عليك';
    comps2.push('resp:cool');
  } else {
    const sympathy: Record<string, string> = {
      illness: '، عافاك الله، أرجو أن تتحسّن قريبًا',
      memory: '، أسمعك وأشاركك الشعور',
      need: '، كان الله في عونك، الفرج قريب بإذن الله',
      prior: '، التجارب تعلّم صاحبها فعلًا',
      job: '، أعانك الله على عملك',
      smalltalk: '، يومٌ طيب للقاء فعلًا',
    };
    line2 += sympathy[topic.kind] ?? '، أسمعك';
    comps2.push(`resp:sympathize:${topic.kind}`);
  }
  const liMb = moodBand(li.mood);
  const feel2Text = liMb !== 'flat' && Math.abs(li.mood) >= 40 ? `، وأنا ${adj(MOOD_ADJ[liMb], li.gender)} اليوم` : null;
  if (feel2Text) {
    line2 += feel2Text;
    comps2.push(`respFeel:mood:${liMb}`);
  }

  // ── Line 3: exempt parts (offer + mood) ──
  // Built before the budget: they are not budgeted, and their
  // words count into the non-chat floor.
  const parts3Exempt: { text: string; comp: string; citeKey?: string }[] = [];
  const listenerUrgent = [...li.needs]
    .filter((n) => n.level >= 70)
    .sort((a, b) => b.level - a.level || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))[0];
  if (sp.traitSteps.generosity >= 1 && listenerUrgent) {
    const label = NEED_LABEL[listenerUrgent.key];
    const needed = li.gender === 'm' ? 'احتجتَ' : 'احتجتِ';
    parts3Exempt.push({
      text: label
        ? `وإن ${needed} شيئًا في أمر ${label} فبابي مفتوح لك`
        : `وإن ${needed} شيئًا فبابي مفتوح لك`,
      comp: `close:offer:need:${listenerUrgent.key}`,
      citeKey: `listenerNeed:${listenerUrgent.key}`,
    });
  }
  if (mb === 'deepHigh' || mb === 'deepLow') {
    parts3Exempt.push({
      text: mb === 'deepHigh' ? 'لقاؤك أسعدني اليوم' : 'أعتذر إن بدا عليّ التعب',
      comp: `close:mood:${mb}`,
    });
  }

  // ── The budget ──
  // Non-chat words: line-1 spine + explanation, line 2, and the
  // exempt line-3 parts. Chat = target − non-chat (never below
  // zero — the spine always ships, however pressed he is).
  let nonChatWords =
    chunkWords(greetBase) + chunkWords(tc.text) + chunkWords(line2);
  if (placeRefText) nonChatWords += chunkWords(placeRefText);
  if (feelText) nonChatWords += chunkWords(feelText);
  for (const p of parts3Exempt) nonChatWords += chunkWords(p.text);
  let chatBudget = target === null ? Number.POSITIVE_INFINITY : Math.max(0, target - nonChatWords);

  // Chat candidates, in priority order: wish → question →
  // ambition → honesty → piety/farewell. Each ships only while
  // it fits in the remaining budget. (The piety/farewell
  // else-if is the legacy rule: exactly one candidate here.)
  type ChatChunk = { text: string; comp: string; words: number };
  const chatCandidates: ChatChunk[] = [];
  if (soc >= 1) {
    const wish = pick(SOC_WISH, sp.id + li.id + attempt);
    chatCandidates.push({ text: `، ${wish}`, comp: `greetWish:soc${soc}`, words: chunkWords(wish) });
  }
  if (soc >= 1) {
    chatCandidates.push({ text: '، وأنت كيف حالك؟', comp: 'ask:listenerState', words: 4 });
  }
  if (topic.kind === 'job' && sp.traitSteps.ambition >= 1) {
    chatCandidates.push({ text: 'وأطمح أن أتقدّم في عملي أكثر', comp: 'close:ambition:goal', words: chunkWords('وأطمح أن أتقدّم في عملي أكثر') });
  }
  if (sp.traitSteps.honesty >= 1) {
    chatCandidates.push({ text: 'وأقولها لك بصراحة كما هي', comp: `close:direct:hon${sp.traitSteps.honesty}`, words: chunkWords('وأقولها لك بصراحة كما هي') });
  }
  if (sp.traitSteps.piety >= 1) {
    const piety = sp.traitSteps.piety >= 2 ? 'بارك الله فيك، والحمد لله على كل حال' : 'بارك الله فيك';
    chatCandidates.push({ text: piety, comp: `close:piety:${sp.traitSteps.piety}`, words: chunkWords(piety) });
  } else if (soc >= 1 || band === 'warm' || band === 'close') {
    chatCandidates.push({ text: 'سررت بحديثك، أراك قريبًا', comp: `close:farewell:soc${soc}:${band}`, words: chunkWords('سررت بحديثك، أراك قريبًا') });
  }
  const includedChat: ChatChunk[] = [];
  for (const c of chatCandidates) {
    if (c.words <= chatBudget) {
      includedChat.push(c);
      chatBudget -= c.words;
    }
  }
  const chatByComp = new Map(includedChat.map((c) => [c.comp, c]));

  // ── Assemble line 1 (component order unchanged) ──
  const comps1: string[] = [`greet:${ctx.timeOfDay}:${band}:soc${soc}`];
  if (hasPlaceRef) comps1.splice(1, 0, `placeRef:${ctx.placeKind}`);
  if (addressed) comps1.push('addr:listenerName');
  const wishChunk = chatByComp.get(`greetWish:soc${soc}`);
  if (wishChunk) comps1.push(wishChunk.comp);
  comps1.push(tc.kindTag);
  if (feelText) comps1.push(`feel:mood:${mb}`);
  const questionChunk = chatByComp.get('ask:listenerState');
  if (questionChunk) comps1.push('ask:listenerState');
  let line1 = `${greetBase}${wishChunk ? wishChunk.text : ''}. `;
  if (placeRefText) line1 += `${placeRefText} `;
  line1 += tc.text;
  if (feelText) line1 += feelText;
  if (questionChunk) line1 += questionChunk.text;
  lines.push({ speakerId: sp.id, textAr: line1, components: comps1 });
  lines.push({ speakerId: li.id, textAr: line2, components: comps2 });

  // ── Assemble line 3 (exempt parts + budgeted chat, in the
  // legacy order: offer → ambition → honesty → mood → piety/farewell) ──
  const comps3: string[] = [];
  const parts3: string[] = [];
  for (const p of parts3Exempt) {
    if (p.comp.startsWith('close:offer')) {
      parts3.push(p.text);
      comps3.push(p.comp);
      if (p.citeKey) cite(p.citeKey);
    }
  }
  for (const comp of ['close:ambition:goal', `close:direct:hon${sp.traitSteps.honesty}`]) {
    const c = chatByComp.get(comp);
    if (c) {
      parts3.push(c.text);
      comps3.push(c.comp);
    }
  }
  for (const p of parts3Exempt) {
    if (p.comp.startsWith('close:mood')) {
      parts3.push(p.text);
      comps3.push(p.comp);
    }
  }
  const closing = chatByComp.get(`close:piety:${sp.traitSteps.piety}`) ?? chatByComp.get(`close:farewell:soc${soc}:${band}`);
  if (closing) {
    parts3.push(closing.text);
    comps3.push(closing.comp);
  }
  if (parts3.length > 0) {
    lines.push({ speakerId: sp.id, textAr: parts3.join('، ') + '.', components: comps3 });
  }

  // ── The length report (the generator's own accounting) ──
  const totalWords = lines.reduce((n, l) => n + chunkWords(l.textAr), 0);
  const explanationWords =
    (placeRefText ? chunkWords(placeRefText) : 0) +
    (feelText ? chunkWords(feelText) : 0) +
    (feel2Text ? chunkWords(feel2Text) : 0);
  const chatWords = includedChat.reduce((n, c) => n + c.words, 0);
  const structureSignature = lines.map((l) => l.components.join('|')).join('/');
  return {
    lines,
    topicKind: topic.kind,
    citedFacts: cited,
    structureSignature,
    length: { target, words: totalWords, explanationWords, chatWords, attempt },
  };
}
