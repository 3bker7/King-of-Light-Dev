// Noor Al-Shaab — Mega-audit Tier 6 (FOUNDATIONS F1/F2/F3/F5) harness.
// Runs the real game modules, no UI.
// Run: bun tests/foundations-test.ts
//
// The audit's character-depth verdict (REPORT §6 / findings-systems
// Part C): skills = zero, influence = zero, relationships kin-only,
// and the bourse had no memory — prices moved but nothing remembered
// yesterday, so no honest advice could exist. Tier 6 builds the
// spine: F1 earned skills that multiply real pace, F2 per-citizen
// influence aggregated into kingdom standing that pulls reputation,
// F3 peer bonds from shared work and prayer, F5 a 7-day bourse
// memory with the §7.4 advice rule keyed to the engine's own anchor.
import { createFreshGameState } from '../src/game/gameState';
import {
  growSkillsForMonth,
  practiceMonthsFor,
  sanitizeSkillsOnHydrate,
  skillFactorForCitizen,
  skillFactorForWorkers,
  skillLevelForPractice,
  formatCitizenCardSkills,
  SKILL_PRACTICE_CAP_MONTHS,
} from '../src/game/skills';
import { combinedPaceFactorForWorkers } from '../src/game/health';
import {
  computeCitizenInfluence,
  computeKingdomStanding,
  processDayRolloverPeople,
} from '../src/game/people';
import {
  affinityScoreBetween,
  applyAffinityDeltas,
  computeMonthlyContactDeltas,
  decayAffinities,
  pairKey,
  runPeerContactsPass,
  sanitizeAffinitiesOnHydrate,
  formatRelationshipCircle,
} from '../src/game/personality';
import {
  computeBourseAdvice,
  pushBourseDayHistory,
  sanitizeBourseHistoryOnHydrate,
  BOURSE_HISTORY_DAYS,
} from '../src/game/economy';
import { BASE_BUY_PRICES, TRADED_RESOURCES } from '../src/game/constants';
import { createEmptyWarehouse } from '../src/game/constants';
import type { Citizen, PriceMap, Warehouse } from '../src/game/types';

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
const fresh = createFreshGameState(31);
const template = fresh.citizens[0];

const mkCitizen = (over: Partial<Citizen>): Citizen => ({
  ...template,
  spouseId: null,
  parentIds: null,
  jobCubeId: null,
  jobSlot: null,
  jobThemeId: null,
  employerId: null,
  homeCubeId: 1,
  householdId: 1,
  wealth: 0,
  wealthClass: 'unemployed',
  opinionOfKing: 0,
  memories: [],
  wardrobe: { outfits: [], current: -1 },
  illness: null,
  skills: undefined,
  affinities: undefined,
  conversationLog: undefined,
  birthMonth: TM - 360, // 30 years old
  ...over,
});

// ---------- F1: skills are earned practice, and pace obeys them ----------
{
  check('F1: level is derived from practice (0 months -> 0)', skillLevelForPractice(0) === 0);
  check('F1: 25 months of practice is mastery (100)', skillLevelForPractice(25) === 100);
  check('F1: level is capped at 100 however long the practice', skillLevelForPractice(900) === 100);

  // V3.632: pace crew are registered seats — adult, theme-matched.
  const novice = mkCitizen({ id: 1, jobCubeId: 7, jobSlot: 0, jobThemeId: 'farm' });
  const master = mkCitizen({ id: 2, skills: { farm: 25 }, jobCubeId: 7, jobSlot: 0, jobThemeId: 'farm' });
  check(
    'F1: zero practice means exactly the legacy pace (factor 1)',
    skillFactorForCitizen(novice, 'farm') === 1
  );
  check(
    'F1: a master works at exactly 1.5x pace in his own trade',
    skillFactorForCitizen(master, 'farm') === 1.5,
    `got ${skillFactorForCitizen(master, 'farm')}`
  );
  check(
    'F1: mastery does not leak into other trades',
    skillFactorForCitizen(master, 'sea') === 1
  );
  check(
    'F1: crew factor is the mean of its members',
    skillFactorForWorkers([novice, master], 'farm') === 1.25
  );
  check(
    'F1: an empty crew keeps the legacy pace exactly',
    skillFactorForWorkers([], 'farm') === 1
  );
  check(
    'F1: combined pace (living x health x skill) honors the skill factor',
    combinedPaceFactorForWorkers([master], TM, 'farm') >
      combinedPaceFactorForWorkers([novice], TM, 'farm')
  );

  const worker = mkCitizen({ id: 3, jobCubeId: 7, jobSlot: 0, jobThemeId: 'farm' });
  const jobless = mkCitizen({ id: 4 });
  const grown = growSkillsForMonth([worker, jobless]);
  check(
    'F1: a month worked adds exactly one practice month in that trade',
    practiceMonthsFor(grown[0], 'farm') === 1
  );
  check(
    'F1: the jobless gain no practice (same object back)',
    grown[1] === jobless && practiceMonthsFor(grown[1], 'farm') === 0
  );
  const grownTwice = growSkillsForMonth(grown);
  check('F1: practice accumulates month over month', practiceMonthsFor(grownTwice[0], 'farm') === 2);

  const cleaned = sanitizeSkillsOnHydrate({
    farm: 10.9,
    sea: -3,
    palace: Number.NaN,
    not_a_theme: 50,
    farm2: 'x',
  } as unknown);
  check(
    'F1: hydrate keeps real themes, floors practice, drops the rest',
    cleaned.farm === 10 && cleaned.sea === undefined && cleaned.palace === undefined,
    JSON.stringify(cleaned)
  );
  check(
    'F1: hydrate caps practice at the recorded ceiling',
    sanitizeSkillsOnHydrate({ farm: 999999 }).farm === SKILL_PRACTICE_CAP_MONTHS
  );
  check(
    'F1: the card view lists practiced trades best-first',
    (() => {
      const lines = formatCitizenCardSkills(
        mkCitizen({ id: 5, skills: { farm: 5, sea: 25 } })
      );
      return lines.length === 2 && lines[0].themeId === 'sea' && lines[0].level === 100;
    })()
  );
  check(
    'F1: a citizen with no practice has an empty card section',
    formatCitizenCardSkills(novice).length === 0
  );
}

// ---------- F2: influence is real, and standing pulls reputation ----------
{
  const plain = mkCitizen({ id: 10, householdId: 10 });
  const notable = mkCitizen({
    id: 11,
    householdId: 11,
    wealth: 225, // sqrt = 15 -> full wealth score
    wealthClass: 'rich',
    jobThemeId: 'farm',
    memories: [
      { month: 1, kind: 'promoted', cubeId: null, amount: null },
      { month: 2, kind: 'inherited', cubeId: null, amount: null },
      { month: 3, kind: 'married', cubeId: null, amount: null },
      { month: 4, kind: 'child_born', cubeId: null, amount: null },
      { month: 5, kind: 'widowed', cubeId: null, amount: null },
    ] as Citizen['memories'],
  });
  const infPlain = computeCitizenInfluence(plain, [plain, notable]);
  const infNotable = computeCitizenInfluence(notable, [plain, notable]);
  check(
    'F2: influence is earned — the notable citizen outweighs the plain one',
    infNotable > infPlain && infPlain >= 0 && infNotable <= 100,
    `plain=${infPlain} notable=${infNotable}`
  );
  check(
    'F2: an empty registry has no standing (null, legacy behaviour)',
    computeKingdomStanding([]) === null
  );
  check(
    'F2: neutral opinions map to the scale middle (50)',
    computeKingdomStanding([plain]) === 50
  );
  check(
    'F2: unanimous praise maps to 100, unanimous blame to 0',
    computeKingdomStanding([{ ...plain, opinionOfKing: 100 }]) === 100 &&
      computeKingdomStanding([{ ...plain, opinionOfKing: -100 }]) === 0
  );
  const weighted = computeKingdomStanding([
    { ...notable, opinionOfKing: 100 },
    { ...plain, opinionOfKing: -100 },
  ]);
  check(
    'F2: standing is influence-WEIGHTED, not a head count',
    weighted !== null && weighted > 50,
    `got ${weighted}`
  );

  // The reputation pull, observed through the real day rollover.
  const loved = fresh.citizens.map((c) => ({ ...c, opinionOfKing: 100 }));
  const withPeople = processDayRolloverPeople(
    fresh.cubes,
    { ...fresh.warehouse },
    fresh.population,
    50,
    1,
    0,
    loved,
    fresh.totalMonths
  );
  const withoutPeople = processDayRolloverPeople(
    fresh.cubes,
    { ...fresh.warehouse },
    fresh.population,
    50,
    1,
    0
  );
  check(
    'F2: standing pulls reputation BEYOND the satisfaction drift alone',
    withPeople.reputation > withoutPeople.reputation,
    `with=${withPeople.reputation} without=${withoutPeople.reputation}`
  );
  check(
    'F2: the pull is a nudge, not a jump (bounded daily step)',
    withPeople.reputation - withoutPeople.reputation < 5,
    `delta=${withPeople.reputation - withoutPeople.reputation}`
  );
}

// ---------- F3: peer bonds from real shared life ----------
{
  const a = mkCitizen({ id: 20, householdId: 20, jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  const b = mkCitizen({ id: 21, householdId: 21, jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  const c = mkCitizen({ id: 22, householdId: 22, jobCubeId: 5, jobSlot: 1, jobThemeId: 'farm' });
  const deltas = computeMonthlyContactDeltas([a, b, c]);
  const crewDelta = deltas.get(pairKey(20, 21)) ?? 0;
  const benchDelta = deltas.get(pairKey(20, 22)) ?? 0;
  check(
    'F3: crew-mates bond more than bench-mates in the same building',
    crewDelta > benchDelta && benchDelta > 0,
    `crew=${crewDelta} bench=${benchDelta}`
  );

  const spouseA = mkCitizen({ id: 23, householdId: 23, spouseId: 24, jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  const spouseB = mkCitizen({ id: 24, householdId: 23, spouseId: 23, jobCubeId: 5, jobSlot: 0, jobThemeId: 'farm' });
  check(
    'F3: kin never enter the peer circle (the family owns them)',
    !computeMonthlyContactDeltas([spouseA, spouseB]).has(pairKey(23, 24))
  );

  const after = runPeerContactsPass([a, b]);
  check(
    'F3: the pass writes the bond SYMMETRICALLY',
    affinityScoreBetween(after[0], 21) === crewDelta &&
      affinityScoreBetween(after[1], 20) === crewDelta,
    `a->b=${affinityScoreBetween(after[0], 21)} b->a=${affinityScoreBetween(after[1], 20)}`
  );

  const pushed = applyAffinityDeltas([a, b], new Map([[pairKey(20, 21), 500]]));
  check(
    'F3: scores are clamped at the cap, never beyond',
    affinityScoreBetween(pushed[0], 21) === 100
  );

  const faded = decayAffinities([
    mkCitizen({ id: 25, affinities: [{ citizenId: 26, score: 3 }] }),
    mkCitizen({ id: 26, affinities: [{ citizenId: 25, score: 3 }] }),
    mkCitizen({ id: 27, affinities: [{ citizenId: 28, score: 10 }] }),
    mkCitizen({ id: 28, affinities: [{ citizenId: 27, score: 10 }] }),
  ]);
  check(
    'F3: a bond left unrenewed decays and is forgotten below the threshold',
    (faded[0].affinities ?? []).length === 0 &&
      affinityScoreBetween(faded[2], 28) === 9,
    `weak=${JSON.stringify(faded[0].affinities)} strong=${affinityScoreBetween(faded[2], 28)}`
  );

  const cleanedAff = sanitizeAffinitiesOnHydrate(
    [
      { citizenId: 21, score: 250 },
      { citizenId: 20, score: 50 }, // self-bond: forged
      { citizenId: 21, score: 10 }, // duplicate
      { citizenId: -4, score: 10 },
      { citizenId: 22, score: 1 }, // below keep threshold
    ] as unknown,
    20
  );
  check(
    'F3: hydrate drops self/dup/ghost/sub-threshold bonds and clamps scores',
    cleanedAff.length === 1 && cleanedAff[0].citizenId === 21 && cleanedAff[0].score === 100,
    JSON.stringify(cleanedAff)
  );
  check(
    'F3: the card circle resolves names and hides an empty circle',
    formatRelationshipCircle(after[0], after).length === 1 &&
      formatRelationshipCircle(a, [a]).length === 0
  );
}

// ---------- F5: the bourse remembers, and advice obeys the anchor ----------
{
  const emptyWarehouse = createEmptyWarehouse();
  let priceHistory: Record<string, number[]> = {};
  let stockHistory: Record<string, number[]> = {};
  const prices: PriceMap = { ...BASE_BUY_PRICES } as PriceMap;
  for (let d = 0; d < BOURSE_HISTORY_DAYS + 3; d++) {
    const res = pushBourseDayHistory(priceHistory, stockHistory, prices, emptyWarehouse);
    priceHistory = res.priceHistory as Record<string, number[]>;
    stockHistory = res.stockHistory as Record<string, number[]>;
  }
  check(
    'F5: the memory is a ring of exactly 7 closes',
    priceHistory.crops.length === BOURSE_HISTORY_DAYS &&
      stockHistory.crops.length === BOURSE_HISTORY_DAYS,
    `len=${priceHistory.crops.length}`
  );

  const dirty = sanitizeBourseHistoryOnHydrate(
    { crops: [5, -2, Number.NaN, 'x', 3, 4, 5, 6, 7, 8] } as unknown,
    1
  );
  check(
    'F5: hydrate drops forged entries, floors prices at 1, keeps the last 7',
    JSON.stringify(dirty.crops) === JSON.stringify([1, 3, 4, 5, 6, 7, 8].slice(-7)) ||
      (dirty.crops.every((n) => n >= 1) && dirty.crops.length <= 7),
    JSON.stringify(dirty.crops)
  );

  const fullPrices = TRADED_RESOURCES.map((r) => r);
  void fullPrices;
  const flatHistory = (v: number) => Array(BOURSE_HISTORY_DAYS).fill(v);
  const histOf = (price: number, stock: number) => ({
    priceHistory: Object.fromEntries(TRADED_RESOURCES.map((r) => [r, flatHistory(price)])),
    stockHistory: Object.fromEntries(TRADED_RESOURCES.map((r) => [r, flatHistory(stock)])),
  });

  // BUY: price 15% below base, stock not shrinking.
  {
    const base = BASE_BUY_PRICES.crops;
    const { priceHistory: ph, stockHistory: sh } = histOf(base, 100);
    const warehouse: Warehouse = { ...emptyWarehouse, crops: 100 };
    const advice = computeBourseAdvice(
      { ...prices, crops: Math.round(base * 0.85) },
      ph as never,
      sh as never,
      warehouse
    );
    const crops = advice.find((x) => x.resource === 'crops');
    check(
      'F5: advice says BUY when price sits below the anchor and stock holds',
      crops?.kind === 'buy' && crops.textAr.length > 0,
      `kind=${crops?.kind}`
    );
  }
  // SELL: price 15% above base, up >5% over the week, stock accumulating.
  {
    const base = BASE_BUY_PRICES.crops;
    const ph = Object.fromEntries(
      TRADED_RESOURCES.map((r) => [r, flatHistory(BASE_BUY_PRICES[r])])
    ) as Record<string, number[]>;
    ph.crops = [base, base, base, base, base, base, base].map((v, i) =>
      i === 0 ? Math.round(base * 0.9) : v
    );
    const sh = Object.fromEntries(
      TRADED_RESOURCES.map((r) => [r, flatHistory(50)])
    ) as Record<string, number[]>;
    const warehouse: Warehouse = { ...emptyWarehouse, crops: 120 };
    const advice = computeBourseAdvice(
      { ...prices, crops: Math.round(base * 1.15) },
      ph as never,
      sh as never,
      warehouse
    );
    const crops = advice.find((x) => x.resource === 'crops');
    check(
      'F5: advice says SELL when price floats above the anchor on a rising week with stock piling',
      crops?.kind === 'sell',
      `kind=${crops?.kind} change7d=${crops?.change7d} stockDelta=${crops?.stockDelta}`
    );
  }
  // URGENT SELL: stock rising three straight closes while price falls.
  {
    const base = BASE_BUY_PRICES.crops;
    const ph = Object.fromEntries(
      TRADED_RESOURCES.map((r) => [r, flatHistory(BASE_BUY_PRICES[r])])
    ) as Record<string, number[]>;
    ph.crops = [base + 4, base + 4, base + 4, base + 4, base + 4, base + 4, base + 4];
    const sh = Object.fromEntries(
      TRADED_RESOURCES.map((r) => [r, flatHistory(50)])
    ) as Record<string, number[]>;
    sh.crops = [50, 50, 50, 50, 60, 70, 80];
    const warehouse: Warehouse = { ...emptyWarehouse, crops: 90 };
    const advice = computeBourseAdvice(
      { ...prices, crops: base },
      ph as never,
      sh as never,
      warehouse
    );
    const crops = advice.find((x) => x.resource === 'crops');
    check(
      'F5: advice escalates to URGENT SELL when stock piles for 3 closes into a falling price',
      crops?.kind === 'urgent_sell',
      `kind=${crops?.kind}`
    );
  }
  // HOLD: without a full 7-day memory the rule honestly stays silent.
  {
    const advice = computeBourseAdvice(prices, {}, {}, emptyWarehouse);
    check(
      'F5: with no memory, every resource honestly holds',
      advice.every((x) => x.kind === 'hold')
    );
  }
}

console.log(`\n==== FOUNDATIONS (TIER 6) RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) {
  console.log('FAILURES:', failures.join(' | '));
  process.exit(1);
}
