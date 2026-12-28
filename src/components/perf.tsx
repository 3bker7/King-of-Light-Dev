import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Activity, ChevronDown, Gauge } from 'lucide-react';
import {
  QUALITY_MODE_NAMES_AR,
  QUALITY_TIER_NAMES_AR,
  graphicsQualityView,
  type QualityMode,
  type QualityTier,
} from '../game/qualityGovernor';
import { qualityMenuViewportLeft } from './headerLayout';
import { GAME_VERSION } from '../game/updateGuard';
import {
  FPS_MEASURING_DEADLINE_MS,
  FPS_STATS_MAX_STALE_MS,
  fpsDisplayState,
  getLastFramePacingStats,
  type CachedFramePacing,
  type FramePacingStats,
  type FpsDisplay,
} from '../game/framePacing';
import { getRenderDiagnostics } from '../world3d/renderDiagnostics';
import {
  buildPerfExport,
  evaluate30FpsBudget,
  getPerfRecorder,
  startPerfRecorder,
} from '../game/perfRecorder';

export type { FpsDisplay };

/** V3.2702 developer-only per-pass draw segment:
 *  group calls/triangles/objects for one render pass
 *  of the last exact shadow frame. */
function sceneDrawPassSegment(
  label: string,
  pass: {
    totalCalls: number;
    totalTriangles: number;
    groups: Record<string, {
      calls: number; triangles: number; objects: number;
    }>;
  } | undefined,
): string {
  if (!pass) return `${label} -`;
  const g = (name: string) => {
    const t = pass.groups[name];
    return t ? `${name} ${t.calls}/${t.triangles}/${t.objects}` : `${name} -`;
  };
  return `${label} ${pass.totalCalls}/${pass.totalTriangles} ` +
    ['terrain', 'static', 'population', 'effects', 'unclassified']
      .map(g).join(' ');
}

/** V3.2720 developer-only static-owner segment:
 *  owner calls/triangles for one pass of the last exact
 *  shadow frame (mainPass) or non-shadow frame. */
function staticOwnersSegment(
  label: string,
  owners: Record<string, {
    calls: number; triangles: number;
  }> | undefined,
): string {
  if (!owners) return `${label} -`;
  const names = [
    'wilderness', 'provinceRoads', 'boundary', 'buildings',
    'provinceDress', 'camp', 'privatePennant', 'bankPennant',
    'embassy', 'bridge', 'streetLamps', 'cemetery',
    'neighbour', 'decreeBanner', 'other',
  ];
  return `${label} ` + names.map((n) => {
    const t = owners[n];
    return t ? `${n} ${t.calls}/${t.triangles}`
      : `${n} -`;
  }).join(' ');
}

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

export function useFpsSampler(active: boolean): FpsDisplay {
  // ONE FPS source (triple agreement, 2026-12-09): the engine's
  // presented-frame pacing. The old separate rAF sampler counted
  // callbacks even while the world render was throttled/suspended,
  // so the chip hallucinated a high FPS over a heavy screen.
  const entry = useFramePacingEntry();
  const pacing = entry?.stats ?? null;
  const statsAgeMs = entry ? Math.max(0, performance.now() - entry.publishedAtMs) : Infinity;
  const suspended = !!pacing && pacing.renderSuspended && statsAgeMs <= FPS_STATS_MAX_STALE_MS;
  // V3.2383: presentedFps 0 = unmeasured current second (older
  // samples remain); not usable, so the measuring watchdog runs
  // and the label can reach honest unavailable instead of «بطيء».
  const usable = !!pacing && !pacing.renderSuspended && pacing.frames > 0 &&
    pacing.presentedFps > 0 &&
    statsAgeMs <= FPS_STATS_MAX_STALE_MS;
  const [deadlinePassed, setDeadlinePassed] = useState(false);
  // Re-evaluate staleness while mounted: if publishes stop, the
  // last number must expire instead of posing as current.
  const [, setStaleTick] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setStaleTick((n) => n + 1), 500);
    return () => window.clearInterval(id);
  }, [active]);
  useEffect(() => {
    if (!active || usable || suspended) {
      setDeadlinePassed(false);
      return;
    }
    const id = window.setTimeout(
      () => setDeadlinePassed(true),
      FPS_MEASURING_DEADLINE_MS
    );
    return () => window.clearTimeout(id);
  }, [active, usable, suspended]);
  // Three explicit states: suspended by a heavy window reads
  // «معلّق بسبب نافذة» however long it lasts; a real failure
  // (no/stale/zero-sample stats past the watchdog) reads
  // unavailable; only fresh presented frames show a number.
  return fpsDisplayState(
    pacing,
    deadlinePassed ? FPS_MEASURING_DEADLINE_MS : 0,
    active,
    { statsAgeMs }
  );
}

/** Latest pacing entry: seeded from the module last-stats cache
 *  so a late subscriber sees the current state immediately,
 *  then kept current by the broadcast. */
export function useFramePacingEntry(): CachedFramePacing | null {
  const [entry, setEntry] = useState<CachedFramePacing | null>(
    () => getLastFramePacingStats(performance.now())
  );
  useEffect(() => {
    setEntry(getLastFramePacingStats(performance.now()));
    const onPacing = () =>
      setEntry(getLastFramePacingStats(performance.now()));
    window.addEventListener('noor:frame-pacing', onPacing);
    return () => window.removeEventListener('noor:frame-pacing', onPacing);
  }, []);
  return entry;
}

export function useFramePacing(): FramePacingStats | null {
  return useFramePacingEntry()?.stats ?? null;
}

export function fpsBandLabel(fps: FpsDisplay): string {
  // V3.2383 defense: a zero/non-finite number is unmeasured,
  // never a «بطيء» verdict (fpsDisplayState already refuses it).
  if (fps === null || (typeof fps === 'number' &&
      (!Number.isFinite(fps) || fps <= 0))) return 'جارٍ القياس…';
  if (fps === 'suspended') return 'معلّق بسبب نافذة';
  if (fps === 'unavailable') return 'غير متاح مؤقتًا';
  if (fps >= 50) return 'سلس';
  if (fps >= 30) return 'متوسط';
  return 'بطيء';
}

/**
 * The «الأداء» section inside Settings — visible to every player.
 * FPS only (zero requests); sampling runs only while mounted.
 * The quality control lives here next to the FPS readout, so the
 * player sees the number and the control that governs it together.
 * `fps` comes from App's shared sampler — the same number the
 * governor acts on; when omitted the section samples for itself.
 */
export function PerfSection({
  overlayEnabled,
  onToggleOverlay,
  fps: fpsProp,
  qualityMode,
  onQualityModeChange,
  effectiveTier,
  developerMode,
}: {
  overlayEnabled: boolean;
  onToggleOverlay: () => void;
  fps?: FpsDisplay;
  qualityMode?: QualityMode;
  onQualityModeChange?: (mode: QualityMode) => void;
  effectiveTier?: QualityTier;
  /** V3.1028: raw measurement numbers render only in developer
   *  mode; the player face reads the plain band. */
  developerMode?: boolean;
}) {
  const ownFps = useFpsSampler(fpsProp === undefined);
  const fps = fpsProp !== undefined ? fpsProp : ownFps;
  // V3.795: the raw English render-diagnostic line no longer shows
  // on the player's face (no technical wording for players); the
  // diagnostics stay internal/exportable. This tick only refreshes
  // the presented-frame stats below while Settings is open.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 500);
    return () => window.clearInterval(id);
  }, []);
  const modes: QualityMode[] = ['auto', 'high', 'medium', 'low'];
  // V3.90 independent measurement (presented frames via double-rAF,
  // long tasks, memory when the browser exposes it). Started here
  // too so Settings alone is enough; App also starts it at mount.
  startPerfRecorder();
  const rec = getPerfRecorder();
  const presented = rec.presentedStats();
  const longTasks = rec.longTaskStats();
  const budget = evaluate30FpsBudget(presented);
  const [exportMsg, setExportMsg] = useState('');
  const exportPerfJson = () => {
    const payload = buildPerfExport(rec, {
      gameVersion: GAME_VERSION,
      exportedAtIso: new Date().toISOString(),
      userAgent: navigator.userAgent,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight,
        devicePixelRatio: window.devicePixelRatio || 1,
        coarsePointer:
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(pointer: coarse)').matches,
      },
      enginePacing: getLastFramePacingStats(performance.now())?.stats ?? null,
      qualityMode: qualityMode ?? 'auto',
      qualityTier: effectiveTier ?? -1,
      visualDiagnostics: getRenderDiagnostics(),
    });
    const json = JSON.stringify(payload, null, 2);
    try {
      localStorage.setItem('noor:perf-last-export', json);
    } catch {
      // Storage full/blocked: the download below still saves it.
    }
    try {
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `noor-perf-${GAME_VERSION}-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setExportMsg('تم حفظ ملف القياس على الجهاز.');
    } catch {
      setExportMsg('حُفظ القياس داخل اللعبة؛ تعذّر تنزيل الملف هنا.');
    }
  };

  return (
    <div className="p-3 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] space-y-2.5">
      <div className="flex items-center gap-2 text-xs font-extrabold text-[#2B2118]">
        <Activity className="w-4 h-4 text-[#14524A]" />
        <span>الأداء</span>
      </div>

      <div className="flex items-center justify-between text-xs font-bold text-[#2B2118]">
        <span className="flex items-center gap-1.5">
          <Gauge className="w-3.5 h-3.5 text-[#8A7759]" />
          سلاسة اللعب
        </span>
        <span>
          {developerMode && typeof fps === 'number'
            ? `${fps} · ${fpsBandLabel(fps)}`
            : fpsBandLabel(fps)}
        </span>
      </div>
      <div className="flex items-center justify-between text-xs font-bold text-[#8A7759]" dir="ltr">
        <span>{GAME_VERSION}</span>
        <span>نسخة اللعبة</span>
      </div>
      {/* V3.90: presented-frame measurement, independent of the
          engine JS tick. 30 FPS is a proposed budget, not a claim. */}
      <div className="pt-1 border-t border-[#E3D3AC] space-y-1.5">
        {/* V3.1028 Instinct defect: the raw counters (smoothness
            number, freeze/slowness counts growing while standing)
            sat on the player's face. They render only in developer
            mode now; the player reads the plain band above and the
            budget line below, and the detailed numbers stay in the
            exported measurement file. */}
        {developerMode && (
          <>
            <div className="flex items-center justify-between text-xs font-bold text-[#2B2118]">
              <span>سلاسة الحركة — صور في الثانية</span>
              <span dir="ltr">
                {presented.presentedFrames > 0
                  ? `${presented.presentedFps}`
                  : 'جارٍ القياس…'}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-[#8A7759]">
              <span>مرات التقطيع</span>
              <span>{presented.freezesOver100Ms}</span>
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-[#8A7759]">
              <span>مرات البطء</span>
              <span>
                {longTasks.available ? longTasks.count : 'مش بتتقاس هنا'}
              </span>
            </div>
          </>
        )}
        <p className="text-xs leading-relaxed font-bold text-[#8A7759]">
          {budget.meetsP95 === null
            ? 'القياس لسه بيكمل على جهازك.'
            : budget.meetsP95
              ? 'جهازك داخل حد السرعة المقترح.'
              : 'جهازك خارج حد السرعة المقترح.'}
        </p>
        <button
          type="button"
          onClick={exportPerfJson}
          className="w-full min-h-11 py-1.5 rounded-xl text-xs font-extrabold bg-[#14524A] text-white hover:bg-[#1B685E] transition-colors"
        >
          حفظ قياس الأداء
        </button>
        {exportMsg && (
          <p className="text-xs font-bold text-[#14524A]">{exportMsg}</p>
        )}
      </div>

      {qualityMode && onQualityModeChange && effectiveTier !== undefined && (
        <div className="pt-1 border-t border-[#E3D3AC] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-[#2B2118]">
            <span>جودة الرسوم</span>
            <span>
              {QUALITY_TIER_NAMES_AR[effectiveTier]}
              {qualityMode === 'auto' ? ' (تلقائي)' : ' (يدوي)'}
            </span>
          </div>
          <div className="flex rounded-xl overflow-hidden border border-[#E3D3AC]">
            {modes.map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={qualityMode === mode}
                onClick={() => onQualityModeChange(mode)}
                className={`flex-1 min-h-11 py-1.5 text-xs font-extrabold transition-colors ${
                  qualityMode === mode
                    ? 'bg-[#14524A] text-white'
                    : 'bg-[#EFE2C2] text-[#5D4C34] hover:bg-[#E4D1A5]'
                }`}
              >
                {qualityMode === mode ? '✓ ' : ''}{QUALITY_MODE_NAMES_AR[mode]}
              </button>
            ))}
          </div>
          {graphicsQualityView(qualityMode, effectiveTier).linesAr.map(
            (line) => (
              <p
                key={line}
                className="text-xs leading-relaxed font-bold text-[#8A7759]"
              >
                {line}
              </p>
            )
          )}
        </div>
      )}

      <div className="flex items-center justify-between pt-1 border-t border-[#E3D3AC]">
        <span className="text-xs font-bold text-[#2B2118]">
          إظهار الأداء أثناء اللعب
        </span>
        <button
          type="button"
          aria-label="إظهار الأداء أثناء اللعب"
          aria-pressed={overlayEnabled}
          onClick={onToggleOverlay}
          className={`min-h-11 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-colors ${
            overlayEnabled
              ? 'bg-[#14524A] text-white hover:bg-[#1B685E]'
              : 'bg-[#E5D5B2] text-[#5D4C34]'
          }`}
        >
          {overlayEnabled ? '✓ ' : ''}{overlayEnabled ? 'مفعّل' : 'مخفي'}
        </button>
      </div>
    </div>
  );
}

/**
 * The header FPS chip (owner addition, 2026-12-06 11:37 — his own
 * explicit exception to the 4-stats header rule). A small square chip
 * in the header showing the LIVE FPS number from App's shared sampler
 * (the same rAF sampler the governor reads, by construction). The
 * number updates on the sampler's cadence (~1 sample/sec at the
 * display window — never per frame) and measuring it is purely local:
 * ZERO network / Firestore cost.
 *
 * Tapping the chip opens the quality choices (تلقائي / عالي / متوسط /
 * منخفض) wired to the SAME override the Settings «الأداء» control
 * sets — App's one `handleQualityModeChange`, persisted as
 * `noor:quality-mode` — so the two controls can never disagree (one
 * source of truth: App's `qualityMode` state). Menu open state is
 * controlled by TopBar so the panel-exclusivity law holds: opening
 * this menu closes the header's other menus and vice versa.
 */
export function FpsChip({
  fps,
  developerMode = false,
  qualityMode,
  effectiveTier,
  onQualityModeChange,
  menuOpen,
  onMenuToggle,
  onMenuClose,
}: {
  fps: FpsDisplay;
  developerMode?: boolean;
  qualityMode: QualityMode;
  effectiveTier: QualityTier;
  onQualityModeChange: (mode: QualityMode) => void;
  menuOpen: boolean;
  onMenuToggle: () => void;
  onMenuClose: () => void;
}) {
  const modes: QualityMode[] = ['auto', 'high', 'medium', 'low'];
  // Header-menus3 fix round (senior review B1): the chip is NOT at
  // the viewport's right edge where it remains visible (landscape /
  // tablet / desktop) — vitals + stock precede it in the RTL row —
  // so no fixed left-0/right-0/centred anchor can keep the 224px
  // menu on screen at 480/640px extremes or with the developer
  // badge. Measure the chip's real rect and clamp the menu inside
  // the viewport (8px margin) instead; re-measured on every render
  // while open (value/FPS changes can shift the chip) and on
  // resize/orientation change. Layout effect: placed before paint.
  const chipRef = useRef<HTMLDivElement>(null);
  const [menuLeft, setMenuLeft] = useState<number | null>(null);
  useLayoutEffect(() => {
    if (!menuOpen) return;
    const place = () => {
      const el = chipRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const menuWidth = Math.min(224, window.innerWidth - 16);
      const left =
        qualityMenuViewportLeft(rect.right, window.innerWidth, menuWidth) -
        rect.left;
      setMenuLeft((prev) =>
        prev !== null && Math.abs(prev - left) < 0.5 ? prev : left
      );
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('orientationchange', place);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('orientationchange', place);
    };
  });
  return (
    <div
      ref={chipRef}
      className="relative shrink-0 max-sm:portrait:hidden"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          onMenuClose();
        }
      }}
    >
      {/* V3.2390: base min-h-11 beat landscape h-[36px]
          (min-height wins), so the chip visual was 44
          filling the landscape header and its after ±4
          band spilled onto the ticker below. The landscape
          min-h-[36px] mirrors the stock/vitals sibling
          band: visual 36 + after ±4 = 44 touch inside
          the 44 header. Height-only, widths unchanged. */}
      <button
        type="button"
        onClick={onMenuToggle}
        aria-haspopup="listbox"
        aria-expanded={menuOpen}
        aria-controls="quality-listbox"
        aria-label={developerMode && typeof fps === 'number'
          ? `معدل الإطارات: ${fps} — جودة الرسوم: ${QUALITY_MODE_NAMES_AR[qualityMode]}`
          : `سلاسة اللعب: ${fpsBandLabel(fps)} — جودة الرسوم: ${QUALITY_MODE_NAMES_AR[qualityMode]}`}
        title="سرعة اللعبة — اضغط لاختيار جودة الرسوم"
        className="flex items-center justify-center gap-0.5 sm:gap-1 min-w-11 min-h-11 px-0.5 min-[400px]:px-1 sm:px-1.5 max-lg:landscape:h-[36px] max-lg:landscape:min-h-[36px] max-lg:landscape:min-w-11 relative after:absolute after:inset-x-0 max-lg:landscape:after:-top-[5px] max-lg:landscape:after:-bottom-[5px] max-lg:landscape:after:-inset-x-[5px] rounded-lg bg-[#0E3A34]/65 hover:bg-[#0B2E29] border border-[#2C7268]/70 text-[#FBF3DF] transition-colors"
      >
        <Gauge className="w-3.5 h-3.5 text-[#A7D8CE]" aria-hidden="true" />
        <span className="text-xs font-extrabold leading-none whitespace-nowrap">{developerMode ? 'سرعة' : 'سلاسة'}</span>
        <span className="text-xs font-extrabold tabular-nums-latin">
          {developerMode && typeof fps === 'number' ? fps : fpsBandLabel(fps)}
        </span>
        <ChevronDown
          className={`max-sm:hidden w-3 h-3 text-[#A7D8CE] transition-transform ${menuOpen ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {menuOpen && (
        <div
          role="listbox"
          id="quality-listbox"
          aria-label="جودة الرسوم"
          style={{ left: menuLeft ?? 0 }}
          className="absolute top-full mt-1.5 z-40 w-[min(224px,calc(100vw-1rem))] flex flex-col gap-0.5 p-1 rounded-xl bg-[#0E3A34] border border-[#2C7268] shadow-xl"
        >
          <div className="px-2 pt-1 pb-0.5 text-xs font-bold text-[#A7D8CE] leading-snug">
            جودة الرسوم — الآن: {QUALITY_TIER_NAMES_AR[effectiveTier]}
            {qualityMode === 'auto' ? ' (تلقائي)' : ' (يدوي)'}
          </div>
          <div className="px-2 pb-1 text-xs font-bold text-[#A7D8CE]/80 leading-snug">
            <span className="block">{graphicsQualityView(qualityMode, effectiveTier).linesAr[0]}</span>
            <span className="block">{graphicsQualityView(qualityMode, effectiveTier).linesAr[2]}</span>
            {/* V3.1006: the weather-stop line above must carry its
                visual-only limit beside it in this menu too. */}
            <span className="block">الطقس منظر بس، بلا أثر اقتصاد أو صحة.</span>
          </div>
          {modes.map((mode) => {
            const isActive = qualityMode === mode;
            return (
              <button
                key={mode}
                type="button"
                role="option"
                aria-selected={isActive}
                onClick={() => {
                  onQualityModeChange(mode);
                  onMenuClose();
                }}
                className={`flex items-center gap-2 px-2 py-1.5 max-lg:min-h-11 rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-[#C9962E] text-[#2B2118]'
                    : 'text-[#A7D8CE] hover:bg-[#0B2E29] hover:text-[#FBF3DF]'
                }`}
              >
                {QUALITY_MODE_NAMES_AR[mode]}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * The optional in-play overlay chip (player-chosen, default OFF; NOT
 * part of the header). FPS only, sampled locally while ON. Sits in
 * the bottom-right corner — clear of the header, the canvas chips,
 * the floating toolbar lane and the bottom dock.
 * `fps` comes from App's shared sampler when provided; otherwise the
 * chip samples for itself.
 */
export function PerfOverlayChip({ fps: fpsProp, pacing: pacingProp, developerMode }: {
  fps?: FpsDisplay;
  pacing?: import('../game/framePacing').FramePacingStats | null;
  developerMode?: boolean;
}) {
  const ownFps = useFpsSampler(fpsProp === undefined);
  const fps = fpsProp !== undefined ? fpsProp : ownFps;
  const ownPacing = useFramePacing();
  const pacing = pacingProp !== undefined ? pacingProp : ownPacing;
  const [open, setOpen] = useState(false);
  // V3.1248 owner: no full-width line. Mini side bars only;
  // tap opens the details panel.
  const lit = typeof fps !== 'number' ? 0 : fps >= 50 ? 5 : fps >= 40 ? 4 : fps >= 30 ? 3 : fps >= 20 ? 2 : 1;
  return (
    <div className="fixed right-1 top-1/3 z-30 flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="perf-details"
        aria-label={`سلاسة اللعب: ${fpsBandLabel(fps)} — اضغط للتفاصيل`}
        className="min-w-11 min-h-11 flex flex-col items-center justify-center gap-0.5 rounded-lg bg-black/45 px-1 py-1"
      >
        <span data-testid="fps-mini-bars" className="flex items-end gap-[2px]" aria-hidden="true">
          {[5, 8, 11, 14, 17].map((h, idx) => (
            <span
              key={h}
              style={{ height: h }}
              className={`w-[3px] rounded-sm ${idx < lit ? 'bg-emerald-300' : 'bg-white/25'}`}
            />
          ))}
        </span>
        {/* V3.2786: bars only for players — the raw number
            is developer-only, like every other surface. */}
        {developerMode && (
          <span className="text-xs font-extrabold text-white tabular-nums-latin leading-none">
            {typeof fps === 'number' ? fps : '…'}
          </span>
        )}
      </button>
      {open && (
        <div id="perf-details" className="max-w-[220px] rounded-lg bg-black/70 px-2 py-1.5 text-xs font-bold text-white space-y-0.5">
          <div>{developerMode && typeof fps === 'number'
            ? `سرعة ${fps} · ${fpsBandLabel(fps)}`
            : `سلاسة اللعب: ${fpsBandLabel(fps)}`}</div>
          {developerMode && pacing ? (
            <div className="opacity-90 break-words" dir="ltr">
              {`avg ${pacing.avgMs} p50 ${pacing.p50Ms} p95 ${pacing.p95Ms} p99 ${pacing.p99Ms} worst ${pacing.worstMs}ms sim ${pacing.simAvgMs}/${pacing.simP95Ms} render ${pacing.renderAvgMs}/${pacing.renderP95Ms} unattr ${pacing.unattributedAvgMs}/${pacing.unattributedP95Ms} 1%low ${pacing.onePercentLowFps}fps draws ${pacing.drawCalls} rej ${pacing.rejectedSamples} gpu ${pacing.gpuP95Ms}/${pacing.gpuSamples} gpuShadow ${pacing.gpuShadowP95Ms}/${pacing.gpuShadowSamples} gpuBase ${pacing.gpuNonShadowP95Ms}/${pacing.gpuNonShadowSamples} drawsS/B ${pacing.drawCallsShadow}/${pacing.drawCallsNonShadow} tri ${pacing.triangles} triS/B ${pacing.trianglesShadow}/${pacing.trianglesNonShadow} tod ${pacing.timeOfDaySeconds}s ${pacing.skyPhase} ctx buf ${pacing.frameContext.bufferWidth}x${pacing.frameContext.bufferHeight} dpr ${pacing.frameContext.pixelRatio} tier ${pacing.frameContext.qualityTier} lights ${pacing.frameContext.visiblePointLights} programs ${pacing.frameContext.programCount} ctxAt ${pacing.frameContext.capturedAtMs} groupsS terrain ${pacing.sceneDrawGroups.shadow?.groups.terrain.calls ?? '-'}/${pacing.sceneDrawGroups.shadow?.groups.terrain.triangles ?? '-'} static ${pacing.sceneDrawGroups.shadow?.groups.static.calls ?? '-'}/${pacing.sceneDrawGroups.shadow?.groups.static.triangles ?? '-'} population ${pacing.sceneDrawGroups.shadow?.groups.population.calls ?? '-'}/${pacing.sceneDrawGroups.shadow?.groups.population.triangles ?? '-'} effects ${pacing.sceneDrawGroups.shadow?.groups.effects.calls ?? '-'}/${pacing.sceneDrawGroups.shadow?.groups.effects.triangles ?? '-'} unclassified ${pacing.sceneDrawGroups.shadow?.groups.unclassified.calls ?? '-'}/${pacing.sceneDrawGroups.shadow?.groups.unclassified.triangles ?? '-'} groupsB terrain ${pacing.sceneDrawGroups.nonShadow?.groups.terrain.calls ?? '-'}/${pacing.sceneDrawGroups.nonShadow?.groups.terrain.triangles ?? '-'} static ${pacing.sceneDrawGroups.nonShadow?.groups.static.calls ?? '-'}/${pacing.sceneDrawGroups.nonShadow?.groups.static.triangles ?? '-'} population ${pacing.sceneDrawGroups.nonShadow?.groups.population.calls ?? '-'}/${pacing.sceneDrawGroups.nonShadow?.groups.population.triangles ?? '-'} effects ${pacing.sceneDrawGroups.nonShadow?.groups.effects.calls ?? '-'}/${pacing.sceneDrawGroups.nonShadow?.groups.effects.triangles ?? '-'} unclassified ${pacing.sceneDrawGroups.nonShadow?.groups.unclassified.calls ?? '-'}/${pacing.sceneDrawGroups.nonShadow?.groups.unclassified.triangles ?? '-'} groupRej ${pacing.sceneDrawGroups.rejected} ${sceneDrawPassSegment('passS', pacing.sceneDrawGroups.shadow?.passes.shadowPass)} ${sceneDrawPassSegment('passM', pacing.sceneDrawGroups.shadow?.passes.mainPass)} passBshadow ${pacing.sceneDrawGroups.nonShadow?.passes.shadowPass.totalCalls ?? '-'}/${pacing.sceneDrawGroups.nonShadow?.passes.shadowPass.totalTriangles ?? '-'} ${staticOwnersSegment('ownersM', pacing.sceneDrawGroups.shadow?.passes.mainPass.staticOwners)} ${staticOwnersSegment('ownersS', pacing.sceneDrawGroups.shadow?.passes.shadowPass.staticOwners)} ${staticOwnersSegment('ownersB', pacing.sceneDrawGroups.nonShadow?.passes.mainPass.staticOwners)} long ${pacing.longTaskCount}/${pacing.longTaskWorstMs}ms`}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
