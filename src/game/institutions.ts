import { ageYears } from './citizens';
import { hasThemeBuilt } from './people';
import type { Citizen, Cube } from './types';
import { needEffectPoints } from './humanNeeds';
import { workingCitizenIds } from './workerCounts';
import { computeStaffing, makeSlotKey } from './production';

export const INSTITUTION_STAT_CAP = 90;
export const ELDER_PHYSICAL_FLOOR = 10;

// Element 6.3: Monthly institution modifiers checked LIVE against owned cubes at processing time.
// Demolishing a school or clinic stops its modifier immediately the same month.
export function applyMonthlyInstitutions(
  citizens: Citizen[],
  cubes: Cube[],
  totalMonths: number
): Citizen[] {
  // V3.1310: a school with no teacher teaches nobody — staffed
  // slot required, same law as clinic/shop.
  const staffing = computeStaffing(cubes, citizens.length, citizens);
  const schoolExists = cubes.some(
    (cube) =>
      cube.owner === 'player' &&
      !cube.degraded &&
      ((cube.themeId === 'school' &&
        staffing.staffedSlots.has(makeSlotKey(cube.id, 0))) ||
        (cube.secondThemeId === 'school' &&
          staffing.staffedSlots.has(makeSlotKey(cube.id, 1))))
  );
  // V3.17: only a built, operating (non-degraded) clinic helps anyone.
  const clinicExists = cubes.some(
    (cube) =>
      cube.owner === 'player' &&
      !cube.degraded &&
      (cube.themeId === 'clinic' || cube.secondThemeId === 'clinic')
  );

  // V3.624: work-linked need effects read standing workplaces
  // only — a degraded stopped building pays no wage and its
  // worker walks to no shift, so protein/work-energy/tools earn
  // him no work ability and mobility reads him jobless.
  const workingIds = workingCitizenIds(cubes, citizens, totalMonths);

  return citizens.map((c) => {
    const age = ageYears(c, totalMonths);
    const attrs = { ...c.attrs };

    // School: citizens aged 6-13 gain +2 intelligence, +1 professional (capped at 90 without lowering natural prodigies)
    if (schoolExists && age >= 6 && age <= 13) {
      if (attrs.intelligence < INSTITUTION_STAT_CAP) {
        attrs.intelligence = Math.min(
          INSTITUTION_STAT_CAP,
          attrs.intelligence + 2
        );
      }
      if (attrs.professional < INSTITUTION_STAT_CAP) {
        attrs.professional = Math.min(
          INSTITUTION_STAT_CAP,
          attrs.professional + 1
        );
      }
    }

    // Clinic: every citizen gains +1 health (capped at 90 without lowering natural >90)
    if (clinicExists && attrs.health < INSTITUTION_STAT_CAP) {
      attrs.health = Math.min(INSTITUTION_STAT_CAP, attrs.health + 1);
    }

    // V3.148 distinct bought-need effects (limited, capped 90,
    // recent real purchase only): dates->work energy, protein+activity->muscles,
    // tea->bounded alertness in learning/work, wool clothing->social, coal/brick/glass->health,
    // steel/gears->production skill, rubber->mobility. One stored
    // effect per citizen, +1 at most — culture/social/education/
    // production move together without a stat fountain.
    const eff = (kind: Parameters<typeof needEffectPoints>[2]) =>
      needEffectPoints(c, totalMonths, kind) >= 3;
    const bump = (key: keyof typeof attrs) => {
      if (attrs[key] < INSTITUTION_STAT_CAP) attrs[key] = Math.min(INSTITUTION_STAT_CAP, attrs[key] + 1);
    };
    if (eff('protein_muscles') && age < 60 && workingIds.has(c.id)) bump('physical');
    if (eff('work_energy') && workingIds.has(c.id)) bump('professional');
    if (eff('mobility')) bump(workingIds.has(c.id) ? 'professional' : 'physical');
    if (eff('social_marriage')) bump('social');
    if (eff('alertness_learning')) {
      if (schoolExists && age >= 6 && age <= 13) bump('intelligence');
      else if (age >= 14) bump('professional');
    }
    if (eff('warmth') || eff('housing_health') || eff('housing_light')) bump('health');
    if ((eff('production_tools') || eff('production_machine')) && workingIds.has(c.id)) bump('professional');

    // Aging: citizens aged 60+ lose 1 physical per month (floor 10)
    if (age >= 60 && attrs.physical > ELDER_PHYSICAL_FLOOR) {
      attrs.physical = Math.max(ELDER_PHYSICAL_FLOOR, attrs.physical - 1);
    }

    return {
      ...c,
      attrs,
      parentIds: c.parentIds
        ? ([c.parentIds[0], c.parentIds[1]] as [number, number])
        : null,
    };
  });
}
