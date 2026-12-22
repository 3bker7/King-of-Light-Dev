import { MAX_GOLD } from './constants';
import { ageYears, createPoliceRecord, sumCitizenWealth } from './citizens';
import { MOOD_MEMORY_WEIGHTS } from './decisions';
import { transferGold, type GoldStateSlice } from './goldLedger';
import {
  clampOpinion,
  isValidMemoryKind,
  memoryTextAr,
  sanitizeOpinionOnHydrate,
  sanitizeTraitsOnHydrate,
} from './personality';
import { sanitizeWardrobeOnHydrate } from './wardrobe';
import { sanitizeCitizenOrigin } from './citizenOrigin';
import { formatSilverAr } from './silver';
import {
  citizensCountAr,
  deathsCountAr,
  monthsCountAr,
  othersCountAr,
  yearsObjectCountAr,
} from './countNounAr';
import type {
  Citizen,
  CitizenClassId,
  Cube,
  ClassTransition,
  DeceasedCause,
  DeceasedLifeSummary,
  DeceasedRecord,
  DepartureReason,
  DepartureRecord,
  LedgerEntry,
  LifeMemorySnapshot,
  OfficeFax,
  PalaceOfPeople,
  PeoplesBank,
  PoliceRecord,
  WardrobeOutfit,
} from './types';

export const MAX_ETERNAL_RECORD_ENTRIES = 1000;

export const DEATH_CAUSE_LABELS_AR: Record<DeceasedCause, string> = {
  old_age: 'تقدّم في السن',
  health: 'تدهور الصحة',
  // V5 Prompt 12: a death the health pass nominated — the record also
  // carries deathDetailAr naming the actual disease.
  disease: 'مرض',
};

const VALID_DECEASED_CAUSES: ReadonlySet<string> = new Set<DeceasedCause>([
  'old_age',
  'health',
  'disease',
]);

/**
 * Element 1 Hardening: Freezes a DeceasedRecord so it is strictly append-only
 * and can never be mutated after creation.
 */
export function freezeDeceasedRecord(record: DeceasedRecord): DeceasedRecord {
  const frozenParents = Object.freeze([...record.parentIds]);
  // V5 Prompt 11: the estate's outfit assets freeze with the record too.
  const frozenOutfits =
    record.estateOutfits !== undefined
      ? Object.freeze(record.estateOutfits.map((o) => Object.freeze({ ...o })))
      : undefined;
  // Mega-audit Tier 1 (V6): the life summary freezes with the record —
  // a citizen's book must not be editable after his death.
  const frozenLife =
    record.lifeSummary !== undefined
      ? Object.freeze({
          traits: Object.freeze({ ...record.lifeSummary.traits }),
          topMemories: Object.freeze(
            record.lifeSummary.topMemories.map((m) => Object.freeze({ ...m }))
          ),
          classHistory: Object.freeze(
            record.lifeSummary.classHistory.map((t) => Object.freeze({ ...t }))
          ),
          finalClass: record.lifeSummary.finalClass,
          opinionOfKing: record.lifeSummary.opinionOfKing,
        })
      : undefined;
  // V3.350: the origin snapshot freezes with the record.
  const frozenOrigin =
    record.origin !== undefined
      ? Object.freeze(
          sanitizeCitizenOrigin(record.origin, {
            expectedBirthMonth: record.birthMonth,
          })
        )
      : undefined;
  return Object.freeze({
    ...record,
    parentIds: frozenParents,
    ...(frozenOrigin !== undefined ? { origin: frozenOrigin } : {}),
    ...(frozenOutfits !== undefined ? { estateOutfits: frozenOutfits } : {}),
    ...(frozenLife !== undefined ? { lifeSummary: frozenLife } : {}),
  });
}

/** Mega-audit Tier 1 (V6): how many defining memories a life book keeps. */
export const LIFE_SUMMARY_MAX_MEMORIES = 3;

const VALID_CLASS_IDS: ReadonlySet<string> = new Set<CitizenClassId>([
  'unemployed',
  'working',
  'middle',
  'rich',
  'investor',
]);

/**
 * Mega-audit Tier 1 (V6): freeze who the citizen WAS at the moment of
 * death, from his real state only — his traits as lived, his strongest
 * memories (ranked by the same mood weights that moved him, newest
 * first on ties, rendered by the same memoryTextAr his living card
 * used), his class journey, his final class and his final opinion of
 * the king. Nothing is invented: a citizen with no memories gets an
 * honestly empty book.
 */
export function buildLifeSummary(citizen: Citizen): DeceasedLifeSummary {
  const ranked = [...(citizen.memories ?? [])].sort((a, b) => {
    const wa = Math.abs(MOOD_MEMORY_WEIGHTS[a.kind] ?? 0);
    const wb = Math.abs(MOOD_MEMORY_WEIGHTS[b.kind] ?? 0);
    if (wb !== wa) return wb - wa;
    return b.month - a.month;
  });
  const topMemories: LifeMemorySnapshot[] = ranked
    .slice(0, LIFE_SUMMARY_MAX_MEMORIES)
    .map((m) => ({
      month: Math.max(0, Math.trunc(m.month)),
      kind: m.kind,
      textAr: memoryTextAr(m).slice(0, 120),
    }));
  return {
    traits: { ...citizen.traits },
    topMemories,
    classHistory: (citizen.classHistory ?? []).map((t) => ({
      month: t.month,
      classId: t.classId,
    })),
    finalClass: citizen.wealthClass ?? null,
    opinionOfKing: clampOpinion(
      typeof citizen.opinionOfKing === 'number' ? citizen.opinionOfKing : 0
    ),
  };
}

/**
 * Mega-audit Tier 1 (V6): hydrate validation for a saved life summary.
 * Every field is re-derived from validated primitives; anything
 * malformed degrades to the honest empty value (or drops the summary
 * entirely when it is not even an object) — a forged book can never
 * smuggle in traits, memories or a class the citizen never had,
 * because the worst a valid-shaped forgery can claim is bounded by
 * the same caps the death pipeline writes.
 */
export function sanitizeLifeSummaryOnHydrate(
  raw: unknown,
  citizenId: number,
  birthMonth: number
): DeceasedLifeSummary | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Partial<DeceasedLifeSummary>;
  const traits = sanitizeTraitsOnHydrate(
    r.traits as Partial<Citizen['traits']> | undefined,
    citizenId,
    birthMonth
  );
  const topMemories: LifeMemorySnapshot[] = [];
  if (Array.isArray(r.topMemories)) {
    for (const m of r.topMemories) {
      if (topMemories.length >= LIFE_SUMMARY_MAX_MEMORIES) break;
      if (!m || typeof m !== 'object') continue;
      const mm = m as Partial<LifeMemorySnapshot>;
      if (!isValidMemoryKind(mm.kind)) continue;
      if (typeof mm.textAr !== 'string' || mm.textAr.trim().length === 0) {
        continue;
      }
      topMemories.push({
        month:
          typeof mm.month === 'number' && Number.isFinite(mm.month)
            ? Math.max(0, Math.trunc(mm.month))
            : 0,
        kind: mm.kind,
        textAr: mm.textAr.trim().slice(0, 120),
      });
    }
  }
  const classHistory: ClassTransition[] = [];
  if (Array.isArray(r.classHistory)) {
    for (const t of r.classHistory) {
      if (classHistory.length >= 12) break;
      if (!t || typeof t !== 'object') continue;
      const tt = t as Partial<ClassTransition>;
      if (typeof tt.classId !== 'string' || !VALID_CLASS_IDS.has(tt.classId)) {
        continue;
      }
      classHistory.push({
        month:
          typeof tt.month === 'number' && Number.isFinite(tt.month)
            ? Math.max(0, Math.trunc(tt.month))
            : 0,
        classId: tt.classId as CitizenClassId,
      });
    }
  }
  return {
    traits,
    topMemories,
    classHistory,
    finalClass:
      typeof r.finalClass === 'string' && VALID_CLASS_IDS.has(r.finalClass)
        ? (r.finalClass as CitizenClassId)
        : null,
    opinionOfKing: sanitizeOpinionOnHydrate(r.opinionOfKing),
  };
}

/**
 * Element 1 Hardening: Entry-by-entry sanitizer for eternalRecord on hydrate.
 * Rejects malformed shapes, negative ages, unknown causes, duplicate citizenIds,
 * and trims oldest entries beyond MAX_ETERNAL_RECORD_ENTRIES (1000).
 */
export function sanitizeEternalRecordOnHydrate(
  raw: unknown
): DeceasedRecord[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];

  const seenCitizenIds = new Set<number>();
  const clean: DeceasedRecord[] = [];

  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;

    if (
      typeof rec.citizenId !== 'number' ||
      !Number.isFinite(rec.citizenId) ||
      Math.trunc(rec.citizenId) < 1
    ) {
      continue;
    }
    const citizenId = Math.trunc(rec.citizenId);
    if (seenCitizenIds.has(citizenId)) continue;

    if (typeof rec.name !== 'string' || rec.name.trim().length === 0) {
      continue;
    }
    const name = rec.name.trim();

    if (rec.gender !== 'm' && rec.gender !== 'f') {
      continue;
    }
    const gender = rec.gender;

    if (typeof rec.birthMonth !== 'number' || !Number.isFinite(rec.birthMonth)) {
      continue;
    }
    const birthMonth = Math.trunc(rec.birthMonth);

    if (
      typeof rec.deathMonth !== 'number' ||
      !Number.isFinite(rec.deathMonth) ||
      Math.trunc(rec.deathMonth) < 0
    ) {
      continue;
    }
    const deathMonth = Math.trunc(rec.deathMonth);

    if (
      typeof rec.ageAtDeath !== 'number' ||
      !Number.isFinite(rec.ageAtDeath) ||
      rec.ageAtDeath < 0
    ) {
      continue;
    }
    const ageAtDeath = Math.trunc(rec.ageAtDeath);

    if (typeof rec.cause !== 'string' || !VALID_DECEASED_CAUSES.has(rec.cause)) {
      continue;
    }
    const cause = rec.cause as DeceasedCause;

    const lastJobThemeId =
      typeof rec.lastJobThemeId === 'string' && rec.lastJobThemeId.trim().length > 0
        ? rec.lastJobThemeId.trim()
        : null;

    const homeCubeId =
      typeof rec.homeCubeId === 'number' &&
      Number.isFinite(rec.homeCubeId) &&
      Math.trunc(rec.homeCubeId) >= 0
        ? Math.trunc(rec.homeCubeId)
        : null;

    const spouseId =
      typeof rec.spouseId === 'number' &&
      Number.isFinite(rec.spouseId) &&
      Math.trunc(rec.spouseId) >= 1 &&
      Math.trunc(rec.spouseId) !== citizenId
        ? Math.trunc(rec.spouseId)
        : null;

    const parentIds: number[] = [];
    if (Array.isArray(rec.parentIds)) {
      for (const pid of rec.parentIds) {
        if (
          typeof pid === 'number' &&
          Number.isFinite(pid) &&
          Math.trunc(pid) >= 1 &&
          Math.trunc(pid) !== citizenId &&
          !parentIds.includes(Math.trunc(pid))
        ) {
          parentIds.push(Math.trunc(pid));
          if (parentIds.length >= 2) break;
        }
      }
    }

    const childrenCount =
      typeof rec.childrenCount === 'number' &&
      Number.isFinite(rec.childrenCount) &&
      rec.childrenCount >= 0
        ? Math.trunc(rec.childrenCount)
        : 0;

    const monthsWorked =
      typeof rec.monthsWorked === 'number' &&
      Number.isFinite(rec.monthsWorked) &&
      rec.monthsWorked >= 0
        ? Math.trunc(rec.monthsWorked)
        : 0;

    const estateAmount =
      typeof rec.estateAmount === 'number' &&
      Number.isFinite(rec.estateAmount) &&
      rec.estateAmount >= 0
        ? Math.floor(rec.estateAmount)
        : 0;
    // V3.1549: the deceased's silver purse, half-silver exact and
    // capped at the purse fraction; absent on older records.
    const estateSilver =
      typeof rec.estateSilver === 'number' &&
      Number.isFinite(rec.estateSilver) &&
      rec.estateSilver > 0
        ? Math.min(99.5, Math.round(rec.estateSilver * 2) / 2)
        : undefined;

    const wasMarried = Boolean(rec.wasMarried);

    // V5 Prompt 12: the disease's name on disease deaths — a bounded
    // plain string; anything else is dropped, never trusted.
    const deathDetailAr =
      cause === 'disease' &&
      typeof rec.deathDetailAr === 'string' &&
      rec.deathDetailAr.trim().length > 0
        ? rec.deathDetailAr.trim().slice(0, 80)
        : undefined;

    // V5 Prompt 11: estate outfits exist ONLY on records written by the
    // Prompt 11 death pipeline (an array, possibly empty). Absent or
    // malformed -> the record stays a pre-Prompt-11 record and its gold
    // remains legacy palace custody, never settled retroactively.
    const estateOutfits: readonly WardrobeOutfit[] | undefined = Array.isArray(
      rec.estateOutfits
    )
      ? sanitizeWardrobeOnHydrate({
          outfits: rec.estateOutfits,
          current: -1,
        }).outfits
      : undefined;

    // Mega-audit Tier 1 (V6): a saved life summary is re-validated field
    // by field; absent on pre-fix records (their books stay thin).
    const lifeSummary = sanitizeLifeSummaryOnHydrate(
      (rec as { lifeSummary?: unknown }).lifeSummary,
      citizenId,
      birthMonth
    );

    seenCitizenIds.add(citizenId);
    clean.push(
      freezeDeceasedRecord({
        citizenId,
        name,
        gender,
        birthMonth,
        deathMonth,
        ageAtDeath,
        cause,
        lastJobThemeId,
        homeCubeId,
        spouseId,
        parentIds,
        childrenCount,
        monthsWorked,
        estateAmount,
        ...(estateSilver !== undefined ? { estateSilver } : {}),
        wasMarried,
        ...(deathDetailAr !== undefined ? { deathDetailAr } : {}),
        ...(estateOutfits !== undefined ? { estateOutfits } : {}),
        ...(lifeSummary !== undefined ? { lifeSummary } : {}),
        // V3.350: origin re-validated on load; absent on older
        // records stays absent (empire when read), never invented.
        ...(rec.origin !== undefined
          ? {
              origin: sanitizeCitizenOrigin(rec.origin, {
                expectedBirthMonth: birthMonth,
              }),
            }
          : {}),
      })
    );
  }

  return clean.length > MAX_ETERNAL_RECORD_ENTRIES
    ? clean.slice(clean.length - MAX_ETERNAL_RECORD_ENTRIES)
    : clean;
}

/**
 * Element 1 Hardening: Sanitizes PalaceOfPeople on hydrate, clamping heldEstates
 * strictly to [0, palace.gold] since heldEstates is a sub-accounting of palace.gold.
 */
export function sanitizePalaceOfPeopleOnHydrate(
  raw: Partial<PalaceOfPeople> | undefined | null,
  defaultGold: number
): PalaceOfPeople {
  const safeDefault = Math.max(0, Math.floor(defaultGold));
  if (!raw || typeof raw !== 'object') {
    return { gold: safeDefault, heldEstates: 0 };
  }
  // Mega-audit Tier 3 (E2, RED-11): the palace account was finite-
  // checked but UNCAPPED — a forged palace gold of 1e12 survived
  // hydrate and backed forged trusts. Capped like every gold account.
  const gold =
    typeof raw.gold === 'number' && Number.isFinite(raw.gold)
      ? Math.min(MAX_GOLD, Math.max(0, Math.floor(raw.gold)))
      : safeDefault;
  const rawHeld =
    typeof raw.heldEstates === 'number' && Number.isFinite(raw.heldEstates)
      ? Math.floor(raw.heldEstates)
      : 0;
  const heldEstates = Math.max(0, Math.min(gold, rawHeld));

  const out: PalaceOfPeople = { gold, heldEstates };
  // Chain Step 3 (B29): the palace's fractional silver purse (0-99)
  // survives hydrate, clamped — it is half of the estate-custody
  // account (heldEstates x 100 + silver).
  if (
    typeof raw.silver === 'number' &&
    Number.isFinite(raw.silver) &&
    raw.silver > 0
  ) {
    out.silver = Math.min(99.5, Math.round(raw.silver * 2) / 2);
  }
  if (
    typeof raw.totalSinksCollected === 'number' &&
    Number.isFinite(raw.totalSinksCollected) &&
    raw.totalSinksCollected >= 0
  ) {
    out.totalSinksCollected = Math.min(
      MAX_GOLD,
      Math.floor(raw.totalSinksCollected)
    );
  }
  return out;
}

/**
 * LOCKED MORTALITY TABLE (V5 Prompt 4):
 * - age < 50: 0 (unless health < 15, then 0.004)
 * - 50-59: 0.002
 * - 60-69: 0.006
 * - 70-79: 0.015
 * - 80-89: 0.040
 * - 90+:   0.100
 * Health modifier on the age >= 50 band probability:
 * - health >= 70 -> x0.7
 * - health < 30  -> x1.8
 */
export function monthlyDeathProbability(age: number, health: number): number {
  const safeAge = Number.isFinite(age) ? age : 0;
  const safeHealth = Number.isFinite(health) ? health : 50;

  if (safeAge < 50) {
    return safeHealth < 15 ? 0.004 : 0;
  }

  let base: number;
  if (safeAge < 60) {
    base = 0.002;
  } else if (safeAge < 70) {
    base = 0.006;
  } else if (safeAge < 80) {
    base = 0.015;
  } else if (safeAge < 90) {
    base = 0.040;
  } else {
    base = 0.100;
  }

  if (safeHealth >= 70) {
    base *= 0.7;
  } else if (safeHealth < 30) {
    base *= 1.8;
  }

  return Math.max(0, Math.min(1, base));
}

/**
 * Element 2: Rolls a single citizen for monthly mortality using the locked table.
 * Returns 'old_age' | 'health' | null.
 * Guaranteed: age < 50 with health >= 15 NEVER dies (even if rng() === 0).
 */
export function monthlyDeathRoll(
  citizen: Pick<Citizen, 'birthMonth' | 'attrs'>,
  totalMonths: number,
  rng: () => number = Math.random
): DeceasedCause | null {
  const age = Math.max(0, ageYears(citizen, totalMonths));
  const health = Number.isFinite(citizen.attrs?.health) ? citizen.attrs.health : 50;
  const prob = monthlyDeathProbability(age, health);

  if (prob <= 0) {
    return null;
  }

  const roll = rng();
  if (!Number.isFinite(roll) || roll < 0 || roll >= prob) {
    return null;
  }

  // Cause discipline:
  // 'health' when under 50 via health<15 rule, OR when health < 15 at any age and roll kills;
  // 'old_age' when band roll kills at age >= 50 with health >= 15.
  if (age < 50 || health < 15) {
    return 'health';
  }
  return 'old_age';
}

export interface MortalityStateSlice {
  citizens: Citizen[];
  population: number;
  totalMonths: number;
  day: number;
  gold: number;
  citizenWealth: number;
  palaceOfPeople: PalaceOfPeople;
  peoplesBank: PeoplesBank;
  ledger: LedgerEntry[];
  policeRecords: PoliceRecord[];
  officeFaxes: OfficeFax[];
  eternalRecord: DeceasedRecord[];
  lastDeathMonth?: number;
  /** V3.716: standing buildings for guardian shelter law. */
  cubes?: Cube[];
}

export interface ProcessDeathsResult<S extends MortalityStateSlice> {
  state: S;
  deaths: DeceasedRecord[];
  bereavedSpouseIds: number[];
  newFaxes: OfficeFax[];
}

function countAllChildren(
  citizenId: number,
  livingCitizens: readonly Citizen[],
  eternalRecord: readonly DeceasedRecord[]
): number {
  const childIds = new Set<number>();
  for (let i = 0; i < livingCitizens.length; i++) {
    const c = livingCitizens[i];
    if (c.parentIds && (c.parentIds[0] === citizenId || c.parentIds[1] === citizenId)) {
      childIds.add(c.id);
    }
  }
  for (let i = 0; i < eternalRecord.length; i++) {
    const rec = eternalRecord[i];
    if (rec.parentIds.includes(citizenId)) {
      childIds.add(rec.citizenId);
    }
  }
  return childIds.size;
}

// V3.839: each deceased name gets its own visual line — joining
// five two-word names reached 15 words (احمد law 2026-12-17).
export function deathsNoticeLinesAr(
  shownNames: readonly string[],
  count: number,
  extra: number
): string[] {
  if (count === 0) return [];
  return [
    count === 1
      ? 'وفاة مواطن هذا الشهر:'
      : `سُجّلت ${deathsCountAr(count)} هذا الشهر:`,
    ...shownNames,
    ...(extra > 0 ? [`+${othersCountAr(extra)}`] : []),
  ];
}

export function formatDeathsNoticeAr(deaths: readonly DeceasedRecord[]): string {
  const count = deaths.length;
  if (count === 0) return '';
  const shown = deaths.slice(0, 5).map((d) => d.name);
  return deathsNoticeLinesAr(shown, count, count - shown.length).join('\n');
}

// V3.839: same law for the orphan-household fax.
// V3.1934: the title printed the raw household id («أسرة يتيمة
// (#4):») on the player's face; the sibling deaths fax names
// people with no raw id, so the title is plain now. The id
// parameter stays for callers and old-save rebuilds.
export function orphanFaxLinesAr(
  shownNames: readonly string[],
  _householdId: number,
  extra: number
): string[] {
  return [
    'أسرة يتيمة:',
    ...shownNames,
    ...(extra > 0 ? [`+${othersCountAr(extra)}`] : []),
    'بحاجة لاهتمام الملك.',
    'الأطفال باقون في مسكنهم.',
  ];
}

export function orphanFaxTextAr(
  childNames: readonly string[],
  householdId: number
): string {
  const shown = childNames.slice(0, 5);
  return orphanFaxLinesAr(
    shown,
    householdId,
    childNames.length - shown.length
  ).join('\n');
}

// V3.716: guardian shelter reads the standing building (V3.704
// law, inlined to keep the import graph acyclic) — a house in
// either slot on player land (degraded keeps its residents), or
// a standing non-degraded hotel in either slot. A stale home id
// on a plot with no house roofs nobody. Without cubes (legacy
// callers) the raw home record stands.
function guardianShelter(
  citizen: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>,
  cubes?: readonly Cube[]
): { homeCubeId: number | null; hotelCubeId: number | null } {
  if (!cubes) {
    return { homeCubeId: citizen.homeCubeId, hotelCubeId: citizen.hotelCubeId ?? null };
  }
  const home = citizen.homeCubeId != null
    ? cubes.find((c) => c.id === citizen.homeCubeId) : undefined;
  if (
    home?.owner === 'player' &&
    (home.themeId === 'house' || home.secondThemeId === 'house')
  ) return { homeCubeId: citizen.homeCubeId, hotelCubeId: null };
  const hotel = citizen.hotelCubeId != null
    ? cubes.find((c) => c.id === citizen.hotelCubeId) : undefined;
  if (
    hotel?.owner === 'player' && !hotel.degraded &&
    (hotel.themeId === 'hotel' || hotel.secondThemeId === 'hotel')
  ) return { homeCubeId: null, hotelCubeId: citizen.hotelCubeId ?? null };
  return { homeCubeId: null, hotelCubeId: null };
}

function pickBestGuardian(
  candidates: Citizen[],
  cubes?: readonly Cube[]
): Citizen | null {
  if (candidates.length === 0) return null;
  const sheltered = (c: Citizen) => {
    const s = guardianShelter(c, cubes);
    return s.homeCubeId !== null || s.hotelCubeId !== null ? 0 : 1;
  };
  const sorted = [...candidates].sort((a, b) => {
    const aHoused = sheltered(a);
    const bHoused = sheltered(b);
    if (aHoused !== bHoused) return aHoused - bHoused;
    return a.id - b.id;
  });
  return sorted[0];
}

function shareAnyParent(
  a: readonly number[] | null | undefined,
  b: readonly number[] | null | undefined
): boolean {
  if (!a || !b || a.length === 0 || b.length === 0) return false;
  for (let i = 0; i < a.length; i++) {
    if (b.includes(a[i])) return true;
  }
  return false;
}

/**
 * Elements 2 & 3: Rolls all living citizens for mortality for `state.totalMonths`,
 * transfers each deceased citizen's wealth to Palace heldEstates via `transferGold`
 * BEFORE removal, releases jobs via registry removal, clears bereaved spouses'
 * spouseId (returning bereavedSpouseIds for same-month re-marriage guard),
 * places orphaned under-14 children with adult siblings/relatives or flags an
 * orphan household registry fax while keeping them in their home, appends
 * DeceasedRecord + PoliceRecord('death') + registry death summary fax, and
 * restates population as the living citizen count on every return path, so
 * citizens.length === population holds even if a difference entered.
 *
 * Strictly idempotent per month via `lastDeathMonth` and eternalRecord membership.
 */
export function processDeaths<S extends MortalityStateSlice>(
  state: S,
  rng: () => number = Math.random,
  /**
   * V5 Prompt 12: deaths NOMINATED by the health pass (citizenId ->
   * the disease's Arabic name). Nomination is all the health system
   * may do — the death itself (estate transfer, eternal record,
   * spouse/orphan consequences, population decrement) happens HERE,
   * in the one and only death pipeline, with cause 'disease'.
   */
  forcedDeaths?: ReadonlyMap<number, string>
): ProcessDeathsResult<S> {
  const totalMonths = Math.max(0, Math.trunc(state.totalMonths));

  // Idempotency guard: never roll deaths twice for the same month.
  // V3.243 population invariant: even a no-op return restates
  // population as the living citizen count, so a difference that
  // entered with the state never leaves with it.
  if (state.lastDeathMonth === totalMonths) {
    return {
      state:
        state.population === state.citizens.length
          ? state
          : { ...state, population: state.citizens.length },
      deaths: [],
      bereavedSpouseIds: [],
      newFaxes: [],
    };
  }

  const existingRecord = Array.isArray(state.eternalRecord)
    ? state.eternalRecord
    : [];
  const alreadyDeceasedIds = new Set<number>(
    existingRecord.map((r) => r.citizenId)
  );
  const marriedInEternal = new Set<number>();
  const eternalById = new Map<number, DeceasedRecord>();
  for (let i = 0; i < existingRecord.length; i++) {
    const rec = existingRecord[i];
    eternalById.set(rec.citizenId, rec);
    if (rec.spouseId !== null) marriedInEternal.add(rec.spouseId);
  }

  const rolledDead: Array<{
    citizen: Citizen;
    cause: DeceasedCause;
    detailAr?: string;
  }> = [];
  const deadIdSet = new Set<number>();

  for (let i = 0; i < state.citizens.length; i++) {
    const c = state.citizens[i];
    if (alreadyDeceasedIds.has(c.id)) continue;
    // A nominated disease death takes precedence over the age/health
    // roll: the citizen's terminal illness is the truthful cause.
    const forcedDetail = forcedDeaths?.get(c.id);
    if (forcedDetail !== undefined) {
      rolledDead.push({ citizen: c, cause: 'disease', detailAr: forcedDetail });
      deadIdSet.add(c.id);
      continue;
    }
    const cause = monthlyDeathRoll(c, totalMonths, rng);
    if (cause !== null) {
      rolledDead.push({ citizen: c, cause });
      deadIdSet.add(c.id);
    }
  }

  if (rolledDead.length === 0) {
    return {
      state: {
        ...state,
        // V3.243: population is the living citizen count, always.
        population: state.citizens.length,
        lastDeathMonth: totalMonths,
      },
      deaths: [],
      bereavedSpouseIds: [],
      newFaxes: [],
    };
  }

  // Clone citizens before estate transfers & consequences
  const workingCitizens: Citizen[] = state.citizens.map((c) => ({
    ...c,
    attrs: { ...c.attrs },
    parentIds: c.parentIds
      ? ([c.parentIds[0], c.parentIds[1]] as [number, number])
      : null,
  }));

  // Index pre-death citizens by id for grandparent/relative parentIds lookup
  const preDeathById = new Map<number, Citizen>();
  for (let i = 0; i < workingCitizens.length; i++) {
    preDeathById.set(workingCitizens[i].id, workingCitizens[i]);
  }

  // Element 3 Estate: sequence transferGold('citizens' -> 'palace', citizenId = deceased)
  // WHILE the deceased citizen record still exists in goldSlice.citizens!
  let goldSlice: GoldStateSlice = {
    gold: Math.max(0, Math.floor(state.gold)),
    citizens: workingCitizens,
    citizenWealth: sumCitizenWealth(workingCitizens),
    palaceOfPeople: {
      ...state.palaceOfPeople,
      gold: Math.max(0, Math.floor(state.palaceOfPeople.gold)),
      heldEstates: Math.max(0, Math.floor(state.palaceOfPeople.heldEstates ?? 0)),
    },
    peoplesBank: state.peoplesBank,
    ledger: state.ledger,
    day: state.day,
  };

  const newDeaths: DeceasedRecord[] = [];
  const newPoliceRecords: PoliceRecord[] = [...state.policeRecords];

  for (let i = 0; i < rolledDead.length; i++) {
    const { citizen, cause, detailAr } = rolledDead[i];
    const wealth = Math.max(0, Math.floor(citizen.wealth));
    // V3.1549: his silver purse is estate too — half-silver exact,
    // capped at the purse fraction. It used to vanish with the
    // living object while only whole gold reached custody.
    const purseSilver = Math.min(
      99.5,
      Math.max(0, Math.round((citizen.wageSilver ?? 0) * 2) / 2)
    );
    let movedEstate = 0;

    if (wealth > 0) {
      const tx = transferGold(goldSlice, {
        from: 'citizens',
        to: 'palace',
        citizenId: citizen.id,
        amount: wealth,
        kind: 'gift',
        labelAr: `أمانة تركة — ${citizen.name}`,
        exact: true,
        day: state.day,
      });
      if (tx.ok && tx.moved > 0) {
        movedEstate = tx.moved;
        goldSlice = {
          ...tx.state,
          palaceOfPeople: {
            ...tx.state.palaceOfPeople,
            heldEstates:
              Math.max(0, Math.floor(tx.state.palaceOfPeople.heldEstates ?? 0)) +
              movedEstate,
          },
        };
      }
    }

    if (purseSilver > 0) {
      // Deposit the purse into palace custody: the palace silver
      // fraction grows by exactly the purse, rolling a whole gold
      // into palace gold + heldEstates when it overflows, so custody
      // (heldEstates x 100 + silver) gains precisely purseSilver.
      const palace = goldSlice.palaceOfPeople;
      const silverAfter =
        Math.min(99.5, Math.max(0, Math.round((palace.silver ?? 0) * 2) / 2)) +
        purseSilver;
      const rolledGold = Math.floor(silverAfter / 100);
      goldSlice = {
        ...goldSlice,
        palaceOfPeople: {
          ...palace,
          gold: Math.max(0, Math.floor(palace.gold)) + rolledGold,
          heldEstates:
            Math.max(0, Math.floor(palace.heldEstates ?? 0)) + rolledGold,
          silver: silverAfter - rolledGold * 100,
        },
      };
    }

    const ageAtDeath = Math.max(0, ageYears(citizen, totalMonths));
    const childrenCount = countAllChildren(
      citizen.id,
      state.citizens,
      existingRecord
    );
    const parentIds = citizen.parentIds
      ? [citizen.parentIds[0], citizen.parentIds[1]]
      : [];
    const wasMarried =
      citizen.spouseId !== null ||
      (typeof citizen.marriedMonth === 'number' &&
        Number.isFinite(citizen.marriedMonth)) ||
      marriedInEternal.has(citizen.id);

    const record = freezeDeceasedRecord({
      citizenId: citizen.id,
      name: citizen.name,
      gender: citizen.gender,
      birthMonth: citizen.birthMonth,
      deathMonth: totalMonths,
      ageAtDeath,
      cause,
      lastJobThemeId: citizen.jobThemeId ?? null,
      homeCubeId: citizen.homeCubeId ?? null,
      spouseId: citizen.spouseId ?? null,
      parentIds,
      childrenCount,
      monthsWorked: 0,
      estateAmount: movedEstate,
      ...(purseSilver > 0 ? { estateSilver: purseSilver } : {}),
      wasMarried,
      // V5 Prompt 12: disease deaths name the disease in the record.
      ...(cause === 'disease' && detailAr !== undefined
        ? { deathDetailAr: detailAr }
        : {}),
      // V5 Prompt 11: freeze the wardrobe into the record NOW — after
      // removal the living object is gone and the outfits with it. An
      // empty array is meaningful: it marks a Prompt-11 estate.
      estateOutfits: (citizen.wardrobe?.outfits ?? []).map((o) => ({ ...o })),
      // Mega-audit Tier 1 (V6): freeze the LIFE into the record NOW —
      // traits, defining memories, class journey and final opinion,
      // before the living object is removed and they are lost forever.
      lifeSummary: buildLifeSummary(citizen),
      // V3.350: his origin snapshot is frozen into the record.
      origin: sanitizeCitizenOrigin(citizen.origin, {
        maxMonth: totalMonths,
        expectedBirthMonth: citizen.birthMonth,
        arrivedDay: citizen.arrivedDay ?? null,
      }),
    });

    newDeaths.push(record);
    eternalById.set(record.citizenId, record);
    newPoliceRecords.push(
      createPoliceRecord(
        totalMonths,
        'death',
        cause === 'disease' && detailAr !== undefined
          ? `وفاة ${citizen.name} عن عمر ${yearsObjectCountAr(ageAtDeath)} (مرض: ${detailAr})`
          : `وفاة ${citizen.name} عن عمر ${yearsObjectCountAr(ageAtDeath)} (${DEATH_CAUSE_LABELS_AR[cause]})`,
        [citizen.id]
      )
    );
  }

  // Remove the dead from living citizens (their wealth is now 0, so sum(living.wealth) === goldSlice.citizenWealth)
  const livingCitizens: Citizen[] = (goldSlice.citizens ?? workingCitizens).filter(
    (c) => !deadIdSet.has(c.id)
  );
  const livingById = new Map<number, Citizen>();
  for (let i = 0; i < livingCitizens.length; i++) {
    livingById.set(livingCitizens[i].id, livingCitizens[i]);
  }

  // Element 3 Spouse: clear living spouse's spouseId & collect bereavedSpouseIds for same-month guard
  const bereavedSpouseSet = new Set<number>();
  for (let i = 0; i < livingCitizens.length; i++) {
    const c = livingCitizens[i];
    if (c.spouseId !== null && deadIdSet.has(c.spouseId)) {
      c.spouseId = null;
      bereavedSpouseSet.add(c.id);
    }
  }

  // Element 3 Children: orphans (< 14 whose other parent is also dead/absent)
  const livingAdults = livingCitizens.filter(
    (c) => ageYears(c, totalMonths) >= 18
  );
  const orphanedHouseholds = new Map<number, string[]>();

  for (let i = 0; i < livingCitizens.length; i++) {
    const child = livingCitizens[i];
    if (ageYears(child, totalMonths) >= 14) continue;
    if (!child.parentIds) continue;

    const [p1, p2] = child.parentIds;
    const lostParentThisMonth = deadIdSet.has(p1) || deadIdSet.has(p2);
    if (!lostParentThisMonth) continue;

    // Check if either parent is still living
    const p1Alive = livingById.has(p1);
    const p2Alive = livingById.has(p2);
    if (p1Alive || p2Alive) continue;

    // Both parents are now dead/absent -> search for guardian household
    // Priority 1: living adult sibling (18+) sharing a parent with child
    const adultSiblings = livingAdults.filter(
      (a) => a.id !== child.id && shareAnyParent(a.parentIds, child.parentIds)
    );
    let guardian = pickBestGuardian(adultSiblings, state.cubes);

    // Priority 2: living parent-recorded relative (grandparent, aunt/uncle, or adult in same household)
    if (!guardian) {
      const parentGrandparentIds = new Set<number>();
      for (const pid of child.parentIds) {
        const preParent = preDeathById.get(pid);
        if (preParent?.parentIds) {
          parentGrandparentIds.add(preParent.parentIds[0]);
          parentGrandparentIds.add(preParent.parentIds[1]);
        }
        const deadParent = eternalById.get(pid);
        if (deadParent?.parentIds) {
          for (const gp of deadParent.parentIds) {
            parentGrandparentIds.add(gp);
          }
        }
      }

      const gpList = [...parentGrandparentIds];
      const relatives = livingAdults.filter((a) => {
        if (a.id === child.id) return false;
        if (parentGrandparentIds.has(a.id)) return true; // living grandparent
        if (gpList.length > 0 && shareAnyParent(a.parentIds, gpList)) return true; // aunt/uncle
        if (a.householdId === child.householdId) return true; // adult already in child's household
        return false;
      });
      guardian = pickBestGuardian(relatives, state.cubes);
    }

    if (guardian) {
      child.householdId = guardian.householdId;
      // V3.716: the orphan inherits the guardian's standing
      // shelter — house or hotel lodging — not a stale home id.
      const shelter = guardianShelter(guardian, state.cubes);
      child.homeCubeId = shelter.homeCubeId;
      child.hotelCubeId = shelter.hotelCubeId;
      child.housingRequestMonth = null;
    } else {
      // Child stays in their house — never evicted, never removed; flag household in registry fax
      const names = orphanedHouseholds.get(child.householdId) ?? [];
      names.push(child.name);
      orphanedHouseholds.set(child.householdId, names);
    }
  }

  // Element 3 Notices: registry death summary fax + any orphan household faxes
  const newFaxes: OfficeFax[] = [];
  newFaxes.push({
    id: `fax-death-${totalMonths}`,
    month: totalMonths,
    office: 'registry',
    textAr: formatDeathsNoticeAr(newDeaths),
    status: 'unread',
  });

  for (const [hhId, childNames] of orphanedHouseholds.entries()) {
    newFaxes.push({
      id: `fax-orphan-${totalMonths}-${hhId}`,
      month: totalMonths,
      office: 'registry',
      textAr: orphanFaxTextAr(childNames, hhId),
      status: 'unread',
    });
  }

  // V3.243 population invariant: the count after deaths IS the
  // living list. Deriving it from state.population preserved any
  // difference that entered with the state (population one more
  // than the citizens stayed one more after a death).
  const nextPopulation = livingCitizens.length;
  const combinedEternal = [...existingRecord, ...newDeaths];
  const nextEternalRecord =
    combinedEternal.length > MAX_ETERNAL_RECORD_ENTRIES
      ? combinedEternal.slice(combinedEternal.length - MAX_ETERNAL_RECORD_ENTRIES)
      : combinedEternal;

  return {
    state: {
      ...state,
      gold: goldSlice.gold,
      citizens: livingCitizens,
      citizenWealth: sumCitizenWealth(livingCitizens),
      population: nextPopulation,
      palaceOfPeople: goldSlice.palaceOfPeople,
      peoplesBank: goldSlice.peoplesBank,
      ledger: goldSlice.ledger,
      policeRecords: newPoliceRecords,
      officeFaxes: [...state.officeFaxes, ...newFaxes],
      eternalRecord: nextEternalRecord,
      lastDeathMonth: totalMonths,
    },
    deaths: newDeaths,
    bereavedSpouseIds: [...bereavedSpouseSet],
    newFaxes,
  };
}

// =============================================================================
// Element 5 — Pure display helpers for السجل الأبدي, Citizen Registry & AwayReport
// =============================================================================

export const MAX_ETERNAL_DISPLAY_ROWS = 50;
export const ETERNAL_RECORD_EMPTY_AR = 'لا وفيات مسجلة بعد — رعاياك أحياء يرزقون';

/**
 * Formats a game month honestly, handling negative founding birthMonths.
 */
export function formatGameMonthAr(month: number): string {
  const safe = Number.isFinite(month) ? Math.trunc(month) : 0;
  if (safe < 0) {
    return `قبل التأسيس (${monthsCountAr(Math.abs(safe))})`;
  }
  return `شهر ${safe + 1}`; // V3.2380 coordinate -> player label
}

/**
 * Returns the most recent Eternal Record entries (most recent first), capped at `cap` (default 50).
 */
export function getVisibleEternalRecord(
  eternalRecord: readonly DeceasedRecord[],
  cap: number = MAX_ETERNAL_DISPLAY_ROWS
): DeceasedRecord[] {
  if (!Array.isArray(eternalRecord) || eternalRecord.length === 0) return [];
  const safeCap = Math.max(0, Math.floor(cap));
  if (safeCap === 0) return [];
  return eternalRecord.slice(-safeCap).reverse();
}

/**
 * Plain Arabic estate custody line for records with estateAmount > 0.
 */
export function formatEstateHeldLineAr(
  estateAmount: number,
  estateSilver?: number
): string | null {
  const gold = Number.isFinite(estateAmount)
    ? Math.max(0, Math.floor(estateAmount))
    : 0;
  const silver =
    typeof estateSilver === 'number' && Number.isFinite(estateSilver)
      ? Math.min(99.5, Math.max(0, Math.round(estateSilver * 2) / 2))
      : 0;
  if (gold <= 0 && silver <= 0) return null;
  return `تركة محفوظة لدى قصر الشعب: ${formatSilverAr(gold * 100 + silver)}`;
}

/**
 * Resolves deceased parents and deceased former spouse for a living citizen
 * directly from the Eternal Record so the Citizen Registry shows "متوفى" honestly.
 */
export function resolveDeceasedFamilyForCitizen(
  citizen: Citizen,
  eternalById: ReadonlyMap<number, DeceasedRecord>,
  eternalRecord: readonly DeceasedRecord[]
): {
  deceasedParents: DeceasedRecord[];
  deceasedSpouse: DeceasedRecord | null;
} {
  const deceasedParents: DeceasedRecord[] = [];
  if (citizen.parentIds) {
    const seen = new Set<number>();
    for (let i = 0; i < citizen.parentIds.length; i++) {
      const pid = citizen.parentIds[i];
      // V3.764: a self parent link is no parent (V3.753 law) —
      // never his own deceased parent in the registry.
      if (pid === citizen.id || seen.has(pid)) continue;
      const rec = eternalById.get(pid);
      if (rec) {
        seen.add(pid);
        deceasedParents.push(rec);
      }
    }
  }

  let deceasedSpouse: DeceasedRecord | null = null;
  // V3.764: a self spouseId is no marriage (V3.753 law) — it
  // must not hide his real deceased former spouse, and his own
  // eternal record is never that spouse.
  if (citizen.spouseId === null || citizen.spouseId === citizen.id) {
    for (let i = eternalRecord.length - 1; i >= 0; i--) {
      const rec = eternalRecord[i];
      if (rec.citizenId !== citizen.id && rec.spouseId === citizen.id) {
        deceasedSpouse = rec;
        break;
      }
    }
  }

  return { deceasedParents, deceasedSpouse };
}

/**
 * Somber, dignified Arabic summary for deaths during an away period,
 * naming up to 5 citizens. V3.824: title, each name and the extras
 * count are separate visual lines — joining five two-word names in
 * one line passed احمد's under-12-words law (2026-12-17).
 */
export function formatAwayDeathsLinesAr(
  deaths: readonly DeceasedRecord[]
): string[] {
  const count = deaths.length;
  if (count === 0) return [];
  const shown = deaths.slice(0, 5).map((d) => d.name);
  const extra = count - shown.length;
  return [
    count === 1 ? 'تُوفي أثناء غيابك:' : `تُوفي أثناء غيابك ${citizensCountAr(count)}:`,
    ...shown,
    ...(extra > 0 ? [`و${othersCountAr(extra)} في السجل`] : []),
  ];
}

export function formatAwayDeathsLineAr(deaths: readonly DeceasedRecord[]): string {
  return formatAwayDeathsLinesAr(deaths).join('\n');
}

// ─── First-session fix S3: the departure record ─────────────────────────
// Emigrants are NOT dead. eternalRecord is load-bearing for faraid —
// kinship derivation and estate sanitization treat every entry as a
// death — so a departed citizen written there would corrupt
// inheritance and lie in the palace UI. Departures get their own
// permanent record with the same discipline: dedupe by citizenId,
// oldest-first trim at the same 1000-entry cap, entry-by-entry
// sanitization on hydrate.

export const MAX_DEPARTURE_RECORD_ENTRIES = MAX_ETERNAL_RECORD_ENTRIES;

export const DEPARTURE_REASON_LABELS_AR: Record<DepartureReason, string> = {
  conditions: 'غادر لسوء الأحوال',
  visa: 'غادر بتأشيرة',
  defection: 'انشق بعد تحذيرات متدرجة',
};

const VALID_DEPARTURE_REASONS: ReadonlySet<string> =
  new Set<DepartureReason>(['conditions', 'visa', 'defection']);

/**
 * Freezes a departing citizen into his permanent record. MUST be built
 * from the pre-removal citizen list — after removal the living object
 * (and his children's parent links) are gone.
 */
export function buildDepartureRecord(
  citizen: Citizen,
  allCitizens: readonly Citizen[],
  totalMonths: number,
  reason: DepartureReason
): DepartureRecord {
  const childrenCount = allCitizens.reduce(
    (n, c) =>
      n + (c.parentIds && c.parentIds.includes(citizen.id) ? 1 : 0),
    0
  );
  return {
    citizenId: citizen.id,
    name: citizen.name,
    gender: citizen.gender,
    birthMonth: citizen.birthMonth,
    departureMonth: totalMonths,
    ageAtDeparture: Math.max(0, ageYears(citizen, totalMonths)),
    reason,
    lastJobThemeId: citizen.jobThemeId ?? null,
    homeCubeId: citizen.homeCubeId ?? null,
    spouseId: citizen.spouseId ?? null,
    parentIds: citizen.parentIds
      ? [citizen.parentIds[0], citizen.parentIds[1]]
      : [],
    childrenCount,
    wasMarried:
      citizen.spouseId !== null ||
      (typeof citizen.marriedMonth === 'number' &&
        Number.isFinite(citizen.marriedMonth)),
    // V3.350: his origin snapshot travels into the departure record.
    origin: sanitizeCitizenOrigin(citizen.origin, {
      maxMonth: totalMonths,
      expectedBirthMonth: citizen.birthMonth,
      arrivedDay: citizen.arrivedDay ?? null,
    }),
  };
}

/**
 * Appends new departure records with the eternal record's discipline:
 * a citizenId already recorded is never recorded twice, and the book
 * trims oldest-first beyond the cap.
 */
export function appendDepartureRecords(
  existing: readonly DepartureRecord[],
  additions: readonly DepartureRecord[]
): DepartureRecord[] {
  if (additions.length === 0) return [...existing];
  const seen = new Set(existing.map((r) => r.citizenId));
  const merged = [...existing];
  for (const rec of additions) {
    if (seen.has(rec.citizenId)) continue;
    seen.add(rec.citizenId);
    merged.push(rec);
  }
  return merged.slice(-MAX_DEPARTURE_RECORD_ENTRIES);
}

/**
 * Entry-by-entry sanitizer for departureRecord on hydrate — the same
 * discipline as sanitizeEternalRecordOnHydrate: malformed shapes,
 * negative ages, unknown reasons and duplicate citizenIds are rejected,
 * and the book trims oldest-first beyond the cap.
 */
export function sanitizeDepartureRecordOnHydrate(
  raw: unknown
): DepartureRecord[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];

  const seenCitizenIds = new Set<number>();
  const clean: DepartureRecord[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;

    if (
      typeof rec.citizenId !== 'number' ||
      !Number.isFinite(rec.citizenId) ||
      Math.trunc(rec.citizenId) < 1
    ) {
      continue;
    }
    const citizenId = Math.trunc(rec.citizenId);
    if (seenCitizenIds.has(citizenId)) continue;

    if (typeof rec.name !== 'string' || rec.name.trim().length === 0) {
      continue;
    }
    if (rec.gender !== 'm' && rec.gender !== 'f') continue;
    if (
      typeof rec.birthMonth !== 'number' ||
      !Number.isFinite(rec.birthMonth)
    ) {
      continue;
    }
    if (
      typeof rec.departureMonth !== 'number' ||
      !Number.isFinite(rec.departureMonth) ||
      Math.trunc(rec.departureMonth) < 0
    ) {
      continue;
    }
    if (
      typeof rec.ageAtDeparture !== 'number' ||
      !Number.isFinite(rec.ageAtDeparture) ||
      rec.ageAtDeparture < 0
    ) {
      continue;
    }
    if (
      typeof rec.reason !== 'string' ||
      !VALID_DEPARTURE_REASONS.has(rec.reason)
    ) {
      continue;
    }

    seenCitizenIds.add(citizenId);
    clean.push({
      citizenId,
      name: rec.name.trim(),
      gender: rec.gender,
      birthMonth: Math.trunc(rec.birthMonth),
      departureMonth: Math.trunc(rec.departureMonth),
      ageAtDeparture: Math.trunc(rec.ageAtDeparture),
      reason: rec.reason as DepartureReason,
      lastJobThemeId:
        typeof rec.lastJobThemeId === 'string' &&
        rec.lastJobThemeId.trim().length > 0
          ? rec.lastJobThemeId.trim()
          : null,
      homeCubeId:
        typeof rec.homeCubeId === 'number' &&
        Number.isFinite(rec.homeCubeId) &&
        Math.trunc(rec.homeCubeId) >= 0
          ? Math.trunc(rec.homeCubeId)
          : null,
      spouseId:
        typeof rec.spouseId === 'number' &&
        Number.isFinite(rec.spouseId) &&
        Math.trunc(rec.spouseId) >= 1
          ? Math.trunc(rec.spouseId)
          : null,
      parentIds: Array.isArray(rec.parentIds)
        ? rec.parentIds
            .filter(
              (p): p is number =>
                typeof p === 'number' && Number.isFinite(p) && p >= 1
            )
            .map((p) => Math.trunc(p))
            .slice(0, 2)
        : [],
      childrenCount:
        typeof rec.childrenCount === 'number' &&
        Number.isFinite(rec.childrenCount) &&
        rec.childrenCount >= 0
          ? Math.trunc(rec.childrenCount)
          : 0,
      wasMarried: rec.wasMarried === true,
      ...(rec.origin !== undefined
        ? {
            origin: sanitizeCitizenOrigin(rec.origin, {
              expectedBirthMonth: Math.trunc(rec.birthMonth),
            }),
          }
        : {}),
    });
  }

  return clean.slice(-MAX_DEPARTURE_RECORD_ENTRIES);
}

/**
 * Returns the most recent departure entries (most recent first),
 * capped like the eternal record's visible view.
 */
export function getVisibleDepartureRecord(
  departureRecord: readonly DepartureRecord[],
  cap: number = MAX_ETERNAL_DISPLAY_ROWS
): DepartureRecord[] {
  if (!Array.isArray(departureRecord) || departureRecord.length === 0) {
    return [];
  }
  const safeCap = Math.max(0, Math.floor(cap));
  if (safeCap === 0) return [];
  return departureRecord.slice(-safeCap).reverse();
}

/**
 * First-session fix S3b: the away report names who emigrated, with the
 * why-band each record carries — the same honesty standard as
 * formatAwayDeathsLineAr. Names up to 5 citizens.
 */
export function formatAwayEmigrationsLinesAr(
  departures: readonly DepartureRecord[]
): string[] {
  const count = departures.length;
  if (count === 0) return [];
  const shown = departures
    .slice(0, 5)
    .map((d) => `${d.name} (${DEPARTURE_REASON_LABELS_AR[d.reason]})`);
  const extra = count - shown.length;
  return [
    count === 1
      ? 'غادر المملكة أثناء غيابك:'
      : `غادر المملكة أثناء غيابك ${citizensCountAr(count)}:`,
    ...shown,
    ...(extra > 0 ? [`و${othersCountAr(extra)} في السجل`] : []),
  ];
}

export function formatAwayEmigrationsLineAr(
  departures: readonly DepartureRecord[]
): string {
  return formatAwayEmigrationsLinesAr(departures).join('\n');
}

