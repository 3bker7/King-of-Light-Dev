// Bounded secondary-work budget (triple-agreement merge, 2026-12-09).
//
// Secondary visual/diagnostic work gets at most 1.5ms per slice.
// Accepted work is NEVER dropped: tasks run FIFO across slices.
// Accumulation is bounded two ways: (1) a hard queue cap with
// backpressure — enqueue() returns false when full and the caller
// keeps ownership, nothing is silently discarded; (2) coalescing
// by key — re-enqueueing a pending key replaces its payload in
// place (latest state wins), so per-frame visual refreshes cannot
// pile up. Fairness: slices rotate across key groups (the part
// before ':') so one noisy group cannot monopolise the budget,
// while FIFO order inside each group is preserved. At least one
// task always runs per slice, so a single
// task larger than the budget still makes progress (recorded as an
// overrun) instead of starving forever.

export const SECONDARY_WORK_BUDGET_MS = 1.5;
export const SECONDARY_WORK_MAX_PENDING = 512;

export interface SecondaryWorkStats {
  pending: number;
  maxPending: number;
  completed: number;
  coalesced: number;
  rejectedFull: number;
  overruns: number;
  lastSliceMs: number;
  lastSliceTasks: number;
}

interface PendingTask {
  key: string;
  run: () => void;
}

export class SecondaryWorkScheduler {
  private queue: PendingTask[] = [];
  private head = 0;
  private byKey = new Map<string, PendingTask>();
  private maxPending = 0;
  private completed = 0;
  private coalesced = 0;
  private rejectedFull = 0;
  private overruns = 0;
  private lastSliceMs = 0;
  private lastSliceTasks = 0;

  constructor(
    private readonly budgetMs: number = SECONDARY_WORK_BUDGET_MS,
    private readonly maxPendingCap: number = SECONDARY_WORK_MAX_PENDING,
    private readonly now: () => number = () =>
      typeof performance !== 'undefined' ? performance.now() : Date.now(),
    /** Optional per-task timing sink (V3.90 perf measurement):
     *  label + measured ms of every executed slice task, so heavy
     *  work is evidence in the export, not a guess. */
    private readonly onTask?: (label: string, ms: number) => void
  ) {}

  get pending(): number {
    return this.queue.length - this.head;
  }

  /**
   * Accept a task, or coalesce into the pending task with the same
   * key. Returns false only when the bounded queue is full — the
   * caller retains the work (backpressure), it is not dropped here.
   */
  enqueue(key: string, run: () => void): boolean {
    const existing = this.byKey.get(key);
    if (existing) {
      existing.run = run;
      this.coalesced += 1;
      return true;
    }
    if (this.pending >= this.maxPendingCap) {
      this.rejectedFull += 1;
      return false;
    }
    const task: PendingTask = { key, run };
    this.queue.push(task);
    this.byKey.set(key, task);
    if (this.pending > this.maxPending) this.maxPending = this.pending;
    return true;
  }

  /**
   * Split one heavy job into ordered steps, each its own slice
   * task (V3.90): step i+1 is enqueued only after step i ran, so
   * no single slice carries the whole job and ordering is exact.
   * Used for PMREM (create -> generate -> assign/dispose). If a
   * step throws, later steps still run (cleanup must not starve)
   * and the error is rethrown to the slice caller after enqueue.
   */
  enqueueChunked(key: string, steps: (() => void)[]): boolean {
    if (!steps.length) return true;
    const runStep = (i: number) => () => {
      let err: unknown = null;
      try { steps[i](); } catch (e) { err = e; }
      if (i + 1 < steps.length) this.enqueue(`${key}#${i + 1}`, runStep(i + 1));
      if (err) throw err;
    };
    return this.enqueue(`${key}#0`, runStep(0));
  }

  /**
   * Run FIFO tasks until the 1.5ms budget is spent. Always runs at
   * least one task (progress guarantee). Remaining tasks stay
   * queued for the next slice — never dropped, never reordered.
   */
  runSlice(): number {
    const start = this.now();
    let ran = 0;
    let lastGroup: string | null = null;
    while (this.head < this.queue.length) {
      if (ran > 0 && this.now() - start >= this.budgetMs) break;
      // Fair pick: first pending task from a different group than
      // the one just served, else the FIFO head.
      let pick = this.head;
      if (lastGroup !== null) {
        for (let i = this.head; i < this.queue.length; i++) {
          if (this.queue[i].key.split(':', 1)[0] !== lastGroup) { pick = i; break; }
        }
      }
      const task = this.queue[pick];
      if (pick === this.head) this.head += 1;
      else this.queue.splice(pick, 1);
      this.byKey.delete(task.key);
      lastGroup = task.key.split(':', 1)[0];
      if (this.onTask) {
        const t0 = this.now();
        try { task.run(); } finally { this.onTask(task.key, this.now() - t0); }
      } else {
        task.run();
      }
      ran += 1;
      this.completed += 1;
    }
    // Compact occasionally so the backing array cannot grow without
    // bound over a long session.
    if (this.head > 0 && (this.head === this.queue.length || this.head >= 256)) {
      this.queue = this.queue.slice(this.head);
      this.head = 0;
    }
    this.lastSliceMs = this.now() - start;
    this.lastSliceTasks = ran;
    if (ran > 0 && this.lastSliceMs > this.budgetMs) this.overruns += 1;
    return ran;
  }

  stats(): SecondaryWorkStats {
    return {
      pending: this.pending,
      maxPending: this.maxPending,
      completed: this.completed,
      coalesced: this.coalesced,
      rejectedFull: this.rejectedFull,
      overruns: this.overruns,
      lastSliceMs: Math.round(this.lastSliceMs * 10) / 10,
      lastSliceTasks: this.lastSliceTasks,
    };
  }
}
