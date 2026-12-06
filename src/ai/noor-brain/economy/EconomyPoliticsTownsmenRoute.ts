/**
 * The townsmen's crisis, as a decision rather than a level. NEW FILE.
 *
 * The first version of this route read a level: townsmen above a share of the kingdom and the crown's standing below a
 * line, held three years. Measured over seven kingdoms and a thousand years each, it fired thirteen times and at every
 * one of them the crown's answer changed political loyalty and standing by exactly zero - a route that announced
 * trouble with no decision behind it, which is the shape Ahmed's rule forbids. Moving its line would not have changed
 * that, so the line has not been moved.
 *
 * The decision the kingdom produces is the levy. When a neighbour demands tribute or raids, the crown either pays from
 * its own treasury or lays the demand on the towns in money and men. That second choice is the crown's, it has a date,
 * and the towns feel it as the year they were charged for someone else's war. The route is armed by that levy and
 * confirmed by the towns' own political loyalty, and it is settled only when the levy is off them for as long as the
 * levy itself lasted - a quiet year is not a peace, and quiet years are what a level reads.
 *
 * The first attempt at a decision was a step up in the charge on the towns. Measured over one kingdom's first 120
 * years, the charge moved in a single year, by 0.024, and never again: the charge is the king's own greed multiplied
 * by the base rate, so it changes when a king changes, not when a crown decides. That is the mechanism having no
 * chance, which is a result, and it is why the levy is the decision instead.
 */

export const newTownsmenStreaks = (): TownsmenStreaks => ({ barred: false, clear: 0 });

export interface TownsmenStreaks {
  /** after an answer the towns stay quiet until the levy has been off them long enough */
  barred: boolean;
  /** years since the levy was last on them */
  clear: number;
}

/** A town that neither trusts nor distrusts the crown will not refuse over a small demand. */
export const TOWNSMEN_POLITICAL_LINE = 0.45;
/** How long the levy has to be off the towns before a settlement counts as a peace. */
export const TOWNSMEN_CLEAR_YEARS = 3;

export interface TownsmenRouteResult { route: 'townsmen' | null; streaks: TownsmenStreaks }

/**
 * Read one year. The decision is the levy the crown laid; the evidence is the towns' political loyalty; the peace is
 * the levy coming off and staying off.
 */
export function townsmenRoute(year: number, streaks: TownsmenStreaks, o: { levied: boolean; political: number }): TownsmenRouteResult {
  const clear = o.levied ? 0 : (streaks.clear ?? 0) + 1;
  const barred = streaks.barred && clear < TOWNSMEN_CLEAR_YEARS;
  const grievance = o.levied && o.political < TOWNSMEN_POLITICAL_LINE;
  const next: TownsmenStreaks = { barred, clear };
  if (grievance && !barred) return { route: 'townsmen', streaks: { barred: true, clear } };
  return { route: null, streaks: next };
}
