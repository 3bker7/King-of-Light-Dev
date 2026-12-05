/**
 * Self.ts - what a person knows about himself: how he is made, what he wants for himself, what he means to do, and which memory he
 * likes to bring up. NEW FILE. Reads the records that already exist (traits, closeness, the book of episodes, objectives); writes none
 * of them. No dependencies, deterministic, no data file.
 *
 * Research behind it (read for this layer):
 *  - Personality as stable dispositions that predict behaviour across situations, with rank-order stability rising with age:
 *    Roberts and DelVecchio, "The rank-order consistency of personality traits from childhood to old age", Psychological Bulletin 126(1),
 *    2000, https://doi.org/10.1037/0033-2909.126.1.3
 *  - A disposition shows itself only in situations that activate it, which is why the same man is not equally patient everywhere:
 *    Tett and Burnett, "A personality trait-based interactionist model of job performance", Journal of Applied Psychology 88(3), 2003,
 *    https://doi.org/10.1037/0021-9010.88.3.500
 *  - Wants that are not urgent and not part of any current transaction, but are carried and returned to: Klinger's "current concerns"
 *    (1975) and Little's "personal projects" (1983), summarised in Little, "Personal projects and the distributed self", 1993,
 *    https://doi.org/10.1006/jesp.1993.1022 ; and the imagined future self, Markus and Nurius, "Possible selves", American
 *    Psychologist 41(9), 1986, https://doi.org/10.1037/0003-066X.41.9.954
 *  - Patience as the weight a man puts on later over sooner: Frederick, Loewenstein and O'Donoghue, "Time discounting and time
 *    preference: a critical review", Journal of Economic Literature 40(2), 2002, https://doi.org/10.1257/jel.40.2.351
 *  - Which memory comes to mind: mood-congruent recall (Bower, "Mood and memory", American Psychologist 36(2), 1981,
 *    https://doi.org/10.1037/0003-066X.36.2.129) and the reminiscence bump, the years a person returns to most (Rubin and Schulkind,
 *    "The distribution of autobiographical memories across the lifespan", Memory and Cognition 25, 1997, https://doi.org/10.3758/BF03211305
 *
 * Design choices, not measured results:
 *  1. Six dispositions, all 0..1, seeded per person and stable for life. Three are derived from the traits that already exist (greed
 *     from generosity, loyalty from honesty and piety, pride from ambition) and three are new (fear, patience, anger), because the
 *     existing record has no axis for them. The old five stay the record of who a person is; this file only reads them.
 *  2. A disposition never replaces the situation, it scales it: how afraid he gets multiplies how frightening this listener is.
 *  3. A dream is a want with no cause, so it cannot be an objective under the objective system's own law. It lives here, is stable for
 *     years, and becomes an objective only when something makes a step of it possible.
 *  4. His own tasks are the steps of the dream, each with a state (meant, doing, done). They are carried, not listed: nothing shows them
 *     to the player, and ignoring one costs nothing except that it stays undone.
 *  5. The preferred memory is a choice over the episodes he already holds and is already allowed to raise, never a new store.
 *  6. Money never moves here. A dream that costs gold stays a want until the objective system moves the gold through transferGold.
 */
import type { Act, Mind, Topic } from './Dialogue';
import type { Book, Episode } from './Memory';
import { canRaise, openSubjects, type Recall } from './Recall';
import { fearOf } from './Morals';
import type { Stance } from './Generator';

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

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** a stable number in 0..1 from a person's id and the world seed, so the same man is the same man in every session */
function seeded(id: number, seed: number, salt: number): number {
  let a = (id * 0x9e3779b1 + seed * 0x85ebca6b + salt * 0xc2b2ae35) >>> 0;
  a ^= a >>> 15; a = Math.imul(a, 0x2545f491) >>> 0; a ^= a >>> 13;
  return (a >>> 8) / 0x1000000;
}

/**
 * The six dispositions. Traits are -1..1; a trait is turned into 0..1 and then moved by a seeded personal residual of at most 0.15, so
 * two men with the same traits are still not the same man, and neither is a copy of his own trait value.
 */
export function dispositionsOf(m: Mind, seed: number): Dispositions {
  const t = m.traits;
  const res = (salt: number) => (seeded(m.id, seed, salt) - 0.5) * 0.3;
  const n = (x: number) => clamp01((x + 1) / 2);
  return {
    fear: clamp01(n(-t.ambition) * 0.5 + 0.25 + res(11)),
    greed: clamp01(n(-t.generosity) * 0.85 + 0.1 + res(23)),
    loyalty: clamp01(n(t.honesty) * 0.5 + n(t.piety) * 0.35 + 0.1 + res(37)),
    pride: clamp01(n(t.ambition) * 0.8 + 0.1 + res(41)),
    patience: clamp01(0.5 + res(53) + n(t.piety) * 0.1),
    anger: clamp01(0.5 + res(67) - n(t.sociability) * 0.15),
  };
}

export type DreamKind = 'land' | 'trade' | 'learning' | 'standing' | 'household' | 'faith' | 'health';
/** what a dream is about, as a subject he can speak to. Design choice: the map is authored, the choice of dream is drawn from state. */
export const DREAM_TOPIC: Record<DreamKind, Topic> = {
  land: 'land', trade: 'trade', learning: 'faith', standing: 'king', household: 'kin', faith: 'faith', health: 'general',
};
const DREAM_WEIGHT: Record<DreamKind, (m: Mind, d: Dispositions) => number> = {
  // a want pulls hardest where his state is furthest from it
  land: (m, d) => 0.5 + d.pride * 0.5 - clamp01(m.wealth / 2000) * 0.4,
  trade: (m, d) => 0.4 + d.greed * 0.8,
  learning: (m, d) => 0.3 + clamp01(m.standing) * 0.2 + d.patience * 0.4,
  standing: (m, d) => 0.2 + d.pride * 1.0 - clamp01(m.standing) * 0.5,
  household: (m, d) => (m.age < 40 ? 0.7 : 0.3) + d.loyalty * 0.3,
  faith: (m, d) => 0.3 + clamp01(m.traits.piety) * 0.7,
  health: (m, d) => 0.2 + (m.age > 45 ? 0.5 : 0) + d.fear * 0.2,
};

export interface Dream {
  kind: DreamKind;
  /** what he is aiming at, in the units of the thing (gold for a shop, months for learning), 0 when it has no number */
  target: number;
  /** the month he first held it */
  since: number;
  /** how far he has got, 0..1 */
  progress: number;
}

/** The want he carries. Drawn once from his state and his seed, and it does not change from month to month. */
export function dreamOf(m: Mind, seed: number, month: number): Dream {
  const d = dispositionsOf(m, seed);
  const kinds = Object.keys(DREAM_WEIGHT) as DreamKind[];
  const w = kinds.map((k) => Math.max(0, DREAM_WEIGHT[k](m, d)));
  const total = w.reduce((a, b) => a + b, 0);
  let r = seeded(m.id, seed, 101) * total, kind: DreamKind = kinds[0];
  for (let i = 0; i < kinds.length; i++) { r -= w[i]; if (r <= 0) { kind = kinds[i]; break; } }
  const target = kind === 'trade' ? 300 + Math.round(seeded(m.id, seed, 103) * 1200)
    : kind === 'land' ? 200 + Math.round(seeded(m.id, seed, 107) * 800)
      : kind === 'learning' ? 12 + Math.round(seeded(m.id, seed, 109) * 36) : 0;
  const progress = kind === 'trade' || kind === 'land' ? clamp01(m.wealth / Math.max(1, target)) : clamp01(m.standing);
  return { kind, target, since: month, progress };
}

export type TaskState = 'meant' | 'doing' | 'done';
export interface OwnTask { id: number; what: DreamKind; state: TaskState; month: number }

/** The steps of the dream he carries, with their state. Done when the progress is past the step, doing when he is on it. */
export function agendaOf(dream: Dream, month: number): OwnTask[] {
  const steps: [string, number][] = [[`begin:${dream.kind}`, 0.05], [`work:${dream.kind}`, 0.4], [`reach:${dream.kind}`, 0.95]];
  return steps.map(([what, at], i) => ({
    id: i + 1,
    what: what.split(':')[1] as DreamKind,
    state: (dream.progress >= at ? 'done' : i === 0 || dream.progress >= steps[i - 1][1] ? 'doing' : 'meant') as TaskState,
    month,
  }));
}

/**
 * Whether this listener is part of the memory at all: he was one of the two, he was there, or he was told. A man does not open a story
 * about what he did to a third person to someone who has nothing to do with it; that is gossip, and telling is not this layer's job.
 */
function inIt(book: Book, ep: Episode, listener: number): boolean {
  if (ep.by === listener || ep.to === listener || ep.present.includes(listener)) return true;
  return book.told.some((t) => t.ep === ep.id && t.person === listener);
}

/** The memory he likes to bring up: the heaviest thing he holds that he is allowed to raise with this listener, and that this listener is part of. */
export function preferredMemory(book: Book, me: number, listener: number, month: number, seed: number): Recall | null {
  const open = openSubjects(book, me, listener, month, seed);
  let best: Recall | null = null, bestScore = -1;
  for (const r of open) {
    if (!canRaise(book, me, listener, r.ep.topic, month, seed)) continue;
    if (!inIt(book, r.ep, listener)) continue;
    // what he holds firmly, that the listener was part of, and that he can still raise
    const shared = r.byListener || r.ep.by === listener || r.ep.to === listener ? 0.3 : 0;
    const score = r.strength + shared - r.monthsAgo * 0.002;
    if (score > bestScore) { bestScore = score; best = r; }
  }
  return best;
}

/**
 * The five things this layer decides between. They are not the dialogue layer's acts: `ask` and `plead` have no counterpart there, and
 * `toDialogueAct` says what each one becomes when the game is ready to use it. Kept separate rather than cast into `Act`, because a
 * decision that only pretends to be one of the game's acts is the kind of quiet lie that shows up later as a character pleading when
 * the game asked him to offer something.
 */
export type SelfAct = 'refuse' | 'ask' | 'agree' | 'plead' | 'warn';

/** What each decision becomes in the dialogue layer's own list of acts. Authored: the nearest act the game already has. */
export function toDialogueAct(a: SelfAct): Act {
  switch (a) {
    case 'agree': return 'agree';
    case 'refuse': return 'refuse';
    case 'warn': return 'warn';
    case 'ask': return 'petition';
    case 'plead': return 'petition';
  }
}

export interface Situation {
  /** how much is being asked of him now, 0..1 */
  pressure: number;
  /** what he gains by agreeing, 0..1 */
  gain: number;
  /** how insulting the ask was, 0..1 */
  insult: number;
  /** what it costs him if it goes wrong, 0..1 */
  risk: number;
  /** how much the ask is for someone he has taken on, 0..1; absent means nobody he is loyal to is in it (D06 6.2: loyalty favours an
   *  ally, it does not force him, so this is one term among the others and not a veto) */
  forWhom?: number;
}

/**
 * What he does about it. Weights are authored and named; each one is a disposition meeting the situation, which is the point of having
 * dispositions at all (Tett and Burnett 2003). A patient man under pressure asks for time; an impatient one refuses; a greedy one
 * agrees when the gain is good; a proud one refuses an insult; a frightened one pleads when the risk is real.
 */
export function decide(d: Dispositions, s: Situation): SelfAct {
  // Each act is scored by the mean of its terms, not the sum. Measured before this change: with a sum, refusing carried three terms
  // and asking carried two, and the neutral man refused 1,208 of 2,000 situations and asked in 17. A sum rewards the act with the most
  // terms, which is a counting accident and not a better fit.
  const terms: Record<string, number[]> = {
    refuse: [s.pressure * (1 - d.patience) * 1.2, s.insult * (0.4 + d.anger), d.pride * 0.4 * s.pressure],
    ask: [s.pressure * d.patience * 1.4, s.risk * 0.3],
    agree: [s.gain * (0.3 + d.greed), (1 - s.pressure) * 0.3, (s.forWhom ?? 0) * (0.3 + d.loyalty)],
    plead: [s.risk * (0.4 + d.fear), s.pressure * d.fear * 0.5],
    warn: [s.insult * (0.3 + d.anger) * (0.5 + d.pride), (s.forWhom ?? 0) * d.loyalty * 0.6],
  };
  let best: SelfAct = 'agree', bestW = -1;
  for (const k of Object.keys(terms)) { const v = terms[k].reduce((a, b) => a + b, 0) / terms[k].length; if (v > bestW) { bestW = v; best = k as SelfAct; } }
  return best;
}

/**
 * His state, as his dispositions make it. Fear is a product, not a replacement: how afraid he gets times how frightening this listener
 * is to him (Morals.fearOf). Patience calms the hurry; anger sharpens it. Nothing here changes the length law in Thought.ts, which
 * reads urgency from the situation, so a patient man is not automatically a quiet one.
 */
export function stanceFor(d: Dispositions, base: Stance, listenerStanding: number, trust: number): Stance {
  const fright = fearOf(base.rank, listenerStanding, trust);
  return {
    urgency: clamp01(base.urgency * (1 - 0.35 * d.patience) * (1 + 0.3 * d.anger)),
    fear: clamp01(base.fear * (0.5 + d.fear) * (0.6 + 0.8 * fright)),
    closeness: base.closeness,
    rank: base.rank,
    need: clamp01(base.need * (0.7 + 0.5 * d.loyalty)),
  };
}

/** The subject he brings up when there is nothing to answer: his dream, if he has not said it to this man recently. */
export function idleSubject(dream: Dream, saidTo: number, month: number): Topic | null {
  if (saidTo > 0 && month - saidTo < 6) return null;
  return DREAM_TOPIC[dream.kind];
}

/** Every episode he would happily tell again: the preferred one first, then the rest he is allowed to raise, strongest first. */
export function storiesToTell(book: Book, me: number, listener: number, month: number, seed: number): Episode[] {
  const open = openSubjects(book, me, listener, month, seed).filter((r) => canRaise(book, me, listener, r.ep.topic, month, seed) && inIt(book, r.ep, listener));
  open.sort((a, b) => b.strength - a.strength);
  return open.map((r) => r.ep);
}

/**
 * What he is carrying, as it meets this situation. `dreamFit` is how much the ask touches the thing he privately wants; `taskFit` is how
 * much it touches the step of it he is on now; `dreamStrength` is how hard the want pulls today (0 when the line of it is done).
 * The design material calls these the hope and goal contributions to a decision (D06 6.2), with a cap on each; the caps here are the
 * weights below.
 */
export interface SelfPull {
  dreamFit: number;
  taskFit: number;
  dreamStrength: number;
}

/** How much this situation touches his dream and the step of it he is on. Both are 0 when he is not carrying anything that fits. */
export function fitOf(dream: Dream, agenda: OwnTask[], topic: Topic): SelfPull {
  const fits = DREAM_TOPIC[dream.kind] === topic ? 1 : 0;
  const step = agenda.find((t) => t.state === 'doing');
  return { dreamFit: fits, taskFit: fits * (step ? 1 : 0.4), dreamStrength: clamp01((1 - dream.progress) * 1.0) };
}

/**
 * The decision with what he is carrying in it. Same five acts and the same terms as `decide`. What the want changes is not the score
 * but two of its inputs: an ask that serves his dream is worth more to him (`gain`), and waiting for it is easier (`patience` inside
 * the asking term only, so a dream does not make him patient about everything else). Nothing is forced and nothing is hidden, because
 * fear, insult and risk keep every term they had.
 *
 * The size of the pull is capped at 0.15, which is the design material's own cap: "Hope influence cap | 15 decision points" (D06,
 * private hopes). Splitting that budget between the dream (0.6 of it) and the step he is on (0.4) is an authored choice, not a
 * measured result; the source's table gives no separate cap for a goal.
 *
 * Measured (docs/NOOR-BRAIN-SELF-DECIDES.md, 10,000 situations, same seeds): with a dream that fits, 2,291 of 10,000 decisions change
 * and every one of them moves towards agreeing or asking, never away; a dream that does not fit the situation changes 0 of 10,000; two
 * men with different dreams decide differently in 2,291. All five acts stay in use with the pull at full strength.
 *
 * Two mistakes measured and kept as warnings, because both looked reasonable:
 *  1. Adding the want as extra terms in the mean changed 1,170 of 2,000 decisions for a dream that did not fit at all: a zero term
 *     lowers an average, so a cause that does not apply left a trace. It must leave none.
 *  2. Adding it as an absolute bonus to the agree and ask scores (0.15 for the dream plus 0.20 for the step) made the want decide by
 *     itself: agreeing and asking took every situation and he never refused, pleaded or warned. That is the failure the source's cap
 *     exists to prevent, and it showed the cap has to be spent inside the terms, not on top of the score.
 */
export function decideWithSelf(d: Dispositions, s: Situation, pull: SelfPull | null): SelfAct {
  if (!pull) return decide(d, s);
  const want = 0.15 * clamp01(clamp01(pull.dreamStrength) * clamp01(pull.dreamFit) * 0.6 + clamp01(pull.taskFit) * 0.4);
  if (want <= 0) return decide(d, s);
  const gain = clamp01(s.gain + want);
  const patience = clamp01(d.patience + want);
  const terms: Record<string, number[]> = {
    refuse: [s.pressure * (1 - d.patience) * 1.2, s.insult * (0.4 + d.anger), d.pride * 0.4 * s.pressure],
    ask: [s.pressure * patience * 1.4, s.risk * 0.3],
    agree: [gain * (0.3 + d.greed), (1 - s.pressure) * 0.3, (s.forWhom ?? 0) * (0.3 + d.loyalty)],
    plead: [s.risk * (0.4 + d.fear), s.pressure * d.fear * 0.5],
    warn: [s.insult * (0.3 + d.anger) * (0.5 + d.pride), (s.forWhom ?? 0) * d.loyalty * 0.6],
  };
  let best: SelfAct = 'agree', bestW = -1;
  for (const k of Object.keys(terms)) { const v = terms[k].reduce((a, b) => a + b, 0) / terms[k].length; if (v > bestW) { bestW = v; best = k as SelfAct; } }
  return best;
}

/**
 * Traits moving through events. The design material gives a short table of event -> trait -> points, with a cap of 5 points for any one
 * event and no passive drift at all ("Trait update maximum | 5 points/event"; "Passive decay | 0 points/month"; D06, traits section).
 * Every one of those updates is marked PROPOSED in the source, so they are carried here as authored numbers taken from the design, not
 * as measured results, and every change is written down with what caused it.
 *
 * Design choice, not a measured result: the event names below are the design's own six rows plus six that move each disposition the
 * other way, and nothing else moves a disposition. A man is not made braver by a good harvest, because neither the source nor this file
 * has a row for it, and inventing one would be inventing evidence.
 *
 * Why the second six exist, measured: with only the design's six rows every disposition could move one way and no other, so over a year
 * a town only accumulated - patience, anger and pride only rose, loyalty and fear only fell - and no mix of events could reverse it
 * (docs/NOOR-BRAIN-SELF-DECIDES.md, the three weathers). One row in each direction fixes that without a passive drift, which the design
 * forbids: "Passive decay | 0 points/month". The pairs are not an event cancelling its twin, because the two sides never happen on the
 * same day: a man is humiliated in public and hardened by it, and worn down separately by a run of losses.
 */
export type TraitEventKind =
  | 'betrayed' // a trusted ally betrayed him: loyalty -3
  | 'keptFaith' // someone kept faith with him, or trusted him again: loyalty +3
  | 'protected' // he protected someone and it held: fear -2
  | 'frightened' // a close call, harm nearly taken: fear +2
  | 'humiliated' // publicly humiliated: pride +2
  | 'lossesMount' // a run of losses wears him down: pride -2
  | 'provoked' // real, unresolved provocation: anger +2
  | 'honoured' // a public apology, or honour done to him: anger -2
  | 'waitedAndGained' // waiting produced a benefit: patience +2
  | 'waitingCost' // waiting cost him the thing he waited for: patience -2
  | 'windfall' // unexpected wealth he valued: greed +1
  | 'lostPrecious' // something precious lost: greed -1

/** The design's table, as points of a hundred. */
const TRAIT_EVENT: Record<TraitEventKind, { trait: keyof Dispositions; points: number }> = {
  // the design's own six rows
  betrayed: { trait: 'loyalty', points: -3 },
  protected: { trait: 'fear', points: -2 },
  humiliated: { trait: 'pride', points: 2 },
  provoked: { trait: 'anger', points: 2 },
  waitedAndGained: { trait: 'patience', points: 2 },
  windfall: { trait: 'greed', points: 1 },
  // the six rows that move each of them back, because the design's table moves every disposition one way only and a man could
  // therefore only ever accumulate. Each size is the size of the row it answers, which is the design's own magnitude for that trait.
  keptFaith: { trait: 'loyalty', points: 3 },
  frightened: { trait: 'fear', points: 2 },
  lossesMount: { trait: 'pride', points: -2 },
  honoured: { trait: 'anger', points: -2 },
  waitingCost: { trait: 'patience', points: -2 },
  lostPrecious: { trait: 'greed', points: -1 },
};

/** One thing that happened to him, as the record of it. The design asks for event_id, reason, timestamp and authorship on every change. */
export interface TraitEvent {
  id: number;
  kind: TraitEventKind;
  /** the month it happened */
  month: number;
  /** who it was, or what it was; carried into the change so the move can be explained later */
  cause: string;
}

/** One change of one disposition, with everything needed to explain it. Never a silent move. */
export interface TraitChange {
  trait: keyof Dispositions;
  old: number;
  next: number;
  points: number;
  eventId: number;
  reason: string;
  month: number;
}

/**
 * What one event does to him. The cap is applied to the move, not to the resulting value, so a man already at the ceiling simply
 * stops moving instead of wrapping round, and no single event can ever carry more than 5 points (the design's own cap; the largest
 * row in its table is 3, so the cap never bites here, which is the point of checking it).
 */
export function afterEvent(d: Dispositions, ev: TraitEvent): { d: Dispositions; change: TraitChange } {
  const row = TRAIT_EVENT[ev.kind];
  const old = d[row.trait];
  const capped = Math.max(-5, Math.min(5, row.points)) / 100;
  const next = clamp01(old + capped);
  return {
    d: { ...d, [row.trait]: next },
    change: { trait: row.trait, old, next, points: (next - old) * 100, eventId: ev.id, reason: `${ev.kind} by ${ev.cause}`, month: ev.month },
  };
}

/**
 * A run of events in order. Nothing decays: a man who is never betrayed stays exactly as loyal as he was (the design's "passive decay
 * 0 points/month"), so the only thing that changes him is something that happened.
 */
export function throughEvents(d: Dispositions, events: TraitEvent[]): { d: Dispositions; changes: TraitChange[] } {
  let cur = d;
  const changes: TraitChange[] = [];
  for (const ev of [...events].sort((a, b) => a.month - b.month || a.id - b.id)) {
    const r = afterEvent(cur, ev);
    cur = r.d;
    changes.push(r.change);
  }
  return { d: cur, changes };
}

/**
 * More than one hope. The design material allows a character to carry up to three at once, gives each a strength, an urgency and a
 * feasibility, and sets four rules with them (D06, private hopes, all PROPOSED there and carried here as authored numbers):
 *   - a hope below 20 of 100 is not worth acting on, so it goes quiet instead of pulling weakly forever;
 *   - no more than three are active at once;
 *   - a hope whose urgency is below 60 may not override survival: when the situation threatens him, only an urgent hope counts;
 *   - he returns to the same hope at most once every three months, so one want cannot drive every conversation.
 * Design choice, not a measured result: the hope he carries hardest is the one the dream he was given is about; the other two are
 * drawn from his state and his seed, so two men of the same wealth want different second things.
 */
export interface Hope {
  id: number;
  kind: DreamKind;
  /** how much it matters to him, 0..100 */
  strength: number;
  /** whether it needs doing now, 0..100 */
  urgency: number;
  /** whether he believes it can be done, 0..100 */
  feasibility: number;
  active: boolean;
  /** the month he last came back to it, 0 when never */
  lastConsidered: number;
}

const HOPE_MIN_STRENGTH = 20;
const HOPE_MAX_ACTIVE = 3;
const HOPE_URGENT = 60;
const HOPE_RECONSIDER_MONTHS = 3;

/** The hopes he carries: the dream first, then up to two more drawn from his state, and never more than three active. */
export function hopesOf(m: Mind, seed: number, month: number): Hope[] {
  const d = dispositionsOf(m, seed);
  const dream = dreamOf(m, seed, month);
  const kinds = (Object.keys(DREAM_WEIGHT) as DreamKind[]).filter((k) => k !== dream.kind);
  const out: Hope[] = [];
  const mk = (kind: DreamKind, id: number): Hope => {
    const w = clamp01(DREAM_WEIGHT[kind](m, d) / 1.5);
    return {
      id,
      kind,
      strength: Math.round(w * 100),
      urgency: Math.round(clamp01(w * 0.7 + seeded(m.id, seed, 200 + id) * 0.5) * 100),
      feasibility: Math.round(clamp01(0.5 + seeded(m.id, seed, 300 + id) * 0.5 - (kind === dream.kind ? dream.progress : 0) * 0.3) * 100),
      active: Math.round(w * 100) >= HOPE_MIN_STRENGTH,
      lastConsidered: 0,
    };
  };
  out.push(mk(dream.kind, 1));
  for (let i = 0; i < kinds.length && out.length < HOPE_MAX_ACTIVE + 3; i++) {
    const h = mk(kinds[i], i + 2);
    if (h.active) out.push(h);
  }
  const active = out.filter((h) => h.active).slice(0, HOPE_MAX_ACTIVE);
  const quiet = out.filter((h) => !h.active || active.indexOf(h) < 0).map((h) => ({ ...h, active: false }));
  return [...active, ...quiet];
}

/** He comes back to a hope now: true when he may, false when he was already on it in the last three months. */
export function reconsider(hopes: Hope[], id: number, month: number): { hopes: Hope[]; allowed: boolean } {
  const h = hopes.find((x) => x.id === id);
  if (!h || !h.active) return { hopes, allowed: false };
  if (h.lastConsidered > 0 && month - h.lastConsidered < HOPE_RECONSIDER_MONTHS) return { hopes, allowed: false };
  return { hopes: hopes.map((x) => (x.id === id ? { ...x, lastConsidered: month } : x)), allowed: true };
}

/**
 * What the hopes he carries do to this decision. The strongest hope that fits the subject and that he is allowed to bring up is the one
 * that pulls; `survival` is set when the situation threatens him, and then only an urgent hope (urgency 60 or more) counts at all.
 * The pull it returns is the same shape as `fitOf`, so the same 15-point cap applies: three hopes at once are not three times the pull.
 */
export function pullFromHopes(hopes: Hope[], agenda: OwnTask[], topic: Topic, month: number, survival: boolean): SelfPull | null {
  let best: Hope | null = null;
  for (const h of hopes) {
    if (!h.active) continue;
    if (DREAM_TOPIC[h.kind] !== topic) continue;
    if (survival && h.urgency < HOPE_URGENT) continue;
    if (h.lastConsidered > 0 && month - h.lastConsidered < HOPE_RECONSIDER_MONTHS) continue;
    if (!best || h.strength > best.strength) best = h;
  }
  if (!best) return null;
  const step = agenda.find((t) => t.state === 'doing');
  return { dreamFit: 1, taskFit: step ? 1 : 0.4, dreamStrength: clamp01(best.strength / 100) };
}

/**
 * The record of what moved a man. The design asks that every change of a disposition store trait, old value, new value, event id, reason
 * and timestamp; the change already carries all of that, so the book is only the place they are kept. The game owns the book the same
 * way it owns the memory of deeds: this layer fills it and reads it, and nothing else writes it.
 */
export interface TraitBook { entries: TraitChange[] }
export function newTraitBook(): TraitBook { return { entries: [] }; }
export function recordChange(book: TraitBook, change: TraitChange): TraitBook { book.entries.push(change); return book; }
/** Every change that moved one disposition, oldest first. */
export function changesOf(book: TraitBook, trait: keyof Dispositions): TraitChange[] { return book.entries.filter((e) => e.trait === trait); }
/** The same run as `throughEvents`, writing every change into the book as it goes. */
export function throughEventsInto(book: TraitBook, d: Dispositions, events: TraitEvent[]): { d: Dispositions; changes: TraitChange[] } {
  const r = throughEvents(d, events);
  for (const c of r.changes) recordChange(book, c);
  return r;
}
