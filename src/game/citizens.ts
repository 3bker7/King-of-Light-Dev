import {
  HOUSE_CAPACITY,
  MAX_CITIZEN_WEALTH,
  MAX_VISA_CARRIED_WEALTH,
  THEMES,
} from './constants';
import { needEffectPoints } from './humanNeeds';

// Chain Step 3, chain-plan element 2 (B20): the king's ready-made
// land-request rejection reasons. A rejection is recorded with one of
// these — never reason-less — and the denial cooldown that follows
// applies only to later requests for the SAME theme.
export const LAND_REJECTION_REASONS = [
  { id: 'not_needed', labelAr: 'لا حاجة لهذا النشاط الآن' },
  { id: 'not_ready', labelAr: 'صاحب الطلب غير جاهز بعد' },
  { id: 'land_reserved', labelAr: 'الأرض محجوزة لخطة أخرى' },
  { id: 'cost_too_high', labelAr: 'الكلفة أعلى من قدرته' },
] as const;

export type LandRejectionReasonId =
  (typeof LAND_REJECTION_REASONS)[number]['id'];

export function isValidLandRejectionReason(
  value: unknown
): value is LandRejectionReasonId {
  return (
    typeof value === 'string' &&
    LAND_REJECTION_REASONS.some((r) => r.id === value)
  );
}

// Tier 3 (E4): input bound for the hydrate citizens sanitizer — see
// the boundedRawCitizens note in sanitizeCitizensOnHydrate.
const MAX_HYDRATE_CITIZEN_RECORDS = 5000;
import { capPopulationForHydrate, cleanAmount } from './cleanAmounts';
import {
  applyDerivedClasses,
  sanitizeClassFieldsOnHydrate,
} from './classes';
import { sanitizeIllnessOnHydrate } from './health';
import {
  familyNameOf,
  fullName,
  givenNameOf,
  hasFamilyName,
  cleanCitizenName,
  pickCitizenName,
  pickFamilyName,
} from './names';
import { sanitizeNeedHistory7OnHydrate } from './needs';
import { sanitizeWardrobeOnHydrate } from './wardrobe';
import {
  addCitizenMemory,
  generateTraits,
  inheritTraits,
  inheritTraitsWithCulture,
  sanitizeAffinitiesOnHydrate,
  sanitizeMemoriesOnHydrate,
  sanitizeOpinionOnHydrate,
  sanitizeTraitsOnHydrate,
} from './personality';
import { sanitizeConversationLogOnHydrate } from './conversations';
import { sanitizePriorsOnHydrate } from './priors';
import { sanitizeRoyalMemoryOnHydrate } from './royalMemory';
import { sanitizeSkillsOnHydrate } from './skills';
import { EMPIRE_ORIGIN, sanitizeCitizenOrigin } from './citizenOrigin';
import type { KingdomCulturePressure } from './personality';
import type {
  Citizen,
  CitizenAttrKey,
  CitizenAttrs,
  CitizenMovementRecord,
  CitizenOrigin,
  Cube,
  PoliceRecord,
  PoliceRecordKind,
  SlotIndex,
  ThemeId,
} from './types';

export const CITIZEN_ATTR_KEYS: readonly CitizenAttrKey[] = [
  'physical',
  'professional',
  'social',
  'health',
  'intelligence',
] as const;

let policeRecordSeq = 1;

/**
 * Mega-audit Tier 6 (F4): deterministic reseed for the offline path.
 * Sets the counter to EXACTLY the highest suffix among the records
 * being restored (1 when none parse), so a replayed restore mints the
 * same ids as the first run. Uniqueness is preserved: new ids start
 * above every id in the restored list itself.
 */
export function policeRecordSeqHighWater(): number { return policeRecordSeq; }
export function reseedPoliceRecordSeq(
  records: readonly PoliceRecord[] | undefined,
  floor = 1
): void {
  let max = Math.max(1, Math.floor(floor) || 1);
  if (Array.isArray(records)) {
    for (const rec of records) {
      if (rec && typeof rec.id === 'string') {
        const match = /^pol-\d+-(\d+)/.exec(rec.id);
        if (match) {
          const seq = Number(match[1]);
          if (Number.isFinite(seq) && seq > max) max = seq;
        }
      }
    }
  }
  policeRecordSeq = max;
}

export function createPoliceRecord(
  month: number,
  kind: PoliceRecordKind,
  textAr: string,
  citizenIds: number[]
): PoliceRecord {
  policeRecordSeq += 1;
  return {
    id: `pol-${month}-${policeRecordSeq}`,
    month,
    kind,
    textAr,
    citizenIds: [...citizenIds],
  };
}

export function sanitizePoliceRecordsOnHydrate(
  raw: PoliceRecord[] | undefined
): PoliceRecord[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];

  // Advance sequence counter past any existing pol-<month>-<seq> suffix so future IDs never collide
  for (const rec of raw) {
    if (rec && typeof rec.id === 'string') {
      const match = /^pol-\d+-(\d+)/.exec(rec.id);
      if (match) {
        const seq = Number(match[1]);
        if (Number.isFinite(seq) && seq > policeRecordSeq) {
          policeRecordSeq = seq;
        }
      }
    }
  }

  const seenIds = new Set<string>();
  const clean: PoliceRecord[] = [];
  for (const rec of raw) {
    if (!rec || typeof rec !== 'object') continue;
    const month =
      typeof rec.month === 'number' && Number.isFinite(rec.month)
        ? Math.max(0, Math.trunc(rec.month))
        : 0;
    let id =
      typeof rec.id === 'string' && rec.id.length > 0
        ? rec.id
        : `pol-${month}-${++policeRecordSeq}`;
    if (seenIds.has(id)) {
      policeRecordSeq += 1;
      id = `pol-${month}-${policeRecordSeq}`;
    }
    seenIds.add(id);
    clean.push({
      ...rec,
      id,
      month,
      citizenIds: Array.isArray(rec.citizenIds) ? [...rec.citizenIds] : [],
    });
  }
  return clean;
}

// Playtest logic law: adulthood is one threshold everywhere a person is
// presented as able to marry, seek work, or become a parent. Keep these
// aliases together so a future change cannot fork the visible rules.
export const ADULT_AGE_YEARS = 18;
export const MIN_MARRIAGE_AGE_YEARS = ADULT_AGE_YEARS;
export const MIN_WORK_SEEKING_AGE_YEARS = ADULT_AGE_YEARS;
// V3.1074: working age is 18..64 (upper bound in constants.ts,
// re-exported here beside the minimum so gates cannot fork).
export { MAX_WORK_SEEKING_AGE_YEARS_EXCLUSIVE } from './constants';
export const MIN_PARENT_AGE_YEARS = ADULT_AGE_YEARS;

export function ageYears(
  citizen: Pick<Citizen, 'birthMonth'>,
  stateOrMonth: { totalMonths: number } | number
): number {
  const totalMonths =
    typeof stateOrMonth === 'number' ? stateOrMonth : stateOrMonth.totalMonths;
  return Math.trunc(totalMonths) - Math.trunc(citizen.birthMonth);
}

export function rollBellStat(rng: () => number = Math.random): number {
  const raw = Math.round((100 * (rng() + rng() + rng())) / 3);
  return Math.max(0, Math.min(100, raw));
}

export function generateBellAttrs(rng: () => number = Math.random): CitizenAttrs {
  return {
    physical: rollBellStat(rng),
    professional: rollBellStat(rng),
    social: rollBellStat(rng),
    health: rollBellStat(rng),
    intelligence: rollBellStat(rng),
  };
}

// Element 6.2: Inheritance with 10% regression toward 50 and uniform [-10, +10] noise
export function inheritAttrs(
  father: CitizenAttrs,
  mother: CitizenAttrs,
  rng: () => number = Math.random
): CitizenAttrs {
  const result = {} as CitizenAttrs;
  for (const key of CITIZEN_ATTR_KEYS) {
    const noise = rng() * 20 - 10;
    const val = Math.round(((father[key] + mother[key]) / 2) * 0.9 + 50 * 0.1 + noise);
    result[key] = Math.max(1, Math.min(100, val));
  }
  return result;
}

export function getTopAttribute(attrs: CitizenAttrs): CitizenAttrKey {
  let bestKey: CitizenAttrKey = 'physical';
  let bestVal = -1;
  for (const key of CITIZEN_ATTR_KEYS) {
    if (attrs[key] > bestVal) {
      bestVal = attrs[key];
      bestKey = key;
    }
  }
  return bestKey;
}

export function getOwnedHouseUnits(cubes: Cube[]): Array<{ cubeId: number; slot: SlotIndex }> {
  const units: Array<{ cubeId: number; slot: SlotIndex }> = [];
  for (const c of cubes) {
    if (c.owner !== 'player') continue;
    if (c.themeId === 'house') units.push({ cubeId: c.id, slot: 0 });
    if (c.secondThemeId === 'house') units.push({ cubeId: c.id, slot: 1 });
  }
  return units;
}

// V3.386: house units per land unit, the same count the housing
// office grants against — birth capacity reads it so several
// households sharing one house cannot each grow past its real
// capacity (proven: two households in one 5-place house reached
// 10 residents by births alone).
export function countHouseUnitsByCube(cubes: Cube[]): Map<number, number> {
  const units = new Map<number, number>();
  for (const unit of getOwnedHouseUnits(cubes)) {
    units.set(unit.cubeId, (units.get(unit.cubeId) ?? 0) + 1);
  }
  return units;
}

// V3.729: the standing house each citizen actually lives in
// (V3.704 law, house only) — a player-owned house in either slot,
// degraded residents keep their home. A raw homeCubeId on a farm
// or a foreign house roofs nobody, and a hotel lodging is shelter,
// not a house (marriage-head law V3.720). Birth eligibility reads
// this map, never the raw record.
export function standingHomeCubeIdByCitizenId(
  cubes: Cube[],
  citizens: Citizen[]
): Map<number, number> {
  const houseCubeIds = new Set(getOwnedHouseUnits(cubes).map((u) => u.cubeId));
  const homes = new Map<number, number>();
  for (const c of citizens) {
    if (c.homeCubeId !== null && houseCubeIds.has(c.homeCubeId)) {
      homes.set(c.id, c.homeCubeId);
    }
  }
  return homes;
}

export function getNextHouseholdId(citizens: Citizen[]): number {
  let maxId = 0;
  for (const c of citizens) {
    if (c.householdId > maxId) maxId = c.householdId;
  }
  return maxId + 1;
}

export function sumCitizenWealth(citizens: Citizen[]): number {
  let total = 0;
  for (const c of citizens) {
    total += c.wealth;
  }
  return total;
}

function distributeWealth(citizens: Citizen[], totalWealth: number): void {
  const amount = Math.max(0, Math.floor(totalWealth));
  if (amount <= 0 || citizens.length === 0) return;
  const adults = citizens.filter((c) => c.cvFiled);
  const targets = adults.length > 0 ? adults : citizens;
  const baseShare = Math.floor(amount / targets.length);
  let rem = amount - baseShare * targets.length;
  for (const c of targets) {
    const extra = rem > 0 ? 1 : 0;
    if (rem > 0) rem -= 1;
    c.wealth += baseShare + extra;
  }
}

/** One founding citizen in a household template (see generateInitialCitizens). */
export interface FoundingSpec {
  gender: 'm' | 'f';
  age: number;
  householdIdx: number;
  spouseSeedIdx?: number;
  parentSeedIdxs?: [number, number];
  wantsOwnHouse?: boolean;
  /** Seeded founding only: pickFamilyName seed shared by the household. */
  familyNameSeed?: number;
}

/**
 * Citizen-life fix (owner, 2026-12-05): «ليه كل بيت دايما بيكون فيه خمسه؟
 * مش ينفع مثلا واحد او تلاته؟» — the classic genesis hard-coded exactly
 * 2 households x 5 members for EVERY kingdom, so every reign opened with
 * the same two families (a P-02 similarity contributor: identical people,
 * not just identical luck). A SEEDED kingdom now rolls its founding
 * households from its genesis seed: 2-4 households of 1-6 members —
 * couples with 0-3 children, a single worker, an elder alone, an elder
 * with an adult child, adult siblings — with the total varying 6-10.
 *
 * Anchor safety is BY CONSTRUCTION, mirroring rollGenesisEndowment:
 * the total never exceeds 10, the genesis housing capacity (2 house
 * units x HOUSE_CAPACITY 5), so housing/water/food coverage at genesis
 * is never worse than the classic worst case and a fresh kingdom's
 * satisfaction stays exactly 85 for every seed. Viability is enforced
 * by rejection sampling on the deterministic stream: >= 5 worker-age
 * adults (18-55), >= 6 CV-filed citizens (age >= 14), >= 2 households
 * holding a worker, and household 1 is ALWAYS a couple whose wife is
 * 24-34 — a childbearing couple in every seeded kingdom, so first
 * births never depend on luck. AUD-21: four house units stand at
 * genesis, so every founding household (2-4) starts in a real home.
 */
export function buildSeededFoundingSpecs(seed: number): FoundingSpec[] {
  let a = (Math.floor(Math.abs(seed)) ^ 0x85ebca6b) >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number): number =>
    min + Math.floor(next() * (max - min + 1));
  const gender = (): 'm' | 'f' => (next() < 0.5 ? 'm' : 'f');

  const buildAttempt = (): FoundingSpec[] => {
    const specs: FoundingSpec[] = [];
    const push = (
      g: 'm' | 'f',
      age: number,
      householdIdx: number,
      familyNameSeed: number,
      extra?: Partial<FoundingSpec>
    ): number => {
      specs.push({ gender: g, age, householdIdx, familyNameSeed, ...extra });
      return specs.length - 1;
    };
    const addCouple = (
      householdIdx: number,
      familyNameSeed: number,
      wifeAge: number,
      husbandAge: number,
      kidCount: number,
      withElder: boolean
    ): void => {
      const husbandIdx = push('m', husbandAge, householdIdx, familyNameSeed);
      const wifeIdx = push('f', wifeAge, householdIdx, familyNameSeed, {
        spouseSeedIdx: husbandIdx,
      });
      specs[husbandIdx].spouseSeedIdx = wifeIdx;
      // Children: oldest at least 18 years younger than the mother,
      // spaced 2-4 years apart, never more than the rolled count.
      let childAge = Math.min(int(2, 13), wifeAge - MIN_PARENT_AGE_YEARS, husbandAge - MIN_PARENT_AGE_YEARS);
      for (let k = 0; k < kidCount && childAge >= 1; k++) {
        push(gender(), childAge, householdIdx, familyNameSeed, {
          parentSeedIdxs: [husbandIdx, wifeIdx],
        });
        childAge -= int(2, 4);
      }
      if (withElder) {
        // A grandparent in the household (no parent link — the data
        // model links minors to two parents only, exactly like the
        // classic template's elder).
        push(gender(), int(61, 76), householdIdx, familyNameSeed);
      }
    };

    // Household 1: ALWAYS a couple, wife 24-34 (childbearing guaranteed).
    const wife1 = int(24, 34);
    addCouple(1, int(1, 100000), wife1, wife1 + int(0, 8), int(0, 3), next() < 0.25);

    const targetHouseholds = int(2, 4);
    for (let hh = 2; hh <= targetHouseholds; hh++) {
      const fam = int(1, 100000);
      const roll = next();
      if (roll < 0.3) {
        // Couple with 1-3 children
        const wife = int(23, 36);
        addCouple(hh, fam, wife, wife + int(0, 9), int(1, 3), false);
      } else if (roll < 0.45) {
        // Couple without children (yet)
        const wife = int(20, 38);
        addCouple(hh, fam, wife, wife + int(0, 10), 0, false);
      } else if (roll < 0.6) {
        // Single worker
        push(gender(), int(19, 45), hh, fam);
      } else if (roll < 0.72) {
        // Elder alone
        push(gender(), int(61, 75), hh, fam);
      } else if (roll < 0.86) {
        // Elder with an adult child
        const elderAge = int(62, 76);
        push(gender(), elderAge, hh, fam);
        push(gender(), elderAge - int(24, 34), hh, fam);
      } else {
        // Adult siblings
        const sibs = int(2, 3);
        for (let s = 0; s < sibs; s++) {
          push(gender(), int(18, 35), hh, fam);
        }
      }
    }
    return specs;
  };

  const isViable = (specs: FoundingSpec[]): boolean => {
    if (specs.length < 6 || specs.length > 10) return false;
    const households = new Set(specs.map((s) => s.householdIdx));
    if (households.size < 2 || households.size > 4) return false;
    let workers = 0;
    let cvFiled = 0;
    let children = 0;
    let elders = 0;
    const householdsWithWorker = new Set<number>();
    for (const s of specs) {
      if (s.age >= 18 && s.age <= 55) {
        workers++;
        householdsWithWorker.add(s.householdIdx);
      }
      if (s.age >= 14) cvFiled++;
      if (s.age < 14) children++;
      if (s.age >= 61) elders++;
    }
    const sizeByHousehold = new Map<number, number>();
    for (const s of specs) {
      sizeByHousehold.set(
        s.householdIdx,
        (sizeByHousehold.get(s.householdIdx) ?? 0) + 1
      );
    }
    for (const size of sizeByHousehold.values()) {
      if (size < 1 || size > 6) return false;
    }
    return (
      workers >= 5 &&
      cvFiled >= 6 &&
      householdsWithWorker.size >= 2 &&
      children <= 4 &&
      elders <= 2
    );
  };

  for (let attempt = 0; attempt < 60; attempt++) {
    const specs = buildAttempt();
    if (isViable(specs)) return specs;
  }
  // Deterministic fallback (never reached in measured seeds 1..2000):
  // a varied template that satisfies every viability rule by hand.
  return [
    { gender: 'm', age: 31, householdIdx: 1, spouseSeedIdx: 1, familyNameSeed: 913 },
    { gender: 'f', age: 29, householdIdx: 1, spouseSeedIdx: 0, familyNameSeed: 913 },
    { gender: 'm', age: 15, householdIdx: 1, parentSeedIdxs: [0, 1], familyNameSeed: 913 },
    { gender: 'f', age: 9, householdIdx: 1, parentSeedIdxs: [0, 1], familyNameSeed: 913 },
    { gender: 'm', age: 5, householdIdx: 1, parentSeedIdxs: [0, 1], familyNameSeed: 913 },
    { gender: 'f', age: 23, householdIdx: 2, familyNameSeed: 517 },
    { gender: 'm', age: 26, householdIdx: 2, familyNameSeed: 517 },
    { gender: 'm', age: 67, householdIdx: 3, familyNameSeed: 289 },
    { gender: 'm', age: 38, householdIdx: 3, familyNameSeed: 289 },
  ];
}

// Element 1.4: Generate initial citizens for a fresh game or legacy save migration
export function generateInitialCitizens(
  cubes: Cube[],
  population: number,
  totalMonths: number,
  initialCitizenWealth = 0,
  rng: () => number = Math.random,
  foundingSpecs?: FoundingSpec[]
): { citizens: Citizen[]; nextCitizenId: number } {
  const target = Math.max(0, Math.floor(population));
  if (target === 0) {
    return { citizens: [], nextCitizenId: 1 };
  }

  const houseUnits = getOwnedHouseUnits(cubes);

  type SeedSpec = FoundingSpec;

  // First 10 citizens form 2 realistic households with couples, kids 10-13, teen, worker adults & elder
  const classicSpecs: SeedSpec[] = [
    // Household 1
    { gender: 'm', age: 32, householdIdx: 1, spouseSeedIdx: 1 }, // 0: Father 1
    { gender: 'f', age: 31, householdIdx: 1, spouseSeedIdx: 0 }, // 1: Mother 1
    { gender: 'm', age: 13, householdIdx: 1, parentSeedIdxs: [0, 1] }, // 2: Child 13 (turns 14 on month 1)
    { gender: 'f', age: 11, householdIdx: 1, parentSeedIdxs: [0, 1] }, // 3: Child 11 (turns 14 on month 3)
    { gender: 'm', age: 64, householdIdx: 1 }, // 4: Elder
    // Household 2
    { gender: 'm', age: 36, householdIdx: 2, spouseSeedIdx: 6 }, // 5: Father 2
    { gender: 'f', age: 34, householdIdx: 2, spouseSeedIdx: 5 }, // 6: Mother 2
    { gender: 'm', age: 16, householdIdx: 2, parentSeedIdxs: [5, 6] }, // 7: Teen 16
    { gender: 'f', age: 12, householdIdx: 2, parentSeedIdxs: [5, 6] }, // 8: Child 12 (turns 14 on month 2)
    { gender: 'f', age: 24, householdIdx: 2 }, // 9: Single worker-age adult in household 2
  ];

  // Citizen-life fix: a seeded kingdom passes its rolled founding
  // households (buildSeededFoundingSpecs); everyone else — unseeded
  // genesis, test fixtures, legacy migration — keeps the classic
  // template below, byte for byte.
  const useSeededFounding =
    Array.isArray(foundingSpecs) && foundingSpecs.length > 0;
  const baseSpecs: SeedSpec[] = useSeededFounding
    ? (foundingSpecs as SeedSpec[])
    : classicSpecs;
  // AUD-21: every founding household takes a real genesis house
  // unit (four units stand at founding for the 2-4 seeded
  // households); nobody starts homeless while capacity sits empty.
  const homeForHousehold = (householdIdx: number): number | null =>
    houseUnits[householdIdx - 1]?.cubeId ?? null;

  const citizens: Citizen[] = [];
  let nextId = 1;

  // Mega-audit Tier 2 (S1): each founding household carries ONE family
  // name, shared by its members from birth (children inherit it through
  // the household, exactly like later births inherit the father's).
  const foundingFamilyByHousehold: Record<number, string> = {};
  if (useSeededFounding) {
    for (const spec of baseSpecs) {
      if (foundingFamilyByHousehold[spec.householdIdx] === undefined) {
        foundingFamilyByHousehold[spec.householdIdx] =
          spec.familyNameSeed !== undefined
            ? pickFamilyName(spec.familyNameSeed)
            : pickFamilyName(spec.householdIdx * 131 + 17);
      }
    }
  } else {
    foundingFamilyByHousehold[1] = pickFamilyName(11);
    foundingFamilyByHousehold[2] = pickFamilyName(47);
  }

  const baseCount = Math.min(target, baseSpecs.length);
  for (let i = 0; i < baseCount; i++) {
    const spec = baseSpecs[i];
    const id = nextId++;
    const homeCubeId = homeForHousehold(spec.householdIdx);
    const isAdultCv = spec.age >= MIN_WORK_SEEKING_AGE_YEARS;
    const birthMonth = totalMonths - spec.age;
    citizens.push({
      id,
      name: fullName(
        pickCitizenName(spec.gender, id * 7 + i * 3),
        foundingFamilyByHousehold[spec.householdIdx] ?? ''
      ),
      gender: spec.gender,
      birthMonth,
      householdId: spec.householdIdx,
      homeCubeId,
      spouseId: null,
      parentIds: null,
      jobCubeId: null,
      jobSlot: null,
      jobThemeId: null,
      wealth: 0,
      attrs: generateBellAttrs(rng),
      traits: generateTraits(id, birthMonth),
      memories: [],
      opinionOfKing: 0,
      needHistory7: [],
      preferredVenueCubeId: null,
      cvFiled: isAdultCv,
      cvFiledMonth: isAdultCv ? totalMonths : null,
      housingRequestMonth:
        useSeededFounding && homeCubeId === null ? totalMonths : null,
      marriedMonth: null,
    });
  }

  // Wire spouse & parent links cleanly for included seed citizens (and inherit traits for founding children)
  for (let i = 0; i < baseCount; i++) {
    const spec = baseSpecs[i];
    if (spec.spouseSeedIdx !== undefined && spec.spouseSeedIdx < baseCount) {
      citizens[i].spouseId = citizens[spec.spouseSeedIdx].id;
      citizens[i].marriedMonth = totalMonths - 6;
    }
    if (
      spec.parentSeedIdxs &&
      spec.parentSeedIdxs[0] < baseCount &&
      spec.parentSeedIdxs[1] < baseCount
    ) {
      const father = citizens[spec.parentSeedIdxs[0]];
      const mother = citizens[spec.parentSeedIdxs[1]];
      citizens[i].parentIds = [father.id, mother.id];
      citizens[i].traits = inheritTraits(
        citizens[i].id,
        citizens[i].birthMonth,
        mother,
        father
      );
    }
  }

  // If migrating an older save with population > 10, fill remaining households cleanly
  let nextHouseholdId = 3;
  for (const spec of baseSpecs) {
    if (spec.householdIdx >= nextHouseholdId) {
      nextHouseholdId = spec.householdIdx + 1;
    }
  }
  // Fill households start after the units the founding households took.
  let houseCursor = new Set(baseSpecs.map((s) => s.householdIdx)).size;
  while (citizens.length < target) {
    const rem = target - citizens.length;
    const homeCubeId =
      houseCursor < houseUnits.length ? houseUnits[houseCursor++].cubeId : null;
    const hhId = nextHouseholdId++;

    if (rem >= 3) {
      const fatherId = nextId++;
      const motherId = nextId++;
      const childId = nextId++;
      const householdFamily = pickFamilyName(hhId * 131 + 17);
      const fatherAttrs = generateBellAttrs(rng);
      const motherAttrs = generateBellAttrs(rng);
      const fAge = 24 + Math.floor(rng() * 14);
      const mAge = 22 + Math.floor(rng() * 12);
      const cAge = Math.min(4 + Math.floor(rng() * 9), mAge - MIN_PARENT_AGE_YEARS, fAge - MIN_PARENT_AGE_YEARS);
      const fBirth = totalMonths - fAge;
      const mBirth = totalMonths - mAge;
      const cBirth = totalMonths - cAge;
      const fTraits = generateTraits(fatherId, fBirth);
      const mTraits = generateTraits(motherId, mBirth);
      citizens.push(
        {
          id: fatherId,
          name: fullName(pickCitizenName('m', fatherId * 5), householdFamily),
          gender: 'm',
          birthMonth: fBirth,
          householdId: hhId,
          homeCubeId,
          spouseId: motherId,
          parentIds: null,
          jobCubeId: null,
          jobSlot: null,
          jobThemeId: null,
          wealth: 0,
          attrs: fatherAttrs,
          traits: fTraits,
          memories: [],
          opinionOfKing: 0,
          needHistory7: [],
          preferredVenueCubeId: null,
          cvFiled: true,
          cvFiledMonth: totalMonths,
          housingRequestMonth: homeCubeId === null ? totalMonths : null,
          marriedMonth: totalMonths - 3,
        },
        {
          id: motherId,
          name: fullName(pickCitizenName('f', motherId * 5), householdFamily),
          gender: 'f',
          birthMonth: mBirth,
          householdId: hhId,
          homeCubeId,
          spouseId: fatherId,
          parentIds: null,
          jobCubeId: null,
          jobSlot: null,
          jobThemeId: null,
          wealth: 0,
          attrs: motherAttrs,
          traits: mTraits,
          memories: [],
          opinionOfKing: 0,
          needHistory7: [],
          preferredVenueCubeId: null,
          cvFiled: true,
          cvFiledMonth: totalMonths,
          housingRequestMonth: null,
          marriedMonth: totalMonths - 3,
        },
        {
          id: childId,
          name: fullName(
            pickCitizenName(childId % 2 === 0 ? 'f' : 'm', childId * 7),
            householdFamily
          ),
          gender: childId % 2 === 0 ? 'f' : 'm',
          birthMonth: cBirth,
          householdId: hhId,
          homeCubeId,
          spouseId: null,
          parentIds: [fatherId, motherId],
          jobCubeId: null,
          jobSlot: null,
          jobThemeId: null,
          wealth: 0,
          attrs: inheritAttrs(fatherAttrs, motherAttrs, rng),
          traits: inheritTraits(childId, cBirth, mTraits, fTraits),
          memories: [],
          opinionOfKing: 0,
          needHistory7: [],
          preferredVenueCubeId: null,
          cvFiled: cAge >= MIN_WORK_SEEKING_AGE_YEARS,
          cvFiledMonth: cAge >= MIN_WORK_SEEKING_AGE_YEARS ? totalMonths : null,
          housingRequestMonth: null,
          marriedMonth: null,
        }
      );
    } else {
      const id = nextId++;
      const gender: 'm' | 'f' = id % 2 === 0 ? 'f' : 'm';
      const age = 19 + Math.floor(rng() * 20);
      const birthMonth = totalMonths - age;
      citizens.push({
        id,
        name: fullName(
          pickCitizenName(gender, id * 11),
          pickFamilyName(id * 29 + hhId * 3)
        ),
        gender,
        birthMonth,
        householdId: hhId,
        homeCubeId,
        spouseId: null,
        parentIds: null,
        jobCubeId: null,
        jobSlot: null,
        jobThemeId: null,
        wealth: 0,
        attrs: generateBellAttrs(rng),
        traits: generateTraits(id, birthMonth),
        memories: [],
        opinionOfKing: 0,
        needHistory7: [],
        preferredVenueCubeId: null,
        cvFiled: true,
        cvFiledMonth: totalMonths,
        housingRequestMonth: homeCubeId === null ? totalMonths : null,
        marriedMonth: null,
      });
    }
  }

  // V3.350: founders have no documented mother kingdom — empire
  // origin by Ahmed's ruling, never an invented country/king/coords.
  for (const c of citizens) c.origin = { ...EMPIRE_ORIGIN };

  distributeWealth(citizens, initialCitizenWealth);

  return { citizens, nextCitizenId: nextId };
}

export interface ReconcileVisaArrival {
  name: string;
  /** V3.350: documented mother-kingdom origin carried by the visa
   *  snapshot; sanitized here, absent/forged = empire origin. */
  origin?: CitizenOrigin;
  gender: 'm' | 'f';
  ageMonths: number;
  attributes: CitizenAttrs;
  wealth: number;
  lastVisaMonth: number;
}

export interface ReconcileInput {
  citizens: Citizen[];
  nextCitizenId: number;
  population: number;
  totalMonths: number;
  citizenWealth: number;
  policeRecords: PoliceRecord[];
  rng?: () => number;
  forcedEmigrateIds?: ReadonlySet<number>;
  visaArrivals?: ReadonlyArray<ReconcileVisaArrival>;
  // Mega-audit Tier 2-C: the kingdom's culture pressure at this
  // reconcile, computed by the caller from real state (institutions +
  // lived sentiment). Applied ONLY to children born in this kingdom to
  // resident parents — arriving families keep the traits they were
  // formed with abroad. Omitted = plain parental inheritance.
  culturePressure?: KingdomCulturePressure | null;
  // Board repair V1: the absolute game day of this reconcile, when
  // the caller knows it. Citizens who ENTER through this call
  // (immigration growth + visa arrivals — never births) are stamped
  // with it as Citizen.arrivedDay, which drives the pro-rated first
  // wage advance. Omitted = arrivals stay unstamped (lifelong
  // treatment), the safe default for legacy callers.
  currentDay?: number;
  // V3.386: real house units per home land unit, from the caller's
  // cubes. Birth capacity is judged on the land the mother lives
  // on (units x HOUSE_CAPACITY, all households sharing it counted),
  // not on her household alone. Omitted = one unit assumed, the
  // legacy single-house reading.
  houseUnitsByCube?: ReadonlyMap<number, number>;
  // V3.627: citizens actually working (registered seat in a
  // standing, non-degraded workplace — workingCitizenIds, V3.611),
  // computed by the caller from real cubes. Emigration priority
  // reads this, never raw job records: a seat in a degraded
  // stopped building produces nothing and is paid no wage, so its
  // holder is unemployed for departure order too. Omitted = bare
  // record fallback for cube-less legacy callers (hydrate).
  workingIds?: ReadonlySet<number>;
  // V3.729: standing house per citizen (standingHomeCubeIdByCitizenId),
  // computed by the caller from real cubes. Birth eligibility reads
  // it, never raw homeCubeId: a stale record on a farm/foreign plot
  // is roofless (V3.704), so no housed-couple birth into a fake home.
  // Omitted = bare record fallback for cube-less legacy callers
  // (hydrate, whose sanitize already validates the record).
  standingHomeCubeIdByCitizenId?: ReadonlyMap<number, number>;
}

export interface ReconcileResult {
  citizens: Citizen[];
  nextCitizenId: number;
  citizenWealth: number;
  policeRecords: PoliceRecord[];
  birthsCount: number;
  cvsFiledCount: number;
  localEmigratedWealth: number;
  // V5 Prompt 10 (E3): named population causes produced by THIS call, so
  // every population delta can be explained — arrivals added here
  // (singles, couples, couples with a child, visa arrivals) and citizens
  // removed here (emigration priorities + forced visa departures).
  arrivalsCount: number;
  emigratedCount: number;
  // First-session fix S3: the citizens THIS call removed, by identity —
  // the removal funnel's own copies, captured before removal. Callers
  // freeze them into the permanent departure record; before this field
  // existed, emigrants vanished from every list in the game.
  departedCitizens: Citizen[];
}

interface BirthCoupleCandidate {
  father: Citizen;
  mother: Citizen;
  // V3.729: the standing house the couple lives in (the mother's);
  // capacity and the newborn's home read it, not the raw record.
  homeCubeId: number;
  marriedMonth: number;
  /** V3.148 honey bought recently by either spouse (capped). */
  fertilityPoints: number;
  keyId: number;
  // Set once the couple's dynamic limits (children / house capacity)
  // are exhausted. Counts only ever grow inside one reconcile, so an
  // exhausted couple can never become eligible again in the same call.
  exhausted: boolean;
}

interface BirthCoupleIndex {
  candidates: BirthCoupleCandidate[];
  childrenByHousehold: Map<number, number>;
  membersByHousehold: Map<number, number>;
  personsByHomeCube: Map<number, number>;
  houseUnitsByCube?: ReadonlyMap<number, number>;
}

// Mega-audit Tier 3 (E4): the eligibility scan used to be rebuilt from
// scratch on EVERY addition of the reconcile growth loop — two full
// Maps over the whole citizen list per birth — making reconcile
// quadratic (a forged population of 10,000 cost 8 s of frozen load).
// The index is built ONCE per reconcile; births update the two
// household counters incrementally, so picking stays O(candidates)
// worst-case with permanent-exhaustion flags, and the chosen couple is
// exactly the one the old rescan picked (same static sort, same
// dynamic limits re-checked against the same counters).
function buildBirthCoupleIndex(
  citizens: Citizen[],
  totalMonths: number,
  houseUnitsByCube?: ReadonlyMap<number, number>,
  standingHomes?: ReadonlyMap<number, number>
): BirthCoupleIndex {
  // V3.729: housed = standing house when the caller supplied the
  // map; bare record only for cube-less legacy callers.
  const standingHomeOf = (c: Citizen): number | null =>
    standingHomes ? (standingHomes.get(c.id) ?? null) : c.homeCubeId;
  const byId = new Map<number, Citizen>();
  for (const c of citizens) byId.set(c.id, c);

  // Count children per household
  const childrenByHousehold = new Map<number, number>();
  // V5 Prompt 10 (E1/E4): total members per household — fertility is also
  // conditioned on the real house capacity (see below).
  const membersByHousehold = new Map<number, number>();
  const personsByHomeCube = new Map<number, number>();
  for (const c of citizens) {
    if (c.homeCubeId !== null) {
      personsByHomeCube.set(
        c.homeCubeId,
        (personsByHomeCube.get(c.homeCubeId) ?? 0) + 1
      );
    }
    membersByHousehold.set(
      c.householdId,
      (membersByHousehold.get(c.householdId) ?? 0) + 1
    );
    if (c.parentIds !== null || ageYears(c, totalMonths) < 18) {
      childrenByHousehold.set(
        c.householdId,
        (childrenByHousehold.get(c.householdId) ?? 0) + 1
      );
    }
  }

  const candidates: BirthCoupleCandidate[] = [];

  // V3.1071: one birth per couple per month. There is no twin
  // mechanic, so a couple that already bore a child this month
  // (parentIds + birthMonth === totalMonths, read from the save
  // itself — no new field) is not a candidate again this month.
  const bornPairsThisMonth = new Set<string>();
  for (const c of citizens) {
    if (c.parentIds && Math.trunc(c.birthMonth) === totalMonths) {
      const [p, q] = c.parentIds;
      bornPairsThisMonth.add(`${Math.min(p, q)}:${Math.max(p, q)}`);
    }
  }

  const seenPairs = new Set<string>();
  for (const c of citizens) {
    if (c.spouseId === null || standingHomeOf(c) === null) continue;
    const spouse = byId.get(c.spouseId);
    if (!spouse || spouse.spouseId !== c.id || standingHomeOf(spouse) === null) continue;

    const a = Math.min(c.id, spouse.id);
    const b = Math.max(c.id, spouse.id);
    const pairKey = `${a}:${b}`;
    if (seenPairs.has(pairKey)) continue;
    seenPairs.add(pairKey);
    if (bornPairsThisMonth.has(pairKey)) continue;

    const wife = c.gender === 'f' ? c : spouse.gender === 'f' ? spouse : null;
    const husband = c.gender === 'm' ? c : spouse.gender === 'm' ? spouse : null;
    if (!wife || !husband) continue;

    const wifeAge = ageYears(wife, totalMonths);
    if (wifeAge < 18 || wifeAge > 40) continue;

    // V5 Prompt 12 (E8 sweep fix): the father's age was never gated —
    // only the mother's — so an elderly widower who remarried young
    // could father a child 60+ years his junior, breaking the game's
    // own documented parent-gap bound (14–45, family harness). Gate
    // the father symmetrically at the invariant's upper bound.
    const husbandAge = ageYears(husband, totalMonths);
    if (husbandAge < MIN_PARENT_AGE_YEARS || husbandAge > 45) continue;

    const mMonth = Math.min(
      wife.marriedMonth ?? totalMonths - 1,
      husband.marriedMonth ?? totalMonths - 1
    );
    if (totalMonths - mMonth < 1) continue;

    candidates.push({
      father: husband,
      mother: wife,
      homeCubeId: standingHomeOf(wife) as number,
      marriedMonth: mMonth,
      fertilityPoints:
        needEffectPoints(husband, totalMonths, 'family_readiness') +
        needEffectPoints(wife, totalMonths, 'family_readiness'),
      keyId: a,
      exhausted: false,
    });
  }

  // Element 6.1: longest-married first; V3.148 honey family-readiness is
  // only a tie-break inside the same married month (it never
  // creates population, housing or eligibility), then lower id.
  candidates.sort((x, y) => {
    if (x.marriedMonth !== y.marriedMonth) return x.marriedMonth - y.marriedMonth;
    if (y.fertilityPoints !== x.fertilityPoints) return y.fertilityPoints - x.fertilityPoints;
    return x.keyId - y.keyId;
  });

  return { candidates, childrenByHousehold, membersByHousehold, personsByHomeCube, houseUnitsByCube };
}

function pickFromBirthCoupleIndex(
  index: BirthCoupleIndex
): { father: Citizen; mother: Citizen; homeCubeId: number } | null {
  for (const cand of index.candidates) {
    if (cand.exhausted) continue;
    const hhId = cand.mother.householdId;
    const hhChildren = index.childrenByHousehold.get(hhId) ?? 0;
    if (hhChildren >= 4) {
      cand.exhausted = true;
      continue;
    }
    // V5 Prompt 10 (E1/E4, conditional fertility): a birth must fit the
    // house the family actually lives in. HOUSE_CAPACITY is the plan's
    // per-house capacity; one member over it is the plan's rare exception
    // (a newborn in an already-full house) — beyond that, no more births
    // until the household shrinks or moves. Founding households (5
    // members) can therefore still have exactly one more child.
    const hhMembers = index.membersByHousehold.get(hhId) ?? 0;
    if (hhMembers > HOUSE_CAPACITY) {
      cand.exhausted = true;
      continue;
    }
    // V3.386: the same one-over exception, judged on the land the
    // family actually lives on — every household sharing it counts,
    // against units x HOUSE_CAPACITY. Before this, two households
    // in one 5-place house each passed the household-only gate and
    // births alone carried the house to 10 residents. The block
    // binds only when the kingdom's whole housing is full: with a
    // free house standing elsewhere a birth still happens (the
    // over-capacity is announced in the housing view) instead of
    // turning into a homeless arrival beside an empty house —
    // the founding kingdom grows past one full land on day one.
    const homeCubeId = cand.homeCubeId;
    if (homeCubeId !== null) {
      const units = index.houseUnitsByCube?.get(homeCubeId) ?? 1;
      const persons = index.personsByHomeCube.get(homeCubeId) ?? 0;
      if (persons > units * HOUSE_CAPACITY) {
        let kingdomFull = true;
        if (index.houseUnitsByCube) {
          let totalCapacity = 0;
          let housedPersons = 0;
          for (const [cubeId, cubeUnits] of index.houseUnitsByCube) {
            totalCapacity += cubeUnits * HOUSE_CAPACITY;
            housedPersons += index.personsByHomeCube.get(cubeId) ?? 0;
          }
          kingdomFull = housedPersons >= totalCapacity;
        }
        if (kingdomFull) {
          cand.exhausted = true;
          continue;
        }
      }
    }
    // V3.1071: a picked couple is done for this month — the same
    // reconcile must not pick them again for a second newborn.
    cand.exhausted = true;
    return { father: cand.father, mother: cand.mother, homeCubeId: cand.homeCubeId };
  }
  return null;
}

function noteBirthInIndex(
  index: BirthCoupleIndex,
  householdId: number,
  homeCubeId: number | null
): void {
  if (homeCubeId !== null) {
    index.personsByHomeCube.set(
      homeCubeId,
      (index.personsByHomeCube.get(homeCubeId) ?? 0) + 1
    );
  }
  index.childrenByHousehold.set(
    householdId,
    (index.childrenByHousehold.get(householdId) ?? 0) + 1
  );
  index.membersByHousehold.set(
    householdId,
    (index.membersByHousehold.get(householdId) ?? 0) + 1
  );
}


/** V3.261: household pantry survives save/load, whitelisted and
 *  clamped per good — a forged pantry collapses to a bounded stock,
 *  old saves load with an empty pantry. */
export function sanitizeFoodPantryOnHydrate(
  raw: unknown
): Citizen['foodPantry'] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const goods = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'] as const;
  const out: NonNullable<Citizen['foodPantry']> = {};
  for (const good of goods) {
    const v = (raw as Record<string, unknown>)[good];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[good] = Math.min(5000, Math.floor(v));
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

// Element 1.5: The ONLY function allowed to add or remove citizens.
// Restores citizens.length === population after day rollovers, month boundaries, and hydrate.
export function reconcileCitizens(input: ReconcileInput): ReconcileResult {
  const rng = input.rng ?? Math.random;
  // Mega-audit Tier 3 (E4): a forged population of Infinity used to
  // send the growth loop below into an unbounded run (floor(Infinity)
  // is Infinity). A non-finite target now means "exactly the citizens
  // listed" — reconcile can still shrink, never invent from a lie.
  // (Hydrate additionally caps population by housing before this call.)
  const target = Number.isFinite(input.population)
    ? Math.max(0, Math.floor(input.population))
    : input.citizens.length;
  const totalMonths = Number.isFinite(input.totalMonths)
    ? Math.max(0, Math.trunc(input.totalMonths))
    : 0;
  const list: Citizen[] = input.citizens.map((c) => ({
    ...c,
    attrs: { ...c.attrs },
    traits: c.traits ? { ...c.traits } : generateTraits(c.id, c.birthMonth),
    memories: Array.isArray(c.memories) ? [...c.memories] : [],
    opinionOfKing: sanitizeOpinionOnHydrate(c.opinionOfKing),
    needHistory7: Array.isArray(c.needHistory7) ? [...c.needHistory7] : [],
    // V5 Prompt 8: wardrobe survives reconcile/hydrate, clamped field by field.
    wardrobe: sanitizeWardrobeOnHydrate(c.wardrobe),
    foodPantry: sanitizeFoodPantryOnHydrate(c.foodPantry),
    preferredVenueCubeId:
      typeof c.preferredVenueCubeId === 'number' &&
      Number.isFinite(c.preferredVenueCubeId) &&
      c.preferredVenueCubeId >= 0
        ? Math.trunc(c.preferredVenueCubeId)
        : null,
    parentIds: c.parentIds ? ([c.parentIds[0], c.parentIds[1]] as [number, number]) : null,
    // V3.350: origin snapshot survives reconcile, whitelist-cleaned;
    // absent (pre-V3.350) stays empire, never becomes born_here.
    origin: sanitizeCitizenOrigin(c.origin, {
      maxMonth: totalMonths,
      expectedBirthMonth: c.birthMonth,
      arrivedDay: c.arrivedDay ?? null,
    }),
  }));
  let nextId = Math.max(
    input.nextCitizenId,
    list.reduce((m, c) => Math.max(m, c.id), 0) + 1
  );
  let nextHouseholdId = getNextHouseholdId(list);
  let nextCitizenWealth = cleanAmount(input.citizenWealth);
  const policeRecords: PoliceRecord[] = [...input.policeRecords];
  let birthsCount = 0;
  let cvsFiledCount = 0;
  let localEmigratedWealth = 0;
  // V5 Prompt 10 (E3): named-cause counters for this call.
  let arrivalsCount = 0;
  // Board repair V1: ids of citizens who ENTER through this call
  // (visa + immigration growth, never births) — stamped with
  // input.currentDay as arrivedDay at the end of the call.
  const newArrivalIds = new Set<number>();
  let emigratedCount = 0;
  // First-session fix S3: every removal through the single funnel is
  // captured by identity for the caller's departure record.
  const departedCitizens: Citizen[] = [];

  const removeCitizensById = (idsToRemove: Set<number>, isExternalVisa = false): number => {
    const leaving = list.filter((c) => idsToRemove.has(c.id));
    departedCitizens.push(...leaving);
    for (const remCitizen of leaving) {
      const remWealth = Math.max(0, Math.floor(remCitizen.wealth));
      nextCitizenWealth = Math.max(0, nextCitizenWealth - remWealth);
      if (!isExternalVisa && remWealth > 0) {
        localEmigratedWealth += remWealth;
      }
      if (remCitizen.spouseId !== null && !idsToRemove.has(remCitizen.spouseId)) {
        const spouse = list.find((s) => s.id === remCitizen.spouseId);
        if (spouse) {
          spouse.spouseId = null;
          spouse.marriedMonth = null;
          policeRecords.push(
            createPoliceRecord(
              totalMonths,
              'dissolution',
              `انفصال أسري بعد مغادرة ${remCitizen.name} — تبقى ${spouse.name} في المملكة`,
              [remCitizen.id, spouse.id]
            )
          );
        }
      }
    }
    for (let i = list.length - 1; i >= 0; i--) {
      if (idsToRemove.has(list[i].id)) {
        list.splice(i, 1);
      }
    }
    return leaving.length;
  };

  // Optional online visa departures (untouched in local mode)
  if (input.forcedEmigrateIds && input.forcedEmigrateIds.size > 0) {
    emigratedCount += removeCitizensById(new Set(input.forcedEmigrateIds), true);
  }

  // Optional online visa arrivals (untouched in local mode)
  if (input.visaArrivals && input.visaArrivals.length > 0) {
    const clampVisaAttr = (v: number): number =>
      Math.max(1, Math.min(100, Number.isFinite(v) ? Math.round(v) : 50));
    for (const arrival of input.visaArrivals) {
      if (list.length >= target) break;
      const id = nextId++;
      const hhId = nextHouseholdId++;
      const safeAge = Math.max(
        14,
        Math.min(85, Number.isFinite(arrival.ageMonths) ? Math.trunc(arrival.ageMonths) : 24)
      );
      const arrivalBirthMonth = totalMonths - safeAge;
      list.push({
        id,
        name: arrival.name,
        gender: arrival.gender === 'f' ? 'f' : 'm',
        birthMonth: arrivalBirthMonth,
        householdId: hhId,
        homeCubeId: null,
        spouseId: null,
        parentIds: null,
        jobCubeId: null,
        jobSlot: null,
        jobThemeId: null,
        // Mega-audit Tier 3 (E1): an arrival's carried wealth is capped
        // at the travel plausibility bound — the visa sanitizer caps
        // the snapshot too, but reconcile is the last gate before the
        // gold joins this kingdom's citizenWealth total.
        wealth: Math.min(
          MAX_VISA_CARRIED_WEALTH,
          cleanAmount(arrival.wealth)
        ),
        attrs: {
          physical: clampVisaAttr(arrival.attributes.physical),
          professional: clampVisaAttr(arrival.attributes.professional),
          social: clampVisaAttr(arrival.attributes.social),
          health: clampVisaAttr(arrival.attributes.health),
          intelligence: clampVisaAttr(arrival.attributes.intelligence),
        },
        traits: generateTraits(id, arrivalBirthMonth),
        memories: [],
        opinionOfKing: 0,
        needHistory7: [],
        preferredVenueCubeId: null,
        cvFiled: true,
        cvFiledMonth: totalMonths,
        housingRequestMonth: totalMonths,
        marriedMonth: null,
        lastVisaMonth: Math.min(totalMonths, Math.trunc(arrival.lastVisaMonth)),
        // V3.1052: a visa arrival was born elsewhere by definition —
        // only a documented mother kingdom rides in; a born_here (or
        // any non-documented) claim at this funnel lands empire.
        origin: (() => {
          const o = sanitizeCitizenOrigin(arrival.origin, {
            maxMonth: totalMonths,
          });
          return o.kind === 'documented' ? o : { ...EMPIRE_ORIGIN };
        })(),
      });
      newArrivalIds.add(id);
      cvsFiledCount += 1;
      arrivalsCount += 1;
    }
  }

  // GROWTH: prefer births when an eligible married housed couple exists; else arrivals
  // Tier 3 (E4): the couple index is built once for the whole loop
  // (births update it incrementally) — see buildBirthCoupleIndex.
  const birthIndex = buildBirthCoupleIndex(list, totalMonths, input.houseUnitsByCube, input.standingHomeCubeIdByCitizenId);
  while (list.length < target) {
    const rem = target - list.length;
    const birthCouple = pickFromBirthCoupleIndex(birthIndex);

    if (birthCouple) {
      const id = nextId++;
      const gender: 'm' | 'f' = rng() < 0.5 ? 'm' : 'f';
      // S1: a newborn carries his father's family name.
      const name = fullName(
        pickCitizenName(gender, id * 13 + totalMonths * 3),
        familyNameOf(birthCouple.father.name)
      );
      const child: Citizen = {
        id,
        name,
        gender,
        birthMonth: totalMonths,
        householdId: birthCouple.mother.householdId,
        homeCubeId: birthCouple.homeCubeId,
        spouseId: null,
        parentIds: [birthCouple.father.id, birthCouple.mother.id],
        jobCubeId: null,
        jobSlot: null,
        jobThemeId: null,
        wealth: 0,
        attrs: inheritAttrs(birthCouple.father.attrs, birthCouple.mother.attrs, rng),
        // Tier 2-C: a child born in this kingdom is also formed by it —
        // parental inheritance bent, one bounded step at most, by the
        // kingdom's culture pressure (see personality.ts).
        traits: inheritTraitsWithCulture(
          id,
          totalMonths,
          birthCouple.mother,
          birthCouple.father,
          input.culturePressure
        ),
        memories: [],
        opinionOfKing: 0,
        needHistory7: [],
        preferredVenueCubeId: null,
        cvFiled: false,
        cvFiledMonth: null,
        housingRequestMonth: null,
        marriedMonth: null,
        // V3.350: the birth event itself is the proof — born here.
        origin: { kind: 'born_here', birthMonth: totalMonths },
      };
      // V5 Prompt 5 Element 2: Both parents record 'child_born' memory
      const birthMemory = {
        month: totalMonths,
        kind: 'child_born' as const,
        cubeId: birthCouple.homeCubeId,
        amount: null,
      };
      const fatherIdx = list.findIndex((c) => c.id === birthCouple.father.id);
      if (fatherIdx >= 0) {
        list[fatherIdx] = addCitizenMemory(list[fatherIdx], birthMemory);
      }
      const motherIdx = list.findIndex((c) => c.id === birthCouple.mother.id);
      if (motherIdx >= 0) {
        list[motherIdx] = addCitizenMemory(list[motherIdx], birthMemory);
      }
      list.push(child);
      noteBirthInIndex(birthIndex, child.householdId, child.homeCubeId);
      birthsCount += 1;
      policeRecords.push(
        createPoliceRecord(
          totalMonths,
          'birth',
          `ولادة ${child.name} لأسرة ${birthCouple.father.name} و${birthCouple.mother.name}`,
          [child.id, birthCouple.father.id, birthCouple.mother.id]
        )
      );
      continue;
    }

    // Arrivals: 60% single adult (18-40), 30% couple, 10% couple + child (1-6)
    const roll = rng();
    const hhId = nextHouseholdId++;

    if (rem >= 3 && roll >= 0.9) {
      // Couple + 1 child (1-6)
      const fId = nextId++;
      const mId = nextId++;
      const cId = nextId++;
      const arrivalFamily = pickFamilyName(hhId * 131 + totalMonths);
      const fAge = 22 + Math.floor(rng() * 17);
      const mAge = 20 + Math.floor(rng() * 17);
      const cAge = Math.min(1 + Math.floor(rng() * 6), mAge - MIN_PARENT_AGE_YEARS, fAge - MIN_PARENT_AGE_YEARS);
      const fAttrs = generateBellAttrs(rng);
      const mAttrs = generateBellAttrs(rng);
      const cGender: 'm' | 'f' = rng() < 0.5 ? 'm' : 'f';

      const fBirth = totalMonths - fAge;
      const mBirth = totalMonths - mAge;
      const cBirth = totalMonths - cAge;
      const fTraits = generateTraits(fId, fBirth);
      const mTraits = generateTraits(mId, mBirth);

      list.push(
        {
          id: fId,
          name: fullName(pickCitizenName('m', fId * 7 + totalMonths), arrivalFamily),
          gender: 'm',
          birthMonth: fBirth,
          householdId: hhId,
          homeCubeId: null,
          spouseId: mId,
          parentIds: null,
          jobCubeId: null,
          jobSlot: null,
          jobThemeId: null,
          wealth: 0,
          attrs: fAttrs,
          traits: fTraits,
          memories: [],
          opinionOfKing: 0,
          needHistory7: [],
          preferredVenueCubeId: null,
          cvFiled: true,
          cvFiledMonth: totalMonths,
          housingRequestMonth: totalMonths,
          marriedMonth: totalMonths - 1,
        },
        {
          id: mId,
          name: fullName(pickCitizenName('f', mId * 7 + totalMonths), arrivalFamily),
          gender: 'f',
          birthMonth: mBirth,
          householdId: hhId,
          homeCubeId: null,
          spouseId: fId,
          parentIds: null,
          jobCubeId: null,
          jobSlot: null,
          jobThemeId: null,
          wealth: 0,
          attrs: mAttrs,
          traits: mTraits,
          memories: [],
          opinionOfKing: 0,
          needHistory7: [],
          preferredVenueCubeId: null,
          cvFiled: true,
          cvFiledMonth: totalMonths,
          housingRequestMonth: null,
          marriedMonth: totalMonths - 1,
        },
        {
          id: cId,
          name: fullName(pickCitizenName(cGender, cId * 7 + totalMonths), arrivalFamily),
          gender: cGender,
          birthMonth: cBirth,
          householdId: hhId,
          homeCubeId: null,
          spouseId: null,
          parentIds: [fId, mId],
          jobCubeId: null,
          jobSlot: null,
          jobThemeId: null,
          wealth: 0,
          attrs: inheritAttrs(fAttrs, mAttrs, rng),
          traits: inheritTraits(cId, cBirth, mTraits, fTraits),
          memories: [],
          opinionOfKing: 0,
          needHistory7: [],
          preferredVenueCubeId: null,
          cvFiled: false,
          cvFiledMonth: null,
          housingRequestMonth: null,
          marriedMonth: null,
        }
      );
      newArrivalIds.add(fId);
      newArrivalIds.add(mId);
      newArrivalIds.add(cId);
      cvsFiledCount += 2;
      arrivalsCount += 3;
    } else if (rem >= 2 && roll >= 0.6) {
      // Couple (18-40)
      const fId = nextId++;
      const mId = nextId++;
      const coupleFamily = pickFamilyName(hhId * 131 + totalMonths);
      const fAge = 18 + Math.floor(rng() * 23);
      const mAge = 18 + Math.floor(rng() * 23);
      const fBirth = totalMonths - fAge;
      const mBirth = totalMonths - mAge;
      list.push(
        {
          id: fId,
          name: fullName(pickCitizenName('m', fId * 11 + totalMonths), coupleFamily),
          gender: 'm',
          birthMonth: fBirth,
          householdId: hhId,
          homeCubeId: null,
          spouseId: mId,
          parentIds: null,
          jobCubeId: null,
          jobSlot: null,
          jobThemeId: null,
          wealth: 0,
          attrs: generateBellAttrs(rng),
          traits: generateTraits(fId, fBirth),
          memories: [],
          opinionOfKing: 0,
          needHistory7: [],
          preferredVenueCubeId: null,
          cvFiled: true,
          cvFiledMonth: totalMonths,
          housingRequestMonth: totalMonths,
          marriedMonth: totalMonths - 1,
        },
        {
          id: mId,
          name: fullName(pickCitizenName('f', mId * 11 + totalMonths), coupleFamily),
          gender: 'f',
          birthMonth: mBirth,
          householdId: hhId,
          homeCubeId: null,
          spouseId: fId,
          parentIds: null,
          jobCubeId: null,
          jobSlot: null,
          jobThemeId: null,
          wealth: 0,
          attrs: generateBellAttrs(rng),
          traits: generateTraits(mId, mBirth),
          memories: [],
          opinionOfKing: 0,
          needHistory7: [],
          preferredVenueCubeId: null,
          cvFiled: true,
          cvFiledMonth: totalMonths,
          housingRequestMonth: null,
          marriedMonth: totalMonths - 1,
        }
      );
      newArrivalIds.add(fId);
      newArrivalIds.add(mId);
      cvsFiledCount += 2;
      arrivalsCount += 2;
    } else {
      // Single adult (18-40)
      const id = nextId++;
      const gender: 'm' | 'f' = rng() < 0.5 ? 'm' : 'f';
      const age = 18 + Math.floor(rng() * 23);
      const birthMonth = totalMonths - age;
      list.push({
        id,
        name: fullName(
          pickCitizenName(gender, id * 17 + totalMonths),
          pickFamilyName(hhId * 131 + id * 7 + totalMonths)
        ),
        gender,
        birthMonth,
        householdId: hhId,
        homeCubeId: null,
        spouseId: null,
        parentIds: null,
        jobCubeId: null,
        jobSlot: null,
        jobThemeId: null,
        wealth: 0,
        attrs: generateBellAttrs(rng),
        traits: generateTraits(id, birthMonth),
        memories: [],
        opinionOfKing: 0,
        needHistory7: [],
        preferredVenueCubeId: null,
        cvFiled: true,
        cvFiledMonth: totalMonths,
        housingRequestMonth: totalMonths,
        marriedMonth: null,
      });
      newArrivalIds.add(id);
      cvsFiledCount += 1;
      arrivalsCount += 1;
    }
  }

  // V3.627: employed = standing-workplace seat when the caller
  // supplied the set; raw record only as cube-less fallback.
  const isEmployed = (c: Citizen): boolean =>
    input.workingIds ? input.workingIds.has(c.id) : c.jobCubeId !== null;

  // EMIGRATION: unemployed single adults first, then oldest singles; child < 14 never leaves alone
  while (list.length > target) {
    const rem = list.length - target;

    // V3.748: married = a living spouse in the current list, the
    // same law as the people panel (V3.743) and marriage office
    // (V3.746). A stale spouseId makes its holder a single here too.
    // V3.758: a self spouseId is no marriage either (V3.753 law) —
    // his own id in the living set is not a spouse.
    const livingIds = new Set(list.map((c) => c.id));
    const hasLivingSpouse = (c: Citizen): boolean =>
      c.spouseId !== null && c.spouseId !== c.id && livingIds.has(c.spouseId);

    const hhMembers = new Map<number, Citizen[]>();
    for (const c of list) {
      const arr = hhMembers.get(c.householdId);
      if (arr) arr.push(c);
      else hhMembers.set(c.householdId, [c]);
    }

    const householdHasYoungChild = (hhId: number): boolean =>
      (hhMembers.get(hhId) ?? []).some((m) => ageYears(m, totalMonths) < 14);

    const householdAdultCount = (hhId: number): number =>
      (hhMembers.get(hhId) ?? []).filter((m) => ageYears(m, totalMonths) >= 14).length;

    // Priority 1: Unemployed single adults (14+) whose exit won't strand a child < 14 alone
    const unemployedSingles = list
      .filter(
        (c) =>
          ageYears(c, totalMonths) >= 14 &&
          !hasLivingSpouse(c) &&
          !isEmployed(c) &&
          (!householdHasYoungChild(c.householdId) ||
            householdAdultCount(c.householdId) > 1)
      )
      .sort((a, b) => {
        const ageDiff = ageYears(b, totalMonths) - ageYears(a, totalMonths);
        return ageDiff !== 0 ? ageDiff : b.id - a.id;
      });

    if (unemployedSingles.length > 0) {
      emigratedCount += removeCitizensById(new Set([unemployedSingles[0].id]));
      continue;
    }

    // Priority 2: Oldest single adults (14+) whose exit won't strand a child < 14 alone
    const otherSingles = list
      .filter(
        (c) =>
          ageYears(c, totalMonths) >= 14 &&
          !hasLivingSpouse(c) &&
          (!householdHasYoungChild(c.householdId) ||
            householdAdultCount(c.householdId) > 1)
      )
      .sort((a, b) => {
        const ageDiff = ageYears(b, totalMonths) - ageYears(a, totalMonths);
        return ageDiff !== 0 ? ageDiff : b.id - a.id;
      });

    if (otherSingles.length > 0) {
      emigratedCount += removeCitizensById(new Set([otherSingles[0].id]));
      continue;
    }

    // Priority 3: Whole households that fit within remaining delta (child < 14 leaves WITH household)
    const eligibleHouseholds = Array.from(hhMembers.entries())
      .filter(([, members]) => members.length <= rem)
      .sort((a, b) => {
        // Prefer unemployed households, then smaller households, then lower householdId
        const aEmployed = a[1].filter((m) => isEmployed(m)).length;
        const bEmployed = b[1].filter((m) => isEmployed(m)).length;
        if (aEmployed !== bEmployed) return aEmployed - bEmployed;
        if (a[1].length !== b[1].length) return a[1].length - b[1].length;
        return a[0] - b[0];
      });

    if (eligibleHouseholds.length > 0) {
      const ids = new Set(eligibleHouseholds[0][1].map((m) => m.id));
      emigratedCount += removeCitizensById(ids);
      continue;
    }

    // Priority 4: A married adult from a household with >1 adult (other parent remains with any child < 14)
    const marriedAdultsSafe = list
      .filter(
        (c) =>
          ageYears(c, totalMonths) >= 14 &&
          hasLivingSpouse(c) &&
          (!householdHasYoungChild(c.householdId) ||
            householdAdultCount(c.householdId) > 1)
      )
      .sort((a, b) => {
        const aEmp = isEmployed(a) ? 1 : 0;
        const bEmp = isEmployed(b) ? 1 : 0;
        if (aEmp !== bEmp) return aEmp - bEmp;
        const ageDiff = ageYears(b, totalMonths) - ageYears(a, totalMonths);
        return ageDiff !== 0 ? ageDiff : b.id - a.id;
      });

    if (marriedAdultsSafe.length > 0) {
      emigratedCount += removeCitizensById(new Set([marriedAdultsSafe[0].id]));
      continue;
    }

    // Priority 5 (extreme safety fallback so reconcile can never stall if target < smallest household):
    const fallback = [...list].sort((a, b) => {
      const ageDiff = ageYears(b, totalMonths) - ageYears(a, totalMonths);
      return ageDiff !== 0 ? ageDiff : b.id - a.id;
    })[0];
    emigratedCount += removeCitizensById(new Set([fallback.id]));
  }

  // Keep citizenWealth strictly equal to sum of citizens' wealth after reconciliation
  nextCitizenWealth = sumCitizenWealth(list);

  // Board repair V1: stamp this call's arrivals with the entry day
  // (births are never in the set — a child born here is a resident).
  if (typeof input.currentDay === 'number' && Number.isFinite(input.currentDay)) {
    const stampDay = Math.max(1, Math.floor(input.currentDay));
    for (let i = 0; i < list.length; i++) {
      if (newArrivalIds.has(list[i].id)) {
        const origin = sanitizeCitizenOrigin(list[i].origin, {
          maxMonth: totalMonths,
          maxDay: stampDay,
          expectedBirthMonth: list[i].birthMonth,
          arrivedDay: stampDay,
        });
        list[i] = {
          ...list[i],
          arrivedDay: stampDay,
          // V3.350: a local arrival with no documented source is
          // empire origin; a documented visa origin keeps its
          // snapshot and gains the real entry day.
          origin:
            origin.kind === 'documented' && origin.enteredDay == null
              ? { ...origin, enteredDay: stampDay }
              : origin,
        };
      }
    }
  }

  // V3.350: arrivals created by this call without a documented
  // origin (local growth) are empire origin even when the caller
  // omitted currentDay; births already carry born_here.
  for (let i = 0; i < list.length; i++) {
    if (newArrivalIds.has(list[i].id) && !list[i].origin) {
      list[i] = { ...list[i], origin: { ...EMPIRE_ORIGIN } };
    }
  }

  return {
    citizens: list,
    nextCitizenId: nextId,
    citizenWealth: nextCitizenWealth,
    policeRecords,
    birthsCount,
    cvsFiledCount,
    localEmigratedWealth,
    arrivalsCount,
    emigratedCount,
    departedCitizens,
  };
}

// Hardening 1: Clamp & self-heal any loaded/tampered citizen array on hydrate
const MOVEMENT_KINDS = new Set([
  'village', 'place', 'trade', 'house', 'wealth', 'standing', 'work', 'household',
]);
const MOVEMENT_REASONS = new Set(['work', 'family', 'trouble', 'want']);

/** S4: whitelist-clean a movement record from a save. */
export function sanitizeMovementRecordOnHydrate(
  raw: unknown,
): CitizenMovementRecord | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.moves)) return undefined;
  const moves: CitizenMovementRecord['moves'] = [];
  for (const m of r.moves.slice(0, 50)) {
    if (!m || typeof m !== 'object') continue;
    const mm = m as Record<string, unknown>;
    if (typeof mm.kind !== 'string' || !MOVEMENT_KINDS.has(mm.kind)) continue;
    if (mm.reason !== null && (typeof mm.reason !== 'string' || !MOVEMENT_REASONS.has(mm.reason))) continue;
    if (typeof mm.year !== 'number' || !Number.isFinite(mm.year)) continue;
    moves.push({
      kind: mm.kind,
      reason: mm.reason as string | null,
      year: Math.trunc(mm.year),
      toProvinceId: typeof mm.toProvinceId === 'string' ? mm.toProvinceId : null,
    });
  }
  const last: Partial<Record<string, number>> = {};
  if (r.lastMoveYearByKind && typeof r.lastMoveYearByKind === 'object') {
    for (const [k, v] of Object.entries(r.lastMoveYearByKind as Record<string, unknown>)) {
      if (MOVEMENT_KINDS.has(k) && typeof v === 'number' && Number.isFinite(v)) last[k] = Math.trunc(v);
    }
  }
  const boredom =
    typeof r.boredom === 'number' && Number.isFinite(r.boredom)
      ? Math.max(0, Math.min(1, r.boredom))
      : 0;
  return { moves, lastMoveYearByKind: last, boredom };
}

export function sanitizeCitizensOnHydrate(
  rawCitizens: Citizen[] | undefined,
  totalMonths: number,
  cubes: Cube[],
  targetPopulation: number,
  savedCitizenWealth: number,
  policeRecords: PoliceRecord[],
  // Mega-audit Tier 6 (F4): the offline restore threads its seeded
  // rng so even the regenerate-from-scratch fallback is reproducible;
  // live hydrate omits it and keeps the Math.random default.
  rng?: () => number
): {
  citizens: Citizen[];
  nextCitizenId: number;
  citizenWealth: number;
  policeRecords: PoliceRecord[];
} {
  const safeTotalMonths = Math.max(0, Math.trunc(totalMonths));
  // Mega-audit Tier 3 (E4/E6): the population target is finite-checked
  // AND capped by the game's real ceiling (housing + listed citizens) —
  // a forged population can no longer hang or flood reconcile — and the
  // declared citizen wealth is cleaned like every other gold account.
  const safeTargetPop = capPopulationForHydrate(
    targetPopulation,
    cubes,
    Array.isArray(rawCitizens) ? rawCitizens.length : 0
  );
  const safeSavedWealth = cleanAmount(savedCitizenWealth);
  const cleanPoliceRecords = sanitizePoliceRecordsOnHydrate(policeRecords);

  if (!Array.isArray(rawCitizens) || rawCitizens.length === 0) {
    const gen = generateInitialCitizens(
      cubes,
      safeTargetPop,
      safeTotalMonths,
      safeSavedWealth,
      rng
    );
    return {
      citizens: gen.citizens,
      nextCitizenId: gen.nextCitizenId,
      citizenWealth: sumCitizenWealth(gen.citizens),
      policeRecords: cleanPoliceRecords,
    };
  }

  // Mega-audit Tier 3 (E4): bound the cleaning input. The board's
  // housing ceiling is 144 cubes x 5 = 720 citizens, so a few thousand
  // records is already beyond any honest save; per-record cleaning of
  // 100k forged records cost seconds in the audit's DoS probe. Only
  // the first MAX_HYDRATE_CITIZEN_RECORDS records are cleaned — the
  // population cap has already decided how many can survive.
  const boundedRawCitizens =
    rawCitizens.length > MAX_HYDRATE_CITIZEN_RECORDS
      ? rawCitizens.slice(0, MAX_HYDRATE_CITIZEN_RECORDS)
      : rawCitizens;

  const ownedHouseCubeIds = new Set(getOwnedHouseUnits(cubes).map((u) => u.cubeId));
  // V3.458: hotel lodging (V3.410) survives reload. The recorded
  // link is kept only against a real player hotel cube and only
  // within its real capacity (HOUSE_CAPACITY per hotel unit, the
  // same law runHousingOffice grants by); a forged or overfilled
  // link loads unsheltered instead of overfilling the hotel.
  const hotelCapacityByCube = new Map<number, number>();
  for (const cube of cubes) {
    // V3.557: a degraded hotel is stopped — no lodging survives in it.
    if (cube.owner !== 'player' || cube.degraded) continue;
    const units =
      (cube.themeId === 'hotel' ? 1 : 0) +
      (cube.secondThemeId === 'hotel' ? 1 : 0);
    if (units > 0) hotelCapacityByCube.set(cube.id, units * HOUSE_CAPACITY);
  }
  const hotelOccupiedByCube = new Map<number, number>();
  const usedIds = new Set<number>();
  let maxId = 0;

  // First pass: find max valid integer id so regenerated duplicates never collide
  for (const raw of boundedRawCitizens) {
    if (
      raw &&
      typeof raw.id === 'number' &&
      Number.isFinite(raw.id) &&
      raw.id >= 1
    ) {
      maxId = Math.max(maxId, Math.floor(raw.id));
    }
  }

  const clampStat = (v: unknown): number => {
    const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : 50;
    return Math.max(0, Math.min(100, n));
  };

  const occupiedJobCounts = new Map<string, number>();
  const sanitized: Citizen[] = [];

  for (let i = 0; i < boundedRawCitizens.length; i++) {
    const raw = boundedRawCitizens[i];
    if (!raw || typeof raw !== 'object') continue;

    // Mega-audit Tier 3 (E6): a record whose id was duplicated or
    // invalid keeps its body but NOT its wealth — the audit cloned one
    // citizen x50 and multiplied the kingdom's citizen wealth x50,
    // because every clone kept the original's full balance. The first
    // (honest-id) copy keeps its wealth; clones start at 0, and the
    // conservation pass after this loop caps the total at the declared
    // figure, so duplicated records can never multiply gold.
    const rawIdValid =
      typeof raw.id === 'number' && Number.isFinite(raw.id) && raw.id >= 1;
    const keepsWealth =
      rawIdValid && !usedIds.has(Math.floor(raw.id as number));
    let id = rawIdValid ? Math.floor(raw.id as number) : ++maxId;
    if (usedIds.has(id)) {
      id = ++maxId;
    }
    usedIds.add(id);
    if (id > maxId) maxId = id;

    const gender: 'm' | 'f' = raw.gender === 'f' ? 'f' : 'm';
    const rawBirth =
      typeof raw.birthMonth === 'number' && Number.isFinite(raw.birthMonth)
        ? Math.trunc(raw.birthMonth)
        : safeTotalMonths - 22;
    const birthMonth = Math.min(safeTotalMonths, rawBirth);
    const householdId =
      typeof raw.householdId === 'number' &&
      Number.isFinite(raw.householdId) &&
      raw.householdId >= 1
        ? Math.floor(raw.householdId)
        : i + 1;

    const homeCubeId =
      typeof raw.homeCubeId === 'number' && ownedHouseCubeIds.has(raw.homeCubeId)
        ? raw.homeCubeId
        : null;

    // V3.458: temporary hotel lodging is real shelter, not a view
    // marker — dropping it here sent every tenant back to the
    // tents on re-entry. It ends the moment a permanent home
    // exists, exactly as the housing office clears it on grant.
    let hotelCubeId: number | null = null;
    if (
      homeCubeId === null &&
      typeof raw.hotelCubeId === 'number' &&
      Number.isFinite(raw.hotelCubeId)
    ) {
      const candidate = Math.floor(raw.hotelCubeId);
      const capacity = hotelCapacityByCube.get(candidate) ?? 0;
      const occupied = hotelOccupiedByCube.get(candidate) ?? 0;
      if (capacity > 0 && occupied < capacity) {
        hotelCubeId = candidate;
        hotelOccupiedByCube.set(candidate, occupied + 1);
      }
    }

    let jobCubeId: number | null = null;
    let jobSlot: SlotIndex | null = null;
    let jobThemeId: ThemeId | null = null;
    let employerId: number | null = null;
    if (
      safeTotalMonths - birthMonth >= MIN_WORK_SEEKING_AGE_YEARS &&
      typeof raw.jobCubeId === 'number' &&
      typeof raw.jobThemeId === 'string' &&
      raw.jobThemeId in THEMES
    ) {
      const cube = cubes[raw.jobCubeId];
      const tId = raw.jobThemeId as ThemeId;
      if (cube && cube.owner === 'player' && THEMES[tId].workers > 0) {
        const isPrivateCube = typeof cube.privateOwnerId === 'number';
        const candidateSlot: SlotIndex | null = isPrivateCube
          ? cube.themeId === tId
            ? 0
            : null
          : raw.jobSlot === 1 && cube.secondThemeId === tId
            ? 1
            : cube.themeId === tId
              ? 0
              : cube.secondThemeId === tId
                ? 1
                : null;
        if (candidateSlot !== null) {
          const jKey = `${cube.id}:${candidateSlot}`;
          const prevCount = occupiedJobCounts.get(jKey) ?? 0;
          // Mega-audit Tier 2-B: a workplace slot seats a CREW of up to
          // THEMES[tId].workers citizens — crown slots included. (The
          // old crown cap of 1 silently stripped every crew member but
          // the first on every load, re-concentrating each slot's
          // payroll in a single holder.)
          const maxHolders = THEMES[tId].workers;
          const validPrivateHolder =
            !isPrivateCube ||
            (raw.employerId === cube.privateOwnerId && id !== cube.privateOwnerId);
          if (validPrivateHolder && prevCount < maxHolders) {
            occupiedJobCounts.set(jKey, prevCount + 1);
            jobCubeId = cube.id;
            jobSlot = candidateSlot;
            jobThemeId = tId;
            employerId = isPrivateCube ? (cube.privateOwnerId as number) : null;
          }
        }
      }
    }

    // S5: tenure start survives only alongside a surviving job.
    const jobSinceMonth: number | null =
      jobCubeId !== null &&
      typeof raw.jobSinceMonth === 'number' &&
      Number.isFinite(raw.jobSinceMonth) &&
      raw.jobSinceMonth >= 0
        ? Math.min(safeTotalMonths, Math.floor(raw.jobSinceMonth))
        : null;

    // Tier 3 (E6): per-citizen ceiling on top of the clone rule — one
    // forged record can no longer carry 1e308 into the kingdom.
    const wealth = keepsWealth
      ? Math.min(MAX_CITIZEN_WEALTH, cleanAmount(raw.wealth))
      : 0;

    const rawAttrs = raw.attrs ?? ({} as Partial<CitizenAttrs>);
    const attrs: CitizenAttrs = {
      physical: clampStat(rawAttrs.physical),
      professional: clampStat(rawAttrs.professional),
      social: clampStat(rawAttrs.social),
      health: clampStat(rawAttrs.health),
      intelligence: clampStat(rawAttrs.intelligence),
    };

    const age = safeTotalMonths - birthMonth;
    const cvFiled = age >= MIN_WORK_SEEKING_AGE_YEARS && (Boolean(raw.cvFiled) || age >= MIN_WORK_SEEKING_AGE_YEARS);
    // V3.473: a recorded month revives as recorded; an absent month
    // stays absent (an employed citizen is registered with a null
    // filing month — inventing the current month made his wait count
    // from the reload), and a forged negative month invents no years
    // of waiting/cooldown.
    const recordedMonth = (value: unknown): number | null =>
      typeof value === 'number' && Number.isFinite(value) && value >= 0
        ? Math.min(safeTotalMonths, Math.trunc(value))
        : null;
    const cvFiledMonth = cvFiled ? recordedMonth(raw.cvFiledMonth) : null;

    const housingRequestMonth = recordedMonth(raw.housingRequestMonth);

    const marriedMonth = recordedMonth(raw.marriedMonth);

    const parentIds: [number, number] | null =
      Array.isArray(raw.parentIds) &&
      raw.parentIds.length === 2 &&
      typeof raw.parentIds[0] === 'number' &&
      typeof raw.parentIds[1] === 'number'
        ? [Math.floor(raw.parentIds[0]), Math.floor(raw.parentIds[1])]
        : null;

    const deniedLandMonth = recordedMonth(raw.deniedLandMonth);

    // Chain Step 3, element 2: a forged theme/reason is dropped, never
    // trusted — a forged denial must not silence a real request.
    const deniedLandTheme =
      typeof raw.deniedLandTheme === 'string' &&
      raw.deniedLandTheme in THEMES
        ? raw.deniedLandTheme
        : null;
    const deniedLandReason = isValidLandRejectionReason(raw.deniedLandReason)
      ? raw.deniedLandReason
      : null;

    const lastVisaMonth = recordedMonth(raw.lastVisaMonth);

    // V3.474: completing a prayer grants exactly 60 game-minutes of
    // activity (PRAYER_BUFF_DURATION_MINUTES in prayer.ts, which
    // imports this module, so the hour is named here, not imported).
    // An expiry beyond the kingdom's own lived time plus that one
    // granted hour was never granted by any prayer — unbounded, one
    // forged record loaded as a permanent +28% workplace buff. A
    // month is 30 days x 1440 game-minutes.
    const prayerBuffUntil =
      typeof raw.prayerBuffUntil === 'number' &&
      Number.isFinite(raw.prayerBuffUntil)
        ? Math.min(
            (safeTotalMonths + 1) * 30 * 1440 + 60,
            Math.max(0, Math.floor(raw.prayerBuffUntil))
          )
        : 0;

    sanitized.push({
      id,
      name:
        typeof raw.name === 'string' && raw.name.trim().length > 0
          ? cleanCitizenName(raw.name.trim())
          : fullName(
              pickCitizenName(gender, id * 7),
              pickFamilyName(id * 31 + householdId * 7)
            ),
      gender,
      birthMonth,
      householdId,
      homeCubeId,
      hotelCubeId,
      spouseId:
        typeof raw.spouseId === 'number' && Number.isFinite(raw.spouseId)
          ? Math.floor(raw.spouseId)
          : null,
      parentIds,
      jobCubeId,
      jobSlot,
      jobThemeId,
      employerId,
      jobSinceMonth,
      deniedLandMonth,
      deniedLandTheme,
      deniedLandReason,
      lastVisaMonth,
      prayerBuffUntil,
      wealth,
      attrs,
      traits: sanitizeTraitsOnHydrate(raw.traits, id, birthMonth),
      memories: sanitizeMemoriesOnHydrate(raw.memories, safeTotalMonths),
      opinionOfKing: sanitizeOpinionOnHydrate(raw.opinionOfKing),
      // V3.148: bought-need comfort/effect survives save/load,
      // clamped and whitelisted — forged points/kind are dropped.
      needComfortMonth:
        typeof raw.needComfortMonth === 'number' && Number.isFinite(raw.needComfortMonth)
          ? Math.min(safeTotalMonths, Math.max(0, Math.trunc(raw.needComfortMonth)))
          : undefined,
      needComfortPoints:
        typeof raw.needComfortPoints === 'number' && Number.isFinite(raw.needComfortPoints)
          ? Math.max(0, Math.min(5, Math.floor(raw.needComfortPoints)))
          : undefined,
      needComfortGoodAr:
        typeof raw.needComfortGoodAr === 'string' ? raw.needComfortGoodAr.slice(0, 120) : undefined,
      needEffectKind:
        typeof raw.needEffectKind === 'string' &&
        ['warmth','social_marriage','alertness_learning','family_readiness','work_energy','protein_muscles','housing_health','housing_light','production_tools','mobility','production_machine'].includes(raw.needEffectKind)
          ? raw.needEffectKind
          : raw.needEffectKind==='fertility_birth' ? 'family_readiness'
          : raw.needEffectKind==='ambition_intelligence' ? 'alertness_learning'
          : raw.needEffectKind==='muscles' ? 'work_energy'
          : undefined,
      needHistory7: sanitizeNeedHistory7OnHydrate(raw.needHistory7),
      preferredVenueCubeId:
        typeof raw.preferredVenueCubeId === 'number' &&
        Number.isFinite(raw.preferredVenueCubeId) &&
        raw.preferredVenueCubeId >= 0
          ? Math.trunc(raw.preferredVenueCubeId)
          : null,
      cvFiled,
      cvFiledMonth,
      housingRequestMonth,
      marriedMonth,
      // V5 Prompt 8: owned clothing survives save/load (field-clamped).
      wardrobe: sanitizeWardrobeOnHydrate(raw.wardrobe),
      foodPantry: sanitizeFoodPantryOnHydrate(raw.foodPantry),
      // V5 Prompt 9: derived class fields survive save/load (validated;
      // anything invalid is dropped and the class is simply re-derived).
      ...sanitizeClassFieldsOnHydrate(raw),
      // V5 Prompt 10: cached mood survives save/load, clamped to
      // [-100, 100]; the pure function over memories (decisions.ts)
      // remains the truth and refreshes this cache every month.
      mood:
        typeof raw.mood === 'number' && Number.isFinite(raw.mood)
          ? Math.max(-100, Math.min(100, Math.round(raw.mood)))
          : undefined,
      // V5 Prompt 12: an active illness survives save/load ONLY if it
      // validates against the disease table (health.ts) — a forged or
      // impossible disease is dropped and the citizen loads healthy.
      // Old saves have no illness field: nobody gains an invented
      // disease history on load.
      illness: sanitizeIllnessOnHydrate(raw.illness, safeTotalMonths),
      // Mega-audit Tier 6 (F1/F3 + conversation seed): earned skills,
      // peer bonds and the conversation book survive save/load ONLY
      // through their whitelists (skills.ts / personality.ts /
      // conversations.ts) — forged practice, phantom bonds and
      // invented conversations are dropped. Old saves have none of
      // these fields: nobody gains an invented past on load.
      skills: sanitizeSkillsOnHydrate(raw.skills),
      affinities: sanitizeAffinitiesOnHydrate(raw.affinities, id),
      conversationLog: sanitizeConversationLogOnHydrate(
        raw.conversationLog,
        id,
        safeTotalMonths
      ),
      // Chain Step 3 (Step-5 hook 2): learned priors hydrate through
      // the whitelist cleaner — bounded contexts, clamped weights.
      priors: sanitizePriorsOnHydrate(raw.priors),
      royalMemory: sanitizeRoyalMemoryOnHydrate(raw.royalMemory),
      // Board repair V1: held silver is a bounded fraction (0-99) —
      // a forged fortune in "silver" collapses to at most 99 coins;
      // the arrival day is a bounded positive day or absent (a
      // lifelong resident). Old saves carry neither field.
      wageSilver:
        typeof raw.wageSilver === 'number' && Number.isFinite(raw.wageSilver)
          ? Math.min(99.5, Math.max(0, Math.round(raw.wageSilver * 2) / 2))
          : 0,
      arrivedDay:
        typeof raw.arrivedDay === 'number' &&
        Number.isFinite(raw.arrivedDay) &&
        raw.arrivedDay >= 1
          ? Math.min(
              (safeTotalMonths + 1) * 31,
              Math.floor(raw.arrivedDay)
            )
          : null,
      // NoorBrain link study S4: the movement record hydrates
      // through the whitelist cleaner — a forged history
      // collapses to nothing (absent), a real one keeps at
      // most 50 moves, valid kinds/reasons and a 0..1 boredom.
      movementRecord: sanitizeMovementRecordOnHydrate(raw.movementRecord),
      // V3.350: origin survives save/load through its whitelist;
      // a pre-V3.350 record has none and loads as empire origin —
      // nobody's origin changes and nobody becomes born_here.
      origin: sanitizeCitizenOrigin(raw.origin, {
        maxMonth: safeTotalMonths,
        maxDay: (safeTotalMonths + 1) * 31,
        expectedBirthMonth: birthMonth,
        arrivedDay:
          typeof raw.arrivedDay === 'number' &&
          Number.isFinite(raw.arrivedDay) &&
          raw.arrivedDay >= 1
            ? raw.arrivedDay
            : null,
      }),
    });
  }

  // Enforce symmetric spouseId (no self-marriage, no dangling or one-way links)
  // and unify householdId/homeCubeId if a tampered save split spouses across households
  const byId = new Map<number, Citizen>();
  for (const c of sanitized) byId.set(c.id, c);
  // Mega-audit Tier 6: peer bonds and conversation records that point
  // at citizens who did not survive sanitization are pruned — a bond
  // with a ghost is not a bond. (Scores themselves were written
  // symmetrically by the engine's one write path; the Tier 3
  // integrity stamp rejects hand-edited saves before this matters.)
  for (const c of sanitized) {
    if (c.affinities && c.affinities.length > 0) {
      c.affinities = c.affinities.filter((p) => byId.has(p.citizenId));
    }
    if (c.conversationLog && c.conversationLog.length > 0) {
      c.conversationLog = c.conversationLog.filter(
        (r) => byId.has(r.participantIds[0]) && byId.has(r.participantIds[1])
      );
    }
  }
  for (const c of sanitized) {
    if (c.spouseId === null) continue;
    const spouse = byId.get(c.spouseId);
    if (!spouse || spouse.id === c.id || spouse.spouseId !== c.id) {
      c.spouseId = null;
      c.marriedMonth = null;
    } else if (c.id < spouse.id) {
      spouse.householdId = c.householdId;
      const sharedHome = c.homeCubeId ?? spouse.homeCubeId;
      c.homeCubeId = sharedHome;
      spouse.homeCubeId = sharedHome;
    }
  }

  // Mega-audit Tier 2 (S1): family-name genesis for pre-S1 saves. A
  // citizen whose stored name is a bare given name gains a family name
  // deterministically: children take their father's (parents are
  // processed oldest-first so a father's name is settled before his
  // children read it), everyone else draws from the family pool by a
  // stable (id, household) seed. Names that already carry a family name
  // are never touched, so the pass is idempotent and new saves pass
  // through unchanged.
  {
    const byIdForNames = new Map<number, Citizen>();
    for (const c of sanitized) byIdForNames.set(c.id, c);
    const oldestFirst = [...sanitized].sort(
      (a, b) => a.birthMonth - b.birthMonth || a.id - b.id
    );
    for (const c of oldestFirst) {
      if (hasFamilyName(c.name)) continue;
      const father =
        c.parentIds !== null ? byIdForNames.get(c.parentIds[0]) : undefined;
      const inherited = father ? familyNameOf(father.name) : '';
      c.name = fullName(
        givenNameOf(c.name),
        inherited || pickFamilyName(c.id * 31 + c.householdId * 7)
      );
    }
  }

  // Reconcile length to match targetPopulation
  const reconciled = reconcileCitizens({
    citizens: sanitized,
    nextCitizenId: maxId + 1,
    population: safeTargetPop,
    totalMonths: safeTotalMonths,
    citizenWealth: sumCitizenWealth(sanitized),
    policeRecords: cleanPoliceRecords,
  });

  // If old wealth existed on save while individual wealths were all 0, distribute it
  if (reconciled.citizenWealth === 0 && safeSavedWealth > 0 && reconciled.citizens.length > 0) {
    distributeWealth(reconciled.citizens, safeSavedWealth);
    reconciled.citizenWealth = sumCitizenWealth(reconciled.citizens);
  } else if (
    safeSavedWealth > 0 &&
    reconciled.citizenWealth > safeSavedWealth
  ) {
    // Mega-audit Tier 3 (E6) conservation pass: reconcile was handed
    // the SUM of the individuals, so a save whose individuals claim
    // more than the save's own declared citizenWealth total kept the
    // excess — the declared total is the ceiling. Scale every balance
    // down proportionally (deterministic largest-remainder in id
    // order) so the post-hydrate total equals the declared figure
    // exactly: forged excess is removed, honest saves (whose declared
    // total IS the sum) are untouched.
    const excessTarget = safeSavedWealth;
    const totalNow = reconciled.citizenWealth;
    const ordered = [...reconciled.citizens].sort((a, b) => a.id - b.id);
    let assigned = 0;
    const remainders: Array<{ c: Citizen; rem: number }> = [];
    for (const c of ordered) {
      const exact = (c.wealth * excessTarget) / totalNow;
      const base = Math.floor(exact);
      c.wealth = base;
      assigned += base;
      remainders.push({ c, rem: exact - base });
    }
    remainders.sort((a, b) => b.rem - a.rem || a.c.id - b.c.id);
    let left = excessTarget - assigned;
    for (const r of remainders) {
      if (left <= 0) break;
      r.c.wealth += 1;
      left -= 1;
    }
    reconciled.citizenWealth = sumCitizenWealth(reconciled.citizens);
  }

  // V5 Prompt 9: class is DERIVED on load, never trusted from the save —
  // old saves (no class fields at all) gain their true class here, and a
  // stored class contradicting real state beyond its hysteresis band is
  // corrected. Runs last on purpose: wealth distribution above is itself
  // a class input.
  // Honest-save idempotence: a stored valid class is the monthly
  // pass's verdict for that month; re-deriving at load (with jobs
  // assigned after that pass) flipped classes and appended history,
  // so save/load changed history. Derive only where class is absent
  // (old saves), preserving every stored verdict byte-identical.
  const derivedAll = applyDerivedClasses(
    reconciled.citizens,
    cubes,
    safeTotalMonths
  );
  const classed = {
    citizens: derivedAll.citizens.map((c, i) =>
      reconciled.citizens[i].wealthClass ? reconciled.citizens[i] : c
    ),
  };

  return {
    citizens: classed.citizens,
    nextCitizenId: reconciled.nextCitizenId,
    citizenWealth: reconciled.citizenWealth,
    policeRecords: reconciled.policeRecords,
  };
}
