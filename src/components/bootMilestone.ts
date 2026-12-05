/**
 * Boot-milestone watchdog (fast-fix findings 4–5 = beta smoke D2/D3,
 * 2026-12-05). The auth restore always had an honest 7s cap; the other
 * entry milestones did not — a ready event that never fired froze the
 * loading bar forever. Every awaited milestone now goes through this
 * one helper: it resolves 'ready' when the milestone genuinely settles
 * (a rejection counts as settled — the wait is over either way) and
 * 'timeout' when the cap elapses first, so the caller can complete the
 * step with its local fallback and show the player a note. It never
 * rejects and never leaves the caller hanging.
 */
export function awaitMilestone(
  ready: Promise<unknown>,
  capMs: number,
): Promise<'ready' | 'timeout'> {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve('timeout');
      }
    }, capMs);
    const onSettled = () => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve('ready');
      }
    };
    void Promise.resolve(ready).then(onSettled, onSettled);
  });
}
