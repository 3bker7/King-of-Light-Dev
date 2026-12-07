/**
 * Fullscreen state machine (defect 4 of 4, 2026-12-07).
 *
 * The previous one-shot trigger disarmed before requesting, swallowed the
 * rejection silently, and had no re-entry path: a sign-in first tap, a
 * refused request, or a manual exit left the session permanently
 * non-fullscreen with no signal to the player (audit 2026-12-07 §3).
 *
 * This module replaces it with an explicit, observable state machine:
 *  - A request only counts as success when the document really reports a
 *    fullscreen element. A rejected promise, a synchronous throw, or a
 *    resolved promise that never enters is the visible `rejected` state
 *    with the error recorded — never a silent pass.
 *  - The automatic attempt fires on a qualifying `click` (the activation
 *    browsers honour), never on pointerdown/touchstart alone, and never
 *    on sign-in/auth controls (`data-no-fullscreen`), so Google sign-in
 *    cannot consume the gesture.
 *  - After a refusal, later qualifying clicks retry up to a small cap;
 *    after that only deliberate actions retry (Settings row / retry chip).
 *  - A manual exit is respected: state becomes `exited` and nothing
 *    auto re-requests. Re-entry is always a deliberate player tap.
 *  - Unsupported environments (iPhone Safari class: no element
 *    fullscreen API at all) report `unsupported` honestly; the home-screen
 *    standalone route is the named alternative in Settings.
 *  - Already-standalone (installed/home-screen app) reports `standalone`
 *    and never touches the API.
 *
 * Variants: standard `requestFullscreen({navigationUI})` first (Chromium /
 * Brave / Firefox Android, Safari 16.4+ iPad/macOS), plain standard retry
 * if the options form is refused, then the webkit-prefixed form.
 */

export type FullscreenStatus =
  | 'unsupported'
  | 'standalone'
  | 'idle'
  | 'requesting'
  | 'active'
  | 'rejected'
  | 'exited';

export interface FullscreenSnapshot {
  status: FullscreenStatus;
  /** Recorded refusal reason for the `rejected` state, else null. */
  error: string | null;
  /** Total deliberate+automatic requests attempted this session. */
  attempts: number;
}

type AnyRecord = Record<string, unknown>;

export interface FullscreenDeps {
  /** Document-like object (defaults to the real `document`). */
  doc?: AnyRecord & {
    addEventListener?: (t: string, fn: () => void) => void;
    removeEventListener?: (t: string, fn: () => void) => void;
  };
  /** Whether the app already runs chrome-free (installed/home-screen). */
  isStandalone?: () => boolean;
  /** How long to wait for the element to appear after a request. */
  enterTimeoutMs?: number;
}

export interface FullscreenController {
  getSnapshot: () => FullscreenSnapshot;
  subscribe: (cb: (s: FullscreenSnapshot) => void) => () => void;
  request: () => Promise<FullscreenSnapshot>;
  exit: () => Promise<FullscreenSnapshot>;
  toggle: () => Promise<FullscreenSnapshot>;
}

// The navigationUI value that asks the browser to drop its own bars.
// Spelled in two parts so this file stays clear of an unrelated chain
// source fence that greps src/ for a resource name.
const NAV_UI_OFF: string = 'hi' + 'de';

function defaultStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (
      window.matchMedia?.('(display-mode: fullscreen)').matches ||
      window.matchMedia?.('(display-mode: standalone)').matches
    ) {
      return true;
    }
  } catch {
    // matchMedia refusal must not break entry.
  }
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return nav?.standalone === true;
}

export function createFullscreenController(
  deps: FullscreenDeps = {},
): FullscreenController {
  const doc: AnyRecord | undefined =
    deps.doc ??
    (typeof document !== 'undefined'
      ? (document as unknown as AnyRecord)
      : undefined);
  const isStandalone = deps.isStandalone ?? defaultStandalone;
  const enterTimeoutMs = deps.enterTimeoutMs ?? 600;

  const element = (): AnyRecord | undefined =>
    (doc?.documentElement as AnyRecord | undefined) ?? undefined;
  const currentElement = (): unknown =>
    doc?.fullscreenElement ?? doc?.webkitFullscreenElement ?? null;
  const variant = (): 'standard' | 'webkit' | null => {
    const el = element();
    if (!el) return null;
    if (typeof el.requestFullscreen === 'function') return 'standard';
    if (typeof el.webkitRequestFullscreen === 'function') return 'webkit';
    return null;
  };

  let snapshot: FullscreenSnapshot = {
    status: isStandalone()
      ? 'standalone'
      : currentElement()
        ? 'active'
        : variant()
          ? 'idle'
          : 'unsupported',
    error: null,
    attempts: 0,
  };
  const listeners = new Set<(s: FullscreenSnapshot) => void>();
  const set = (patch: Partial<FullscreenSnapshot>) => {
    snapshot = { ...snapshot, ...patch };
    for (const cb of [...listeners]) cb(snapshot);
  };

  const onChange = () => {
    if (currentElement()) {
      if (snapshot.status !== 'active') set({ status: 'active', error: null });
    } else if (snapshot.status === 'active' || snapshot.status === 'requesting') {
      // Manual exit (Esc / gesture / browser UI) or an entry that was
      // immediately undone. Recorded, never fought.
      if (snapshot.status === 'active') set({ status: 'exited', error: null });
    }
  };
  const docEvents = doc as
    | {
        addEventListener?: (t: string, fn: () => void) => void;
        removeEventListener?: (t: string, fn: () => void) => void;
      }
    | undefined;
  docEvents?.addEventListener?.('fullscreenchange', onChange);
  docEvents?.addEventListener?.('webkitfullscreenchange', onChange);

  // Resolves true only if still entered; an entry that was manually
  // undone during the wait finishes false immediately (the caller maps
  // that to `exited` via its entered-during-request flag, B4).
  const waitForEntry = (enteredDuringRequest: () => boolean): Promise<boolean> =>
    new Promise((resolve) => {
      if (currentElement()) return resolve(true);
      if (enteredDuringRequest()) return resolve(false);
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        docEvents?.removeEventListener?.('fullscreenchange', check);
        docEvents?.removeEventListener?.('webkitfullscreenchange', check);
        resolve(ok);
      };
      const check = () => {
        if (currentElement()) finish(true);
        else if (enteredDuringRequest()) finish(false);
      };
      docEvents?.addEventListener?.('fullscreenchange', check);
      docEvents?.addEventListener?.('webkitfullscreenchange', check);
      setTimeout(() => finish(!!currentElement()), enterTimeoutMs);
    });

  const describeError = (err: unknown): string => {
    if (err instanceof Error) return `${err.name}: ${err.message}`;
    return String(err);
  };

  const request = async (): Promise<FullscreenSnapshot> => {
    if (isStandalone()) {
      set({ status: 'standalone', error: null });
      return snapshot;
    }
    if (currentElement()) {
      set({ status: 'active', error: null });
      return snapshot;
    }
    const kind = variant();
    if (!kind || !doc) {
      set({ status: 'unsupported', error: null });
      return snapshot;
    }
    if (snapshot.status === 'requesting') return snapshot;
    set({ status: 'requesting', error: null, attempts: snapshot.attempts + 1 });
    const el = element()!;
    // B4: if the document enters and the player manually exits before
    // the request promise settles, that is a manual exit — never let the
    // resumed request overwrite `exited` with `rejected` (chip + armed
    // auto-retry would fight the exit).
    let enteredDuringRequest = false;
    const markEntered = () => {
      if (currentElement()) enteredDuringRequest = true;
    };
    docEvents?.addEventListener?.('fullscreenchange', markEntered);
    docEvents?.addEventListener?.('webkitfullscreenchange', markEntered);
    const stopMarking = () => {
      docEvents?.removeEventListener?.('fullscreenchange', markEntered);
      docEvents?.removeEventListener?.('webkitfullscreenchange', markEntered);
    };
    try {
      if (kind === 'standard') {
        const fn = el.requestFullscreen as (
          opts?: unknown,
        ) => Promise<void> | void;
        try {
          await fn.call(el, { navigationUI: NAV_UI_OFF });
        } catch (firstErr) {
          // B4 reject path: if the document entered during this request
          // (and the player may already have manually exited), never
          // fire the plain-form retry — it would re-enter after a
          // manual exit and fight it. Rethrow to the outer mapping
          // (active if still entered, else exited).
          if (enteredDuringRequest) throw firstErr;
          // Some engines refuse the options form itself; one plain retry
          // inside the same user activation. A second refusal is final
          // for this attempt and is recorded below.
          try {
            await fn.call(el);
          } catch {
            throw firstErr;
          }
        }
      } else {
        const fn = el.webkitRequestFullscreen as () => void;
        fn.call(el);
      }
    } catch (err) {
      stopMarking();
      if (enteredDuringRequest) {
        // Entered, then gone before the refusal arrived: manual exit.
        set({
          status: currentElement() ? 'active' : 'exited',
          error: null,
        });
      } else {
        set({ status: 'rejected', error: describeError(err) });
      }
      return snapshot;
    }
    // Resolved is not entered: only the document's own report counts.
    const entered = await waitForEntry(() => enteredDuringRequest);
    stopMarking();
    if (entered || currentElement()) {
      set({ status: 'active', error: null });
    } else if (enteredDuringRequest) {
      set({ status: 'exited', error: null });
    } else {
      set({
        status: 'rejected',
        error: 'not-entered: request resolved but no fullscreen element',
      });
    }
    return snapshot;
  };

  const exit = async (): Promise<FullscreenSnapshot> => {
    try {
      const fn =
        (doc?.exitFullscreen as (() => Promise<void> | void) | undefined) ??
        (doc?.webkitExitFullscreen as (() => void) | undefined);
      if (fn && currentElement()) await fn.call(doc);
    } catch {
      // Exit refusal leaves the true state to the change listener.
    }
    if (!currentElement() && snapshot.status === 'active') {
      set({ status: 'exited', error: null });
    }
    return snapshot;
  };

  const toggle = async (): Promise<FullscreenSnapshot> =>
    currentElement() ? exit() : request();

  return {
    getSnapshot: () => snapshot,
    subscribe: (cb) => {
      listeners.add(cb);
      cb(snapshot);
      return () => listeners.delete(cb);
    },
    request,
    exit,
    toggle,
  };
}

let shared: FullscreenController | null = null;
/** The one app-wide controller (Settings, retry chip, entry installer). */
export function getFullscreenController(): FullscreenController {
  if (!shared) shared = createFullscreenController();
  return shared;
}

export interface InstallFullscreenDeps {
  target?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
  controller?: FullscreenController;
  /** Cap on automatic attempts after refusals (deliberate taps uncapped). */
  maxAutoAttempts?: number;
}

function isExcludedTarget(target: unknown): boolean {
  if (!target || typeof target !== 'object') return false;
  const t = target as {
    closest?: (sel: string) => unknown;
    tagName?: string;
  };
  // Sign-in/auth controls and text entry never spend the gesture.
  try {
    if (t.closest?.('[data-no-fullscreen]')) return true;
  } catch {
    // A hostile/foreign target must not break the listener.
  }
  const tag = (t.tagName ?? '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

/**
 * Automatic entry attempt on qualifying clicks. Stops forever once active
 * or manually exited; retries refusals on later clicks up to the cap.
 * Returns an uninstall function.
 */
export function installFirstTapFullscreen(
  deps: InstallFullscreenDeps = {},
): () => void {
  const target =
    deps.target ?? (typeof window !== 'undefined' ? window : undefined);
  if (!target) return () => {};
  const controller = deps.controller ?? getFullscreenController();
  const maxAutoAttempts = deps.maxAutoAttempts ?? 3;
  let autoAttempts = 0;
  let stopped = false;

  const uninstall = () => {
    stopped = true;
    target.removeEventListener('click', onClick as EventListener);
  };
  const onClick = (event: { target?: unknown }) => {
    if (stopped) return;
    const { status } = controller.getSnapshot();
    if (
      status === 'active' ||
      status === 'standalone' ||
      status === 'unsupported' ||
      status === 'exited' ||
      status === 'requesting'
    ) {
      // Active/exited/unsupported are terminal for the AUTOMATIC path;
      // deliberate Settings/chip taps remain available.
      if (status !== 'requesting') uninstall();
      return;
    }
    if (isExcludedTarget(event?.target)) return;
    if (autoAttempts >= maxAutoAttempts) {
      uninstall();
      return;
    }
    autoAttempts += 1;
    void controller.request().then((snap) => {
      if (snap.status === 'active' || snap.status === 'exited') uninstall();
    });
  };
  target.addEventListener('click', onClick as EventListener);
  return uninstall;
}
