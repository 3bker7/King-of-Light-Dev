import { useEffect, useRef, useState } from 'react';
import { Activity, Gauge } from 'lucide-react';

/**
 * Performance tools (owner, 2026-12-05) — FPS readout for ALL players.
 *
 * FPS: a self-contained sampler (its own requestAnimationFrame loop,
 * deliberately NOT wired into WorldCanvas internals) reporting the
 * app's real frame cadence as a rolling 1-second FPS, with an honest
 * band label derived from the number. It runs ONLY while a consumer
 * is mounted — the Settings «الأداء» section or the in-play overlay
 * chip — and stops the moment it unmounts. Purely local: ZERO
 * network requests.
 *
 * Ping was REMOVED by the owner's decision (2026-12-05 15:51): a
 * per-player ping spends Firestore reads from the shared Spark quota
 * (and hosting capacity for guests) — at player scale that cost is
 * real, so there is no ping anywhere in the client. The separate
 * developer-only hourly server dot in Settings is unaffected (one
 * request per hour on the developer's own account, his design).
 */

export function useFpsSampler(active: boolean): number | null {
  const [fps, setFps] = useState<number | null>(null);
  const stateRef = useRef({ frames: 0, windowStart: 0, raf: 0 });

  useEffect(() => {
    if (!active) {
      setFps(null);
      return;
    }
    const s = stateRef.current;
    s.frames = 0;
    s.windowStart = performance.now();
    let stopped = false;
    const tick = (now: number) => {
      if (stopped) return;
      s.frames += 1;
      const elapsed = now - s.windowStart;
      if (elapsed >= 1000) {
        setFps(Math.round((s.frames * 1000) / elapsed));
        s.frames = 0;
        s.windowStart = now;
      }
      s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
    return () => {
      stopped = true;
      cancelAnimationFrame(s.raf);
    };
  }, [active]);

  return fps;
}

export function fpsBandLabel(fps: number | null): string {
  if (fps === null) return 'جارٍ القياس…';
  if (fps >= 50) return 'سلس';
  if (fps >= 30) return 'متوسط';
  return 'بطيء';
}

/**
 * The «الأداء» section inside Settings — visible to every player.
 * FPS only (zero requests); sampling runs only while mounted.
 */
export function PerfSection({
  overlayEnabled,
  onToggleOverlay,
}: {
  overlayEnabled: boolean;
  onToggleOverlay: () => void;
}) {
  const fps = useFpsSampler(true);

  return (
    <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5">
      <div className="flex items-center gap-2 text-xs font-extrabold text-[#2B2118]">
        <Activity className="w-4 h-4 text-[#14524A]" />
        <span>الأداء</span>
      </div>

      <div className="flex items-center justify-between text-[11px] font-bold text-[#2B2118]">
        <span className="flex items-center gap-1.5">
          <Gauge className="w-3.5 h-3.5 text-[#8A7759]" />
          معدل الإطارات (FPS)
        </span>
        <span>
          {fps === null ? '…' : fps} · {fpsBandLabel(fps)}
        </span>
      </div>

      <div className="flex items-center justify-between pt-1 border-t border-[#E3D3AC]">
        <span className="text-[11px] font-bold text-[#2B2118]">
          إظهار الأداء أثناء اللعب
        </span>
        <button
          type="button"
          onClick={onToggleOverlay}
          className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
            overlayEnabled
              ? 'bg-[#14524A] text-white hover:bg-[#1B685E]'
              : 'bg-[#E5D5B2] text-[#5D4C34]'
          }`}
        >
          {overlayEnabled ? 'مفعّل' : 'مخفي'}
        </button>
      </div>
    </div>
  );
}

/**
 * The optional in-play overlay chip (player-chosen, default OFF; NOT
 * part of the header). FPS only, sampled locally while ON. Sits in
 * the bottom-right corner — clear of the header, the canvas chips,
 * the floating toolbar lane and the bottom dock.
 */
export function PerfOverlayChip() {
  const fps = useFpsSampler(true);

  return (
    <div className="fixed right-2 bottom-[70px] sm:bottom-3 z-30 px-2 py-1 rounded-lg bg-black/55 text-white text-[10px] font-bold flex items-center gap-1.5 pointer-events-none">
      <Gauge className="w-3 h-3" />
      <span>{fps === null ? '… FPS' : `${fps} FPS`}</span>
      <span className="opacity-70">{fpsBandLabel(fps)}</span>
    </div>
  );
}
