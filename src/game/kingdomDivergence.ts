/**
 * kingdomDivergence.ts — WHY TWO OPPOSED RULERS LOOK 91% THE SAME. NEW FILE.
 *
 * The certification gate asks a fair question: two kingdoms run from the same seed under opposed rulers (a 15% wage tax
 * and a 45% one) must not come out looking like the same kingdom. It answers it by averaging, over ten outcomes, the
 * overlap `1 - |a-b| / max(|a|,|b|,1)`.
 *
 * Measured, one seed, six months: the pair reads 90.9% similar. Six of the ten dimensions are not evidence of anything,
 * because neither kingdom has had the time to move them:
 *
 *   wealthy share 0 against 0, income poverty 0 against 0, employment 100 against 100,
 *   deaths 0 against 0, emigration 0 against 0, the basket index 1 against 1.
 *
 * Each of those scores a perfect 1.0 and contributes six of the 9.09 points. The four dimensions that actually moved
 * read population 16 against 10 (0.625), treasury 4,278 against 4,503 (0.950), satisfaction 86 against 69 (0.802) and
 * the top-tenth wealth share 49.62 against 35.48 (0.715), a mean overlap of 0.773.
 *
 * So the kingdoms are not near-identical: they differ by twenty-three percent on everything that had a chance to
 * differ. The number that said otherwise averaged six constants into the answer.
 *
 * This file does not change the gate's threshold and does not decide whether a pair diverges enough. It separates the
 * two questions the gate was collapsing: **which dimensions could move at all in this window**, and **how far apart the
 * ones that could move are**. A dimension is live when either kingdom's value has left its starting value; a dimension
 * where neither has moved is reported by name as no evidence, never as agreement.
 */

export interface DivergenceDimension {
  /** what the dimension is called in the report */
  key: string;
  /** the first kingdom's value at the end of the window */
  a: number;
  /** the second kingdom's value at the end of the window */
  b: number;
  /** what the dimension read before the window began: the same for both kingdoms, from the same seed */
  start: number;
}

export interface DimensionReading {
  key: string;
  a: number;
  b: number;
  start: number;
  /** true when either kingdom has moved this dimension away from where it started */
  live: boolean;
  /** 1 when the two agree, 0 when they are as far apart as the scale allows */
  overlap: number;
  /** |a - b| */
  gap: number;
}

export interface DivergenceReading {
  dimensions: DimensionReading[];
  /** the dimensions that could move in this window */
  live: DimensionReading[];
  /** the dimensions where neither kingdom moved: named, not scored */
  pinned: string[];
  /** mean overlap over the live dimensions; null when none of them could move */
  liveOverlap: number | null;
  /** 1 - liveOverlap: how far apart the kingdoms are on what could move; null when nothing could */
  liveDivergence: number | null;
  /** what a plain average over every dimension says, kept so the two numbers can be compared */
  allOverlap: number;
}

const finite = (x: number) => (Number.isFinite(x) ? x : 0);

/** One dimension's overlap: 1 when equal, 0 when as far apart as the larger value allows. */
export function dimensionOverlap(a: number, b: number): number {
  const x = finite(a), y = finite(b);
  const scale = Math.max(Math.abs(x), Math.abs(y), 1);
  return 1 - Math.min(1, Math.abs(x - y) / scale);
}

/** Read a pair of kingdoms: which dimensions could move, and how far apart the movable ones are. */
export function readDivergence(dims: DivergenceDimension[]): DivergenceReading {
  const dimensions: DimensionReading[] = dims.map((d) => {
    const a = finite(d.a), b = finite(d.b), start = finite(d.start);
    const moved = Math.abs(a - start) > 1e-9 || Math.abs(b - start) > 1e-9;
    return { key: d.key, a, b, start, live: moved, overlap: dimensionOverlap(a, b), gap: Math.abs(a - b) };
  });
  const live = dimensions.filter((d) => d.live);
  const pinned = dimensions.filter((d) => !d.live).map((d) => d.key);
  const liveOverlap = live.length ? live.reduce((s, d) => s + d.overlap, 0) / live.length : null;
  const allOverlap = dimensions.length ? dimensions.reduce((s, d) => s + d.overlap, 0) / dimensions.length : 0;
  return {
    dimensions,
    live,
    pinned,
    liveOverlap,
    liveDivergence: liveOverlap === null ? null : 1 - liveOverlap,
    allOverlap,
  };
}

/** The reading in plain lines, with the pinned dimensions named rather than counted as agreement. */
export function describeDivergence(r: DivergenceReading, nameA = 'A', nameB = 'B'): string[] {
  const lines: string[] = [];
  const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
  if (r.liveOverlap === null) {
    lines.push(`no evidence either way: none of the ${r.dimensions.length} dimensions could move in this window`);
  } else {
    lines.push(`${nameA} against ${nameB}: ${pct(r.liveDivergence ?? 0)} apart on the ${r.live.length} dimensions that could move (overlap ${pct(r.liveOverlap)})`);
    for (const d of r.live) lines.push(`  ${d.key}: ${d.a} against ${d.b}, overlap ${pct(d.overlap)}`);
  }
  lines.push(`  a plain average over all ${r.dimensions.length} dimensions would say ${pct(1 - r.allOverlap)} apart`);
  if (r.pinned.length) lines.push(`  no evidence from: ${r.pinned.join(', ')} (neither kingdom moved them)`);
  return lines;
}
