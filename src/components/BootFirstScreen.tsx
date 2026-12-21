import { GAME_VERSION } from '../game/updateGuard';
import { entryProgressDetail } from './bootMilestone';
import { LoadingRefreshButton } from './LoadingRefreshButton';

/**
 * V3.86 — the first screen the king sees, painted BEFORE the kingdom
 * itself is prepared. It is a message from the kingdom to its king:
 * belonging and reassurance, one real tip chosen from his actual
 * kingdom, exact progress from completed reception affairs, and the
 * moderate refresh button at the bottom. No technical words.
 */
export function BootFirstScreen({
  units,
  tipText,
  failed,
  slow,
}: {
  units: Partial<Record<string, boolean>>;
  tipText: string | null;
  failed?: boolean;
  slow?: boolean;
}) {
  const detail = entryProgressDetail(units);
  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center overflow-hidden px-5 py-6"
      style={{
        background:
          'linear-gradient(180deg, #08231F 0%, #0E3A34 34%, #7A4E1D 72%, #C9962E 100%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="شاشة دخول نور الشعب"
    >
      <div className="mt-6 text-center">
        <div className="text-sm font-bold tracking-wide text-[#FFE9A8]/90">
          لعبة بناء وإدارة مملكة اقتصادية
        </div>
        <h1 className="mt-1 bg-gradient-to-b from-[#FFE9A8] via-[#F5C04E] to-[#C9962E] bg-clip-text text-6xl font-extrabold leading-tight text-transparent">
          نور الشعب
        </h1>
        <p className="mt-2 text-base font-semibold text-[#FBF3DF]/90">
          مملكة تُبنى بالعدل والعمل — وشعبٌ يختار حاكمه
        </p>
      </div>

      <div className="mt-7 w-full max-w-md rounded-2xl border border-[#C9962E]/40 bg-[#0A2A25]/95 p-5 shadow-[0_18px_50px_rgba(0,0,0,0.5)]">
        <div className="flex items-end justify-between">
          <div className="text-sm font-bold text-[#FBF3DF]">
            {failed
              ? 'تعثر فتح أبواب المملكة يا مولاي'
              : 'مملكتك تستيقظ لاستقبالك يا مولاي…'}
          </div>
          <div className="tabular-nums-latin text-2xl font-extrabold text-[#F5C04E]">
            {detail.percent}%
          </div>
        </div>
        <div
          className="mt-3 h-3 overflow-hidden rounded-full bg-black/40"
          role="progressbar"
          aria-valuenow={detail.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="تقدم الاستقبال"
        >
          <div
            className="entry-progress-fill relative h-full overflow-hidden rounded-full bg-gradient-to-l from-[#C9962E] to-[#F5C04E] transition-[width] duration-200 ease-out"
            style={{ width: `${detail.percent}%` }}
          >
            <span className="absolute inset-0 animate-pulse bg-white/25" aria-hidden="true" />
          </div>
        </div>
        <p className="mt-3 text-center text-xs font-bold text-[#FBF3DF]/70">
          أنجزنا {detail.doneUnits} من {detail.totalUnits} من شؤون الاستقبال
        </p>
        {failed && (
          <p className="mt-2 text-center text-sm font-bold leading-relaxed text-[#F5C04E]">
            شعبك بانتظارك خلف الباب — اضغط تحديث عشان تدخل مملكتك.
          </p>
        )}
        {slow && !failed && (
          <p className="mt-2 text-center text-sm font-bold leading-relaxed text-[#F5C04E]">
            التحميل بطيء — لسه شغال، استنى شوية.
          </p>
        )}
        {tipText && (
          <p className="mt-4 rounded-xl bg-black/25 px-4 py-3 text-center text-sm font-semibold leading-relaxed text-[#FFE9A8]">
            {tipText}
          </p>
        )}
      </div>

      <div className="mt-auto w-full max-w-md border-t border-[#C9962E]/25 pt-1">
        <LoadingRefreshButton />
      </div>
      {/* V3.878 (Instinct live, twice): this first screen — including
          its failed state — carried no version, so a stuck player
          could not name the build that failed. Same pinned corner
          stamp as the entry screen and in-game. */}
      <div
        className="boot-build-stamp pointer-events-none absolute bottom-2 left-2 z-10 text-xs font-semibold text-[#FBF3DF]/75"
        dir="ltr"
      >
        إصدار {GAME_VERSION}
      </div>
    </div>
  );
}
