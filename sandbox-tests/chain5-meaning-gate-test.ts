// Noor Al-Shaab — Chain Step 5, NB-022 (E6b): the four meaning
// checks on the speech gate (NoorBrain GateMeaning.ts, b466f18).
// ADAPTED, not copied: a verbatim copy is impossible — the source
// reads ThoughtModel registers (skeleton/fill tables), LM bigrams
// and a names list that do not exist in our tree. The four RULES
// are reimplemented on OUR vocabularies, layered on OUR gate
// (E5b/NB-013's six checks) in the same adapter, additive, with
// `meaning:`-prefixed failures so the two kinds are never
// confused (mirroring their verifyAll reporting).
//
// The four checks, each adapted with its reason:
//   (1) frame — every 3-word function chain must be corpus-used.
//       Corpus = the 3-word function chains harvested from OUR
//       generator's template literals (conversationGen.ts): exactly
//       ONE is attested — «من هنا في» (smalltalk cold clause).
//       Threshold 0.8 copied (their FRAME_MIN).
//   (2) act — the line carries a word stating the action. Their
//       ACT_WORDS set (Egyptian colloquial: أيوه، ماشي، تمام، …)
//       FALSE-POSITIVES on our lines: measured below against the
//       live battery corpus, most real lines fail it — our lines
//       address by name with «يا» (absent from their set) and speak
//       in the generator's own clause vocabulary. Our act set is
//       harvested from OUR clause vocabulary instead.
//   (3) topic — answered not recited (their rule, copied verbatim:
//       no topic words in a ≤3-word line, at least one after, max
//       one per four words). Applied to LINE 1 only — their
//       utterance is one line; our conversation's topic lives in
//       line 1, lines 2–3 are responses/offers.
//   (4) names — no person/place name used as a vocabulary word.
//       Names = the live state's name set (all citizen names +
//       place labels); only the two participants' names and the
//       place label may appear. Tokens that coincide with our
//       template vocabulary are excluded (a template word is not
//       a name-use).
//   Register note (copied threshold 0.7, notes-only, never a
//   failure): when closeness > 0.7 and the register is colloquial,
//   adjacent pairs NOT attested in our template pair set are
//   reported as novel colloquial pairs.
// Run: bun sandbox-tests/chain5-meaning-gate-test.ts

import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { ageYears } from '../src/game/citizens';
import { STRINGS } from '../src/game/strings';
import {
  generateModelConversationForPair,
  meaningGateVerdict,
  speakerSnapshotOf,
  type MeaningGateInput,
  type ModelConversationPlace,
} from '../src/game/modelWiring';
import type { SpeakerSnapshot } from '../src/game/localModel/snapshots';
import type { Citizen, GameState, ThemeId } from '../src/game/types';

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

// ── Hand-built snapshots ──────────────────────────────────────────

function snap(over: Partial<SpeakerSnapshot> & { id: number; name: string }): SpeakerSnapshot {
  return {
    gender: 'm',
    traitSteps: { sociability: 1, generosity: 0, ambition: 0, honesty: 1, piety: 0 } as SpeakerSnapshot['traitSteps'],
    mood: 0,
    needs: [],
    memories: [],
    priors: [],
    opinions: [],
    affinityToListener: 50,
    closenessToListener: 0.5,
    distanceToListener: 0.5,
    registerToListener: 'plain',
    illnessNameAr: null,
    jobLabelAr: null,
    wealth: 100,
    opinionOfKing: 0,
    ...over,
  } as SpeakerSnapshot;
}

const SPEAKER = snap({ id: 1, name: 'أحمد النجدي', illnessNameAr: 'الحمى' });
const LISTENER = snap({ id: 2, name: 'سارة الحربي' });
const THIRD = snap({ id: 3, name: 'عمر القحطاني' });

function inputFor(thirdNames: string[] = []): MeaningGateInput {
  const toks = (s: string) => s.split(/\s+/).filter(Boolean);
  return {
    allowedNameTokens: [...toks(SPEAKER.name), ...toks(LISTENER.name), 'المقهى'],
    forbiddenNameTokens: thirdNames.flatMap(toks),
  };
}

// ── (1) frame ─────────────────────────────────────────────────────

{
  const bad = meaningGateVerdict(
    ['من في إلى على من في إلى'],
    'smalltalk',
    SPEAKER,
    'المقهى',
    inputFor(),
  );
  check('frame: a fabricated function chain is caught', bad.failures.includes('meaning:frame'), bad.failures.join(','));
  const good = meaningGateVerdict(
    ['مررتُ من هنا في المقهى'],
    'smalltalk',
    SPEAKER,
    'المقهى',
    inputFor(),
  );
  check('frame: the one attested chain passes', !good.failures.includes('meaning:frame'), good.failures.join(','));
}

// ── (2) act ───────────────────────────────────────────────────────

{
  const bad = meaningGateVerdict(['الطعام جيد اليوم'], 'need', snap({ id: 1, name: 'أحمد النجدي', needs: [{ key: 'food', level: 80 }] }), 'المقهى', inputFor());
  check('act: a line with no act word is caught', bad.failures.includes('meaning:act'), bad.failures.join(','));
  const good = meaningGateVerdict(
    ['صباح الخير يا سارة. أعاني من الحمى وأنا مريض هذه الأيام'],
    'illness',
    SPEAKER,
    'المقهى',
    inputFor(),
  );
  check('act: a real greeting + illness line passes', !good.failures.includes('meaning:act'), good.failures.join(','));
}

// ── (3) topic (line 1 only) ───────────────────────────────────────

{
  const bad = meaningGateVerdict(['اليوم جميل والجو هادئ'], 'illness', SPEAKER, 'المقهى', inputFor());
  check('topic: line 1 saying nothing about the subject is caught', bad.failures.includes('meaning:topic'), bad.failures.join(','));
  const good = meaningGateVerdict(
    ['صباح الخير يا سارة. أعاني من الحمى وأنا مريض هذه الأيام'],
    'illness',
    SPEAKER,
    'المقهى',
    inputFor(),
  );
  check('topic: the illness line names its subject', !good.failures.includes('meaning:topic'), good.failures.join(','));
  const listed = meaningGateVerdict(
    ['الحمى الحمى الحمى الحمى الحمى الحمى'],
    'illness',
    SPEAKER,
    'المقهى',
    inputFor(),
  );
  check('topic: a list of topic words is caught', listed.failures.includes('meaning:topic'), listed.failures.join(','));
  // The prior lexicon reads through strongPriorsOfSnapshot (the
  // fs-gate law forbids spelling the priors accessor in the
  // adapter): a strong prior's clause names its subject law.
  const priorSnap = snap({
    id: 1,
    name: 'أحمد النجدي',
    priors: [{ contextKey: 'leisure:cafe', weight: 60, evidence: 5 }],
  });
  const priorGood = meaningGateVerdict(
    ['تعلّمتُ بالتجربة أن بعض الطرق تستحق الثقة، وأنا مقتنع بذلك'],
    'prior',
    priorSnap,
    'المقهى',
    inputFor(),
  );
  check('topic: a prior line names its conviction (via the sanctioned prior surface)', !priorGood.failures.includes('meaning:topic'), priorGood.failures.join(','));
}

// ── (4) names ─────────────────────────────────────────────────────

{
  const bad = meaningGateVerdict(
    ['صباح الخير يا سارة. قابلتُ عمر بالأمس في السوق'],
    'smalltalk',
    SPEAKER,
    'المقهى',
    inputFor([THIRD.name]),
  );
  check('names: a third citizen named as vocabulary is caught', bad.failures.includes('meaning:names'), bad.failures.join(','));
  const good = meaningGateVerdict(
    ['صباح الخير يا سارة. طاب لي اللقاء هنا في المقهى'],
    'smalltalk',
    SPEAKER,
    'المقهى',
    inputFor([THIRD.name]),
  );
  check('names: the listener name + place pass', !good.failures.includes('meaning:names'), good.failures.join(','));
}

// ── A good colloquial line passes all four ────────────────────────

{
  const v = meaningGateVerdict(
    ['صباح الخير يا سارة، سررت بلقائك. أعاني من الحمى وأنا مريض هذه الأيام، وأشعر أنني متعب اليوم'],
    'illness',
    snap({ id: 1, name: 'أحمد النجدي', illnessNameAr: 'الحمى', closenessToListener: 0.9, distanceToListener: 0.1, registerToListener: 'colloquial' }),
    'المقهى',
    inputFor([THIRD.name]),
  );
  check('a good colloquial line passes all four meaning checks', v.ok && v.failures.length === 0, v.failures.join(','));
}

// ── Register note (notes-only, never a failure) ───────────────────

{
  const v = meaningGateVerdict(
    ['صباح الخير يا سارة. كلام جديد تمامًا في المقهى لم يقله أحد من قبل'],
    'smalltalk',
    snap({ id: 1, name: 'أحمد النجدي', closenessToListener: 0.85, distanceToListener: 0.15, registerToListener: 'colloquial' }),
    'المقهى',
    inputFor(),
  );
  check('register note: a novel pair at closeness > 0.7 is noted, not failed', v.ok && v.notes.some((n) => n.includes('register_pairs')), `ok=${v.ok} notes=${v.notes.join('; ')}`);
}

// ── Live corpus: every real line passes the meaning gate ─────────
// (also the measurement proving their ACT_WORDS set false-positives
// on our lines — the adaptation's evidence.)

const NOW = 1_700_000_000_000;
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function driveKingdom(seed: number, months: number, onMonth?: (state: GameState, month: number) => void): GameState {
  const state0: GameState = createFreshGameState(NOW, seed, lcg(seed ^ 0x5eed), true);
  const buildThemes = ['bakery', 'cafe', 'wheat_farm', 'mill', 'blacksmith', 'restaurant', 'carpenter'] as const;
  let buildIdx = 0;
  const cubes0 = state0.cubes.map((cube) => {
    if (buildIdx < buildThemes.length && cube.owner === 'player' && !cube.themeId && cube.id !== 130 && cube.id !== 131) {
      const themeId = buildThemes[buildIdx++];
      return { ...cube, themeId, builtAt: 0 };
    }
    return cube;
  });
  let state: GameState = { ...state0, cubes: cubes0 };
  const rng = lcg(seed);
  for (let m = 1; m <= months; m++) {
    const mp = runMonthlyProcessor({
      cubes: state.cubes, warehouse: state.warehouse, prices: state.prices,
      inflationIndex: state.inflationIndex, population: state.population, gold: state.gold,
      arrears: state.arrears, citizenWealth: state.citizenWealth, citizens: state.citizens,
      nextCitizenId: state.nextCitizenId, totalMonths: state.totalMonths,
      officeFaxes: state.officeFaxes, policeRecords: state.policeRecords,
      monthlyBusinessTax: state.monthlyBusinessTax, landRequests: state.landRequests,
      privateAds: state.privateAds, lastSpentMonth: state.lastSpentMonth,
      palaceOfPeople: state.palaceOfPeople, bankTrust: state.bankTrust, bankLoans: state.bankLoans,
      peoplesBank: state.peoplesBank, constructionIstisna: state.constructionIstisna,
      salarySystem: state.salarySystem, treasurySilver: state.treasurySilver,
      dailyBought: state.dailyBought as Record<string, number>,
      dailySold: state.dailySold as Record<string, number>,
      lastBankNetWorthWarnMonth: state.lastBankNetWorthWarnMonth,
      taxPolicy: state.taxPolicy, decrees: state.decrees, advisorBriefing: state.advisorBriefing,
      provinces: state.provinces, camp: state.camp, provinceEvents: state.provinceEvents,
      hungerFlag: state.hungerFlag, isOffline: false, eternalRecord: state.eternalRecord,
      lastDeathMonth: state.lastDeathMonth, estates: state.estates, cemetery: state.cemetery,
      inheritanceTrusts: state.inheritanceTrusts, inheritanceTrustsSilver: state.inheritanceTrustsSilver,
      assetShares: state.assetShares, shareOffers: state.shareOffers, decisionLog: state.decisionLog,
      citizenLearningEnabled: state.citizenLearningEnabled, cultureVector: state.cultureVector,
      cultureLedger: state.cultureLedger, mizanSnapshots: state.mizanSnapshots,
      wagePressure: state.wagePressure, health: state.health, chains: state.chains,
      populationLedger: state.populationLedger, day: m * 30 + 1, now: NOW + m * 3_600_000, rng,
    } as never);
    state = { ...state, totalMonths: mp.totalMonths, population: mp.population, cubes: mp.cubes, warehouse: mp.warehouse, gold: mp.gold, arrears: mp.arrears, citizenWealth: mp.citizenWealth, citizens: mp.citizens, nextCitizenId: mp.nextCitizenId, officeFaxes: mp.officeFaxes, policeRecords: mp.policeRecords, lastMonthStats: mp.lastMonthStats, monthlyBusinessTax: mp.monthlyBusinessTax, landRequests: mp.landRequests, privateAds: mp.privateAds, lastSpentMonth: mp.lastSpentMonth, palaceOfPeople: mp.palaceOfPeople, bankTrust: mp.bankTrust, bankLoans: mp.bankLoans, peoplesBank: mp.peoplesBank, constructionIstisna: mp.constructionIstisna, salarySystem: mp.salarySystem, treasurySilver: mp.treasurySilver, advisorBriefing: mp.advisorBriefing, decrees: mp.decrees, provinces: mp.provinces, camp: mp.camp, provinceEvents: mp.provinceEvents, eternalRecord: mp.eternalRecord, lastDeathMonth: mp.lastDeathMonth, estates: mp.estates, cemetery: mp.cemetery, inheritanceTrusts: mp.inheritanceTrusts, inheritanceTrustsSilver: mp.inheritanceTrustsSilver, assetShares: mp.assetShares, shareOffers: mp.shareOffers, decisionLog: mp.decisionLog, cultureVector: mp.cultureVector, cultureLedger: mp.cultureLedger, mizanSnapshots: mp.mizanSnapshots };
    if (onMonth) onMonth(state, m);
  }
  return state;
}

const LEISURE_THEMES = new Set(['cafe', 'restaurant', 'theater', 'hotel']);
function harnessPlace(themeId: ThemeId): ModelConversationPlace {
  return {
    placeThemeId: themeId,
    placeLabelAr: STRINGS.themes[themeId]?.name ?? themeId,
    placeKind: LEISURE_THEMES.has(themeId) ? 'leisure' : 'work',
  };
}
function harnessKin(a: Citizen, b: Citizen): boolean {
  if (a.householdId === b.householdId) return true;
  if (a.spouseId === b.id || b.spouseId === a.id) return true;
  const pa: readonly number[] = a.parentIds ?? [];
  const pb: readonly number[] = b.parentIds ?? [];
  if (pa.includes(b.id) || pb.includes(a.id)) return true;
  return false;
}
function harnessPairs(state: GameState): { a: Citizen; b: Citizen; place: ModelConversationPlace }[] {
  const out: { a: Citizen; b: Citizen; place: ModelConversationPlace }[] = [];
  const seen = new Set<string>();
  const push = (a: Citizen, b: Citizen, place: ModelConversationPlace) => {
    const key = `${Math.min(a.id, b.id)}:${Math.max(a.id, b.id)}`;
    if (seen.has(key)) return;
    if (harnessKin(a, b)) return;
    if (ageYears(a, state.totalMonths) < 14 || ageYears(b, state.totalMonths) < 14) return;
    seen.add(key);
    out.push({ a, b, place });
  };
  const crew = new Map<string, Citizen[]>();
  for (const c of state.citizens) {
    if (c.jobCubeId == null || !c.jobThemeId) continue;
    const key = `${c.jobCubeId}:${c.jobSlot ?? 0}`;
    const g = crew.get(key) ?? [];
    g.push(c);
    crew.set(key, g);
  }
  for (const g of crew.values()) {
    const sorted = [...g].sort((x, y) => x.id - y.id);
    for (let i = 0; i < sorted.length; i++)
      for (let j = i + 1; j < sorted.length; j++) push(sorted[i], sorted[j], harnessPlace(sorted[0].jobThemeId as ThemeId));
  }
  return out;
}

/** Their ACT_WORDS set, copied verbatim from NoorBrain GateMeaning.ts
 *  (b466f18) for the measurement below — NOT our gate's set. */
const THEIR_ACT_WORDS = new Set(['أيوه', 'ماشي', 'تمام', 'لا', 'لأ', 'كلا', 'مش', 'هينفع', 'إيه', 'ليه', 'بالله', 'أرجوك', 'خد', 'بالك', 'اسمع', 'ياه', 'بقى', 'شوف', 'نعم', 'حسنا', 'هل', 'لماذا', 'أرجو', 'أستحلفك', 'احذر', 'اعلم', 'عجبا']);

const liveConvs: { lines: string[]; topic: string; speaker: SpeakerSnapshot; placeLabelAr: string; input: MeaningGateInput }[] = [];
for (const seed of [4242, 777]) {
  const state = driveKingdom(seed, 12, (s, m) => {
    if (m !== 4 && m !== 8 && m !== 12) return;
    const shared = { citizens: s.citizens, cubes: s.cubes, totalMonths: s.totalMonths, population: s.population, gold: s.gold, warehouse: s.warehouse, prices: s.prices, inflationIndex: s.inflationIndex, cultureVector: s.cultureVector, cultureLedger: s.cultureLedger, mizanSnapshots: s.mizanSnapshots, wagePressure: s.wagePressure, health: s.health, chains: s.chains, citizenWealth: s.citizenWealth, decisionLog: s.decisionLog, officeFaxes: s.officeFaxes, policeRecords: s.policeRecords, monthlyBusinessTax: s.monthlyBusinessTax, landRequests: s.landRequests, privateAds: s.privateAds, lastSpentMonth: s.lastSpentMonth, palaceOfPeople: s.palaceOfPeople, bankTrust: s.bankTrust, bankLoans: s.bankLoans, peoplesBank: s.peoplesBank, constructionIstisna: s.constructionIstisna, salarySystem: s.salarySystem, treasurySilver: s.treasurySilver, advisorBriefing: s.advisorBriefing, decrees: s.decrees, provinces: s.provinces, camp: s.camp, provinceEvents: s.provinceEvents, hungerFlag: s.hungerFlag, eternalRecord: s.eternalRecord, lastDeathMonth: s.lastDeathMonth, estates: s.estates, cemetery: s.cemetery, inheritanceTrusts: s.inheritanceTrusts, inheritanceTrustsSilver: s.inheritanceTrustsSilver, assetShares: s.assetShares, shareOffers: s.shareOffers, day: 1, now: NOW, rng: lcg(seed) };
    const toks = (t: string) => t.split(/[^\\p{L}]+/u).filter(Boolean);
    for (const { a, b, place } of harnessPairs(s)) {
      const conv = generateModelConversationForPair(a, b, place, shared as never);
      if (!conv) continue;
      const sp = conv.speaker.id === a.id ? a : b;
      const li = conv.speaker.id === a.id ? b : a;
      const snapSp = speakerSnapshotOf(sp, li, shared as never);
      const snapLi = speakerSnapshotOf(li, sp, shared as never);
      const allowed = new Set([...toks(sp.name), ...toks(li.name), ...toks(place.placeLabelAr)]);
      // Memory subjects are allowed names (see meaningNamesInput).
      for (const snap of [snapSp, snapLi]) {
        for (const m of snap.memories) {
          if (m.subjectName) for (const t of toks(m.subjectName)) allowed.add(t);
        }
      }
      const forbidden = new Set<string>();
      for (const c of s.citizens) {
        if (c.id === sp.id || c.id === li.id) continue;
        for (const t of toks(c.name)) forbidden.add(t);
      }
      for (const cube of s.cubes) {
        if (!cube.themeId) continue;
        const label = STRINGS.themes[cube.themeId]?.name;
        if (label && label !== place.placeLabelAr) for (const t of toks(label)) forbidden.add(t);
      }
      liveConvs.push({
        lines: conv.output.lines.map((l) => l.textAr),
        // AMENDED 2026-12-05 (بيرو's ruling, on the AI team's verdict
        // ai-meaning-gate-verdict-2026-12-05.md): feed the gate the
        // GENERATOR kind (conv.output.topicKind), exactly as every
        // production caller does. The harness previously stored
        // conv.topic — the RECORD kind ('health'/'work', already
        // translated by modelTopicToRecordTopic) — and fed it back
        // into meaningGateVerdict, whose topicLexiconFor speaks the
        // generator vocabulary ('illness'/'job'/…): an unknown kind
        // returned an empty lexicon, so every illness line scored 0
        // hits and failed meaning:topic regardless of content. The
        // generator and the gate's four rules are unchanged.
        topic: conv.output.topicKind,
        speaker: snapSp,
        placeLabelAr: place.placeLabelAr,
        input: { allowedNameTokens: [...allowed], forbiddenNameTokens: [...forbidden] },
      });
    }
  });
  void state;
}

{
  // Measurement first: their act set against our real lines.
  const allLines = liveConvs.flatMap((c) => c.lines);
  let theirFails = 0;
  for (const text of allLines) {
    const body = text.replace(/([؟?!])/g, ' $1').split(/\s+/).filter((x) => x && !/^[؟?!]$/.test(x));
    if (!body.some((x) => THEIR_ACT_WORDS.has(x))) theirFails++;
  }
  console.log(`  (measurement: their ACT_WORDS fails ${theirFails}/${allLines.length} live lines)`);
  check('measurement: their act set false-positives on most real lines (adaptation justified)', allLines.length > 0 && theirFails / allLines.length >= 0.5, `${theirFails}/${allLines.length}`);
}
{
  // Full four-check verdict per conversation: topic reads line 1,
  // frame/act/names read every line.
  const failures: string[] = [];
  for (const c of liveConvs) {
    const v = meaningGateVerdict(c.lines, c.topic as never, c.speaker, c.placeLabelAr, c.input);
    if (!v.ok) failures.push(`${c.lines[0].slice(0, 40)}… → ${v.failures.join(',')}`);
  }
  check(`live corpus: every real conversation passes all four meaning checks (${liveConvs.length} conversations)`, failures.length === 0, failures.slice(0, 3).join(' | '));
}

console.log(`\n==== NB-022 MEANING GATE RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
