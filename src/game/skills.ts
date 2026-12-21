import { THEMES } from './constants';
import { STRINGS } from './strings';
import { workingCitizenIds } from './workerCounts';
import type { Citizen, Cube, ThemeId } from './types';

/**
 * Mega-audit Tier 6 (F1) — SKILLS, the character spine's first vertebra.
 *
 * The audit's measurement (§C.1): "a citizen's first day and his 500th
 * day at the mill produce at identical rates" — experience multiplied
 * nothing, because no per-citizen skill existed anywhere in the code.
 * The job-tools reference already defines productivity as
 * skill × tool quality; this module builds the missing SKILL half
 * (tool quality arrives with the tools system itself).
 *
 * Truth rules:
 * - Skill is EARNED, never assigned: the stored value is PRACTICE
 *   MONTHS per profession theme (Citizen.skills). A month in which the
 *   citizen actually worked a job of that theme adds exactly one month
 *   of practice (growSkillsForMonth, run by the monthly processor
 *   after final labor matching — crown and private jobs alike — but
 *   gated on jobSinceMonth so a boundary hire earns nothing for the
 *   month that ended before he was seated, V3.283).
 * - The LEVEL is derived, never stored: 4 points per practice month,
 *   capped at 100 — a master of his trade after ~25 months (two game
 *   years) of real work in it. Changing jobs starts the new trade at
 *   zero; the old trade's practice is kept (a man does not forget).
 * - The PACE factor is bounded [1, 1.5]: a master crew produces half
 *   again as much as a novice crew, and a citizen with zero practice
 *   contributes EXACTLY 1 — so a fresh kingdom's pace (and the
 *   satisfaction anchor of 85) is bit-for-bit the pre-F1 pace.
 * - Hydrate is a whitelist: unknown themes are dropped, practice is
 *   floored and capped, so a forged save can mint neither a master
 *   nor an overflow.
 */

export const SKILL_LEVEL_PER_MONTH = 4;
export const SKILL_LEVEL_MAX = 100;
/** Pace at master level: 1 + 0.5 = 1.5x a novice's. */
export const SKILL_MAX_PACE_BONUS = 0.5;
/** Sanitize cap on stored practice (100 game years in one trade). */
export const SKILL_PRACTICE_CAP_MONTHS = 1200;

export function practiceMonthsFor(
  citizen: Citizen,
  themeId: ThemeId | null | undefined
): number {
  if (!themeId || !citizen.skills) return 0;
  const raw = citizen.skills[themeId];
  return typeof raw === 'number' && Number.isFinite(raw) && raw > 0
    ? Math.floor(raw)
    : 0;
}

/** Derived skill level 0..100 for one profession. */
export function skillLevelForPractice(practiceMonths: number): number {
  const months = Math.max(0, Math.floor(practiceMonths));
  return Math.min(SKILL_LEVEL_MAX, months * SKILL_LEVEL_PER_MONTH);
}

export function skillLevelFor(
  citizen: Citizen,
  themeId: ThemeId | null | undefined
): number {
  return skillLevelForPractice(practiceMonthsFor(citizen, themeId));
}

/** One worker's pace multiplier in a theme: exactly 1 with no practice. */
export function skillFactorForCitizen(
  citizen: Citizen,
  themeId: ThemeId | null | undefined
): number {
  const level = skillLevelFor(citizen, themeId);
  return 1 + (level / SKILL_LEVEL_MAX) * SKILL_MAX_PACE_BONUS;
}

/**
 * Mean skill factor over a slot's crew for the slot's own theme.
 * Empty crew or no theme => exactly 1 (legacy pace preserved).
 */
export function skillFactorForWorkers(
  workers: readonly Citizen[],
  themeId: ThemeId | null | undefined
): number {
  if (workers.length === 0 || !themeId) return 1;
  // V3.632: a record whose theme no longer matches the slot is not
  // crew — his practice in another trade bends no pace here.
  const crew = workers.filter((w) => w.jobThemeId === themeId);
  if (crew.length === 0) return 1;
  let sum = 0;
  for (const w of crew) sum += skillFactorForCitizen(w, themeId);
  return sum / crew.length;
}

/**
 * V3.1898 — plain player line for the crew pace factor: the gain
 * named as a percent, never a raw decimal multiplier («×1.23»).
 * No practice says so in words; a gain too small to round to 1٪
 * is «قليلًا», never a false «0٪». Display only.
 */
export function crewSkillLineAr(factor: number): string {
  if (!Number.isFinite(factor) || factor <= 1) {
    return 'الطاقم بلا ممارسة: لا تسريع للإنتاج بعد.';
  }
  const pct = Math.round((factor - 1) * 100);
  if (pct <= 0) return 'مهارة الطاقم تسرّع الإنتاج قليلًا بالممارسة.';
  return `مهارة الطاقم تسرّع الإنتاج ${pct}٪ بالممارسة.`;
}

/**
 * One month of practice for every citizen who actually WORKED the
 * month that just ended. V3.283: ending the monthly processor with
 * a job is not proof of work — crown/private matching inside that
 * same processor seats boundary hires and stamps them
 * jobSinceMonth = nextTotalMonths, and they used to earn a full
 * practice month they never worked. The processor therefore passes
 * monthJustEnded, and practice is granted only when the current job
 * started in or before that month. A boundary hire earns his first
 * month after working it. Citizens with no recorded start
 * (null/undefined — pre-record saves) keep earning: their start is
 * unknown, not forged, and every new hire is stamped. Omitting
 * monthJustEnded keeps the legacy end-of-month rule for callers
 * outside the monthly boundary. Pure: only citizens whose practice
 * grows are cloned.
 */
export function growSkillsForMonth(
  citizens: Citizen[],
  monthJustEnded?: number,
  cubes?: readonly Cube[]
): Citizen[] {
  // V3.660: practice is earned by a REGISTERED seat in a standing
  // workplace (workingCitizenIds, V3.611) — a degraded stopped
  // workplace (V3.609), a demolished/repurposed one, or a phantom
  // record (phantom employer, crown claim on a private cube,
  // private second slot, owner as his own employee, owner's
  // spouse, dead employer, teen holder) is not a month worked.
  // Age is judged at the month boundary just crossed
  // (monthJustEnded + 1); omitting cubes keeps the legacy rule.
  const working = cubes
    ? workingCitizenIds(
        cubes,
        citizens,
        monthJustEnded !== undefined ? monthJustEnded + 1 : undefined
      )
    : null;
  return citizens.map((c) => {
    const themeId = c.jobThemeId;
    if (!themeId || c.jobCubeId === null) return c;
    if (working && !working.has(c.id)) return c;
    if (
      monthJustEnded !== undefined &&
      typeof c.jobSinceMonth === 'number' &&
      Number.isFinite(c.jobSinceMonth) &&
      c.jobSinceMonth > monthJustEnded
    ) {
      return c;
    }
    const prev = practiceMonthsFor(c, themeId);
    if (prev >= SKILL_PRACTICE_CAP_MONTHS) return c;
    return {
      ...c,
      skills: { ...(c.skills ?? {}), [themeId]: prev + 1 },
    };
  });
}

/**
 * Hydrate whitelist for Citizen.skills: only real profession themes
 * survive, practice is a floored integer in [1, CAP] (zero/negative
 * entries are dropped — absence already means zero).
 */
export function sanitizeSkillsOnHydrate(
  raw: unknown
): Partial<Record<ThemeId, number>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Partial<Record<ThemeId, number>> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!(key in THEMES)) continue;
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    const months = Math.floor(value);
    if (months <= 0) continue;
    out[key as ThemeId] = Math.min(SKILL_PRACTICE_CAP_MONTHS, months);
  }
  return out;
}

export interface CitizenSkillLine {
  themeId: ThemeId;
  themeAr: string;
  level: number;
  practiceMonths: number;
}

/** CitizenCard view: the citizen's practiced trades, best first. */
export function formatCitizenCardSkills(citizen: Citizen): CitizenSkillLine[] {
  if (!citizen.skills) return [];
  const lines: CitizenSkillLine[] = [];
  for (const [themeId, months] of Object.entries(citizen.skills)) {
    const practice = typeof months === 'number' ? Math.floor(months) : 0;
    if (practice <= 0 || !(themeId in THEMES)) continue;
    const id = themeId as ThemeId;
    lines.push({
      themeId: id,
      themeAr: STRINGS.themes[id]?.name ?? id,
      level: skillLevelForPractice(practice),
      practiceMonths: practice,
    });
  }
  lines.sort((a, b) => b.level - a.level || b.practiceMonths - a.practiceMonths);
  return lines;
}
