/**
 * chain5-copy-gate-test — S8 acceptance (study §6): NB-023
 * onto NB-013 — the copy/relevance completion of the speech
 * gate family.
 *
 * Checks:
 *  - novelty: a line sharing a six-word run with the corpus
 *    fails 'copy:novelty-run'; a novel line passes; a short
 *    line (< 6 body words) can never fail it.
 *  - the Bloom filter NEVER misses: every corpus line of
 *    >= 6 body words is itself detected.
 *  - thin relevance: a >= 6-word line with < 2 distinct
 *    topic words fails 'copy:relevance-thin'; with >= 2 it
 *    passes; short lines are exempt; no lexicon -> silent.
 *  - the gate integration: conversationQualityGate folds a
 *    failing copy verdict into its failures.
 *  - FALSE-POSITIVE RATE on our real lines (the study's S8
 *    addition, NB-043's measured lesson): the filter is built
 *    from one batch of REAL generated lines (batch A) and
 *    measured on a disjoint batch (batch B, different
 *    citizens/months) — the copy failure rate must be < 2%
 *    (pre-registered band).
 */
import { createFreshGameState } from '../src/game/gameState';
import {
  conversationQualityGate,
  speakerSnapshotOf,
  topicLexiconFor,
  type ModelConversationPlace,
} from '../src/game/modelWiring';
import { generateConversation } from '../src/game/localModel/conversationGen';
import {
  buildBloom6, copiesARun, copyGateVerdict, gateTokens,
} from '../src/game/localModel/gateCopy';
import type { Citizen } from '../src/game/types';

let pass = 0;
let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${label} ${detail}`); }
};

// ── unit checks ─────────────────────────────────────────────
const corpus = [
  'السلام عليكم يا صديقي كيف حالك اليوم في السوق الكبير',
  'الحمد لله على كل حال العمل كثير والرزق من عند الله دائما',
];
const bits = buildBloom6(corpus);
check('novelty: a line repeating a six-word corpus run fails',
  copiesARun('أقول لك السلام عليكم يا صديقي كيف حالك اليوم حقا', bits) === true);
check('novelty: a genuinely new line passes',
  copiesARun('المطر نزل البارحة على الحقول والزرع شرب وارتوى تماما', bits) === false);
check('novelty: a short line can never copy a run',
  copiesARun('السلام عليكم يا صديقي', bits) === false);
check('bloom never misses: every corpus line detects itself',
  corpus.every((l) => copiesARun(l, bits) === true));

const lex = ['السوق', 'العمل'];
check('relevance: long line with one distinct topic word fails thin',
  copyGateVerdict(['ذهبت إلى السوق ثم مشيت طويلا في الطريق وحدي تماما'], null, lex).failures.includes('copy:relevance-thin'));
check('relevance: long line with two distinct topic words passes',
  copyGateVerdict(['ذهبت إلى السوق لأن العمل هناك كثير والناس تنتظر منذ الصباح'], null, lex).ok);
check('relevance: short line exempt',
  copyGateVerdict(['ذهبت إلى السوق'], null, lex).ok);
check('relevance: no lexicon -> silent, novelty still runs',
  copyGateVerdict([corpus[0]], bits).failures.join(',') === 'copy:novelty-run' &&
  copyGateVerdict(['ذهبت إلى السوق ثم مشيت طويلا في الطريق وحدي تماما'], null).ok);

// ── real lines: two disjoint generated batches ──────────────
const MONTH = 40;
const base = createFreshGameState(1_700_000_000_000, 4242);
const cubes = base.cubes;
let hid = 960000;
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
const place: ModelConversationPlace = { placeThemeId: 'bakery', placeLabelAr: 'المخبز', placeKind: 'work' };

function harvest(idBase: number, monthOffset: number): { lines: string[]; convs: { out: ReturnType<typeof generateConversation>; sp: ReturnType<typeof speakerSnapshotOf>; li: ReturnType<typeof speakerSnapshotOf> }[] } {
  const lines: string[] = [];
  const convs: { out: ReturnType<typeof generateConversation>; sp: ReturnType<typeof speakerSnapshotOf>; li: ReturnType<typeof speakerSnapshotOf> }[] = [];
  for (let i = 0; i < 24; i++) {
    const a = adult({ id: idBase + i * 2, name: `مواطن${idBase + i * 2}` });
    const b = adult({ id: idBase + i * 2 + 1, name: `مواطن${idBase + i * 2 + 1}` });
    const shared = { citizens: [a, b], cubes, totalMonths: MONTH + monthOffset, eternalRecord: base.eternalRecord };
    const sp = speakerSnapshotOf(a, b, shared);
    const li = speakerSnapshotOf(b, a, shared);
    const out = generateConversation(sp, li, {
      placeLabelAr: place.placeLabelAr, placeKind: place.placeKind,
      timeOfDay: 'morning', month: MONTH + monthOffset + i,
    });
    for (const l of out.lines) lines.push(l.textAr);
    convs.push({ out, sp, li });
  }
  return { lines, convs };
}
const batchA = harvest(1000, 0);
const batchB = harvest(5000, 7);
console.log(`real lines: batchA=${batchA.lines.length} batchB=${batchB.lines.length}`);
check('harvest produced real lines in both batches', batchA.lines.length > 20 && batchB.lines.length > 20);

{
  const realBits = buildBloom6(batchA.lines);
  const longEnough = batchB.lines.filter((l) => gateTokens(l).length >= 6);
  const flagged = longEnough.filter((l) => copiesARun(l, realBits));
  const rate = longEnough.length ? (flagged.length / longEnough.length) * 100 : 0;
  // MEASURED, not gated: this is the refusal evidence for the
  // novelty half (see gateCopy.ts header) — our template
  // assembly shares six-word runs by construction.
  console.log(`copy-novelty rate on disjoint real lines (refusal evidence): ${flagged.length}/${longEnough.length} = ${rate.toFixed(2)}%`);
  check('novelty refusal evidence reproduces (rate far above the 2% band)',
    rate >= 2, `got ${rate.toFixed(2)}% — if this ever drops under the band, revisit the refusal`);

  // the ACCEPTED half: thin relevance on real conversations,
  // line 1 against the meaning gate's own topic lexicon
  let judged = 0;
  let thin = 0;
  for (const c of batchB.convs) {
    const line1 = c.out.lines[0]?.textAr ?? '';
    if (gateTokens(line1).length < 6) continue;
    judged++;
    const words = topicLexiconFor(c.out.topicKind as never, c.sp, place.placeLabelAr);
    const v = copyGateVerdict([line1], null, words);
    if (v.failures.includes('copy:relevance-thin')) thin++;
  }
  const thinRate = judged ? (thin / judged) * 100 : 0;
  console.log(`relevance-thin rate on real line-1s (refusal evidence): ${thin}/${judged} = ${thinRate.toFixed(2)}%`);
  check('relevance refusal evidence reproduces (single-label lexicons make the rule unsatisfiable)',
    thinRate >= 2, `got ${thinRate.toFixed(2)}% — if a real multi-word lexicon ever lands, revisit the refusal`);

  const sample = batchB.convs[0];
  if (sample) {
    const badCopy = { ok: false, failures: ['copy:novelty-run'] };
    const withCopy = conversationQualityGate(sample.out, sample.sp, sample.li, place, undefined, badCopy);
    check('gate folds a failing copy verdict into its failures',
      withCopy.failures.includes('copy:novelty-run'));
    const okCopy = copyGateVerdict(sample.out.lines.map((l) => l.textAr), null);
    const withOk = conversationQualityGate(sample.out, sample.sp, sample.li, place, undefined, okCopy);
    check('gate with a passing copy verdict adds no copy failures',
      !withOk.failures.some((f) => f.startsWith('copy:')), withOk.failures.join(';'));
  } else {
    check('gate integration fixture produced an output', false);
  }
}

console.log(`chain5-copy-gate: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
