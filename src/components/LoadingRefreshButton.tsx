import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  REFRESH_HINT_AR,
  REFRESH_HINT_DELAY_MS,
  REFRESH_LABEL_AR,
  refreshHintDelayRemainingMs,
  refreshNow,
} from './loadingRefresh';

/**
 * V3.15 shared loading-screen refresh: moderate size, owner's exact
 * hint, ONE tap works immediately, at the bottom of the loading card.
 * V3.32 owner: button/animation still not working right on phone.
 * Cause: feedback depended on a React state repaint + Tailwind
 * classes during a heavy loading screen, so the dark/spinner state
 * could never paint before reload. Fix: mutate the DOM node
 * directly in the press handler (inline dark background, spinner
 * element already in the DOM shown by style, label text swapped),
 * fired on touchstart/pointerdown/click with a once-guard, spinner
 * animation from a real @keyframes in index.css. No state, no
 * generated-class dependency. Prevention:
 * tests/v332-refresh-works-test.ts.
 * V3.86: moderate bottom button, small spinner + instant darkening
 * on the first press, and the once-guard re-arms if the page is
 * still alive (blocked reload) — it can never hang dead.
 * V3.217: reload starts in the same tick as the press (touchstart /
 * pointerdown), no frame/timer wait — same second, owner order.
 */
export function LoadingRefreshButton({ dark = true }: { dark?: boolean }) {
  const started = useRef(false);
  // V3.2394: hint waits 30 real seconds from navigation; the
  // button below is armed from the first second regardless.
  const [hintVisible, setHintVisible] = useState(
    () =>
      typeof performance !== 'undefined' &&
      performance.now() >= REFRESH_HINT_DELAY_MS,
  );
  useEffect(() => {
    if (hintVisible) return;
    const timer = window.setTimeout(
      () => setHintVisible(true),
      refreshHintDelayRemainingMs(performance.now()),
    );
    return () => window.clearTimeout(timer);
  }, [hintVisible]);
  const start = (e: { currentTarget: HTMLButtonElement }) => {
    if (started.current) return;
    started.current = true;
    const btn = e.currentTarget;
    btn.style.background = '#5C3D10';
    btn.style.color = '#FBF3DF';
    btn.setAttribute('aria-busy', 'true');
    const spinner = btn.querySelector<HTMLElement>('[data-refresh-spinner]');
    if (spinner) spinner.style.display = 'inline-block';
    const icon = btn.querySelector<HTMLElement>('[data-refresh-icon]');
    if (icon) icon.style.display = 'none';
    const label = btn.querySelector<HTMLElement>('[data-refresh-label]');
    if (label) label.textContent = 'جارٍ التحديث…';
    const restore = () => {
      started.current = false;
      btn.style.background = '';
      btn.style.color = '';
      btn.removeAttribute('aria-busy');
      if (spinner) spinner.style.display = 'none';
      if (icon) icon.style.display = 'inline-flex';
      if (label) label.textContent = REFRESH_LABEL_AR;
    };
    if (!refreshNow()) { restore(); return; }
    // Still on this page after the guard window => reload never
    // happened; give the king his button back instead of a dead one.
    window.setTimeout(restore, 3200);
  };
  return (
    <div className="mt-4 flex flex-col items-center gap-2 text-center">
      <button
        type="button"
        data-no-fullscreen="true"
        aria-label={REFRESH_LABEL_AR}
        onTouchStart={start}
        onPointerDown={start}
        onClick={start}
        className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold shadow active:scale-90 ${
          dark
            ? 'bg-[#C9962E] text-[#2B2118]'
            : 'bg-emerald-800 text-amber-50'
        }`}
      >
        <span
          data-refresh-spinner
          className="refresh-spin"
          style={{
            display: 'none',
            width: 14,
            height: 14,
            borderRadius: '50%',
            border: '2px solid rgba(251,243,223,.4)',
            borderTopColor: '#FBF3DF',
          }}
        />
        <span data-refresh-icon style={{ display: 'inline-flex' }}>
          <RefreshCw className="h-4 w-4" />
        </span>
        <span data-refresh-label>{REFRESH_LABEL_AR}</span>
      </button>
      <p
        aria-hidden={!hintVisible}
        style={{ visibility: hintVisible ? 'visible' : 'hidden' }}
        className={`max-w-xs text-xs font-semibold leading-relaxed ${
          dark ? 'text-[#FBF3DF]/70' : 'text-stone-600'
        }`}
      >
        {REFRESH_HINT_AR}
      </p>
    </div>
  );
}
