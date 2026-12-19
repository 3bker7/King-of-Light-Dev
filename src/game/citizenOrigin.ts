// V3.350 (احمد, 2026-12-16): citizen mother nationality / origin.
// «وكمان جنسيه الام اسم دولته واسم ملك دولته واحداثيتات مملكته الام
// او من مواليد مملكه بتاعتنا» + «الاصل غير معروف هنكتب من الامبراطورية».
//
// One sanitizer, one player view, one registry count — every surface
// reads the same recorded snapshot. Origin is written ONLY by the real
// path that brought the citizen here (birth event, visa arrival);
// founders, legacy saves and local arrivals with no documented source
// are empire_unknown and shown as «من الإمبراطورية» with no invented
// country, king or coordinates.
import type { Citizen, CitizenOrigin } from './types';

/** World kingdom coordinates are bounded by the published world rules. */
export const ORIGIN_COORD_LIMIT = 1000;
export const ORIGIN_NAME_MAX = 60;
export const ORIGIN_UID_MAX = 128;

export const EMPIRE_ORIGIN: CitizenOrigin = { kind: 'empire_unknown' };

function cleanOriginName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, ORIGIN_NAME_MAX);
  return cleaned.length > 0 ? cleaned : null;
}

function cleanCoord(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  if (!Number.isInteger(raw)) return null;
  if (raw < -ORIGIN_COORD_LIMIT || raw > ORIGIN_COORD_LIMIT) return null;
  return raw;
}

/**
 * Whitelist-clean an origin from a save or a visa snapshot. Anything
 * malformed or forged collapses to empire_unknown — never to a
 * clamped/invented country, and never to born_here. A documented
 * origin must carry ALL of country, king and in-bounds integer
 * coordinates or it is not documented at all.
 */
export function sanitizeCitizenOrigin(
  raw: unknown,
  opts?: {
    maxMonth?: number;
    maxDay?: number;
    /** V3.1052: the citizen/record's own birth month — a born_here
     *  claim at any other month is forged, not a birth here. */
    expectedBirthMonth?: number;
    /** V3.1052: a recorded arrival day contradicts born_here. */
    arrivedDay?: number | null;
  }
): CitizenOrigin {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...EMPIRE_ORIGIN };
  }
  const r = raw as Record<string, unknown>;
  if (r.kind === 'born_here') {
    // V3.1052 born_here gate: only the real birth event writes this,
    // at the citizen's own integer birth month, never in the future,
    // and never beside an arrival day. Anything else is forged and
    // collapses to empire — a future/mismatched month is rejected,
    // never clamped into a plausible record (no retroactive rewrite).
    const bm = r.birthMonth;
    if (
      typeof bm !== 'number' ||
      !Number.isInteger(bm) ||
      bm < 0 ||
      (typeof opts?.maxMonth === 'number' &&
        Number.isFinite(opts.maxMonth) &&
        bm > Math.max(0, Math.trunc(opts.maxMonth))) ||
      (typeof opts?.expectedBirthMonth === 'number' &&
        Number.isFinite(opts.expectedBirthMonth) &&
        bm !== Math.trunc(opts.expectedBirthMonth)) ||
      (typeof opts?.arrivedDay === 'number' &&
        Number.isFinite(opts.arrivedDay) &&
        opts.arrivedDay >= 1)
    ) {
      return { ...EMPIRE_ORIGIN };
    }
    return { kind: 'born_here', birthMonth: bm };
  }
  if (r.kind === 'documented') {
    const countryNameAr = cleanOriginName(r.countryNameAr);
    const kingNameAr = cleanOriginName(r.kingNameAr);
    const wx = cleanCoord(r.wx);
    const wy = cleanCoord(r.wy);
    if (!countryNameAr || !kingNameAr || wx === null || wy === null) {
      return { ...EMPIRE_ORIGIN };
    }
    const uid =
      typeof r.kingdomUid === 'string'
        ? r.kingdomUid.replace(/[\u0000-\u001F\u007F<>\s]/g, '').slice(0, ORIGIN_UID_MAX)
        : '';
    let enteredDay: number | null = null;
    if (
      typeof r.enteredDay === 'number' &&
      Number.isFinite(r.enteredDay) &&
      r.enteredDay >= 1
    ) {
      enteredDay = Math.floor(r.enteredDay);
      if (
        typeof opts?.maxDay === 'number' &&
        Number.isFinite(opts.maxDay) &&
        enteredDay > Math.max(1, Math.floor(opts.maxDay))
      ) {
        enteredDay = null;
      }
    }
    return {
      kind: 'documented',
      countryNameAr,
      kingNameAr,
      wx,
      wy,
      ...(uid.length > 0 ? { kingdomUid: uid } : {}),
      enteredDay,
      entryMethod: 'visa',
    };
  }
  return { ...EMPIRE_ORIGIN };
}

/** The origin a citizen actually carries; absent = empire_unknown.
 *  V3.1052: cross-checked against his own birth month and arrival
 *  day, so a forged born_here never reaches any face or count. */
export function citizenOriginOf(
  citizen: Pick<Citizen, 'origin' | 'birthMonth' | 'arrivedDay'>
): CitizenOrigin {
  return sanitizeCitizenOrigin(citizen.origin, {
    expectedBirthMonth: citizen.birthMonth,
    arrivedDay: citizen.arrivedDay ?? null,
  });
}

export interface CitizenOriginView {
  kind: CitizenOrigin['kind'];
  titleAr: string;
  linesAr: string[];
}

/** Player wording for the citizen card — short, no technical terms. */
export function citizenOriginView(
  citizen: Pick<Citizen, 'origin' | 'birthMonth' | 'arrivedDay'>
): CitizenOriginView {
  const origin = citizenOriginOf(citizen);
  if (origin.kind === 'born_here') {
    return {
      kind: origin.kind,
      titleAr: 'الأصل والجنسية',
      linesAr: ['من مواليد مملكتنا.'],
    };
  }
  if (origin.kind === 'documented') {
    const linesAr = [
      `جنسيته الأم: ${origin.countryNameAr}.`,
      `ملك دولته وقت وصوله: ${origin.kingNameAr}.`,
      `إحداثيات مملكته الأم: ${origin.wx}، ${origin.wy}.`,
    ];
    if (origin.enteredDay != null) {
      linesAr.push(`دخل مملكتنا في اليوم ${origin.enteredDay} بتأشيرة.`);
    }
    return { kind: origin.kind, titleAr: 'الأصل والجنسية', linesAr };
  }
  return {
    kind: origin.kind,
    titleAr: 'الأصل والجنسية',
    linesAr: [
      'من الإمبراطورية.',
      'أصله الأول مش مسجل عندنا، فمش هننسب له\nدولة ولا ملك من عندنا.',
    ],
  };
}

/**
 * V3.455: one short origin line for frozen records (eternal /
 * departure). The snapshot was stored since V3.350 but the registry
 * face never showed it. Absent/forged collapses through the same
 * sanitizer to «من الإمبراطورية» — never invented.
 */
export function recordedOriginLineAr(
  origin?: unknown,
  birthMonth?: number
): string {
  const clean = sanitizeCitizenOrigin(origin, {
    expectedBirthMonth: birthMonth,
  });
  if (clean.kind === 'born_here') return 'أصله: من مواليد مملكتنا';
  if (clean.kind === 'documented') {
    return `أصله: ${clean.countryNameAr} · ملكها ${clean.kingNameAr} · ${clean.wx}، ${clean.wy}`;
  }
  return 'أصله: من الإمبراطورية';
}

export interface CitizenOriginCounts {
  bornHere: number;
  documented: number;
  empire: number;
  /** bornHere + documented + empire — always === citizens.length. */
  total: number;
}

/** Registry origin statistics; every living citizen counted once. */
export function citizenOriginCounts(
  citizens: ReadonlyArray<
    Pick<Citizen, 'origin' | 'birthMonth' | 'arrivedDay'>
  >
): CitizenOriginCounts {
  let bornHere = 0;
  let documented = 0;
  let empire = 0;
  for (const c of citizens) {
    const kind = citizenOriginOf(c).kind;
    if (kind === 'born_here') bornHere += 1;
    else if (kind === 'documented') documented += 1;
    else empire += 1;
  }
  return { bornHere, documented, empire, total: bornHere + documented + empire };
}
