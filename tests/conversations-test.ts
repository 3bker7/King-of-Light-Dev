// Noor Al-Shaab — Mega-audit Tier 6 (CONVERSATION SEED) harness.
// Runs the real game modules, no UI.
// Run: bun tests/conversations-test.ts
//
// Owner authorization 2026-11-29: a SEED of the conversation system
// is planted inside the fix program — co-located citizens (crew-mates,
// venue-sharers) hold conversations composed from REAL state (a real
// price deviation, a real vacancy, a real illness, a real opinion),
// the talk moves their F3 bond by a recorded amount, and every
// conversation is written into BOTH participants' books, readable as
// an open book. This suite proves: co-location -> record from real
// state -> relationship moved -> log readable -> forged logs die at
// hydrate -> seeded replay is deterministic.
import { createFreshGameState } from '../src/game/gameState';
import {
  formatConversationBook,
  generateMonthlyConversations,
  sanitizeConversationLogOnHydrate,
  MAX_CONVERSATIONS_PER_MONTH,
  MAX_CONVERSATION_LOG,
} from '../src/game/conversations';
import { affinityScoreBetween, runPeerContactsPass } from '../src/game/personality';
import { createSeededRng } from '../src/game/rng';
import { BASE_BUY_PRICES } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
import type { Citizen, ConversationRecord } from '../src/game/types';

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

const TM = 200;
const fresh = createFreshGameState(41);
const template = fresh.citizens[0];

const mkCitizen = (over: Partial<Citizen>): Citizen => ({
  ...template,
  spouseId: null,
  parentIds: null,
  jobCubeId: null,
  jobSlot: null,
  jobThemeId: null,
  employerId: null,
  homeCubeId: null,
  householdId: 900,
  wealth: 0,
  wealthClass: 'unemployed',
  opinionOfKing: 0,
  memories: [],
  wardrobe: { outfits: [], current: -1 },
  illness: null,
  skills: undefined,
  affinities: undefined,
  conversationLog: undefined,
  preferredVenueCubeId: null,
  birthMonth: TM - 30, // 30 years old (game age law)
  ...over,
});

const farmCube = fresh.cubes.find((c) => c.themeId === 'farm' && c.owner === 'player')!;
const crewPair = (): Citizen[] => [
  mkCitizen({ id: 1, householdId: 901, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm' }),
  mkCitizen({ id: 2, householdId: 902, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm' }),
];

// ---------- Co-location -> a record composed from real state ----------
{
  const pair = crewPair();
  const res = generateMonthlyConversations({
    citizens: pair,
    cubes: fresh.cubes,
    warehouse: fresh.warehouse,
    prices: fresh.prices,
    totalMonths: TM,
    rng: createSeededRng(7),
  });
  check('SEED: crew-mates standing together hold a conversation', res.conversations.length === 1, `got ${res.conversations.length}`);
  const rec = res.conversations[0];
  check(
    'SEED: the record names its real participants and month',
    rec.participantIds.includes(1) && rec.participantIds.includes(2) && rec.month === TM
  );
  check(
    'SEED: the talk has three spoken lines (open, reply, close), all real text',
    rec.lines.length === 3 && rec.lines.every((l) => l.textAr.trim().length > 0)
  );
  check(
    'SEED: only the two participants speak',
    rec.lines.every((l) => l.speakerId === 1 || l.speakerId === 2) &&
      rec.lines[0].speakerId === rec.lines[2].speakerId &&
      rec.lines[1].speakerId !== rec.lines[0].speakerId
  );
  check(
    'SEED: the conversation happened AT their workplace',
    rec.placeThemeId === 'farm',
    `got ${rec.placeThemeId}`
  );

  // ---------- The relationship moved, by exactly the recorded amount ----------
  const aAfter = res.citizens.find((c) => c.id === 1)!;
  const bAfter = res.citizens.find((c) => c.id === 2)!;
  check(
    'SEED: the recorded delta IS the stored movement, on BOTH sides (no phantom claims)',
    affinityScoreBetween(aAfter, 2) === rec.affinityDelta &&
      affinityScoreBetween(bAfter, 1) === rec.affinityDelta,
    `delta=${rec.affinityDelta} a->b=${affinityScoreBetween(aAfter, 2)} b->a=${affinityScoreBetween(bAfter, 1)}`
  );

  // In the real monthly flow the contacts pass runs first (crew bond
  // +8), and the conversation then moves that STORED bond for real.
  const bonded = runPeerContactsPass(crewPair());
  const before = affinityScoreBetween(bonded[0], 2);
  const flow = generateMonthlyConversations({
    citizens: bonded,
    cubes: fresh.cubes,
    warehouse: fresh.warehouse,
    prices: fresh.prices,
    totalMonths: TM,
    rng: createSeededRng(7),
  });
  const flowRec = flow.conversations[0];
  const flowAfter = flow.citizens.find((c) => c.id === 1)!;
  check(
    'SEED: on a stored bond the conversation moves the relationship for real',
    flowRec !== undefined &&
      flowRec.affinityDelta !== 0 &&
      affinityScoreBetween(flowAfter, 2) === before + flowRec.affinityDelta,
    `before=${before} delta=${flowRec?.affinityDelta} after=${affinityScoreBetween(flowAfter, 2)}`
  );

  // ---------- The book: written for both, readable as an open book ----------
  check(
    'SEED: the record is written into BOTH participants books',
    (aAfter.conversationLog ?? []).some((r) => r.id === rec.id) &&
      (bAfter.conversationLog ?? []).some((r) => r.id === rec.id)
  );
  const book = formatConversationBook(aAfter, res.citizens);
  check(
    'SEED: the open book resolves the partner name and the topic label',
    book.length === 1 &&
      book[0].otherName === bAfter.name &&
      book[0].topicAr.length > 0 &&
      book[0].lines.length === 3 &&
      book[0].affinityDelta === rec.affinityDelta
  );
}

// ---------- Truthfulness: the topic follows the REAL world ----------
{
  const pair = crewPair();
  const shocked = { ...fresh.prices, crops: Math.round(BASE_BUY_PRICES.crops * 2) };
  const res = generateMonthlyConversations({
    citizens: pair,
    cubes: fresh.cubes,
    warehouse: fresh.warehouse,
    prices: shocked,
    totalMonths: TM,
    rng: createSeededRng(7),
  });
  const rec = res.conversations[0];
  check(
    'SEED: a real 100% price shock becomes the topic, naming the real good',
    rec !== undefined &&
      rec.topic === 'prices' &&
      rec.lines[0].textAr.includes(STRINGS.resources.crops),
    `topic=${rec?.topic} opener=${rec?.lines[0]?.textAr}`
  );

  const calm = generateMonthlyConversations({
    citizens: crewPair(),
    cubes: fresh.cubes,
    warehouse: fresh.warehouse,
    prices: fresh.prices,
    totalMonths: TM,
    rng: createSeededRng(7),
  });
  check(
    'SEED: at base prices nobody invents a price story',
    calm.conversations.every((r) => r.topic !== 'prices')
  );
}

// ---------- Who may not speak: children and kin ----------
{
  const kids = [
    mkCitizen({ id: 5, householdId: 905, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm', birthMonth: TM - 10 }),
    mkCitizen({ id: 6, householdId: 906, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm', birthMonth: TM - 10 }),
  ];
  const resKids = generateMonthlyConversations({
    citizens: kids,
    cubes: fresh.cubes,
    warehouse: fresh.warehouse,
    prices: fresh.prices,
    totalMonths: TM,
    rng: createSeededRng(7),
  });
  check('SEED: children do not hold recorded conversations', resKids.conversations.length === 0);

  const spouses = [
    mkCitizen({ id: 7, householdId: 907, spouseId: 8, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm' }),
    mkCitizen({ id: 8, householdId: 907, spouseId: 7, jobCubeId: farmCube.id, jobSlot: 0, jobThemeId: 'farm' }),
  ];
  const resKin = generateMonthlyConversations({
    citizens: spouses,
    cubes: fresh.cubes,
    warehouse: fresh.warehouse,
    prices: fresh.prices,
    totalMonths: TM,
    rng: createSeededRng(7),
  });
  check('SEED: kin talk at home, not in the recorded peer book', resKin.conversations.length === 0);

  const strangers = [
    mkCitizen({ id: 9, householdId: 909 }),
    mkCitizen({ id: 10, householdId: 910 }),
  ];
  const resNone = generateMonthlyConversations({
    citizens: strangers,
    cubes: fresh.cubes,
    warehouse: fresh.warehouse,
    prices: fresh.prices,
    totalMonths: TM,
    rng: createSeededRng(7),
  });
  check('SEED: citizens who never meet hold no conversation', resNone.conversations.length === 0);
}

// ---------- The monthly cap and the book cap ----------
{
  const crowd: Citizen[] = [];
  for (let p = 0; p < 10; p++) {
    crowd.push(
      mkCitizen({ id: 100 + p * 2, householdId: 1000 + p * 2, preferredVenueCubeId: farmCube.id }),
      mkCitizen({ id: 101 + p * 2, householdId: 1001 + p * 2, preferredVenueCubeId: farmCube.id })
    );
  }
  // V3.640: the crowd meets at a standing leisure venue.
  const venueCubes = fresh.cubes.map((c) =>
    c.id === farmCube.id ? { ...c, themeId: 'theater' as const, secondThemeId: null, degraded: false } : c);
  const res = generateMonthlyConversations({
    citizens: crowd,
    cubes: venueCubes,
    warehouse: fresh.warehouse,
    prices: fresh.prices,
    totalMonths: TM,
    rng: createSeededRng(7),
  });
  check(
    'SEED: a month never records more than the cap, however crowded',
    res.conversations.length > 0 && res.conversations.length <= MAX_CONVERSATIONS_PER_MONTH,
    `got ${res.conversations.length}`
  );
}

// ---------- Determinism: same seed, same talk ----------
{
  const run = () =>
    generateMonthlyConversations({
      citizens: crewPair(),
      cubes: fresh.cubes,
      warehouse: fresh.warehouse,
      prices: fresh.prices,
      totalMonths: TM,
      rng: createSeededRng(42),
    });
  const r1 = run();
  const r2 = run();
  check(
    'SEED: the same seed replays the same conversations bit-for-bit',
    JSON.stringify(r1.conversations) === JSON.stringify(r2.conversations) &&
      JSON.stringify(r1.citizens) === JSON.stringify(r2.citizens)
  );
}

// ---------- Hydrate: forged books die, real books survive ----------
{
  const good: ConversationRecord = {
    id: 'conv-200-1-2',
    month: TM,
    participantIds: [1, 2],
    topic: 'work',
    lines: [{ speakerId: 1, textAr: 'حديث حقيقي' }],
    affinityDelta: 99, // forged magnitude — must clamp to the recorded band
    placeThemeId: 'farm',
  };
  const forged: unknown[] = [
    good,
    { ...good, id: 'x1', topic: 'not_a_topic' },
    { ...good, id: 'x2', month: TM + 50 }, // from the future
    { ...good, id: 'x3', participantIds: [2, 3] }, // owner not a participant
    { ...good, id: 'x4', lines: [{ speakerId: 9, textAr: 'شبح يتكلم' }] }, // ghost speaker
    { ...good, id: 'x5', lines: [] }, // nobody spoke
    { ...good, id: 'conv-200-1-2' }, // duplicate id
  ];
  const cleaned = sanitizeConversationLogOnHydrate(forged, 1, TM);
  check(
    'SEED: hydrate keeps only the one well-formed record',
    cleaned.length === 1 && cleaned[0].id === 'conv-200-1-2',
    `kept=${cleaned.map((r) => r.id).join(',')}`
  );
  check(
    'SEED: a forged bond magnitude is clamped to the honest band',
    cleaned[0].affinityDelta === 6,
    `got ${cleaned[0].affinityDelta}`
  );
  const flood = Array.from({ length: 30 }, (_, i) => ({
    ...good,
    id: `flood-${i}`,
    month: TM - 1,
  }));
  check(
    'SEED: the book is capped at its recorded size',
    sanitizeConversationLogOnHydrate(flood, 1, TM).length === MAX_CONVERSATION_LOG
  );
}

console.log(`\n==== CONVERSATIONS (TIER 6 SEED) RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) {
  console.log('FAILURES:', failures.join(' | '));
  process.exit(1);
}
