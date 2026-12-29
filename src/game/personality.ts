import type {
  AmbitionTrait,
  Citizen,
  CitizenMemory,
  CitizenMemoryKind,
  CitizenTraitAxis,
  CitizenTraits,
  Cube,
  GenerosityTrait,
  HonestyTrait,
  PeerAffinity,
  PietyTrait,
  SociabilityTrait,
} from './types';
import { workingCitizenIds } from './workerCounts';

export type {
  AmbitionTrait,
  CitizenMemory,
  CitizenMemoryKind,
  CitizenTraitAxis,
  CitizenTraits,
  GenerosityTrait,
  HonestyTrait,
  PietyTrait,
  SociabilityTrait,
};

export const TRAIT_AXES: readonly CitizenTraitAxis[] = [
  'generosity',
  'sociability',
  'ambition',
  'honesty',
  'piety',
] as const;

// Mega-audit Tier 2 (S2): the five steps of each axis, ordered from the
// positive pole (+2) through balanced (0) to the negative pole (-2).
export const AXIS_STEPS: {
  generosity: readonly GenerosityTrait[];
  sociability: readonly SociabilityTrait[];
  ambition: readonly AmbitionTrait[];
  honesty: readonly HonestyTrait[];
  piety: readonly PietyTrait[];
} = {
  generosity: ['generous', 'giving', 'balanced', 'tight', 'stingy'],
  sociability: ['social', 'friendly', 'balanced', 'reserved', 'loner'],
  ambition: ['ambitious', 'driven', 'balanced', 'easygoing', 'content'],
  honesty: ['honest', 'upright', 'balanced', 'slippery', 'sly'],
  piety: ['devout', 'observant', 'balanced', 'casual', 'lax'],
};

export const TRAIT_LABELS_AR: {
  generosity: Record<GenerosityTrait, string>;
  sociability: Record<SociabilityTrait, string>;
  ambition: Record<AmbitionTrait, string>;
  honesty: Record<HonestyTrait, string>;
  piety: Record<PietyTrait, string>;
} = {
  generosity: {
    generous: 'كريم',
    giving: 'معطاء',
    balanced: 'معتدل الكرم',
    tight: 'مقتصد',
    stingy: 'شحيح',
  },
  sociability: {
    social: 'اجتماعي',
    friendly: 'ودود',
    balanced: 'معتدل المعشر',
    reserved: 'متحفظ',
    loner: 'منعزل',
  },
  ambition: {
    ambitious: 'طموح',
    driven: 'مجدّ',
    balanced: 'معتدل الطموح',
    easygoing: 'قليل الطموح',
    content: 'قنوع',
  },
  honesty: {
    honest: 'صادق',
    upright: 'مستقيم',
    balanced: 'معتدل الأمانة',
    slippery: 'مراوغ',
    sly: 'ماكر',
  },
  piety: {
    devout: 'تقيّ',
    observant: 'ملتزم',
    balanced: 'معتدل التديّن',
    casual: 'متساهل',
    lax: 'مقصّر',
  },
};

/**
 * Deterministic 32-bit unsigned integer avalanche hash (machine-independent).
 */
function hashInt32(seed: number): number {
  let h = (seed | 0) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Mega-audit Tier 2 (S2): five-step pick over 20 hash buckets —
 * strong positive 15% (0-2), mild positive 25% (3-7), balanced 20%
 * (8-11), mild negative 25% (12-16), strong negative 15% (17-19).
 * The old 4-bucket pick made 'balanced' a 50% magnet on every axis,
 * which is what collapsed the vector space onto a few identical people.
 */
function pickStep<T extends string>(hashVal: number, steps: readonly T[]): T {
  const bucket = (hashVal >>> 0) % 20;
  if (bucket <= 2) return steps[0];
  if (bucket <= 7) return steps[1];
  if (bucket <= 11) return steps[2];
  if (bucket <= 16) return steps[3];
  return steps[4];
}

/**
 * Fully deterministic hash-based trait generator per axis.
 * Uses (citizenId * 31 + birthMonth * 7 + axisIndex) mixed with a 32-bit
 * integer hash, mapped onto the axis's five steps (see pickStep).
 */
export function generateTraits(
  citizenId: number,
  birthMonth: number
): CitizenTraits {
  const safeId = Number.isFinite(citizenId) ? Math.trunc(citizenId) : 0;
  const safeBirth = Number.isFinite(birthMonth) ? Math.trunc(birthMonth) : 0;
  const base = Math.imul(safeId, 31) + Math.imul(safeBirth, 7);

  return {
    generosity: pickStep(hashInt32(base + 0), AXIS_STEPS.generosity),
    sociability: pickStep(hashInt32(base + 1), AXIS_STEPS.sociability),
    ambition: pickStep(hashInt32(base + 2), AXIS_STEPS.ambition),
    honesty: pickStep(hashInt32(base + 3), AXIS_STEPS.honesty),
    piety: pickStep(hashInt32(base + 4), AXIS_STEPS.piety),
  };
}

type TraitParentInput =
  | Pick<Citizen, 'traits'>
  | CitizenTraits
  | null
  | undefined;

function extractValidTraits(parent: TraitParentInput): CitizenTraits | null {
  if (!parent || typeof parent !== 'object') return null;
  const candidate =
    'traits' in parent && parent.traits && typeof parent.traits === 'object'
      ? (parent.traits as Partial<CitizenTraits>)
      : (parent as Partial<CitizenTraits>);
  if (
    isValidTraitValue('generosity', candidate.generosity) &&
    isValidTraitValue('sociability', candidate.sociability) &&
    isValidTraitValue('ambition', candidate.ambition) &&
    isValidTraitValue('honesty', candidate.honesty) &&
    isValidTraitValue('piety', candidate.piety)
  ) {
    return {
      generosity: candidate.generosity,
      sociability: candidate.sociability,
      ambition: candidate.ambition,
      honesty: candidate.honesty,
      piety: candidate.piety,
    };
  }
  return null;
}

function isValidTraitValue<K extends CitizenTraitAxis>(
  axis: K,
  value: unknown
): value is CitizenTraits[K] {
  if (typeof value !== 'string') return false;
  return (AXIS_STEPS[axis] as readonly string[]).includes(value);
}

/**
 * Deterministic trait inheritance per axis:
 * - Both parents known: hash coin picks mother's or father's value.
 * - One parent known: starts from that parent.
 * - Neither: generateTraits.
 * V3.495 (Instinct live: reserved 11/18, three citizens identical
 * five traits): one-parent children were exact clones of the parent
 * and identical parents cloned too. Now each axis has an 18% chance
 * to shift one step toward the child's own generated nature, and a
 * child is never an exact clone of a sole/identical parent. Existing
 * citizens and families are never rewritten — newborns only.
 */
export function inheritTraits(
  childId: number,
  birthMonth: number,
  mother: TraitParentInput,
  father: TraitParentInput
): CitizenTraits {
  const mTraits = extractValidTraits(mother);
  const fTraits = extractValidTraits(father);
  if (!mTraits && !fTraits) return generateTraits(childId, birthMonth);
  const safeId = Number.isFinite(childId) ? Math.trunc(childId) : 0;
  const own = generateTraits(childId, birthMonth);
  const base: CitizenTraits =
    mTraits && fTraits
      ? {
          generosity: (hashInt32(Math.imul(safeId, 31) + 0) & 1) === 0 ? mTraits.generosity : fTraits.generosity,
          sociability: (hashInt32(Math.imul(safeId, 31) + 1) & 1) === 0 ? mTraits.sociability : fTraits.sociability,
          ambition: (hashInt32(Math.imul(safeId, 31) + 2) & 1) === 0 ? mTraits.ambition : fTraits.ambition,
          honesty: (hashInt32(Math.imul(safeId, 31) + 3) & 1) === 0 ? mTraits.honesty : fTraits.honesty,
          piety: (hashInt32(Math.imul(safeId, 31) + 4) & 1) === 0 ? mTraits.piety : fTraits.piety,
        }
      : { ...(mTraits ?? fTraits)! };
  const out = { ...base } as Record<CitizenTraitAxis, string>;
  const shiftTowardOwn = (axis: CitizenTraitAxis): boolean => {
    const steps = AXIS_STEPS[axis] as readonly string[];
    const cur = steps.indexOf(out[axis]);
    const target = steps.indexOf(own[axis]);
    if (cur < 0 || target < 0 || cur === target) return false;
    out[axis] = steps[cur + Math.sign(target - cur)];
    return true;
  };
  TRAIT_AXES.forEach((axis, i) => {
    const roll = hashInt32(Math.imul(safeId, 131) + Math.imul(Math.trunc(birthMonth) || 0, 17) + i * 7) % 100;
    if (roll < 18) shiftTowardOwn(axis);
  });
  const sole = !mTraits || !fTraits ? (mTraits ?? fTraits)! : null;
  const identical =
    mTraits && fTraits && TRAIT_AXES.every((a) => mTraits[a] === fTraits[a])
      ? mTraits
      : null;
  const cloneOf = sole ?? identical;
  if (cloneOf && TRAIT_AXES.every((a) => out[a] === cloneOf[a])) {
    const startAxis = hashInt32(Math.imul(safeId, 197) + 3) % TRAIT_AXES.length;
    for (let k = 0; k < TRAIT_AXES.length; k++) {
      const axis = TRAIT_AXES[(startAxis + k) % TRAIT_AXES.length];
      if (shiftTowardOwn(axis)) break;
      const steps = AXIS_STEPS[axis] as readonly string[];
      const cur = steps.indexOf(out[axis]);
      out[axis] = steps[cur >= steps.length - 1 ? cur - 1 : cur + 1];
      break;
    }
  }
  return out as CitizenTraits;
}

/**
 * Mega-audit Tier 2-C — generational culture drift (the internal-learning
 * seed): a kingdom's lived conditions bend the NEXT generation's trait
 * distribution, slowly and within hard bounds. Pressure per axis is in
 * [-1, +1]: positive pushes newborns one step toward the axis's positive
 * pole (+2 end of AXIS_STEPS), negative toward the negative pole.
 *
 * Sources — all real, persisted state, nothing invented:
 * - piety      <- mosque density (a mosque per 15 citizens = full presence)
 * - ambition   <- school density (same scale)
 * - sociability<- theater density (same scale)
 * - generosity <- mean opinionOfKing (the kingdom's lived sentiment) x 0.8
 * - honesty    <- mean opinionOfKing x 0.5 (contentment breeds trust;
 *                 misery breeds slyness — at half strength, deliberately)
 * Institutions only push toward their pole: a kingdom WITHOUT mosques
 * exerts no anti-piety pressure — its children simply stay parental.
 */
export interface KingdomCulturePressure {
  generosity: number;
  sociability: number;
  ambition: number;
  honesty: number;
  piety: number;
}

/** Hard cap: culture moves at most 30% of newborns, one step, per axis. */
export const CULTURE_DRIFT_MAX_PROB = 0.3;
/** Spontaneous per-axis mutation: keeps every bloodline from freezing. */
export const TRAIT_MUTATION_PROB = 0.06;
const CULTURE_FULL_DENSITY_PER_CAPITA = 1 / 15;

export function computeKingdomCulturePressure(
  citizens: readonly Citizen[],
  cubes: readonly Cube[]
): KingdomCulturePressure {
  const pop = Math.max(1, citizens.length);
  let mosques = 0;
  let schools = 0;
  let theaters = 0;
  for (const cube of cubes) {
    // V3.555: a degraded mosque/school/theater is stopped and
    // presses no culture on newborns (V3.552 standing rule).
    if (cube.owner !== 'player' || cube.degraded) continue;
    const themes = [cube.themeId, cube.secondThemeId];
    for (const t of themes) {
      if (t === 'mosque') mosques += 1;
      else if (t === 'school') schools += 1;
      else if (t === 'theater') theaters += 1;
    }
  }
  const density = (n: number): number =>
    Math.min(1, n / pop / CULTURE_FULL_DENSITY_PER_CAPITA);
  let opinionSum = 0;
  for (const c of citizens) opinionSum += clampOpinion(c.opinionOfKing);
  const sentiment =
    citizens.length > 0 ? opinionSum / citizens.length / 100 : 0;
  const clampUnit = (v: number): number =>
    Math.max(-1, Math.min(1, Number.isFinite(v) ? v : 0));
  return {
    generosity: clampUnit(sentiment * 0.8),
    sociability: clampUnit(density(theaters)),
    ambition: clampUnit(density(schools)),
    honesty: clampUnit(sentiment * 0.5),
    piety: clampUnit(density(mosques)),
  };
}

/**
 * Parental inheritance (inheritTraits) PLUS the kingdom's culture:
 * per axis, a bounded one-step culture shift applied with probability
 * |pressure| x CULTURE_DRIFT_MAX_PROB, and an independent small
 * symmetric mutation. Fully deterministic (hash-based, like the rest of
 * this module — no Math.random), so offline and live births agree.
 * A null/zero pressure returns the parental result untouched.
 */
export function inheritTraitsWithCulture(
  childId: number,
  birthMonth: number,
  mother: TraitParentInput,
  father: TraitParentInput,
  pressure: KingdomCulturePressure | null | undefined
): CitizenTraits {
  const base = inheritTraits(childId, birthMonth, mother, father);
  if (!pressure) return base;
  const safeId = Number.isFinite(childId) ? Math.trunc(childId) : 0;
  const safeBirth = Number.isFinite(birthMonth) ? Math.trunc(birthMonth) : 0;
  const out: CitizenTraits = { ...base };
  const writable = out as Record<CitizenTraitAxis, string>;
  for (let axisIndex = 0; axisIndex < TRAIT_AXES.length; axisIndex++) {
    const axis = TRAIT_AXES[axisIndex];
    const steps = AXIS_STEPS[axis] as readonly string[];
    let idx = steps.indexOf(base[axis]);
    if (idx < 0) idx = 2;
    const seedBase =
      Math.imul(safeId, 31) + Math.imul(safeBirth, 7) + axisIndex * 977;
    // Mutation: 6% per axis, one step either way (hash-decided).
    const mutRoll = hashInt32(seedBase + 0x51ab) % 1000;
    if (mutRoll < TRAIT_MUTATION_PROB * 1000) {
      idx += (hashInt32(seedBase + 0x27cd) & 1) === 0 ? -1 : 1;
    }
    // Culture: probability scaled by pressure strength, one step
    // toward the pressure's pole (positive pole = index 0).
    const p = pressure[axis];
    if (typeof p === 'number' && Number.isFinite(p) && p !== 0) {
      const prob = Math.min(
        CULTURE_DRIFT_MAX_PROB,
        Math.abs(p) * CULTURE_DRIFT_MAX_PROB
      );
      const roll = hashInt32(seedBase + 0x39ef) % 1000;
      if (roll < prob * 1000) idx += p > 0 ? -1 : 1;
    }
    idx = Math.max(0, Math.min(steps.length - 1, idx));
    writable[axis] = steps[idx];
  }
  return out;
}

/**
 * Sanitizes saved traits on hydrate: valid axes stay byte-identical; missing/invalid axes
 * are filled deterministically via generateTraits(citizenId, birthMonth).
 */
export function sanitizeTraitsOnHydrate(
  raw: Partial<CitizenTraits> | null | undefined,
  citizenId: number,
  birthMonth: number
): CitizenTraits {
  const fallback = generateTraits(citizenId, birthMonth);
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }
  return {
    generosity: isValidTraitValue('generosity', raw.generosity)
      ? raw.generosity
      : fallback.generosity,
    sociability: isValidTraitValue('sociability', raw.sociability)
      ? raw.sociability
      : fallback.sociability,
    ambition: isValidTraitValue('ambition', raw.ambition)
      ? raw.ambition
      : fallback.ambition,
    honesty: isValidTraitValue('honesty', raw.honesty)
      ? raw.honesty
      : fallback.honesty,
    piety: isValidTraitValue('piety', raw.piety) ? raw.piety : fallback.piety,
  };
}

// =============================================================================
// Element 2 — Citizen Memory (capped last 12, derived Arabic text, no free-text)
// =============================================================================

export const MAX_CITIZEN_MEMORIES = 12;

const VALID_MEMORY_KINDS: ReadonlySet<string> = new Set<CitizenMemoryKind>([
  'job_gained',
  'job_lost',
  'married',
  'child_born',
  'got_housing',
  'prayer_attended',
  'death_in_family',
  'land_bought',
  'land_denied',
  'investment_grant',
  // V5 Prompt 12: illness enters the citizen's own memory.
  'fell_ill',
  'recovered',
]);

export function isValidMemoryKind(kind: unknown): kind is CitizenMemoryKind {
  return typeof kind === 'string' && VALID_MEMORY_KINDS.has(kind);
}

function normalizeMemory(memory: CitizenMemory): CitizenMemory {
  return {
    month: Number.isFinite(memory.month) ? Math.max(0, Math.trunc(memory.month)) : 0,
    kind: memory.kind,
    cubeId:
      typeof memory.cubeId === 'number' && Number.isFinite(memory.cubeId)
        ? Math.trunc(memory.cubeId)
        : null,
    amount:
      typeof memory.amount === 'number' && Number.isFinite(memory.amount)
        ? Math.trunc(memory.amount)
        : null,
  };
}

/**
 * Pure helper: appends a personal memory to a citizen and keeps only the LAST 12 (oldest dropped).
 */
export function addCitizenMemory(
  citizen: Citizen,
  memory: CitizenMemory
): Citizen {
  if (!isValidMemoryKind(memory.kind)) {
    return citizen;
  }
  const existing = Array.isArray(citizen.memories) ? citizen.memories : [];
  const next = [...existing, normalizeMemory(memory)];
  const capped =
    next.length > MAX_CITIZEN_MEMORIES
      ? next.slice(next.length - MAX_CITIZEN_MEMORIES)
      : next;
  return {
    ...citizen,
    memories: capped,
  };
}

/**
 * Sanitizes saved memories on hydrate: drops invalid entries and enforces the last-12 cap.
 */
export function sanitizeMemoriesOnHydrate(
  raw: unknown,
  maxMonth?: number
): CitizenMemory[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const clean: CitizenMemory[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    if (!isValidMemoryKind(obj.kind)) continue;
    const rawMonth =
      typeof obj.month === 'number' && Number.isFinite(obj.month)
        ? Math.max(0, Math.trunc(obj.month))
        : 0;
    const month =
      typeof maxMonth === 'number' && Number.isFinite(maxMonth)
        ? Math.min(Math.max(0, Math.trunc(maxMonth)), rawMonth)
        : rawMonth;
    const cubeId =
      typeof obj.cubeId === 'number' && Number.isFinite(obj.cubeId)
        ? Math.trunc(obj.cubeId)
        : null;
    const amount =
      typeof obj.amount === 'number' && Number.isFinite(obj.amount)
        ? Math.trunc(obj.amount)
        : null;
    clean.push({ month, kind: obj.kind, cubeId, amount });
  }
  return clean.length > MAX_CITIZEN_MEMORIES
    ? clean.slice(clean.length - MAX_CITIZEN_MEMORIES)
    : clean;
}

/**
 * Derives truthful Arabic display text solely from a CitizenMemory's kind + structured fields.
 * No free-text field exists on CitizenMemory.
 */
export function memoryTextAr(memory: CitizenMemory): string {
  switch (memory.kind) {
    case 'job_gained':
      return 'حصل على وظيفة';
    case 'job_lost':
      return 'فقد وظيفته';
    case 'married':
      return 'تزوّج وبنى أسرة';
    case 'child_born':
      return 'رُزق بمولود جديد';
    case 'got_housing':
      return 'حصل على مسكن';
    case 'prayer_attended':
      return 'أدّى الصلاة في المسجد';
    case 'death_in_family':
      return 'فقد قريباً له';
    case 'land_bought':
      return memory.amount !== null && memory.amount > 0
        ? `اشترى أرضاً بـ ${memory.amount} ذهب`
        : 'اشترى أرضاً';
    case 'land_denied':
      return 'رُفض طلبه لشراء أرض';
    case 'investment_grant':
      return memory.amount !== null && memory.amount > 0
        ? `منحه الملك ${memory.amount} ذهب ليستثمر`
        : 'منحه الملك منحة استثمار';
    case 'fell_ill':
      return 'أصابه المرض';
    case 'recovered':
      return 'تعافى من مرضه';
  }
}

// =============================================================================
// Element 3 — Opinion of the King (-100..+100 integer, memory-driven drift)
// =============================================================================

export const OPINION_MIN = -100;
export const OPINION_MAX = 100;

/**
 * Clamps any numeric opinion value to an integer in [-100, 100].
 */
export function clampOpinion(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const truncated = Math.trunc(value);
  const clamped = Math.max(OPINION_MIN, Math.min(OPINION_MAX, truncated));
  return clamped === 0 ? 0 : clamped;
}

/**
 * Sanitizes saved opinionOfKing on hydrate (defaults to 0, integer in [-100, 100]).
 */
export function sanitizeOpinionOnHydrate(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return clampOpinion(raw);
}

/**
 * Maps an opinion score (-100..+100) to its Arabic loyalty band label.
 */
export function opinionBandAr(opinion: number): string {
  const val = clampOpinion(opinion);
  if (val >= 40) return 'مُوالٍ';
  if (val >= 10) return 'راضٍ';
  if (val > -10) return 'محايد';
  if (val > -40) return 'ساخط';
  return 'غاضب';
}

function memoryOpinionWeight(
  memory: CitizenMemory,
  traits: CitizenTraits | null | undefined
): number {
  switch (memory.kind) {
    case 'job_gained':
      return 6;
    case 'job_lost':
      return -8;
    case 'married':
      return 4;
    case 'child_born':
      return 3;
    case 'got_housing':
      return 6;
    case 'death_in_family':
      return -6;
    case 'prayer_attended':
      return traits?.piety === 'devout' ? 2 : 1;
    case 'land_bought':
      return 5;
    case 'land_denied':
      return -5;
    case 'investment_grant':
      return 8;
    // V5 Prompt 12: illness under this king's roof colours his view a
    // little — sickness saddens, recovery under a working clinic lifts.
    case 'fell_ill':
      return -3;
    case 'recovered':
      return 3;
  }
}

/**
 * Pure monthly opinion drift:
 * - If thisMonthMemories is non-empty: adds exact weight sum for those memories and clamps [-100, 100].
 * - If thisMonthMemories is empty: decays 10% toward 0, rounded toward zero, never crossing 0.
 */
export function computeOpinionDrift(
  citizen: Pick<Citizen, 'opinionOfKing' | 'traits'>,
  thisMonthMemories: readonly CitizenMemory[]
): number {
  const current = clampOpinion(citizen.opinionOfKing);
  if (thisMonthMemories.length > 0) {
    let delta = 0;
    for (let i = 0; i < thisMonthMemories.length; i++) {
      delta += memoryOpinionWeight(thisMonthMemories[i], citizen.traits);
    }
    return clampOpinion(current + delta);
  }
  if (current === 0) return 0;
  // Exact integer 10% decay toward 0 (round toward zero; identical to trunc(current * 0.9), never crosses 0)
  const step = Math.floor((Math.abs(current) + 9) / 10);
  return current > 0 ? Math.max(0, current - step) : Math.min(0, current + step);
}

// =============================================================================
// Element 6 — Citizen Card Personality/Memory/Opinion Display Helpers
// =============================================================================

export interface DistinctiveTraitBadge {
  axis: CitizenTraitAxis;
  labelAr: string;
}

export interface CitizenCardPersonalityView {
  distinctiveTraits: DistinctiveTraitBadge[];
  traitsFallbackAr: string;
  lastMemoryAr: string;
  opinionValue: number;
  opinionSignedText: string;
  opinionBandAr: string;
  opinionTone: 'positive' | 'neutral' | 'negative';
}

/**
 * Returns up to 2 non-balanced personality trait badges in deterministic axis order.
 * Returns [] if all 5 axes are 'balanced' (UI shows 'متوازن الطباع').
 */
export function getDistinctiveTraits(
  traits: CitizenTraits | null | undefined,
  maxCount = 2
): DistinctiveTraitBadge[] {
  if (!traits) return [];
  const cap = Math.max(0, Math.trunc(maxCount));
  const out: DistinctiveTraitBadge[] = [];
  for (let i = 0; i < TRAIT_AXES.length && out.length < cap; i++) {
    const axis = TRAIT_AXES[i];
    const value = traits[axis];
    if (value && value !== 'balanced') {
      const labelAr = (TRAIT_LABELS_AR[axis] as Record<string, string>)[value];
      if (labelAr) {
        out.push({ axis, labelAr });
      }
    }
  }
  return out;
}

/**
 * Pure derived view model for the CitizenCard personality, last memory, and opinion block.
 */
export function formatCitizenCardPersonality(
  citizen: Pick<Citizen, 'traits' | 'memories' | 'opinionOfKing'>
): CitizenCardPersonalityView {
  const distinctiveTraits = getDistinctiveTraits(citizen.traits, 2);
  const memories = Array.isArray(citizen.memories) ? citizen.memories : [];
  const lastMem = memories.length > 0 ? memories[memories.length - 1] : null;
  const opinionValue = clampOpinion(citizen.opinionOfKing);
  // V3.1660: opinion is -100..+100 — name the bipolar scale, the
  // bare signed number read as an unbounded count.
  const opinionSignedText =
    `${opinionValue > 0 ? '+' : ''}${opinionValue} على مقياس -100 لـ100`;
  const opinionTone: 'positive' | 'neutral' | 'negative' =
    opinionValue >= 10
      ? 'positive'
      : opinionValue <= -10
        ? 'negative'
        : 'neutral';

  return {
    distinctiveTraits,
    traitsFallbackAr: 'متوازن الطباع',
    lastMemoryAr: lastMem ? memoryTextAr(lastMem) : 'لا ذكريات مسجلة بعد',
    opinionValue,
    opinionSignedText,
    opinionBandAr: opinionBandAr(opinionValue),
    opinionTone,
  };
}



// ── Mega-audit Tier 6 (F3): PEER RELATIONSHIPS ──────────────────────────
// The audit (§C.4): "there is no friend, rival, mentor, neighbour-opinion
// or affinity value between two citizens anywhere" — the only bonds in
// the kingdom were blood and marriage. This section gives citizens a
// peer circle, grown ONLY from real contact:
//
// - CREW-MATES (same workplace slot) work shoulder to shoulder: +6/month.
// - Citizens sharing a workplace building (other slot): +3/month.
// - Citizens who chose the same evening leisure venue: +2/month.
// - Trait friction bends every contact: two citizens whose honesty and
//   generosity steps nearly agree gain +2 more; two whose steps clash
//   hard (combined distance >= 6 of 8) LOSE 5 — contact between
//   opposites grinds a rivalry instead of a friendship.
// - Bonds not refreshed by contact decay 1/month toward 0: a
//   friendship the kingdom no longer feeds quietly fades.
//
// Kin are excluded — spouse/parents/children/household already carry
// their own truth on their own fields; this circle is for PEERS.
// Everything is symmetric (a bond lives on both citizens with the same
// score), bounded [-100, 100], capped at MAX_PEER_AFFINITIES entries
// per citizen, and hydrate-whitelisted like every other citizen field.

export const MAX_PEER_AFFINITIES = 8;
export const AFFINITY_SCORE_CAP = 100;
/** Bonds weaker than this are not kept — acquaintance noise, not a bond. */
export const AFFINITY_KEEP_THRESHOLD = 3;
export const AFFINITY_CREW_DELTA = 6;
export const AFFINITY_WORKPLACE_DELTA = 3;
export const AFFINITY_VENUE_DELTA = 2;
export const AFFINITY_COMPAT_BONUS = 2;
export const AFFINITY_FRICTION_PENALTY = -5;
export const AFFINITY_DECAY_PER_MONTH = 1;

function traitStepIndex(
  traits: CitizenTraits,
  axis: CitizenTraitAxis
): number {
  const steps = AXIS_STEPS[axis] as readonly string[];
  const idx = steps.indexOf(traits[axis] as string);
  return idx >= 0 ? idx : 2;
}

/** Public step lookup (0 = positive pole .. 4 = negative pole). */
export function traitStepIndexOf(
  traits: CitizenTraits,
  axis: CitizenTraitAxis
): number {
  return traitStepIndex(traits, axis);
}

/** Combined honesty+generosity step distance between two citizens (0..8). */
export function traitFrictionDistance(a: Citizen, b: Citizen): number {
  return (
    Math.abs(traitStepIndex(a.traits, 'honesty') - traitStepIndex(b.traits, 'honesty')) +
    Math.abs(traitStepIndex(a.traits, 'generosity') - traitStepIndex(b.traits, 'generosity'))
  );
}

/** True when the pair is already bound by blood, marriage or household. */
export function areKin(a: Citizen, b: Citizen): boolean {
  if (a.id === b.id) return true;
  if (a.spouseId === b.id || b.spouseId === a.id) return true;
  if (a.parentIds && (a.parentIds[0] === b.id || a.parentIds[1] === b.id)) return true;
  if (b.parentIds && (b.parentIds[0] === a.id || b.parentIds[1] === a.id)) return true;
  return a.householdId === b.householdId;
}

export function affinityScoreBetween(citizen: Citizen, otherId: number): number {
  if (!citizen.affinities) return 0;
  const found = citizen.affinities.find((p) => p.citizenId === otherId);
  return found ? found.score : 0;
}

// ── NB-019 (E6): closeness as its own axis ─────────────────────────
// Constants + step/decay formulas COPIED verbatim from NoorBrain
// src/ai/noor-brain/Closeness.ts (commit 2a46b88), attributed:
// closeness is not trust and not respect — it is built from contact
// and shared history, and it fades when people stop meeting.
// (Altman & Taylor, social penetration; Roberts & Dunbar 2011.)
// The step sizes and decay rate are AUTHORED there (a hundred
// conversations make a friend; two years apart undo most of it).
// The storage is ADAPTED to our immutable records: the per-pair
// field lives on PeerAffinity (not a mutable Mind map), and every
// function below returns NEW citizens — nothing mutates in place.

/** Step sizes, authored (copied from NoorBrain Closeness.ts). */
export const CLOSE_TALK = 0.06;
export const CLOSE_FAVOUR = 0.12;
export const CLOSE_KIN = 0.3;
export const CLOSE_QUARREL = 0.05;
export const CLOSE_DECAY_PER_MONTH = 0.98;

export type ClosenessContact = 'talk' | 'favour' | 'kin' | 'quarrel';

const CLOSE_STEP: Record<ClosenessContact, number> = {
  talk: CLOSE_TALK,
  favour: CLOSE_FAVOUR,
  kin: CLOSE_KIN,
  quarrel: -CLOSE_QUARREL,
};

function clampCloseness(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** 0..1. 0 is a stranger, 1 is someone he has shared everything
 *  with. Missing means: no history yet. */
export function closenessOf(citizen: Citizen, otherId: number): number {
  if (!citizen.affinities) return 0;
  const found = citizen.affinities.find((p) => p.citizenId === otherId);
  const c = found?.closeness;
  return typeof c === 'number' && Number.isFinite(c) ? clampCloseness(c) : 0;
}

/** Distance for politeness (1 = far). This is what speech should
 *  weigh, not trust. */
export function distanceOf(citizen: Citizen, otherId: number): number {
  return 1 - closenessOf(citizen, otherId);
}

/** True when the pair has ANY closeness history on record — even
 *  a value faded to exactly 0 (so kin seeding never re-fires). */
export function hasCloseness(citizen: Citizen, otherId: number): boolean {
  if (!citizen.affinities) return false;
  const found = citizen.affinities.find((p) => p.citizenId === otherId);
  return typeof found?.closeness === 'number';
}

function withCloseness(citizen: Citizen, otherId: number, value: number): Citizen {
  const list = [...(citizen.affinities ?? [])];
  const idx = list.findIndex((p) => p.citizenId === otherId);
  const entry: PeerAffinity =
    idx >= 0
      ? { ...list[idx], closeness: clampCloseness(value) }
      : { citizenId: otherId, score: 0, closeness: clampCloseness(value) };
  if (idx >= 0) list[idx] = entry;
  else list.push(entry);
  return { ...citizen, affinities: pruneAffinities(list) };
}

/** One meeting (copied formula). Closeness rises by less the
 *  closer they already are, and a quarrel pulls back but does not
 *  erase: it takes a share of what there is, never more. */
export function meetCloseness(
  citizen: Citizen,
  otherId: number,
  contact: ClosenessContact
): Citizen {
  const c = closenessOf(citizen, otherId);
  const step = CLOSE_STEP[contact];
  const next = step >= 0 ? c + step * (1 - c) : Math.max(0, c + step * c);
  return withCloseness(citizen, otherId, next);
}

/** Time apart (copied formula). Called once per month for every
 *  person he knows; values under 0.01 fade to 0. */
export function decayCloseness(citizen: Citizen, months = 1): Citizen {
  if (!citizen.affinities) return citizen;
  const m = Math.max(0, Math.trunc(months) || 0);
  let next = citizen;
  let changed = false;
  for (const p of citizen.affinities) {
    if (typeof p.closeness !== 'number') continue;
    const faded = p.closeness * Math.pow(CLOSE_DECAY_PER_MONTH, m);
    const value = faded < 0.01 ? 0 : faded;
    if (value !== p.closeness) {
      next = withCloseness(next, p.citizenId, value);
      changed = true;
    }
  }
  return changed ? next : citizen;
}

/** Batch contact: symmetric — both sides of every pair gain the
 *  same meeting. The pair's closeness is ONE value (our bonds are
 *  symmetric by law): a contact steps from the pair's shared
 *  value — the max of the two sides' records, so a one-sided
 *  history (an old save, a hand-built fixture) reconciles upward
 *  instead of splitting the pair — and the result is written to
 *  BOTH sides. Pure: only citizens touched by a contact are cloned.
 *  (The source's meet() is per-person; the pair symmetry is OUR
 *  adaptation, because our relationship records are per-pair.) */
export function applyClosenessContacts(
  citizens: Citizen[],
  contacts: readonly { aId: number; bId: number; contact: ClosenessContact }[]
): Citizen[] {
  if (contacts.length === 0) return citizens;
  const byId = new Map<number, Citizen>();
  for (const c of citizens) byId.set(c.id, c);
  const touched = new Map<number, Citizen>();
  const pairValue = (aId: number, bId: number): number => {
    const a = touched.get(aId) ?? byId.get(aId);
    const b = touched.get(bId) ?? byId.get(bId);
    if (!a || !b) return 0;
    return Math.max(closenessOf(a, bId), closenessOf(b, aId));
  };
  for (const { aId, bId, contact } of contacts) {
    if (!byId.has(aId) || !byId.has(bId) || aId === bId) continue;
    const step = CLOSE_STEP[contact];
    const c = pairValue(aId, bId);
    const next = step >= 0 ? c + step * (1 - c) : Math.max(0, c + step * c);
    const aCur = touched.get(aId) ?? byId.get(aId)!;
    const bCur = touched.get(bId) ?? byId.get(bId)!;
    touched.set(aId, withCloseness(aCur, bId, next));
    touched.set(bId, withCloseness(bCur, aId, next));
  }
  if (touched.size === 0) return citizens;
  return citizens.map((c) => touched.get(c.id) ?? c);
}

export function pairKey(aId: number, bId: number): string {
  return aId < bId ? `${aId}:${bId}` : `${bId}:${aId}`;
}

function clampAffinityScore(score: number): number {
  return Math.max(
    -AFFINITY_SCORE_CAP,
    Math.min(AFFINITY_SCORE_CAP, Math.round(score))
  );
}

function pruneAffinities(list: PeerAffinity[]): PeerAffinity[] {
  // NB-019: a bond also survives on its closeness alone — a pair
  // with a real closeness history is a relationship even when the
  // affinity score is 0. In the flag-OFF world no closeness exists
  // anywhere, so this keep-rule is a no-op there (OFF≡ON safe).
  return list
    .filter(
      (p) =>
        Math.abs(p.score) >= AFFINITY_KEEP_THRESHOLD ||
        (typeof p.closeness === 'number' && p.closeness >= 0.01)
    )
    .sort((x, y) => Math.abs(y.score) - Math.abs(x.score) || x.citizenId - y.citizenId)
    .slice(0, MAX_PEER_AFFINITIES);
}

/**
 * Apply symmetric pair deltas (key: pairKey) to both citizens of each
 * pair. Pure: only citizens whose bonds move are cloned. This is the
 * ONE write path for affinities — monthly contacts (below) and the
 * conversation seed both move bonds through here, so a bond can never
 * exist on one side only.
 */
export function applyAffinityDeltas(
  citizens: Citizen[],
  deltas: ReadonlyMap<string, number>
): Citizen[] {
  if (deltas.size === 0) return citizens;
  const byId = new Map<number, Citizen>();
  for (const c of citizens) byId.set(c.id, c);
  const pending = new Map<number, Map<number, number>>();
  const addPending = (selfId: number, otherId: number, delta: number) => {
    let inner = pending.get(selfId);
    if (!inner) {
      inner = new Map<number, number>();
      pending.set(selfId, inner);
    }
    inner.set(otherId, (inner.get(otherId) ?? 0) + delta);
  };
  for (const [key, delta] of deltas) {
    if (delta === 0) continue;
    const [aId, bId] = key.split(':').map((s) => Number(s));
    if (!byId.has(aId) || !byId.has(bId) || aId === bId) continue;
    addPending(aId, bId, delta);
    addPending(bId, aId, delta);
  }
  if (pending.size === 0) return citizens;
  return citizens.map((c) => {
    const inner = pending.get(c.id);
    if (!inner) return c;
    const next = new Map<number, number>();
    const keptCloseness = new Map<number, number>();
    for (const p of c.affinities ?? []) {
      next.set(p.citizenId, p.score);
      // NB-019: the score write path carries closeness through —
      // it never strips it. (No closeness exists in the flag-OFF
      // world, so this is a no-op there.)
      if (typeof p.closeness === 'number') keptCloseness.set(p.citizenId, p.closeness);
    }
    for (const [otherId, delta] of inner) {
      next.set(otherId, clampAffinityScore((next.get(otherId) ?? 0) + delta));
    }
    const list: PeerAffinity[] = [];
    for (const [citizenId, score] of next) {
      const entry: PeerAffinity = { citizenId, score };
      const cl = keptCloseness.get(citizenId);
      if (typeof cl === 'number') entry.closeness = cl;
      list.push(entry);
    }
    return { ...c, affinities: pruneAffinities(list) };
  });
}

/** Bonds the month did not feed fade one step toward zero. */
export function decayAffinities(citizens: Citizen[]): Citizen[] {
  return citizens.map((c) => {
    if (!c.affinities || c.affinities.length === 0) return c;
    const list = c.affinities.map((p) => ({
      citizenId: p.citizenId,
      score:
        p.score > 0
          ? p.score - AFFINITY_DECAY_PER_MONTH
          : p.score < 0
            ? p.score + AFFINITY_DECAY_PER_MONTH
            : 0,
    }));
    const pruned = pruneAffinities(list);
    return pruned.length === c.affinities.length &&
      pruned.every(
        (p, i) =>
          p.citizenId === c.affinities![i].citizenId && p.score === c.affinities![i].score
      )
      ? c
      : { ...c, affinities: pruned };
  });
}

/**
 * This month's real contacts, as pair deltas. Grouping is by the
 * citizens' own recorded facts (job cube/slot, chosen venue) — a pair
 * appears here only if the state itself places them together.
 */
export function computeMonthlyContactDeltas(
  citizens: readonly Citizen[],
  cubes?: readonly Cube[],
  totalMonths?: number
): Map<string, number> {
  // V3.625: crew contact reads standing workplaces only — a
  // degraded stopped building seats nobody (no shift, V3.621),
  // and a demolished/repurposed seat is not work (V3.611 law).
  // V3.659: registered seats only — a phantom-employer record, a
  // crown claim on a private cube, a private second slot, the
  // owner or his spouse seated as employee, a dead employer, or
  // a minor holder attends no shift and gains no crew contact.
  // Raw fallback only when the caller cannot supply cubes.
  const cubeById = cubes ? new Map(cubes.map((c) => [c.id, c])) : null;
  const working = cubes
    ? workingCitizenIds(cubes, citizens, totalMonths)
    : null;
  const atStandingWork = (c: Citizen): boolean =>
    working ? working.has(c.id) : true;
  // V3.640: venue contact reads standing leisure venues only — a
  // degraded stopped venue serves nobody (V3.559), and a
  // demolished or repurposed favourite is no meeting place.
  // Raw fallback only when the caller cannot supply cubes.
  const atStandingVenue = (c: Citizen): boolean => {
    if (!cubeById) return true;
    if (c.preferredVenueCubeId === null || c.preferredVenueCubeId === undefined) return false;
    const cube = cubeById.get(c.preferredVenueCubeId);
    if (!cube || cube.owner !== 'player' || cube.degraded) return false;
    const leisure = (t: Cube['themeId']) =>
      t === 'restaurant' || t === 'cafe' || t === 'theater' || t === 'hotel';
    return leisure(cube.themeId) || leisure(cube.secondThemeId);
  };
  const deltas = new Map<string, number>();
  const byId = new Map<number, Citizen>();
  for (const c of citizens) byId.set(c.id, c);
  const addPair = (a: Citizen, b: Citizen, base: number) => {
    if (a.id === b.id || areKin(a, b)) return;
    const friction = traitFrictionDistance(a, b);
    let delta = base;
    if (friction <= 2) delta += AFFINITY_COMPAT_BONUS;
    else if (friction >= 6) delta += AFFINITY_FRICTION_PENALTY;
    const key = pairKey(a.id, b.id);
    deltas.set(key, (deltas.get(key) ?? 0) + delta);
  };
  const addGroup = (members: Citizen[], base: number, ring = false) => {
    if (members.length < 2) return;
    if (!ring) {
      for (let i = 0; i < members.length; i++) {
        for (let j = i + 1; j < members.length; j++) {
          addPair(members[i], members[j], base);
        }
      }
      return;
    }
    // Large groups (a popular venue): each citizen actually bumps
    // into his nearest neighbours in the crowd, not all hundred.
    const sorted = [...members].sort((a, b) => a.id - b.id);
    for (let i = 0; i < sorted.length; i++) {
      addPair(sorted[i], sorted[(i + 1) % sorted.length], base);
      addPair(sorted[i], sorted[(i + 2) % sorted.length], base);
    }
  };

  const crewGroups = new Map<string, Citizen[]>();
  const cubeGroups = new Map<number, Citizen[]>();
  const venueGroups = new Map<number, Citizen[]>();
  for (const c of citizens) {
    if (c.jobCubeId !== null && c.jobThemeId !== null && atStandingWork(c)) {
      const crewKey = `${c.jobCubeId}:${c.jobSlot ?? 0}`;
      const crew = crewGroups.get(crewKey) ?? [];
      crew.push(c);
      crewGroups.set(crewKey, crew);
      const cubeGroup = cubeGroups.get(c.jobCubeId) ?? [];
      cubeGroup.push(c);
      cubeGroups.set(c.jobCubeId, cubeGroup);
    }
    if (atStandingVenue(c) && c.preferredVenueCubeId != null) {
      const venue = venueGroups.get(c.preferredVenueCubeId) ?? [];
      venue.push(c);
      venueGroups.set(c.preferredVenueCubeId, venue);
    }
  }
  for (const crew of crewGroups.values()) addGroup(crew, AFFINITY_CREW_DELTA);
  for (const [cubeId, members] of cubeGroups) {
    // Workplace (other-slot) contact: pairs NOT already counted as crew.
    const bySlot = new Map<number, Citizen[]>();
    for (const m of members) {
      const slot = m.jobSlot ?? 0;
      const arr = bySlot.get(slot) ?? [];
      arr.push(m);
      bySlot.set(slot, arr);
    }
    const slots = [...bySlot.values()];
    for (let i = 0; i < slots.length; i++) {
      for (let j = i + 1; j < slots.length; j++) {
        for (const a of slots[i]) {
          for (const b of slots[j]) {
            addPair(a, b, AFFINITY_WORKPLACE_DELTA);
          }
        }
      }
    }
    void cubeId;
  }
  for (const venue of venueGroups.values()) {
    addGroup(venue, AFFINITY_VENUE_DELTA, venue.length > 8);
  }
  return deltas;
}

/** The monthly peer pass: decay the unfed bonds, then apply real contact. */
export function runPeerContactsPass(
  citizens: Citizen[],
  cubes?: readonly Cube[],
  totalMonths?: number
): Citizen[] {
  const decayed = decayAffinities(citizens);
  return applyAffinityDeltas(
    decayed, computeMonthlyContactDeltas(decayed, cubes, totalMonths));
}

/**
 * Hydrate whitelist for Citizen.affinities: real integer ids only,
 * never self, scores clamped to the cap, duplicates merged by the
 * strongest bond, pruned and capped like the live write path.
 * NB-019: a closeness field survives hydrate too — finite numbers
 * only, clamped to 0..1; duplicates keep the strongest closeness.
 */
export function sanitizeAffinitiesOnHydrate(
  raw: unknown,
  selfId: number
): PeerAffinity[] {
  if (!Array.isArray(raw)) return [];
  const byOther = new Map<number, { score: number; closeness?: number }>();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as { citizenId?: unknown; score?: unknown; closeness?: unknown };
    if (
      typeof e.citizenId !== 'number' ||
      !Number.isFinite(e.citizenId) ||
      typeof e.score !== 'number' ||
      !Number.isFinite(e.score)
    ) {
      continue;
    }
    const otherId = Math.floor(e.citizenId);
    if (otherId === selfId || otherId < 1) continue;
    const score = clampAffinityScore(e.score);
    const closeness =
      typeof e.closeness === 'number' && Number.isFinite(e.closeness)
        ? clampCloseness(e.closeness)
        : undefined;
    const prev = byOther.get(otherId);
    if (prev === undefined) {
      byOther.set(otherId, closeness === undefined ? { score } : { score, closeness });
    } else {
      if (Math.abs(score) > Math.abs(prev.score)) prev.score = score;
      if (closeness !== undefined && (prev.closeness === undefined || closeness > prev.closeness)) {
        prev.closeness = closeness;
      }
    }
  }
  const list: PeerAffinity[] = [];
  for (const [citizenId, v] of byOther) {
    const entry: PeerAffinity = { citizenId, score: v.score };
    if (typeof v.closeness === 'number') entry.closeness = v.closeness;
    list.push(entry);
  }
  return pruneAffinities(list);
}

export function affinityBandAr(score: number): string {
  if (score >= 40) return 'صديق مقرّب';
  if (score >= 15) return 'صديق';
  if (score >= AFFINITY_KEEP_THRESHOLD) return 'زميل';
  if (score <= -25) return 'منافس';
  if (score <= -8) return 'علاقة متوترة';
  return 'معرفة سطحية';
}

export interface RelationshipCircleLine {
  citizenId: number;
  name: string;
  score: number;
  bandAr: string;
}

/** CitizenCard relationship circle: the citizen's peer bonds, best first. */
export function formatRelationshipCircle(
  citizen: Citizen,
  citizens: readonly Citizen[]
): RelationshipCircleLine[] {
  if (!citizen.affinities || citizen.affinities.length === 0) return [];
  const byId = new Map<number, Citizen>();
  for (const c of citizens) byId.set(c.id, c);
  const lines: RelationshipCircleLine[] = [];
  for (const p of citizen.affinities) {
    const other = byId.get(p.citizenId);
    if (!other) continue;
    lines.push({
      citizenId: other.id,
      name: other.name,
      score: p.score,
      bandAr: affinityBandAr(p.score),
    });
  }
  lines.sort((a, b) => b.score - a.score || a.citizenId - b.citizenId);
  return lines;
}
