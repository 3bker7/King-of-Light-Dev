// Noor Al-Shaab — Chain Step 5, NB-043 (E14): grammar checks as
// constraints (NoorBrain Grammar.ts, commit af4c6ac).
// COPIED checkGrammar + featuresOf VERBATIM (attributed, NB-043
// cited in the code), ADAPTED only where our tree has no
// counterpart:
//   - The `meaning` param: the source reads NoorBrain's Intent
//     ({act, stance}); our gate passes {act} derived from the
//     output's own components — 'ask' when line 1 carries
//     'ask:listenerState', nothing otherwise. Lines 2-3 are
//     never questions in our generator, so the QST rule can
//     only fire on line 1, and only when the line was MEANT to
//     ask but carries no question word and no question mark.
//   - The checkLine convenience (Utterance-based) is DROPPED:
//     our entry point is grammarGateVerdict over a
//     ConversationOutput, not a bare utterance.
//   - The six checks read from the line surface, no lexicon:
//     AGR person/number agreement (pronoun + adjacent present
//     verb), NEG ما...ش licensing, QST question marking, BND-04
//     clause completion, BND-01..03 max 2 independent clauses.
// FALSE-POSITIVE GATE (the commission): Instinct measured the
// checks catching 25/33 corrupted lines but WRONGLY flagging 15
// real lines — so a failure is FLAG-FOR-REDRAW (same as NB-013),
// the false-positive rate is MEASURED on our own generated
// lines (the sweep below + the battery re-measure), and a
// failure NEVER hard-silences valid speech: when no re-draw
// passes, the picked output ships anyway, flagged.
// Wiring: applyGrammarLayer runs AFTER pickGatedConversation
// in generateModelConversationForPair. Only a LINE-1 failure is
// redraw-able (the attempt seed moves line-1 picks only —
// NB-028; lines 2-3 are a deterministic frame no redraw can
// change), so a line-2/3 failure ships flagged at once. A
// re-draw must pass novelty (NB-028 fingerprint), truth
// (NB-013) AND meaning (NB-022) again before it ships.
// Run: bun sandbox-tests/chain5-grammar-gate-test.ts

import { createFreshGameState } from '../src/game/gameState';
import { setLearningEnabled } from '../src/game/priors';
import {
  applyGrammarLayer,
  checkGrammar,
  generateModelMonthlyConversations,
  grammarFeaturesOf,
  grammarGateVerdict,
  meaningNamesInput,
  speakerSnapshotOf,
  type ModelConversationShared,
} from '../src/game/modelWiring';
import { generateConversation } from '../src/game/localModel/conversationGen';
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

// ── Ported fixtures: the source's own test lines verify the copy ──

{
  const ok = (t: string) => checkGrammar(t).pass;
  const bad = (t: string, rule: string) => checkGrammar(t).rules.some((r) => r.startsWith(rule));
  for (const [line, what] of [
    ['مولاي، أرجو أن تنظر في الالتماس', 'a formal request to the king'],
    ['ممكن تساعدني في طلب المعاش؟', 'a polite request'],
    ['أنا مش موافق على السعر ده', 'a negated nominal sentence'],
    ['ادفع اللي عليك يا فلاح', 'a command'],
    ['إنت بعت الأرض لمين؟', 'a question'],
    ['أمرك يا سيدي، هجيب الورق', 'a deferential answer'],
    ['إحنا بنزرع خضار ف جنينتنا.', 'first person plural present'],
    ['مفيش فلوس', 'negated existence with its own ش'],
    ['مظنش إنه جاي', 'a ش negation with no ما, which Egyptian allows'],
  ] as [string, string][]) check(`NB-043 ported: accepts ${what}`, ok(line), line);
  check('NB-043 ported: person هو with a بت verb', bad('هو بتروح السوق', 'AGR'));
  check('NB-043 ported: person أنا with a بت verb', bad('أنا بتاكل', 'AGR'));
  check('NB-043 ported: number إنتوا with a singular verb', bad('إنتوا بتروح', 'AGR'));
  check('NB-043 ported: negation ما with a present verb and no ش', bad('ما بدفع الضرائب', 'NEG'));
  check('NB-043 ported: negation two in one clause', bad('مش عارف وأنا ما دفعتش', 'NEG-03'));
  check('NB-043 ported: clause ends on a word needing a complement', bad('أرجو يوضع يا عم رجب ذلك أن', 'BND-04'));
  check('NB-043 ported: more than 2 independent clauses', bad('هو قال وأنا قلت وإحنا قعدنا وهو مشي', 'BND-01'));
  check('NB-043 ported: a question word with no mark passes (spoken Egyptian asks by intonation)', ok('مين رفض الطلب'));
  check(
    'NB-043 ported: a line meant to ask with no marker at all fails',
    !checkGrammar('أنا مش فاهم', { act: 'ask' }).pass,
  );
  const v = checkGrammar('هو بتروح السوق');
  check('NB-043 ported: a failed line carries no corrected text', !('text' in v) && !('fixed' in v));
  check(
    'NB-043 ported: a failed line still reports what was read off it',
    grammarFeaturesOf('هو بتروح السوق').subject === 'هو' && grammarFeaturesOf('هو بتروح السوق').presentVerb === 'بتروح',
  );
}

// ── Hand-built snapshots + the gate on our outputs ───────────────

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
const LI = snap({ id: 12, name: 'سارة الحربي', mood: 0, jobLabelAr: 'الخبّاز' });
const SP = snap({ id: 11, name: 'أحمد النجدي' });

{
  const out = generateConversation(SP, LI, CTX);
  const gv = grammarGateVerdict(out);
  check('NB-043: a generated conversation passes the grammar gate', gv.ok && gv.failures.length === 0, JSON.stringify(gv.failures));
  // A fabricated failing line 1 (AGR) is caught and named.
  const badOut = {
    ...out,
    lines: out.lines.map((l, i) =>
      i === 0 ? { ...l, textAr: 'هو بتروح السوق' } : l,
    ),
  };
  const gvBad = grammarGateVerdict(badOut);
  check(
    'NB-043: a corrupted line 1 fails with its rule id',
    !gvBad.ok && gvBad.failures.some((f) => f.line === 0 && f.rules.some((r) => r.startsWith('AGR'))),
    JSON.stringify(gvBad.failures),
  );
  // The act derivation: strip the '؟' from a line that MEANT to
  // ask (it still carries 'ask:listenerState') — QST must fire.
  // (No closeness on the snapshot => the NB-027 budget does not
  // run, so the trait-gated question certainly ships.)
  const asked = generateConversation(
    snap({ id: 11, name: 'أحمد النجدي', closenessToListener: undefined, distanceToListener: undefined, registerToListener: undefined, traitSteps: { sociability: 2, generosity: 0, ambition: 0, honesty: 1, piety: 0 } as SpeakerSnapshot['traitSteps'] }),
    LI,
    CTX,
  );
  const hasAsk = asked.lines[0].components.includes('ask:listenerState') && asked.lines[0].textAr.includes('؟');
  const stripped = {
    ...asked,
    lines: asked.lines.map((l, i) => (i === 0 ? { ...l, textAr: l.textAr.replace('؟', '') } : l)),
  };
  const gvQ = grammarGateVerdict(stripped);
  check(
    'NB-043: a line meant to ask with its mark stripped fails QST (the act is derived from the components)',
    hasAsk && !gvQ.ok && gvQ.failures.some((f) => f.line === 0 && f.rules.some((r) => r.startsWith('QST'))),
    `hasAsk=${hasAsk} ${JSON.stringify(gvQ.failures)}`,
  );
  // A failing line 2 is caught on line 2 (not line 1).
  const badLine2 = {
    ...out,
    lines: out.lines.map((l, i) => (i === 1 ? { ...l, textAr: 'هو بتروح السوق' } : l)),
  };
  const gv2 = grammarGateVerdict(badLine2);
  check(
    'NB-043: a corrupted line 2 fails on line 2',
    !gv2.ok && gv2.failures.some((f) => f.line === 1),
    JSON.stringify(gv2.failures),
  );
}

// ── False-positive sweep: all seven topic kinds x bands ──────────

{
  const cases: [string, SpeakerSnapshot][] = [
    ['illness', snap({ id: 11, name: 'أحمد النجدي', illnessNameAr: 'الحمى' })],
    ['memory', snap({ id: 11, name: 'أحمد النجدي', memories: [{ kind: 'job_gained', month: 11, valence: 15 }] })],
    ['need', snap({ id: 11, name: 'أحمد النجدي', needs: [{ key: 'food', level: 90 }] })],
    ['prior', snap({ id: 11, name: 'أحمد النجدي', priors: [{ contextKey: 'venue:3', weight: 50, evidence: 5 }] })],
    ['king', snap({ id: 11, name: 'أحمد النجدي', opinionOfKing: 50 })],
    ['job', snap({ id: 11, name: 'أحمد النجدي' })],
    ['smalltalk', snap({ id: 11, name: 'أحمد النجدي', jobLabelAr: null })],
    ['warm-close', snap({ id: 11, name: 'أحمد النجدي', closenessToListener: 0.9, distanceToListener: 0.1, registerToListener: 'colloquial', traitSteps: { sociability: 2, generosity: 2, ambition: 1, honesty: 2, piety: 2 } as SpeakerSnapshot['traitSteps'], mood: 80 })],
  ];
  let total = 0;
  let flagged = 0;
  const flaggedLines: string[] = [];
  for (const [name, sp] of cases) {
    const out = generateConversation(sp, LI, CTX);
    const gv = grammarGateVerdict(out);
    total += out.lines.length;
    for (const f of gv.failures) {
      flagged++;
      flaggedLines.push(`${name} line ${f.line + 1}: "${out.lines[f.line].textAr}" -> ${JSON.stringify(f.rules)}`);
    }
  }
  console.log(`  (FP sweep: ${total} generated lines, ${flagged} flagged — rate ${(100 * flagged / total).toFixed(1)}%)`);
  for (const f of flaggedLines) console.log(`  (flagged ${f})`);
  check('NB-043 FP sweep: our own generated lines are never flagged (rate 0)', flagged === 0, `${flagged}/${total} flagged`);
}

// ── applyGrammarLayer: redraw, never hard-silence ────────────────

const NOW = 1_700_000_000_000;
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
{
  const state: GameState = createFreshGameState(NOW, 4242, lcg(4242), true);
  const shared = {
    citizens: state.citizens,
    cubes: state.cubes,
    totalMonths: state.totalMonths,
    eternalRecord: state.eternalRecord,
  } as unknown as ModelConversationShared;
  const a = state.citizens[0];
  const b = state.citizens[1];
  const snapA = speakerSnapshotOf(a, b, shared);
  const snapB = speakerSnapshotOf(b, a, shared);
  const place = { placeThemeId: 'bakery' as const, placeLabelAr: 'المخبز', placeKind: 'bakery' };
  const training = new Set<string>();
  const names = meaningNamesInput(shared, a, b, place, []);
  const picked = {
    output: generateConversation(snapA, snapB, CTX),
    speaker: snapA,
    listener: snapB,
    redrawn: false,
    firstFailures: [] as readonly string[],
  };
  // Clean: passes through unchanged.
  const clean = applyGrammarLayer(picked, CTX, place, training, names);
  check('NB-043 layer: a clean output ships untouched', !clean.redrawn && !clean.flagged && clean.output === picked.output);
  // Line-1 failure: re-drawn (a real generator draw ships).
  const badLine1 = {
    ...picked,
    output: {
      ...picked.output,
      lines: picked.output.lines.map((l, i) => (i === 0 ? { ...l, textAr: 'هو بتروح السوق' } : l)),
    },
  };
  const redrawn = applyGrammarLayer(badLine1, CTX, place, training, names);
  check(
    'NB-043 layer: a line-1 failure is redrawn, not silenced',
    redrawn.redrawn && !redrawn.flagged && redrawn.output.lines[0].textAr !== 'هو بتروح السوق',
    redrawn.output.lines[0].textAr,
  );
  check(
    'NB-043 layer: the redrawn output passes the grammar gate',
    grammarGateVerdict(redrawn.output).ok,
    JSON.stringify(grammarGateVerdict(redrawn.output).failures),
  );
  // Line-2 failure: unfixable by redraw (the attempt seed moves
  // line-1 picks only) — ships anyway, flagged, never silenced.
  const badLine2 = {
    ...picked,
    output: {
      ...picked.output,
      lines: picked.output.lines.map((l, i) => (i === 1 ? { ...l, textAr: 'هو بتروح السوق' } : l)),
    },
  };
  const shippedAnyway = applyGrammarLayer(badLine2, CTX, place, training, names);
  check(
    'NB-043 layer: a line-2 failure ships anyway, flagged (never hard-silences valid speech)',
    !shippedAnyway.redrawn && shippedAnyway.flagged && shippedAnyway.output === badLine2.output,
    JSON.stringify(shippedAnyway),
  );
  check(
    'NB-043 layer: the flagged output still carries its failures for the report',
    shippedAnyway.failures.some((f) => f.line === 1 && f.rules.some((r) => r.startsWith('AGR'))),
    JSON.stringify(shippedAnyway.failures),
  );
}

// ── gateStats shape (a driven month reads the monthly path) ─────

{
  setLearningEnabled(true);
  const state: GameState = createFreshGameState(NOW, 777, lcg(777), true);
  const res = generateModelMonthlyConversations({
    citizens: state.citizens,
    cubes: state.cubes,
    totalMonths: state.totalMonths,
    eternalRecord: state.eternalRecord,
    world: { month: state.totalMonths, population: state.citizens.length, latestBalance: null },
  } as never);
  const g = res.gateStats as unknown as {
    checked: number;
    shipped: number;
    redrawn: number;
    silenced: number;
    grammar?: { checked: number; redrawn: number; flagged: number };
  };
  check(
    'NB-043 gateStats: the grammar counters exist',
    g.grammar !== undefined && typeof g.grammar.checked === 'number' && typeof g.grammar.redrawn === 'number' && typeof g.grammar.flagged === 'number',
    JSON.stringify(g),
  );
  // The monthly path is empty in real play (the age-gate finding:
  // no pair reaches the gate), so all counters read 0 here —
  // exactly like the NB-013 counters on the same call.
  check(
    'NB-043 gateStats: all zero on an empty monthly path (no pair reaches any gate)',
    g.grammar !== undefined && g.grammar.checked === 0 && g.grammar.redrawn === 0 && g.grammar.flagged === 0 && g.checked === 0,
    JSON.stringify(g),
  );
  setLearningEnabled(true);
}

console.log(`\n==== NB-043 GRAMMAR GATE RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
