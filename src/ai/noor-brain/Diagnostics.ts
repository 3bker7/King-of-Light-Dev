/**
 * Diagnostics for a living town: is it varied, is it frozen, is it herding, is it flapping.
 *
 * NEW FILE, imports nothing. Pure functions over what a run recorded. The measures are the ones a designer can hold a town against:
 * trade entropy and active trades (a town collapsing into one trade has low entropy; Shannon 1948); the cascade ratio (how many men change
 * after one man does, against the chance rate: Granovetter 1978, Manski 1993); reversals (a man going A, B, A in consecutive periods is
 * flapping, not choosing); the deadlock share (men with no change at all in money, place or activity over a window: a town that has quietly
 * frozen); and a seed comparison (differences between towns count only if they are larger than the spread across seeds).
 *
 * Starting values to test, not measured results: flagged flapping above 5% of men; flagged frozen above 60% for a window of three years.
 */
export const entropyOf = (counts: number[]): number => {
  const n = counts.reduce((s, c) => s + c, 0);
  if (n === 0 || counts.length < 2) return 0;
  let h = 0; for (const c of counts) if (c > 0) h -= (c / n) * Math.log(c / n);
  return h / Math.log(counts.length);
};
export const activeKinds = (counts: number[], minShare = 0.01): number => { const n = counts.reduce((s, c) => s + c, 0); return counts.filter((c) => n > 0 && c / n >= minShare).length; };

/** per man, a series of states by period. A reversal is a state, another, then the first again. */
export function reversalShare(series: string[][]): number {
  let men = 0, flapped = 0;
  for (const s of series) { if (s.length < 3) continue; men++; for (let i = 2; i < s.length; i++) if (s[i] === s[i - 2] && s[i] !== s[i - 1]) { flapped++; break; } }
  return men ? flapped / men : 0;
}

export interface Snapshot { wealth: number; place: string; activity: string }
/** the share of men whose money, place and activity were all unchanged across every snapshot of the window */
export function deadlockShare(window: Snapshot[][]): number {
  if (!window.length || !window[0].length) return 0;
  let still = 0;
  for (let i = 0; i < window[0].length; i++) {
    const a = window[0][i]; let same = true;
    for (const w of window) if (w[i].wealth !== a.wealth || w[i].place !== a.place || w[i].activity !== a.activity) { same = false; break; }
    if (same) still++;
  }
  return still / window[0].length;
}

/** how many men change in the period after a man in their group changed, against the rate if groups did not matter. 1.0 is no herding. */
export function cascadeRatio(groups: number[], changedNow: boolean[], changedNext: boolean[]): number {
  const n = groups.length; const base = changedNext.filter(Boolean).length / Math.max(1, n);
  const by = new Map<number, number[]>(); groups.forEach((g, i) => { if (!by.has(g)) by.set(g, []); by.get(g)!.push(i); });
  let exposed = 0, exposedChanged = 0;
  for (const idx of by.values()) for (const i of idx) { if (idx.some((j) => j !== i && changedNow[j])) { exposed++; if (changedNext[i]) exposedChanged++; } }
  return exposed && base > 0 ? exposedChanged / exposed / base : 1;
}

export interface Spread { n: number; mean: number; sd: number; min: number; max: number }
export function spreadOf(xs: number[]): Spread {
  const n = xs.length, mean = xs.reduce((s, x) => s + x, 0) / Math.max(1, n);
  const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / Math.max(1, n - 1));
  return { n, mean, sd, min: Math.min(...xs), max: Math.max(...xs) };
}
/** two sets of seeds differ only if the gap is larger than twice the standard error of the gap (about 95%). With three seeds it rarely is. */
export function differs(a: number[], b: number[]): { gap: number; se: number; real: boolean } {
  const x = spreadOf(a), y = spreadOf(b); const se = Math.sqrt(x.sd ** 2 / x.n + y.sd ** 2 / y.n); const gap = x.mean - y.mean;
  return { gap, se, real: Math.abs(gap) > 2 * se };
}
