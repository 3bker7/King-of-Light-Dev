import { Maximize, Minimize, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getFullscreenController,
  type FullscreenSnapshot,
} from './fullscreen';

/**
 * Visible fullscreen state + deliberate re-entry (defect 4 of 4).
 * The Settings row always shows the true state and the one tap that
 * changes it; the retry chip appears only after a refused automatic
 * attempt, is dismissible, and never re-prompts on its own.
 */

function useFullscreenSnapshot(): FullscreenSnapshot {
  const [snap, setSnap] = useState<FullscreenSnapshot>(() =>
    getFullscreenController().getSnapshot(),
  );
  useEffect(() => getFullscreenController().subscribe(setSnap), []);
  return snap;
}

const STATUS_AR: Record<FullscreenSnapshot['status'], string> = {
  active: 'ملء الشاشة مفعّل — شريط المتصفح غير ظاهر.',
  standalone: 'أنت تلعب من الشاشة الرئيسية كتطبيق — بلا شريط متصفح.',
  idle: 'ملء الشاشة غير مفعّل بعد.',
  requesting: 'جارٍ تفعيل ملء الشاشة…',
  rejected: 'المتصفح رفض ملء الشاشة في المحاولة الأخيرة.',
  exited: 'خرجت من ملء الشاشة — لن نعيده إلا بضغطك.',
  unsupported:
    'جهازك ما بيسمحش بملء الشاشة من هنا.',
};

export function FullscreenSettingsRow() {
  const snap = useFullscreenSnapshot();
  const controller = getFullscreenController();
  const canToggle =
    snap.status === 'active' ||
    snap.status === 'idle' ||
    snap.status === 'rejected' ||
    snap.status === 'exited';
  return (
    <div
      data-no-fullscreen="true"
      onClick={(e) => e.stopPropagation()}
      className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-[#2B2118]">
          {snap.status === 'active' ? (
            <Minimize className="w-4 h-4 text-[#14524A]" />
          ) : (
            <Maximize className="w-4 h-4 text-[#14524A]" />
          )}
          <span>ملء الشاشة</span>
        </div>
        {canToggle && (
          <button
            type="button"
            aria-label="تبديل ملء الشاشة"
            aria-pressed={snap.status === 'active'}
            aria-describedby="fullscreen-status"
            data-no-fullscreen="true"
            onClick={(e) => {
              e.stopPropagation();
              void controller.toggle();
            }}
            className="min-h-11 px-3 py-1.5 rounded-xl text-xs font-extrabold bg-[#14524A] text-white hover:bg-[#1B685E] transition-colors"
          >
            {snap.status === 'active' ? '✓ ' : ''}
            {snap.status === 'active'
              ? 'الخروج من ملء الشاشة'
              : snap.status === 'rejected'
                ? 'إعادة المحاولة'
                : 'تفعيل ملء الشاشة'}
          </button>
        )}
      </div>
      <p
        id="fullscreen-status"
        className="text-xs font-bold leading-relaxed text-[#6F5C43]"
      >
        {STATUS_AR[snap.status]}
      </p>
      {(snap.status === 'unsupported' || snap.status === 'rejected') && (
        <p className="text-xs font-bold leading-relaxed text-[#6F5C43]">
          لشاشة كاملة: أضف اللعبة للشاشة الرئيسية وافتحها من أيقونتها.
        </p>
      )}
    </div>
  );
}

export function FullscreenRetryChip() {
  const snap = useFullscreenSnapshot();
  const [dismissedFor, setDismissedFor] = useState(-1);
  if (snap.status !== 'rejected' || dismissedFor === snap.attempts) {
    return null;
  }
  const controller = getFullscreenController();
  return (
    // B1+B2 (senior review): the whole chip is excluded from the window
    // installer and stops propagation, so dismiss/retry clicks can never
    // bubble into an automatic attempt. Geometry: right-anchored above
    // the 56px dock, width capped at min(272px, 100vw-136px) so its left
    // edge stays >=128px on 320/360/390 portrait — clear of the developer
    // chip (left-2 bottom-[92px], ~110 wide) — wrapping to two rows
    // instead of overflowing; z-20 yields under the z-30 dev chip,
    // Inspector/build sheets and dock, and under z-50 modals.
    <div
      data-no-fullscreen="true"
      onClick={(e) => e.stopPropagation()}
      data-ui="fullscreen-chip"
      className="fixed right-[max(0.5rem,env(safe-area-inset-right))] bottom-[calc(64px+env(safe-area-inset-bottom))] z-20 box-border flex w-[min(272px,calc(100dvw-136px-env(safe-area-inset-left)-env(safe-area-inset-right)))] max-w-[calc(100dvw-1rem)] flex-wrap items-center gap-2 rounded-2xl border border-[#C9962E] bg-[#0E3A34]/95 px-3 py-2 shadow-lg"
    >
      <span className="min-w-[104px] flex-1 text-xs font-extrabold leading-snug text-[#FBF3DF]">
        شريط المتصفح ما زال ظاهراً
      </span>
      <button
        type="button"
        aria-label="إغلاق"
        data-no-fullscreen="true"
        onClick={(e) => {
          e.stopPropagation();
          setDismissedFor(snap.attempts);
        }}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#FBF3DF]/70"
      >
        <X className="h-4 w-4" />
      </button>
      <button
        type="button"
        data-no-fullscreen="true"
        onClick={(e) => {
          e.stopPropagation();
          void controller.request();
        }}
        className="min-h-11 rounded-xl bg-[#C9962E] px-3 py-1.5 text-xs font-extrabold text-[#2B2118]"
      >
        تفعيل ملء الشاشة
      </button>
    </div>
  );
}
