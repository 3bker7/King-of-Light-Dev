import { AlertTriangle, CheckCircle2, Info, MapPin, X } from 'lucide-react';
import { isVerdictToastKind, type ToastItem } from '../game/types';

interface ToastsProps {
  toasts: ToastItem[];
  muted?: boolean;
  onDismiss: (id: string) => void;
  onFocusToast?: (toast: ToastItem) => void;
}

export function Toasts({
  toasts,
  muted,
  onDismiss,
  onFocusToast,
}: ToastsProps) {
  if (toasts.length === 0) return null;

  // Amendment B1(b): Top-center stack, at most 3 visible, newest first.
  // V3.2318: portrait anchor is the measured --scene-top + 52,
  // below the menu/advisor row and clear of the in-flow advice
  // pill and the goals/provinces chips (fixed top 96 buried
  // both, and a second toast buried the menu row; a verdict
  // toast never auto-dismisses, so the burial was permanent).
  // While the goals/provinces panel or a TopBar menu layer is
  // open App mutes the stack portrait-only — hidden, never
  // dismissed — because the panel head starts at the same
  // scene-top+52; it returns undismissed on close.
  // V3.2320: App also mutes while a citizen/building/
  // kingdom card or an away/level/advisor modal is open.
  // V3.2321: and while the read-only building info
  // card (z-50 modal) is open.
  // V3.2762: muted hides in every orientation — landscape
  // toasts sat over the away modal close button (Instinct
  // 2026-12-28, 1600x813). Returns undismissed on close.
  // V3.438 Instinct: a bridge-split success was not seen. The newest
  // action verdict always renders, even if older toasts fill the stack.
  const newestAction = [...toasts].reverse().find((t) =>
    isVerdictToastKind(t.kind));
  const visibleToasts = toasts.slice(-3).reverse();
  if (newestAction && !visibleToasts.some((t) => t.id === newestAction.id)) {
    visibleToasts.unshift(newestAction);
  }

  // V3.2782: toast body passes taps through to the z-50
  // modal beneath (bank/market/... are not toast-muted and
  // their verdicts must stay visible); only the toast's own
  // navigate/dismiss buttons take taps.
  return (
    <div data-ui="toasts" className={`fixed top-14 max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)] left-1/2 -translate-x-1/2 z-[95] flex flex-col gap-2 max-w-sm w-[calc(100vw-1.5rem)] pointer-events-none ${muted ? 'hidden' : ''}`}>
      {visibleToasts.map((toast, toastIdx) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning'
              ? AlertTriangle
              : Info;
        const accentClass =
          toast.tone === 'success'
            ? 'border-[#3E9B4F] text-[#245A2F]'
            : toast.tone === 'warning'
              ? 'border-[#C44536] text-[#8E2A1F]'
              : 'border-[#C9962E] text-[#2B2118]';

        const isNavigable =
          typeof toast.focusCubeId === 'number' && Boolean(onFocusToast);

        return (
          <div
            key={toast.id}
            // V3.443 Instinct V3.440/V3.441 (third confirmation):
            // demolition verdict was never observed — toasts carried
            // no live-region role, so assistive tech (and any status
            // watch) heard nothing. Every verdict announces itself.
            role="status"
            aria-live="polite"
            className={`toast-enter pointer-events-none flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#FBF3DF] border-2 shadow-lg text-[13px] leading-5 font-extrabold ${toastIdx > 0 ? 'max-sm:portrait:hidden' : ''} ${accentClass}`}
          >
            {isNavigable ? (
              <button
                type="button"
                onClick={() => onFocusToast?.(toast)}
                className="pointer-events-auto flex-1 flex min-h-11 items-center gap-2 min-w-0 text-right hover:underline"
              >
                <MapPin className="w-4 h-4 shrink-0 text-[#14524A]" />
                <span className="leading-snug break-words min-w-0 whitespace-pre-line">{toast.message}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="leading-snug break-words min-w-0 whitespace-pre-line">{toast.message}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="pointer-events-auto min-w-11 min-h-11 flex items-center justify-center rounded-xl hover:bg-black/5 shrink-0"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
