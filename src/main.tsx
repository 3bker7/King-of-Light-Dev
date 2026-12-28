import { Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BootFirstScreen } from './components/BootFirstScreen';
import {
  awaitBootImport,
  awaitBootInit,
  bootImportHardCapMs,
  bootRetryDecision,
  bootSlowRetryDecision,
  BOOT_RETRY_RESET_MS,
  failPendingBootUnits,
  pickSmartLoadingTip,
  readBootCounter,
  recordBootUnitSettle,
  recordBootUnitStart,
  writeBootCounter,
  readKingdomSnapshot,
  yieldToScreen,
} from './components/bootMilestone';
import {
  isOnlineWorldEnabled,
  warmFirebaseAuthServices,
} from './net/firebase';
import './index.css';

/**
 * V3.86 screen-first boot. The kingdom's reception screen paints
 * before anything heavy: only then is the game itself fetched and
 * the save prepared in yielded phases, so the first screen (and its
 * refresh button) can never freeze behind initialization. Progress
 * units completed here are handed to the entry screen, which
 * continues the same honest count — it never restarts or jumps.
 */
declare global {
  interface Window {
    __noorBootUnits?: Record<string, boolean>;
    __noorBootTip?: { id: string; text: string } | null;
    __noorStateReady?: boolean;
  }
}


// V3.2813: root boundary — a render throw inside App must not
// leave a blank green screen. Plain face, reload path, save
// untouched (reload only; nothing deleted here).
class RootErrorBoundary extends Component<
  { children: ReactNode }, { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="fixed inset-0 flex items-center justify-center p-3 bg-[#14524A]" dir="rtl">
        <div role="alertdialog" aria-modal="true"
          aria-label="حصل عطل في العرض، مملكتك محفوظة"
          className="w-full max-w-[360px] rounded-2xl bg-[#FBF3DF] border-2 border-[#C9962E] shadow-2xl px-5 py-4 text-center space-y-3">
          <p className="text-sm font-extrabold text-[#2B2118]">
            حصل عطل في العرض، مملكتك محفوظة
          </p>
          <button type="button" onClick={() => window.location.reload()}
            className="min-h-11 px-4 py-2 rounded-lg bg-[#14524A] hover:bg-[#1B685E] text-white text-sm font-extrabold">
            حدّث الصفحة
          </button>
        </div>
      </div>
    );
  }
}

const root = createRoot(document.getElementById('root')!);
const units: Record<string, boolean> = {};

// One real tip for this opening, from the kingdom's actual saved
// state, never repeating the last ten — shared with the entry screen.
let recent: string[] = [];
try {
  recent = JSON.parse(localStorage.getItem('noor:recent-loading-tips') ?? '[]') as string[];
} catch { recent = []; }
const tip = pickSmartLoadingTip(
  readKingdomSnapshot(),
  Array.isArray(recent) ? recent : [],
  Math.random(),
);
if (tip) {
  try {
    localStorage.setItem(
      'noor:recent-loading-tips',
      JSON.stringify([...recent.slice(-9), tip.id]),
    );
  } catch { /* best effort */ }
}
window.__noorBootTip = tip ? { id: tip.id, text: tip.text } : null;

// V3.2701: the slow notice latches — phased-init phase
// paints now land while the App chunk may still be
// downloading, and a plain paintBoot() must not clear a
// slow warning that is still true.
let bootSlow = false;
const paintBoot = (failed = false, slow = bootSlow) =>
  root.render(
    <BootFirstScreen units={{ ...units }} tipText={tip?.text ?? null} failed={failed} slow={slow} />,
  );

// V3.405 owner hang, second gate: a hung dynamic import never
// rejects, so catch alone shows nothing. Race the IMPORT against
// a timeout; on timeout show the honest failed screen and
// auto-retry cache-busted (shared budget with the index watchdog).
// V3.408 (Instinct session): racing the WHOLE boot false-fired —
// phased init legitimately takes >8s on a slow device (his entry
// measured 17-32s), so the page reloaded itself to entry mid-boot.
// Init paints real progress per phase; it is not raced.
// V3.544 entry stall at 7% twice in one day, recovered on reload:
// the App+initializeGame chunks are ~2.4MB uncompressed, so the
// old 8s race declared failure on a merely slow connection or a
// cold cache after a deploy, and the single retry, if also slow,
// left the failed screen stuck. Slow is not hung: race 30s, and
// the shared retry budget is 2 attempts (a count, not a boolean),
// cleared only once entry is truly reached.
// Local save is never deleted and no cloud state is touched here.
const BOOT_TIMEOUT_MS = 30000;
// V3.2560: slow notice at 8s (Instinct 16.88s silent 7%);
// hard-cap/retry law unchanged.
const BOOT_SLOW_NOTICE_MS = 8000;
// V3.2294: hard cap for a truly hung import — past
// it, reject into the failed screen + bounded retry
// instead of awaiting forever at 7%.
// V3.2391: the cap adapts to the real connection
// (45s fast / 75s unknown / 120s known-slow) — a flat
// 120s stranded Instinct at 7% for ~62s and ~87s on a
// deploy transient while chunks later served in ~1s.
const BOOT_HARD_TIMEOUT_MS = bootImportHardCapMs(
  (navigator as Navigator & {
    connection?: { effectiveType?: string; downlink?: number; saveData?: boolean };
  }).connection,
);
const BOOT_RETRY_BUDGET = 2;
// V3.2537: accessing the storage globals themselves can throw
// (blocked cookies/private mode) before readBootCounter's own
// guards run — resolve each store throw-safely, once per use.
function bootStore(kind: 'session' | 'local'): Storage | null {
  try { return kind === 'session' ? sessionStorage : localStorage; }
  catch { return null; }
}
function autoRetryOnce(): boolean {
  try {
    const session = bootStore('session');
    const local = bootStore('local');
    const retries =
      readBootCounter('noor:boot-retry', session, local);
    // V3.695: budget resets after 5 minutes — a tab session that
    // spent both retries earlier must not strand a later stall.
    const lastAt =
      readBootCounter('noor:boot-retry-at', session, local);
    const decision = bootRetryDecision(retries, lastAt, Date.now());
    if (!decision.allowed) return false;
    // V3.2537: counter writes never block the reload itself.
    writeBootCounter('noor:boot-retry', decision.nextCount, session, local);
    writeBootCounter('noor:boot-retry-at', Date.now(), session, local);
    const u = new URL(location.href);
    u.searchParams.set('refresh', String(Date.now()));
    location.replace(u.toString());
    return true;
  } catch {
    return false;
  }
}

async function bootInner() {
  recordBootUnitStart('screen');
  paintBoot();
  await yieldToScreen();
  units.screen = true;
  recordBootUnitSettle('screen', 'ready');
  paintBoot();

  // V3.2735 entry performance: warm App+Auth right
  // after the reception screen paints, overlapping
  // the App+init chunk download/parse instead of
  // starting only once both settled (V3.2685) or at
  // EntryExperience mount. The warm loads auth-only
  // services (never Firestore), never subscribes
  // onAuthStateChanged and never completes redirect;
  // the entry subscription owns retry/failure. Never
  // await this: guest/save/world entry stays
  // independent of Auth.
  if (isOnlineWorldEnabled()) {
    recordBootUnitStart('auth');
    // V3.2736 diagnostic only: name the warm leg of
    // the cold auth tail (2/5 cold ~3.4s on V3.2735)
    // without awaiting it or subscribing early.
    // auth-warm is outside BOOT_UNITS: no percent,
    // gate, face, save or identity change.
    recordBootUnitStart('auth-warm');
    void warmFirebaseAuthServices().then(
      () => recordBootUnitSettle('auth-warm', 'ready'),
      () => recordBootUnitSettle('auth-warm', 'failed'),
    );
  }

  // V3.1215: past 30s the import is slow, not failed — say so and
  // keep awaiting the same download instead of reloading into the
  // newest chunks until the retry budget strands entry.
  // V3.2637: both imports still start together and settle in
  // one Promise.all; each also carries its own timing row so
  // a slow App chunk is separable from initializeGame.
  recordBootUnitStart('app');
  recordBootUnitStart('app-import');
  recordBootUnitStart('init-import');
  const appImport = import('./App.tsx');
  const initImport = import('./game/initializeGame');
  void appImport.then(
    () => recordBootUnitSettle('app-import', 'ready'),
    () => recordBootUnitSettle('app-import', 'failed'),
  );
  void initImport.then(
    () => recordBootUnitSettle('init-import', 'ready'),
    () => recordBootUnitSettle('init-import', 'failed'),
  );
  // V3.2701 entry performance: phased init depends only
  // on the save loader + gameState, never on App, so it
  // starts the moment its chunk lands and overlaps the
  // App download/parse instead of serializing after it.
  // It still starts exactly once, under the same stall
  // watchdog (V3.1226: progress resets the clock, a full
  // silent window fails into the honest failed screen +
  // bounded retry), and entry still waits for both.
  // The catch branch only keeps a late init rejection
  // handled if the App import fails first and bootInner
  // exits through that failure; the await below still
  // surfaces the rejection on the success path.
  const bootInitPromise = initImport.then(({ initializeGamePhased }) => {
    recordBootUnitStart('save-read');
    return awaitBootInit(
      (progress) => initializeGamePhased((phase) => {
        units[phase] = true;
        recordBootUnitSettle(phase, 'ready');
        if (phase === 'save-read') recordBootUnitStart('save');
        paintBoot();
        progress(phase);
      }),
      BOOT_TIMEOUT_MS,
    );
  });
  void bootInitPromise.catch(() => {});
  const [{ default: App }] = await awaitBootImport(
    Promise.all([appImport, initImport]),
    BOOT_SLOW_NOTICE_MS,
    () => { bootSlow = true; paintBoot(); },
    BOOT_HARD_TIMEOUT_MS,
  );
  units.app = true;
  recordBootUnitSettle('app', 'ready');
  paintBoot();
  await yieldToScreen();

  const bootInit = await bootInitPromise;
  window.__noorBootUnits = { ...units };
  window.__noorStateReady = true;
  root.render(<RootErrorBoundary><App bootInit={bootInit} /></RootErrorBoundary>);
  // Entry truly reached: clear the retry budget so a future hang
  // gets its own automatic retries (clearing at mount would loop).
  for (const key of ['noor:boot-retry','noor:boot-retry-at','noor:boot-slow-retry','noor:boot-slow-retry-at']) { try { sessionStorage.removeItem(key); } catch {} try { localStorage.removeItem(key); } catch {} }
}

// V3.2307 (Instinct live 16:04 EET): the failed screen stranded
// 76s at 7% — autoRetryOnce returned false with the fast budget
// spent and nothing else was scheduled; the bounded slow-retry
// lived only in the index watchdog, a no-op once React mounted.
// Same law both sides now: shared counter, cap 4, 20s delay, so a
// deploy completing moments later still lets the player in.
const BOOT_SLOW_RETRY_MS = 20000;
function scheduleSlowRetry(): void {
  try {
    const session = bootStore('session');
    const local = bootStore('local');
    const slowRetries =
      readBootCounter('noor:boot-slow-retry', session, local);
    const slowAt =
      readBootCounter('noor:boot-slow-retry-at', session, local);
    const decision = bootSlowRetryDecision(slowRetries, slowAt, Date.now());
    // V3.2537: a spent slow budget no longer strands entry with
    // no timer — wait out the same 5-minute reset, then retry
    // with a fresh count. The refresh button stays armed.
    const delay = decision.allowed
      ? BOOT_SLOW_RETRY_MS
      : Math.max(BOOT_SLOW_RETRY_MS,
          slowAt + BOOT_RETRY_RESET_MS - Date.now());
    setTimeout(() => {
      try {
        const at = Date.now();
        const next = bootSlowRetryDecision(
          readBootCounter('noor:boot-slow-retry', bootStore('session'), bootStore('local')),
          readBootCounter('noor:boot-slow-retry-at', bootStore('session'), bootStore('local')),
          at);
        writeBootCounter('noor:boot-slow-retry', next.nextCount, bootStore('session'), bootStore('local'));
        writeBootCounter('noor:boot-slow-retry-at', at, bootStore('session'), bootStore('local'));
        const u = new URL(location.href);
        u.searchParams.set('refresh', String(Date.now()));
        location.replace(u.toString());
      } catch { /* refresh button remains */ }
    }, delay);
  } catch { /* refresh button remains */ }
}

bootInner().catch(() => {
  failPendingBootUnits(['app', 'save-read', 'save']);
  // Honest failure: progress stays where it truly stopped and the
  // refresh button at the bottom is the way back in. One automatic
  // cache-busted retry first — a stale chunk must not hang entry.
  window.__noorBootUnits = { ...units };
  paintBoot(true);
  if (!autoRetryOnce()) scheduleSlowRetry();
});
