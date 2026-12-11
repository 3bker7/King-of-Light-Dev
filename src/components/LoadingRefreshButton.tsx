import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { REFRESH_HINT_AR, REFRESH_LABEL_AR, refreshNow } from './loadingRefresh';

/**
 * V3.15 shared loading-screen refresh: moderate size, owner's exact
 * hint, ONE tap works immediately, at the bottom of the loading card.
 * V3.28: animation starts on pointerdown (instant feedback, before
 * click), state is set before reload, icon spins + button pulses.
 * V3.30: owner could not SEE it — on press the button instantly
 * turns DARK with a small loading spinner inside, held ~350ms.
 */
export function LoadingRefreshButton({ dark = true }: { dark?: boolean }) {
  const [refreshing, setRefreshing] = useState(false);
  const start = () => {
    if (refreshing) return;
    setRefreshing(true);
    refreshNow();
  };
  return (
    <div className="mt-4 flex flex-col items-center gap-2 text-center">
      <button
        type="button"
        data-no-fullscreen="true"
        aria-label={REFRESH_LABEL_AR}
        aria-busy={refreshing}
        disabled={refreshing}
        onPointerDown={start}
        onClick={start}
        className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold shadow transition-colors duration-75 active:scale-90 ${
          refreshing
            ? 'bg-[#5C3D10] text-amber-50'
            : dark
              ? 'bg-[#C9962E] text-[#2B2118] hover:brightness-110'
              : 'bg-emerald-800 text-amber-50 hover:bg-emerald-700'
        }`}
      >
        {refreshing ? (
          <span data-refresh-spinner className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-amber-50/40 border-t-amber-50" />
        ) : (
          <RefreshCw className="h-4 w-4" />
        )}
        {refreshing ? 'جارٍ الريفريش…' : REFRESH_LABEL_AR}
      </button>
      <p
        className={`max-w-xs text-xs font-semibold leading-relaxed ${
          dark ? 'text-[#FBF3DF]/70' : 'text-stone-600'
        }`}
      >
        {REFRESH_HINT_AR}
      </p>
    </div>
  );
}
