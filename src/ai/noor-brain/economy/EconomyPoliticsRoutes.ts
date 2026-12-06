/**
 * Two routes to a crisis, kept as two different stories.
 *
 * The magnates' crisis: the great houses are disloyal and move against the crown. As first built this also required them
 * to hold more than 45% of the ground, which was measured to sit pinned on its own threshold in every kingdom for a
 * thousand years (elite power 0.422-0.482 against 0.45), so the gate decided nothing and the crisis never came. The gate
 * is gone; disloyalty alone, held three years, is the route.
 *
 * The townsmen's crisis: the merchants and towns, who carry the kingdom's voice in a fifth to a third of its years,
 * refuse the crown. A different grievance, a different answer, a different story.
 *
 * Both are measured before anything is wired: see docs/NOOR-BRAIN-POLITICS-MEASURED.txt.
 */
import type { PoliticsYear } from './EconomyPolitics';

export type CrisisRoute = 'magnates' | 'townsmen';

export interface RouteStreaks {
  magnates: number; townsmen: number;
  /** a route that has just been settled stays quiet until its grievance has actually cleared for a year */
  barredMagnates?: boolean; barredTownsmen?: boolean;
  /** the crown's favouritism last year, so a step up can be seen */
  lastFavouritism?: number;
  /** the magnates' loyalty in the year the favourite was raised */
  eliteAtStep?: number;
  /** the last year in which a favourite raised this year still counts */
  armedUntil?: number;
  /** years the grievance has been absent since a settlement, per route */
  clearMagnates?: number; clearTownsmen?: number;
}

export const newRouteStreaks = (): RouteStreaks => ({ magnates: 0, townsmen: 0, barredMagnates: false, barredTownsmen: false, lastFavouritism: 0, eliteAtStep: 0, armedUntil: 0 });

/** A favourite raised above the great houses: a step of this much favouritism in one year. */
export const FAVOUR_STEP = 0.20;
/** How far their loyalty has to fall below where it stood when the favourite was raised. */
export const MAGNATES_FALL = 0.10;
/** And how long after the raising it still counts. */
export const ARM_YEARS = 5;
/** The political loyalty below which a house that has just been passed over will act. */
export const MAGNATES_POLITICAL_LINE = 0.45;

/** A crisis needs the condition to hold, not to flicker: three years running. */
export const CRISIS_YEARS = 3;
/** The magnates' crisis: their loyalty to the crown. */
export const MAGNATES_LOYALTY = 0.45;
/**
 * A crisis of great houses needs great houses. Below this many people the kingdom is a village, the largest household is
 * one family, and its loyalty is noise - dropping the land gate alone produced "magnates' crises" at years 5 and 10 in a
 * kingdom of five people. The floor is a mechanism, not a tuning number: it is the same size at which the neighbours
 * begin to treat a kingdom as a kingdom (NEIGHBOUR_MIN_PEOPLE).
 */
export const MAGNATES_MIN_PEOPLE = 500;
/** The townsmen's crisis: how much of the kingdom is townsmen, and how little the crown is believed. */
export const TOWNSMEN_SHARE = 0.40;
export const TOWNSMEN_STANDING = 0.55;

export interface RouteResult { route: CrisisRoute | null; streaks: RouteStreaks }

/**
 * Read one year and say whether a crisis has arrived, and by which road. The magnates move before the townsmen when
 * both are ready: a house with land and men acts first.
 */
export function crisisRoute(year: PoliticsYear, streaks: RouteStreaks, opts: { favouritism?: number; political?: number } = {}): RouteResult {
  // The houses' loyalty here is their political loyalty when the caller has it (see EconomyPoliticsAristocracy): a
  // judgement about the crown's government, not about how well they live. Without it, the material reading is used.
  const loyaltyNow = opts.political ?? year.elite;
  // The magnates' grievance is a decision, not a level: the crown raised a new favourite above them, and their standing
  // fell as a result. A class that merely sits below a line is a class pinned on the line; a house that was passed over
  // has a reason. So the route is armed by the step and fires on the fall.
  const fav = opts.favouritism ?? streaks.lastFavouritism ?? 0;
  const stepped = fav - (streaks.lastFavouritism ?? 0) >= FAVOUR_STEP;
  const armedUntil = stepped ? year.year + ARM_YEARS : (streaks.armedUntil ?? 0);
  const eliteAtStep = stepped ? loyaltyNow : (streaks.eliteAtStep ?? loyaltyNow);
  const armed = year.year <= armedUntil && year.people >= MAGNATES_MIN_PEOPLE;
  // The step is the decision and the level is the evidence: a house the crown has just passed over, and which no
  // longer trusts the crown's government. Requiring a slow fall instead was wrong - measured, the political loyalty
  // moves the year the favourite is raised (0.544 to 0.431 at year 118, 0.513 to 0.421 at 277) and then recovers or
  // moves with the crown's other conduct, so a "fall of 0.10 within five years" both missed the event and fired on
  // things that were not decisions.
  const magnatesGrievance = armed && loyaltyNow < MAGNATES_POLITICAL_LINE;
  const townsmenGrievance = year.currents.townsmen > TOWNSMEN_SHARE && year.legitimacy < TOWNSMEN_STANDING;
  // a settlement holds while the grievance lasts: once answered, that route is barred until its grievance has cleared
  // A settlement holds until the grievance has been absent for as long as its presence was needed to act: three years.
  // One quiet year is not a peace - the first version let the townsmen return four years apart, a drumbeat of promises.
  const clearM = magnatesGrievance ? 0 : (streaks.clearMagnates ?? 0) + 1;
  const clearT = townsmenGrievance ? 0 : (streaks.clearTownsmen ?? 0) + 1;
  const barredMagnates = (streaks.barredMagnates ?? false) && clearM < CRISIS_YEARS;
  const barredTownsmen = (streaks.barredTownsmen ?? false) && clearT < CRISIS_YEARS;
  const magnates = magnatesGrievance && !barredMagnates;
  const townsmen = townsmenGrievance && !barredTownsmen;
  const next: RouteStreaks = {
    magnates: magnates ? streaks.magnates + 1 : 0,
    townsmen: townsmen ? streaks.townsmen + 1 : 0,
    barredMagnates, barredTownsmen,
    lastFavouritism: fav, eliteAtStep, armedUntil, clearMagnates: clearM, clearTownsmen: clearT,
  };
  if (magnatesGrievance) return { route: 'magnates', streaks: { ...next, magnates: 0, townsmen: 0, barredMagnates: true, clearMagnates: 0 } };
  if (next.townsmen >= CRISIS_YEARS) return { route: 'townsmen', streaks: { ...next, magnates: 0, townsmen: 0, barredTownsmen: true, clearTownsmen: 0 } };
  return { route: null, streaks: next };
}
