// Noor Al-Shaab — Chain Step 5, NB-027 (E7): closeness
// lengthens speech (NoorBrain Generator.ts targetLength,
// commit a0c9aee). COPIED formula, ADAPTED base + wiring:
// the source samples one-line utterances from an n-gram LM
// (LENGTH_BASE 4.2, their 4.05-word mean); our generator
// assembles multi-line template conversations, so the base is
// OUR measured mean — 26.6 words over the 27-conversation
// battery corpus (2026-12-05: mean 26.59, min 16, max 47,
// median 18) — and the formula's factors are copied verbatim:
//   target = BASE · (1 − 0.82·urgency) · (1 + 0.6·closeness·(1 − 0.7·urgency))
// (urgency tightened 0.75 → 0.82 in the source; closeness
// lengthens, haste takes most of the closeness term away).
// Their measured effects: close-friend mean words 2.4→6.8,
// hurried 1.8→1.3.
//
// Wiring (adapted — our generator has no sampling loop): the
// target is a WORD BUDGET for the CHAT components only. Each
// component is classified by its communicative function:
//   spine (mandatory): greeting base, topic clause, line-2
//     ack + share/sympathy — always ships.
//   explanation (trait-gated, EXEMPT from the budget): the
//     place reference, the mood-feel clauses — what a stranger
//     needs spelled out; a stranger's words ARE explanation.
//   chat (trait-gated + budgeted): the greeting wish, the
//     question, line-3 ambition / honesty / piety / farewell —
//     what a friend gets more of.
//   exempt line-3 parts: the offer (help — a moral act driven
//     by the LISTENER's need, not the speaker's loquacity) and
//     the mood part (an explanation of his state).
// Priority inside chat: wish → question → ambition → honesty
// → piety → farewell. Urgency is the speaker's most pressing
// need level / 100 (a declared derivation — our snapshot has
// no separate haste field; a level-90 need IS a pressed man).
// Legacy: a snapshot WITHOUT closenessToListener gets no budget
// (all trait-gated chat as before) — the model's hand-built
// snapshots keep byte-identical behaviour.
// Run: bun sandbox-tests/chain5-speech-length-test.ts

import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { ageYears } from '../src/game/citizens';
import { STRINGS } from '../src/game/strings';
import {
  conversationQualityGate,
  generateModelConversationForPair,
  meaningGateVerdict,
  meaningNamesInput,
  speakerSnapshotOf,
  type ModelConversationPlace,
} from '../src/game/modelWiring';
import {
  generateConversation,
  targetLengthWords,
  conversationUrgencyOf,
} from '../src/game/localModel/conversationGen';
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

// ── The formula (copied constants, our measured base) ─────────────

{
  check('NB-027: target(0,0) is the measured base', targetLengthWords(0, 0) === 27, `${targetLengthWords(0, 0)}`);
  check('NB-027: target(1,0) = base x 1.6', targetLengthWords(1, 0) === 43, `${targetLengthWords(1, 0)}`);
  check('NB-027: target(0,1) = base x 0.18 (urgency 0.82)', targetLengthWords(0, 1) === 5, `${targetLengthWords(0, 1)}`);
  check('NB-027: target(1,1) = base x 0.18 x 1.18', targetLengthWords(1, 1) === 6, `${targetLengthWords(1, 1)}`);
  check('NB-027: length grows with closeness', targetLengthWords(0.9, 0) > targetLengthWords(0, 0));
  check('NB-027: urgency compresses at high closeness', targetLengthWords(0.9, 0.9) < targetLengthWords(0.9, 0));
  check('NB-027: urgency compresses for a stranger too', targetLengthWords(0, 0.9) < targetLengthWords(0, 0));
  check('NB-027: never below one word', targetLengthWords(1, 1) >= 1 && targetLengthWords(0, 1) >= 1);
}

// ── Hand-built snapshots ──────────────────────────────────────────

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
const wordsOf = (o: { lines: readonly { textAr: string }[] }) =>
  o.lines.reduce((n, l) => n + l.textAr.split(/\s+/).filter(Boolean).length, 0);

// Medium snapshot: job topic, no urgent needs (urgency 0), mood
// high (feel = explanation), soc 1 (wish + question + placeRef),
// honesty 1, piety 0 (farewell). Non-chat ~32 words, chat ~12.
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
const LISTENER = snap({ id: 12, name: 'سارة الحربي', mood: 0, jobLabelAr: 'الخبّاز' });

{
  const stranger = generateConversation(medium(0), LISTENER, CTX);
  const friend = generateConversation(medium(0.9), LISTENER, CTX);
  check(
    'NB-027: a close friend gets more words than a stranger (same urgency)',
    wordsOf(friend) > wordsOf(stranger),
    `friend=${wordsOf(friend)} stranger=${wordsOf(stranger)}`,
  );
  check(
    'NB-027: the friend keeps the chat parts, the stranger drops them',
    friend.lines[0].components.includes('ask:listenerState') &&
      !stranger.lines[0].components.includes('ask:listenerState'),
    `friend=${friend.lines[0].components.join(',')} stranger=${stranger.lines[0].components.join(',')}`,
  );
  check(
    'NB-027: the stranger still keeps the explanation (place + feel)',
    stranger.lines[0].components.some((c) => c.startsWith('placeRef:')) &&
      stranger.lines[0].components.some((c) => c.startsWith('feel:')),
    stranger.lines[0].components.join(','),
  );
  // Explanation share: explanation words / total words.
  const share = (o: { length?: { explanationWords: number; words: number } }) =>
    o.length ? o.length.explanationWords / o.length.words : -1;
  check(
    'NB-027: a stranger line carries more explanation (higher share) than a friend line at the same urgency',
    share(stranger) > share(friend),
    `stranger=${share(stranger).toFixed(2)} friend=${share(friend).toFixed(2)}`,
  );
  check(
    'NB-027: the length report carries target + words + split',
    stranger.length !== undefined && stranger.length.target === 27 && stranger.length.words === wordsOf(stranger),
    JSON.stringify(stranger.length),
  );
}

{
  // Hurried vs relaxed, same close friend, same illness topic
  // (illness outranks need, so the topic cannot change).
  const ill = (urgent: boolean) =>
    medium(0.9, {
      illnessNameAr: 'الحمى',
      needs: urgent ? [{ key: 'food', level: 90 }] : [],
    });
  const relaxed = generateConversation(ill(false), LISTENER, CTX);
  const hurried = generateConversation(ill(true), LISTENER, CTX);
  check(
    'NB-027: urgency is the top need level (derivation)',
    conversationUrgencyOf(ill(true) as never) === 0.9 && conversationUrgencyOf(ill(false) as never) === 0,
  );
  check(
    'NB-027: a hurried close friend stays terse (fewer words than relaxed)',
    wordsOf(hurried) < wordsOf(relaxed),
    `hurried=${wordsOf(hurried)} relaxed=${wordsOf(relaxed)}`,
  );
  check(
    'NB-027: the hurried friend keeps the spine + explanation, drops the chat',
    hurried.lines[0].components.some((c) => c.startsWith('feel:')) &&
      !hurried.lines[0].components.includes('ask:listenerState'),
    hurried.lines[0].components.join(','),
  );
}

{
  // Legacy: no closeness on the snapshot => no budget at all.
  const legacy = snap({
    id: 11,
    name: 'أحمد النجدي',
    closenessToListener: undefined,
    distanceToListener: undefined,
    registerToListener: undefined,
  });
  const out = generateConversation(legacy, LISTENER, CTX);
  check(
    'NB-027: a snapshot without closeness keeps every trait-gated chat part (legacy, no budget)',
    out.lines[0].components.includes('greetWish:soc1') &&
      out.lines[0].components.includes('ask:listenerState') &&
      out.lines.some((l) => l.components.some((c) => c.startsWith('close:farewell'))),
    out.lines.map((l) => l.components.join('|')).join('/'),
  );
  check('NB-027: the legacy report has a null target', out.length?.target === null, JSON.stringify(out.length));
}

// ── Live: the budget does not break truthfulness ──────────────────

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
  return { placeThemeId: themeId, placeLabelAr: STRINGS.themes[themeId]?.name ?? themeId, placeKind: LEISURE_THEMES.has(themeId) ? 'leisure' : 'work' };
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

{
  let shipped = 0;
  let gateFails = 0;
  let meaningFails = 0;
  let totalWords = 0;
  for (const seed of [4242, 777]) {
    driveKingdom(seed, 12, (s, m) => {
      if (m !== 4 && m !== 8 && m !== 12) return;
      const shared = { citizens: s.citizens, cubes: s.cubes, totalMonths: s.totalMonths, population: s.population, gold: s.gold, warehouse: s.warehouse, prices: s.prices, inflationIndex: s.inflationIndex, cultureVector: s.cultureVector, cultureLedger: s.cultureLedger, mizanSnapshots: s.mizanSnapshots, wagePressure: s.wagePressure, health: s.health, chains: s.chains, citizenWealth: s.citizenWealth, decisionLog: s.decisionLog, officeFaxes: s.officeFaxes, policeRecords: s.policeRecords, monthlyBusinessTax: s.monthlyBusinessTax, landRequests: s.landRequests, privateAds: s.privateAds, lastSpentMonth: s.lastSpentMonth, palaceOfPeople: s.palaceOfPeople, bankTrust: s.bankTrust, bankLoans: s.bankLoans, peoplesBank: s.peoplesBank, constructionIstisna: s.constructionIstisna, salarySystem: s.salarySystem, treasurySilver: s.treasurySilver, advisorBriefing: s.advisorBriefing, decrees: s.decrees, provinces: s.provinces, camp: s.camp, provinceEvents: s.provinceEvents, hungerFlag: s.hungerFlag, eternalRecord: s.eternalRecord, lastDeathMonth: s.lastDeathMonth, estates: s.estates, cemetery: s.cemetery, inheritanceTrusts: s.inheritanceTrusts, inheritanceTrustsSilver: s.inheritanceTrustsSilver, assetShares: s.assetShares, shareOffers: s.shareOffers, day: 1, now: NOW, rng: lcg(seed) };
      for (const pair of harnessPairs(s)) {
        const gen = generateModelConversationForPair(pair.a, pair.b, pair.place, shared as never);
        if (!gen) continue;
        shipped++;
        totalWords += wordsOf(gen.output);
        const sp = gen.speaker.id === pair.a.id ? pair.a : pair.b;
        const li = gen.speaker.id === pair.a.id ? pair.b : pair.a;
        const snapSp = speakerSnapshotOf(sp, li, shared as never);
        const snapLi = speakerSnapshotOf(li, sp, shared as never);
        const gate = conversationQualityGate(gen.output, snapSp, snapLi, pair.place);
        if (!gate.ok) gateFails++;
        const subj: string[] = [];
        for (const snap of [snapSp, snapLi]) for (const mem of snap.memories) if (mem.subjectName) subj.push(...mem.subjectName.split(/\s+/));
        const input = meaningNamesInput(shared as never, sp, li, pair.place, subj);
        const mv = meaningGateVerdict(gen.output.lines.map((l) => l.textAr), gen.output.topicKind as never, snapSp, pair.place.placeLabelAr, input);
        if (!mv.ok) meaningFails++;
      }
    });
  }
  console.log(`  (live: ${shipped} shipped, mean words=${shipped ? (totalWords / shipped).toFixed(1) : '—'})`);
  check('NB-027 live: a non-trivial corpus still ships', shipped >= 3, `${shipped}`);
  check('NB-027 live: every shipped conversation still passes the NB-013 gate', gateFails === 0, `${gateFails} failed`);
  check('NB-027 live: every shipped conversation still passes the meaning gate', meaningFails === 0, `${meaningFails} failed`);
}

console.log(`\n==== NB-027 SPEECH LENGTH RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
