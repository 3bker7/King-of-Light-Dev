import { AlertTriangle, Compass, Minus, Plus } from 'lucide-react';
import {
  forwardRef,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { STRINGS } from '../game/strings';
import type { QualityTier } from '../game/qualityGovernor';
import type { VisualSelection } from '../game/themePackages';
import type {
  ActivePrayerSession,
  ArrivalCamp,
  CemeteryState,
  Citizen,
  Cube,
  ChainState,
  Decree,
  DeceasedRecord,
  EmbassyPlotMarker,
  EstateRecord,
  LandRequest,
  Province,
  ThemeId,
  TransportJob,
  Warehouse,
} from '../game/types';
import type { CitizenInfo } from './CitizenCard';
import { WorldEngine } from '../world3d/WorldEngine';
import { terrainSeedForIdentity, type NeighbourPlacement } from '../game/openWorld';
import { setKingdomTerrainSeed } from '../world3d/worldMath';
import { BRIDGE_DEFS, type Bridge, type BridgeKind } from '../game/bridges';
import { placementReserveRuleAr } from '../game/placementValidity';

export interface WorldCanvasHandle {
  focusOnCube: (cubeId: number) => void;
  highlightProvinceCenter: (cubeId: number) => void;
  getCitizenInfo: (agentId: number) => CitizenInfo | null;
  getAgentIdForCitizen: (citizenId: number) => number | null;
  focusNeighbourKingdom: (uid: string) => boolean;
  focusHomeKingdom: () => void;
  // V3.2480: App's card-press fly (V3.2475/2477)
  // called these on the handle, but they were
  // never exposed — TypeError on every press,
  // arming applied, camera never flew.
  cameraTargetWorld: () => { x: number; z: number };
  focusOnWorldPoint: (x: number, z: number) => void;
  projectWorldPoint: (x: number, z: number) =>
    { x: number; y: number } | null;
}

interface WorldCanvasProps {
  cubes: Cube[];
  level: 1 | 2;
  population: number;
  gold: number;
  satisfaction: number;
  selectedCubeId: number | null;
  bulkSelectedCubeIds?: number[];
  selectedCitizenId: number | null;
  followCitizenId: number | null;
  activeBuildTheme: ThemeId | null;
  /** V3.2518: real mark kind for banner text. */
  markKind?: 'blue' | 'yellow' | null;
  staffedSlots: Set<string>;
  provinces: Province[];
  camp: ArrivalCamp;
  citizens: Citizen[];
  lastJoinedVillageCubeId: number | null;
  lastJoinedVillageSeq: number;
  lastDefectedCubeId: number | null;
  lastDefectedSeq: number;
  embassyPlots?: EmbassyPlotMarker[];
  estatePlotCubeIds?: number[];
  placementPairObjectives?: { farmDone: boolean; seaDone: boolean };
  clockSecondsOfDay?: number;
  totalMonths?: number;
  activePrayer?: ActivePrayerSession | null;
  gameDay?: number;
  visualSelection: VisualSelection;
  transportJobs?: TransportJob[];
  chainTick?: number;
  /** Chain Step 3, element 7 (B23): live chain state — the shelf
   * fill of shops/bakeries is read from its real stores. */
  chains?: ChainState;
  cemetery?: CemeteryState;
  // Mega-audit Tier 1 (V5/V7): decree + estate feeds for world visibility
  decrees?: Decree[];
  estates?: EstateRecord[];
  // Citizen-life round 2: live warehouse + eternal record for the AI
  // decision layer's drive computation (leisure destination choice).
  warehouse?: Warehouse;
  eternalRecord?: DeceasedRecord[];
  resetSignal: number;
  playerIdentity?: string;
  neighbourKingdoms?: NeighbourPlacement[];
  bridges?: Bridge[];
  activeBridgeKind?: BridgeKind | null;
  landRequests?: LandRequest[];
  /** Dynamic quality scaling (owner ruling 2026-12-05 23:09): the
   * effective rendering tier decided by the governor in App. The
   * engine applies it; this component only forwards it. */
  qualityTier?: QualityTier;
  /** A heavy full-screen window covers the world: throttle visual
   *  simulation + WebGL drawing to a heartbeat (renderThrottle.ts)
   *  instead of collapsing FPS underneath the window. */
  renderSuspended?: boolean;
  /** V3.1259: a long panel (goals/provinces/…) is open over the
   *  scene — hide the camera cluster so it never floats over the
   *  panel's cards; it re-docks bottom-right when the panel closes. */
  cameraControlsHidden?: boolean;
  onCubeClick: (cubeId: number) => void;
  onCitizenClick: (agentId: number) => void;
  onAlertBadgeClick?: (cubeId: number) => void;
  onPrayerCitizenCompleted?: (sessionId: number, citizenId: number) => void;
  onCancelBuild: () => void;
  onRecenter?: () => void;
  /** V3.2085: real user camera motion (drag/pinch/wheel/
   *  zoom/keys); programmatic focus never reports. */
  onUserCameraMove?: () => void;
  children?: ReactNode;
}

export const WorldCanvas = forwardRef<WorldCanvasHandle, WorldCanvasProps>(
  function WorldCanvas(
    {
      cubes,
      level,
      population,
      gold,
      satisfaction,
      selectedCubeId,
      bulkSelectedCubeIds,
      selectedCitizenId,
      followCitizenId,
      activeBuildTheme,
      markKind = 'blue',
      staffedSlots,
      provinces,
      camp,
      citizens,
      lastJoinedVillageCubeId,
      lastJoinedVillageSeq,
      lastDefectedCubeId,
      lastDefectedSeq,
      embassyPlots,
      estatePlotCubeIds,
      placementPairObjectives,
      clockSecondsOfDay,
      totalMonths,
      activePrayer,
      gameDay,
      visualSelection,
      transportJobs,
      chainTick,
      chains,
      cemetery,
      decrees,
      estates,
      warehouse,
      eternalRecord,
      resetSignal,
      playerIdentity = 'guest',
      neighbourKingdoms,
      bridges,
      activeBridgeKind = null,
      landRequests,
      qualityTier = 0,
      renderSuspended = false,
      cameraControlsHidden = false,
      onCubeClick,
      onCitizenClick,
      onAlertBadgeClick,
      onPrayerCitizenCompleted,
      onCancelBuild,
      onRecenter,
      onUserCameraMove,
      children,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const engineRef = useRef<WorldEngine | null>(null);

    const onCubeClickRef = useRef(onCubeClick);
    onCubeClickRef.current = onCubeClick;
    const onCitizenClickRef = useRef(onCitizenClick);
    onCitizenClickRef.current = onCitizenClick;
    const onAlertBadgeClickRef = useRef(onAlertBadgeClick);
    onAlertBadgeClickRef.current = onAlertBadgeClick;
    const onUserCameraMoveRef = useRef(onUserCameraMove);
    onUserCameraMoveRef.current = onUserCameraMove;
    const onPrayerCitizenCompletedRef = useRef(onPrayerCitizenCompleted);
    onPrayerCitizenCompletedRef.current = onPrayerCitizenCompleted;
    const latestCubesRef = useRef(cubes);
    latestCubesRef.current = cubes;

    const initialPayloadRef = useRef({
      cubes,
      level,
      population,
      gold,
      satisfaction,
      selectedCubeId,
      selectedCitizenId,
      followCitizenId,
      activeBuildTheme,
      staffedSlots,
      provinces,
      camp,
      citizens,
      lastJoinedVillageCubeId,
      lastJoinedVillageSeq,
      lastDefectedCubeId,
      lastDefectedSeq,
      embassyPlots,
      estatePlotCubeIds,
      placementPairObjectives,
      clockSecondsOfDay,
      totalMonths,
      activePrayer,
      gameDay,
      cemetery,
      decrees,
      estates,
      warehouse,
      eternalRecord,
      visualSelection,
      neighbourKingdoms,
      bridges,
      activeBridgeKind,
    });

    const initialQualityTierRef = useRef(qualityTier);
    const [webglError, setWebglError] = useState(false);
    // Placement hover verdict (placementValidity.ts via engine):
    // the banner names the true refusal reason before any tap.
    const [placementHint, setPlacementHint] = useState<{
      cubeId: number;
      valid: boolean;
      messageAr: string;
    } | null>(null);

    useImperativeHandle(
      ref,
      () => ({
        focusOnCube: (cubeId: number) => {
          engineRef.current?.focusOnCube(cubeId);
        },
        highlightProvinceCenter: (cubeId: number) => {
          engineRef.current?.highlightProvinceCenter(cubeId);
        },
        getCitizenInfo: (agentId: number) =>
          engineRef.current?.getCitizenInfo(agentId) ?? null,
        getAgentIdForCitizen: (citizenId: number) =>
          engineRef.current?.getAgentIdForCitizen(citizenId) ?? null,
        focusNeighbourKingdom: (uid: string) =>
          engineRef.current?.focusNeighbourKingdom(uid) ?? false,
        focusHomeKingdom: () => engineRef.current?.focusHomeKingdom(),
        cameraTargetWorld: () =>
          engineRef.current?.cameraTargetWorld() ?? { x: 45, z: 45 },
        focusOnWorldPoint: (x: number, z: number) => {
          engineRef.current?.focusOnWorldPoint(x, z);
        },
        projectWorldPoint: (x: number, z: number) =>
          engineRef.current?.projectWorldPoint(x, z) ?? null,
      }),
      []
    );

    // Mount Three.js engine once in isolated container so React UI updates never tear down WebGL
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      try {
        setKingdomTerrainSeed(terrainSeedForIdentity(playerIdentity));
        const engine = new WorldEngine(
          container,
          initialPayloadRef.current,
          initialQualityTierRef.current,
          (cubeId) => onCubeClickRef.current(cubeId),
          (agentId) => onCitizenClickRef.current(agentId),
          (sessionId, citizenId) =>
            onPrayerCitizenCompletedRef.current?.(sessionId, citizenId),
          (info) => setPlacementHint(info),
          (cubeId) => onAlertBadgeClickRef.current?.(cubeId),
          () => onUserCameraMoveRef.current?.()
        );
        engineRef.current = engine;
        // Entry experience: the engine's startLoop renders its first frame
        // synchronously inside the constructor, so reaching this line means
        // frame one is genuinely on screen — signal the loading screen.
        window.__noorWorldReady = true;
        window.dispatchEvent(new Event('noor:world-ready'));
      } catch {
        setWebglError(true);
        // V3.254: failure is its own signal — entry opens with this
        // fallback surface, but never claims the world is ready.
        window.__noorWorldError = true;
        window.dispatchEvent(new Event('noor:world-error'));
      }

      return () => {
        if (engineRef.current) {
          engineRef.current.dispose();
          engineRef.current = null;
        }
      };
    }, []);

    // Heavy-window throttle: forward cover state to the engine. The
    // mount effect above runs first, so the engine exists here; on
    // the very first commit this also suspends under the entry gate
    // after the engine's synchronous first frame.
    useEffect(() => {
      engineRef.current?.setRenderSuspended(renderSuspended);
    }, [renderSuspended]);

    useEffect(() => {
      engineRef.current?.applyTerrainIdentity(playerIdentity);
    }, [playerIdentity]);

    // Dynamic quality scaling: forward the governor's tier to the
    // engine. Rendering flags only — the engine never touches logic.
    useEffect(() => {
      engineRef.current?.applyQualityTier(qualityTier);
    }, [qualityTier]);

    // Push game state changes into the Three.js scene without re-mounting
    useEffect(() => {
      engineRef.current?.syncState({
        cubes,
        level,
        population,
        gold,
        satisfaction,
        selectedCubeId,
        bulkSelectedCubeIds,
        selectedCitizenId,
        followCitizenId,
        activeBuildTheme,
        staffedSlots,
        provinces,
        camp,
        citizens,
        lastJoinedVillageCubeId,
        lastJoinedVillageSeq,
        lastDefectedCubeId,
        lastDefectedSeq,
        embassyPlots,
        estatePlotCubeIds,
        placementPairObjectives,
        clockSecondsOfDay,
        totalMonths,
        activePrayer,
        gameDay,
        visualSelection,
        transportJobs,
        chainTick,
        chains,
        cemetery,
        decrees,
        estates,
        warehouse,
        eternalRecord,
        neighbourKingdoms,
        bridges,
        activeBridgeKind,
        landRequests,
      });
    }, [
      cubes,
      level,
      population,
      gold,
      satisfaction,
      selectedCubeId,
      bulkSelectedCubeIds,
      selectedCitizenId,
      followCitizenId,
      activeBuildTheme,
      staffedSlots,
      provinces,
      camp,
      citizens,
      lastJoinedVillageCubeId,
      lastJoinedVillageSeq,
      lastDefectedCubeId,
      lastDefectedSeq,
      embassyPlots,
      estatePlotCubeIds,
      placementPairObjectives,
      clockSecondsOfDay,
      totalMonths,
      activePrayer,
      gameDay,
      visualSelection,
      transportJobs,
      chainTick,
      chains,
      cemetery,
      decrees,
      estates,
      warehouse,
      eternalRecord,
      neighbourKingdoms,
      bridges,
      activeBridgeKind,
      landRequests,
    ]);

    // Amendment B1(a): Camera stays completely still on land purchases (BUY_CUBE / BUY_CUBES_BULK).
    // Only refit on genuine village-join celebrations (lastJoinedVillageSeq increment) or explicit New Game reset.
    const prevJoinedVillageSeqRef = useRef(lastJoinedVillageSeq);
    useEffect(() => {
      if (lastJoinedVillageSeq > prevJoinedVillageSeqRef.current) {
        prevJoinedVillageSeqRef.current = lastJoinedVillageSeq;
        engineRef.current?.frameOwnedTerritory(latestCubesRef.current, false);
      } else if (lastJoinedVillageSeq < prevJoinedVillageSeqRef.current) {
        prevJoinedVillageSeqRef.current = lastJoinedVillageSeq;
      }
    }, [lastJoinedVillageSeq]);

    // Reframe on explicit New Game reset
    const prevResetRef = useRef(resetSignal);
    useEffect(() => {
      if (resetSignal !== prevResetRef.current) {
        prevResetRef.current = resetSignal;
        engineRef.current?.frameOwnedTerritory(latestCubesRef.current, false);
      }
    }, [resetSignal]);

    // V3.291: the farm/sea reserve rule, visible in the build
    // banner before any tap — same context the verdict judges by.
    const reserveRuleAr = activeBuildTheme
      ? placementReserveRuleAr({
          cubes,
          level,
          embassyPlotCubeIds: (embassyPlots ?? []).map((plot) => plot.cubeId),
          shareCubeIds: new Set(estatePlotCubeIds ?? []),
          farmObjectiveDone: placementPairObjectives?.farmDone ?? false,
          seaObjectiveDone: placementPairObjectives?.seaDone ?? false,
        })
      : null;

    return (
      <main className="flex-1 min-w-0 relative overflow-hidden bg-[#D9C293]">
        {/* Isolated WebGL canvas container */}
        <div ref={mountRef} className="w-full h-full" />

        {/* Map-anchored HUD overlays (e.g. top-left collapsible Objectives chip) */}
        {children}

        {/* Graceful fallback if WebGL is unavailable — keeps DOM HUD fully usable */}
        {webglError && (
          <div className="absolute inset-0 flex items-center justify-center p-6 bg-[#0E3A34]">
            <div className="parchment-panel border-2 border-[#C9962E] max-w-md p-5 text-center space-y-2.5">
              <AlertTriangle className="w-8 h-8 text-[#C44536] mx-auto" />
              <h2 className="text-base font-extrabold text-[#2B2118]">
                {STRINGS.world3d.webglFallbackTitle}
              </h2>
              <p className="text-xs leading-relaxed text-[#6F5C43]">
                {STRINGS.world3d.webglFallbackBody}
              </p>
            </div>
          </div>
        )}

        {/* Active build banner floating cleanly at top center (below Objectives chip on mobile) */}
        {/* V3.2508: one strip, one cancel — theme AND bridge.
            The BuildDock floating duplicate is gone; bridge
            placement gets the same strip/hint/cancel home. */}
        {(activeBuildTheme || activeBridgeKind) && (
          // V3.2511 Instinct live V3.2509: pinned top-12
          // inside main, the banner covered the wrapped
          // chips row (provinces 58.4%, goals 15.5%).
          // Fixed below the measured chips bottom, the
          // same floor the tutorial card obeys.
          <div className="pointer-events-none fixed top-[calc(var(--scene-chips-bottom,183px)+8px)] max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)] inset-x-0 flex justify-center z-20 px-3">
            <div data-ui="active-build-banner" className="pointer-events-auto max-w-[calc(100vw-96px)] px-2.5 py-1 rounded-xl bg-[#FBF3DF] border border-[#C9962E] text-[#2B2118] text-xs font-extrabold flex items-center gap-2.5 shadow-md">
              <span className="min-w-0">
                {activeBuildTheme
                  ? STRINGS.buildDock.activeHint(
                      STRINGS.themes[activeBuildTheme].name, markKind
                    )
                  : activeBridgeKind ? `انقر مكانًا لوضع ${BRIDGE_DEFS[activeBridgeKind].nameAr}` : ''}
                {activeBuildTheme ? (
                  <span className="block text-xs text-[#14524A]">{markKind === 'blue' ? 'أزرق: ابني هنا' : markKind === 'yellow' ? 'أصفر: اشتري وابني' : 'لا موضع صالح الآن — جرّب أرضًا أخرى'}</span>
                ) : (
                  <span className="block text-xs text-[#14524A]">{activeBridgeKind ? BRIDGE_DEFS[activeBridgeKind].descAr : ''}</span>
                )}
                {activeBuildTheme && (
                  <span className="block text-xs text-[#14524A]">يبنى فورًا عند الوضع الناجح</span>
                )}
                {activeBuildTheme && (
                  <span className="block text-xs text-[#14524A]">يبنى فورًا عند الوضع الناجح</span>
                )}
                {activeBuildTheme && (
                  <span className="block text-xs text-[#14524A]">يبنى فورًا عند الوضع الناجح</span>
                )}
                {reserveRuleAr && (
                  <span className="block text-xs text-[#8A5F12]">
                    {reserveRuleAr}
                  </span>
                )}
                {activeBuildTheme && placementHint && (
                  <span
                    className={
                      placementHint.valid
                        ? 'block text-[#14524A]'
                        : 'block text-[#C44536]'
                    }
                  >
                    {placementHint.messageAr}
                  </span>
                )}
              </span>
              <button
                type="button"
                onClick={onCancelBuild}
                data-ui="build-cancel-banner"
                aria-label="إلغاء البناء"
                title={STRINGS.buildDock.cancelBuild}
                className="flex min-h-11 shrink-0 items-center justify-center rounded-full bg-[#14524A] px-3.5 text-white text-xs font-black shadow hover:bg-[#0F423C] transition-colors"
              >إلغاء</button>
            </div>
          </div>
        )}

        {/* Compact solid parchment camera controls (zero backdrop-filter over WebGL) */}
        {!webglError && !cameraControlsHidden && (
          <div data-ui="camera-controls" className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onRecenter?.();
                engineRef.current?.frameOwnedTerritory(
                  latestCubesRef.current,
                  false
                );
              }}
              title={STRINGS.world3d.recenterMap}
              aria-label={STRINGS.world3d.recenterMap}
              className="min-h-11 min-w-11 px-2.5 rounded-xl bg-[#FBF3DF] hover:bg-[#F3E4BE] border border-[#C9962E] text-[#2B2118] text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md transition-colors"
            >
              <Compass className="w-4 h-4 text-[#14524A]" />
              <span className="hidden sm:inline">
                {STRINGS.world3d.recenterMap}
              </span>
            </button>

            <div className="flex items-center rounded-xl bg-[#FBF3DF] border border-[#C9962E] shadow-md overflow-hidden">
              <button
                type="button"
                onClick={() => engineRef.current?.zoomBy(0.84)}
                title={STRINGS.world3d.zoomIn}
                aria-label={STRINGS.world3d.zoomIn}
                className="w-11 h-11 flex items-center justify-center text-[#14524A] hover:bg-[#F3E4BE] transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
              <div className="w-px h-5 bg-[#E3D3AC]" />
              <button
                type="button"
                onClick={() => engineRef.current?.zoomBy(1.18)}
                title={STRINGS.world3d.zoomOut}
                aria-label={STRINGS.world3d.zoomOut}
                className="w-11 h-11 flex items-center justify-center text-[#14524A] hover:bg-[#F3E4BE] transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>
    );
  }
);
