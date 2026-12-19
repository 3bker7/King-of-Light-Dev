/** V3.1053: one honest visitor-publish gate.
 *
 * Before this, App committed the shape signature before the
 * verified publish finished, a failure was console-only, and the
 * shape published twice (directly and via the registry update) —
 * so visitors could stare at a stale kingdom while the owner
 * believed the new shape was live, with no retry ever coming.
 *
 * Law: the signature commits ONLY after the publish task reports
 * verified success (write + read-back in worldAuth). Failure
 * retries a bounded number of times, then tells the owner once
 * and leaves the signature uncommitted, so the next change — or
 * the connection returning — retries for real. A newer shape
 * arriving mid-attempt becomes the pending request and publishes
 * right after; it is never dropped and never double-run. */

/** Owner-visible failure line (4 words, under the 12-word law). */
export const SHAPE_PUBLISH_FAILED_AR = 'بيانات الزيارة لسه متحدثتش';

export type ShapePublishResult = {
  status: 'published' | 'failed' | 'skipped';
  signature: string;
};

export type ShapePublishGate = {
  request: (
    signature: string,
    task: () => Promise<boolean>
  ) => Promise<ShapePublishResult>;
  committed: () => string;
};

export function createShapePublishGate(opts: {
  maxAttempts?: number;
  retryDelayMs?: number;
  onFailure?: () => void;
  onSuccess?: () => void;
  sleep?: (ms: number) => Promise<void>;
} = {}): ShapePublishGate {
  const maxAttempts = Math.max(1, opts.maxAttempts ?? 2);
  const retryDelayMs = opts.retryDelayMs ?? 1500;
  const sleep = opts.sleep ?? ((ms: number) =>
    new Promise<void>((resolve) => { setTimeout(resolve, ms); }));
  let committedSig = '';
  let running = false;
  let pending: {
    signature: string;
    task: () => Promise<boolean>;
    resolve: (r: ShapePublishResult) => void;
  } | null = null;

  const run = async (
    signature: string,
    task: () => Promise<boolean>
  ): Promise<ShapePublishResult> => {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      let ok = false;
      try {
        ok = await task();
      } catch {
        ok = false;
      }
      if (ok) {
        // Commit only now: verified success, never before it.
        committedSig = signature;
        opts.onSuccess?.();
        return { status: 'published', signature };
      }
      if (attempt + 1 < maxAttempts && retryDelayMs > 0) {
        await sleep(retryDelayMs);
      }
    }
    opts.onFailure?.();
    return { status: 'failed', signature };
  };

  const request: ShapePublishGate['request'] = (signature, task) => {
    if (signature === committedSig) {
      return Promise.resolve({ status: 'skipped', signature });
    }
    if (running) {
      // Newest shape wins; an older pending request is superseded
      // by it and resolves as skipped rather than publishing stale.
      pending?.resolve({ status: 'skipped', signature: pending.signature });
      return new Promise<ShapePublishResult>((resolve) => {
        pending = { signature, task, resolve };
      });
    }
    running = true;
    return (async () => {
      try {
        let result = await run(signature, task);
        while (pending) {
          const next = pending;
          pending = null;
          if (next.signature === committedSig) {
            next.resolve({ status: 'skipped', signature: next.signature });
            continue;
          }
          result = await run(next.signature, next.task);
          next.resolve(result);
        }
        return result;
      } finally {
        running = false;
      }
    })();
  };

  return { request, committed: () => committedSig };
}

/** Unified publish steps (registry doc, then verified shape doc):
 *  success only when EVERY step verifies. A registry failure
 *  stops the chain and is never reported as publish success. */
export async function runUnifiedPublish(
  steps: Array<() => Promise<boolean>>
): Promise<boolean> {
  for (const step of steps) {
    let ok = false;
    try {
      ok = await step();
    } catch {
      ok = false;
    }
    if (!ok) return false;
  }
  return true;
}
