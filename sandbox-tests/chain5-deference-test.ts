// Noor Al-Shaab — Chain Step 5, NB-042 (E13): player-king
// deference (NoorBrain Deference.ts, commit 14fd1b7).
// COPIED (formula + pin), ADAPTED inputs — recorded:
//   - The formula is copied VERBATIM, including the clamp01 on
//     the boldness term: -0.2 * clamp01(bold - 0.5) * 2. The
//     boldness term is SUBTRACT-ONLY (0..0.2): a shy man gains
//     no deference, a bold man loses up to 0.2. (The task's
//     rendering of the formula omits that clamp; the source
//     has it, and the verbatim copy keeps it.)
//   - grudge <- -opinionOfKing/100 (0 when the opinion is >= 0).
//     The source reads Mind.grudge[KING] — a royal-memory burden.
//     royalMemory.ts does NOT exist on this branch (the politics
//     substrate lives on sandbox/politics-decrees, unmerged), so
//     the citizen's own opinion of the king is the live record
//     of what the king's acts earned. If royalMemory ever lands,
//     the grudge input should be re-mapped to its burden.
//   - boldness <- n(ambition) = (ambitionStep + 2)/4 via
//     traitStepsOf (the NB-032 n() shape): the ambitious man is
//     bold, the content man is not.
//   - kingStanding is PINNED at 1 in the live wiring (the
//     player IS rank 1, always — the parameter stays for the
//     general case and the tests). Deference therefore falls
//     only through grudge + boldness, never through a falling
//     kingdom standing.
//   - KING_ID = 0. Genesis starts citizen ids at 1
//     (citizens.ts: `let nextId = 1`), so no citizen ever
//     carries 0 — the identity is free for the player, exactly
//     as in NoorBrain (their KING).
//   - The three contempt channels (never touch the record —
//     deference is a read-time derivation, never stored on an
//     affinity or a citizen):
//     (1) fear of the king x deference (the NB-034 stance's
//         fear, scaled when the listener IS the king);
//     (2) the complaint threshold falls with deference —
//         wired to the only complaint-about-the-king path we
//         own, the king-topic BLAME threshold in selectTopic
//         (praise still needs the full +40; contempt never
//         manufactures praise). No petition mechanic exists
//         yet; when one does, it reads deferenceToKing.
//     (3) speech length x (1 - 0.35*(1-deference)) — wired
//         into the NB-027 budget when the listener is the king.
//   - Ruler protection keyed by IDENTITY, not a rank threshold:
//     the register pin (formal to the king whatever the
//     closeness) and standingTo (the king is spoken to with
//     standing 1). The NB-019 comment's "the `who === 0` king
//     clause has no counterpart" is SUPERSEDED by this item:
//     id 0 is now the king's identity in our pair space.
//   - NB-031 reconciliation: deference reads opinionOfKing +
//     ambition and writes NOTHING to any affinity record —
//     affinityScoreBetween / applyAffinityDeltas are untouched
//     (the read-only law is asserted below).
// Run: bun sandbox-tests/chain5-deference-test.ts

import { createFreshGameState } from '../src/game/gameState';
import {
  KING_ID,
  PLAYER_STANDING,
  contemptOf,
  deferenceOf,
  isPlayer,
  registerForPair,
  speakerSnapshotOf,
  standingOf,
  standingTo,
  type ModelConversationShared,
} from '../src/game/modelWiring';
import {
  generateConversation,
  kingLengthFactor,
} from '../src/game/localModel/conversationGen';
import type { SpeakerSnapshot } from '../src/game/localModel/snapshots';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: string): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
  }
}

const NOW = 1_700_000_000_000;
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// A fresh kingdom for live citizens (no driving needed — the
// snapshot reads state fields, not a history).
const state: GameState = createFreshGameState(NOW, 4242, lcg(4242), true);
const shared = {
  citizens: state.citizens,
  cubes: state.cubes,
  totalMonths: state.totalMonths,
  eternalRecord: state.eternalRecord,
} as unknown as ModelConversationShared;

const base = state.citizens[0];
function makeCitizen(opinionOfKing: number, ambition: Citizen['traits']['ambition']): Citizen {
  return {
    ...base,
    traits: { ...base.traits, ambition },
    opinionOfKing,
    affinities: [],
  };
}
// The player-king as a listener: a Citizen-shaped test double.
// Id 0 is free (genesis starts at 1); standing reads 0, which is
// exactly the point of the pin test — formal by IDENTITY, not by
// a standing that happens to read high.
function kingDouble(): Citizen {
  return { ...base, id: 0, name: 'الملك', wealthClass: 'unemployed', affinities: [] };
}

// ── Identity + standing ─────────────────────────────────────────

{
  check('NB-042: KING_ID is 0 (free: genesis starts at 1)', KING_ID === 0, `${KING_ID}`);
  check('NB-042: PLAYER_STANDING is 1', PLAYER_STANDING === 1, `${PLAYER_STANDING}`);
  check('NB-042: isPlayer(0) is true, isPlayer(1) is false', isPlayer(0) && !isPlayer(1) && !isPlayer(7));
  check('NB-042: standingTo pins the king at 1', standingTo(0, 0.25) === 1 && standingTo(0, 0) === 1);
  check('NB-042: standingTo passes a citizen through', standingTo(3, 0.25) === 0.25);
}

// ── The formula (verbatim, incl. the subtract-only bold term) ───

{
  const neutral = makeCitizen(0, 'balanced'); // boldness 0.5
  check('NB-042: neutral man, full deference', deferenceOf(neutral) === 1, `${deferenceOf(neutral)}`);
  const grudgedBold = makeCitizen(-100, 'ambitious'); // grudge 1, boldness 1
  check('NB-042: grudge 1 + bold 1 -> 0.45', deferenceOf(grudgedBold) === 0.45, `${deferenceOf(grudgedBold)}`);
  const grudgedShy = makeCitizen(-100, 'content'); // grudge 1, boldness 0
  check(
    'NB-042: grudge 1 + bold 0 -> 0.65 (shy gains nothing: clamp01 kills the negative term)',
    deferenceOf(grudgedShy) === 0.65,
    `${deferenceOf(grudgedShy)}`,
  );
  const boldNoGrudge = makeCitizen(50, 'ambitious'); // grudge 0 (opinion >= 0), boldness 1
  check('NB-042: no grudge + bold 1 -> 0.8', deferenceOf(boldNoGrudge) === 0.8, `${deferenceOf(boldNoGrudge)}`);
  const halfGrudge = makeCitizen(-50, 'balanced');
  check('NB-042: grudge 0.5, neutral boldness -> 0.825', deferenceOf(halfGrudge) === 0.825, `${deferenceOf(halfGrudge)}`);
  check(
    'NB-042: a failing kingdom clamps deference at 0, never below',
    deferenceOf(grudgedBold, 0) === 0,
    `${deferenceOf(grudgedBold, 0)}`,
  );
  check('NB-042: contempt is 1 - deference', contemptOf(grudgedBold) === 0.55, `${contemptOf(grudgedBold)}`);
  check('NB-042: contempt of the neutral man is 0', contemptOf(neutral) === 0);
}

// ── The register pin (identity, not a threshold) ─────────────────

{
  // An old friend of the king: closeness 1.0 to id 0, standing 0.
  const oldFriend = { ...makeCitizen(0, 'balanced'), affinities: [{ citizenId: 0, score: 80, closeness: 1 } as never] };
  check(
    'NB-042: an old friend still addresses the king formally',
    registerForPair(oldFriend, kingDouble()) === 'formal',
    registerForPair(oldFriend, kingDouble()),
  );
  // NB-019 unchanged for non-king listeners.
  const closeFriend = { ...makeCitizen(0, 'balanced'), affinities: [{ citizenId: base.id, score: 80, closeness: 0.9 } as never] };
  const lowListener = { ...base, wealthClass: 'unemployed' as const, affinities: [] };
  check(
    'NB-042: a close low-rank citizen is still spoken to colloquially (NB-019 intact)',
    registerForPair(closeFriend, lowListener) === 'colloquial',
    registerForPair(closeFriend, lowListener),
  );
  const highListener = { ...base, wealthClass: 'investor' as const, affinities: [] };
  check(
    'NB-042: a high-rank non-king listener is still formal by standing (NB-019 intact)',
    registerForPair(closeFriend, highListener) === 'formal',
    registerForPair(closeFriend, highListener),
  );
}

// ── Read-only law + snapshot wiring ──────────────────────────────

{
  const c = makeCitizen(-60, 'driven');
  const before = JSON.stringify(c);
  const d = deferenceOf(c);
  check('NB-042: deferenceOf never mutates the citizen', JSON.stringify(c) === before && d > 0 && d < 1);
  const other = state.citizens[1];
  const snap = speakerSnapshotOf(c, other, shared);
  check('NB-042: the snapshot carries deferenceToKing', snap.deferenceToKing === d, `${snap.deferenceToKing} vs ${d}`);
  check('NB-042: listenerIsPlayer is false for a citizen listener', snap.listenerIsPlayer === false);
  check('NB-042: speakerSnapshotOf never mutates the citizen', JSON.stringify(c) === before);
  const snapKing = speakerSnapshotOf(c, kingDouble(), shared);
  check('NB-042: listenerIsPlayer is true for the king', snapKing.listenerIsPlayer === true);
  check(
    'NB-042: the register to the king is formal on the snapshot',
    snapKing.registerToListener === 'formal',
    snapKing.registerToListener,
  );
  // Fear channel: the SAME man, two opinions, one king listener.
  // Same traits + same listener => same dispositions, same
  // fright, same trust — so the fear ratio IS the deference
  // ratio (0.65 : 1.0 for opinion -100 vs 0, 'balanced').
  const low = state.citizens.find((x) => standingOf(x) < 1) ?? state.citizens[0];
  const a = { ...low, traits: { ...low.traits, ambition: 'balanced' as const }, opinionOfKing: -100, affinities: [] };
  const b = { ...low, traits: { ...low.traits, ambition: 'balanced' as const }, opinionOfKing: 0, affinities: [] };
  const fearA = speakerSnapshotOf(a, kingDouble(), shared).speechStance?.fear ?? NaN;
  const fearB = speakerSnapshotOf(b, kingDouble(), shared).speechStance?.fear ?? NaN;
  check(
    'NB-042: fear of the king scales with deference (contempt makes him franker)',
    Number.isFinite(fearA) && fearB > 0 && Math.abs(fearA / fearB - 0.65) < 1e-9,
    `fearA=${fearA} fearB=${fearB} ratio=${fearB ? fearA / fearB : '—'}`,
  );
}

// ── Hand-built snapshots: complaint threshold + length ───────────

function snap(over: Partial<SpeakerSnapshot> & { id: number; name: string }): SpeakerSnapshot {
  return {
    gender: 'm',
    traitSteps: { sociability: 1, generosity: 0, ambition: 0, honesty: 1, piety: 0 } as SpeakerSnapshot['traitSteps'],
    mood: 30,
    needs: [],
    memories: [],
    priors: [],
    opinions: [],
    affinityToListener: 0,
    closenessToListener: 0,
    distanceToListener: 1,
    registerToListener: 'plain',
    illnessNameAr: null,
    jobLabelAr: 'الخبّاز',
    wealth: 100,
    opinionOfKing: 0,
    ...over,
  } as SpeakerSnapshot;
}
const CTX = { placeLabelAr: 'المخبز', placeKind: 'bakery', timeOfDay: 'morning' as const, month: 12 };
const LISTENER = snap({ id: 12, name: 'سارة الحربي', mood: 0, jobLabelAr: 'الخبّاز' });
function medium(closeness: number, extra: Partial<SpeakerSnapshot> = {}): SpeakerSnapshot {
  return snap({
    id: 11,
    name: 'أحمد النجدي',
    closenessToListener: closeness,
    distanceToListener: 1 - closeness,
    registerToListener: closeness > 0.6 ? 'colloquial' : 'plain',
    ...extra,
  });
}

{
  // Complaint threshold: blame at -40 x deference.
  const t1 = generateConversation(snap({ id: 11, name: 'أحمد النجدي', opinionOfKing: -25, deferenceToKing: 0.5 }), LISTENER, CTX);
  check('NB-042: opinion -25 with deference 0.5 complains about the king (threshold -20)', t1.topicKind === 'king', t1.topicKind);
  const t2 = generateConversation(snap({ id: 11, name: 'أحمد النجدي', opinionOfKing: -25, deferenceToKing: 1 }), LISTENER, CTX);
  check('NB-042: opinion -25 with full deference does not (threshold -40)', t2.topicKind !== 'king', t2.topicKind);
  const t3 = generateConversation(snap({ id: 11, name: 'أحمد النجدي', opinionOfKing: -45, deferenceToKing: 1 }), LISTENER, CTX);
  check('NB-042: opinion -45 with full deference still complains (legacy threshold)', t3.topicKind === 'king', t3.topicKind);
  const t4 = generateConversation(snap({ id: 11, name: 'أحمد النجدي', opinionOfKing: 45, deferenceToKing: 0.5 }), LISTENER, CTX);
  check('NB-042: praise still needs the full +40 (contempt never manufactures praise)', t4.topicKind === 'king', t4.topicKind);
  const t5 = generateConversation(snap({ id: 11, name: 'أحمد النجدي', opinionOfKing: -25 }), LISTENER, CTX);
  check('NB-042: no deference on the snapshot keeps the legacy -40 threshold', t5.topicKind !== 'king', t5.topicKind);
}

{
  // Length channel: the NB-027 target x (1 - 0.35*(1-deference))
  // when — and only when — the listener is the king.
  check('NB-042: kingLengthFactor(1) is 1', kingLengthFactor(1) === 1, `${kingLengthFactor(1)}`);
  check('NB-042: kingLengthFactor(0.5) is 0.825', kingLengthFactor(0.5) === 0.825, `${kingLengthFactor(0.5)}`);
  check('NB-042: kingLengthFactor(0) is 0.65', kingLengthFactor(0) === 0.65, `${kingLengthFactor(0)}`);
  const toKingLow = generateConversation(medium(0, { listenerIsPlayer: true, deferenceToKing: 0.5 }), LISTENER, CTX);
  check(
    'NB-042: speech to a failing king is shorter (27 -> 22)',
    toKingLow.length?.target === 22,
    JSON.stringify(toKingLow.length),
  );
  const toKingFull = generateConversation(medium(0, { listenerIsPlayer: true, deferenceToKing: 1 }), LISTENER, CTX);
  check('NB-042: speech to a respected king keeps the full target', toKingFull.length?.target === 27, JSON.stringify(toKingFull.length));
  const toCitizen = generateConversation(medium(0), LISTENER, CTX);
  check('NB-042: speech to a citizen keeps the full target', toCitizen.length?.target === 27, JSON.stringify(toCitizen.length));
  const toFormalCitizen = generateConversation(
    medium(0, { registerToListener: 'formal' }),
    LISTENER,
    CTX,
  );
  check(
    'NB-042: a formal-register CITIZEN gets no shortening (identity, not register)',
    toFormalCitizen.length?.target === 27,
    JSON.stringify(toFormalCitizen.length),
  );
}

console.log(`\n==== NB-042 DEFERENCE RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
