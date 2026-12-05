// Noor Al-Shaab — SPEC-CONV harness: deterministic compositional
// conversation generation (mission 8). Run: bun sandbox-tests/ai-conversation-test.ts
import { readFileSync } from 'fs';
import { createSeededRng } from '../src/game/rng';
import { generateConversation } from '../src/game/localModel/conversationGen';
import type {
  ConversationContext,
  ConversationOutput,
  SpeakerSnapshot,
  TraitSteps,
} from '../src/game/localModel/snapshots';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

// ── Seeded snapshot factory (rng lives in the TEST only) ───────────

const MALE = ['أحمد', 'محمد', 'خالد', 'عمر', 'يوسف', 'سالم', 'فهد', 'ناصر'];
const FEMALE = ['فاطمة', 'مريم', 'نورة', 'هند', 'سارة', 'لطيفة', 'عائشة', 'ريم'];
const NEED_KEYS = ['food', 'housing', 'work', 'health', 'family', 'rest', 'leisure', 'prayer', 'money', 'clothing'];
const MEM_KINDS = ['job_gained', 'job_lost', 'married', 'child_born', 'got_housing', 'prayer_attended', 'death_in_family', 'land_bought', 'land_denied', 'fell_ill', 'recovered'];
const PRIOR_KEYS = ['venue:3', 'job:baker', 'venue:1', 'job:farmer', 'place:market', 'venue:7'];
const JOBS: (string | null)[] = ['خبّاز', 'فلّاح', 'نجّار', 'تاجر في السوق', 'حدّاد', null, null];
const ILLNESSES: (string | null)[] = [null, null, null, 'الحمّى', 'ألم الظهر', 'سعال شديد'];
const PLACES: [string, string][] = [['السوق', 'market'], ['المسجد', 'mosque'], ['البئر', 'well'], ['المزرعة', 'farm'], ['ساحة القرية', 'square']];
const TIMES: ConversationContext['timeOfDay'][] = ['morning', 'noon', 'evening', 'night'];

const ri = (rng: () => number, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
const pickR = <T,>(rng: () => number, arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];

function traits(rng: () => number): TraitSteps {
  return {
    generosity: ri(rng, -2, 2),
    sociability: ri(rng, -2, 2),
    ambition: ri(rng, -2, 2),
    honesty: ri(rng, -2, 2),
    piety: ri(rng, -2, 2),
  };
}

function mkSpeaker(rng: () => number, id: number): SpeakerSnapshot {
  const gender = rng() < 0.5 ? 'm' : 'f';
  const needs = [...NEED_KEYS]
    .sort(() => rng() - 0.5)
    .slice(0, ri(rng, 1, 4))
    .map((key) => ({ key, level: ri(rng, 5, 98) }))
    .sort((a, b) => b.level - a.level);
  const memories = [...MEM_KINDS]
    .sort(() => rng() - 0.5)
    .slice(0, ri(rng, 0, 3))
    .map((kind) => ({ kind, month: ri(rng, 80, 119), valence: ri(rng, -40, 40) }));
  const priors = [...PRIOR_KEYS]
    .sort(() => rng() - 0.5)
    .slice(0, ri(rng, 0, 3))
    .map((contextKey) => ({ contextKey, weight: ri(rng, -85, 85), evidence: ri(rng, 0, 9) }));
  return {
    id,
    name: pickR(rng, gender === 'm' ? MALE : FEMALE),
    gender,
    traitSteps: traits(rng),
    mood: ri(rng, -100, 100),
    needs,
    memories,
    priors,
    opinions: [],
    affinityToListener: ri(rng, -100, 100),
    illnessNameAr: pickR(rng, ILLNESSES),
    jobLabelAr: pickR(rng, JOBS),
    wealth: ri(rng, 0, 500),
    opinionOfKing: ri(rng, -100, 100),
  };
}

function mkCtx(rng: () => number, i: number): ConversationContext {
  const [placeLabelAr, placeKind] = pickR(rng, PLACES);
  return { placeLabelAr, placeKind, timeOfDay: TIMES[i % 4], month: 100 + i };
}

interface PairCase {
  sp: SpeakerSnapshot;
  li: SpeakerSnapshot;
  ctx: ConversationContext;
  out: ConversationOutput;
}

// ── Corpus: 50 varied pairs ────────────────────────────────────────

const rngA = createSeededRng(20261201);
const varied: PairCase[] = [];
for (let i = 0; i < 50; i++) {
  const sp = mkSpeaker(rngA, 100 + i * 2);
  const li = mkSpeaker(rngA, 101 + i * 2);
  const ctx = mkCtx(rngA, i);
  varied.push({ sp, li, ctx, out: generateConversation(sp, li, ctx) });
}

// ── Corpus: 70 thematically-close pairs (same forced topic) ───────

function closePair(rng: () => number, i: number, cluster: 'need' | 'king'): PairCase {
  const gender: 'm' | 'f' = i % 2 === 0 ? 'm' : 'f';
  const namePool = gender === 'm' ? MALE : FEMALE;
  const sp: SpeakerSnapshot = {
    id: 5000 + i * 2,
    name: namePool[i % namePool.length],
    gender,
    traitSteps: traits(rng),
    mood: ri(rng, -90, 90),
    needs:
      cluster === 'need'
        ? [
            { key: 'food', level: 72 + (i % 19) },
            { key: NEED_KEYS[i % NEED_KEYS.length], level: ri(rng, 10, 55) },
          ]
        : [{ key: 'rest', level: ri(rng, 15, 60) }],
    memories: [{ kind: MEM_KINDS[i % MEM_KINDS.length], month: 110, valence: (i % 2 === 0 ? 1 : -1) * (i % 13) }],
    priors: [{ contextKey: PRIOR_KEYS[i % PRIOR_KEYS.length], weight: (i % 2 === 0 ? 1 : -1) * (i % 35), evidence: ri(rng, 0, 8) }],
    opinions: [],
    affinityToListener: ri(rng, -95, 95),
    illnessNameAr: null,
    jobLabelAr: pickR(rng, JOBS),
    wealth: ri(rng, 0, 400),
    opinionOfKing: cluster === 'king' ? (i % 2 === 0 ? 1 : -1) * (45 + (i % 50)) : ri(rng, -30, 30),
  };
  const liGender: 'm' | 'f' = i % 3 === 0 ? 'f' : 'm';
  const liPool = liGender === 'm' ? MALE : FEMALE;
  const li: SpeakerSnapshot = {
    id: 5001 + i * 2,
    name: liPool[(i + 3) % liPool.length],
    gender: liGender,
    traitSteps: traits(rng),
    mood: ri(rng, -90, 90),
    needs: [
      { key: 'food', level: ri(rng, 15, 92) },
      { key: 'family', level: ri(rng, 5, 80) },
    ],
    memories: [{ kind: MEM_KINDS[(i + 4) % MEM_KINDS.length], month: 108, valence: ri(rng, -30, 30) }],
    priors: [],
    opinions: [],
    affinityToListener: ri(rng, -95, 95),
    illnessNameAr: null,
    jobLabelAr: pickR(rng, JOBS),
    wealth: ri(rng, 0, 400),
    opinionOfKing: ri(rng, -95, 95),
  };
  const [placeLabelAr, placeKind] = PLACES[i % PLACES.length];
  const ctx: ConversationContext = { placeLabelAr, placeKind, timeOfDay: TIMES[i % 4], month: 120 };
  return { sp, li, ctx, out: generateConversation(sp, li, ctx) };
}

const rngB = createSeededRng(777);
const close: PairCase[] = [];
for (let i = 0; i < 35; i++) close.push(closePair(rngB, i, 'need'));
for (let i = 35; i < 70; i++) close.push(closePair(rngB, i, 'king'));
check('close corpus: need cluster forced to need topic', close.slice(0, 35).every((c) => c.out.topicKind === 'need'));
check('close corpus: king cluster forced to king topic', close.slice(35).every((c) => c.out.topicKind === 'king'));

const corpus: PairCase[] = [...varied, ...close];

// ── 1. Determinism ─────────────────────────────────────────────────

{
  let allSame = true;
  for (const c of varied) {
    const again = generateConversation(c.sp, c.li, c.ctx);
    if (JSON.stringify(again) !== JSON.stringify(c.out)) allSame = false;
  }
  check('determinism: 50 pairs regenerated deep-equal', allSame);

  const forward = varied.map((c) => JSON.stringify(generateConversation(c.sp, c.li, c.ctx)));
  const backward: string[] = new Array(varied.length);
  for (let i = varied.length - 1; i >= 0; i--) {
    backward[i] = JSON.stringify(generateConversation(varied[i].sp, varied[i].li, varied[i].ctx));
  }
  check('determinism: interleaved/reordered generation identical', forward.every((s, i) => s === backward[i]));
}

// ── 2. No-RNG / no forbidden imports (source scan) ────────────────

{
  const src = readFileSync(new URL('../src/game/localModel/conversationGen.ts', import.meta.url), 'utf8');
  check('source scan: no Math.random', !src.includes('Math.random'));
  check('source scan: no Date.now', !src.includes('Date.now'));
  check('source scan: no new Date', !src.includes('new Date'));
  const importLines = src.split('\n').filter((l: string) => l.trimStart().startsWith('import'));
  check(
    'source scan: no import of conversations/strings modules',
    importLines.every((l: string) => !l.includes('conversations') && !l.includes('strings')),
    importLines.join(' ; '),
  );
}

// ── 3. No-claim audit ──────────────────────────────────────────────

function factMapsToSnapshot(fact: string, sp: SpeakerSnapshot, li: SpeakerSnapshot): boolean {
  if (fact === 'illness') return sp.illnessNameAr !== null;
  if (fact === 'affinity') return typeof sp.affinityToListener === 'number';
  if (fact === 'job') return sp.jobLabelAr !== null;
  if (fact === 'opinion:king') return Math.abs(sp.opinionOfKing) >= 40;
  if (fact.startsWith('memory:')) {
    const kind = fact.slice('memory:'.length);
    return sp.memories.some((m) => m.kind === kind && Math.abs(m.valence) >= 15);
  }
  if (fact.startsWith('need:')) {
    const key = fact.slice('need:'.length);
    return sp.needs.some((n) => n.key === key && n.level >= 70);
  }
  if (fact.startsWith('listenerNeed:')) {
    const key = fact.slice('listenerNeed:'.length);
    return li.needs.some((n) => n.key === key && n.level >= 70);
  }
  if (fact.startsWith('prior:')) {
    const ck = fact.slice('prior:'.length);
    return sp.priors.some((p) => p.contextKey === ck && Math.abs(p.weight) >= 40 && p.evidence >= 4);
  }
  return false;
}

{
  const mildTraits: TraitSteps = { generosity: 0, sociability: 0, ambition: 0, honesty: 0, piety: 0 };
  const mild: SpeakerSnapshot = {
    id: 9001, name: 'سالم', gender: 'm', traitSteps: mildTraits, mood: 5,
    needs: [{ key: 'food', level: 40 }, { key: 'rest', level: 30 }],
    memories: [], priors: [], opinions: [], affinityToListener: 30,
    illnessNameAr: null, jobLabelAr: null, wealth: 40, opinionOfKing: 5,
  };
  const mildLi: SpeakerSnapshot = { ...mild, id: 9002, name: 'هند', gender: 'f', needs: [{ key: 'food', level: 20 }] };
  const ctx: ConversationContext = { placeLabelAr: 'السوق', placeKind: 'market', timeOfDay: 'morning', month: 100 };
  const out = generateConversation(mild, mildLi, ctx);
  const text = out.lines.map((l) => l.textAr).join('\n');
  check('no-claim (a): mild snapshot falls back to smalltalk', out.topicKind === 'smalltalk', out.topicKind);
  check(
    'no-claim (a): no memory/illness/prior citations',
    out.citedFacts.every((f) => !f.startsWith('memory:') && f !== 'illness' && !f.startsWith('prior:')),
    out.citedFacts.join(','),
  );
  check('no-claim (a): no مرض in text without illness citation', out.citedFacts.includes('illness') || !text.includes('مرض'));

  let allMap = true;
  let badFact = '';
  for (const c of corpus) {
    for (const f of c.out.citedFacts) {
      if (!factMapsToSnapshot(f, c.sp, c.li)) {
        allMap = false;
        badFact = f;
      }
    }
    if (c.out.citedFacts.length === 0) {
      allMap = false;
      badFact = '(empty citedFacts)';
    }
  }
  check('no-claim (b): every citedFact in 120-pair corpus maps to a present field', allMap, badFact);
}

// ── 4. Similarity battery (fun-plan item 8 metric) ────────────────

function multisetJaccard(a: readonly string[], b: readonly string[]): number {
  const count = (arr: readonly string[]) => {
    const m = new Map<string, number>();
    for (const x of arr) m.set(x, (m.get(x) ?? 0) + 1);
    return m;
  };
  const ma = count(a);
  const mb = count(b);
  let inter = 0;
  let union = 0;
  for (const k of new Set([...ma.keys(), ...mb.keys()])) {
    inter += Math.min(ma.get(k) ?? 0, mb.get(k) ?? 0);
    union += Math.max(ma.get(k) ?? 0, mb.get(k) ?? 0);
  }
  return union === 0 ? 1 : inter / union;
}

function setJaccard(a: Set<string>, b: Set<string>): number {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  const union = a.size + b.size - inter;
  return union === 0 ? 1 : inter / union;
}

const tokens = (text: string) => new Set(text.split(/[^\p{L}]+/u).filter((w) => w.length > 0));

{
  const texts = corpus.map((c) => c.out.lines.map((l) => l.textAr).join('\n'));
  let dupPairs = 0;
  let openerSum = 0;
  let structSum = 0;
  let lexSum = 0;
  let pairCount = 0;
  for (let i = 0; i < corpus.length; i++) {
    for (let j = i + 1; j < corpus.length; j++) {
      if (texts[i] === texts[j]) dupPairs++;
      openerSum += multisetJaccard(corpus[i].out.lines[0].components, corpus[j].out.lines[0].components);
      structSum += multisetJaccard(
        corpus[i].out.lines.flatMap((l) => l.components),
        corpus[j].out.lines.flatMap((l) => l.components),
      );
      lexSum += setJaccard(tokens(texts[i]), tokens(texts[j]));
      pairCount++;
    }
  }
  const dupRate = dupPairs / pairCount;
  const openerSim = openerSum / pairCount;
  const structSim = structSum / pairCount;
  const lexSim = lexSum / pairCount;
  console.log(
    `SIMILARITY over ${pairCount} pairs: duplicateRate=${dupRate.toFixed(4)} openerSim=${openerSim.toFixed(4)} structureSim=${structSim.toFixed(4)} lexicalSim=${lexSim.toFixed(4)}`,
  );
  check('similarity: exact-duplicate rate across different pairs is 0', dupPairs === 0, `${dupPairs} duplicate pairs`);
  check('similarity: mean opener-signature Jaccard <= 0.90', openerSim <= 0.9, openerSim.toFixed(4));
  check('similarity: mean structure-signature Jaccard <= 0.90', structSim <= 0.9, structSim.toFixed(4));
  check('similarity: mean lexical Jaccard <= 0.90', lexSim <= 0.9, lexSim.toFixed(4));
}

// ── 5. Voice separation (identical facts, different traits/mood) ──

{
  const baseTraits: TraitSteps = { generosity: 0, sociability: 0, ambition: 0, honesty: 0, piety: 0 };
  const mkSnap = (over: Partial<SpeakerSnapshot>): SpeakerSnapshot => ({
    id: 77, name: 'سالم', gender: 'm', traitSteps: { ...baseTraits }, mood: 0,
    needs: [{ key: 'food', level: 80 }], memories: [], priors: [], opinions: [],
    affinityToListener: 10, illnessNameAr: null, jobLabelAr: 'خبّاز', wealth: 50,
    opinionOfKing: 10, ...over,
  });
  const listener = mkSnap({ id: 78, name: 'هند', gender: 'f', needs: [{ key: 'food', level: 30 }] });
  const ctx: ConversationContext = { placeLabelAr: 'السوق', placeKind: 'market', timeOfDay: 'morning', month: 100 };

  const devout = generateConversation(mkSnap({ traitSteps: { ...baseTraits, piety: 2 } }), listener, ctx);
  const lax = generateConversation(mkSnap({ traitSteps: { ...baseTraits, piety: -2 } }), listener, ctx);
  const devoutText = devout.lines.map((l) => l.textAr).join('\n');
  const laxText = lax.lines.map((l) => l.textAr).join('\n');
  check('voice: piety +2 vs -2 changes text', devoutText !== laxText);
  check(
    'voice: piety pair cites identical facts',
    JSON.stringify([...devout.citedFacts].sort()) === JSON.stringify([...lax.citedFacts].sort()),
    `${devout.citedFacts} vs ${lax.citedFacts}`,
  );

  const elated = generateConversation(mkSnap({ mood: 60 }), listener, ctx);
  const down = generateConversation(mkSnap({ mood: -60 }), listener, ctx);
  const elatedText = elated.lines.map((l) => l.textAr).join('\n');
  const downText = down.lines.map((l) => l.textAr).join('\n');
  check('voice: mood +60 vs -60 changes text', elatedText !== downText);
  check(
    'voice: mood pair cites identical facts',
    JSON.stringify([...elated.citedFacts].sort()) === JSON.stringify([...down.citedFacts].sort()),
    `${elated.citedFacts} vs ${down.citedFacts}`,
  );
}

console.log(`\n==== CONVERSATION RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('failures:', failures.join(' | '));
process.exit(fail > 0 ? 1 : 0);
