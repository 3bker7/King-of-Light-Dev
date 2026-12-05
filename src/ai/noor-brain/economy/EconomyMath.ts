/**
 * EconomyMath.ts - the small numeric helpers the engine uses, matching numpy's own answers. NEW FILE.
 *
 * Port of economy/kingdom_economy/classes.py plus the few numpy reductions the engine leans on. Two of them matter for
 * reproducing the reference's numbers and are not obvious:
 *
 *  - np.sum on a float64 array is not a plain left-to-right loop. numpy adds in eight lanes over blocks of 128 and then
 *    halves the array recursively (numpy/_core/src/umath/loops.c.src, npy_pairwise_sum). That changes the last bits of
 *    the answer, so `pairwiseSum` here follows the same shape. Design choice: this is copied to keep the arithmetic the
 *    same, not because it is a better sum.
 *  - np.bincount with weights adds in index order, so `bincount` is a plain sequential loop.
 *
 * np.quantile uses the default "linear" method: sort, take h = (n-1)q, interpolate between the two neighbours. np.median
 * is that at q = 0.5. Both are exact and independent of the sorting algorithm, so a sort is enough.
 */

export const POOR = 0, ORDINARY = 1, MIDDLE = 2, RICH = 3;
export const CLASS_NAMES = ['poor', 'ordinary', 'middle', 'rich'] as const;
export const CLASS_ORDER = [POOR, ORDINARY, MIDDLE, RICH] as const;

/** numpy's pairwise summation block size (PW_BLOCKSIZE) */
const PW_BLOCKSIZE = 128;

/** np.add.reduce over a float64 array: eight lanes, blocks of 128, then halves. */
export function pairwiseSum(a: ArrayLike<number>, start = 0, n = a.length - start): number {
  if (n < 8) {
    let res = -0.0;
    for (let i = 0; i < n; i++) res += a[start + i];
    return res;
  }
  if (n <= PW_BLOCKSIZE) {
    const r = new Float64Array(8);
    for (let k = 0; k < 8; k++) r[k] = a[start + k];
    let i = 8;
    for (; i < n - (n % 8); i += 8) {
      for (let k = 0; k < 8; k++) r[k] += a[start + i + k];
    }
    let res = ((r[0] + r[1]) + (r[2] + r[3])) + ((r[4] + r[5]) + (r[6] + r[7]));
    for (; i < n; i++) res += a[start + i];
    return res;
  }
  let n2 = Math.floor(n / 2);
  n2 -= n2 % 8;
  return pairwiseSum(a, start, n2) + pairwiseSum(a, start + n2, n - n2);
}

/** np.mean */
export function mean(a: ArrayLike<number>): number {
  const n = a.length;
  if (n === 0) return NaN;
  return pairwiseSum(a, 0, n) / n;
}

/** np.bincount(inv, weights, minlength=m): a sequential accumulation in index order. */
export function bincount(inv: ArrayLike<number>, weights: ArrayLike<number> | null, m: number, n: number): Float64Array {
  const out = new Float64Array(m);
  if (weights === null) { for (let i = 0; i < n; i++) out[inv[i]] += 1; return out; }
  for (let i = 0; i < n; i++) out[inv[i]] += weights[i];
  return out;
}

/** np.bincount on a boolean array, weights omitted */
export function bincountCount(inv: ArrayLike<number>, flags: ArrayLike<number>, m: number, n: number): Float64Array {
  const out = new Float64Array(m);
  for (let i = 0; i < n; i++) if (flags[i]) out[inv[i]] += 1;
  return out;
}

/** classes.assign: household income per adult-equivalent / basket cost -> class index. */
export function assign(ratio: number, poorBelow: number, ordinaryBelow: number, middleBelow: number): number {
  if (!(ratio >= poorBelow)) return POOR; // also catches NaN, as numpy's >= comparison does
  if (ratio >= middleBelow) return RICH;
  if (ratio >= ordinaryBelow) return MIDDLE;
  return ORDINARY;
}

/** classes.shares: the share of people in each class. */
export function shares(cls: ArrayLike<number>, n: number): Record<string, number> {
  const out: Record<string, number> = { poor: 0, ordinary: 0, middle: 0, rich: 0 };
  if (n === 0) return out;
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) counts[cls[i]]++;
  for (const k of CLASS_ORDER) out[CLASS_NAMES[k]] = counts[k] / n;
  return out;
}

/** classes.transition_matrix: rows = class last year, cols = class this year, entries = counts. */
export function transitionMatrix(prev: ArrayLike<number>, now: ArrayLike<number>, n: number): number[][] {
  const m = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  for (let i = 0; i < n; i++) m[prev[i]][now[i]]++;
  return m;
}

/** classes.gini */
export function gini(x: ArrayLike<number>): number {
  const vals: number[] = [];
  for (let i = 0; i < x.length; i++) { const v = x[i]; if (Number.isFinite(v)) vals.push(Math.max(v, 0)); }
  if (vals.length === 0) return 0;
  const s = pairwiseSum(vals);
  if (s <= 0) return 0;
  vals.sort((a, b) => a - b);
  const n = vals.length;
  const weighted = new Float64Array(n);
  for (let i = 0; i < n; i++) weighted[i] = (i + 1) * vals[i];
  return (2 * pairwiseSum(weighted)) / (n * s) - (n + 1) / n;
}

/** np.quantile(x, q) with the default linear interpolation. */
export function quantile(x: ArrayLike<number>, q: number): number {
  const n = x.length;
  if (n === 0) return NaN;
  const v = Array.from({ length: n }, (_, i) => x[i]);
  v.sort((a, b) => a - b);
  const h = (n - 1) * q;
  const lo = Math.floor(h);
  const hi = Math.ceil(h);
  if (lo === hi) return v[lo];
  return v[lo] + (h - lo) * (v[hi] - v[lo]);
}

/** np.median */
export function median(x: ArrayLike<number>): number {
  return quantile(x, 0.5);
}

/** np.clip */
export function clip(v: number, lo: number, hi: number): number {
  return v < lo ? lo : (v > hi ? hi : v);
}

/**
 * np.argsort: ascending indices. numpy's default kind is an unstable quicksort, whose order among equal values is an
 * implementation detail; this sorts stably instead (equal values keep their original order).
 * Design choice, not a measured result: ties are broken by position here. Where the engine sorts values that can tie
 * exactly (two men of the same age), this can pick a different one of the tied men than the reference does.
 */
export function argsort(x: ArrayLike<number>, descending = false): number[] {
  const idx = Array.from({ length: x.length }, (_, i) => i);
  idx.sort((a, b) => (x[a] === x[b] ? a - b : (descending ? x[b] - x[a] : x[a] - x[b])));
  return idx;
}

/** np.unique on an integer array: the distinct values, ascending. */
export function uniqueInt(x: ArrayLike<number>, n: number): number[] {
  const seen = new Set<number>();
  for (let i = 0; i < n; i++) seen.add(x[i]);
  return Array.from(seen).sort((a, b) => a - b);
}

/** np.searchsorted(ids, values) for a sorted ids array. */
export function searchsorted(ids: readonly number[], v: number): number {
  let lo = 0, hi = ids.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (ids[mid] < v) lo = mid + 1; else hi = mid;
  }
  return lo;
}

/** np.trace / np.tril(m, -1).sum() / np.triu(m, 1).sum() for the 4x4 class transition matrix */
export function trilSum(m: number[][], k: number): number {
  let s = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (j - i <= k) s += m[i][j];
  return s;
}
export function triuSum(m: number[][], k: number): number {
  let s = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (j - i >= k) s += m[i][j];
  return s;
}
export function trace(m: number[][]): number {
  let s = 0;
  for (let i = 0; i < 4; i++) s += m[i][i];
  return s;
}
