/**
 * Fullscreen on first tap anywhere (owner ruling 2026-12-06, extending the
 * 23:32 fullscreen-on-entry ruling). The player's first pointer interaction
 * with the game site IS the confirmation: that tap requests fullscreen once
 * so the browser chrome / address bar goes away.
 *
 * No-fight law: the trigger is strictly one-shot. The listener removes
 * itself on the first interaction whether the request succeeds, is refused,
 * or the API is absent. If the player later exits fullscreen manually (Esc,
 * gesture, browser UI) nothing here re-arms — the only re-entry paths are
 * deliberate player actions (the Settings toggle / the entry button), never
 * this trigger.
 *
 * Honest API handling: requestFullscreen returns a promise in modern
 * browsers; rejections are swallowed silently (no toast, no crash, no
 * console spam). Environments without the API (desktop iframes, iOS Safari
 * quirks) degrade silently to normal play.
 */

export interface FirstTapFullscreenDeps {
  /** Event target to listen on (defaults to `window`). */
  target?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
  /** Document-like target for API defaults (defaults to `document`). */
  doc?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
  /** Fullscreen requester (defaults to documentElement.requestFullscreen). */
  request?: (() => Promise<void> | void) | undefined;
  /** Whether fullscreen is already active (defaults to document check). */
  isFullscreen?: () => boolean;
}

const TAP_EVENTS = ['pointerdown', 'click', 'touchstart'] as const;

/**
 * Arm the one-shot first-tap fullscreen trigger. Returns an uninstall
 * function that disarms it if it has not fired yet.
 */
export function installFirstTapFullscreen(
  deps: FirstTapFullscreenDeps = {},
): () => void {
  const target =
    deps.target ?? (typeof window !== 'undefined' ? window : undefined);
  if (!target) return () => {};
  const doc =
    deps.doc ?? (typeof document !== 'undefined' ? document : undefined);
  const request =
    deps.request ??
    (doc && 'documentElement' in (doc as Document)
      ? () => (doc as Document).documentElement?.requestFullscreen?.()
      : undefined);
  const isFullscreen =
    deps.isFullscreen ??
    (() =>
      typeof document !== 'undefined' && document.fullscreenElement != null);

  let fired = false;
  const disarm = () => {
    for (const type of TAP_EVENTS) target.removeEventListener(type, onTap);
  };
  const onTap = () => {
    if (fired) return;
    fired = true;
    disarm(); // one-shot: remove BEFORE requesting, whatever happens next
    try {
      if (typeof request === 'function' && !isFullscreen()) {
        const result = request();
        if (result && typeof (result as Promise<void>).catch === 'function') {
          void (result as Promise<void>).catch(() => {});
        }
      }
    } catch {
      // Refused synchronously — silent by law; normal play continues.
    }
  };
  for (const type of TAP_EVENTS) target.addEventListener(type, onTap);
  return disarm;
}
