/**
 * Boot-milestone watchdog (fast-fix findings 4–5 = beta smoke D2/D3,
 * 2026-12-05; V3.3 green-page shortening 2026-12-10). Only the save
 * and the world's first frame gate entry. Fonts, auth restore and the
 * window load event settle in the background: none of them is needed
 * to show the welcome/guest door, and awaiting all five held the green
 * entry page for up to the old 7s cap on a slow phone/network. The auth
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

export type BootStepId = 'fonts' | 'save' | 'world' | 'auth' | 'page';

export const ESSENTIAL_BOOT_STEPS: BootStepId[] = ['save', 'world'];
export const OPTIONAL_BOOT_STEPS: BootStepId[] = ['fonts', 'auth', 'page'];

/** Per-step caps. Essential steps get enough room for a weak phone's
 *  first frame; optional steps can never hold the door at all. */
export const BOOT_STEP_CAPS_MS: Record<BootStepId, number> = {
  fonts: 1200,
  save: 2500,
  world: 2500,
  auth: 2500,
  page: 1200,
};

export function isEntryReady(done: Record<BootStepId, boolean>): boolean {
  return ESSENTIAL_BOOT_STEPS.every((id) => done[id]);
}

/** Real progress: settled essential milestones only, never a timer. */
export function entryProgressPercent(
  done: Partial<Record<BootStepId, boolean>>,
): number {
  const settled = ESSENTIAL_BOOT_STEPS.filter((id) => done[id]).length;
  return Math.round((settled / ESSENTIAL_BOOT_STEPS.length) * 100);
}
