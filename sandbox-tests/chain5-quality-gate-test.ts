// Noor Al-Shaab — Chain Step 5, NB-013 (owner-approved partial
// link from the NoorBrain harvest, 2026-12-05): the QUALITY GATE
// for E5's conversation adapter — redraw-or-silence. Before any
// generated conversation ships to a citizen's book, it passes a
// check set adapted to OUR honest-text law (the Chain-4 ع-series
// defects):
//   (i)   every factual claim traces to real state (the cited
//         facts exist in the speaker snapshot, at the generator's
//         own thresholds);
//   (ii)  no invented numbers (any digit run in the text must come
//         from a snapshot-derived string);
//   (iii) speaker/theme consistency (line speakers are the pair;
//         an addressed name / referenced place actually appears);
//   (iv)  the stated topic matches the actual decision weights
//         (the snapshot's strongest fact by the generator's tier
//         law — the conversation's «لماذا؟»);
//   (v)   no text for a state that did not occur (i)+(iv) together;
//   (vi)  silence is a valid output.
// A failing conversation is REDRAWN once (the other direction);
// failing again => SILENCE (the pair writes no record), never a
// softened lie.
// Run: bun sandbox-tests/chain5-quality-gate-test.ts
import { createFreshGameState } from '../src/game/gameState';
import {
  buildWorldSnapshot,
  conversationQualityGate,
  generateModelConversationForPair,
  generateModelMonthlyConversations,
  pickGatedConversation,
  speakerSnapshotOf,
  type ModelConversationPlace,
} from '../src/game/modelWiring';
import { generateConversation } from '../src/game/localModel/conversationGen';
import type { ConversationOutput } from '../src/game/localModel/snapshots';
import type { Citizen, Cube } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const MONTH = 40;
const base = createFreshGameState(1_700_000_000_000, 4242);
const cubes: Cube[] = base.cubes;
const shared = { citizens: base.citizens, cubes, totalMonths: MONTH, eternalRecord: base.eternalRecord };

const fluIllness = {
  diseaseId: 'flu' as const,
  contractedMonth: MONTH - 1,
  monthsSick: 1,
  stage: 1 as const,
  treatedMonths: 0,
  origin: 'contagion' as const,
};

let hid = 950000;
function adult(over: Partial<Citizen>): Citizen {
  const src = base.citizens[0];
  return {
    ...src,
    birthMonth: MONTH - 30 * 12,
    householdId: hid++,
    spouseId: null,
    parentIds: null,
    homeCubeId: 1,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    preferredVenueCubeId: null,
    memories: [],
    needHistory7: [],
    priors: undefined,
    affinities: undefined,
    illness: null,
    conversationLog: undefined,
    ...over,
  } as Citizen;
}

const illSpeaker = adult({ id: 601, name: 'ليلى', illness: fluIllness });
const healthyListener = adult({ id: 602, name: 'عمر' });
const place: ModelConversationPlace = { placeThemeId: 'bakery', placeLabelAr: 'المخبز', placeKind: 'work' };

const illSnap = speakerSnapshotOf(illSpeaker, healthyListener, shared);
const healthySnap = speakerSnapshotOf(healthyListener, illSpeaker, shared);
const truthful: ConversationOutput = generateConversation(illSnap, healthySnap, {
  placeLabelAr: place.placeLabelAr,
  placeKind: place.placeKind,
  timeOfDay: 'morning',
  month: MONTH,
});

// ── (truth) A truthful conversation passes untouched ──────────────

{
  const verdict = conversationQualityGate(truthful, illSnap, healthySnap, place);
  check('NB-013: a truthful conversation passes the gate', verdict.ok, verdict.failures.join('; '));
  const picked = pickGatedConversation([{ output: truthful, speaker: illSnap, listener: healthySnap }], place);
  check(
    'NB-013: a passing first candidate ships as-is (same object, no redraw)',
    picked !== null && picked.output === truthful && picked.redrawn === false,
  );
}

// ── (i) A seeded lying line is caught: a claim with no state ──────

{
  const lying: ConversationOutput = {
    lines: [{ speakerId: healthyListener.id, textAr: 'أنا مريض منذ أيام، لا أقوى على العمل.', components: ['fact:illness'] }],
    topicKind: 'illness',
    citedFacts: ['illness'],
    structureSignature: 'fact:illness',
  };
  const verdict = conversationQualityGate(lying, healthySnap, illSnap, place);
  check(
    'NB-013: a healthy speaker claiming illness is caught (fact does not trace)',
    !verdict.ok && verdict.failures.length > 0,
    verdict.failures.join('; '),
  );
  const picked = pickGatedConversation([{ output: lying, speaker: healthySnap, listener: illSnap }], place);
  check('NB-013: a single lying candidate with no redraw left => silence', picked === null);
}

// ── (i) The listener citation traces to the LISTENER ─────────────
// Found live by the E5 battery: a generous speaker offers help
// with the listener's urgent need and the generator cites
// `listenerNeed:<key>` — a fact of the LISTENER's snapshot. The
// gate must trace it there, not reject a truthful line.

{
  const generous = adult({
    id: 603,
    name: 'كريم',
    traits: { ...base.citizens[0].traits, generosity: 'generous' as const },
  });
  const needy = adult({ id: 604, name: 'سالم', homeCubeId: null, housingRequestMonth: MONTH - 1 });
  const gSnap = speakerSnapshotOf(generous, needy, shared);
  const nSnap = speakerSnapshotOf(needy, generous, shared);
  const out = generateConversation(gSnap, nSnap, {
    placeLabelAr: place.placeLabelAr,
    placeKind: place.placeKind,
    timeOfDay: 'evening',
    month: MONTH,
  });
  check(
    'NB-013: the generous-speaker output really cites the listener need',
    out.citedFacts.some((f) => f.startsWith('listenerNeed:')),
    out.citedFacts.join(','),
  );
  check(
    'NB-013: a truthful listenerNeed citation passes the gate (traced to the listener)',
    conversationQualityGate(out, gSnap, nSnap, place).ok,
    conversationQualityGate(out, gSnap, nSnap, place).failures.join('; '),
  );
  const forged: ConversationOutput = {
    ...out,
    citedFacts: [...out.citedFacts, 'listenerNeed:food'],
  };
  check(
    'NB-013: a forged listenerNeed citation (no such urgent need) is caught',
    !conversationQualityGate(forged, gSnap, nSnap, place).ok,
  );
}

// ── (ii) Invented numbers are caught ──────────────────────────────

{
  const withNumber: ConversationOutput = {
    ...truthful,
    lines: truthful.lines.map((l, i) =>
      i === 0 ? { ...l, textAr: `${l.textAr} ودفعت 500 قطعة ذهب` } : l,
    ),
  };
  const verdict = conversationQualityGate(withNumber, illSnap, healthySnap, place);
  check('NB-013: an invented number in the text is caught', !verdict.ok, verdict.failures.join('; '));
}

// ── (iii) Speaker / place consistency ─────────────────────────────

{
  const wrongSpeaker: ConversationOutput = {
    ...truthful,
    lines: truthful.lines.map((l, i) => (i === 0 ? { ...l, speakerId: 999999 } : l)),
  };
  check(
    'NB-013: a line spoken by a stranger is caught',
    !conversationQualityGate(wrongSpeaker, illSnap, healthySnap, place).ok,
  );
  const placeLie: ConversationOutput = {
    lines: [
      {
        speakerId: illSpeaker.id,
        textAr: 'صباح الخير. كلام بلا مكان.',
        components: ['greet:morning:warm:soc0', 'placeRef:work'],
      },
    ],
    topicKind: 'smalltalk',
    citedFacts: ['affinity'],
    structureSignature: 'greet|placeRef',
  };
  // The ill speaker's strongest fact is illness, so this output
  // ALSO breaks (iv); either way it must not pass.
  check(
    'NB-013: a place reference without the place in the text is caught',
    !conversationQualityGate(placeLie, illSnap, healthySnap, place).ok,
  );
}

// ── (iv) The stated topic must match the actual weights ───────────

{
  const topicLie: ConversationOutput = {
    lines: [{ speakerId: illSpeaker.id, textAr: 'صباح الخير، يوم جميل للحديث العابر.', components: ['greet:morning:neutral:soc0'] }],
    topicKind: 'smalltalk',
    citedFacts: ['affinity'],
    structureSignature: 'greet',
  };
  const verdict = conversationQualityGate(topicLie, illSnap, healthySnap, place);
  check(
    'NB-013: smalltalk claimed while illness is the strongest fact is caught (لماذا؟ truthfulness)',
    !verdict.ok,
    verdict.failures.join('; '),
  );
}

// ── Redraw-or-silence at the flow level ───────────────────────────

{
  const lying: ConversationOutput = {
    lines: [{ speakerId: healthyListener.id, textAr: 'أنا مريض منذ أيام.', components: ['fact:illness'] }],
    topicKind: 'illness',
    citedFacts: ['illness'],
    structureSignature: 'fact:illness',
  };
  const picked = pickGatedConversation(
    [
      { output: lying, speaker: healthySnap, listener: illSnap },
      { output: truthful, speaker: illSnap, listener: healthySnap },
    ],
    place,
  );
  check(
    'NB-013: first candidate fails => redrawn once, the truthful redraw ships',
    picked !== null && picked.output === truthful && picked.redrawn === true,
  );
  const silenced = pickGatedConversation(
    [
      { output: lying, speaker: healthySnap, listener: illSnap },
      { output: lying, speaker: healthySnap, listener: illSnap },
    ],
    place,
  );
  check('NB-013: both directions fail => silence (no line ships)', silenced === null);
}

// ── Integration: the pair path and the monthly path carry the gate ─

{
  const gen = generateModelConversationForPair(illSpeaker, healthyListener, place, shared);
  check('NB-013: the live pair path ships the truthful conversation', gen !== null);
  if (gen) {
    const sp = speakerSnapshotOf(gen.speaker, gen.listener, shared);
    const li = speakerSnapshotOf(gen.listener, gen.speaker, shared);
    check(
      'NB-013: the shipped pair output passes the gate on re-check',
      conversationQualityGate(gen.output, sp, li, place).ok,
    );
  }

  const crew = [700, 701, 702].map((id) =>
    adult({ id, name: `عامل${id}`, jobCubeId: 7, jobSlot: 0, jobThemeId: 'bakery' }),
  );
  const res = generateModelMonthlyConversations({
    citizens: crew,
    cubes,
    warehouse: base.warehouse,
    prices: base.prices,
    totalMonths: MONTH,
    eternalRecord: [],
    world: buildWorldSnapshot({ totalMonths: MONTH - 1, citizens: crew, mizanSnapshots: [] }),
  });
  check(
    'NB-013: monthly gate stats — truthful generation ships, nothing silenced',
    res.gateStats.silenced === 0 && res.gateStats.shipped === res.conversations.length && res.gateStats.checked >= res.conversations.length,
    JSON.stringify(res.gateStats),
  );
}

console.log(`\n==== NB-013 QUALITY GATE RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail > 0 ? 1 : 0);
