// Noor Al-Shaab — Mega-audit Tier 2 (DISSIMILARITY) verification harness
// Run: bun tests/dissimilarity-test.ts
// Covers S1 surnames, S2 trait variance, S3 arrears penalty (unsaturate
// satisfaction), S4 palace release valve, S5 job stability, S6 province
// ceiling, S7 genesis endowment variance + the fresh anchor (classic 95).
import {
  classicGenesisEndowment,
  createFreshGameState,
  hydrateGameState,
  rollGenesisEndowment,
} from '../src/game/gameState';
import { generateTraits } from '../src/game/personality';
import {
  FAMILY_NAMES,
  familyNameOf,
  givenNameOf,
  hasFamilyName,
} from '../src/game/names';
import {
  applyArrearsPenalty,
  arrearsSatisfactionPenalty,
} from '../src/game/people';
import {
  runLaborMatching,
  scoreCitizenCompetence,
} from '../src/game/laborOffice';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import {
  MAX_PROVINCES,
  PROVINCE_COLORS,
  PROVINCE_NAME_TABLE,
} from '../src/game/provinces';
import { serializeGameState } from '../src/game/save';
import { stampSaveIntegrity } from '../src/game/saveIntegrity';
import { sumCitizenWealth } from '../src/game/citizens';
import type { Citizen, Cube, GameState } from '../src/game/types';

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

// ---------- S1: family names ----------
{
  const s = createFreshGameState(1000);
  check(
    'S1: every founding citizen carries a family name',
    s.citizens.every((c) => hasFamilyName(c.name)),
    s.citizens.map((c) => c.name).join(' | ')
  );
  const byHousehold = new Map<number, Set<string>>();
  for (const c of s.citizens) {
    const set = byHousehold.get(c.householdId) ?? new Set<string>();
    set.add(familyNameOf(c.name));
    byHousehold.set(c.householdId, set);
  }
  check(
    'S1: each founding household shares exactly one family name',
    [...byHousehold.values()].every((set) => set.size === 1)
  );
  const householdNames = [...byHousehold.values()].map((set) => [...set][0]);
  check(
    'S1: the two founding households have different family names',
    new Set(householdNames).size === householdNames.length,
    householdNames.join(' vs ')
  );
  check(
    'S1: family pool is wide (>= 50 names)',
    FAMILY_NAMES.length >= 50,
    `got ${FAMILY_NAMES.length}`
  );

  // Old-save genesis: strip surnames, hydrate, expect them restored —
  // children carrying their father's family name — and idempotently.
  const ser = serializeGameState(s, 1000);
  ser.citizens = ser.citizens.map((c) => ({ ...c, name: givenNameOf(c.name) }));
  const restored = hydrateGameState(ser);
  check(
    'S1: pre-S1 save gains family names on hydrate',
    restored.citizens.every((c) => hasFamilyName(c.name)),
    restored.citizens.map((c) => c.name).join(' | ')
  );
  const byId = new Map(restored.citizens.map((c) => [c.id, c]));
  let childrenInherit = true;
  for (const c of restored.citizens) {
    if (!c.parentIds) continue;
    const father = byId.get(c.parentIds[0]);
    if (father && familyNameOf(c.name) !== familyNameOf(father.name)) {
      childrenInherit = false;
    }
  }
  check('S1: children inherit the father family name on hydrate', childrenInherit);
  const restored2 = hydrateGameState(serializeGameState(restored, 2000));
  check(
    'S1: surname genesis is idempotent',
    restored2.citizens.every(
      (c) => c.name === byId.get(c.id)?.name
    )
  );
}

// ---------- S2: trait-vector variance ----------
{
  const vectors = new Set<string>();
  const seenSteps = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const t = generateTraits(i + 1, (i * 7) % 131);
    vectors.add(
      [t.generosity, t.sociability, t.ambition, t.honesty, t.piety].join('|')
    );
    for (const v of Object.values(t)) seenSteps.add(v);
  }
  check(
    'S2: trait space widened — >600 distinct vectors in 2000 citizens (old max 243)',
    vectors.size > 600,
    `got ${vectors.size}`
  );
  check(
    'S2: mild steps actually occur (giving/friendly/driven/upright/observant...)',
    ['giving', 'friendly', 'driven', 'upright', 'observant', 'tight', 'reserved', 'easygoing', 'slippery', 'casual'].every(
      (v) => seenSteps.has(v)
    )
  );
}

// ---------- S3: arrears penalty replaces the pin at 50 ----------
{
  check('S3: no arrears -> no penalty', arrearsSatisfactionPenalty(0, 36) === 0);
  check(
    'S3: penalty is proportional (1 gold/citizen -> 8)',
    arrearsSatisfactionPenalty(36, 36) === 8,
    `got ${arrearsSatisfactionPenalty(36, 36)}`
  );
  check(
    'S3: penalty is capped at 30',
    arrearsSatisfactionPenalty(100000, 10) === 30
  );
  check(
    'S3: small arrears barely dent satisfaction (no cliff)',
    applyArrearsPenalty(85, 5, 10) === 81,
    `got ${applyArrearsPenalty(85, 5, 10)}`
  );
  check(
    'S3: penalty never pushes satisfaction below 0',
    applyArrearsPenalty(10, 100000, 10) === 0
  );
  // Through the real hydrate path: a kingdom 36 gold in arrears lands at
  // 66 — neither the old pinned 50 nor untouched 95.
  const s = createFreshGameState(1000);
  const ser = serializeGameState(s, 1000);
  ser.arrears = 36;
  // Tier 3: an intentional edit must be restamped — an edited-but-
  // unstamped save is (correctly) treated as tampering and rejected.
  stampSaveIntegrity(ser);
  const restored = hydrateGameState(ser);
  check(
    'S3: hydrate applies the proportional penalty (95 - 29 = 66, not pinned 50)',
    restored.satisfaction === 66,
    `got ${restored.satisfaction}`
  );
}

// ---------- S4: palace release valve pays real wages ----------
function monthlyInput(s: GameState, palaceGold: number) {
  const cubes: Cube[] = s.cubes.map((c) => ({ ...c }));
  const farmCube = cubes.find(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  )!;
  farmCube.themeId = 'farm';
  farmCube.builtAt = 1;
  return {
    cubes,
    warehouse: { ...s.warehouse },
    prices: s.prices,
    inflationIndex: s.inflationIndex,
    population: s.population,
    gold: 0,
    arrears: 0,
    citizenWealth: sumCitizenWealth(s.citizens),
    citizens: s.citizens,
    nextCitizenId: s.nextCitizenId,
    totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes,
    policeRecords: s.policeRecords,
    monthlyBusinessTax: 0,
    landRequests: s.landRequests,
    privateAds: s.privateAds,
    lastSpentMonth: 0,
    palaceOfPeople: { gold: palaceGold, heldEstates: 0 },
    peoplesBank: s.peoplesBank,
    taxPolicy: s.taxPolicy,
    day: 30,
    now: 1000,
    rng: () => 0.5,
  };
}
{
  const s = createFreshGameState(1000);
  const control = runMonthlyProcessor(monthlyInput(s, 0));
  check(
    'S4: control — empty treasury AND empty palace pays nothing, arrears grow',
    control.lastPayroll.paid === 0 && control.arrears > 0,
    `paid=${control.lastPayroll.paid} arrears=${control.arrears}`
  );
  const totalBefore = (0 + 1000 + 0 + s.peoplesBank.gold) * 100 + s.citizens.reduce((a, c) => a + (c.wageSilver ?? 0), 0);
  const res = runMonthlyProcessor(monthlyInput(s, 1000));
  check(
    'S4: palace valve pays the payroll despite an empty treasury',
    res.lastPayroll.paid > 0,
    `paid=${res.lastPayroll.paid}`
  );
  check('S4: valve leaves no arrears behind', res.arrears === 0, `arrears=${res.arrears}`);
  check(
    'S4: wages actually reach citizens',
    sumCitizenWealth(res.citizens) > 0,
    `citizenWealth=${sumCitizenWealth(res.citizens)}`
  );
  const totalAfter =
    (res.gold + res.palaceOfPeople.gold + sumCitizenWealth(res.citizens) + res.peoplesBank.gold) * 100 +
    (res.treasurySilver ?? 0) + (res.palaceOfPeople.silver ?? 0) + (res.peoplesBank.silver ?? 0) +
    res.citizens.reduce((a, c) => a + (c.wageSilver ?? 0), 0);
  check(
    'S4: gold is conserved exactly (moved, never minted)',
    totalAfter === totalBefore,
    `before=${totalBefore} after=${totalAfter}`
  );
}

// ---------- S5: job stability ----------
{
  const s = createFreshGameState(1000);
  const cubes: Cube[] = s.cubes.map((c) => ({ ...c }));
  const farmCube = cubes.find(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  )!;
  farmCube.themeId = 'farm';
  farmCube.builtAt = 1;
  // Isolate the contest: genesis vacancies elsewhere would seat the
  // challenger before he ever contests the farm.
  for (const c of cubes) {
    if (c !== farmCube && c.themeId !== 'palace') {
      c.themeId = null; c.secondThemeId = null;
    }
  }

  const mkWorker = (src: Citizen, level: number, over: Partial<Citizen>): Citizen => ({
    ...src,
    attrs: { physical: level, professional: level, social: level, intelligence: level, health: level },
    birthMonth: -30,
    wealth: 0,
    ...over,
  });
  const adults = s.citizens.filter((c) => c.birthMonth <= -18);
  const incumbent = mkWorker(adults[0], 50, {
    jobCubeId: farmCube.id,
    jobSlot: 0,
    jobThemeId: 'farm',
    employerId: null,
    jobSinceMonth: 0,
    cvFiled: true,
    cvFiledMonth: null,
  });
  const waiter = mkWorker(adults[1], 55, {
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    jobSinceMonth: null,
    cvFiled: true,
    cvFiledMonth: 0, // waiting since month 0 — the old code evicted on this timer
  });
  // Guards-as-citizens migration (2026-12-06): the palace's two guard
  // posts exist in this kingdom — left vacant, an unemployed
  // challenger would (correctly) be seated there instead of
  // contesting the farm. Two strong incumbents hold the posts so the
  // stability contest below is purely over the farm job.
  const palaceCube = cubes.find((c) => c.themeId === 'palace')!;
  const guardA = mkWorker(adults[3], 80, {
    jobCubeId: palaceCube.id,
    jobSlot: 0,
    jobThemeId: 'palace',
    employerId: null,
    jobSinceMonth: 0,
    cvFiled: true,
    cvFiledMonth: null,
  });
  const guardB = mkWorker(adults[4], 80, {
    jobCubeId: palaceCube.id,
    jobSlot: 0,
    jobThemeId: 'palace',
    employerId: null,
    jobSinceMonth: 0,
    cvFiled: true,
    cvFiledMonth: null,
  });
  const after24 = runLaborMatching([incumbent, waiter, guardA, guardB], cubes, 10, 24);
  const incAfter = after24.citizens.find((c) => c.id === incumbent.id)!;
  check(
    'S5: a merely-waiting challenger never evicts the incumbent (24 months)',
    incAfter.jobCubeId === farmCube.id,
    `incumbent job=${incAfter.jobCubeId}`
  );
  const star = mkWorker(adults[2], 90, {
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    jobSinceMonth: null,
    cvFiled: true,
    cvFiledMonth: 24,
  });
  const after25 = runLaborMatching(
    [...after24.citizens, star],
    cubes,
    10,
    25
  );
  const starAfter = after25.citizens.find((c) => c.id === star.id)!;
  check(
    'S5: a genuinely far-better candidate still wins the job',
    starAfter.jobCubeId === farmCube.id &&
      scoreCitizenCompetence(star, 'farm') > scoreCitizenCompetence(incumbent, 'farm'),
    `star job=${starAfter.jobCubeId} farm=${farmCube.id} all=${after25.citizens.map((c) => `${c.id}:${c.jobThemeId}@${c.jobCubeId}`).join(',')}`
  );
}

// ---------- S6: province ceiling ----------
{
  check('S6: MAX_PROVINCES raised to 12', MAX_PROVINCES === 12, `got ${MAX_PROVINCES}`);
  check(
    'S6: name table covers palace + 11',
    PROVINCE_NAME_TABLE.length === 11 &&
      new Set(PROVINCE_NAME_TABLE).size === 11,
    `got ${PROVINCE_NAME_TABLE.length}`
  );
  check(
    'S6: color table covers 12 provinces, all distinct',
    PROVINCE_COLORS.length === 12 && new Set(PROVINCE_COLORS).size === 12,
    `got ${PROVINCE_COLORS.length}`
  );
}

// ---------- S7: genesis variance + the fresh anchor ----------
{
  const classic = createFreshGameState(4242);
  // Current classic endowment: 750 gold / 100 crops / 50 water.
  // Palace/bank/reputation unchanged.
  check(
    'S7: unseeded fresh state is the classic endowment, byte for byte',
    classic.gold === 750 &&
      classic.palaceOfPeople.gold === 1000 &&
      classic.peoplesBank.gold === 5000 &&
      classic.warehouse.crops === 100 &&
      classic.warehouse.water === 50 &&
      classic.reputation === 50 &&
      sumCitizenWealth(classic.citizens) === 0
  );
  check(
    'anchor: classic fresh satisfaction is exactly 95',
    classic.satisfaction === 95,
    `got ${classic.satisfaction}`
  );
  let allInBands = true;
  let allAnchored = true;
  const treasuries = new Set<number>();
  for (let seed = 1; seed <= 40; seed++) {
    const st = createFreshGameState(1000 + seed, seed);
    const e = rollGenesisEndowment(seed);
    treasuries.add(st.gold);
    if (
      st.gold !== e.treasuryGold ||
      st.gold < 1200 || st.gold > 1800 ||
      st.palaceOfPeople.gold < 800 || st.palaceOfPeople.gold > 1400 ||
      st.peoplesBank.gold < 4000 || st.peoplesBank.gold > 6000 ||
      st.warehouse.crops < 90 || st.warehouse.crops > 120 ||
      st.warehouse.water < 40 || st.warehouse.water > 64 ||
      st.reputation < 42 || st.reputation > 60
    ) {
      allInBands = false;
    }
    if (st.satisfaction < 90 || st.satisfaction > 100) allAnchored = false;
    // Genesis conservation: the opening ledger records exactly the gold
    // the four accounts hold — nothing minted, nothing lost.
    const held =
      st.gold +
      st.palaceOfPeople.gold +
      st.peoplesBank.gold +
      sumCitizenWealth(st.citizens);
    const recorded = st.ledger
      .filter((en) => en.day === 0 && en.kind === 'gift')
      .reduce((acc, en) => acc + en.amount, 0);
    if (recorded !== held) allInBands = false;
  }
  check('S7: 40 seeded kingdoms all land inside the endowment bands (ledger = held gold)', allInBands);
  check(
    'S7: starting circumstances genuinely differ (>= 10 distinct treasuries in 40 seeds)',
    treasuries.size >= 10,
    `got ${treasuries.size}`
  );
  check('anchor: EVERY seeded fresh kingdom starts computed 90-100', allAnchored);
  check(
    'S7: rollGenesisEndowment is deterministic per seed',
    JSON.stringify(rollGenesisEndowment(7)) === JSON.stringify(rollGenesisEndowment(7)) &&
      JSON.stringify(classicGenesisEndowment().treasuryGold) === '750'
  );
}

console.log(
  `\n==== DISSIMILARITY RESULT: ${pass} passed, ${fail} failed ====`
);
if (failures.length > 0) {
  console.log(`failures: ${failures.join('; ')}`);
  process.exit(1);
}
