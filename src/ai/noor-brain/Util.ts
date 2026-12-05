/** Small shared helpers for the Noor brain layers. NEW FILE. */
export const clamp01 = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);
