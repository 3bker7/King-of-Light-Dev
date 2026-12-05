// Noor Al-Shaab — Chain Step 5, E5: the LIVE similarity battery
// (CREW-LOG §0.4.6: the model's similarity battery re-run on
// LIVE-generated output; caps <= 0.90 per dimension, the fun-plan
// item-8 metric as measured in ai-conversation-test §4).
// Run: bun sandbox-tests/chain5-conversation-battery-test.ts
//
// Corpus: three genesis kingdoms driven 8 months each through the
// REAL monthly processor with the learning flag ON — real jobs,
// real memories, real learned priors, real illnesses — so the
// conversations measured here are generated from processor-evolved
// live state, not synthetic snapshots.
//
// DECLARED corpus rule (and a finding): the seed selection's age
// gate reads (totalMonths - birthMonth)/12 while every other
// system in the game reads the same span as YEARS (citizens'
// ageYears, used by labour, deaths, family and the needs law). No
// living citizen can satisfy both readings at once, so under the
// shipped gate the monthly path writes no conversations in real
// play at all (verified below: the driven months' books stay
// empty). Fixing the gate is NOT E5's scope — the adapter mirrors
// it, and selection parity INCLUDING the gate is proven in the
// adapter suite. This battery therefore forms its pairs from the
// driven kingdoms' live citizens by the selection's own
// co-location and kin rules, with adulthood read by the game's
// canonical age law (ageYears >= 14), and generates through the
// adapter's live pair entry — the text under measurement is 100%
// the shipped adapter + generator; only the pair census uses the
// canonical age reading, as declared here.
//
// DECLARED king persona: genesis holds no workplace at all (the
// player builds them in play), so a processor-only drive can never
// create co-location. At setup the harness themes the empty player
// plots (bakery, cafe, wheat farm, mill, blacksmith, restaurant,
// carpenter — the end-state of completed builds, builtAt set) and
// then lets the game's own labour matching staff them over the
// driven months. Driving is monthly-only: the daily spending layer
// that sets venue preferences never runs, so the corpus is
// crew-pair conversations (venue pairs are covered by the adapter
// suite's monthly fixture). Genesis kingdoms are tiny (10 citizens,
// 2 households — most crew-mates are kin and excluded), so the
// corpus pools pairs harvested at months 4, 8 and 12 across eight
// driven kingdoms: every conversation is generated from that
// month's real processor-evolved state.
import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { ageYears } from '../src/game/citizens';
import {
  generateModelConversationForPair,
  registerOf,
  speakerSnapshotOf,
  type ModelConversationPlace,
} from '../src/game/modelWiring';
import { STRINGS } from '../src/game/strings';
import type { ConversationOutput } from '../src/game/localModel/snapshots';
import type { Citizen, ConversationRecord, GameState, ThemeId } from '../src/game/types';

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

function driveKingdom(
  seed: number,
  months: number,
  onMonth?: (state: GameState, month: number) => void,
): GameState {
  const state0: GameState = createFreshGameState(NOW, seed, lcg(seed ^ 0x5eed), true);
  // King persona (declared in the header): completed builds on the
  // empty player plots, so labour matching has workplaces to staff
  // during the driven months.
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
      cubes: state.cubes,
      warehouse: state.warehouse,
      prices: state.prices,
      inflationIndex: state.inflationIndex,
      population: state.population,
      gold: state.gold,
      arrears: state.arrears,
      citizenWealth: state.citizenWealth,
      citizens: state.citizens,
      nextCitizenId: state.nextCitizenId,
      totalMonths: state.totalMonths,
      officeFaxes: state.officeFaxes,
      policeRecords: state.policeRecords,
      monthlyBusinessTax: state.monthlyBusinessTax,
      landRequests: state.landRequests,
      privateAds: state.privateAds,
      lastSpentMonth: state.lastSpentMonth,
      palaceOfPeople: state.palaceOfPeople,
      bankTrust: state.bankTrust,
      bankLoans: state.bankLoans,
      peoplesBank: state.peoplesBank,
      constructionIstisna: state.constructionIstisna,
      salarySystem: state.salarySystem,
      treasurySilver: state.treasurySilver,
      dailyBought: state.dailyBought as Record<string, number>,
      dailySold: state.dailySold as Record<string, number>,
      lastBankNetWorthWarnMonth: state.lastBankNetWorthWarnMonth,
      taxPolicy: state.taxPolicy,
      decrees: state.decrees,
      advisorBriefing: state.advisorBriefing,
      provinces: state.provinces,
      camp: state.camp,
      provinceEvents: state.provinceEvents,
      hungerFlag: state.hungerFlag,
      isOffline: false,
      eternalRecord: state.eternalRecord,
      lastDeathMonth: state.lastDeathMonth,
      estates: state.estates,
      cemetery: state.cemetery,
      inheritanceTrusts: state.inheritanceTrusts,
      inheritanceTrustsSilver: state.inheritanceTrustsSilver,
      assetShares: state.assetShares,
      shareOffers: state.shareOffers,
      decisionLog: state.decisionLog,
      citizenLearningEnabled: state.citizenLearningEnabled,
      cultureVector: state.cultureVector,
      cultureLedger: state.cultureLedger,
      mizanSnapshots: state.mizanSnapshots,
      wagePressure: state.wagePressure,
      health: state.health,
      chains: state.chains,
      populationLedger: state.populationLedger,
      day: m * 30 + 1,
      now: NOW + m * 3_600_000,
      rng,
    });
    state = {
      ...state,
      totalMonths: mp.totalMonths,
      population: mp.population,
      cubes: mp.cubes,
      warehouse: mp.warehouse,
      gold: mp.gold,
      arrears: mp.arrears,
      citizenWealth: mp.citizenWealth,
      citizens: mp.citizens,
      nextCitizenId: mp.nextCitizenId,
      officeFaxes: mp.officeFaxes,
      policeRecords: mp.policeRecords,
      lastMonthStats: mp.lastMonthStats,
      monthlyBusinessTax: mp.monthlyBusinessTax,
      landRequests: mp.landRequests,
      privateAds: mp.privateAds,
      lastSpentMonth: mp.lastSpentMonth,
      palaceOfPeople: mp.palaceOfPeople,
      bankTrust: mp.bankTrust,
      bankLoans: mp.bankLoans,
      peoplesBank: mp.peoplesBank,
      constructionIstisna: mp.constructionIstisna,
      salarySystem: mp.salarySystem,
      treasurySilver: mp.treasurySilver,
      advisorBriefing: mp.advisorBriefing,
      decrees: mp.decrees,
      provinces: mp.provinces,
      camp: mp.camp,
      provinceEvents: mp.provinceEvents,
      eternalRecord: mp.eternalRecord,
      lastDeathMonth: mp.lastDeathMonth,
      estates: mp.estates,
      cemetery: mp.cemetery,
      inheritanceTrusts: mp.inheritanceTrusts,
      inheritanceTrustsSilver: mp.inheritanceTrustsSilver,
      assetShares: mp.assetShares,
      shareOffers: mp.shareOffers,
      decisionLog: mp.decisionLog,
      cultureVector: mp.cultureVector,
      cultureLedger: mp.cultureLedger,
      mizanSnapshots: mp.mizanSnapshots,
    };
    if (onMonth) onMonth(state, m);
  }
  return state;
}

// ── The battery metric (ai-conversation-test §4, verbatim) ────────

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

const tokens = (text: string) =>
  new Set(text.split(/[^\p{L}]+/u).filter((w) => w.length > 0));

// ── Drive the kingdoms and harvest the corpora ────────────────────

// Harness-mirrored pair census (declared in the header): the
// selection's co-location sources and kin law, adulthood by the
// game's canonical age law. Place construction mirrors the
// adapter's placeForTheme.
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
  const cubeById = new Map(state.cubes.map((c) => [c.id, c]));
  const venues = new Map<number, Citizen[]>();
  for (const c of state.citizens) {
    if (c.preferredVenueCubeId == null) continue;
    const g = venues.get(c.preferredVenueCubeId) ?? [];
    g.push(c);
    venues.set(c.preferredVenueCubeId, g);
  }
  for (const [cubeId, g] of venues) {
    const cube = cubeById.get(cubeId);
    const theme = cube ? (cube.themeId ?? cube.secondThemeId) : null;
    const place: ModelConversationPlace = theme
      ? harnessPlace(theme)
      : { placeThemeId: null, placeLabelAr: 'مكانه المعتاد', placeKind: 'venue' };
    const sorted = [...g].sort((x, y) => x.id - y.id);
    for (let i = 0; i < sorted.length; i++)
      for (let j = i + 1; j < sorted.length; j++) push(sorted[i], sorted[j], place);
  }
  return out;
}

const signatureCorpus: ConversationOutput[] = [];
// NB-044 (E15): the snapshot register of each conversation in
// the signature corpus, in the same order — the per-register
// split reads from this, never from the pooled corpus.
const corpusRegister: string[] = [];
let silencedPairs = 0;
let redrawnPairs = 0;
const corpusMeta: { seed: number; month: number; aId: number; bId: number }[] = [];
const bookCorpus: ConversationRecord[] = [];
const bookSeen = new Set<string>();
const topicCounts = new Map<string, number>();
let richness = '';

for (const seed of [4242, 777, 20261201, 13, 99, 5150, 271828, 314159]) {
  const state = driveKingdom(seed, 12, (s, m) => {
    if (m !== 4 && m !== 8 && m !== 12) return;
    const shared = {
      citizens: s.citizens,
      cubes: s.cubes,
      totalMonths: s.totalMonths,
      eternalRecord: s.eternalRecord,
    };
    for (const pair of harnessPairs(s)) {
      const gen = generateModelConversationForPair(pair.a, pair.b, pair.place, shared);
      if (!gen) {
        silencedPairs++;
        continue;
      }
      if (gen.redrawn) redrawnPairs++;
      signatureCorpus.push(gen.output);
      corpusRegister.push(gen.register);
      corpusMeta.push({ seed, month: m, aId: Math.min(pair.a.id, pair.b.id), bId: Math.max(pair.a.id, pair.b.id) });
      topicCounts.set(gen.output.topicKind, (topicCounts.get(gen.output.topicKind) ?? 0) + 1);
    }
    for (const c of s.citizens) {
      for (const r of c.conversationLog ?? []) {
        if (bookSeen.has(r.id)) continue;
        bookSeen.add(r.id);
        bookCorpus.push(r);
      }
    }
    // Snapshot sanity: snapshots build for every living citizen.
    for (const c of s.citizens) {
      const snap = speakerSnapshotOf(c, s.citizens[0], shared);
      if (snap.mood < -100 || snap.mood > 100) {
        check(`battery: snapshot mood in range (seed ${seed})`, false, `${snap.mood}`);
      }
    }
  });
  const employed = state.citizens.filter((c) => c.jobCubeId != null).length;
  const venued = state.citizens.filter((c) => c.preferredVenueCubeId != null).length;
  const withMemories = state.citizens.filter((c) => (c.memories?.length ?? 0) > 0).length;
  const withPriors = state.citizens.filter((c) => Object.keys(c.priors ?? {}).length > 0).length;
  const ill = state.citizens.filter((c) => c.illness != null).length;
  richness += ` [seed ${seed}: citizens=${state.citizens.length} employed=${employed} venued=${venued} memories=${withMemories} priors=${withPriors} ill=${ill}]`;
}

console.log(`LIVE STATE RICHNESS:${richness}`);
console.log(
  `CORPUS: signature=${signatureCorpus.length} conversations, book=${bookCorpus.length} records; topics: ${[...topicCounts.entries()].map(([k, v]) => `${k}=${v}`).join(' ')}; NB-013 gate: silenced=${silencedPairs} redrawn=${redrawnPairs}`,
);
console.log(
  `FINDING: the driven months wrote ${bookCorpus.length} book records — the seed age gate (see header) makes the monthly conversation path unreachable for living citizens under the game's canonical age law; recorded for the analysts' queue, not fixed here.`,
);
check('battery: signature corpus is non-trivial (>= 12 conversations)', signatureCorpus.length >= 12, `${signatureCorpus.length}`);

// ── Signature-corpus metrics ──────────────────────────────────────

{
  const texts = signatureCorpus.map((o) => o.lines.map((l) => l.textAr).join('\n'));
  let dupPairs = 0;
  let crossPairDups = 0;
  let samePairRepeats = 0;
  let openerSum = 0;
  let structSum = 0;
  let lexSum = 0;
  let pairCount = 0;
  for (let i = 0; i < signatureCorpus.length; i++) {
    for (let j = i + 1; j < signatureCorpus.length; j++) {
      if (texts[i] === texts[j]) {
        dupPairs++;
        const samePair =
          corpusMeta[i].seed === corpusMeta[j].seed &&
          corpusMeta[i].aId === corpusMeta[j].aId &&
          corpusMeta[i].bId === corpusMeta[j].bId;
        if (samePair) samePairRepeats++;
        else crossPairDups++;
      }
      openerSum += multisetJaccard(signatureCorpus[i].lines[0].components, signatureCorpus[j].lines[0].components);
      structSum += multisetJaccard(
        signatureCorpus[i].lines.flatMap((l) => l.components),
        signatureCorpus[j].lines.flatMap((l) => l.components),
      );
      lexSum += setJaccard(tokens(texts[i]), tokens(texts[j]));
      pairCount++;
    }
  }
  const dupRate = pairCount === 0 ? 0 : dupPairs / pairCount;
  const openerSim = pairCount === 0 ? 1 : openerSum / pairCount;
  const structSim = pairCount === 0 ? 1 : structSum / pairCount;
  const lexSim = pairCount === 0 ? 1 : lexSum / pairCount;
  console.log(
    `LIVE SIMILARITY (signature corpus) over ${pairCount} pairs: duplicateRate=${dupRate.toFixed(4)} (crossPair=${crossPairDups}, samePairAcrossMonths=${samePairRepeats}) openerSim=${openerSim.toFixed(4)} structureSim=${structSim.toFixed(4)} lexicalSim=${lexSim.toFixed(4)}`,
  );
  console.log(
    'OBSERVATION: the model generator is state-determined (no month term in its text hash), so the SAME pair with unchanged facts repeats its conversation verbatim in a later month — the seed generator varies by month-seeded rng. Counted above as samePairAcrossMonths; a polish item for the analysts queue, not a battery cap.',
  );
  check('live similarity: exact-duplicate rate across DIFFERENT pairs is 0', crossPairDups === 0, `${crossPairDups} cross-pair duplicates`);
  check('live similarity: mean opener-signature Jaccard <= 0.90', openerSim <= 0.9, openerSim.toFixed(4));
  check('live similarity: mean structure-signature Jaccard <= 0.90', structSim <= 0.9, structSim.toFixed(4));
  check('live similarity: mean lexical Jaccard <= 0.90', lexSim <= 0.9, lexSim.toFixed(4));
}

// ── Per-register metrics (NB-044) ───────────────────────────────
// Each register is judged by ITS OWN pool: the caps apply within
// a register's own conversations, and the cross-register number
// is INFO, never a failure. The formal pool is small by
// construction (few high-rank listeners in a genesis corpus) —
// its numbers compare only within the formal register, never
// against the plain pool's numbers. The split uses the snapshot
// register (registerToListener); the text classifier (registerOf)
// is reported alongside as info — our lines are MSA by text, so
// it reads almost all formal (see the NB-044 suite).

{
  const texts = signatureCorpus.map((o) => o.lines.map((l) => l.textAr).join('\n'));
  const byRegister = new Map<string, number[]>();
  for (let i = 0; i < signatureCorpus.length; i++) {
    const g = byRegister.get(corpusRegister[i]) ?? [];
    g.push(i);
    byRegister.set(corpusRegister[i], g);
  }
  const means = (idx: number[]) => {
    let o = 0;
    let s = 0;
    let l = 0;
    let n = 0;
    for (let a = 0; a < idx.length; a++) {
      for (let b = a + 1; b < idx.length; b++) {
        const i = idx[a];
        const j = idx[b];
        o += multisetJaccard(signatureCorpus[i].lines[0].components, signatureCorpus[j].lines[0].components);
        s += multisetJaccard(
          signatureCorpus[i].lines.flatMap((x) => x.components),
          signatureCorpus[j].lines.flatMap((x) => x.components),
        );
        l += setJaccard(tokens(texts[i]), tokens(texts[j]));
        n++;
      }
    }
    return { opener: n === 0 ? 1 : o / n, structure: n === 0 ? 1 : s / n, lexical: n === 0 ? 1 : l / n, pairs: n };
  };
  for (const [reg, idx] of [...byRegister.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    if (idx.length < 2) {
      console.log(`PER-REGISTER (${reg}): ${idx.length} conversation — too few to score; reported, not judged.`);
      continue;
    }
    const m = means(idx);
    console.log(
      `PER-REGISTER (${reg}): n=${idx.length} over ${m.pairs} pairs: openerSim=${m.opener.toFixed(4)} structureSim=${m.structure.toFixed(4)} lexicalSim=${m.lexical.toFixed(4)}`,
    );
    check(`NB-044 per-register: ${reg} opener-sim <= 0.90 (own pool)`, m.opener <= 0.9, m.opener.toFixed(4));
    check(`NB-044 per-register: ${reg} structure-sim <= 0.90 (own pool)`, m.structure <= 0.9, m.structure.toFixed(4));
    check(`NB-044 per-register: ${reg} lexical-sim <= 0.90 (own pool)`, m.lexical <= 0.9, m.lexical.toFixed(4));
  }
  // Cross-register pairs: information, never a failure.
  const regs = [...byRegister.keys()];
  if (regs.length >= 2) {
    const cross: number[] = [];
    for (let i = 0; i < signatureCorpus.length; i++) {
      for (let j = i + 1; j < signatureCorpus.length; j++) {
        if (corpusRegister[i] !== corpusRegister[j]) cross.push(i, j);
      }
    }
    let o = 0;
    let s = 0;
    let l = 0;
    let n = 0;
    for (let k = 0; k < cross.length; k += 2) {
      const i = cross[k];
      const j = cross[k + 1];
      o += multisetJaccard(signatureCorpus[i].lines[0].components, signatureCorpus[j].lines[0].components);
      s += multisetJaccard(
        signatureCorpus[i].lines.flatMap((x) => x.components),
        signatureCorpus[j].lines.flatMap((x) => x.components),
      );
      l += setJaccard(tokens(texts[i]), tokens(texts[j]));
      n++;
    }
    console.log(
      `PER-REGISTER (cross-register, INFO only): ${n} pairs: openerSim=${n === 0 ? '—' : (o / n).toFixed(4)} structureSim=${n === 0 ? '—' : (s / n).toFixed(4)} lexicalSim=${n === 0 ? '—' : (l / n).toFixed(4)}`,
    );
  }
  // Text-register distribution (info): how registerOf reads the corpus.
  let textEveryday = 0;
  let textFormal = 0;
  for (const o of signatureCorpus) {
    for (const line of o.lines) {
      if (registerOf(line.textAr) === 'everyday') textEveryday++;
      else textFormal++;
    }
  }
  console.log(`PER-REGISTER (text register, INFO only): ${textEveryday + textFormal} lines: everyday=${textEveryday}, formal=${textFormal}`);
}

// ── Book-corpus metrics (text level) ──────────────────────────────
// Runs only when the driven months actually wrote records; under
// the shipped age gate they cannot (see the FINDING above), so an
// empty book corpus is reported, not scored.

if (bookCorpus.length >= 2) {
  const texts = bookCorpus.map((r) => r.lines.map((l) => l.textAr).join('\n'));
  let dupPairs = 0;
  let lexSum = 0;
  let pairCount = 0;
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      if (texts[i] === texts[j]) dupPairs++;
      lexSum += setJaccard(tokens(texts[i]), tokens(texts[j]));
      pairCount++;
    }
  }
  const lexSim = pairCount === 0 ? 1 : lexSum / pairCount;
  console.log(
    `LIVE SIMILARITY (book corpus) over ${pairCount} pairs: duplicates=${dupPairs} lexicalSim=${lexSim.toFixed(4)}`,
  );
  check('live book corpus: no two written records are byte-identical', dupPairs === 0, `${dupPairs}`);
  check('live book corpus: mean lexical Jaccard <= 0.90', lexSim <= 0.9, lexSim.toFixed(4));
} else {
  console.log(
    `LIVE SIMILARITY (book corpus): ${bookCorpus.length} records — too few to score; the battery's verdict rests on the signature corpus above.`,
  );
}

console.log(`\n==== E5 LIVE SIMILARITY BATTERY RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail > 0 ? 1 : 0);
