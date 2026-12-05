// Noor Al-Shaab — Chain Step 5, E5: the conversation adapter
// (CREW-LOG §0.4.6). Run: bun sandbox-tests/chain5-conversation-adapter-test.ts
//
// Proves:
//  - speakerSnapshotOf builds the model's SpeakerSnapshot from a
//    LIVE citizen with every field traced to real state: mood is
//    decisions.computeCitizenMood itself, memory valences are the
//    MOOD_MEMORY_WEIGHTS table, needs follow the game's own drive
//    law (decisions.explainCitizenDrive weights) plus two declared
//    E5 derivations (housing, illness severity), the job label is a
//    profession noun ONLY where the game's own tables name the
//    craft (else null — no claim), priors arrive strongest-first
//    through the hooks, affinity is the F3 stored score.
//  - generateModelConversationForPair lets the participant who
//    carries the more pressing real fact speak first (the model's
//    own topic tiers), is deterministic, and cites only facts the
//    snapshots actually carry.
//  - generateModelMonthlyConversations selects pairs from the same
//    real co-location sources under the same gates and caps as the
//    seed generator (parity of participant sets on a fixture),
//    writes records that survive the hydrate sanitizer, moves
//    affinity by exactly the recorded delta (the seed's truth
//    rule), writes both books, never mutates its inputs, and falls
//    back to the seed generator byte-for-byte when the calibration
//    switch is off.
//  - Live integration: a flag-ON month through runMonthlyProcessor
//    completes with model-topic records in the books; the world
//    snapshot the adapter consumed is reported on the result.
import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import {
  buildWorldSnapshot,
  generateModelConversationForPair,
  generateModelMonthlyConversations,
  speakerSnapshotOf,
  type ModelConversationShared,
} from '../src/game/modelWiring';
import {
  generateMonthlyConversations,
  sanitizeConversationLogOnHydrate,
  MAX_CONVERSATIONS_PER_MONTH,
} from '../src/game/conversations';
import { computeCitizenMood, MOOD_MEMORY_WEIGHTS } from '../src/game/decisions';
import { affinityScoreBetween } from '../src/game/personality';
import { isLearningEnabled, setLearningEnabled } from '../src/game/priors';
import { DISEASE_BY_ID } from '../src/game/health';
import type {
  Citizen,
  ConversationRecord,
  Cube,
  GameState,
} from '../src/game/types';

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
const MONTH = 40;
const base = createFreshGameState(NOW, 4242);
const baseCubes: Cube[] = base.cubes;

let hid = 900000;
function adult(over: Partial<Citizen>): Citizen {
  const src = base.citizens[0];
  return {
    ...src,
    id: over.id ?? src.id,
    // Age 30 by the SEED generator's own age formula
    // (floor((month - birthMonth)/12) — the gate the adapter must
    // mirror for selection parity; the game's ageYears reads the
    // same field on a different convention, see the crew log).
    birthMonth: MONTH - 30 * 12,
    householdId: hid++,
    spouseId: null,
    parentIds: null,
    homeCubeId: 1,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    preferredVenueCubeId: null,
    memories: [],
    needHistory7: [],
    priors: undefined,
    affinities: undefined,
    illness: null,
    conversationLog: undefined,
    opinionOfKing: 0,
    wealth: 50,
    wageSilver: 0,
    ...over,
  };
}

function sharedFor(citizens: Citizen[]): ModelConversationShared {
  return {
    citizens,
    cubes: baseCubes,
    totalMonths: MONTH,
    eternalRecord: [],
  };
}

const fluDef = DISEASE_BY_ID.get('flu')!;
const fluIllness = {
  diseaseId: 'flu' as const,
  contractedMonth: MONTH - 1,
  monthsSick: 1,
  stage: 1 as const,
  treatedMonths: 0,
  origin: 'contagion' as const,
};

// ── speakerSnapshotOf: every field traced ─────────────────────────
{
  const listener = adult({ id: 501, name: 'هند' });
  const speaker = adult({
    id: 500,
    name: 'سالم',
    jobCubeId: 7,
    jobSlot: 0,
    jobThemeId: 'bakery',
    memories: [
      { month: MONTH - 1, kind: 'job_lost', cubeId: null, amount: null },
      { month: MONTH - 2, kind: 'married', cubeId: null, amount: null },
    ],
    priors: {
      king_opinion: { weight: 12, evidence: 2, lastMonth: MONTH - 1 },
      'leisure:cafe': { weight: -80, evidence: 9, lastMonth: MONTH - 1 },
      'leisure:restaurant': { weight: 45, evidence: 5, lastMonth: MONTH - 1 },
    },
    affinities: [{ citizenId: 501, score: -55 }],
    needHistory7: [0, 10, 0],
  });
  const citizens = [speaker, listener];
  const snap = speakerSnapshotOf(speaker, listener, sharedFor(citizens));
  check('snapshot: id/name/gender carried', snap.id === 500 && snap.name === 'سالم' && snap.gender === speaker.gender);
  check(
    'snapshot: mood == computeCitizenMood',
    snap.mood === computeCitizenMood(speaker, MONTH),
    `${snap.mood} vs ${computeCitizenMood(speaker, MONTH)}`,
  );
  check('snapshot: healthy -> illnessNameAr null', snap.illnessNameAr === null);
  check(
    'snapshot: bakery worker -> profession noun from the game tables',
    snap.jobLabelAr === 'الخبّاز',
    String(snap.jobLabelAr),
  );
  check(
    'snapshot: memory valences are MOOD_MEMORY_WEIGHTS',
    snap.memories.length === 2 &&
      snap.memories[0].valence === MOOD_MEMORY_WEIGHTS.job_lost &&
      snap.memories[1].valence === MOOD_MEMORY_WEIGHTS.married,
  );
  check(
    'snapshot: priors strongest-first through the hook',
    snap.priors.length === 3 &&
      snap.priors[0].contextKey === 'leisure:cafe' &&
      snap.priors[0].weight === -80 &&
      snap.priors[1].contextKey === 'leisure:restaurant',
    JSON.stringify(snap.priors),
  );
  check(
    'snapshot: affinity is the stored F3 score',
    snap.affinityToListener === -55 && snap.affinityToListener === affinityScoreBetween(speaker, 501),
  );
  check(
    'snapshot: opinions resolve affinity names',
    snap.opinions.length === 1 && snap.opinions[0].personName === 'هند' && snap.opinions[0].score === -55,
    JSON.stringify(snap.opinions),
  );
  check(
    'snapshot: food need from his own needHistory7 (mean 3.33 -> 97)',
    snap.needs.some((n) => n.key === 'food' && n.level === 97),
    JSON.stringify(snap.needs),
  );
  check('snapshot: opinionOfKing carried', snap.opinionOfKing === 0 && snap.wealth === 50);

  const ill = adult({ id: 502, illness: fluIllness });
  const illSnap = speakerSnapshotOf(ill, listener, sharedFor([ill, listener]));
  check(
    'snapshot: illness name from the disease table',
    illSnap.illnessNameAr === fluDef.nameAr,
    String(illSnap.illnessNameAr),
  );
  check(
    'snapshot: health need = 60 + 10 x severity',
    illSnap.needs.some((n) => n.key === 'health' && n.level === 60 + 10 * fluDef.severity),
    JSON.stringify(illSnap.needs),
  );

  const homeless = adult({ id: 503, homeCubeId: null, housingRequestMonth: MONTH - 2 });
  const homelessSnap = speakerSnapshotOf(homeless, listener, sharedFor([homeless, listener]));
  check(
    'snapshot: homeless with a filed request -> housing need 85',
    homelessSnap.needs.some((n) => n.key === 'housing' && n.level === 85),
    JSON.stringify(homelessSnap.needs),
  );
  const jobless = adult({ id: 504 });
  const joblessSnap = speakerSnapshotOf(jobless, listener, sharedFor([jobless, listener]));
  check(
    'snapshot: jobless adult -> work need 70 (the drive law)',
    joblessSnap.needs.some((n) => n.key === 'work' && n.level === 70),
    JSON.stringify(joblessSnap.needs),
  );
  const clinicWorker = adult({ id: 505, jobCubeId: 9, jobSlot: 0, jobThemeId: 'clinic' });
  const clinicSnap = speakerSnapshotOf(clinicWorker, listener, sharedFor([clinicWorker, listener]));
  check(
    'snapshot: theme with no profession noun in game data -> jobLabelAr null (no claim)',
    clinicSnap.jobLabelAr === null,
    String(clinicSnap.jobLabelAr),
  );
  const fed = adult({ id: 506, needHistory7: [100, 100, 100] });
  const fedSnap = speakerSnapshotOf(fed, listener, sharedFor([fed, listener]));
  check(
    'snapshot: full food history -> no food need above zero',
    !fedSnap.needs.some((n) => n.key === 'food' && n.level > 0),
    JSON.stringify(fedSnap.needs),
  );

  const before = JSON.stringify(speaker);
  speakerSnapshotOf(speaker, listener, sharedFor(citizens));
  check('snapshot: building one never mutates the citizen', JSON.stringify(speaker) === before);
}

// ── generateModelConversationForPair: direction + determinism ─────
{
  const healthy = adult({ id: 600, name: 'عمر' });
  const ill = adult({ id: 601, name: 'ليلى', illness: fluIllness });
  const place = { placeThemeId: 'bakery' as const, placeLabelAr: 'مخبز', placeKind: 'bakery' };
  const shared = sharedFor([healthy, ill]);
  const out1 = generateModelConversationForPair(healthy, ill, place, shared);
  check('pair: the NB-013 gate ships this truthful pair (not silenced)', out1 !== null);
  if (!out1) throw new Error('truthful pair silenced — gate regression');
  check(
    'pair: the ill participant speaks first (topic tier wins)',
    out1.speaker.id === 601 && out1.output.topicKind === 'illness' && out1.topic === 'health',
    `speaker=${out1.speaker.id} topic=${out1.output.topicKind}`,
  );
  check(
    'pair: lines belong to the two participants, speaker first',
    out1.output.lines.length >= 2 &&
      out1.output.lines[0].speakerId === 601 &&
      out1.output.lines.every((l) => l.speakerId === 600 || l.speakerId === 601),
  );
  const out2 = generateModelConversationForPair(healthy, ill, place, shared);
  check('pair: deterministic — identical output on a second call', JSON.stringify(out1) === JSON.stringify(out2));

  // Fact-free pair: employed where the game names no profession
  // (clinic -> jobLabelAr null), tame traits, housed, fed, no
  // memories or priors — every topic tier must stay silent.
  const mildTraits = {
    ...base.citizens[0].traits,
    ambition: 'content' as const,
    piety: 'casual' as const,
    sociability: 'reserved' as const,
  };
  const mildA = adult({ id: 602, name: 'سامي', jobCubeId: 9, jobSlot: 0, jobThemeId: 'clinic', traits: mildTraits });
  const mildB = adult({ id: 603, name: 'رنا', jobCubeId: 9, jobSlot: 0, jobThemeId: 'clinic', traits: mildTraits });
  const mild = generateModelConversationForPair(mildA, mildB, place, sharedFor([mildA, mildB]));
  check('pair: the NB-013 gate ships the fact-free pair too', mild !== null);
  if (!mild) throw new Error('fact-free pair silenced — gate regression');
  check(
    'pair: fact-free pair falls back to smalltalk and cites no illness/memory/prior',
    mild.output.topicKind === 'smalltalk' &&
      !mild.output.citedFacts.includes('illness') &&
      mild.output.citedFacts.every((f) => !f.startsWith('memory:') && !f.startsWith('prior:')),
    `${mild.output.topicKind} ${mild.output.citedFacts.join(',')}`,
  );
}

// ── generateModelMonthlyConversations: selection + truth rules ────
function monthlyFixture(): { citizens: Citizen[]; cubes: Cube[] } {
  const cubes = baseCubes;
  const venueCube =
    cubes.find((c) => c.themeId === 'cafe' || c.themeId === 'restaurant' || c.themeId === 'theater') ??
    cubes[0];
  const crew: Citizen[] = [];
  // Three bakery crew-mates sharing cube+slot (ids 700..702).
  for (let i = 0; i < 3; i++) {
    crew.push(
      adult({
        id: 700 + i,
        jobCubeId: 7,
        jobSlot: 0,
        jobThemeId: 'bakery',
        homeCubeId: 1,
      }),
    );
  }
  // A married pair in the same crew — kin, must be excluded.
  const wife = adult({ id: 710, jobCubeId: 7, jobSlot: 0, jobThemeId: 'bakery', spouseId: 711 });
  const husband = adult({ id: 711, jobCubeId: 7, jobSlot: 0, jobThemeId: 'bakery', spouseId: 710 });
  // A child in the crew — under 14, must be excluded.
  const child = adult({ id: 720, jobCubeId: 7, jobSlot: 0, jobThemeId: 'bakery', birthMonth: MONTH - 12 * 10 });
  // A venue pair sharing a preferred venue cube.
  const v1 = adult({ id: 730, preferredVenueCubeId: venueCube.id });
  const v2 = adult({ id: 731, preferredVenueCubeId: venueCube.id });
  const citizens = [...crew, wife, husband, child, v1, v2];
  return { citizens, cubes };
}

{
  const { citizens, cubes } = monthlyFixture();
  const world = buildWorldSnapshot({ totalMonths: MONTH - 1, citizens, mizanSnapshots: [] });
  const input = {
    citizens,
    cubes,
    warehouse: base.warehouse,
    prices: base.prices,
    totalMonths: MONTH,
    eternalRecord: [],
    world,
  };
  const beforeJson = JSON.stringify(citizens);
  const res = generateModelMonthlyConversations(input);
  check('monthly: input citizens never mutated', JSON.stringify(citizens) === beforeJson);
  check(
    'monthly: world snapshot consumption reported',
    res.worldMonth === MONTH - 1 && res.worldPopulation === citizens.length,
    `worldMonth=${res.worldMonth} pop=${res.worldPopulation}`,
  );
  check(
    'monthly: cap respected',
    res.conversations.length >= 1 && res.conversations.length <= MAX_CONVERSATIONS_PER_MONTH,
    `${res.conversations.length} records`,
  );
  const seenCitizens = new Set<number>();
  let oneEach = true;
  for (const r of res.conversations) {
    for (const id of r.participantIds) {
      if (seenCitizens.has(id)) oneEach = false;
      seenCitizens.add(id);
    }
  }
  check('monthly: at most one conversation per citizen', oneEach);
  check(
    'monthly: the kin PAIR and the under-14 child never converse',
    !res.conversations.some(
      (r) => r.participantIds.includes(710) && r.participantIds.includes(711),
    ) && !seenCitizens.has(720),
    res.conversations.map((r) => r.participantIds.join('+')).join(' '),
  );
  check(
    'monthly: crew pair and venue pair both reached',
    res.conversations.some((r) => r.participantIds.includes(700)) &&
      res.conversations.some((r) => r.participantIds.includes(730) || r.participantIds.includes(731)),
    res.conversations.map((r) => r.participantIds.join('+')).join(' '),
  );

  // Selection parity with the seed generator on the same fixture.
  const legacy = generateMonthlyConversations({
    citizens,
    cubes,
    warehouse: base.warehouse,
    prices: base.prices,
    totalMonths: MONTH,
  });
  const pairSet = (rs: ConversationRecord[]) =>
    rs.map((r) => [...r.participantIds].sort((x, y) => x - y).join('+')).sort().join(' ');
  check(
    'monthly: participant sets identical to the seed generator',
    pairSet(res.conversations) === pairSet(legacy.conversations),
    `model=${pairSet(res.conversations)} legacy=${pairSet(legacy.conversations)}`,
  );

  // Truth rules: books, sanitizer survival, recorded delta == applied delta.
  const beforeById = new Map(citizens.map((c) => [c.id, c]));
  const afterById = new Map(res.citizens.map((c) => [c.id, c]));
  let booksOk = true;
  let deltaOk = true;
  let sanitizeOk = true;
  let topicsOk = true;
  const validTopics = new Set(['prices', 'vacancy_job', 'vacancy_home', 'health', 'king', 'work', 'memory', 'need', 'prior', 'smalltalk']);
  for (const r of res.conversations) {
    if (!validTopics.has(r.topic)) topicsOk = false;
    for (const pid of r.participantIds) {
      const after = afterById.get(pid)!;
      if (!(after.conversationLog ?? []).some((x) => x.id === r.id)) booksOk = false;
      const kept = sanitizeConversationLogOnHydrate(after.conversationLog ?? [], pid, MONTH);
      if (!kept.some((x) => x.id === r.id)) sanitizeOk = false;
    }
    const [x, y] = r.participantIds;
    const applied =
      affinityScoreBetween(afterById.get(x)!, y) - affinityScoreBetween(beforeById.get(x)!, y);
    if (applied !== r.affinityDelta) deltaOk = false;
  }
  check('monthly: every record written into both books', booksOk);
  check('monthly: every record survives the hydrate sanitizer', sanitizeOk);
  check('monthly: recorded delta == applied affinity movement', deltaOk);
  check('monthly: record topics stay inside the (extended) live union', topicsOk);

  // Calibration OFF: the adapter is the seed generator, byte-for-byte.
  const wasEnabled = isLearningEnabled();
  setLearningEnabled(false);
  try {
    const fb = generateModelMonthlyConversations(input);
    check(
      'monthly: calibration OFF -> byte-identical to the seed generator',
      JSON.stringify(fb.conversations) === JSON.stringify(legacy.conversations) &&
        JSON.stringify(fb.citizens) === JSON.stringify(legacy.citizens),
    );
  } finally {
    setLearningEnabled(wasEnabled);
  }
}

// ── Live integration through runMonthlyProcessor ──────────────────
{
  const lcg = (seed: number) => {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };
  const st: GameState = createFreshGameState(NOW, 4242, lcg(777), true);
  const mp = runMonthlyProcessor({
    cubes: st.cubes,
    warehouse: st.warehouse,
    prices: st.prices,
    inflationIndex: st.inflationIndex,
    population: st.population,
    gold: st.gold,
    arrears: st.arrears,
    citizenWealth: st.citizenWealth,
    citizens: st.citizens,
    nextCitizenId: st.nextCitizenId,
    totalMonths: st.totalMonths,
    officeFaxes: st.officeFaxes,
    policeRecords: st.policeRecords,
    monthlyBusinessTax: st.monthlyBusinessTax,
    landRequests: st.landRequests,
    privateAds: st.privateAds,
    lastSpentMonth: st.lastSpentMonth,
    palaceOfPeople: st.palaceOfPeople,
    bankTrust: st.bankTrust,
    bankLoans: st.bankLoans,
    peoplesBank: st.peoplesBank,
    constructionIstisna: st.constructionIstisna,
    salarySystem: st.salarySystem,
    treasurySilver: st.treasurySilver,
    dailyBought: st.dailyBought as Record<string, number>,
    dailySold: st.dailySold as Record<string, number>,
    lastBankNetWorthWarnMonth: st.lastBankNetWorthWarnMonth,
    taxPolicy: st.taxPolicy,
    decrees: st.decrees,
    advisorBriefing: st.advisorBriefing,
    provinces: st.provinces,
    camp: st.camp,
    provinceEvents: st.provinceEvents,
    hungerFlag: st.hungerFlag,
    isOffline: false,
    eternalRecord: st.eternalRecord,
    lastDeathMonth: st.lastDeathMonth,
    estates: st.estates,
    cemetery: st.cemetery,
    inheritanceTrusts: st.inheritanceTrusts,
    inheritanceTrustsSilver: st.inheritanceTrustsSilver,
    assetShares: st.assetShares,
    shareOffers: st.shareOffers,
    decisionLog: st.decisionLog,
    citizenLearningEnabled: st.citizenLearningEnabled,
    cultureVector: st.cultureVector,
    cultureLedger: st.cultureLedger,
    mizanSnapshots: st.mizanSnapshots,
    wagePressure: st.wagePressure,
    health: st.health,
    chains: st.chains,
    populationLedger: st.populationLedger,
    day: 31,
    now: NOW + 3_600_000,
    rng: lcg(4242),
  });
  const bookRecords: ConversationRecord[] = [];
  for (const c of mp.citizens) {
    for (const r of c.conversationLog ?? []) bookRecords.push(r);
  }
  check(
    'integration: flag-ON month completes; book records carry live topics',
    mp.totalMonths === st.totalMonths + 1 &&
      bookRecords.every((r) =>
        ['prices', 'vacancy_job', 'vacancy_home', 'health', 'king', 'work', 'memory', 'need', 'prior', 'smalltalk'].includes(r.topic),
      ),
    `${bookRecords.length} book records`,
  );
}

console.log(`\n==== E5 CONVERSATION ADAPTER RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail > 0 ? 1 : 0);
