// V3.58 (owner: screen freezes seconds several times): heavy
// rebuilds run as generators yielding every chunk of vertices;
// each frame slice gets a small time budget so no single call
// blocks the main thread for seconds on a phone. Work is never
// dropped — the generator resumes next slice until done, and the
// final result is identical to the synchronous build.
export const FRAME_CHUNK_BUDGET_MS = 6;

export function runChunkSlice(
  gen: Generator<void, void, void>,
  budgetMs: number = FRAME_CHUNK_BUDGET_MS,
  now: () => number = () => performance.now(),
): boolean {
  const start = now();
  for (;;) {
    const step = gen.next();
    if (step.done) return true;
    if (now() - start >= budgetMs) return false;
  }
}
