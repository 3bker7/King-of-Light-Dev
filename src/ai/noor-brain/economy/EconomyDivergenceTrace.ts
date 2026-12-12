/**
 * EconomyDivergenceTrace.ts - when did two matched kingdoms first stop being the same kingdom? NEW FILE, not wired.
 *
 * WHY THIS FILE EXISTS. The second of the six ranked candidates from the outside pass on the compiled analysis was: make
 * political decisions leave a permanent mark, and prove it with matched political experiments decomposed year by year,
 * "recording when each underlying variable first diverges rather than discovering at year 600 that the tax base moved".
 * A kingdom that differs at year six hundred tells you nothing about which decision moved it; the first year each
 * variable moves does.
 *
 * MEASURED BEFORE THIS FILE WAS WRITTEN, on the crown's own concession (a quarter of the crown's take given up every
 * year for sixty years, three seeds):
 *
 *   - with the authority's tax rate unset, which is the model's default, NOTHING diverged: not the treasury, not income,
 *     not poverty, not population, not firms, not the land price, not the food price, not the tax take, in any seed;
 *   - with the authority's tax rate set, everything diverged, and the order is the finding: the tax take and the
 *     treasury at years two to six, the land and food prices at years three to seven, poverty at years seventeen to
 *     fifty, population at years twenty-eight to fifty, firms at years thirty-two to fifty-two.
 *
 * So the concession has no handle on a default kingdom (it multiplies a field that is null, and the tax the kingdom
 * actually pays is read from the settings instead), and it has a large and permanent one as soon as the authority sets a
 * rate. The trace below is what makes that kind of statement checkable instead of anecdotal.
 *
 * This file decides nothing and reads no economy. Hand it two series of yearly readings and it says where they part.
 */

/** A run's readings, one array per variable, one entry per year. */
export type YearlySeries = Record<string, readonly number[]>;

export interface DivergencePoint {
  /** The first year the two runs differ by more than the tolerance, counting from one. Null when they never do. */
  firstYear: number | null;
  /** Each run's value at that year. */
  a: number | null;
  b: number | null;
  /** The difference at that year, relative to the larger of the two. */
  relativeGap: number | null;
  /** The difference at the last year both runs cover, relative to the larger of the two. */
  finalRelativeGap: number;
  /** True when one run is shorter than the other and the comparison stops at the shorter one. */
  truncated: boolean;
}

export interface DivergenceTrace {
  /** Per variable, in the order the caller listed them. */
  byVariable: Record<string, DivergencePoint>;
  /** Variables that moved, ordered by the year they first moved. The candidate's own requirement. */
  order: Array<{ variable: string; firstYear: number }>;
  /** Variables that never moved. */
  unchanged: string[];
  /** Variables the two runs do not both carry. */
  missing: string[];
  /** The earliest year any variable moved, or null when the runs are the same run. */
  firstYear: number | null;
}

/**
 * Compare two runs year by year.
 *
 * @param a         the first run's readings
 * @param b         the second run's readings
 * @param variables which variables to compare; defaults to the ones both runs carry
 * @param tolerance how large a relative difference counts as a divergence (1e-6 by default, so a rounding tail is not
 *                  reported as a decision having landed)
 */
export function traceDivergence(
  a: YearlySeries,
  b: YearlySeries,
  variables?: readonly string[],
  tolerance = 1e-6
): DivergenceTrace {
  const names = variables ? [...variables] : Object.keys(a).filter((k) => k in b);
  const missing = variables ? variables.filter((v) => !(v in a) || !(v in b)) : [];
  const byVariable: Record<string, DivergencePoint> = {};
  const order: Array<{ variable: string; firstYear: number }> = [];
  const unchanged: string[] = [];
  let firstYear: number | null = null;

  for (const name of names) {
    // already collected above when the caller named the variables; never listed twice
    if (!(name in a) || !(name in b)) continue;
    const sa = a[name];
    const sb = b[name];
    const n = Math.min(sa.length, sb.length);
    const truncated = sa.length !== sb.length;
    let year: number | null = null;
    let va: number | null = null;
    let vb: number | null = null;
    let gap: number | null = null;
    for (let i = 0; i < n; i++) {
      const x = Number(sa[i]);
      const y = Number(sb[i]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const scale = Math.max(Math.abs(x), Math.abs(y), 1e-9);
      const rel = Math.abs(x - y) / scale;
      if (rel > tolerance) { year = i + 1; va = x; vb = y; gap = rel; break; }
    }
    let finalGap = 0;
    if (n > 0) {
      const x = Number(sa[n - 1]);
      const y = Number(sb[n - 1]);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        finalGap = Math.abs(x - y) / Math.max(Math.abs(x), Math.abs(y), 1e-9);
      }
    }
    byVariable[name] = { firstYear: year, a: va, b: vb, relativeGap: gap, finalRelativeGap: finalGap, truncated };
    if (year === null) unchanged.push(name);
    else {
      order.push({ variable: name, firstYear: year });
      if (firstYear === null || year < firstYear) firstYear = year;
    }
  }

  order.sort((p, q) => p.firstYear - q.firstYear || p.variable.localeCompare(q.variable));
  return { byVariable, order, unchanged, missing, firstYear };
}

/** One line per moving variable, in the order they moved: what a report prints instead of a year-600 surprise. */
export function describeTrace(trace: DivergenceTrace): string[] {
  const lines = trace.order.map((o) => {
    const p = trace.byVariable[o.variable];
    const at = p.a === null || p.b === null ? '' : ` (${p.a.toFixed(3)} against ${p.b.toFixed(3)})`;
    return `year ${o.firstYear}: ${o.variable} moved first${at}, and stands ${(100 * p.finalRelativeGap).toFixed(1)}% apart at the end`;
  });
  if (trace.unchanged.length > 0) lines.push(`never moved: ${trace.unchanged.join(', ')}`);
  if (trace.missing.length > 0) lines.push(`not compared, missing from one run: ${trace.missing.join(', ')}`);
  return lines;
}
