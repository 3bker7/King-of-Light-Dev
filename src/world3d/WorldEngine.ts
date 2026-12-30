import * as THREE from 'three';
import { visualRandom } from './visualRng';
import { turnToward } from './gaitMotion';
import {
  createNeighbourWalkers, stepNeighbourWalkers, makeNeighbourStreetPlanner,
  neighbourPeopleStepDt, neighbourFrameStepDt, neighbourStructuralSignature,
  neighbourSpawnGaitBlend,
  type NeighbourDoorstep, type NeighbourWalker, type NeighbourRoutePlanner,
} from './neighbourPeopleWalk';
import {
  BRIDGE_DEFS, bridgeAtCell, bridgeCells, bridgeDeckPlan,
  bridgeDeckWidthAt, isSeaCube, validBridgeCells,
  type Bridge, type BridgeKind,
} from '../game/bridges';
import { shouldRenderFrame } from './renderThrottle';
import { isSoftwareRendererName } from './softwareGl';
import { mergeGroundDecals, mergeProgressArcs } from './mergeStatic';
import {
  SceneDrawAttribution, tagSceneDrawGroup,
} from './sceneDrawAttribution';
import {
  publishRenderDiagnostics, publishNeighbourDiag,
  type FirstBodyDiagnostics,
} from './renderDiagnostics';
import { FramePacingRecorder, planPeopleSteps, planSimulationSteps, publishFramePacingStats } from '../game/framePacing';
import { SecondaryWorkScheduler } from '../game/secondaryWork';
import { getPerfRecorder } from '../game/perfRecorder';
import { runChunkSlice } from '../game/frameChunk';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { THEMES } from '../game/constants';
import { deriveBuildingAlerts } from '../game/buildingAlerts';
import {
  getCubePurchasePrice,
  isPurchasableNeutralCube,
  makeSlotKey,
} from '../game/production';
import {
  evaluatePlacement,
  forbiddenPlacementLabelAr,
  validPlacementPlots,
  type PlacementContext,
} from '../game/placementValidity';
import type {
  ActivePrayerSession,
  ArrivalCamp,
  CemeteryState,
  ChainState,
  Citizen,
  Cube,
  Decree,
  DeceasedRecord,
  EmbassyPlotMarker,
  EstateRecord,
  LandRequest,
  Province,
  SlotIndex,
  ThemeId,
  TransportJob,
  Warehouse,
} from '../game/types';
import { CLOCK_CONSTANTS } from '../game/clock';
import {
  pixelRatioForTier,
  qualityTierSettings,
  rendererSizeApplicationNeeded,
  type AppliedRendererSize,
  type QualityTier,
} from '../game/qualityGovernor';
import {
  DEFAULT_VISUAL_SELECTION,
  resolveBuildingPackage,
  resolveGroundSkinId,
  resolveOutfitPaletteId,
  type GroundSkinId,
  type VisualSelection,
} from '../game/themePackages';
import {
  computeProvinceDressingPlan,
  computeProvinceRoads,
  getCenterFlagWorldOffset,
  type ProvinceRoadSpec,
} from './provinceVisuals';
import { evaluateSkyState } from './skyCycle';
import { createWeatherFx, evaluateWeather, stormFogRange, type WeatherFx } from './weather';
import { StreetLampsManager } from './streetLamps';
import {
  applyShelfFillVisual,
  applyUnstaffedVisual,
  type BuildingLibrary,
  type BuildingVisualHandle,
  createBuildingLibrary,
  createBuildingVisual,
  disposeBuildingVisual,
  updateFarmCropGrowth,
  signalBlinkOn,
  updateProgressRing,
  pastureAnimalWalkY,
} from './buildings';
import {
  type AgentLimbs, type CitizenInfo, type CitizenRoleId,
  PeopleAgentsManager, gaitPhasePerUnit,
} from './peopleAgents';
import { TransportVisualsManager } from './transportVisuals';
import { CemeteryVisualsManager } from './cemeteryVisuals';
import {
  createAwningTexture,
  createBlobShadowTexture,
  createFootprintDecalTexture,
  createGeminiGroundAtlasTexture,
  createTerrainPatternsTexture,
  createPriceTagTexture,
  createSandBumpTexture,
  createBrickPavingTexture,
  createSkyTexture,
  createSoftCircleTexture,
  createUnstaffedBadgeTexture,
  createWaterWaveTexture,
} from './textures';
import { WildernessProps } from './wilderness';
import { alertBadgeScaleForFrustum, pickAlertBadgeAtScreenPoint } from './alertBadgePick';
import {
  pickCitizenAtScreenPoint,
  pickNearestTapTarget,
  type CitizenScreenPoint,
  type TapTargetHit,
} from './tapTargetPick';
import {
  buildOrganicShoreLoop,
  extendSeaLoopToHorizon,
  CELL_SIZE,
  cellSlotToWorld,
  cellToWorldCenter,
  extractUnionLoops,
  fbmNoise,
  getBaseDesertHeight,
  getLandformWeightsAt,
  getOwnedBlendAt,
  neighbourTerrainHeightAt,
  neighbourPatchEdgeBlend,
  neighbourPatchHeightAt,
  getOwnedTerritoryBounds,
  getSeaBasinBlendAt,
  getSeaShoreDistAt,
  getTerrainHeightAt,
  horizonWarpCoordinate,
  terrainCoversViewport,
  terrainWorldUv,
  getKingdomTerrainPatternIndex,
  setKingdomTerrainSeed,
  KINGDOM_TERRAIN_PATTERNS,
  setOwnedCoordsForTerrain,
  setNeighbourKingdomCenters,
  PLAYABLE_HALF,
  TERRAIN_SEGMENTS,
  TERRAIN_SIZE,
  WORLD_HORIZON,
  WATER_SURFACE_Y,
  worldToCell,
} from './worldMath';
import {
  buildOrganicLoopShape,
  sampleRoundedLoopPoints3D,
} from './worldShape';
// Placement-camera freedom (owner live defect 21:01, 2026-12-05): the
// drag / edge-pan / inertia decision math lives in this pure module so
// the headless test measures the shipped numbers; the engine below
// applies them to its damped camera target.
import { terrainSeedForIdentity, type NeighbourPlacement } from '../game/openWorld';
import { visitTruth, type CitizenAppearance } from '../game/kingdomShape';
import {
  decayPanVelocity,
  dragPans,
  edgePanScreenDeltaPerSec,
  panWorldDelta,
  smoothPanVelocity,
} from './placementCamera';
// Orientation-aware framing (owner refinement, 2026-12-06 15:31):
// each orientation gets its own composed camera framing — see
// framingCamera.ts for the rule and its measured proof.
import {
  framedFrustumHeight,
  isWideAspect,
  minFrustumForAspect,
  targetIncludingPoint,
} from './framingCamera';

export interface WorldSyncPayload {
  cubes: Cube[];
  level: 1 | 2;
  population: number;
  gold?: number;
  satisfaction: number;
  selectedCubeId: number | null;
  bulkSelectedCubeIds?: number[];
  selectedCitizenId: number | null;
  followCitizenId: number | null;
  activeBuildTheme: ThemeId | null;
  staffedSlots: Set<string>;
  // Prompt 7: Provinces, Arrival Camp & Visual Merge
  provinces?: Province[];
  camp?: ArrivalCamp;
  citizens?: Citizen[];
  lastJoinedVillageCubeId?: number | null;
  lastJoinedVillageSeq?: number;
  lastDefectedCubeId?: number | null;
  lastDefectedSeq?: number;
  // Prompt 8 Element N1.3: Hosted Embassy plots (presentation only)
  embassyPlots?: EmbassyPlotMarker[];
  estatePlotCubeIds?: number[];
  // Genesis farm+sea objective completion for the ONE placement
  // verdict (placementValidity.ts) — preview must judge the
  // pair-trap exactly as execution does.
  placementPairObjectives?: { farmDone: boolean; seaDone: boolean };
  // V5 Prompt 1: Living Clock seconds of day (0..86399) + totalMonths for citizen schedule age
  clockSecondsOfDay?: number;
  totalMonths?: number;
  // V5 Prompt 2: Live prayer session for mosque walk/despawn flow
  activePrayer?: ActivePrayerSession | null;
  // V5 Prompt 5 Element 5: Current game day for stable daily speech variety
  gameDay?: number;
  // Graphics Round 2: theme-package selection (presentation only)
  visualSelection?: VisualSelection;
  // V5 Prompt 7: goods physically in transit + the chain engine tick
  transportJobs?: TransportJob[];
  chainTick?: number;
  // Chain Step 3, element 7 (B23): live chain state — shelf fill is
  // read from the real stores, so a stocked shelf LOOKS stocked and
  // an empty one looks empty (Chain Step 2 built the tiers for this).
  chains?: ChainState;
  // V5 Prompt 11: grave records driving the cemetery headstones
  cemetery?: CemeteryState;
  // Mega-audit Tier 1 (V5/V7): live decree + estate feeds for the
  // world manifestations (palace decree banner, inheritance gatherings)
  decrees?: Decree[];
  // Citizen-life round 2: the live warehouse + eternal record — the
  // AI decision layer's drive computation (decisions.ts) reads them
  // when peopleAgents chooses where a citizen's leisure takes him.
  // Read-only pass-through; absent in headless contexts.
  warehouse?: Warehouse;
  eternalRecord?: DeceasedRecord[];
  estates?: EstateRecord[];
  neighbourKingdoms?: NeighbourPlacement[];
  /** V3.53: my bridges over sea + bridge placement mode. */
  bridges?: Bridge[];
  activeBridgeKind?: BridgeKind | null;
  /** V3.56: pending investment requests — yellow "!" over their plots. */
  landRequests?: LandRequest[];
}

/** Mega-audit Tier 1 (V7): decree pennant colours — the banner over
 *  the palace speaks the decree's kind at a glance. */
const DECREE_KIND_COLORS: Record<Decree['kind'], number> = {
  tax_policy: 0xd4af37,
  land_sale: 0x3f9e4d,
  land_reject: 0xb03a2e,
  loan_taken: 0x2c56a8,
  loan_repaid: 0x2fa3a0,
  advisor_action: 0x7d3c98,
};

interface ProvinceFlagAnim {
  root: THREE.Group;
  pennantMesh: THREE.Mesh;
  pennantMat: THREE.MeshStandardMaterial;
  targetColor: THREE.Color;
  startColor: THREE.Color | null;
  colorLerpAge: number;
  baseY: number;
  phase: number;
  cubeId: number;
  provinceId: string;
}

interface HouseBannerAnim {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  targetColor: THREE.Color;
  startColor: THREE.Color | null;
  colorLerpAge: number;
  phase: number;
  cubeId: number;
}

interface ActiveProvinceRoad {
  provinceId: string;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  totalIndices: number;
  drawAge: number;
  drawDuration: number;
}

interface FadingObject {
  root: THREE.Object3D;
  materials: THREE.Material[];
  age: number;
  duration: number;
  lowerY: boolean;
  startY: number;
}

interface DustParticle {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  baseScale: number;
}

interface SeaSparkle {
  sprite: THREE.Sprite;
  baseX: number;
  baseZ: number;
  phase: number;
  speed: number;
}

const HORIZON_COLOR = 0xe8d9b0;
// Deep zenith the sky dome blends toward (scaled by daylight in applySkyCycle)
const ZENITH_TINT = new THREE.Color(0x2e6da8);

// Fixed RTS isometric angles: azimuth 45 deg, elevation 32 deg
const ISO_ELEVATION = THREE.MathUtils.degToRad(32);
const ISO_AZIMUTH = THREE.MathUtils.degToRad(45);
const CAM_DISTANCE = 155;
const CAM_DIR = new THREE.Vector3(
  Math.cos(ISO_ELEVATION) * Math.sin(ISO_AZIMUTH),
  Math.sin(ISO_ELEVATION),
  Math.cos(ISO_ELEVATION) * Math.cos(ISO_AZIMUTH)
).normalize();

// Screen-plane pan axes for fixed azimuth 45 deg
const CAM_RIGHT = new THREE.Vector3(1, 0, -1).normalize();
const CAM_FORWARD = new THREE.Vector3(-1, 0, -1).normalize();

const MIN_FRUSTUM_HEIGHT = 40; // ~5 cells across (Round-1 graphics: closer default) — the TALL-viewport zoom floor; the wide-viewport floor (26) and both framing rules live in framingCamera.ts (FRAMING_MIN_TALL mirrors this value).
const MAX_FRUSTUM_HEIGHT = 136; // full island view
const PAN_LIMIT = 280; // V3.7 open world: visit adjacent kingdoms

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    // Probe failure is NOT software evidence (FPS 3 fix): only a
    // positively identified software renderer name classifies.
    if (!gl) return false;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoftwareRendererName(gpu);
  } catch {
    return false;
  }
}

interface PurchasableTagItem {
  sprite: THREE.Sprite;
  baseY: number;
  phase: number;
}

// Element 5.2: Cached golden pennant texture for built private-sector buildings
function createPrivatePennantTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);
    // Pole
    ctx.fillStyle = '#6E4C1B';
    ctx.fillRect(14, 10, 4, 48);
    // Finial orb
    ctx.beginPath();
    ctx.arc(16, 9, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#F6D377';
    ctx.fill();
    // Golden swallowtail pennant
    ctx.beginPath();
    ctx.moveTo(18, 13);
    ctx.lineTo(54, 21);
    ctx.lineTo(44, 28);
    ctx.lineTo(54, 35);
    ctx.lineTo(18, 41);
    ctx.closePath();
    ctx.fillStyle = '#E8B844';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#9E6E19';
    ctx.stroke();
    // Inner teal diamond emblem
    ctx.beginPath();
    ctx.moveTo(31, 22);
    ctx.lineTo(37, 27);
    ctx.lineTo(31, 32);
    ctx.lineTo(25, 27);
    ctx.closePath();
    ctx.fillStyle = '#14524A';
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBankPennantTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 64, 64);
    // Dark silver pole
    ctx.fillStyle = '#4A5568';
    ctx.fillRect(14, 10, 4, 48);
    // Silver orb
    ctx.beginPath();
    ctx.arc(16, 9, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
    // Silver swallowtail pennant
    ctx.beginPath();
    ctx.moveTo(18, 13);
    ctx.lineTo(54, 21);
    ctx.lineTo(44, 28);
    ctx.lineTo(54, 35);
    ctx.lineTo(18, 41);
    ctx.closePath();
    ctx.fillStyle = '#CBD5E1';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#64748B';
    ctx.stroke();
    // Inner dark teal diamond emblem
    ctx.beginPath();
    ctx.moveTo(31, 22);
    ctx.lineTo(37, 27);
    ctx.lineTo(31, 32);
    ctx.lineTo(25, 27);
    ctx.closePath();
    ctx.fillStyle = '#14524A';
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// V5 Prompt 1 Element 2: Procedural glowing moon disc texture (zero external assets)
/** V3.19: floating name label over a neighbouring capital. */
function makeNeighbourNameSprite(nameAr: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(10,42,37,0.88)';
    const r = 28;
    ctx.beginPath();
    ctx.roundRect(6, 22, 500, 84, r);
    ctx.fill();
    ctx.strokeStyle = '#C9962E'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#FBF3DF';
    ctx.font = '800 44px Cairo, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(nameAr.slice(0, 24), 256, 66, 470);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true })
  );
  sprite.scale.set(9, 2.25, 1);
  sprite.position.y = 10.4;
  sprite.renderOrder = 20;
  return sprite;
}

function createMoonDiscTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    // Soft cool outer halo
    const halo = ctx.createRadialGradient(64, 64, 18, 64, 64, 62);
    halo.addColorStop(0, 'rgba(220, 234, 255, 0.95)');
    halo.addColorStop(0.38, 'rgba(176, 206, 255, 0.42)');
    halo.addColorStop(0.72, 'rgba(130, 168, 240, 0.12)');
    halo.addColorStop(1, 'rgba(130, 168, 240, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 128, 128);
    // Crisp lunar disc
    ctx.beginPath();
    ctx.arc(64, 64, 22, 0, Math.PI * 2);
    ctx.fillStyle = '#F2F7FF';
    ctx.fill();
    // Subtle crater shading
    ctx.beginPath();
    ctx.arc(57, 58, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(165, 188, 225, 0.35)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(71, 69, 4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(165, 188, 225, 0.28)';
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// V5 Prompt 1 Element 2: Static 600-star sky field (one Points object, zero per-frame allocs)
function createStarFieldPoints(): {
  points: THREE.Points;
  material: THREE.PointsMaterial;
} {
  const starCount = 600;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  let seed = 133791;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  for (let i = 0; i < starCount; i++) {
    // Spread across the sky canopy behind and above the orthographic horizon
    const theta = nextRand() * Math.PI * 2;
    const elev = 0.08 + nextRand() * 0.72; // above horizon
    const radius = 215 + nextRand() * 35;
    positions[i * 3] = Math.cos(theta) * Math.cos(elev) * radius;
    positions[i * 3 + 1] = 28 + Math.sin(elev) * radius * 0.55;
    positions[i * 3 + 2] = Math.sin(theta) * Math.cos(elev) * radius;

    const tint = nextRand();
    if (tint < 0.25) {
      // Warm pale gold star
      colors[i * 3] = 1.0;
      colors[i * 3 + 1] = 0.93;
      colors[i * 3 + 2] = 0.78;
    } else if (tint < 0.65) {
      // Pure silver-white star
      colors[i * 3] = 0.94;
      colors[i * 3 + 1] = 0.97;
      colors[i * 3 + 2] = 1.0;
    } else {
      // Cool blue star
      colors[i * 3] = 0.76;
      colors[i * 3 + 1] = 0.87;
      colors[i * 3 + 2] = 1.0;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const material = new THREE.PointsMaterial({
    size: 1.9,
    sizeAttenuation: false,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
  });

  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  points.visible = false;
  return { points, material };
}

export class WorldEngine {
  private readonly container: HTMLElement;
  private readonly onCubeClick: (cubeId: number) => void;
  private readonly onCitizenClick?: (agentId: number) => void;
  private readonly onAlertBadgeClick?: (cubeId: number) => void;
  // V3.2085: real user camera motion only (drag pan past the
  // tap threshold, pinch, wheel/zoom buttons, WASD/arrows).
  // Programmatic focus/frame/recenter never report, so the
  // visit tutorial cannot finish by entering or leaving.
  private readonly onUserCameraMove?: () => void;
  private readonly isSoftwareGl: boolean;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private envTexture: THREE.Texture | null = null;
  private readonly skyBgColor = new THREE.Color(HORIZON_COLOR);
  private readonly skyDome: THREE.Mesh;
  private readonly skyDomeMat: THREE.ShaderMaterial;
  private readonly skyZenithColor = new THREE.Color();
  private currentGoldenFactor = 0;
  private readonly starField: THREE.Points;
  private readonly starFieldMat: THREE.PointsMaterial;
  private readonly moonTexture: THREE.CanvasTexture;
  private readonly moonSpriteMat: THREE.SpriteMaterial;
  private readonly moonSprite: THREE.Sprite;
  private sunTargetX = 45;
  private sunTargetZ = 45;
  private targetClockSeconds: number = CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY;
  private renderedClockSeconds: number = CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY;
  // Dynamic quality scaling (owner ruling 2026-12-05 23:09): the
  // governor (App) decides the tier; the engine only applies rendering
  // flags. Nothing here can observe or change GameState, citizens, or
  // economy — every shed ornament keeps its state so stepping back up
  // restores it exactly (no re-creation, no leaks).
  private qualityTier: QualityTier = 0;
  private qualityAppliedOnce = false;
  private qualityGodRays = true;
  private qualityClothWaves = true;
  private qualityParticles = true;
  private qualityPennantSway = true;
  private qualitySkyThrottleFrames = 1;
  private qualityShadowUpdateEveryFrames = 1;
  private qualityViewportScale = 1;
  private qualityFrameCount = 0;
  private readonly devicePixelRatio: number;
  private readonly coarsePointer: boolean;

  // Chain Step 2 (element 4): weather rig — atmosphere only, never logic.
  // The schedule is a pure function of (gameDay, secondsOfDay); the rig is
  // created once and updated per frame after the sky cycle.
  private readonly weatherFx: WeatherFx;
  private weatherEnabled = true;
  private gameDay = 0;
  private readonly baseFogNear = 215; // V1.9 ring around kingdom stays unfogged
  private readonly baseFogFar = 400;
  // Sky-cycle base intensities: weather dimming is ABSOLUTE from these,
  // never multiplicative per frame (owner night defect 2026-12-09 20:50:
  // with the sky cycle throttled at low quality, per-frame multiplication
  // decayed moonlight/hemisphere toward zero between sky applications,
  // leaving blue fog, foundation discs and no readable buildings).
  private baseSunIntensity = 1.35;
  private baseHemiIntensity = 1.05;
  private currentLampGlow = 0;
  private lastTintDarkness = -1;
  private diagSky = { darkness: 0, terrainTint: 1, basicTint: 1, waterTint: 1, phase: 'day' };
  private lastTintMatCount = -1;

  private readonly brickTexture: THREE.CanvasTexture;
  private readonly naturalGroundTexture: THREE.Texture;
  private readonly terrainPatternsTexture: THREE.Texture;
  private readonly sandBumpTexture: THREE.CanvasTexture;
  private readonly waterTexture: THREE.Texture;
  private readonly skyTexture: THREE.CanvasTexture;
  private readonly awningTexture: THREE.CanvasTexture;
  private readonly dustTexture: THREE.CanvasTexture;
  private readonly unstaffedTexture: THREE.CanvasTexture;
  private readonly footprintTexture: THREE.CanvasTexture;
  private readonly blobShadowTexture: THREE.CanvasTexture;
  private readonly privatePennantTexture: THREE.CanvasTexture;
  private readonly bankPennantTexture: THREE.CanvasTexture;

  private readonly buildingLib: BuildingLibrary;
  private readonly wilderness: WildernessProps;
  private readonly peopleAgents: PeopleAgentsManager;
  private readonly transportVisuals = new TransportVisualsManager();
  private readonly cemeteryVisuals = new CemeteryVisualsManager();
  private readonly streetLamps: StreetLampsManager;

  private readonly terrainGeometry: THREE.PlaneGeometry;
  private readonly terrainMaterial: THREE.MeshBasicMaterial;
  private readonly ownedTerrainMaterial: THREE.MeshBasicMaterial;
  private readonly terrainSkinTint = new THREE.Color(0xffffff);
  private readonly terrainMesh: THREE.Mesh;
  private readonly horizonTerrainGeometry: THREE.PlaneGeometry;
  private readonly horizonTerrainMaterial: THREE.MeshBasicMaterial;
  private readonly horizonTerrainMesh: THREE.Mesh;

  private readonly boundaryGroup = new THREE.Group();
  private readonly provinceRoadsGroup = new THREE.Group();
  private readonly fadingFxGroup = new THREE.Group();
  private readonly waterGroup = new THREE.Group();
  private readonly buildingsGroup = new THREE.Group();
  private readonly provinceDressGroup = new THREE.Group();
  private readonly campGroup = new THREE.Group();
  private readonly purchasableGroup = new THREE.Group();
  private readonly alertBadgeGroup = new THREE.Group();
  private alertBadgeSprites: PurchasableTagItem[] = [];
  private lastAlertBadgeSignature = '';
  private readonly privatePennantGroup = new THREE.Group();
  private readonly bankPennantGroup = new THREE.Group();
  private readonly embassyGroup = new THREE.Group();
  private readonly neighbourGroup = new THREE.Group();
  private neighbourSignature = '';
  // V3.58 anti-freeze: heavy rebuilds chunked across frames.
  private terrainRebuildGen: Generator<void, void, void> | null = null;
  private neighbourBuildQueue: NeighbourPlacement[] = [];
  private neighbourBuildGen: Generator<void, void, void> | null = null;
  private neighbourLatestList: NeighbourPlacement[] = [];
  private neighbourCentersSignature = '';
  private lastOwnedCoords: Array<{ x: number; z: number }> = [];
  private neighbourPositions = new Map<string,{x:number;z:number}>();
  // V3.33 live neighbour people: real population count, walking
  // between his real buildings every frame — alive, not a picture.
  // V3.46: walker state persists per uid across scene rebuilds —
  // reseeding on every live snapshot snapped people back to the
  // same spots and they read as statues for 25s+.
  private myTerrainIdentity: string | null = null;
  private neighbourWalkState = new Map<string, NeighbourWalker[]>();
  private neighbourDoorsteps = new Map<string, NeighbourDoorstep[]>();
  private neighbourPeople: Array<{
    uid: string; root: THREE.Group; walker: NeighbourWalker;
    bodyPivot: THREE.Group;
    limbs: AgentLimbs; role: CitizenRoleId;
    walkPhase: number; prevX: number; prevZ: number;
    gaitBlend: number; // V3.2635 pause settle / resume ramp
  }> = [];
  // V3.47: per-kingdom scene group + linen flag so a population
  // snapshot adjusts people in place, no terrain rebuild.
  private neighbourGroupsByUid = new Map<string, THREE.Group>();
  private neighbourLinenByUid = new Map<string, boolean>();
  private neighbourSeedByUid = new Map<string, number>();
  private neighbourPlannerByUid = new Map<string, NeighbourRoutePlanner>();
  private readonly bridgeGroup = new THREE.Group();
  private bridgeSignature = '';
  // V3.47: wall-clock frame dt (uncapped) + neighbour-local clock
  // for the walk bob — capped sim dt starved visit people.
  private lastRawDtSec = 0;
  private neighbourElapsed = 0;
  // V3.48 live movement proof for diag: accumulated root travel +
  // tick errors, so a simulation reads movement, not screenshots.
  private neighbourMoved = 0;
  private tickErrorCount = 0;
  // V3.49: independent neighbour movement clock + presented-frame
  // count, published to the visit banner counter (mv/fr/susp/p0)
  // so a live visit settles movement by numbers, not screenshots.
  private lastNeighbourStepAtMs = performance.now();
  // V3.501: own citizens' wall clock (prayer slow-motion fix).
  private lastPeopleStepAtMs = performance.now();
  private presentedFrames = 0;
  // V3.50: neighbour heartbeat independent of RAF — movement and
  // the banner counter advance even when presented frames are
  // rare (software GL / occluded tab starved RAF-only stepping).
  private neighbourHeartbeat: ReturnType<typeof setInterval> | null = null;
  private neighbourDiagLastPublishMs = 0;
  private neighbourAppearanceSig = new Map<string, string>();
  private readonly embassyBuildingHandles: BuildingVisualHandle[] = [];
  private readonly embassyFlagDisposables: Array<{
    geo: THREE.BufferGeometry;
    mat: THREE.Material;
  }> = [];
  private lastEmbassySignature = '';
  private readonly fxGroup = new THREE.Group();

  private readonly waterMaterial: THREE.MeshBasicMaterial;
  private readonly foamMaterial: THREE.MeshBasicMaterial;
  private readonly purchasableShimmerGeo: THREE.PlaneGeometry;
  private readonly purchasableShimmerMat: THREE.MeshBasicMaterial;
  private readonly priceTagCache = new Map<string, THREE.CanvasTexture>();
  private lastLandAffordabilitySignature = '';
  private purchasableSprites: PurchasableTagItem[] = [];
  private privatePennants: PurchasableTagItem[] = [];
  private bankPennants: PurchasableTagItem[] = [];
  private provinceFlags: ProvinceFlagAnim[] = [];
  private houseBanners: HouseBannerAnim[] = [];
  // Mega-audit Tier 1 (V7): palace decree banner (presentation only)
  private decreeBannerGroup: THREE.Group | null = null;
  private decreeBannerPennant: THREE.Mesh | null = null;
  private lastDecreeBannerSig = '';
  private activeProvinceRoads = new Map<string, ActiveProvinceRoad>();
  private fadingObjects: FadingObject[] = [];
  private readonly provinceHighlightRingMesh: THREE.Mesh;
  private readonly provinceHighlightRingMat: THREE.MeshBasicMaterial;
  private provinceHighlightCubeId: number | null = null;
  private provinceHighlightTimer = 0;

  private readonly hoverDecalMesh: THREE.Mesh;
  private readonly hoverDecalMat: THREE.MeshBasicMaterial;
  // V3.2752 clarity pack: slash across a forbidden build cell.
  private readonly forbiddenSlashMesh: THREE.Mesh;
  private readonly selectionRingMesh: THREE.Mesh;
  private readonly selectionRingMat: THREE.MeshBasicMaterial;
  private readonly bulkSelectionGroup = new THREE.Group();
  private readonly bulkSelectionMat: THREE.MeshBasicMaterial;
  // Valid-plot highlight while placing (P0 2026-12-09): every plot
  // the ONE placement verdict accepts glows — green owned, gold
  // buyable — so the king never taps empty-looking plots blind.
  private readonly validPlotsMesh: THREE.InstancedMesh;
  private lastValidPlotsSignature = '';
  private readonly onPlacementHover?: (
    info: { cubeId: number; valid: boolean; messageAr: string } | null
  ) => void;
  private lastPlacementHoverSig = '';

  private readonly buildingsMap = new Map<string, BuildingVisualHandle>();
  // Render diagnostic (council merged audit 2026-12-10): count how
  // many building-body meshes actually reach onBeforeRender in the
  // live scene. Headless creation counts cannot prove a draw call.
  // V3.2700 scene-group draw attribution (diagnostic
  // only): armed solely around the main presented
  // render, fed by the central renderBufferDirect hook.
  private readonly sceneDrawAttribution =
    new SceneDrawAttribution();
  private sceneDrawAttributionArmed = false;
  private diagOnBeforeRenderThisFrame = 0;
  private diagOnBeforeRenderWindow = 0;
  private diagWindowStartMs = 0;
  private diagPerSecond = 0;
  private diagLastPublishMs = 0;
  private readonly diagCountedMeshes = new WeakSet<THREE.Object3D>();
  private readonly dustParticles: DustParticle[] = [];
  private seaSparkles: SeaSparkle[] = [];

  private latestState: WorldSyncPayload | null = null;
  private seaCoords: Array<{ x: number; z: number }> = [];
  private lastSeaSignature = '';
  private lastOwnedSignature = '';
  // Graphics Round 2: active ground skin from the theme-package selection
  private groundSkinId: GroundSkinId = 'base_sand';
  private lastVillageSignature = '';
  private lastPrivateSignature = '';
  private lastBankSignature = '';
  private lastProvinceSignature = '';
  private lastRoadSignature = '';
  private lastCampSignature = '';
  private campFlameMesh: THREE.Mesh | null = null;
  private campGlowLight: THREE.PointLight | null = null;
  private lastJoinedSeqSeen = 0;
  private lastDefectedSeqSeen = 0;
  private prevOwnedCubeIds = new Set<number>();
  private initialSyncDone = false;

  // Camera pan/zoom state (damped)
  private currentTarget = new THREE.Vector3(45, 0, 45);
  private desiredTarget = new THREE.Vector3(45, 0, 45);
  private currentFrustumHeight = 48;
  private desiredFrustumHeight = 48;
  private viewportWidth = 1;
  private viewportHeight = 1;
  // V3.2697: last size actually applied to the
  // renderer; an identical ResizeObserver callback
  // or same-tier apply must not clear + repaint.
  private lastAppliedRendererSize: AppliedRendererSize | null = null;
  // Orientation framing: the last framed territory span and the
  // current aspect class — when a resize crosses the tall/wide line
  // (a device rotation), the desired frustum re-frames to the new
  // orientation's composed value and the damper glides there.
  private framedSpan = 45;
  // V3.2500: last framing's centre, included point
  // (advisor/palace) and resulting target, so an
  // orientation crossing can recompose the advisor
  // shift for the new aspect instead of keeping the
  // old orientation's shift.
  private framedCenter: { x: number; z: number } | null = null;
  private framedInclude: { x: number; z: number } | null = null;
  private framedTarget: { x: number; z: number } | null = null;
  private wideAspect: boolean | null = null;
  private followAgentId: number | null = null;
  private readonly scratchFollowPos = new THREE.Vector3();

  // Input / interaction state
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly scratchHit = new THREE.Vector3();
  private hoveredCubeId: number | null = null;
  private lastHoverRaycastTime = 0;

  private isDragging = false;
  private dragMoved = false;
  private dragButton = 0;
  private dragStartX = 0;
  private dragStartY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private activePointers = new Map<number, { x: number; y: number }>();
  private pinchStartDist = 0;
  private pinchStartFrustum = 64;
  private readonly pressedKeys = new Set<string>();

  // Placement-camera freedom (owner live defect 21:01): flick inertia
  // (screen px/s, smoothed per pan move, decayed per frame) and the last
  // known pointer position for edge auto-pan + live ghost re-raycast
  // while the world slides under a still pointer.
  private panVelocityX = 0;
  private panVelocityY = 0;
  private lastPanMoveTimeMs = 0;
  private lastPointerClientX = 0;
  private lastPointerClientY = 0;
  private pointerOnCanvas = false;

  private frameId = 0;
  private lastTickNowMs = performance.now();
  // rAF timestamp of the last frame that submitted a render.
  // Frame time = delta of these timestamps (presentation cadence),
  // never a count of rAF callbacks or draw commands. 0 = no
  // baseline (start, heavy-window throttle, resume): the covered
  // interval is never recorded as one giant frame.
  private lastFrameStampMs = 0;
  private groundDecalSignature = '';
  private progressArcSignature = '';
  // Heavy-window throttle (renderThrottle.ts): while a full-screen
  // window covers the world, visual sim + drawing drop to a slow
  // heartbeat instead of collapsing FPS underneath the window.
  private renderSuspended = false;
  private lastRenderAtMs = 0;
  private framePacing = new FramePacingRecorder();
  // V3.2690 attribution period: sim/render CPU work
  // accumulates during the interval AFTER a RAF stamp
  // and is captured at the NEXT stamp, paired with
  // the interval that just ended. People steps (tick
  // top + 250ms heartbeat) and stepSimulation are sim;
  // renderer.render() alone is render. Suspension,
  // resume and quality transitions clear both and
  // re-baseline, so covered/mixed periods never record.
  private pendingSimMs = 0;
  private pendingRenderMs = 0;
  private lastDrawCalls = 0;
  // V3.2695 measurement split: the presented frame's
  // triangles + shadow flag + clock/phase, captured
  // with lastDrawCalls so the next tick's record()
  // pairs them with the frame they belong to.
  private lastTriangles = 0;
  private lastShadowFrame = false;
  private lastTimeOfDaySeconds = -1;
  private lastSkyPhase = 'unknown';
  // Secondary diagnostic work (pacing publish) runs in a bounded
  // 1.5ms fair slice, coalesced by key: never dropped, never piled.
  // V3.90: every slice task is timed into the independent perf
  // recorder, so heavy work appears in the JSON export by label.
  private secondaryWork = new SecondaryWorkScheduler(
    undefined, undefined, undefined,
    (label, ms) => getPerfRecorder().recordHeavyWork(label, ms)
  );
  private longTaskObserver: PerformanceObserver | null = null;
  private lastPacingPublishAt = 0;
  // Backpressure: a rejected pacing publish is retried next frame,
  // never silently dropped (ChatGPT objection, 2026-12-09).
  private pacingPublishRetryAt: number | null = null;
  private pacingPublishRejections = 0;
  // Real GPU timing via EXT_disjoint_timer_query_webgl2 when the
  // device supports it; absent support = GPU stays unmeasured and
  // classification is 'unknown', never inferred from render span.
  private gpuTimerExt: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null = null;
  // Pending queries carry the evidence generation + start stamp
  // captured at begin: a result begun before a quality-transition
  // reset() is rejected by the recorder, never counted fresh.
  private gpuQueries: {
    query: WebGLQuery; generation: number; startedAtMs: number;
    shadowFrame: boolean;
    // V3.2696: this frame's own draws/triangles/
    // clock/phase, attached after its render so
    // the settled sample carries its own frame.
    frame?: {
      drawCalls: number; triangles: number;
      timeOfDaySeconds: number; skyPhase: string;
    };
  }[] = [];
  private gpuTimerBroken = false;
  // Measured quality-transition cost (apply + first render).
  private pendingTransitionApplyMs: number | null = null;
  private elapsedTime = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    initialPayload: WorldSyncPayload,
    initialQualityTier: QualityTier,
    onCubeClick: (cubeId: number) => void,
    onCitizenClick?: (agentId: number) => void,
    onPrayerCitizenCompleted?: (sessionId: number, citizenId: number) => void,
    onPlacementHover?: (
      info: { cubeId: number; valid: boolean; messageAr: string } | null
    ) => void,
    onAlertBadgeClick?: (cubeId: number) => void,
    onUserCameraMove?: () => void
  ) {
    this.container = container;
    this.onPlacementHover = onPlacementHover;
    this.qualityTier = initialQualityTier;
    this.onCubeClick = onCubeClick;
    this.onCitizenClick = onCitizenClick;
    this.onAlertBadgeClick = onAlertBadgeClick;
    this.onUserCameraMove = onUserCameraMove;
    this.isSoftwareGl = detectSoftwareWebGL();
    this.framePacing.setRuntimeState(this.renderSuspended, this.isSoftwareGl);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    // Dynamic quality: the pixel ratio starts at the T0 cap (touch 1.5x,
    // desktop 2x) and applyQualityTier owns it from here on.
    this.devicePixelRatio = window.devicePixelRatio || 1;
    this.coarsePointer =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    this.renderer.setPixelRatio(
      this.isSoftwareGl
        ? 1
        : pixelRatioForTier(initialQualityTier, this.devicePixelRatio, this.coarsePointer)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Shadow refresh cadence is the tier's (High 1 / Medium 2 /
    // Low 3 frames); shadows themselves exist at every tier.
    this.renderer.shadowMap.autoUpdate = false;
    const initialQuality = qualityTierSettings(initialQualityTier);
    this.qualityGodRays = initialQuality.godRays;
    this.qualityClothWaves = initialQuality.clothWaves;
    this.qualityParticles = initialQuality.particles;
    this.qualityPennantSway = initialQuality.pennantSway;
    this.qualitySkyThrottleFrames = initialQuality.skyThrottleFrames;
    this.qualityShadowUpdateEveryFrames = initialQuality.shadowUpdateEveryFrames;
    this.qualityViewportScale = initialQuality.viewportScale;

    this.installSceneDrawAttribution();
    // V3.192 (owner defect): a cleared/unpainted canvas must read as
    // desert haze, never black — clear colour + CSS background match
    // the horizon so resize/context-loss gaps are invisible.
    this.renderer.setClearColor(HORIZON_COLOR, 1);
    const canvas = this.renderer.domElement;
    canvas.style.background = '#e8d9b0';
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    this.container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.skyTexture = createSkyTexture();
    this.scene.background = this.skyBgColor;
    // Perf68 dull fix: fog near (148) sat INSIDE the camera distance
    // (155), so even the kingdom centre was pre-washed toward fog colour
    // and the far edge ~1/3 fogged — the flat/dull lowest-tier look.
    // Near now clears the camera; far still melts the wilderness edge.
    this.scene.fog = new THREE.Fog(HORIZON_COLOR, 215, 400); // V1.9

    // Round-1 graphics (E1): gradient sky dome. The generated sky gradient
    // texture existed but was never used — the background was one flat colour,
    // which flattened every scene. This dome blends the horizon (fog colour,
    // so terrain melts into sky seamlessly) up into a deepened zenith, with
    // both colours driven per-frame by the living sky cycle.
    this.skyDomeMat = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x5f97c4) },
        bottomColor: { value: new THREE.Color(HORIZON_COLOR) },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        varying vec3 vDir;
        void main() {
          float h = clamp(normalize(vDir).y * 1.55 + 0.1, 0.0, 1.0);
          vec3 col = mix(bottomColor, topColor, pow(h, 0.72));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(430, 24, 12),
      this.skyDomeMat
    );
    this.skyDome.renderOrder = -10;
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // Procedural Studio Environment Map for crisp PBR reflections.
    // V3.59: deferred off the constructor/startup path — PMREM
    // generation blocked first paint; reflections arrive a frame
    // later with identical result.
    // V3.90: split into ordered slices (create -> generate ->
    // assign/dispose) so no single frame carries the whole job;
    // each slice is timed into the perf recorder by label. The
    // generate step itself is one GPU call and cannot be sliced
    // internally — it is measured, not hidden. Identical result.
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let pmremTexture: THREE.Texture | null = null;
    this.secondaryWork.enqueueChunked('env:pmrem', [
      () => {
        if (this.disposed) return;
        pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      },
      () => {
        if (this.disposed || !pmremGenerator) return;
        pmremTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      },
      () => {
        if (!this.disposed && pmremTexture) {
          this.envTexture = pmremTexture;
          this.scene.environment = this.envTexture;
        } else if (pmremTexture) {
          pmremTexture.dispose();
        }
        pmremGenerator?.dispose();
        pmremGenerator = null;
        pmremTexture = null;
      },
    ]);

    // Fixed Orthographic Isometric Camera
    this.camera = new THREE.OrthographicCamera(-50, 50, 50, -50, 1, 600);

    // Element 6.1 + V5 Living Clock: Sun/Moon DirectionalLight + sky/ground HemisphereLight
    this.hemiLight = new THREE.HemisphereLight(0xcfe8ef, 0xcaa96a, 0.75);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffd9a0, 2.3);
    this.sunLight.position.set(70, 78, 40);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 15;
    this.sunLight.shadow.camera.far = 260;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // V5 Prompt 1 Element 2: Static star field (600 stars) & procedural moon disc sprite
    const stars = createStarFieldPoints();
    this.starField = stars.points;
    this.starFieldMat = stars.material;
    this.scene.add(this.starField);

    this.moonTexture = createMoonDiscTexture();
    this.moonSpriteMat = new THREE.SpriteMaterial({
      map: this.moonTexture,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    this.moonSprite = new THREE.Sprite(this.moonSpriteMat);
    this.moonSprite.scale.set(16, 16, 1);
    this.moonSprite.visible = false;
    this.scene.add(this.moonSprite);

    // Procedural Canvas Textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.brickTexture = createBrickPavingTexture(maxAniso);
    this.naturalGroundTexture = createGeminiGroundAtlasTexture(maxAniso);
    this.terrainPatternsTexture = createTerrainPatternsTexture(maxAniso);
    this.sandBumpTexture = createSandBumpTexture(maxAniso);
    this.waterTexture = createWaterWaveTexture(maxAniso);
    this.awningTexture = createAwningTexture(maxAniso);
    this.dustTexture = createSoftCircleTexture();
    this.unstaffedTexture = createUnstaffedBadgeTexture();
    this.footprintTexture = createFootprintDecalTexture();
    this.blobShadowTexture = createBlobShadowTexture();
    this.privatePennantTexture = createPrivatePennantTexture();
    this.bankPennantTexture = createBankPennantTexture();

    this.buildingLib = createBuildingLibrary(
      this.awningTexture,
      this.unstaffedTexture,
      // Touch GPU/driver isolation for vanished building bodies
      // (owner Redmi 13/Brave 2026-12-10 09:12).
      { touchSafe: this.coarsePointer }
    );
    this.weatherFx = createWeatherFx(this.dustTexture);
    this.scene.add(this.weatherFx.group);
    this.peopleAgents = new PeopleAgentsManager(this.blobShadowTexture, this.coarsePointer);
    this.peopleAgents.setOnPrayerCompleted(onPrayerCitizenCompleted);
    this.streetLamps = new StreetLampsManager(this.coarsePointer);

    // Continuous smooth desert terrain mesh
    this.terrainGeometry = new THREE.PlaneGeometry(
      TERRAIN_SIZE,
      TERRAIN_SIZE,
      TERRAIN_SEGMENTS,
      TERRAIN_SEGMENTS
    );
    this.terrainGeometry.rotateX(-Math.PI / 2);
    // V3.11: world-space UV shared with horizon chunk (no seam).
    {
      const p = this.terrainGeometry.attributes.position as THREE.BufferAttribute;
      const uv = this.terrainGeometry.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const w = terrainWorldUv(p.getX(i), p.getZ(i));
        uv.setXY(i, w.u, w.v);
      }
    }
    const vertCount = this.terrainGeometry.attributes.position.count;
    this.terrainGeometry.setAttribute(
      'color',
      new THREE.BufferAttribute(new Float32Array(vertCount * 3), 3)
    );
    // V2.6: per-vertex biome weights (desert, plain, plateau, shore)
    // blend the Gemini atlas quadrants in the wilderness material.
    this.terrainGeometry.setAttribute(
      'aBiome',
      new THREE.BufferAttribute(new Float32Array(vertCount * 4), 4)
    );

    // V2.0: guaranteed-visible basic terrain (same isolation as
    // building bodies / people / lamps). MeshStandardMaterial PBR
    // night lighting washed the vertex biome colours into one
    // uniform grey-brown void live (check 12:25) even though the
    // data weights/tints were decisive. Basic material lets the
    // desert/plain/plateau vertex colours reach the screen day and
    // night; applySkyCycle tints it by darkness so night stays
    // natural, and it is cheaper (speed kept).
    // V2.4: wilderness ground uses the soft natural detail map;
    // the brick-drawn kingdom's owned ground keeps its original
    // sand texture/material untouched (owner 14:08: leave it).
    // One mesh, two draw groups partitioned on rebuild.
    this.terrainMaterial = this.makeTerrainMaterial(getKingdomTerrainPatternIndex());
    this.ownedTerrainMaterial = new THREE.MeshBasicMaterial({
      map: this.brickTexture,
      vertexColors: true,
    });
    this.terrainMesh = new THREE.Mesh(
      this.terrainGeometry,
      [this.terrainMaterial, this.ownedTerrainMaterial]
    );
    this.terrainMesh.receiveShadow = true;
    this.terrainMesh.castShadow = false;
    this.scene.add(this.terrainMesh);
    // V3.8 horizon chunk: one coarse outer ring/plane under the
    // detailed centre, rebuilt only with terrain (partial update:
    // neighbours/search/visit never rebuild it). Same material,
    // same shore field, heights and colours — edges dissolve into
    // fog/horizon instead of showing a sandbox rectangle.
    this.horizonTerrainGeometry = new THREE.PlaneGeometry(
      WORLD_HORIZON * 2, WORLD_HORIZON * 2, 160, 160);
    this.horizonTerrainGeometry.rotateX(-Math.PI / 2);
    // V3.11: warp vertices toward the detailed seam and use the
    // SAME world-space UV, so neither facet size nor texture
    // scale/phase changes where the detailed chunk ends.
    {
      const p = this.horizonTerrainGeometry.attributes.position as THREE.BufferAttribute;
      const uv = this.horizonTerrainGeometry.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = horizonWarpCoordinate(p.getX(i) / WORLD_HORIZON);
        const z = horizonWarpCoordinate(p.getZ(i) / WORLD_HORIZON);
        p.setX(i, x); p.setZ(i, z);
        const w = terrainWorldUv(x, z);
        uv.setXY(i, w.u, w.v);
      }
    }
    const hCount = this.horizonTerrainGeometry.attributes.position.count;
    this.horizonTerrainGeometry.setAttribute('color',
      new THREE.BufferAttribute(new Float32Array(hCount * 3), 3));
    this.horizonTerrainGeometry.setAttribute('aBiome',
      new THREE.BufferAttribute(new Float32Array(hCount * 4), 4));
    // V3.9 (احمد V3.8 phone: brick floor gone, beautiful look
    // spoiled): coarse horizon triangles interpolated above the
    // flat owned brick floor and painted wilderness over the
    // kingdom. Horizon is backdrop only — drawn first with no
    // depth write, so detailed brick terrain always wins while
    // sandbox edges still dissolve into the horizon.
    this.horizonTerrainMaterial = this.terrainMaterial.clone();
    this.horizonTerrainMaterial.onBeforeCompile = this.terrainMaterial.onBeforeCompile;
    this.horizonTerrainMaterial.customProgramCacheKey =
      this.terrainMaterial.customProgramCacheKey;
    this.horizonTerrainMaterial.depthWrite = false;
    this.horizonTerrainMesh = new THREE.Mesh(
      this.horizonTerrainGeometry, this.horizonTerrainMaterial);
    this.horizonTerrainMesh.renderOrder = -1;
    // V3.11: no height drop — backdrop depth rules already keep
    // brick floor on top; a drop drew a cliff line at the seam.
    this.horizonTerrainMesh.receiveShadow = false;
    this.scene.add(this.horizonTerrainMesh);

    // Water materials (shared across merged lake meshes)
    // V2.2: basic water — guaranteed visible on touch, cheaper,
    // calm blue; night-graded in applySkyCycle.
    this.waterMaterial = new THREE.MeshBasicMaterial({
      color: 0x7fb0c2, // V2.4 calm sea
      map: this.waterTexture,
      // V2.8: opaque — transparent water over the shore read as
      // sea/land overlap (owner on V2.7).
      opacity: 1,
    });
    this.foamMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    // Organic feathered placement hover decal (never a square border)
    const decalGeo = new THREE.PlaneGeometry(10.5, 10.5);
    decalGeo.rotateX(-Math.PI / 2);
    this.hoverDecalMat = new THREE.MeshBasicMaterial({
      map: this.footprintTexture,
      color: 0xfff0be,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.hoverDecalMesh = new THREE.Mesh(decalGeo, this.hoverDecalMat);
    this.hoverDecalMesh.visible = false;
    this.hoverDecalMesh.renderOrder = 10;
    // V3.2752: red slash child of the decal — it inherits the
    // decal's position/scale/hiding, shown only on a forbidden
    // build cell so the mark sits on the cell itself.
    const slashGeo = new THREE.PlaneGeometry(9.2, 1.15);
    slashGeo.rotateX(-Math.PI / 2);
    this.forbiddenSlashMesh = new THREE.Mesh(
      slashGeo,
      new THREE.MeshBasicMaterial({
        color: 0xe05848,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      })
    );
    this.forbiddenSlashMesh.position.y = 0.04;
    this.forbiddenSlashMesh.rotation.y = Math.PI / 4;
    this.forbiddenSlashMesh.visible = false;
    this.forbiddenSlashMesh.renderOrder = 11;
    this.hoverDecalMesh.add(this.forbiddenSlashMesh);

    // Ground selection ring (soft golden circle, never a box outline)
    const selGeo = new THREE.RingGeometry(4.45, 5.05, 48);
    selGeo.rotateX(-Math.PI / 2);
    this.selectionRingMat = new THREE.MeshBasicMaterial({
      color: 0xe6b84b,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.selectionRingMesh = new THREE.Mesh(selGeo, this.selectionRingMat);
    this.selectionRingMesh.visible = false;
    this.selectionRingMesh.renderOrder = 12;

    this.bulkSelectionMat = new THREE.MeshBasicMaterial({
      color: 0x2ee59d,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });

    const validPlotsMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
      depthTest: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.validPlotsMesh = new THREE.InstancedMesh(selGeo, validPlotsMat, 288);
    this.validPlotsMesh.count = 0;
    this.validPlotsMesh.visible = false;
    this.validPlotsMesh.renderOrder = 11;
    // V3.2480: instanced bounding sphere is computed
    // once and never invalidated — later marks
    // outside it would be culled wholesale.
    this.validPlotsMesh.frustumCulled = false;
    this.validPlotsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // Element 3: Shared golden shimmer geometry & material for purchasable adjacent land
    this.purchasableShimmerGeo = new THREE.PlaneGeometry(9.6, 9.6);
    this.purchasableShimmerGeo.rotateX(-Math.PI / 2);
    this.purchasableShimmerMat = new THREE.MeshBasicMaterial({
      map: this.footprintTexture,
      color: 0xf4c859,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    // Province center highlight ring (3s golden pulse when clicked from Province Panel)
    const provHlGeo = new THREE.RingGeometry(2.6, 3.35, 36);
    provHlGeo.rotateX(-Math.PI / 2);
    this.provinceHighlightRingMat = new THREE.MeshBasicMaterial({
      color: 0xf6cf65,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.provinceHighlightRingMesh = new THREE.Mesh(
      provHlGeo,
      this.provinceHighlightRingMat
    );
    this.provinceHighlightRingMesh.visible = false;
    this.provinceHighlightRingMesh.renderOrder = 13;

    this.wilderness = new WildernessProps();
    this.tagSceneDrawRoots();
    this.scene.add(
      this.wilderness.group,
      this.waterGroup,
      this.provinceRoadsGroup,
      this.fadingFxGroup,
      this.boundaryGroup,
      this.purchasableGroup,
      this.alertBadgeGroup,
      this.buildingsGroup,
      this.provinceDressGroup,
      this.campGroup,
      this.privatePennantGroup,
      this.bankPennantGroup,
      this.embassyGroup,
      this.neighbourGroup,
      this.bridgeGroup,
      this.streetLamps.group,
      this.peopleAgents.group,
      this.transportVisuals.group,
      this.cemeteryVisuals.group,
      this.fxGroup,
      this.hoverDecalMesh,
      this.selectionRingMesh,
      this.bulkSelectionGroup,
      this.validPlotsMesh,
      this.provinceHighlightRingMesh
    );

    // Frame camera on owned territory right on load
    this.frameOwnedTerritory(initialPayload.cubes, true);
    this.syncState(initialPayload);
    this.initialSyncDone = true;

    this.updateSize();
    // V3.2498: the frame above ran before syncState
    // (no advisor agent yet) and before updateSize
    // (viewport still 1x1 fake aspect), so its
    // advisor-including shift was composed for a
    // square screen and could leave him outside a
    // portrait frame until recenter. Reframe once
    // now that both are real; immediate, nothing is
    // on screen yet.
    this.frameOwnedTerritory(initialPayload.cubes, true);
    // V3.2499: reframe may change frustum height
    // after updateSize already projected — refresh
    // projection or first frame pops one zoom step.
    this.updateCameraProjection();
    this.updateCameraTransform();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.updateSize());
    this.resizeObserver.observe(this.container);

    this.bindEvents();
    this.startLoop();
  }

  public frameOwnedTerritory(cubes: Cube[], immediate = false): void {
    this.followAgentId = null;
    // A programmatic reframe replaces any flick inertia in flight.
    this.panVelocityX = 0;
    this.panVelocityY = 0;
    // V3.2494: frame including the advisor figure —
    // asymmetric expansion (village join) reframed on
    // owned cells alone and pushed him out of frame.
    // Before he exists (first load), include the
    // palace cell with margin for his doorstep spot.
    const advisorPos = this.peopleAgents.advisorWorldPosition();
    const palace = advisorPos ? null : cubes.find(
      (c) => c.owner === 'player' && c.themeId === 'palace');
    const palacePos = palace
      ? cellToWorldCenter(palace.row, palace.col) : null;
    const bounds = getOwnedTerritoryBounds(cubes,
      advisorPos
        ? { ...advisorPos, margin: 2.5 }
        : palacePos
          ? { ...palacePos, margin: 8 }
          : undefined);
    this.framedSpan = bounds.span;
    this.desiredTarget.set(bounds.centerX, 0, bounds.centerZ);
    // Round-1 graphics (E5): frame noticeably closer so the world reads large,
    // not miniature — span x1.35 instead of x1.95, cap 84 instead of 92. This
    // runs on load / explicit framing only; land purchases never call it, so
    // the "camera stays put on purchase" rule is untouched.
    // Orientation refinement (2026-12-06): the span rule above is the
    // TALL-viewport composition; in a wide viewport the pure framing
    // module composes by projected height instead (see framingCamera).
    const desiredFrustum = framedFrustumHeight(
      bounds.span,
      this.viewportWidth / this.viewportHeight
    );
    this.desiredFrustumHeight = desiredFrustum;
    // Span growth caps in portrait; shift the target
    // itself so the advisor projects inside the frame.
    const includePos = advisorPos ?? palacePos;
    if (includePos) {
      const shifted = targetIncludingPoint(
        { x: bounds.centerX, z: bounds.centerZ },
        includePos,
        desiredFrustum,
        this.viewportWidth / this.viewportHeight
      );
      this.desiredTarget.set(shifted.x, 0, shifted.z);
    }
    // V3.2500: remember this framing so a later
    // tall/wide rotation can recompose the shift.
    this.framedCenter = { x: bounds.centerX, z: bounds.centerZ };
    this.framedInclude = includePos
      ? { x: includePos.x, z: includePos.z } : null;
    this.framedTarget = {
      x: this.desiredTarget.x, z: this.desiredTarget.z,
    };
    if (immediate) {
      this.currentTarget.copy(this.desiredTarget);
      this.currentFrustumHeight = desiredFrustum;
    }
    this.refitSunShadowCamera(cubes);
  }

  // Element 6.2: Refit sun orthographic shadow frustum tightly around owned territory + 12u margin
  private refitSunShadowCamera(cubes: Cube[]): void {
    const bounds = getOwnedTerritoryBounds(cubes);
    const frustumWidth = bounds.span + 24; // +12 units margin on every side
    const half = frustumWidth / 2;

    this.sunTargetX = bounds.centerX;
    this.sunTargetZ = bounds.centerZ;
    this.sunLight.target.position.set(bounds.centerX, 0, bounds.centerZ);
    const sky = evaluateSkyState(this.renderedClockSeconds);
    this.sunLight.position.set(
      bounds.centerX + sky.sunOffset.x,
      sky.sunOffset.y,
      bounds.centerZ + sky.sunOffset.z
    );
    this.sunLight.target.updateMatrixWorld();

    const shadowCam = this.sunLight.shadow.camera;
    shadowCam.left = -half;
    shadowCam.right = half;
    shadowCam.top = half;
    shadowCam.bottom = -half;
    shadowCam.near = 15;
    shadowCam.far = 260;
    shadowCam.updateProjectionMatrix();

    // Dynamic quality: the shadow-map size is the TIER's size, not the
    // frustum's. The legacy rule (frustum < 70 ? 4096 : 2048) gave the
    // SMALLEST kingdom the LARGEST map — 4096x4096 at genesis, the
    // dominant baseline cost on a phone. T0 caps it at 2048; refit only
    // ever tightens the frustum, never the resolution.
    const tierShadowSize = qualityTierSettings(this.qualityTier).shadowMapSize;
    this.sunLight.castShadow = !this.isSoftwareGl;
    if (this.sunLight.shadow.mapSize.width !== tierShadowSize) {
      this.sunLight.shadow.mapSize.set(tierShadowSize, tierShadowSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
      this.sunLight.shadow.needsUpdate = true;
    }
  }

  // V5 Prompt 1 Element 2: Pure continuous sky/sun/moon/fog/stars update driven by secondsOfDay
  private applySkyCycle(secondsOfDay: number): void {
    const sky = evaluateSkyState(secondsOfDay);
    this.currentLampGlow = sky.lampGlow;
    this.diagSky = { darkness: sky.darkness, terrainTint: sky.terrainTint, basicTint: sky.basicTint, waterTint: sky.waterTint, phase: sky.phase };

    this.sunLight.color.setHex(sky.sunColorHex);
    this.baseSunIntensity = sky.sunIntensity;
    this.sunLight.intensity = sky.sunIntensity;
    this.sunLight.position.set(
      this.sunTargetX + sky.sunOffset.x,
      sky.sunOffset.y,
      this.sunTargetZ + sky.sunOffset.z
    );

    this.hemiLight.color.setHex(sky.hemiSkyHex);
    this.hemiLight.groundColor.setHex(sky.hemiGroundHex);
    this.baseHemiIntensity = sky.hemiIntensity;
    this.hemiLight.intensity = sky.hemiIntensity;
    // Owner night defect 2026-12-09 20:44: foundation decals use an
    // unlit basic material, so at night they stayed bright while lit
    // buildings/terrain went near-black — empty glowing circles.
    // Tint the decal with darkness so buildings stay the readable layer.
    const decalTint = 0.92 - sky.darkness * 0.38;
    this.buildingLib.materials.packedEarth.color.setRGB(decalTint, decalTint, decalTint);
    this.buildingLib.materials.blobShadow.opacity = 0.85 - sky.darkness * 0.3;
    this.buildingLib.materials.buildingShadow.opacity = 0.96 - sky.darkness * 0.32;
    // V3.1076: unlit basic surfaces carry the visible night. Owner
    // phone 21:07 read as daylight because these tints stopped at
    // 0.60/0.65; the sky sample now owns deeper tints (terrain
    // 0.38, bodies 0.45, water 0.40 at full night) while lamp
    // pools/halos carry the warm light. Re-tint loops run only
    // when darkness actually moved (constant all day / all night).
    const tintMatCount =
      this.buildingLib.basicBodyMaterials.length +
      this.peopleAgents.basicPeopleMaterials.length;
    if (
      Math.abs(sky.darkness - this.lastTintDarkness) > 0.002 ||
      tintMatCount !== this.lastTintMatCount
    ) {
      this.lastTintDarkness = sky.darkness;
      this.lastTintMatCount = tintMatCount;
      // V3.1107: per-channel cool tints (sky.terrainTint /
      // sky.basicTint scalars remain the darkness depth record);
      // grey scalar alone washed night colours muddy.
      const tintRgb = (
        color: THREE.Color,
        rgb: { r: number; g: number; b: number }
      ) => { color.r *= rgb.r; color.g *= rgb.g; color.b *= rgb.b; };
      for (const entry of this.buildingLib.basicBodyMaterials) {
        entry.mat.color.copy(entry.base);
        tintRgb(entry.mat.color, sky.basicTintRgb);
      }
      for (const entry of this.peopleAgents.basicPeopleMaterials) {
        entry.mat.color.copy(entry.base);
        tintRgb(entry.mat.color, sky.basicTintRgb);
      }
      for (const mat of [
        this.terrainMaterial,
        this.ownedTerrainMaterial,
        this.horizonTerrainMaterial,
      ]) {
        mat.color.copy(this.terrainSkinTint);
        tintRgb(mat.color, sky.terrainTintRgb);
      }
      this.wilderness.setNightTint(sky.basicTint);
      this.waterMaterial.color.setHex(0x7fb0c2);
      tintRgb(this.waterMaterial.color, sky.waterTintRgb);
    }

    // Perf68: shadowless tiers (T2/T3, manual low) lose shadow depth;
    // a small exposure lift keeps colours readable instead of dull.
    this.renderer.toneMappingExposure =
      sky.exposure * (this.qualityTier >= 2 ? 1.02 : 1);
    this.scene.environmentIntensity = sky.envIntensity;

    this.skyBgColor.setHex(sky.skyColorHex);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.setHex(sky.fogColorHex);
    }

    // Sky dome: horizon follows fog exactly (seamless terrain melt), zenith
    // is the sky colour deepened toward blue by daylight amount.
    (this.skyDomeMat.uniforms.bottomColor.value as THREE.Color).setHex(
      sky.fogColorHex
    );
    this.skyZenithColor.setHex(sky.skyColorHex);
    this.skyZenithColor.lerp(ZENITH_TINT, 0.5 * (1 - sky.darkness));
    (this.skyDomeMat.uniforms.topColor.value as THREE.Color).copy(
      this.skyZenithColor
    );
    this.skyDome.position.set(this.currentTarget.x, 0, this.currentTarget.z);

    // Golden-hour factor from the sun-intensity bell (0 at noon and at night,
    // 1 at dawn/dusk) — drives the LEGENDARY palace light-ray crown.
    const dayElevation = THREE.MathUtils.clamp(
      (sky.sunIntensity - 0.35) / 1.95,
      0,
      1
    );
    this.currentGoldenFactor = Math.sin(dayElevation * Math.PI);

    // Star field visibility & opacity (single static Points object)
    this.streetLamps.updateGlow(sky.lampGlow);
    this.starField.position.set(this.currentTarget.x, 0, this.currentTarget.z);
    if (sky.starOpacity > 0.01) {
      this.starField.visible = true;
      this.starFieldMat.opacity = sky.starOpacity;
    } else {
      this.starField.visible = false;
      this.starFieldMat.opacity = 0;
    }

    // Moon disc sprite along mirrored night arc above the horizon
    if (sky.moonOpacity > 0.01) {
      this.moonSprite.visible = true;
      this.moonSpriteMat.opacity = sky.moonOpacity;
      const moonAngle = sky.moonProgress * Math.PI;
      const mx = this.currentTarget.x - Math.cos(moonAngle) * 145 - 60;
      const my = 42 + Math.sin(moonAngle) * 58;
      const mz = this.currentTarget.z - 125 + Math.sin(moonAngle) * 28;
      this.moonSprite.position.set(mx, my, mz);
    } else {
      this.moonSprite.visible = false;
      this.moonSpriteMat.opacity = 0;
    }
  }

  // Chain Step 2 (element 4): per-frame weather. Runs AFTER applySkyCycle
  // so its two honest effects — cloud cover dimming the sun the sky cycle
  // just set, and a storm pulling the fog in — layer over the sky without
  // ever feeding back into it. Disabling the weather restores the base
  // fog exactly; no game number can observe any of this.
  private updateWeather(): void {
    if (!this.weatherEnabled) return;
    const state = evaluateWeather(this.gameDay, this.renderedClockSeconds);
    this.weatherFx.update(this.elapsedTime, state);
    const dim = 1 - 0.32 * state.cloudCover;
    this.sunLight.intensity = this.baseSunIntensity * dim;
    this.hemiLight.intensity = this.baseHemiIntensity * (1 - 0.15 * state.cloudCover);
    if (this.scene.fog instanceof THREE.Fog) {
      const range = stormFogRange(state.stormIntensity, this.baseFogNear, this.baseFogFar);
      this.scene.fog.near = range.near;
      this.scene.fog.far = range.far;
    }
  }

  /** Settings hook (completion plan element 6): weather off = base sky only. */
  public setWeatherEnabled(enabled: boolean): void {
    this.weatherEnabled = enabled;
    this.weatherFx.group.visible = enabled;
    if (!enabled && this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.near = this.baseFogNear;
      this.scene.fog.far = this.baseFogFar;
    }
  }

  /**
   * Dynamic quality scaling: apply one tier (rendering flags only).
   * Called by the governor (App -> WorldCanvas) when the tier changes.
   * Safe to call repeatedly with the same tier; every shed ornament
   * keeps its state so stepping back up restores it exactly:
   *  - shadows: castShadow toggles the light (no material recompile —
   *    a non-casting light contributes no shadow factor); a size
   *    change disposes the old shadow map exactly like the refit does.
   *  - god-rays: hidden once here; the per-frame block recomputes
   *    visibility every frame when re-enabled.
   *  - cloth: vertex writes resume from base positions when re-enabled.
   *  - particles: dust is disposed on the way down (no frozen puffs
   *    mid-air); sea sparkles are hidden and re-shown, their loop
   *    repositions them every frame when re-enabled.
   *  - weather: the existing setWeatherEnabled hook (restores base fog).
   *  - viewport: updateSize() re-applies the drawing-buffer scale.
   */
  public applyQualityTier(tier: QualityTier): void {
    // Safe transition: same tier is a no-op (no traversal, no
    // resize, no shadow realloc). A real transition only flips
    // rendering flags + DPR + shadow cadence/size — it never
    // rebuilds the world, reloads textures, or deletes detail.
    if (tier === this.qualityTier && this.qualityAppliedOnce) return;
    const transitionStart = performance.now();
    const changed = tier !== this.qualityTier;
    const s = qualityTierSettings(tier);
    this.qualityTier = tier;
    this.qualityAppliedOnce = true;
    // Regroup evidence after a transition: post-transition quality
    // decisions must earn the 120-sample gate on fresh samples.
    if (changed) {
      this.framePacing.reset(transitionStart);
      this.clearPendingFrameWork();
      this.lastFrameStampMs = 0;
    }

    // Shadows exist at every tier (triple-agreement quality floor).
    this.sunLight.castShadow = !this.isSoftwareGl;
    if (this.sunLight.shadow.mapSize.width !== s.shadowMapSize) {
      this.sunLight.shadow.mapSize.set(s.shadowMapSize, s.shadowMapSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
      this.sunLight.shadow.needsUpdate = true;
    }
    this.qualityShadowUpdateEveryFrames = s.shadowUpdateEveryFrames;

    const nextPixelRatio = this.isSoftwareGl
      ? 1
      : pixelRatioForTier(tier, this.devicePixelRatio, this.coarsePointer);
    // V3.2697: setPixelRatio resizes/clears the buffer
    // even for the identical value (first same-tier
    // apply on entry); only a real DPR change applies.
    if (nextPixelRatio !== this.renderer.getPixelRatio()) {
      this.renderer.setPixelRatio(nextPixelRatio);
    }

    this.qualityGodRays = s.godRays;
    this.qualityClothWaves = s.clothWaves;
    this.qualityParticles = s.particles;
    this.qualityPennantSway = s.pennantSway;
    this.qualitySkyThrottleFrames = s.skyThrottleFrames;

    if (!s.godRays) {
      for (const handle of this.buildingsMap.values()) {
        if (handle.lightRayFx) handle.lightRayFx.beamsGroup.visible = false;
      }
    }
    if (!s.particles) {
      this.clearDustAndSparkles();
    } else {
      for (const sp of this.seaSparkles) sp.sprite.visible = true;
    }

    this.applyCitizenShadowTier();
    this.setWeatherEnabled(s.weather);

    this.qualityViewportScale = s.viewportScale;
    // setPixelRatio alone does not resize the drawing buffer; apply
    // the new resolution immediately so quality changes are visible.
    this.updateSize();
    if (changed) {
      this.pendingTransitionApplyMs = performance.now() - transitionStart;
    }
  }

  private applyCitizenShadowTier(): void {
    const enabled = !this.isSoftwareGl; // citizen shadows at every tier
    this.peopleAgents.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      if (mesh.userData.baseCastShadow === undefined) {
        mesh.userData.baseCastShadow = mesh.castShadow;
      }
      mesh.castShadow = enabled && mesh.userData.baseCastShadow === true;
    });
  }

  /** Current effective quality tier (for the Settings readout). */
  public getQualityTier(): QualityTier {
    return this.qualityTier;
  }

  private clearDustAndSparkles(): void {
    for (const p of this.dustParticles) {
      this.fxGroup.remove(p.sprite);
      p.sprite.material.dispose();
    }
    this.dustParticles.length = 0;
    for (const sp of this.seaSparkles) sp.sprite.visible = false;
  }

  // V3.42: ONE natural terrain material for my kingdom AND every
  // neighbour kingdom — same Gemini atlas, same biome shader,
  // same Flow pattern tile (his pattern index for his kingdom),
  // same fog. A bare vertex-colour patch read as a pale floating
  // slab in the V3.41 visit sim.
  private makeTerrainMaterial(patternIndex: number): THREE.MeshBasicMaterial {
    const mat = new THREE.MeshBasicMaterial({
      map: this.naturalGroundTexture,
      vertexColors: true,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uPatternAtlas = { value: this.terrainPatternsTexture };
      shader.uniforms.uPatternIndex = { value: patternIndex };
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>',
          '#include <common>\nattribute vec4 aBiome;\nvarying vec4 vBiome;')
        .replace('#include <begin_vertex>',
          '#include <begin_vertex>\nvBiome = aBiome;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>',
          '#include <common>\nvarying vec4 vBiome;\nuniform sampler2D uPatternAtlas;\nuniform float uPatternIndex;')
        .replace('#include <map_fragment>', `
          vec2 tileUv = fract(vMapUv);
          vec2 qUv = 0.02 + tileUv * 0.46;
          vec4 atlasSample =
            texture2D(map, qUv + vec2(0.0, 0.5)) * vBiome.x +
            texture2D(map, qUv + vec2(0.5, 0.5)) * vBiome.y +
            texture2D(map, qUv + vec2(0.0, 0.0)) * vBiome.z +
            texture2D(map, qUv + vec2(0.5, 0.0)) * vBiome.w;
          float pCol = mod(uPatternIndex, 5.0);
          float pRow = floor(uPatternIndex / 5.0);
          vec2 pUv = vec2((pCol + fract(vMapUv.x * 0.45)) / 5.0,
                          1.0 - (pRow + 1.0 - fract(vMapUv.y * 0.45)) / 4.0);
          vec4 patternSample = texture2D(uPatternAtlas, pUv);
          float landW = 1.0 - vBiome.w;
          diffuseColor *= mix(atlasSample, patternSample, 0.38 * landW);`);
    };
    mat.customProgramCacheKey = () => 'v36-flow-patterns';
    return mat;
  }

  // V3.7: adjacent kingdoms visible on the ground (lightweight
  // capital silhouettes in their own terrain-pattern colours, ~50
  // plots of border in world logic; compressed here to the terrain
  // edge so neighbours read at a glance without heavy geometry).

  /** V3.53/V3.394/V3.1056: bridge deck on any terrain — wooden
   * (1 cell) or wider stone (2 cells). Connected segments merge
   * as one structure under the ONE connection definition
   * (bridgeDeckPlan): end-to-end decks meet exactly at the cell
   * boundary with one shared joint post+pier; a perpendicular
   * junction apron reaches the side deck's edge where its rail
   * opens a gap; a wood/stone joint flares the narrow deck
   * gradually to the wide width. Free ends keep a 2.5-unit
   * abutment. Deck top y=0.42 so people read as ON the bridge.
   * Local +x runs start->end; for S segments rotation -PI/2 maps
   * it north->south and local +z to world west, so world lateral
   * sides flip sign in local space. */
  private makeBridgeMesh(bridge: Bridge, bridges: Bridge[]): THREE.Group {
    const g = new THREE.Group();
    tagSceneDrawGroup(g, 'static');
    const cells = bridgeCells(bridge);
    const first = cellToWorldCenter(cells[0].r, cells[0].c);
    const last = cellToWorldCenter(cells[cells.length - 1].r, cells[cells.length - 1].c);
    const cx = (first.x + last.x) / 2, cz = (first.z + last.z) / 2;
    const plan = bridgeDeckPlan(bridge, bridges);
    const width = plan.width;
    const deckMat = new THREE.MeshBasicMaterial({
      color: bridge.kind === 'stone' ? 0xb8a888 : 0x9a6b3f,
      side: THREE.DoubleSide });
    const railMat = new THREE.MeshBasicMaterial({
      color: bridge.kind === 'stone' ? 0x8d7c5c : 0x6e4a26 });
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(plan.length, 0.5, width), deckMat);
    deck.position.set(plan.centerOffset, 0.17, 0);
    g.add(deck);
    const axisStart = plan.centerOffset - plan.length / 2;
    const axisEnd = plan.centerOffset + plan.length / 2;
    const half = BRIDGE_DEFS[bridge.kind].span * 5;
    // Transition flares: triangular wedges beside the narrow deck
    // widening it to the wide deck's width at the joint.
    for (const t of plan.transitions) {
      const joint = t.end === 'end' ? half : -half;
      const inward = joint + (t.end === 'end' ? -t.length : t.length);
      for (const side of [-1, 1]) {
        const a: [number, number] = [joint, side * t.fromWidth / 2];
        const b: [number, number] = [joint, side * t.toWidth / 2];
        const c: [number, number] = [inward, side * t.fromWidth / 2];
        const y0 = -0.08, y1 = 0.42;
        const tri = (pts: Array<[number, number, number]>) =>
          pts.flatMap(([x, y, z]) => [x, y, z]);
        const positions = new Float32Array([
          ...tri([[a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]]]),
          ...tri([[a[0], y0, a[1]], [c[0], y0, c[1]], [b[0], y0, b[1]]]),
          ...tri([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]]]),
          ...tri([[a[0], y0, a[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]]),
          ...tri([[b[0], y0, b[1]], [c[0], y0, c[1]], [c[0], y1, c[1]]]),
          ...tri([[b[0], y0, b[1]], [c[0], y1, c[1]], [b[0], y1, b[1]]]),
          ...tri([[c[0], y0, c[1]], [a[0], y0, a[1]], [a[0], y1, a[1]]]),
          ...tri([[c[0], y0, c[1]], [a[0], y1, a[1]], [c[0], y1, c[1]]]),
        ]);
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position',
          new THREE.BufferAttribute(positions, 3));
        geo.computeVertexNormals();
        g.add(new THREE.Mesh(geo, deckMat));
        // Diagonal rail following the flare edge.
        const dx = joint - inward;
        const dz = side * (t.toWidth - t.fromWidth) / 2;
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(Math.hypot(dx, dz), 0.28, 0.28), railMat);
        rail.position.set((joint + inward) / 2, 1.15,
          side * ((t.fromWidth + t.toWidth) / 4 - 0.14));
        rail.rotation.y = -Math.atan2(dz, dx);
        g.add(rail);
      }
    }
    for (const side of [-1, 1] as const) {
      // Rail intervals: full length minus junction gaps on this
      // world side minus transition zones (diagonal rail there).
      const worldSide = bridge.dir === 'S' ? -side : side;
      let intervals: Array<[number, number]> = [[axisStart, axisEnd]];
      const cut = (lo: number, hi: number) => {
        intervals = intervals.flatMap(([a, b]) => {
          if (hi <= a || lo >= b) return [[a, b] as [number, number]];
          const out: Array<[number, number]> = [];
          if (lo > a) out.push([a, lo]);
          if (hi < b) out.push([hi, b]);
          return out;
        });
      };
      for (const gap of plan.railGaps) {
        if (gap.side === worldSide) {
          cut(gap.centerOffset - gap.width / 2,
            gap.centerOffset + gap.width / 2);
        }
      }
      for (const t of plan.transitions) {
        const joint = t.end === 'end' ? half : -half;
        const inward = joint + (t.end === 'end' ? -t.length : t.length);
        cut(Math.min(joint, inward), Math.max(joint, inward));
      }
      for (const [a, b] of intervals) {
        if (b - a < 0.05) continue;
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(b - a, 0.28, 0.28), railMat);
        rail.position.set((a + b) / 2, 1.15, side * (width / 2 - 0.14));
        g.add(rail);
      }
      for (const x of plan.postOffsets) {
        const inGap = plan.railGaps.some((gap) =>
          gap.side === worldSide
          && Math.abs(x - gap.centerOffset) < gap.width / 2);
        if (inGap) continue;
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.3, 1.15, 0.3), railMat);
        post.position.set(x, 0.6,
          side * (bridgeDeckWidthAt(plan, x) / 2 - 0.14));
        g.add(post);
      }
    }
    for (const x of plan.pierOffsets) {
      for (const side of [-1, 1]) {
        const pier = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 1.6, 0.7), railMat);
        pier.position.set(x, -0.5, side * (width / 2 - 0.4));
        g.add(pier);
      }
    }
    g.position.set(cx, 0, cz);
    if (bridge.dir === 'S') g.rotation.y = -Math.PI / 2;
    g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
    return g;
  }

  private syncBridges(bridges: Bridge[]): void {
    const sig = JSON.stringify(bridges);
    if (sig === this.bridgeSignature) return;
    this.bridgeSignature = sig;
    for (const child of [...this.bridgeGroup.children]) {
      this.bridgeGroup.remove(child);
      child.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        (m.material as THREE.Material | undefined)?.dispose?.();
      });
    }
    for (const bridge of bridges) this.bridgeGroup.add(this.makeBridgeMesh(bridge, bridges));
  }

  private syncNeighbourKingdoms(list: NeighbourPlacement[]): void {
    // V3.33 (owner): kingdom 1 and kingdom 2 SEE each other for
    // real — same engine, full scale, his skins, his terrain, his
    // people moving. No compressed miniature, no fallback blocks,
    // no static picture. Read-only: nothing here touches my save.
    // V3.41: clear MY terrain + wilderness props out of every
    // neighbour kingdom before judging his buildings — my grey
    // plateau/spire must never stand وسط مبانيه.
    const centers = list.map((n) => ({ x: 45 + n.dx * 155, z: 45 + n.dy * 155 }));
    const centersSig = centers.map((c) => `${c.x},${c.z}`).join('|');
    if (centersSig !== this.neighbourCentersSignature) {
      this.neighbourCentersSignature = centersSig;
      setNeighbourKingdomCenters(centers);
      this.wilderness.setNeighbourCenters(centers);
      this.rebuildTerrainVerticesAndColors(this.seaCoords, this.lastOwnedCoords);
      if (this.latestState?.cubes) this.scheduleWildernessSync(this.latestState.cubes, this.seaCoords);
    }
    // V3.47: structural signature only — population/updatedAt
    // snapshots must not rebuild his terrain on the visitor's
    // main thread (blocked frames + capped dt = statues).
    const sig = neighbourStructuralSignature(list);
    if (sig === this.neighbourSignature) {
      this.adjustNeighbourPeopleCounts(list);
      return;
    }
    this.neighbourSignature = sig;
    this.neighbourPositions.clear();
    this.neighbourPeople = [];
    this.neighbourGroupsByUid.clear();
    this.neighbourLinenByUid.clear();
    this.neighbourSeedByUid.clear();
    for (const child of [...this.neighbourGroup.children]) {
      this.neighbourGroup.remove(child);
      this.peopleAgents.releaseModelBody(child);
      child.traverse((o) => {
        if (o.userData.sharedBuildingLib) return;
        if (o.userData.sharedCitizenModel) return;
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | undefined;
        if (mat && !(mat as THREE.MeshBasicMaterial).map) mat.dispose?.();
      });
    }
    const mySeedIdentity = this.latestState?.cubes ? null : null;
    void mySeedIdentity;
    // V3.58: one neighbour kingdom per frame slice — building all
    // (12,769-vertex patch + buildings + people each) in one call
    // froze the screen for seconds on the owner's phone.
    this.neighbourLatestList = list;
    this.neighbourBuildQueue = [...list];
    this.scheduleNeighbourBuild();
  }

  private scheduleNeighbourBuild(): void {
    this.secondaryWork.enqueue('neighbour:build', () => {
      if (!this.neighbourBuildGen) {
        const queued = this.neighbourBuildQueue.shift();
        if (!queued) return;
        const n = this.neighbourLatestList.find((x) => x.uid === queued.uid) ?? queued;
        this.neighbourBuildGen = this.buildNeighbourKingdomGen(n);
      }
      // V3.59: one neighbour = 3 passes x 12,769 vertices; slice it
      // by the frame budget instead of one multi-second call.
      const done = runChunkSlice(this.neighbourBuildGen);
      if (this.myTerrainIdentity) setKingdomTerrainSeed(terrainSeedForIdentity(this.myTerrainIdentity));
      setOwnedCoordsForTerrain(this.lastOwnedCoords);
      if (done) this.neighbourBuildGen = null;
      if (this.neighbourBuildGen || this.neighbourBuildQueue.length) this.scheduleNeighbourBuild();
    });
  }

  private *buildNeighbourKingdomGen(n: NeighbourPlacement): Generator<void, void, void> {
    {
      const pat = KINGDOM_TERRAIN_PATTERNS[n.patternIndex % KINGDOM_TERRAIN_PATTERNS.length];
      // Full kingdom beside mine: centre-to-centre 155 (120 playable
      // + border), so both kingdoms stand whole and see each other.
      const x = 45 + n.dx * 155, z = 45 + n.dy * 155;
      this.neighbourPositions.set(n.uid, { x, z });
      const g = new THREE.Group();
      // Mixed kingdom: static default, nearer tags below
      // override for his terrain/water and people.
      tagSceneDrawGroup(g, 'static', 'neighbour');
      g.position.set(x - 45, 0, z - 45);
      const cells = n.shape?.cells ?? [];
      // V3.39: his owned land is flat/normal exactly like mine —
      // before, full relief stood under his buildings/people at
      // y=0, burying houses to their roofs, the diamond shop to a
      // platform, and all his people underground.
      // V3.45: his REAL land from the published masks — every owned
      // cell (empty bought land included), his sea, his forest.
      // Fallback (pre-V3.45 publish): building cells only, declared
      // incomplete by absence of land, never invented beyond that.
      const land = n.shape?.land;
      const maskCells = (mask: number[] | undefined) => {
        const out: Array<{ r: number; c: number }> = [];
        (mask ?? []).forEach((rowBits, r) => {
          for (let c = 0; c < 12; c++) if (rowBits & (1 << c)) out.push({ r, c });
        });
        return out;
      };
      const ownedSetHis = new Set<string>();
      const seaSetHis = new Set<string>();
      if (land) {
        for (const { r, c } of maskCells(land.owned)) ownedSetHis.add(`${r},${c}`);
        for (const { r, c } of maskCells(land.sea)) seaSetHis.add(`${r},${c}`);
      } else {
        for (const c of cells) {
          ownedSetHis.add(`${c.r},${c.c}`);
          if (c.theme === 'sea') seaSetHis.add(`${c.r},${c.c}`);
        }
      }
      // Owner partition: owned LAND feeds flatten/brick; owned sea
      // stays water (V3.5 law), exactly as in his own view.
      const ownedCenters = [...ownedSetHis]
        .filter((key) => !seaSetHis.has(key))
        .map((key) => { const [r, c] = key.split(',').map(Number); return cellToWorldCenter(r, c); });
      const seaCoordsHis = [...seaSetHis]
        .map((key) => { const [r, c] = key.split(',').map(Number); return cellToWorldCenter(r, c); });
      // His terrain (V3.42): SAME natural ground as mine — atlas,
      // biome shader, his Flow pattern, fog, wilderness colour
      // field — with his seed/relief inside and a rim that blends
      // height+colour+biome into the surrounding world terrain, so
      // no pale floating slab and no visible border. Surrounding
      // samples are taken under MY seed before switching to his.
      if (this.myTerrainIdentity) setKingdomTerrainSeed(terrainSeedForIdentity(this.myTerrainIdentity));
      const seg = 112, size = 185;
      const geo = new THREE.PlaneGeometry(size, size, seg, seg);
      geo.rotateX(-Math.PI / 2);
      const posAttr = geo.attributes.position as THREE.BufferAttribute;
      const uvAttr = geo.attributes.uv as THREE.BufferAttribute;
      const myPal = this.terrainPalette();
      const surroundH = new Float32Array(posAttr.count);
      const surroundCol = new Float32Array(posAttr.count * 3);
      const surroundBiome = new Float32Array(posAttr.count * 4);
      {
        const c = new THREE.Color(), bt = new THREE.Color();
        for (let i = 0; i < posAttr.count; i++) {
          const wx = x + posAttr.getX(i), wz = z + posAttr.getZ(i);
          const h = getTerrainHeightAt(wx, wz, this.seaCoords);
          surroundH[i] = h;
          const { lf, basinBlend } = this.wildernessColourAt(
            wx, wz, h, 0, 1, 0, this.seaCoords, 0, myPal, c, bt);
          surroundCol[i * 3] = c.r; surroundCol[i * 3 + 1] = c.g; surroundCol[i * 3 + 2] = c.b;
          const landW = 1 - basinBlend;
          surroundBiome[i * 4] = lf.desert * landW;
          surroundBiome[i * 4 + 1] = lf.plain * landW;
          surroundBiome[i * 4 + 2] = lf.plateau * landW;
          surroundBiome[i * 4 + 3] = basinBlend;
          const w = terrainWorldUv(wx, wz);
          uvAttr.setXY(i, w.u, w.v);
          if (i % 1024 === 1023) yield;
        }
      }
      setKingdomTerrainSeed(n.seed);
      // V3.45: sample HIS kingdom exactly as his own view does —
      // his seed/pattern, his owned coords in the purchased-land
      // registry, his sea coords for basin/shore/beach. Restored
      // to mine after his patch + wilderness are built.
      setOwnedCoordsForTerrain(ownedCenters);
      const hisPal = this.terrainPalette();
      const colors = new Float32Array(posAttr.count * 3);
      const biome = new Float32Array(posAttr.count * 4);
      const ownedBlendsHis = new Float32Array(posAttr.count);
      // Pass 1: owner height field (full relief, no invented cap).
      for (let i = 0; i < posAttr.count; i++) {
        const px = posAttr.getX(i), pz = posAttr.getZ(i);
        posAttr.setY(i, neighbourPatchHeightAt(px, pz, ownedCenters, surroundH[i], seaCoordsHis));
        ownedBlendsHis[i] = getOwnedBlendAt(px + 45, pz + 45, ownedCenters);
        if (i % 1024 === 1023) yield;
      }
      geo.computeVertexNormals();
      const norAttr = geo.attributes.normal as THREE.BufferAttribute;
      setKingdomTerrainSeed(n.seed); setOwnedCoordsForTerrain(ownedCenters);
      // Pass 2: owner colour field with his sea + owned blend, so
      // beach/shore/brick tint are his, not a bare patch.
      {
        const c = new THREE.Color(), bt = new THREE.Color();
        for (let i = 0; i < posAttr.count; i++) {
          const px = posAttr.getX(i), pz = posAttr.getZ(i);
          const lx = px + 45, lz = pz + 45;
          const blend = neighbourPatchEdgeBlend(px, pz);
          const { lf, basinBlend } = this.wildernessColourAt(
            lx, lz, getTerrainHeightAt(lx, lz, seaCoordsHis),
            norAttr.getX(i), norAttr.getY(i), norAttr.getZ(i),
            seaCoordsHis, ownedBlendsHis[i], hisPal, c, bt);
          colors[i * 3] = surroundCol[i * 3] * (1 - blend) + c.r * blend;
          colors[i * 3 + 1] = surroundCol[i * 3 + 1] * (1 - blend) + c.g * blend;
          colors[i * 3 + 2] = surroundCol[i * 3 + 2] * (1 - blend) + c.b * blend;
          const landW = 1 - basinBlend;
          const hb = [lf.desert * landW, lf.plain * landW, lf.plateau * landW, basinBlend];
          for (let k = 0; k < 4; k++)
            biome[i * 4 + k] = surroundBiome[i * 4 + k] * (1 - blend) + hb[k] * blend;
          if (i % 1024 === 1023) yield;
        }
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('aBiome', new THREE.BufferAttribute(biome, 4));
      // Brick floor = owner partition: triangles over ALL his owned
      // land take the brick material group, wilderness the natural
      // material — one mesh, same rule as rebuildTerrainVerticesAndColors.
      {
        const index = geo.index;
        if (index) {
          const idx = index.array as Uint32Array;
          const wildIdx: number[] = [];
          const ownedIdx: number[] = [];
          for (let t = 0; t < idx.length; t += 3) {
            const a = idx[t], b = idx[t + 1], d = idx[t + 2];
            const blend = (ownedBlendsHis[a] + ownedBlendsHis[b] + ownedBlendsHis[d]) / 3;
            (blend > 0.5 ? ownedIdx : wildIdx).push(a, b, d);
          }
          const merged = new Uint32Array(idx.length);
          merged.set(wildIdx, 0);
          merged.set(ownedIdx, wildIdx.length);
          index.array = merged;
          index.needsUpdate = true;
          geo.clearGroups();
          geo.addGroup(0, wildIdx.length, 0);
          geo.addGroup(wildIdx.length, ownedIdx.length, 1);
        }
      }
      const brickMatHis = new THREE.MeshBasicMaterial({
        map: this.brickTexture, vertexColors: true,
        color: n.shape?.visual?.packageId === 'pharaonic' ? 0xf5e3ba : 0xffffff,
      });
      const terrain = new THREE.Mesh(geo, [
        this.makeTerrainMaterial(n.patternIndex % KINGDOM_TERRAIN_PATTERNS.length),
        brickMatHis,
      ]);
      terrain.position.set(45, 0, 45);
      terrain.receiveShadow = true;
      tagSceneDrawGroup(terrain, 'terrain');
      g.add(terrain);
      // His real merged water + organic shore (owner construction),
      // never a blue box. Sea reaching his map edge extends out.
      if (seaSetHis.size > 0) {
        const signedAreaXZ = (pts: Array<{ x: number; z: number }>) => {
          let area = 0;
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i];
            const b = pts[(i + 1) % pts.length];
            area += a.x * b.z - b.x * a.z;
          }
          return area * 0.5;
        };
        const loops = extractUnionLoops(seaSetHis);
        for (const outer of loops.filter((l) => signedAreaXZ(l) > 0)) {
          const waterShape = buildOrganicLoopShape(
            buildOrganicShoreLoop(extendSeaLoopToHorizon(outer), seaCoordsHis));
          const waterGeo = new THREE.ShapeGeometry(waterShape, 18);
          waterGeo.rotateX(-Math.PI / 2);
          const waterMesh = new THREE.Mesh(waterGeo, this.waterMaterial);
          waterMesh.position.y = WATER_SURFACE_Y;
          waterMesh.receiveShadow = true;
          waterMesh.renderOrder = 3;
          tagSceneDrawGroup(waterMesh, 'terrain');
          g.add(waterMesh);
        }
      }
      // His owned-boundary ribbon, same golden loop as his own view.
      if (land && ownedSetHis.size > 0) {
        for (const loop of extractUnionLoops(ownedSetHis)) {
          const points = sampleRoundedLoopPoints3D(loop, seaCoordsHis, 0.24, 2.7);
          if (points.length < 3) continue;
          const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.25);
          const tube = new THREE.Mesh(
            new THREE.TubeGeometry(curve, Math.max(64, points.length * 2), 0.2, 8, true),
            new THREE.MeshStandardMaterial({
              color: 0xf2c95e, emissive: 0xc9962e,
              emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.35,
            }));
          g.add(tube);
        }
      }
      // V3.45: his wilderness from HIS cells through the owner
      // WildernessProps — forest trees dense on his forest cells,
      // rocks/bushes/palms/beauty seeded under his terrain seed,
      // hidden on his owned/sea cells. No invented random ring.
      {
        const forestSetHis = new Set<string>();
        if (land) for (const { r, c } of maskCells(land.forest))
          forestSetHis.add(`${r},${c}`);
        const themeByCell = new Map<string, string>();
        for (const c of cells) if (!themeByCell.has(`${c.r},${c.c}`))
          themeByCell.set(`${c.r},${c.c}`, c.theme);
        const syntheticCubes = [];
        for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
          const key = `${r},${c}`;
          syntheticCubes.push({
            id: r * 12 + c, row: r, col: c,
            owner: ownedSetHis.has(key) ? 'player' : 'neutral',
            themeId: themeByCell.get(key) ?? null,
            secondThemeId: null,
            naturalFeature: seaSetHis.has(key) && !ownedSetHis.has(key)
              ? 'sea'
              : forestSetHis.has(key) ? 'forest' : null,
            isVillage: false,
          });
        }
        const hisWilderness = new WildernessProps({ neighbour: true });
        hisWilderness.sync(syntheticCubes as never, seaCoordsHis);
        tagSceneDrawGroup(hisWilderness.group, 'static');
        g.add(hisWilderness.group);
      }
      // His owned registry restored to mine before buildings/people
      // and the next neighbour's surrounding sampling.
      setOwnedCoordsForTerrain(this.lastOwnedCoords);
      // His real buildings, full scale, his skins, real slots.
      const doorsteps: THREE.Vector3[] = [];
      // Never draw one physical slot twice. V3.86: an old cell
      // without s proves its cube, not its exact slot — render at
      // the published cube centre and let the banner declare the
      // exact slot unpublished; never assign slot 0/1 as fact.
      const renderedSlots = new Set<string>();
      for (const cell of cells) {
        const slot = cell.s;
        const slotKey = slot === undefined
          ? `${cell.r},${cell.c},unknown,${cell.theme}`
          : `${cell.r},${cell.c},${slot}`;
        if (renderedSlots.has(slotKey)) continue;
        renderedSlots.add(slotKey);
        if (cell.theme === 'sea') continue; // merged water above
        const def = THEMES[cell.theme];
        const pos = slot === undefined
          ? cellToWorldCenter(cell.r, cell.c)
          : cellSlotToWorld(cell.r, cell.c, def.footprint, slot);
        const handle = createBuildingVisual(
          this.buildingLib,
          `live-${n.uid}-${cell.r}-${cell.c}-${slot ?? 'unknown'}-${cell.theme}-${cell.p ?? 'base'}`,
          cell.r * 12 + cell.c,
          slot ?? 0,
          cell.theme,
          false,
          cell.p ?? 'base',
          {
            pastureAnimal: cell.theme === 'pasture' ? (cell.a ?? 'sheep') : undefined,
            mergeBodies: false,
            touchSafe: this.coarsePointer,
          }
        );
        handle.root.scale.setScalar(1);
        handle.root.position.set(pos.x, 0.08, pos.z);
        handle.bodyGroup.scale.set(1, 1, 1);
        handle.root.traverse((o) => { o.userData.sharedBuildingLib = true; });
        tagSceneDrawGroup(handle.root, 'static');
        g.add(handle.root);
        doorsteps.push(new THREE.Vector3(pos.x, 0, pos.z));
      }
      // V3.86: people anchors come only from positioned buildings
      // or published owned dry land. Counts-only with published
      // land can still show declared simulated movement on that
      // land; counts-only without land gets no invented ring.
      if (!doorsteps.length && land) {
        for (const key of ownedSetHis) {
          if (seaSetHis.has(key)) continue;
          const [r, c] = key.split(',').map(Number);
          const centre = cellToWorldCenter(r, c);
          doorsteps.push(new THREE.Vector3(centre.x, 0, centre.z));
        }
      }
      const truth = visitTruth(n.shape, {
        registryPopulation: n.population,
        registryUpdatedAt: n.updatedAt,
        patternPublished: n.patternPublished,
      });
      const peopleCount = doorsteps.length ? truth.displayedPeople : 0;
      const linen = n.shape?.visual?.packageId === 'pharaonic';
      // V3.46: resume persistent walkers — a rebuild (live
      // snapshot / refresh) must not reseed people to statues.
      // V3.53: his real bridges drawn; his people route around
      // his sea or over the deck — never on the water.
      const hisBridges = n.shape?.bridges ?? [];
      for (const bridge of hisBridges) g.add(this.makeBridgeMesh(bridge, hisBridges));
      // Unified movement law on the same street grid as mine.
      // V3.86: without published land, only positioned building
      // cubes are known-owned; the rest is not invented as his
      // land for routing. Unknown exact slots occupy a free grid
      // slot only inside this declared movement simulation.
      const positionedKeys = new Set(cells.map((cell) => `${cell.r},${cell.c}`));
      const cubesHis = [];
      for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
        const key = `${r},${c}`;
        const slotThemes: Array<string | null> = [null, null];
        for (const cell of cells) {
          if (cell.r !== r || cell.c !== c) continue;
          const slot = cell.s ?? (slotThemes[0] ? 1 : 0);
          if (!slotThemes[slot]) slotThemes[slot] = cell.theme;
        }
        if (seaSetHis.has(key) && !slotThemes[0]) slotThemes[0] = 'sea';
        cubesHis.push({
          id: r * 12 + c, row: r, col: c,
          owner: land
            ? ownedSetHis.has(key) ? 'player' : 'neutral'
            : positionedKeys.has(key) ? 'player' : 'neutral',
          themeId: slotThemes[0], secondThemeId: slotThemes[1],
          naturalFeature: seaSetHis.has(key) && !positionedKeys.has(key)
            ? 'sea' : null,
        });
      }
      const planner = makeNeighbourStreetPlanner(
        cubesHis as never, seaCoordsHis, hisBridges);
      this.neighbourPlannerByUid.set(n.uid, planner);
      const steps: NeighbourDoorstep[] = doorsteps.map((d) => ({ x: d.x, z: d.z }));
      this.neighbourDoorsteps.set(n.uid, steps);
      this.neighbourGroupsByUid.set(n.uid, g);
      this.neighbourLinenByUid.set(n.uid, linen);
      this.neighbourSeedByUid.set(n.uid, n.seed);
      const walkers = createNeighbourWalkers(
        n.uid, n.seed, peopleCount, steps, this.neighbourWalkState.get(n.uid),
        planner);
      this.neighbourWalkState.set(n.uid, walkers);
      const appearances = n.shape?.visual?.appearances;
      this.neighbourAppearanceSig.set(n.uid, JSON.stringify(appearances ?? null));
      for (let i = 0; i < walkers.length; i++) {
        const walker = walkers[i];
        const person = this.makeNeighbourPerson(walker, appearances?.[i] ?? null, i);
        tagSceneDrawGroup(person.root, 'population');
        g.add(person.root);
        this.neighbourPeople.push({ uid: n.uid, walker, ...person });
      }
      // V3.42: modest capital marker inside his kingdom — the old
      // 16u pole + 15u depth-exempt sign towered past the terrain.
      const roofMat = new THREE.MeshBasicMaterial({ color: pat.plateau });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 9, 6), roofMat);
      pole.position.set(66, 4.5, 45); g.add(pole);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.7),
        new THREE.MeshBasicMaterial({ color: 0xd4af37, side: THREE.DoubleSide }));
      flag.position.set(67.7, 8.1, 45); g.add(flag);
      const name = makeNeighbourNameSprite(n.nameAr);
      name.position.set(66, 10.4, 45);
      g.add(name);
      this.neighbourGroup.add(g);
    }
    // Restore MY terrain seed so my kingdom never inherits his.
    if (this.myTerrainIdentity) setKingdomTerrainSeed(terrainSeedForIdentity(this.myTerrainIdentity));
  }

  private makeNeighbourPerson(
    walker: NeighbourWalker, appearance: CitizenAppearance | null,
    index = 0,
  ): {
    root: THREE.Group; bodyPivot: THREE.Group;
    limbs: AgentLimbs; role: CitizenRoleId;
    walkPhase: number; prevX: number; prevZ: number;
    gaitBlend: number;
  } {
    // V3.51 (owner screenshot V3.50: white featureless capsules,
    // not walking like the real thing): the SAME citizen body
    // builder + walk animation as my own peopleAgents — head/
    // skin/arms/legs/shoes/headgear/tools at owner scale.
    // Published appearance = his REAL robe/accent/skin/shoes/
    // role exactly, heard instantly on change. No appearance
    // data (old publish) = one neutral undyed cloth on the same
    // full body + banner declaration, never guessed colours.
    const built = this.peopleAgents.createNeighbourBody(appearance, index);
    built.root.position.set(walker.x, 0.06, walker.z);
    built.root.rotation.y = walker.heading;
    return {
      root: built.root, bodyPivot: built.bodyPivot,
      limbs: built.limbs, role: built.role,
      walkPhase: walker.phase, prevX: walker.x, prevZ: walker.z,
      // V3.2663: first seen mid-leg he is already at
      // full pace, so his legs already walk (see
      // neighbourSpawnGaitBlend); paused/at-target
      // spawns stay still and ramp on resume.
      gaitBlend: neighbourSpawnGaitBlend(walker),
    };
  }

  /**
   * V3.47: a population snapshot is heard instantly by adjusting
   * walker count/roots in place — never by rebuilding terrain.
   * Existing walkers keep position/target/RNG (no snap-back).
   */
  private adjustNeighbourPeopleCounts(list: NeighbourPlacement[]): void {
    for (const n of list) {
      const g = this.neighbourGroupsByUid.get(n.uid);
      const steps = this.neighbourDoorsteps.get(n.uid);
      if (!g || !steps) continue;
      const truth = visitTruth(n.shape, {
        registryPopulation: n.population,
        registryUpdatedAt: n.updatedAt,
        patternPublished: n.patternPublished,
      });
      const peopleCount = steps.length ? truth.displayedPeople : 0;
      const prev = this.neighbourWalkState.get(n.uid) ?? [];
      // V3.48: a clothes change is heard in its moment too —
      // re-dress roots in place, no terrain rebuild, no snap-back.
      const appearanceSig = JSON.stringify(n.shape?.visual?.appearances ?? null);
      const clothesChanged =
        this.neighbourAppearanceSig.get(n.uid) !== appearanceSig
        // a stale shape without appearances never undresses real clothes
        && !(appearanceSig === 'null'
          && this.neighbourAppearanceSig.get(n.uid) !== 'null'
          && this.neighbourAppearanceSig.get(n.uid) !== undefined);
      if (prev.length === peopleCount && !clothesChanged) continue;
      this.neighbourAppearanceSig.set(n.uid, appearanceSig);
      const walkers = createNeighbourWalkers(
        n.uid, this.neighbourSeedByUid.get(n.uid) ?? n.seed,
        peopleCount, steps, prev, this.neighbourPlannerByUid.get(n.uid));
      this.neighbourWalkState.set(n.uid, walkers);
      const appearances = n.shape?.visual?.appearances;
      this.neighbourPeople = this.neighbourPeople.filter((p) => {
        if (p.uid !== n.uid) return true;
        g.remove(p.root);
        this.peopleAgents.releaseModelBody(p.root);
        p.root.traverse((o) => {
          if (o.userData.sharedCitizenModel) return;
          const m = o as THREE.Mesh;
          m.geometry?.dispose?.();
          (m.material as THREE.Material | undefined)?.dispose?.();
        });
        return false;
      });
      for (let i = 0; i < walkers.length; i++) {
        const person = this.makeNeighbourPerson(walkers[i], appearances?.[i] ?? null, i);
        tagSceneDrawGroup(person.root, 'population');
        g.add(person.root);
        this.neighbourPeople.push({ uid: n.uid, walker: walkers[i], ...person });
      }
    }
  }

  /** V3.49: step neighbour people from their OWN clock, called
   * at the top of tick BEFORE the renderThrottle gate returns, so
   * skipped RAF callbacks under a heavy window cannot steal their
   * time, and once per tick (never per capped sim step). The
   * timestamp advances only after a successful step. */
  private stepNeighbourPeopleAt(nowMs: number): void {
    const dt = neighbourFrameStepDt(this.lastNeighbourStepAtMs, nowMs);
    this.updateNeighbourPeople(dt);
    this.lastNeighbourStepAtMs = nowMs;
    // V3.50: banner numbers fresh from the heartbeat itself, not
    // only after a rendered frame (rare frames = stale counter).
    if (nowMs - this.neighbourDiagLastPublishMs >= 500) {
      this.neighbourDiagLastPublishMs = nowMs;
      publishNeighbourDiag({
        neighbourPeople: this.neighbourPeople.length,
        neighbourMoved: this.neighbourMoved,
        neighbourRoot0: this.neighbourPeople[0]
          ? [this.neighbourPeople[0].root.position.x,
             this.neighbourPeople[0].root.position.z] as [number, number]
          : null,
        tickErrors: this.tickErrorCount,
        presentedFrames: this.presentedFrames,
        renderSuspended: this.renderSuspended,
        publishedAtMs: nowMs,
      });
    }
  }

  private updateNeighbourPeople(dt: number): void {
    // V3.46: persistent walkers at owner-citizen pace, roots placed.
    // V3.49: dt is wall time since the last ACTUAL neighbour step
    // (neighbourFrameStepDt, clamped 2s) — owner sim dt unchanged.
    const stepDt = neighbourPeopleStepDt(dt, dt);
    this.neighbourElapsed += stepDt;
    for (const [uid, walkers] of this.neighbourWalkState) {
      const steps = this.neighbourDoorsteps.get(uid);
      // V3.50: mv = true path travelled (substepped catch-up),
      // not net root displacement after a long dt.
      if (steps?.length) {
        this.neighbourMoved += stepNeighbourWalkers(walkers, stepDt, steps, this.neighbourPlannerByUid.get(uid));
      }
    }
    for (const p of this.neighbourPeople) {
      const w = p.walker;
      // V3.51: walk like the owner's citizens — phase advances
      // with DISTANCE travelled (feet match ground), limbs swing
      // in counterphase, subtle step bob, heading while moving;
      // limbs settle to rest on pause. No capsule glide.
      const moved = Math.hypot(w.x - p.prevX, w.z - p.prevZ);
      p.prevX = w.x; p.prevZ = w.z;
      const moving = w.pause <= 0 && moved > 0.0001;
      if (moving) p.walkPhase += moved * gaitPhasePerUnit(p.role); // V3.2520
      // V3.2635: limbs settle into rest breathing at a
      // pause and ramp back on resume (owner gaitBlend),
      // never snap frozen; idle phase is per person.
      p.gaitBlend = this.peopleAgents.swingNeighbourLimbs(
        p.limbs, p.role, p.walkPhase, moving, stepDt, p.gaitBlend,
        this.neighbourElapsed * 1.6 + w.phase);
      this.peopleAgents.updateNeighbourModel(p.bodyPivot, moving, stepDt,
        stepDt > 0 ? moved / stepDt : 0);
      // V3.2520: rigged neighbour keeps the clip's bob only.
      const bob = !this.peopleAgents.hasCitizenRig(p.bodyPivot)
        ? Math.abs(Math.sin(p.walkPhase)) * 0.12 * 0.6 * p.gaitBlend
        : 0; // V3.2635 bob settles with the limbs
      const deckY = this.neighbourPlannerByUid.get(p.uid)
        ?.deckHeightAt?.(w.x, w.z) ?? 0.06;
      p.root.position.set(w.x, deckY, w.z);
      p.bodyPivot.position.y = bob; // V3.2515 shadow stays grounded
      // V3.2642: turn like a person — heading was
      // assigned directly, so a corner or pause-resume
      // snapped the visitor up to 180deg in one frame
      // while owner citizens turn at a bounded rate.
      if (w.pause <= 0) p.root.rotation.y = turnToward(
        p.root.rotation.y, w.heading, stepDt);
    }
  }

  public applyTerrainIdentity(identity: string): void {
    this.myTerrainIdentity = identity;
    setKingdomTerrainSeed(terrainSeedForIdentity(identity));
    const cubes = this.latestState?.cubes;
    if (!cubes) return;
    const sea = cubes.filter((c) => (c.owner === 'player' && isSeaCube(c)) || (c.naturalFeature === 'sea' && c.owner !== 'player'))
      .map((c) => cellToWorldCenter(c.row, c.col));
    const owned = cubes.filter((c) => c.owner === 'player' && !isSeaCube(c))
      .map((c) => cellToWorldCenter(c.row, c.col));
    this.seaCoords = sea;
    setOwnedCoordsForTerrain(owned);
    this.rebuildTerrainVerticesAndColors(sea, owned);
    this.scheduleWildernessSync(cubes, sea);
  }
  public focusNeighbourKingdom(uid: string): boolean {
    const pos = this.neighbourPositions.get(uid);
    if (!pos) return false;
    this.followAgentId = null; this.panVelocityX = 0; this.panVelocityY = 0;
    this.desiredTarget.set(pos.x, 0, pos.z);
    return true;
  }
  public focusHomeKingdom(): void {
    this.followAgentId = null; this.panVelocityX = 0; this.panVelocityY = 0;
    this.desiredTarget.set(45, 0, 45);
  }
  public focusOnCube(cubeId: number): void {
    const cube = this.latestState?.cubes[cubeId];
    if (!cube) return;
    this.followAgentId = null;
    // A programmatic jump replaces any flick inertia in flight.
    this.panVelocityX = 0;
    this.panVelocityY = 0;
    const pos = cellToWorldCenter(cube.row, cube.col);
    this.desiredTarget.set(
      THREE.MathUtils.clamp(pos.x, -PAN_LIMIT, PAN_LIMIT),
      0,
      THREE.MathUtils.clamp(pos.z, -PAN_LIMIT, PAN_LIMIT)
    );
  }

  // V3.2477 owner defect: the blue-mark fly chose
  // nearest-to-palace and centred the cell, while a
  // half-footprint mark sits at its slot 3.45u away
  // — the mark landed off-centre or off-frame. The
  // fly now measures from the camera's own target
  // and lands on the mark's exact slot position.
  public cameraTargetWorld(): { x: number; z: number } {
    return { x: this.desiredTarget.x, z: this.desiredTarget.z };
  }

  /** V3.2481: world point -> viewport px, so the
   *  tutorial ring sits on the blue mark itself. */
  public projectWorldPoint(x: number, z: number):
      { x: number; y: number } | null {
    const v = new THREE.Vector3(x, 0.4, z).project(this.camera);
    if (v.z > 1) return null;
    const r = this.renderer.domElement.getBoundingClientRect();
    return { x: r.left + (v.x * 0.5 + 0.5) * r.width,
      y: r.top + (-v.y * 0.5 + 0.5) * r.height };
  }

  public focusOnWorldPoint(x: number, z: number): void {
    // V3.2488: (0,0) is never a real mark (cell centres
    // sit at ±5,±15,…; half slots offset 3.45) — a
    // zero fly is a stale/absent mark, stay put.
    if (!Number.isFinite(x) || !Number.isFinite(z) ||
        (x === 0 && z === 0)) return;
    this.followAgentId = null;
    this.panVelocityX = 0;
    this.panVelocityY = 0;
    this.desiredTarget.set(
      THREE.MathUtils.clamp(x, -PAN_LIMIT, PAN_LIMIT),
      0,
      THREE.MathUtils.clamp(z, -PAN_LIMIT, PAN_LIMIT)
    );
  }

  public highlightProvinceCenter(cubeId: number): void {
    this.focusOnCube(cubeId);
    const cube = this.latestState?.cubes[cubeId];
    if (!cube) return;
    this.provinceHighlightCubeId = cubeId;
    this.provinceHighlightTimer = 3.0;
    const pos = cellToWorldCenter(cube.row, cube.col);
    const offset = getCenterFlagWorldOffset(cube);
    const groundY = getTerrainHeightAt(
      pos.x + offset.dx,
      pos.z + offset.dz,
      this.seaCoords
    );
    this.provinceHighlightRingMesh.position.set(
      pos.x + offset.dx,
      groundY + 0.2,
      pos.z + offset.dz
    );
    this.provinceHighlightRingMesh.visible = true;
  }

  public getCitizenInfo(agentId: number): CitizenInfo | null {
    return this.peopleAgents.getAgentInfo(agentId);
  }

  public getAgentIdForCitizen(citizenId: number): number | null {
    return this.peopleAgents.getAgentIdForCitizen(citizenId);
  }

  public zoomBy(factor: number): void {
    // Only user paths call zoomBy (wheel + zoom buttons);
    // report only when the frustum really changes.
    const before = this.desiredFrustumHeight;
    this.desiredFrustumHeight = THREE.MathUtils.clamp(
      this.desiredFrustumHeight * factor,
      minFrustumForAspect(this.viewportWidth / this.viewportHeight),
      MAX_FRUSTUM_HEIGHT
    );
    if (this.desiredFrustumHeight !== before)
      this.onUserCameraMove?.();
  }

  public syncState(payload: WorldSyncPayload): void {
    this.latestState = payload;
    if (typeof payload.gameDay === 'number' && Number.isFinite(payload.gameDay)) {
      this.gameDay = Math.max(0, Math.floor(payload.gameDay));
    }

    // V5 Prompt 1 Element 2: Sync living clock immediately so loaded saves render accurately on frame 1
    if (typeof payload.clockSecondsOfDay === 'number' && Number.isFinite(payload.clockSecondsOfDay)) {
      const clamped =
        ((payload.clockSecondsOfDay % CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY) +
          CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY) %
        CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY;
      const delta = Math.abs(clamped - this.renderedClockSeconds);
      this.targetClockSeconds = clamped;
      if (!this.initialSyncDone || delta > 12) {
        this.renderedClockSeconds = clamped;
      }
      this.applySkyCycle(this.renderedClockSeconds);
    } else if (!this.initialSyncDone) {
      this.applySkyCycle(this.renderedClockSeconds);
    }

    const seaCells: Cube[] = [];
    const ownedCells: Cube[] = [];
    const villageIds: number[] = [];
    const seaSet = new Set<string>();
    const ownedSet = new Set<string>();

    for (const c of payload.cubes) {
      if (c.isVillage) {
        villageIds.push(c.id);
      }
      if (c.owner === 'player') {
        ownedCells.push(c);
        ownedSet.add(`${c.row},${c.col}`);
        if (isSeaCube(c)) {
          seaCells.push(c);
          seaSet.add(`${c.row},${c.col}`);
        }
      }
      // V2.2 ready sea: one merged water body with a natural
      // shore, visible before purchase; fishing only after.
      if (c.naturalFeature === 'sea' && c.owner !== 'player') {
        seaCells.push(c);
        seaSet.add(`${c.row},${c.col}`);
      }
    }

    const seaSignature = seaCells.map((c) => c.id).join(',');
    const ownedSignature = ownedCells.map((c) => c.id).join(',');
    const villageSignature = villageIds.join(',');
    const seaChanged = seaSignature !== this.lastSeaSignature;
    const ownedChanged = ownedSignature !== this.lastOwnedSignature;
    const villageChanged = villageSignature !== this.lastVillageSignature;

    // Graphics Round 2: a ground-skin switch re-tints the terrain even when
    // neither the sea nor the owned territory changed.
    const nextGroundSkin = resolveGroundSkinId(
      payload.visualSelection ?? DEFAULT_VISUAL_SELECTION
    );
    const groundChanged = nextGroundSkin !== this.groundSkinId;
    if (groundChanged) {
      this.groundSkinId = nextGroundSkin;
      this.terrainSkinTint.set(
        nextGroundSkin === 'pharaonic_stone' ? 0xf5e3ba : 0xffffff
      );
    }

    if (seaChanged || ownedChanged || groundChanged) {
      this.seaCoords = seaCells.map((c) => cellToWorldCenter(c.row, c.col));
      // V3.5 (احمد on V3.4 phone): buying the ready sea flipped
      // it to land — the hard ownership gate flattened/tinted
      // every owned cell as purchased land. Purchased sea stays
      // sea for fishing (that is why it costs quarter price):
      // only owned LAND feeds the flatten/tint/brick partition;
      // the sea cell keeps basin height, sea colour and water.
      const ownedCoords = ownedCells
        .filter((c) => !isSeaCube(c))
        .map((c) => cellToWorldCenter(c.row, c.col));
      setOwnedCoordsForTerrain(ownedCoords);
      this.lastOwnedCoords = ownedCoords;

      this.rebuildTerrainVerticesAndColors(this.seaCoords, ownedCoords);
      this.scheduleWildernessSync(payload.cubes, this.seaCoords);

      if (seaChanged) {
        this.rebuildMergedSeas(seaSet);
        this.lastSeaSignature = seaSignature;
      }
      if (ownedChanged || seaChanged) {
        this.rebuildOwnedBoundaryRibbon(ownedSet);
        this.lastOwnedSignature = ownedSignature;
      }
    }

    // Element 3.2 & 6.2: Rebuild purchasable markers & refit sun shadow camera on owned territory change
    const landAffordabilitySignature = payload.cubes
      .filter((c) => isPurchasableNeutralCube(payload.cubes, c))
      .map((c) => `${c.id}:${(payload.gold ?? Infinity) >= getCubePurchasePrice(payload.cubes, c) ? 1 : 0}`)
      .join(',');
    if (
      ownedChanged ||
      villageChanged ||
      landAffordabilitySignature !== this.lastLandAffordabilitySignature
    ) {
      this.rebuildPurchasableMarkers(payload.cubes, payload.gold);
      this.lastVillageSignature = villageSignature;
      this.lastLandAffordabilitySignature = landAffordabilitySignature;
    }
    if (ownedChanged) {
      this.refitSunShadowCamera(payload.cubes);
    }

    // Element 5.2: Golden pennant over built private businesses
    const privateSigParts: string[] = [];
    for (const c of payload.cubes) {
      if (
        c.owner === 'player' &&
        typeof c.privateOwnerId === 'number' &&
        c.themeId !== null
      ) {
        privateSigParts.push(`${c.id}:${c.privateOwnerId}:${c.themeId}`);
      }
    }
    const privateSignature = privateSigParts.join(',');
    if (privateSignature !== this.lastPrivateSignature || seaChanged) {
      this.rebuildPrivatePennants(payload.cubes);
      this.lastPrivateSignature = privateSignature;
    }

    // V3.56: yellow "!" over empty plots that want something (pending
    // investment request / private project waiting). Signature-gated
    // rebuild: solving the request removes the badge on next sync.
    this.syncAlertBadges(payload);

    const bankSigParts: string[] = [];
    for (const c of payload.cubes) {
      if (c.owner === 'bank') {
        bankSigParts.push(`${c.id}`);
      }
    }
    const bankSignature = bankSigParts.join(',');
    if (bankSignature !== this.lastBankSignature || seaChanged) {
      this.rebuildBankPennants(payload.cubes);
      this.lastBankSignature = bankSignature;
    }

    this.syncBuildings(payload);
    this.syncProvinceVisuals(payload);
    this.syncArrivalCampVisuals(payload);
    this.syncEmbassyPlots(payload, seaChanged);
    this.syncNeighbourKingdoms(payload.neighbourKingdoms ?? []);
    this.streetLamps.sync(
      payload.cubes,
      this.seaCoords,
      this.currentTarget.x,
      this.currentTarget.z
    );
    this.streetLamps.updateGlow(this.currentLampGlow);
    // V3.84 P0: hand the kingdom's bridges themselves to the
    // owner people layer — its street grid is built with them, so
    // citizens route over the deck strip and never the sea beside
    // it. (V3.53 only filtered deck centres out of seaCoords; the
    // sea cube stayed blocked in the A*, crossing unproven.)
    // V3.88: citizens currently carrying a transport leg are drawn
    // by the transport layer as themselves — the people layer must
    // not draw a second copy of the same man at his workplace.
    const carrierCitizenIds = new Set<number>(
      (payload.transportJobs ?? [])
        .map((j) => j.carrierCitizenId)
        .filter((id): id is number =>
          id !== null && (payload.citizens ?? []).some((c) => c.id === id)));
    this.peopleAgents.sync(
      payload.cubes,
      payload.population,
      payload.satisfaction,
      payload.staffedSlots,
      this.seaCoords,
      payload.camp,
      payload.citizens,
      payload.clockSecondsOfDay,
      payload.totalMonths,
      payload.activePrayer,
      payload.gameDay,
      payload.estates,
      payload.bridges ?? [],
      carrierCitizenIds,
      // V3.86: carriers on a deck count toward its capacity.
      this.transportVisuals.deckOccupantPoints()
    );
    this.applyCitizenShadowTier();
    // Citizen-life round 2: hand the AI decision layer its live
    // input (the drive computation's state slice) — real GameState
    // fields only, assembled here where the payload is whole.
    this.peopleAgents.setDriveStateView(
      payload.warehouse && payload.eternalRecord && payload.citizens
        ? {
            citizens: payload.citizens,
            cubes: payload.cubes,
            warehouse: payload.warehouse,
            population: payload.population,
            totalMonths: payload.totalMonths ?? 0,
            eternalRecord: payload.eternalRecord,
          }
        : null
    );
    // Mega-audit Tier 1 (V7): the king's latest decree flies over the
    // palace as a coloured pennant for the month it was issued in.
    this.syncDecreeBanner(payload);
    // Graphics Round 2 (E5): citizen outfit palette is a pure function of
    // the selection — Pharaonic linen only under the COMPLETE package.
    this.peopleAgents.setPharaonicOutfits(
      resolveOutfitPaletteId(payload.visualSelection ?? DEFAULT_VISUAL_SELECTION) ===
        'pharaonic_linen'
    );
    this.peopleAgents.setSelectedAgent(payload.selectedCitizenId);
    this.transportVisuals.sync(
      payload.transportJobs ?? [],
      payload.cubes,
      payload.chainTick ?? 0,
      payload.bridges ?? [],
      payload.citizens ?? [],
      payload.totalMonths ?? 0,
      resolveOutfitPaletteId(payload.visualSelection ?? DEFAULT_VISUAL_SELECTION) ===
        'pharaonic_linen',
      // V3.86: citizens on a deck count toward its capacity.
      this.peopleAgents.deckOccupantPoints()
    );
    // V3.86 deferred removal, visible truth: a bridge removed
    // under a citizen/carrier keeps its DECK MESH until he
    // finishes crossing — the movement grid already kept it
    // (retiring), but the mesh vanished instantly and he walked
    // on air over the sea. Sync bridges last, unioned with every
    // retiring deck; it drops on the first sync after he clears.
    {
      const byId = new Map<number, Bridge>();
      for (const b of payload.bridges ?? []) byId.set(b.id, b);
      for (const b of this.peopleAgents.retiringBridges()) byId.set(b.id, b);
      for (const b of this.transportVisuals.retiringBridges()) byId.set(b.id, b);
      this.syncBridges([...byId.values()]);
    }
    // V5 Prompt 11: headstones exist exactly where grave records say.
    this.cemeteryVisuals.sync(payload.cemetery, payload.cubes);
    this.followAgentId = payload.followCitizenId;

    this.updateSelectionRing();
    this.updateValidPlacementHighlight();
    this.updateHoverDecal();
  }

  private syncArrivalCampVisuals(payload: WorldSyncPayload): void {
    const camp = payload.camp;
    const active =
      camp != null &&
      camp.cubeId !== null &&
      camp.residentIds.length > 0 &&
      payload.cubes[camp.cubeId]?.owner === 'player';
    const sig = active
      ? `${camp!.cubeId}:${Math.min(3, Math.max(2, Math.ceil(camp!.residentIds.length / 2)))}`
      : 'empty';

    if (sig === this.lastCampSignature) return;
    this.lastCampSignature = sig;

    while (this.campGroup.children.length > 0) {
      const ch = this.campGroup.children[0];
      this.campGroup.remove(ch);
      this.disposeObjectTree(ch);
    }
    this.campFlameMesh = null;
    this.campGlowLight = null;

    if (!active || !camp || camp.cubeId === null) return;
    const cube = payload.cubes[camp.cubeId];
    if (!cube) return;

    const center = cellToWorldCenter(cube.row, cube.col);
    const groundY = getTerrainHeightAt(center.x, center.z, this.seaCoords);

    const campRoot = new THREE.Group();
    campRoot.position.set(center.x, groundY, center.z);

    // 2 to 3 composite procedural desert canvas tents around the central firepit
    const tentCount = camp.residentIds.length >= 4 ? 3 : 2;
    const tentSpecs = [
      { x: -2.1, z: -1.6, rotY: 0.45, color: 0xe6d3ad, stripe: 0x9e4b35 },
      { x: 2.15, z: -1.35, rotY: -0.55, color: 0xdcc396, stripe: 0x14524a },
      { x: 0.15, z: -2.65, rotY: 0.05, color: 0xebd9b7, stripe: 0xc9962e },
    ];

    for (let i = 0; i < tentCount; i++) {
      const spec = tentSpecs[i];
      const tent = new THREE.Group();
      tent.position.set(spec.x, 0, spec.z);
      tent.rotation.y = spec.rotY;
      tent.scale.setScalar(1.35); // V3.202: taller than a person, no clipping

      // Woven rug base
      const rugGeo = new THREE.BoxGeometry(2.1, 0.06, 1.85);
      const rugMat = new THREE.MeshStandardMaterial({
        color: spec.stripe,
        roughness: 0.92,
      });
      const rug = new THREE.Mesh(rugGeo, rugMat);
      rug.position.y = 0.03;
      rug.receiveShadow = true;
      tent.add(rug);

      // Pitched 3-sided prism canvas roof (CylinderGeometry with 3 radial segments)
      const roofGeo = new THREE.CylinderGeometry(0.05, 1.35, 1.55, 4);
      roofGeo.rotateY(Math.PI * 0.25);
      const roofMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: 0.88,
      });
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.y = 0.78;
      roof.scale.set(1.05, 1, 1.25);
      roof.castShadow = true;
      roof.receiveShadow = true;
      tent.add(roof);

      // Decorative stripe band near ridge
      const bandGeo = new THREE.CylinderGeometry(0.42, 0.62, 0.24, 4);
      bandGeo.rotateY(Math.PI * 0.25);
      const bandMat = new THREE.MeshStandardMaterial({
        color: spec.stripe,
        roughness: 0.85,
      });
      const band = new THREE.Mesh(bandGeo, bandMat);
      band.position.y = 1.12;
      band.scale.set(1.06, 1, 1.26);
      tent.add(band);

      // Wooden ridge post
      const poleGeo = new THREE.CylinderGeometry(0.04, 0.05, 1.72, 6);
      const poleMat = new THREE.MeshStandardMaterial({
        color: 0x6b4726,
        roughness: 0.84,
      });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 0.86;
      tent.add(pole);

      campRoot.add(tent);
    }

    // Stone-ringed campfire at (0, 0, 1.1)
    const fireGroup = new THREE.Group();
    fireGroup.position.set(0, 0, 1.15);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x8b7e6d,
      roughness: 0.92,
    });
    for (let s = 0; s < 8; s++) {
      const ang = (s / 8) * Math.PI * 2;
      const stoneGeo = new THREE.DodecahedronGeometry(0.16, 0);
      const stone = new THREE.Mesh(stoneGeo, stoneMat);
      stone.position.set(Math.cos(ang) * 0.52, 0.1, Math.sin(ang) * 0.52);
      stone.castShadow = true;
      fireGroup.add(stone);
    }

    // Crossed logs
    const logGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.78, 6);
    logGeo.rotateZ(Math.PI / 2);
    const logMat = new THREE.MeshStandardMaterial({
      color: 0x4f321b,
      roughness: 0.95,
    });
    const log1 = new THREE.Mesh(logGeo, logMat);
    log1.position.y = 0.09;
    log1.rotation.y = 0.5;
    fireGroup.add(log1);
    const log2 = new THREE.Mesh(logGeo, logMat);
    log2.position.y = 0.12;
    log2.rotation.y = -0.65;
    fireGroup.add(log2);

    // Warm glowing flame cone
    const flameGeo = new THREE.ConeGeometry(0.24, 0.72, 6);
    const flameMat = new THREE.MeshStandardMaterial({
      color: 0xffa630,
      emissive: 0xff6a14,
      emissiveIntensity: 1.5,
      roughness: 0.4,
    });
    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 0.42;
    fireGroup.add(flame);
    this.campFlameMesh = flame;

    if (!this.isSoftwareGl) {
      const glow = new THREE.PointLight(0xff9b3d, 2.2, 10, 1.8);
      glow.position.set(0, 1.1, 0);
      fireGroup.add(glow);
      this.campGlowLight = glow;
    }

    campRoot.add(fireGroup);
    this.campGroup.add(campRoot);
  }

  private disposeObjectTree(obj: THREE.Object3D): void {
    obj.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material.dispose();
        }
      }
    });
  }

  private spawnVillageJoinGoldBurst(x: number, y: number, z: number): void {
    // Dynamic quality: celebration dust is an ornament — off at Low.
    if (!this.qualityParticles) return;
    // Element 2.2: Capped single celebration burst at joined village center (never per-cube)
    const count = 14;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.14;
      const speed = 1.6 + (i % 4) * 0.65;
      const mat = new THREE.SpriteMaterial({
        map: this.dustTexture,
        color: i % 2 === 0 ? 0xf6cf65 : 0xffebb0,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, y + 0.6, z);
      const baseScale = 1.15 + (i % 3) * 0.35;
      sprite.scale.set(baseScale, baseScale, 1);
      sprite.renderOrder = 18;
      this.fxGroup.add(sprite);

      this.dustParticles.push({
        sprite,
        vx: Math.cos(angle) * speed,
        vy: 2.3 + (i % 3) * 0.55,
        vz: Math.sin(angle) * speed,
        age: 0,
        life: 2.0,
        baseScale,
      });
    }
  }

  private buildDirtRoadMesh(
    road: ProvinceRoadSpec
  ): { mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; totalIndices: number } | null {
    if (road.waypoints.length < 2) return null;

    const pts3D = road.waypoints.map((pt) => {
      const y = getTerrainHeightAt(pt.x, pt.z, this.seaCoords) + 0.085;
      return new THREE.Vector3(pt.x, y, pt.z);
    });

    // Subdivide gently along segments for terrain conformance while staying strictly inside walkable cells
    const sampled: THREE.Vector3[] = [];
    for (let i = 0; i < pts3D.length - 1; i++) {
      const a = pts3D[i];
      const b = pts3D[i + 1];
      const segSteps = 4;
      for (let s = 0; s < segSteps; s++) {
        const t = s / segSteps;
        const x = THREE.MathUtils.lerp(a.x, b.x, t);
        const z = THREE.MathUtils.lerp(a.z, b.z, t);
        const y = getTerrainHeightAt(x, z, this.seaCoords) + 0.085;
        sampled.push(new THREE.Vector3(x, y, z));
      }
    }
    sampled.push(pts3D[pts3D.length - 1]);

    if (sampled.length < 2) return null;

    const halfWidth = 0.68;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i < sampled.length; i++) {
      const p = sampled[i];
      const prev = sampled[Math.max(0, i - 1)];
      const next = sampled[Math.min(sampled.length - 1, i + 1)];
      const dirX = next.x - prev.x;
      const dirZ = next.z - prev.z;
      const len = Math.hypot(dirX, dirZ) || 1;
      const perpX = -dirZ / len;
      const perpZ = dirX / len;

      const lx = p.x + perpX * halfWidth;
      const lz = p.z + perpZ * halfWidth;
      const ly = getTerrainHeightAt(lx, lz, this.seaCoords) + 0.085;

      const rx = p.x - perpX * halfWidth;
      const rz = p.z - perpZ * halfWidth;
      const ry = getTerrainHeightAt(rx, rz, this.seaCoords) + 0.085;

      positions.push(lx, ly, lz, rx, ry, rz);
      normals.push(0, 1, 0, 0, 1, 0);
      const v = i / (sampled.length - 1);
      uvs.push(0, v, 1, v);

      if (i < sampled.length - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mat = new THREE.MeshStandardMaterial({
      color: 0xc29e68,
      roughness: 0.96,
      metalness: 0.0,
      transparent: true,
      opacity: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.renderOrder = 3;
    return { mesh, mat, totalIndices: indices.length };
  }

  private createProvinceFlagpoleMesh(
    colorHex: string,
    isPalace: boolean
  ): {
    root: THREE.Group;
    pennantMesh: THREE.Mesh;
    pennantMat: THREE.MeshStandardMaterial;
  } {
    const root = new THREE.Group();

    // Stone plinth base
    const baseGeo = new THREE.CylinderGeometry(0.32, 0.44, 0.34, 8);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0xd9c7a3,
      roughness: 0.88,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = 0.17;
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    root.add(baseMesh);

    // Tall turned wooden mast
    const poleHeight = isPalace ? 6.2 : 5.4;
    const poleGeo = new THREE.CylinderGeometry(0.065, 0.095, poleHeight, 8);
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x6b4726,
      roughness: 0.78,
    });
    const poleMesh = new THREE.Mesh(poleGeo, poleMat);
    poleMesh.position.y = 0.34 + poleHeight / 2;
    poleMesh.castShadow = true;
    root.add(poleMesh);

    // Golden finial sphere
    const finialGeo = new THREE.SphereGeometry(0.16, 10, 8);
    const finialMat = new THREE.MeshStandardMaterial({
      color: 0xe6b84b,
      roughness: 0.32,
      metalness: 0.55,
    });
    const finialMesh = new THREE.Mesh(finialGeo, finialMat);
    finialMesh.position.y = 0.34 + poleHeight + 0.12;
    root.add(finialMesh);

    // Swallowtail cloth pennant in province color
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.45);
    shape.lineTo(1.75, 0.22);
    shape.lineTo(1.38, 0);
    shape.lineTo(1.75, -0.22);
    shape.lineTo(0, -0.45);
    shape.closePath();

    const pennantGeo = new THREE.ShapeGeometry(shape, 4);
    const pennantMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(colorHex),
      roughness: 0.65,
      metalness: 0.05,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 1,
    });
    const pennantMesh = new THREE.Mesh(pennantGeo, pennantMat);
    pennantMesh.position.set(0.06, 0.34 + poleHeight - 0.52, 0);
    pennantMesh.castShadow = true;
    root.add(pennantMesh);

    return { root, pennantMesh, pennantMat };
  }

  private syncProvinceVisuals(payload: WorldSyncPayload): void {
    const provinces = payload.provinces ?? [];
    const currentOwnedIds = new Set<number>();
    for (let i = 0; i < payload.cubes.length; i++) {
      if (payload.cubes[i].owner === 'player') {
        currentOwnedIds.add(payload.cubes[i].id);
      }
    }

    // Detect newly joined cubes vs defected cubes
    const newlyJoinedCubes = new Set<number>();
    let joinTriggered = false;
    if (
      this.initialSyncDone &&
      typeof payload.lastJoinedVillageSeq === 'number' &&
      payload.lastJoinedVillageSeq > this.lastJoinedSeqSeen
    ) {
      this.lastJoinedSeqSeen = payload.lastJoinedVillageSeq;
      joinTriggered = true;
      for (const id of currentOwnedIds) {
        if (!this.prevOwnedCubeIds.has(id)) {
          newlyJoinedCubes.add(id);
        }
      }
      if (typeof payload.lastJoinedVillageCubeId === 'number') {
        newlyJoinedCubes.add(payload.lastJoinedVillageCubeId);
        const vCube = payload.cubes[payload.lastJoinedVillageCubeId];
        if (vCube) {
          const vp = cellToWorldCenter(vCube.row, vCube.col);
          const vy = getTerrainHeightAt(vp.x, vp.z, this.seaCoords);
          this.spawnVillageJoinGoldBurst(vp.x, vy, vp.z);
        }
      }
    } else if (!this.initialSyncDone && typeof payload.lastJoinedVillageSeq === 'number') {
      this.lastJoinedSeqSeen = payload.lastJoinedVillageSeq;
    }

    let defectionTriggered = false;
    if (
      this.initialSyncDone &&
      typeof payload.lastDefectedSeq === 'number' &&
      payload.lastDefectedSeq > this.lastDefectedSeqSeen
    ) {
      this.lastDefectedSeqSeen = payload.lastDefectedSeq;
      defectionTriggered = true;
    } else if (!this.initialSyncDone && typeof payload.lastDefectedSeq === 'number') {
      this.lastDefectedSeqSeen = payload.lastDefectedSeq;
    }

    this.prevOwnedCubeIds = currentOwnedIds;

    // Build deterministic signatures for dressing & roads
    const dressingPlan = computeProvinceDressingPlan(payload.cubes, provinces);
    const provSig =
      provinces
        .map((p) => `${p.id}:${p.centerCubeId}:${p.color}:${p.cubeIds.length}:${p.houseCount}`)
        .join('|') +
      `#hb:${dressingPlan.houseBanners.map((b) => `${b.cubeId}:${b.slot}:${b.color}`).join(',')}`;

    if (provSig !== this.lastProvinceSignature || joinTriggered || defectionTriggered) {
      // Queue removed center flags for 2s lower+fade on dissolve/defection
      const nextCenterIds = new Set(
        dressingPlan.centerFlags.map((f) => f.centerCubeId)
      );
      if (this.initialSyncDone) {
        for (let i = 0; i < this.provinceFlags.length; i++) {
          const prevFlag = this.provinceFlags[i];
          if (!nextCenterIds.has(prevFlag.cubeId)) {
            this.provinceDressGroup.remove(prevFlag.root);
            const mats: THREE.Material[] = [];
            prevFlag.root.traverse((ch) => {
              if ((ch as THREE.Mesh).isMesh) {
                const m = (ch as THREE.Mesh).material as THREE.Material;
                m.transparent = true;
                mats.push(m);
              }
            });
            this.fadingFxGroup.add(prevFlag.root);
            this.fadingObjects.push({
              root: prevFlag.root,
              materials: mats,
              age: 0,
              duration: 2.0,
              lowerY: true,
              startY: prevFlag.root.position.y,
            });
          }
        }
      }

      // Clear active dressing group (surviving/previous items rebuilt cleanly from provinces)
      while (this.provinceDressGroup.children.length > 0) {
        const ch = this.provinceDressGroup.children[0];
        this.provinceDressGroup.remove(ch);
        this.disposeObjectTree(ch);
      }
      this.provinceFlags = [];
      this.houseBanners = [];

      const neutralStartColor = new THREE.Color('#D7C9AA');

      // Build center flagpoles
      for (let i = 0; i < dressingPlan.centerFlags.length; i++) {
        const spec = dressingPlan.centerFlags[i];
        const cube = payload.cubes[spec.centerCubeId];
        if (!cube) continue;
        const center = cellToWorldCenter(cube.row, cube.col);
        const off = getCenterFlagWorldOffset(cube);
        const wx = center.x + off.dx;
        const wz = center.z + off.dz;
        const groundY = getTerrainHeightAt(wx, wz, this.seaCoords);

        const animateColor = joinTriggered && newlyJoinedCubes.has(cube.id);
        const { root, pennantMesh, pennantMat } = this.createProvinceFlagpoleMesh(
          animateColor ? '#D7C9AA' : spec.color,
          spec.isPalace
        );
        root.position.set(wx, groundY, wz);
        this.provinceDressGroup.add(root);

        this.provinceFlags.push({
          root,
          pennantMesh,
          pennantMat,
          targetColor: new THREE.Color(spec.color),
          startColor: animateColor ? neutralStartColor.clone() : null,
          colorLerpAge: animateColor ? 0 : 2.0,
          baseY: groundY,
          phase: cube.id * 0.7,
          cubeId: cube.id,
          provinceId: spec.provinceId,
        });
      }

      // Build small cloth banners on king-owned houses matching province color
      for (let i = 0; i < dressingPlan.houseBanners.length; i++) {
        const spec = dressingPlan.houseBanners[i];
        const pos = cellSlotToWorld(spec.row, spec.col, 'half', spec.slot);
        const groundY = getTerrainHeightAt(pos.x, pos.z, this.seaCoords);
        const animateColor = joinTriggered && newlyJoinedCubes.has(spec.cubeId);

        const bannerGeo = new THREE.PlaneGeometry(0.42, 0.88);
        const bannerMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(animateColor ? '#D7C9AA' : spec.color),
          roughness: 0.72,
          side: THREE.DoubleSide,
        });
        const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
        bannerMesh.position.set(pos.x + 1.18, groundY + 2.15, pos.z + 1.15);
        bannerMesh.rotation.y = Math.PI * 0.25;
        this.provinceDressGroup.add(bannerMesh);

        this.houseBanners.push({
          mesh: bannerMesh,
          mat: bannerMat,
          targetColor: new THREE.Color(spec.color),
          startColor: animateColor ? neutralStartColor.clone() : null,
          colorLerpAge: animateColor ? 0 : 2.0,
          phase: spec.cubeId * 1.1 + spec.slot * 1.7,
          cubeId: spec.cubeId,
        });
      }

      this.lastProvinceSignature = provSig;
    }

    // Recompute dirt roads from palace to non-palace province centers via Prompt 1 street A*
    const roadSig =
      provinces.map((p) => `${p.id}:${p.centerCubeId}`).join('|') +
      `#own:${this.lastOwnedSignature}#sea:${this.lastSeaSignature}#bld:${payload.cubes
        .map((c) => (c.owner === 'player' ? `${c.id}:${c.themeId ?? ''}` : ''))
        .filter(Boolean)
        .join(',')}`;

    if (roadSig !== this.lastRoadSignature) {
      const roadSpecs = computeProvinceRoads(
        payload.cubes,
        provinces,
        this.seaCoords
      );
      const nextRoadIds = new Set(roadSpecs.map((r) => r.provinceId));

      // Fade out removed/dissolved province roads over 2.0s
      for (const [provId, active] of this.activeProvinceRoads.entries()) {
        if (!nextRoadIds.has(provId)) {
          this.provinceRoadsGroup.remove(active.mesh);
          if (this.initialSyncDone) {
            this.fadingFxGroup.add(active.mesh);
            this.fadingObjects.push({
              root: active.mesh,
              materials: [active.mat],
              age: 0,
              duration: 2.0,
              lowerY: false,
              startY: active.mesh.position.y,
            });
          } else {
            active.mesh.geometry.dispose();
            active.mat.dispose();
          }
          this.activeProvinceRoads.delete(provId);
        }
      }

      // Add or update active roads
      for (let i = 0; i < roadSpecs.length; i++) {
        const spec = roadSpecs[i];
        const prev = this.activeProvinceRoads.get(spec.provinceId);
        const built = this.buildDirtRoadMesh(spec);
        if (!built) continue;

        const isBrandNew = !prev && this.initialSyncDone;
        if (prev) {
          this.provinceRoadsGroup.remove(prev.mesh);
          prev.mesh.geometry.dispose();
          prev.mat.dispose();
        }

        if (isBrandNew) {
          built.mesh.geometry.setDrawRange(0, 0);
        }
        this.provinceRoadsGroup.add(built.mesh);
        this.activeProvinceRoads.set(spec.provinceId, {
          provinceId: spec.provinceId,
          mesh: built.mesh,
          mat: built.mat,
          totalIndices: built.totalIndices,
          drawAge: isBrandNew ? 0 : 2.0,
          drawDuration: 2.0,
        });
      }

      this.lastRoadSignature = roadSig;
    }
  }

  private getOrCreatePriceTagTexture(
    price: number,
    affordable: boolean
  ): THREE.CanvasTexture {
    const key = `${price}:${affordable ? 1 : 0}`;
    const cached = this.priceTagCache.get(key);
    if (cached) return cached;
    const created = createPriceTagTexture(price, affordable);
    this.priceTagCache.set(key, created);
    return created;
  }

  private syncAlertBadges(payload: WorldSyncPayload): void {
    const alerts = deriveBuildingAlerts({
      cubes: payload.cubes,
      citizens: payload.citizens ?? [],
      landRequests: payload.landRequests ?? [],
    }).filter((a) => a.kind === 'land_request' || a.kind === 'project_waiting');
    const signature = alerts.map((a) => `${a.cubeId}:${a.slot}:${a.kind}`).join(',');
    if (signature === this.lastAlertBadgeSignature) return;
    this.lastAlertBadgeSignature = signature;
    while (this.alertBadgeGroup.children.length > 0) {
      const child = this.alertBadgeGroup.children[0];
      this.alertBadgeGroup.remove(child);
      if ((child as THREE.Sprite).isSprite) {
        (child as THREE.Sprite).material.dispose();
      }
    }
    this.alertBadgeSprites = [];
    const badgesPerCube = new Map<number, number>();
    for (const alert of alerts) {
      badgesPerCube.set(alert.cubeId, (badgesPerCube.get(alert.cubeId) ?? 0) + 1);
    }
    const badgeIndexPerCube = new Map<number, number>();
    for (const alert of alerts) {
      const cube = payload.cubes[alert.cubeId];
      if (!cube) continue;
      const pos = cellToWorldCenter(cube.row, cube.col);
      const badgeIndex = badgeIndexPerCube.get(alert.cubeId) ?? 0;
      badgeIndexPerCube.set(alert.cubeId, badgeIndex + 1);
      const badgeCount = badgesPerCube.get(alert.cubeId) ?? 1;
      const groundY = getTerrainHeightAt(pos.x, pos.z, this.seaCoords);
      const mat = new THREE.SpriteMaterial({
        map: this.buildingLib.unstaffedTexture,
        transparent: true,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(mat);
      const baseY = groundY + 3.4;
      // V3.292: simultaneous empty-plot alerts stand side by side.
      sprite.position.set(pos.x + (badgeIndex - (badgeCount - 1) / 2) * 1.45, baseY, pos.z);
      const badgeScale = badgeCount > 1 ? 1.7 : 2.1;
      sprite.scale.set(badgeScale, badgeScale, 1);
      sprite.renderOrder = 25;
      sprite.userData.cubeId = cube.id;
      sprite.userData.alertBadge = true;
      this.alertBadgeGroup.add(sprite);
      this.alertBadgeSprites.push({ sprite, baseY, phase: cube.id * 0.75 });
    }
  }

  private rebuildPurchasableMarkers(cubes: Cube[], gold = Number.POSITIVE_INFINITY): void {
    while (this.purchasableGroup.children.length > 0) {
      const child = this.purchasableGroup.children[0];
      this.purchasableGroup.remove(child);
      if ((child as THREE.Sprite).isSprite) {
        (child as THREE.Sprite).material.dispose();
      }
    }
    this.purchasableSprites = [];

    for (let i = 0; i < cubes.length; i++) {
      const cube = cubes[i];
      if (!isPurchasableNeutralCube(cubes, cube)) continue;

      const pos = cellToWorldCenter(cube.row, cube.col);
      const groundY = getTerrainHeightAt(pos.x, pos.z, this.seaCoords);

      // Soft golden shimmer plane (reuses feathered footprint decal — no square border)
      const shimmer = new THREE.Mesh(
        this.purchasableShimmerGeo,
        this.purchasableShimmerMat
      );
      shimmer.position.set(pos.x, groundY + 0.12, pos.z);
      shimmer.renderOrder = 4;
      shimmer.userData.cubeId = cube.id;
      this.purchasableGroup.add(shimmer);

      // Cached floating price-tag sprite facing camera automatically
      const price = getCubePurchasePrice(cubes, cube);
      const tagTex = this.getOrCreatePriceTagTexture(price, gold >= price);
      const spriteMat = new THREE.SpriteMaterial({
        map: tagTex,
        transparent: true,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      const baseY = groundY + 2.65;
      sprite.position.set(pos.x, baseY, pos.z);
      sprite.scale.set(5.4, 1.69, 1);
      sprite.renderOrder = 20;
      sprite.userData.cubeId = cube.id;
      this.purchasableGroup.add(sprite);

      this.purchasableSprites.push({
        sprite,
        baseY,
        phase: cube.id * 0.75,
      });
    }
  }

  private rebuildPrivatePennants(cubes: Cube[]): void {
    while (this.privatePennantGroup.children.length > 0) {
      const child = this.privatePennantGroup.children[0];
      this.privatePennantGroup.remove(child);
      if ((child as THREE.Sprite).isSprite) {
        (child as THREE.Sprite).material.dispose();
      }
    }
    this.privatePennants = [];

    for (let i = 0; i < cubes.length; i++) {
      const cube = cubes[i];
      if (
        cube.owner !== 'player' ||
        typeof cube.privateOwnerId !== 'number' ||
        !cube.themeId
      ) {
        continue;
      }
      const def = THEMES[cube.themeId];
      const pos = cellSlotToWorld(cube.row, cube.col, def.footprint, 0);
      const groundY = getTerrainHeightAt(pos.x, pos.z, this.seaCoords);
      const spriteMat = new THREE.SpriteMaterial({
        map: this.privatePennantTexture,
        transparent: true,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      const baseY = groundY + (cube.themeId === 'hotel' ? 9.6 : 6.4);
      sprite.position.set(pos.x, baseY, pos.z);
      sprite.scale.set(2.1, 2.1, 1);
      sprite.renderOrder = 21;
      sprite.userData.cubeId = cube.id;
      this.privatePennantGroup.add(sprite);

      this.privatePennants.push({
        sprite,
        baseY,
        phase: cube.id * 0.9,
      });
    }
  }

  private rebuildBankPennants(cubes: Cube[]): void {
    while (this.bankPennantGroup.children.length > 0) {
      const child = this.bankPennantGroup.children[0];
      this.bankPennantGroup.remove(child);
      if ((child as THREE.Sprite).isSprite) {
        (child as THREE.Sprite).material.dispose();
      }
    }
    this.bankPennants = [];

    for (let i = 0; i < cubes.length; i++) {
      const cube = cubes[i];
      if (cube.owner !== 'bank') continue;
      const pos = cellSlotToWorld(cube.row, cube.col, 'full', 0);
      const groundY = getTerrainHeightAt(pos.x, pos.z, this.seaCoords);
      const spriteMat = new THREE.SpriteMaterial({
        map: this.bankPennantTexture,
        transparent: true,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      const baseY = groundY + 4.8;
      sprite.position.set(pos.x, baseY, pos.z);
      sprite.scale.set(2.1, 2.1, 1);
      sprite.renderOrder = 21;
      sprite.userData.cubeId = cube.id;
      this.bankPennantGroup.add(sprite);

      this.bankPennants.push({
        sprite,
        baseY,
        phase: cube.id * 0.9,
      });
    }
  }

  // Element N1.3: Render hosted embassy plots as reduced-scale palaces + guest province-color flag.
  // Truth rule: exists ONLY for plots in payload.embassyPlots whose cube still qualifies (free player land cube).
  /**
   * Mega-audit Tier 1 (V7): decree banner over the palace. The king's
   * latest decree flies as a coloured pennant beside the palace for
   * exactly the month it was issued in; next month it comes down. The
   * decree itself is data (Prompt 3's ledger); this only makes the
   * decision VISIBLE in the world the moment it is taken.
   */
  private syncDecreeBanner(payload: WorldSyncPayload): void {
    const decrees = payload.decrees ?? [];
    const latest = decrees.length > 0 ? decrees[decrees.length - 1] : null;
    const totalMonths = payload.totalMonths ?? 0;
    const active = latest !== null && latest.month === totalMonths;
    const sig = active && latest ? `${latest.id}:${latest.kind}` : '';
    if (sig === this.lastDecreeBannerSig) return;
    this.lastDecreeBannerSig = sig;
    if (this.decreeBannerGroup) {
      this.scene.remove(this.decreeBannerGroup);
      this.disposeObjectTree(this.decreeBannerGroup);
      this.decreeBannerGroup = null;
      this.decreeBannerPennant = null;
    }
    if (!active || !latest) return;
    const palace = payload.cubes.find(
      (c) => c.owner === 'player' && c.themeId === 'palace'
    );
    if (!palace) return;
    const center = cellToWorldCenter(palace.row, palace.col);
    const bx = center.x + 2.6;
    const bz = center.z + 2.6;
    const groundY = getTerrainHeightAt(bx, bz, this.seaCoords);
    const group = new THREE.Group();
    tagSceneDrawGroup(group, 'static', 'decreeBanner');
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.07, 3.4, 6),
      new THREE.MeshStandardMaterial({ color: 0x6e5636, roughness: 0.85 })
    );
    pole.position.y = 1.7;
    group.add(pole);
    const pennant = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.55, 0.04),
      new THREE.MeshStandardMaterial({
        color: DECREE_KIND_COLORS[latest.kind],
        roughness: 0.7,
        side: THREE.DoubleSide,
      })
    );
    pennant.position.set(0.55, 2.95, 0);
    group.add(pennant);
    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xd8ab3d, roughness: 0.35 })
    );
    finial.position.y = 3.48;
    group.add(finial);
    group.position.set(bx, groundY, bz);
    this.scene.add(group);
    this.decreeBannerGroup = group;
    this.decreeBannerPennant = pennant;
  }

  private syncEmbassyPlots(
    payload: WorldSyncPayload,
    seaChanged: boolean
  ): void {
    const plots = payload.embassyPlots ?? [];
    const sigParts: string[] = [];
    for (let i = 0; i < plots.length; i++) {
      const p = plots[i];
      const c = payload.cubes[p.cubeId];
      const valid =
        c != null &&
        c.owner === 'player' &&
        c.themeId === null &&
        c.secondThemeId === null &&
        !c.isRocky &&
        c.privateOwnerId == null &&
        c.collateralLoanId == null;
      if (valid) {
        sigParts.push(`${p.agreementId}:${p.cubeId}:${p.guestColor ?? '#C9962E'}`);
      }
    }
    const sig = sigParts.join('|');
    if (sig === this.lastEmbassySignature && !seaChanged) return;
    this.lastEmbassySignature = sig;

    this.clearEmbassyPlots();

    for (let i = 0; i < plots.length; i++) {
      const p = plots[i];
      const cube = payload.cubes[p.cubeId];
      if (
        !cube ||
        cube.owner !== 'player' ||
        cube.themeId !== null ||
        cube.secondThemeId !== null ||
        cube.isRocky ||
        cube.privateOwnerId != null ||
        cube.collateralLoanId != null
      ) {
        continue;
      }

      const center = cellToWorldCenter(cube.row, cube.col);
      const groundY = getTerrainHeightAt(center.x, center.z, this.seaCoords);

      // Reuse palace model builder at reduced scale (0.52)
      const handle = createBuildingVisual(
        this.buildingLib,
        `embassy-${p.agreementId}`,
        cube.id,
        0,
        'palace',
        false,
        'base',
        { mergeBodies: false, touchSafe: this.coarsePointer }
      );
      handle.root.scale.setScalar(0.52);
      handle.root.position.set(center.x, groundY + 0.04, center.z);
      handle.root.userData.cubeId = cube.id;
      this.embassyGroup.add(handle.root);
      this.embassyBuildingHandles.push(handle);

      // Guest province-color flag beside the embassy (following Prompt 7 pennant machinery)
      const flagColor =
        typeof p.guestColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(p.guestColor)
          ? p.guestColor
          : '#C9962E';
      const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 3.6, 6);
      const poleMat = new THREE.MeshStandardMaterial({
        color: 0x5c4630,
        roughness: 0.7,
      });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(center.x + 1.65, groundY + 1.8, center.z + 1.45);
      pole.userData.cubeId = cube.id;
      this.embassyGroup.add(pole);
      this.embassyFlagDisposables.push({ geo: poleGeo, mat: poleMat });

      const clothGeo = new THREE.PlaneGeometry(1.35, 0.78);
      const clothMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(flagColor),
        roughness: 0.55,
        side: THREE.DoubleSide,
      });
      const cloth = new THREE.Mesh(clothGeo, clothMat);
      cloth.position.set(center.x + 2.3, groundY + 3.15, center.z + 1.45);
      cloth.userData.cubeId = cube.id;
      this.embassyGroup.add(cloth);
      this.embassyFlagDisposables.push({ geo: clothGeo, mat: clothMat });
    }
  }

  private clearEmbassyPlots(): void {
    while (this.embassyGroup.children.length > 0) {
      this.embassyGroup.remove(this.embassyGroup.children[0]);
    }
    for (const handle of this.embassyBuildingHandles) {
      disposeBuildingVisual(handle, this.buildingLib);
    }
    this.embassyBuildingHandles.length = 0;
    for (const item of this.embassyFlagDisposables) {
      item.geo.dispose();
      item.mat.dispose();
    }
    this.embassyFlagDisposables.length = 0;
  }

  // V3.11: ONE wilderness colour field for detailed + horizon
  // chunks. Separate formulas made the detailed square read light
  // against darker flat horizon — the geometric sandbox seam.
  private terrainPalette() {
    const pharaonic = this.groundSkinId === 'pharaonic_stone';
    const pattern = KINGDOM_TERRAIN_PATTERNS[getKingdomTerrainPatternIndex()];
    return {
      ownedTint: new THREE.Color(0xe2c491),
      desertTint: new THREE.Color(pharaonic ? 0xd3ae6e : pattern.desert),
      // Ahmed 2026-12-29: map changed from original — restore
      // desert identity: plains/plateaus stay distinct but
      // blended toward desert, no random grey/green patches.
      plainTint: new THREE.Color(pharaonic ? 0x7aa25c : pattern.plain)
        .lerp(new THREE.Color(pattern.desert), 0.45),
      plateauTint: new THREE.Color(pharaonic ? 0xa67a55 : pattern.plateau)
        .lerp(new THREE.Color(pattern.desert), 0.25),
      plateauTopTint: new THREE.Color(0xc4a075),
      plateauStrataTint: new THREE.Color(0x9a7355),
      outerTint: new THREE.Color(0xb08d5f),
      seaBedTint: new THREE.Color(0x5f8f96),
      shoreSandTint: new THREE.Color(0xcbb083),
      beachSandTint: new THREE.Color(0xe6cd9a),
      wetSandTint: new THREE.Color(0x9a7f57),
      wornTint: new THREE.Color(pharaonic ? 0xa98f63 : 0xa8895c),
      wornFactor: pharaonic ? 0.3 : 0.15,
    };
  }

  private wildernessColourAt(
    x: number, z: number, y: number,
    nx: number, ny: number, nz: number,
    seaCoords: Array<{ x: number; z: number }>,
    ownedBlend: number,
    pal: ReturnType<WorldEngine['terrainPalette']>,
    c: THREE.Color, basinTint: THREE.Color
  ): { lf: ReturnType<typeof getLandformWeightsAt>; basinBlend: number } {
    const wild = 1 - ownedBlend;
    const dist = Math.max(Math.abs(x), Math.abs(z));
    const outerFactor = THREE.MathUtils.smoothstep(dist, 55, 130);
    const lf = getLandformWeightsAt(x, z);
    c.setRGB(
      pal.desertTint.r * lf.desert + pal.plainTint.r * lf.plain + pal.plateauTint.r * lf.plateau,
      pal.desertTint.g * lf.desert + pal.plainTint.g * lf.plain + pal.plateauTint.g * lf.plateau,
      pal.desertTint.b * lf.desert + pal.plainTint.b * lf.plain + pal.plateauTint.b * lf.plateau
    ).lerp(pal.outerTint, outerFactor * 0.22 * wild);
    if (lf.plateau > 0.05 && wild > 0) {
      const topT = THREE.MathUtils.smoothstep(ny, 0.9, 0.99) *
        THREE.MathUtils.smoothstep(y, 1.2, 3.2);
      c.lerp(pal.plateauTopTint, lf.plateau * topT * 0.55 * wild);
      const strataBand = 0.5 + 0.5 * Math.sin(y * 2.1 + Math.sin(x * 0.05 + z * 0.04));
      const slopeT = 1 - THREE.MathUtils.smoothstep(ny, 0.82, 0.97);
      c.lerp(pal.plateauStrataTint, lf.plateau * slopeT * strataBand * 0.35 * wild);
    }
    c.lerp(pal.ownedTint, ownedBlend * 0.92);
    const basinBlend = getSeaBasinBlendAt(x, z, seaCoords) * (1 - ownedBlend);
    if (basinBlend > 0) {
      const sd = getSeaShoreDistAt(x, z, seaCoords);
      if (sd < 0) {
        const depthT = THREE.MathUtils.clamp(-sd / 1.5, 0, 1);
        basinTint.copy(pal.wetSandTint).lerp(pal.seaBedTint, depthT);
      } else if (sd < 4.5) {
        const dryT = THREE.MathUtils.clamp(sd / 0.6, 0, 1);
        basinTint.copy(pal.wetSandTint).lerp(pal.beachSandTint, dryT);
      } else {
        basinTint.copy(pal.shoreSandTint);
      }
      c.lerp(basinTint, basinBlend);
    }
    if (ownedBlend > 0) c.lerp(pal.wornTint, ownedBlend * pal.wornFactor);
    const slopeShade = 0.9 + 0.16 * THREE.MathUtils.clamp(
      nx * -0.42 + ny * 0.82 + nz * 0.34, 0, 1);
    const wildMottle = 0.985 +
      0.012 * Math.sin(x * 0.07 + Math.sin(z * 0.05) * 1.6) +
      0.01 * Math.sin(z * 0.09 + Math.sin(x * 0.04) * 1.3) +
      0.038 * fbmNoise(x * 0.16 + 19.4, z * 0.16 - 13.7);
    const ownedMottle = 0.92 +
      0.07 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2.1) +
      0.05 * Math.sin(z * 0.47 + Math.sin(x * 0.19) * 1.7);
    const shade = (1 + (slopeShade - 1) * wild) *
      (ownedMottle * ownedBlend + wildMottle * wild);
    c.multiplyScalar(shade);
    return { lf, basinBlend };
  }

  private scheduleWildernessSync(
    cubes: Cube[], seaCoords: Array<{ x: number; z: number }>,
  ): void {
    this.secondaryWork.enqueue('terrain:wilderness', () => {
      if (this.myTerrainIdentity) setKingdomTerrainSeed(terrainSeedForIdentity(this.myTerrainIdentity));
      this.wilderness.sync(cubes, seaCoords);
    });
  }

  // V3.59: EVERY build chunks across frames, first included — the
  // V3.58 synchronous first build (46,946 vertices) was the owner's
  // startup freeze. Ground fills in over the first frames instead.
  private rebuildTerrainVerticesAndColors(
    seaCoords: Array<{ x: number; z: number }>,
    ownedCoords: Array<{ x: number; z: number }>
  ): void {
    const gen = this.rebuildTerrainGen(seaCoords, ownedCoords);
    this.terrainRebuildGen = gen;
    const step = () => {
      if (this.terrainRebuildGen !== gen) return; // superseded
      if (this.myTerrainIdentity) setKingdomTerrainSeed(terrainSeedForIdentity(this.myTerrainIdentity));
      setOwnedCoordsForTerrain(ownedCoords);
      if (!runChunkSlice(gen)) this.secondaryWork.enqueue('terrain:rebuild', step);
      else this.terrainRebuildGen = null;
    };
    this.secondaryWork.enqueue('terrain:rebuild', step);
  }

  private *rebuildTerrainGen(
    seaCoords: Array<{ x: number; z: number }>,
    ownedCoords: Array<{ x: number; z: number }>
  ): Generator<void, void, void> {
    const pos = this.terrainGeometry.attributes.position as THREE.BufferAttribute;
    const col = this.terrainGeometry.attributes.color as THREE.BufferAttribute;
    const biomeAttr = this.terrainGeometry.attributes.aBiome as THREE.BufferAttribute;
    const pal = this.terrainPalette();
    const c = new THREE.Color();
    const basinTint = new THREE.Color();

    // Pass 1: heights, then normals for slope shading.
    const ownedBlends = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, getTerrainHeightAt(x, z, seaCoords));
      ownedBlends[i] = getOwnedBlendAt(x, z, ownedCoords);
      if (i % 1024 === 1023) yield;
    }
    pos.needsUpdate = true;
    this.terrainGeometry.computeVertexNormals();
    const nor = this.terrainGeometry.attributes.normal as THREE.BufferAttribute;

    // Pass 2: colours (shared field, V3.11).
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
      const { lf, basinBlend } = this.wildernessColourAt(
        x, z, y, nor.getX(i), nor.getY(i), nor.getZ(i),
        seaCoords, ownedBlends[i], pal, c, basinTint);
      col.setXYZ(i, c.r, c.g, c.b);
      const landW = 1 - basinBlend;
      biomeAttr.setXYZW(i,
        lf.desert * landW, lf.plain * landW, lf.plateau * landW, basinBlend);
      if (i % 1024 === 1023) yield;
    }
    col.needsUpdate = true;
    biomeAttr.needsUpdate = true;

    // Partition triangles: owned kingdom ground (original sand
    // material, group 1) vs wilderness (natural material, group 0).
    // Same mesh/vertices; rebuild-time only, one extra draw call.
    const index = this.terrainGeometry.index;
    if (index) {
      const idx = index.array as Uint32Array;
      const wildIdx: number[] = [];
      const ownedIdx: number[] = [];
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t], b = idx[t + 1], d = idx[t + 2];
        const blend = (ownedBlends[a] + ownedBlends[b] + ownedBlends[d]) / 3;
        (blend > 0.5 ? ownedIdx : wildIdx).push(a, b, d);
      }
      const merged = new Uint32Array(idx.length);
      merged.set(wildIdx, 0);
      merged.set(ownedIdx, wildIdx.length);
      index.array = merged;
      index.needsUpdate = true;
      this.terrainGeometry.clearGroups();
      this.terrainGeometry.addGroup(0, wildIdx.length, 0);
      this.terrainGeometry.addGroup(wildIdx.length, ownedIdx.length, 1);
    }
    yield* this.rebuildHorizonTerrain(seaCoords);
  }

  private *rebuildHorizonTerrain(seaCoords: Array<{x:number;z:number}>): Generator<void, void, void> {
    const pos = this.horizonTerrainGeometry.attributes.position as THREE.BufferAttribute;
    const col = this.horizonTerrainGeometry.attributes.color as THREE.BufferAttribute;
    const biome = this.horizonTerrainGeometry.attributes.aBiome as THREE.BufferAttribute;
    const pal = this.terrainPalette();
    const c = new THREE.Color(), basinTint = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, getTerrainHeightAt(pos.getX(i), pos.getZ(i), seaCoords));
      if (i % 1024 === 1023) yield;
    }
    pos.needsUpdate = true;
    this.horizonTerrainGeometry.computeVertexNormals();
    const nor = this.horizonTerrainGeometry.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
      const { lf, basinBlend } = this.wildernessColourAt(
        x, z, y, nor.getX(i), nor.getY(i), nor.getZ(i),
        seaCoords, 0, pal, c, basinTint);
      col.setXYZ(i, c.r, c.g, c.b);
      const landW = 1 - basinBlend;
      biome.setXYZW(i, lf.desert*landW, lf.plain*landW, lf.plateau*landW, basinBlend);
      if (i % 1024 === 1023) yield;
    }
    col.needsUpdate = true; biome.needsUpdate = true;
  }

  private rebuildOwnedBoundaryRibbon(ownedSet: Set<string>): void {
    while (this.boundaryGroup.children.length > 0) {
      const child = this.boundaryGroup.children[0] as THREE.Mesh;
      this.boundaryGroup.remove(child);
      child.geometry.dispose();
      if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
      else child.material.dispose();
    }

    const loops = extractUnionLoops(ownedSet);
    for (const loop of loops) {
      const points = sampleRoundedLoopPoints3D(loop, this.seaCoords, 0.24, 2.7);
      if (points.length < 3) continue;

      const curve = new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.25);
      const tubularSegments = Math.max(64, points.length * 2);

      // Crisp golden raised perimeter tube
      const coreGeo = new THREE.TubeGeometry(curve, tubularSegments, 0.2, 8, true);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xf2c95e,
        emissive: 0xc9962e,
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.35,
      });
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      this.boundaryGroup.add(coreMesh);

      // Soft outer golden halo ribbon hugging the ground
      const glowGeo = new THREE.TubeGeometry(curve, tubularSegments, 0.52, 8, true);
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xe6b84b,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      });
      const glowMesh = new THREE.Mesh(glowGeo, glowMat);
      this.boundaryGroup.add(glowMesh);
    }
  }

  private rebuildMergedSeas(seaSet: Set<string>): void {
    // Clear existing merged lake meshes
    while (this.waterGroup.children.length > 0) {
      const child = this.waterGroup.children[0];
      this.waterGroup.remove(child);
      if ((child as THREE.Mesh).isMesh) {
        (child as THREE.Mesh).geometry.dispose();
      } else if ((child as THREE.Sprite).isSprite) {
        (child as THREE.Sprite).material.dispose();
      }
    }
    this.seaSparkles = [];

    if (seaSet.size === 0) return;

    const loops = extractUnionLoops(seaSet);

    const signedAreaXZ = (pts: Array<{ x: number; z: number }>) => {
      let area = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        area += a.x * b.z - b.x * a.z;
      }
      return area * 0.5;
    };

    const pointInLoopXZ = (
      px: number,
      pz: number,
      poly: Array<{ x: number; z: number }>
    ) => {
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const xi = poly[i].x;
        const zi = poly[i].z;
        const xj = poly[j].x;
        const zj = poly[j].z;
        const intersect =
          zi > pz !== zj > pz &&
          px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi;
        if (intersect) inside = !inside;
      }
      return inside;
    };

    // In clockwise XZ winding, positive signed area = outer boundary, negative = inner island hole
    const outerLoops = loops.filter((l) => signedAreaXZ(l) > 0);
    const holeLoops = loops.filter((l) => signedAreaXZ(l) <= 0);

    for (const outer of outerLoops) {
      // V2.5 (V2.4 live check: regular blue strip/rectangle with a
      // pale halo, no natural shore): water edge is the organic
      // noise-offset shoreline, and the larger white foam shape
      // under it (the pale halo ring) is gone — shore sand from
      // the basin colouring meets the water directly.
      // V2.7: sea reaching the map edge continues to the horizon.
      const waterShape = buildOrganicLoopShape(
        buildOrganicShoreLoop(extendSeaLoopToHorizon(outer), this.seaCoords));

      for (const hole of holeLoops) {
        if (hole.length > 0 && pointInLoopXZ(hole[0].x, hole[0].z, outer)) {
          waterShape.holes.push(
            buildOrganicLoopShape(buildOrganicShoreLoop(hole, this.seaCoords)));
        }
      }

      const waterGeo = new THREE.ShapeGeometry(waterShape, 18);
      waterGeo.rotateX(-Math.PI / 2);

      const waterMesh = new THREE.Mesh(waterGeo, this.waterMaterial);
      waterMesh.position.y = WATER_SURFACE_Y;
      waterMesh.receiveShadow = true;
      waterMesh.renderOrder = 3;
      this.waterGroup.add(waterMesh);
    }

    // Subtle rising shimmer sparkles over sea cells (diegetic sea activity)
    for (let i = 0; i < this.seaCoords.length; i++) {
      const sc = this.seaCoords[i];
      for (let s = 0; s < 2; s++) {
        const mat = new THREE.SpriteMaterial({
          map: this.dustTexture,
          color: 0xe6fbff,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        });
        const sprite = new THREE.Sprite(mat);
        sprite.scale.set(1.0, 1.0, 1);
        this.waterGroup.add(sprite);
        this.seaSparkles.push({
          sprite,
          baseX: sc.x + (s === 0 ? -1.8 : 1.9),
          baseZ: sc.z + (s === 0 ? 1.5 : -1.7),
          phase: i * 1.7 + s * 3.14,
          speed: 0.75 + s * 0.25,
        });
      }
    }
  }

  private attachBodyRenderCounter(bodyGroup: THREE.Object3D): void {
    bodyGroup.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      if (this.diagCountedMeshes.has(obj)) return;
      this.diagCountedMeshes.add(obj);
      const prev = obj.onBeforeRender;
      obj.onBeforeRender = (...args) => {
        this.diagOnBeforeRenderThisFrame++;
        prev?.apply(obj, args as never);
      };
    });
  }

  private inspectFirstBody(): FirstBodyDiagnostics | null {
    const handle = this.buildingsMap.values().next().value as
      | BuildingVisualHandle
      | undefined;
    if (!handle) return null;
    let mesh: THREE.Mesh | null = null;
    handle.bodyGroup.traverse((obj) => {
      if (!mesh && (obj as THREE.Mesh).isMesh) mesh = obj as THREE.Mesh;
    });
    if (!mesh) return null;
    const m: THREE.Mesh = mesh;
    this.scene.updateMatrixWorld(true);
    this.camera.updateMatrixWorld(true);
    const chain: string[] = [];
    let parentVisible = true;
    let node: THREE.Object3D | null = m;
    while (node) {
      chain.push(node === m ? 'mesh' : node.name || node.type);
      if (!node.visible) parentVisible = false;
      node = node.parent;
    }
    const worldScale = new THREE.Vector3();
    m.getWorldScale(worldScale);
    const box = new THREE.Box3().setFromObject(handle.bodyGroup);
    const frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(
        this.camera.projectionMatrix,
        this.camera.matrixWorldInverse
      )
    );
    return {
      parentChain: chain.join('>'),
      parentVisible,
      matchingLayers: m.layers.mask & this.camera.layers.mask,
      worldScale: [worldScale.x, worldScale.y, worldScale.z],
      worldBoxMin: [box.min.x, box.min.y, box.min.z],
      worldBoxMax: [box.max.x, box.max.y, box.max.z],
      inFrustum: frustum.intersectsBox(box),
    };
  }

  /** V3.2700: one central actual-draw hook. Armed only
   *  around the main presented renderer.render(), so
   *  resize repaints, context restore and PMREM never
   *  pollute the frame evidence. Diagnostic failure
   *  invalidates the sample; it never breaks rendering. */
  private installSceneDrawAttribution(): void {
    const original =
      this.renderer.renderBufferDirect.bind(this.renderer);
    this.renderer.renderBufferDirect = (
      camera, scene, geometry, material, object, group
    ) => {
      if (this.sceneDrawAttributionArmed) {
        try {
          // V3.2702: three 0.187 WebGLShadowMap calls
          // renderBufferDirect(shadowCamera, null, ...)
          // for every shadow-map draw; the main pass
          // passes the scene. Null scene is therefore
          // the exact shadowPass discriminator inside
          // the one renderer.render().
          this.sceneDrawAttribution.recordDraw(
            object, geometry, material, group,
            scene === null ? 'shadowPass' : 'mainPass');
        } catch {
          this.sceneDrawAttribution.noteInvalid();
        }
      }
      return original(camera, scene, geometry, material, object, group);
    };
  }

  /** Explicit roots; descendants inherit the nearest tag.
   *  Anything not listed stays honestly unclassified. */
  private tagSceneDrawRoots(): void {
    tagSceneDrawGroup(this.skyDome, 'terrain');
    tagSceneDrawGroup(this.terrainMesh, 'terrain');
    tagSceneDrawGroup(this.horizonTerrainMesh, 'terrain');
    tagSceneDrawGroup(this.waterGroup, 'terrain');
    tagSceneDrawGroup(this.wilderness.group, 'static', 'wilderness');
    tagSceneDrawGroup(this.provinceRoadsGroup, 'static', 'provinceRoads');
    tagSceneDrawGroup(this.boundaryGroup, 'static', 'boundary');
    tagSceneDrawGroup(this.buildingsGroup, 'static', 'buildings');
    tagSceneDrawGroup(this.provinceDressGroup, 'static', 'provinceDress');
    tagSceneDrawGroup(this.campGroup, 'static', 'camp');
    tagSceneDrawGroup(this.privatePennantGroup, 'static', 'privatePennant');
    tagSceneDrawGroup(this.bankPennantGroup, 'static', 'bankPennant');
    tagSceneDrawGroup(this.embassyGroup, 'static', 'embassy');
    tagSceneDrawGroup(this.bridgeGroup, 'static', 'bridge');
    tagSceneDrawGroup(this.streetLamps.group, 'static', 'streetLamps');
    tagSceneDrawGroup(this.cemeteryVisuals.group, 'static', 'cemetery');
    tagSceneDrawGroup(this.peopleAgents.group, 'population');
    tagSceneDrawGroup(this.transportVisuals.group, 'population');
    tagSceneDrawGroup(this.weatherFx.group, 'effects');
    tagSceneDrawGroup(this.fadingFxGroup, 'effects');
    tagSceneDrawGroup(this.purchasableGroup, 'effects');
    tagSceneDrawGroup(this.alertBadgeGroup, 'effects');
    tagSceneDrawGroup(this.fxGroup, 'effects');
    tagSceneDrawGroup(this.hoverDecalMesh, 'effects');
    tagSceneDrawGroup(this.selectionRingMesh, 'effects');
    tagSceneDrawGroup(this.bulkSelectionGroup, 'effects');
    tagSceneDrawGroup(this.validPlotsMesh, 'effects');
    tagSceneDrawGroup(this.provinceHighlightRingMesh, 'effects');
    tagSceneDrawGroup(this.starField, 'effects');
    tagSceneDrawGroup(this.moonSprite, 'effects');
  }

  private publishDiagnostics(nowMs: number): void {
    if (nowMs - this.diagLastPublishMs < 500) return;
    this.diagLastPublishMs = nowMs;
    let bodyMeshes = 0;
    for (const handle of this.buildingsMap.values()) {
      handle.bodyGroup.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) bodyMeshes++;
      });
    }
    publishRenderDiagnostics({
      buildings: this.buildingsMap.size,
      bodyMeshes,
      onBeforeRenderLastFrame: this.diagOnBeforeRenderThisFrame,
      onBeforeRenderPerSecond: this.diagPerSecond,
      firstBody: this.inspectFirstBody(),
      environmentPresent: this.scene.environment !== null,
      environmentIntensity: this.scene.environmentIntensity,
      shadowEnabled: this.renderer.shadowMap.enabled,
      shadowAutoUpdate: this.renderer.shadowMap.autoUpdate,
      coarsePointer: this.coarsePointer,
      qualityTier: this.qualityTier,
      softwareGl: this.isSoftwareGl,
      pixelRatio: this.renderer.getPixelRatio(),
      darkness: this.diagSky.darkness,
      terrainTint: this.diagSky.terrainTint,
      basicTint: this.diagSky.basicTint,
      waterTint: this.diagSky.waterTint,
      skyPhase: this.diagSky.phase,
      neighbourPeople: this.neighbourPeople.length,
      neighbourMoved: this.neighbourMoved,
      neighbourRoot0: this.neighbourPeople[0]
        ? [this.neighbourPeople[0].root.position.x,
           this.neighbourPeople[0].root.position.z] as [number, number]
        : null,
      tickErrors: this.tickErrorCount,
      presentedFrames: this.presentedFrames,
      renderSuspended: this.renderSuspended,
      publishedAtMs: nowMs,
    });
  }

  private syncBuildings(payload: WorldSyncPayload): void {
    const activeKeys = new Set<string>();
    // V3.61: ONE derivation for badge and Inspector card — the badge
    // exists exactly where deriveBuildingAlerts says something is
    // wanted, so pressing it always opens a card naming that want.
    // V3.292: count, not mere presence — every alert kind on a
    // building gets its own badge before the player selects it.
    const alertCountBySlot = new Map<string, number>();
    for (const alert of deriveBuildingAlerts({
      cubes: payload.cubes,
      citizens: payload.citizens ?? [],
      landRequests: payload.landRequests ?? [],
      gold: payload.gold,
      population: payload.population,
      totalMonths: payload.totalMonths,
      warehouse: payload.warehouse,
      staffedSlots: payload.staffedSlots,
    })) {
      const key = `${alert.cubeId}:${alert.slot}`;
      alertCountBySlot.set(key, (alertCountBySlot.get(key) ?? 0) + 1);
    }

    for (const cube of payload.cubes) {
      if (cube.owner !== 'player') continue;

      const entries: Array<{
        slot: SlotIndex;
        themeId: ThemeId | null;
        progress: number;
      }> = [
        { slot: 0, themeId: cube.themeId, progress: cube.progress },
        { slot: 1, themeId: cube.secondThemeId, progress: cube.secondProgress },
      ];

      for (const entry of entries) {
        if (!entry.themeId || entry.themeId === 'sea') continue;
        // Graphics Round 2: the key carries the resolved theme package, so
        // switching a variant disposes the old model and builds the new one
        // through the exact same path as a demolition + rebuild.
        // Chain Step 3, element 0: the key also carries the pasture's herd
        // kind, so a conversion rebuilds the visible herd (sheep vs cattle)
        // instead of leaving the old animals standing over new output.
        const packageId = resolveBuildingPackage(
          payload.visualSelection ?? DEFAULT_VISUAL_SELECTION,
          entry.themeId
        );
        const key = `${cube.id}:${entry.slot}:${entry.themeId}:${packageId}${
          entry.themeId === 'pasture' ? `:${cube.pastureAnimal ?? 'sheep'}` : ''
        }`;
        activeKeys.add(key);

        let handle = this.buildingsMap.get(key);
        const def = THEMES[entry.themeId];
        const pos = cellSlotToWorld(cube.row, cube.col, def.footprint, entry.slot);
        const groundY = getTerrainHeightAt(pos.x, pos.z, this.seaCoords);

        if (!handle) {
          // Owner night defect 2026-12-09 20:50: a building restored
          // after refresh / cloud hydration must NEVER start crushed
          // (bodyGroup.scale.y = 0.01) waiting on the rise animation —
          // if that animation stalls, only foundation discs remain.
          // Restored buildings stand at full height immediately; the
          // rise bounce is not worth a vanished kingdom.
          const animateRise = false;
          handle = createBuildingVisual(
            this.buildingLib,
            key,
            cube.id,
            entry.slot,
            entry.themeId,
            animateRise,
            packageId,
            {
              pastureAnimal:
                entry.themeId === 'pasture'
                  ? cube.pastureAnimal ?? 'sheep'
                  : undefined,
              mergeBodies: false,
              touchSafe: this.coarsePointer,
            }
          );
          handle.root.position.set(pos.x, groundY, pos.z);
          handle.bodyGroup.scale.set(1, 1, 1);
          this.buildingsGroup.add(handle.root);
          this.buildingsMap.set(key, handle);
        } else {
          handle.root.position.set(pos.x, groundY, pos.z);
        }

        this.attachBodyRenderCounter(handle.bodyGroup);

        // Chain Step 3, element 7 (B23): the shelf fill is the real
        // shelf stock — the tiers Chain Step 2 built invisibly now
        // fill from the shop's/bakery's actual store, bottom-up.
        if (handle.shelfGroup && payload.chains) {
          const store = payload.chains.stores[`${cube.id}:${entry.slot}`];
          if (store) {
            let fill = -1;
            if (entry.themeId === 'shop' || entry.themeId === 'grand_market') {
              fill =
                (store.fish + store.crops + store.fruit + store.lamb + store.beef) /
                (5 * 40);
            } else if (entry.themeId === 'bakery') {
              fill = store.bread / 40;
            } else if (entry.themeId === 'clothing_shop') {
              fill = (store.clothes + store.shoes) / 80;
            }
            if (fill >= 0) applyShelfFillVisual(handle, fill);
          } else {
            applyShelfFillVisual(handle, 0);
          }
        }

        // Diegetic cycle progress updates
        const ratio =
          def.cycleSeconds && def.cycleSeconds > 0
            ? entry.progress / def.cycleSeconds
            : 0;
        if (
          entry.themeId === 'farm' ||
          entry.themeId === 'wheat_farm' ||
          entry.themeId === 'cotton_farm' ||
          // Chain Step 4 re-read fix: the flax handle carries its crops
          // mesh (buildings.ts) precisely so this branch drives it —
          // the dispatch list simply never named the theme, so the one
          // farm whose work was invisible stayed static in live play.
          entry.themeId === 'flax_farm'
        ) {
          updateFarmCropGrowth(handle, ratio);
        } else if (handle.progressArcMesh) {
          updateProgressRing(handle, ratio);
        }

        // Unstaffed visual treatment
        const isStaffed = payload.staffedSlots.has(
          makeSlotKey(cube.id, entry.slot)
        );
        const unstaffed = def.workers > 0 && !isStaffed;
        // V3.61: badge = the shared alert derivation, nothing else.
        const badgeCount = alertCountBySlot.get(`${cube.id}:${entry.slot}`) ?? 0;
        applyUnstaffedVisual(handle, this.buildingLib, unstaffed, badgeCount);
      }
    }

    // Remove demolished buildings
    for (const [key, handle] of this.buildingsMap.entries()) {
      if (!activeKeys.has(key)) {
        this.buildingsGroup.remove(handle.root);
        disposeBuildingVisual(handle, this.buildingLib);
        this.buildingsMap.delete(key);
      }
    }

    // Cross-building ground decals: foundation+blob planes merge
    // into one draw per material, rebuilt only when the building
    // layout (keys + positions) actually changes.
    const signature = [...this.buildingsMap.entries()]
      .map(([key, h]) =>
        `${key}@${h.root.position.x.toFixed(2)},${h.root.position.y.toFixed(2)},${h.root.position.z.toFixed(2)}`)
      .sort()
      .join(';');
    if (signature !== this.groundDecalSignature) {
      this.groundDecalSignature = signature;
      mergeGroundDecals(this.buildingsGroup);
    }
    // V3.2718: gold arcs merge into one preallocated draw; the
    // signature carries each producer's bucket so a bucket change
    // rewrites the merged buffers in place (never a frozen arc).
    const arcSignature = [...this.buildingsMap.entries()]
      .filter(([, h]) => h.progressArcMesh)
      .map(([key, h]) =>
        `${key}@${h.root.position.x.toFixed(2)},${h.root.position.z.toFixed(2)}:${h.lastProgressBucket}`)
      .sort()
      .join(';');
    if (arcSignature !== this.progressArcSignature) {
      this.progressArcSignature = arcSignature;
      mergeProgressArcs(this.buildingsGroup);
    }
  }

  private spawnDustPuff(x: number, y: number, z: number, scaleMult: number): void {
    // Dynamic quality: ambient dust is an ornament — off at Low.
    if (!this.qualityParticles) return;
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2 + visualRandom() * 0.4;
      const speed = (1.6 + visualRandom() * 1.4) * scaleMult;
      const mat = new THREE.SpriteMaterial({
        map: this.dustTexture,
        color: 0xf4dfaf,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x, y, z);
      const baseScale = (1.4 + visualRandom() * 1.0) * scaleMult;
      sprite.scale.set(baseScale, baseScale, 1);
      sprite.renderOrder = 15;
      this.fxGroup.add(sprite);

      this.dustParticles.push({
        sprite,
        vx: Math.cos(angle) * speed,
        vy: 1.4 + visualRandom() * 1.2,
        vz: Math.sin(angle) * speed,
        age: 0,
        life: 0.48 + visualRandom() * 0.22,
        baseScale,
      });
    }
  }

  private updateSelectionRing(): void {
    const state = this.latestState;
    // Update bulk land-purchase highlight rings
    while (this.bulkSelectionGroup.children.length > 0) {
      this.bulkSelectionGroup.remove(this.bulkSelectionGroup.children[0]);
    }
    if (state && Array.isArray(state.bulkSelectedCubeIds) && state.bulkSelectedCubeIds.length > 0) {
      for (let i = 0; i < state.bulkSelectedCubeIds.length; i++) {
        const bCube = state.cubes[state.bulkSelectedCubeIds[i]];
        if (!bCube) continue;
        const bPos = cellToWorldCenter(bCube.row, bCube.col);
        const bY = Math.max(
          WATER_SURFACE_Y + 0.08,
          getTerrainHeightAt(bPos.x, bPos.z, this.seaCoords) + 0.16
        );
        const ring = new THREE.Mesh(
          this.selectionRingMesh.geometry,
          this.bulkSelectionMat
        );
        ring.position.set(bPos.x, bY, bPos.z);
        ring.renderOrder = 12;
        this.bulkSelectionGroup.add(ring);
      }
    }

    if (!state || state.selectedCubeId === null) {
      this.selectionRingMesh.visible = false;
      return;
    }

    const cube = state.cubes[state.selectedCubeId];
    if (!cube) {
      this.selectionRingMesh.visible = false;
      return;
    }

    const pos = cellToWorldCenter(cube.row, cube.col);
    const groundY = Math.max(
      WATER_SURFACE_Y + 0.08,
      getTerrainHeightAt(pos.x, pos.z, this.seaCoords) + 0.14
    );
    this.selectionRingMesh.position.set(pos.x, groundY, pos.z);
    this.selectionRingMesh.visible = true;
  }

  private placementContext(state: WorldSyncPayload): PlacementContext {
    return {
      cubes: state.cubes,
      level: state.level,
      embassyPlotCubeIds: (state.embassyPlots ?? []).map((plot) => plot.cubeId),
      shareCubeIds: new Set(state.estatePlotCubeIds ?? []),
      farmObjectiveDone: state.placementPairObjectives?.farmDone ?? false,
      seaObjectiveDone: state.placementPairObjectives?.seaDone ?? false,
    };
  }

  private emitPlacementHover(
    info: { cubeId: number; valid: boolean; messageAr: string } | null
  ): void {
    const sig = info ? `${info.cubeId}:${info.valid}:${info.messageAr}` : '';
    if (sig === this.lastPlacementHoverSig) return;
    this.lastPlacementHoverSig = sig;
    this.onPlacementHover?.(info);
  }

  /**
   * Valid-plot highlight (P0 2026-12-09): while placing, every plot
   * the ONE placement verdict accepts is ringed — green on owned
   * land, gold on buyable neutral land judged as already bought.
   * Recomputed only when the placement-relevant signature changes.
   */
  private updateValidPlacementHighlight(): void {
    const state = this.latestState;
    // V3.53: bridge placement preview — ring every cell where
    // the chosen kind lawfully builds (any terrain, V3.394).
    if (state?.activeBridgeKind) {
      const kind = state.activeBridgeKind;
      const sig = `bridge:${kind}:${JSON.stringify(state.bridges ?? [])}:`
        + `${(state.estatePlotCubeIds ?? []).join(',')}:`
        + state.cubes.map((c) => `${c.owner}:${c.themeId ?? ''}:${c.naturalFeature ?? ''}`).join('|');
      if (sig === this.lastValidPlotsSignature) return;
      this.lastValidPlotsSignature = sig;
      const matrix = new THREE.Matrix4();
      const posVec = new THREE.Vector3();
      const scaleVec = new THREE.Vector3(0.96, 0.96, 0.96);
      const green = new THREE.Color(0x2e9bff);
      let count = 0;
      for (const cell of validBridgeCells(
        state.cubes, state.bridges ?? [], kind,
        new Set(state.estatePlotCubeIds ?? []))) {
        if (count >= 288) break;
        const pos = cellToWorldCenter(cell.r, cell.c);
        posVec.set(pos.x, WATER_SURFACE_Y + 0.55, pos.z);
        matrix.compose(posVec, new THREE.Quaternion(), scaleVec);
        this.validPlotsMesh.setMatrixAt(count, matrix);
        this.validPlotsMesh.setColorAt(count, green);
        count += 1;
      }
      this.validPlotsMesh.count = count;
      this.validPlotsMesh.visible = count > 0;
      this.validPlotsMesh.instanceMatrix.needsUpdate = true;
      if (this.validPlotsMesh.instanceColor) {
        this.validPlotsMesh.instanceColor.needsUpdate = true;
      }
      return;
    }
    if (!state || !state.activeBuildTheme) {
      this.validPlotsMesh.visible = false;
      this.validPlotsMesh.count = 0;
      this.lastValidPlotsSignature = '';
      return;
    }
    const themeId = state.activeBuildTheme;
    const signature = [
      themeId,
      state.level,
      state.placementPairObjectives?.farmDone ? 1 : 0,
      state.placementPairObjectives?.seaDone ? 1 : 0,
      (state.embassyPlots ?? []).map((plot) => plot.cubeId).join(','),
      (state.estatePlotCubeIds ?? []).join(','),
      state.cubes
        .map(
          (c) =>
            `${c.owner}:${c.themeId ?? ''}:${c.secondThemeId ?? ''}:${c.privateOwnerId ?? ''}:${c.collateralLoanId ?? ''}`
        )
        .join('|'),
    ].join('#');
    if (signature === this.lastValidPlotsSignature) return;
    // V3.2480: signature saved only after a
    // successful compute below — a throw mid-way
    // must not poison the cache forever.
    const ctx = this.placementContext(state);
    const def = THEMES[themeId];
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const scaleVec = new THREE.Vector3();
    const posVec = new THREE.Vector3();
    // V3.1262 (owner): blue mark = build here on owned land,
    // yellow mark = buy this land and build on it.
    const green = new THREE.Color(0x2e9bff);
    const gold = new THREE.Color(0xffd23e);
    let count = 0;
    const place = (cube: Cube, slot: SlotIndex, color: THREE.Color) => {
      if (count >= 288) return;
      const pos =
        def.footprint === 'half'
          ? cellSlotToWorld(cube.row, cube.col, 'half', slot)
          : cellToWorldCenter(cube.row, cube.col);
      const y = Math.max(
        WATER_SURFACE_Y + 0.08,
        getTerrainHeightAt(pos.x, pos.z, this.seaCoords) + 0.18
      );
      const scale = def.footprint === 'half' ? 0.7 : 1.1;
      posVec.set(pos.x, y, pos.z);
      scaleVec.setScalar(scale);
      matrix.compose(posVec, quaternion, scaleVec);
      this.validPlotsMesh.setMatrixAt(count, matrix);
      this.validPlotsMesh.setColorAt(count, color);
      count += 1;
    };
    for (const { cube, targetSlot } of validPlacementPlots(ctx, themeId)) {
      place(cube, targetSlot, green);
    }
    for (const cube of state.cubes) {
      if (cube.owner === 'player') continue;
      if (!isPurchasableNeutralCube(state.cubes, cube)) continue;
      const verdict = evaluatePlacement(ctx, cube, themeId, {
        assumeOwned: true,
      });
      if (verdict.valid && verdict.targetSlot !== null) {
        place(cube, verdict.targetSlot, gold);
      }
    }
    this.validPlotsMesh.count = count;
    this.validPlotsMesh.visible = count > 0;
    this.validPlotsMesh.instanceMatrix.needsUpdate = true;
    if (this.validPlotsMesh.instanceColor) {
      this.validPlotsMesh.instanceColor.needsUpdate = true;
    }
    this.lastValidPlotsSignature = signature;
  }

  private updateHoverDecal(): void {
    // V3.2477: sync() re-runs this every frame, so a
    // decal hidden at drag start reappeared mid-pan
    // and stuck to the finger over sliding ground.
    if (this.dragMoved) {
      this.hoverDecalMesh.visible = false;
      return;
    }
    const state = this.latestState;
    if (!state || this.hoveredCubeId === null) {
      this.hoverDecalMesh.visible = false;
      this.emitPlacementHover(null);
      return;
    }

    const cube = state.cubes[this.hoveredCubeId];
    if (!cube) {
      this.hoverDecalMesh.visible = false;
      this.emitPlacementHover(null);
      return;
    }

    if (state.activeBridgeKind) {
      const verdict = bridgeAtCell(
        state.cubes, state.bridges ?? [], state.activeBridgeKind,
        cube.row, cube.col, new Set(state.estatePlotCubeIds ?? []));
      this.emitPlacementHover({
        cubeId: cube.id, valid: verdict.ok, messageAr: verdict.messageAr,
      });
      const pos = cellToWorldCenter(cube.row, cube.col);
      this.hoverDecalMesh.position.set(pos.x, WATER_SURFACE_Y + 0.5, pos.z);
      this.hoverDecalMesh.scale.setScalar(0.96);
      this.hoverDecalMat.color.setHex(!verdict.ok ? 0xe05848
        : (verdict.joinsBridgeIds?.length ?? 0) > 0 ? 0x2ee59d : 0xfff0b8);
      this.forbiddenSlashMesh.visible = false;
      this.hoverDecalMesh.visible = true;
      return;
    }
    if (state.activeBuildTheme) {
      // ONE placement verdict (placementValidity.ts): the ghost,
      // the valid-plot rings, the offer and execution all judge
      // identically — corridor, clearance, pair-trap, pledged and
      // embassy plots included. A plot that glows valid builds.
      const ctx = this.placementContext(state);
      const check = evaluatePlacement(ctx, cube, state.activeBuildTheme);
      const buyable =
        !check.valid &&
        cube.owner !== 'player' &&
        isPurchasableNeutralCube(state.cubes, cube) &&
        evaluatePlacement(ctx, cube, state.activeBuildTheme, {
          assumeOwned: true,
        }).valid;
      this.emitPlacementHover({
        cubeId: cube.id,
        valid: check.valid || buyable,
        messageAr: check.valid
          ? 'موضع صالح للبناء'
          : buyable
            ? 'أرض قابلة للشراء والبناء هنا'
            : forbiddenPlacementLabelAr(check.messageAr),
      });
      const def = THEMES[state.activeBuildTheme];
      const targetSlot: SlotIndex = check.targetSlot ?? 0;
      const pos =
        def.footprint === 'half' && check.valid
          ? cellSlotToWorld(cube.row, cube.col, 'half', targetSlot)
          : cellToWorldCenter(cube.row, cube.col);

      const scale = def.footprint === 'half' && check.valid ? 0.56 : 0.96;
      const groundY = Math.max(
        WATER_SURFACE_Y + 0.06,
        getTerrainHeightAt(pos.x, pos.z, this.seaCoords) + 0.16
      );
      this.hoverDecalMesh.position.set(pos.x, groundY, pos.z);
      this.hoverDecalMesh.scale.setScalar(scale);
      this.hoverDecalMat.color.setHex(
        check.valid ? 0x2e9bff : buyable ? 0xffd23e : 0xe05848
      );
      this.forbiddenSlashMesh.visible = !check.valid && !buyable;
      this.hoverDecalMesh.visible = true;
      return;
    }
    this.emitPlacementHover(null);

    // Subtle organic highlight when hovering a purchasable adjacent neutral land spot
    if (isPurchasableNeutralCube(state.cubes, cube)) {
      const pos = cellToWorldCenter(cube.row, cube.col);
      const groundY = getTerrainHeightAt(pos.x, pos.z, this.seaCoords) + 0.16;
      this.hoverDecalMesh.position.set(pos.x, groundY, pos.z);
      this.hoverDecalMesh.scale.setScalar(0.88);
      this.hoverDecalMat.color.setHex(0xf2cb68);
      this.forbiddenSlashMesh.visible = false;
      this.hoverDecalMesh.visible = true;
      return;
    }

    this.hoverDecalMesh.visible = false;
  }

  private updateSize(): void {
    const rect = this.container.getBoundingClientRect();
    const viewportWidth = Math.max(1, Math.floor(rect.width));
    const viewportHeight = Math.max(1, Math.floor(rect.height));
    // Dynamic quality: at T3 the drawing buffer shrinks to 0.75x and
    // the browser upscales the canvas (CSS stays 100%); the camera
    // aspect still uses the CSS size, so framing never changes.
    const nextSize: AppliedRendererSize = {
      viewportWidth,
      viewportHeight,
      bufferWidth: Math.max(
        1, Math.floor(viewportWidth * this.qualityViewportScale)),
      bufferHeight: Math.max(
        1, Math.floor(viewportHeight * this.qualityViewportScale)),
      pixelRatio: this.renderer.getPixelRatio(),
    };
    // V3.2697: identical viewport/buffer/DPR (first
    // ResizeObserver callback, first same-tier apply)
    // must not clear the buffer or synchronously
    // repaint the whole scene. First sizing has no
    // applied size and always runs; a real change
    // falls through to setSize + repaint below, and
    // context restore repaints explicitly itself.
    if (!rendererSizeApplicationNeeded(
      this.lastAppliedRendererSize, nextSize)) return;
    this.viewportWidth = viewportWidth;
    this.viewportHeight = viewportHeight;
    this.lastAppliedRendererSize = nextSize;
    this.renderer.setSize(
      nextSize.bufferWidth,
      nextSize.bufferHeight,
      false
    );
    // Orientation framing (2026-12-06): crossing the tall/wide line —
    // a device rotation — re-frames the DESIRED frustum to the new
    // orientation's composed value for the last framed territory;
    // the render loop's damper glides the live frustum there, so
    // rotation lands on a view designed for that orientation without
    // a reload (decision 134). Resizes inside one orientation class
    // never touch the player's zoom.
    const aspect = this.viewportWidth / this.viewportHeight;
    const wide = isWideAspect(aspect);
    if (this.wideAspect === null) {
      // First sizing: frameOwnedTerritory ran before the real
      // viewport was known (aspect 1×1 → tall rule). If the game
      // actually loads in a wide viewport, adopt the wide framing
      // immediately — no glide needed, nothing is on screen yet.
      if (wide) {
        const framed = framedFrustumHeight(this.framedSpan, aspect);
        this.desiredFrustumHeight = framed;
        this.currentFrustumHeight = framed;
      }
    } else if (wide !== this.wideAspect) {
      this.desiredFrustumHeight = framedFrustumHeight(this.framedSpan, aspect);
      // V3.2500: the advisor shift was composed for
      // the old orientation; recompose it for the new
      // aspect or he can land outside the rotated
      // frame. Only while the desired target is still
      // the framed target — a player pan/focus/follow
      // after framing is never yanked back.
      // Exact equality, no epsilon (team audit): any
      // player move changes desiredTarget bit-for-bit
      // and disarms this; an epsilon would re-open a
      // small yank.
      if (this.framedCenter && this.framedInclude &&
          this.framedTarget && this.followAgentId === null &&
          this.desiredTarget.x === this.framedTarget.x &&
          this.desiredTarget.z === this.framedTarget.z) {
        const shifted = targetIncludingPoint(
          this.framedCenter,
          this.framedInclude,
          this.desiredFrustumHeight,
          aspect
        );
        this.desiredTarget.set(shifted.x, 0, shifted.z);
        this.framedTarget = { x: shifted.x, z: shifted.z };
      }
    }
    this.wideAspect = wide;
    this.updateCameraProjection();
    // V3.192: setSize clears the drawing buffer. Under the entry
    // gate / heavy-window heartbeat the next scheduled frame can be
    // seconds away on a busy phone — that was the black kingdom.
    // Repaint synchronously after every real resize once the loop
    // has presented a frame.
    if (this.presentedFrames > 0 && !this.disposed) {
      try { this.renderer.render(this.scene, this.camera); } catch { this.tickErrorCount++; }
    }
  }

  private updateCameraProjection(): void {
    const aspect = this.viewportWidth / this.viewportHeight;
    const halfH = this.currentFrustumHeight / 2;
    const halfW = halfH * aspect;
    this.camera.left = -halfW;
    this.camera.right = halfW;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();
    this.updateBackdropVisibility();
  }

  // V3.2692/V3.2694 smoothness: the horizon backdrop
  // (full-screen 5-sample terrain, renderOrder -1)
  // and the sky dome (full-screen gradient shader,
  // renderOrder -10) both draw first with no depth
  // write; when the opaque detailed terrain already
  // covers every screen corner both are pure
  // overdraw no quality tier shed. Hide them only
  // then — zoomed-out, panned and visit views keep
  // both exactly as before, the scene background
  // clear colour stays underneath, and the shared
  // terrain material/world UV makes the horizon
  // boundary transition invisible.
  private updateBackdropVisibility(): void {
    const covered = terrainCoversViewport(
      this.currentTarget.x,
      this.currentTarget.z,
      this.currentFrustumHeight,
      this.viewportWidth / this.viewportHeight
    );
    this.horizonTerrainMesh.visible = !covered;
    this.skyDome.visible = !covered;
  }

  private updateCameraTransform(): void {
    this.camera.position
      .copy(this.currentTarget)
      .addScaledVector(CAM_DIR, CAM_DISTANCE);
    this.camera.lookAt(this.currentTarget);
    this.updateBackdropVisibility();
  }

  private setRayFromClient(clientX: number, clientY: number): boolean {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    return true;
  }

  private raycastCitizenAtClient(
    clientX: number,
    clientY: number
  ): TapTargetHit | null {
    if (!this.setRayFromClient(clientX, clientY)) return null;
    const hits = this.raycaster.intersectObjects(
      this.peopleAgents.group.children,
      true
    );
    for (let i = 0; i < hits.length; i++) {
      let obj: THREE.Object3D | null = hits[i].object;
      let agentId: number | null = null;
      let hidden = false;
      while (obj) {
        if (!obj.visible) {
          hidden = true;
          break;
        }
        if (agentId === null && typeof obj.userData.agentId === 'number') {
          agentId = obj.userData.agentId;
        }
        obj = obj.parent;
      }
      if (!hidden && agentId !== null) {
        return { kind: 'citizen', id: agentId, distance: hits[i].distance, exact: true };
      }
    }
    // V3.407: forgiving screen-space pick, same law as the alert
    // badge (V3.373). A person is small and moving — between
    // pointer-down and pointer-up he can step out of the exact
    // ray, and at zoom-out his body is a few pixels. A tap near
    // the visible body still opens his card instead of the land
    // under him (Instinct on V3.404: person tap opened «أرض
    // (12 ، 12)»). Only visible roots count.
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const points: CitizenScreenPoint[] = [];
    const v = new THREE.Vector3();
    for (const root of this.peopleAgents.group.children) {
      if (!root.visible) continue;
      const agentId = root.userData.agentId;
      if (typeof agentId !== 'number') continue;
      v.setFromMatrixPosition(root.matrixWorld);
      const distance = this.camera.position.distanceTo(v);
      v.y += 1.2;
      v.project(this.camera);
      if (v.z > 1) continue;
      points.push({
        agentId,
        x: rect.left + ((v.x + 1) / 2) * rect.width,
        y: rect.top + ((1 - v.y) / 2) * rect.height,
        distance,
      });
    }
    return pickCitizenAtScreenPoint(points, clientX, clientY);
  }

  /**
   * V3.374 (owner defect): a building tap used to resolve only
   * against the ground plane, so aiming at the upper part of a tall
   * building opened the plot BEHIND it. Raycast the building meshes
   * themselves and map the hit back to its plot. Foundation/shadow
   * discs and sprites are excluded: they spill past the plot and
   * would steal a neighbour's tap.
   */
  private raycastBuildingAtClient(
    clientX: number,
    clientY: number
  ): TapTargetHit | null {
    if (!this.setRayFromClient(clientX, clientY)) return null;
    const hits = this.raycaster.intersectObjects(
      this.buildingsGroup.children,
      true
    );
    for (let i = 0; i < hits.length; i++) {
      const hitObject = hits[i].object;
      if (
        !(hitObject instanceof THREE.Mesh) ||
        hitObject.name === 'groundFoundation' ||
        hitObject.name === 'groundBlobShadow' ||
        // V3.2705: merged decals/tracks carry no cubeId; the
        // tap falls through to the arc/body/cell of the same
        // plot instead of resolving to a merged mesh.
        hitObject.name === 'groundProgressTrack' ||
        hitObject.name === 'mergedGroundDecal' ||
        hitObject.name === 'mergedProgressArc'
      ) {
        continue;
      }
      let obj: THREE.Object3D | null = hitObject;
      let cubeId: number | null = null;
      let hidden = false;
      while (obj) {
        if (!obj.visible) {
          hidden = true;
          break;
        }
        if (cubeId === null && typeof obj.userData.cubeId === 'number') {
          cubeId = obj.userData.cubeId;
        }
        obj = obj.parent;
      }
      if (!hidden && cubeId !== null) {
        return { kind: 'building', id: cubeId, distance: hits[i].distance };
      }
    }
    return null;
  }

  private raycastPurchasableTagAtClient(
    clientX: number,
    clientY: number
  ): number | null {
    if (this.purchasableSprites.length === 0) return null;
    if (!this.setRayFromClient(clientX, clientY)) return null;
    const sprites = this.purchasableSprites.map((item) => item.sprite);
    const hits = this.raycaster.intersectObjects(sprites, false);
    if (hits.length > 0 && typeof hits[0].object.userData.cubeId === 'number') {
      return hits[0].object.userData.cubeId;
    }
    return null;
  }

  /** V3.56: pressing a yellow "!" opens that cube's alert card. */
  private raycastAlertBadgeAtClient(
    clientX: number,
    clientY: number
  ): number | null {
    const sprites: THREE.Sprite[] = [];
    for (const handle of this.buildingsMap.values()) {
      for (const sprite of handle.alertBadgeSprites ?? []) sprites.push(sprite);
    }
    for (const item of this.alertBadgeSprites) sprites.push(item.sprite);
    if (sprites.length === 0) return null;
    if (!this.setRayFromClient(clientX, clientY)) return null;
    const hits = this.raycaster.intersectObjects(sprites, false);
    if (hits.length > 0 && typeof hits[0].object.userData.cubeId === 'number') {
      return hits[0].object.userData.cubeId;
    }
    // V3.373: forgiving tap — the mark bobs and its quad is small
    // on a phone; a tap near the mark the player aimed at still
    // opens its card instead of falling to the ground beneath.
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const points: { cubeId: number; x: number; y: number }[] = [];
    const v = new THREE.Vector3();
    for (const sprite of sprites) {
      if (typeof sprite.userData.cubeId !== 'number') continue;
      v.setFromMatrixPosition(sprite.matrixWorld).project(this.camera);
      if (v.z > 1) continue;
      points.push({
        cubeId: sprite.userData.cubeId,
        x: rect.left + ((v.x + 1) / 2) * rect.width,
        y: rect.top + ((1 - v.y) / 2) * rect.height,
      });
    }
    return pickAlertBadgeAtScreenPoint(points, clientX, clientY);
  }

  private raycastCellAtClient(clientX: number, clientY: number): number | null {
    if (!this.setRayFromClient(clientX, clientY)) return null;
    const hit = this.raycaster.ray.intersectPlane(
      this.groundPlane,
      this.scratchHit
    );
    if (!hit) return null;
    const cell = worldToCell(hit.x, hit.z);
    return cell ? cell.id : null;
  }

  private panByScreenDelta(dxPx: number, dyPx: number): void {
    if (this.viewportHeight <= 0) return;
    // Screen->world conversion lives in placementCamera (pure, tested);
    // this keeps the single source of truth for the measured numbers.
    const d = panWorldDelta(
      dxPx,
      dyPx,
      this.currentFrustumHeight,
      this.viewportHeight
    );
    this.desiredTarget.x = THREE.MathUtils.clamp(
      this.desiredTarget.x + d.dx,
      -PAN_LIMIT,
      PAN_LIMIT
    );
    this.desiredTarget.z = THREE.MathUtils.clamp(
      this.desiredTarget.z + d.dz,
      -PAN_LIMIT,
      PAN_LIMIT
    );
  }

  /**
   * V3.291 (Instinct build-mode defect): refresh the placement
   * verdict at the pointer NOW. Hover used to update only on
   * pointermove, so a single click/tap (no move, and touch has no
   * hover at all) showed nothing, while a drag over the same point
   * named the refusal. Pointer down/up now emit the identical
   * verdict the drag hover shows, before any placement dispatch.
   */
  private refreshPlacementHoverAtClient(clientX: number, clientY: number): void {
    this.hoveredCubeId = this.raycastCellAtClient(clientX, clientY);
    this.updateHoverDecal();
  }

  private handlePointerDown = (e: PointerEvent) => {
    const canvas = this.renderer.domElement;
    canvas.setPointerCapture(e.pointerId);
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    // A new gesture replaces any flick inertia in flight.
    this.panVelocityX = 0;
    this.panVelocityY = 0;
    this.lastPanMoveTimeMs = 0;
    this.lastPointerClientX = e.clientX;
    this.lastPointerClientY = e.clientY;
    this.pointerOnCanvas = true;

    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      this.pinchStartDist = Math.hypot(
        pts[0].x - pts[1].x,
        pts[0].y - pts[1].y
      );
      this.pinchStartFrustum = this.desiredFrustumHeight;
      this.isDragging = false;
      this.dragMoved = true;
      return;
    }

    this.isDragging = true;
    this.dragMoved = false;
    this.dragButton = e.button;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.refreshPlacementHoverAtClient(e.clientX, e.clientY);
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    // Last known pointer position, drag or hover — edge auto-pan and the
    // live ghost re-raycast read this while the world slides underneath.
    this.lastPointerClientX = e.clientX;
    this.lastPointerClientY = e.clientY;
    this.pointerOnCanvas = true;

    // Two-finger pinch zoom
    if (this.activePointers.size === 2) {
      const pts = Array.from(this.activePointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.pinchStartDist > 10 && dist > 10) {
        const ratio = this.pinchStartDist / dist;
        const before = this.desiredFrustumHeight;
        this.desiredFrustumHeight = THREE.MathUtils.clamp(
          this.pinchStartFrustum * ratio,
          minFrustumForAspect(this.viewportWidth / this.viewportHeight),
          MAX_FRUSTUM_HEIGHT
        );
        if (this.desiredFrustumHeight !== before)
          this.onUserCameraMove?.();
      }
      return;
    }

    if (this.isDragging) {
      const totalDist = Math.hypot(
        e.clientX - this.dragStartX,
        e.clientY - this.dragStartY
      );
      // Placement-camera freedom (owner live defect 21:01): a drag on
      // empty ground ALWAYS pans — placing or not, left button, middle,
      // right, or touch. The old left-button gate swallowed every
      // left/touch drag while a build theme was active, so the screen
      // went stiff exactly when the player most needed to look around;
      // it also left dragMoved false, so releasing the drag was misread
      // as a tap and placed the building at the drag's end. The 6px
      // threshold is kept, so a genuine tap still places.
      if (dragPans(totalDist)) {
        this.dragMoved = true;
        // V3.2475 owner defect: hover decal stuck to
        // the finger while the world slid under it —
        // hide it while drag-panning; marks stay
        // fixed on their plots.
        this.hoverDecalMesh.visible = false;
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        const nowMs = performance.now();
        if (this.lastPanMoveTimeMs > 0) {
          const dtMs = nowMs - this.lastPanMoveTimeMs;
          this.panVelocityX = smoothPanVelocity(
            this.panVelocityX,
            dx,
            dtMs
          );
          this.panVelocityY = smoothPanVelocity(
            this.panVelocityY,
            dy,
            dtMs
          );
        }
        this.lastPanMoveTimeMs = nowMs;
        this.panByScreenDelta(dx, dy);
        if (dx !== 0 || dy !== 0) this.onUserCameraMove?.();
      }
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    }

    // Throttled hover raycast (max 25Hz); V3.2475:
    // never during a drag-pan (decal would re-stick
    // to the finger over sliding ground).
    const now = performance.now();
    if (!this.dragMoved && now - this.lastHoverRaycastTime >= 40) {
      this.lastHoverRaycastTime = now;
      const cellId = this.raycastCellAtClient(e.clientX, e.clientY);
      if (cellId !== this.hoveredCubeId) {
        this.hoveredCubeId = cellId;
        this.updateHoverDecal();
      }
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    const canvas = this.renderer.domElement;
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    this.activePointers.delete(e.pointerId);

    const wasClick = this.isDragging && !this.dragMoved && this.dragButton === 0;
    // A tap carries no flick: a leftover velocity would drift the camera
    // after a placement. A real drag keeps its smoothed velocity — the
    // per-frame inertia in stepSimulation spends it, then stops itself.
    if (!this.dragMoved) {
      this.panVelocityX = 0;
      this.panVelocityY = 0;
    }
    this.isDragging = false;

    // Pinch ended with one finger still down: that finger now drags the
    // camera (placing or not), instead of staying dead until re-press.
    // dragMoved starts true: this finger was already down through a
    // pinch, so lifting it without moving must NOT count as a tap
    // (a pinch-zoom-then-lift must never place a building by accident).
    if (this.activePointers.size === 1) {
      const remaining = Array.from(this.activePointers.values())[0];
      this.isDragging = true;
      this.dragMoved = true;
      this.dragButton = 0;
      this.dragStartX = remaining.x;
      this.dragStartY = remaining.y;
      this.lastPointerX = remaining.x;
      this.lastPointerY = remaining.y;
      this.lastPanMoveTimeMs = 0;
    }

    // Touch has no hover: once the finger lifts, the pointer is gone, so
    // edge auto-pan must stop (a mouse keeps hovering and may keep it).
    if (e.pointerType === 'touch') {
      this.pointerOnCanvas = false;
      // V3.2475: touch has no hover — no stale decal
      // left on the last cell after the finger lifts
      // (a placement tap below re-raycasts its own).
      this.hoveredCubeId = null;
      this.hoverDecalMesh.visible = false;
    }

    if (wasClick) {
      // V3.1262 (owner: building heavy, places don't accept): with a
      // build tool armed the tap goes straight to the plot — no
      // alert/citizen/tag raycasts stealing it or costing frames.
      if (this.latestState?.activeBuildTheme || this.latestState?.activeBridgeKind) {
        this.refreshPlacementHoverAtClient(e.clientX, e.clientY);
        const armedCellId = this.raycastCellAtClient(e.clientX, e.clientY);
        this.onCubeClick(armedCellId ?? -1);
        return;
      }
      // V3.291: a single click/tap names the same placement verdict
      // a drag hover would — never silent.
      this.refreshPlacementHoverAtClient(e.clientX, e.clientY);
      // V3.373 (Instinct on V3.371): the «!» mark is checked FIRST,
      // armed tool or not — it is a floating mark the player aimed
      // at, not the ground beneath. An armed tool used to skip this
      // check so the tap fell to the plot (placement), and a citizen
      // in front could steal it. Opening the alert disarms the tool
      // in App; it never places on the plot beneath.
      const alertCubeId = this.raycastAlertBadgeAtClient(e.clientX, e.clientY);
      if (alertCubeId !== null) {
        // V3.194 (احمد): tapping "!" takes the player to the
        // intended area — camera flies to that building and its
        // card opens with the contextual solution boxes.
        this.focusOnCube(alertCubeId);
        (this.onAlertBadgeClick ?? this.onCubeClick)(alertCubeId);
        return;
      }

      // V3.374 (owner defect): the tap opens the visible thing aimed
      // at. Person and building meshes are both raycast and the
      // NEARER hit wins — a person in front of a building no longer
      // steals its tap from behind, and aiming at a tall building
      // no longer opens the plot hidden behind it. With a build
      // tool armed, the building's own plot is the placement target
      // for the same reason. Ground is only the fallback.
      const buildingHit = this.raycastBuildingAtClient(e.clientX, e.clientY);
      // V3.407: the citizen check runs armed tool or not. The tool
      // stays in hand after building (owner law), so skipping the
      // person while armed made the next person tap open the land
      // under him (Instinct on V3.404). Same law as the alert
      // badge: the visible thing aimed at wins, opening his card
      // disarms the tool in App, and an armed tap that truly aims
      // at a building still targets that building's plot.
      if (this.onCitizenClick) {
        const citizenHit = this.raycastCitizenAtClient(e.clientX, e.clientY);
        const target = pickNearestTapTarget(citizenHit, buildingHit);
        if (target?.kind === 'citizen') {
          this.onCitizenClick(target.id);
          return;
        }
        if (target?.kind === 'building') {
          this.onCubeClick(target.id);
          return;
        }
      } else if (buildingHit !== null) {
        this.onCubeClick(buildingHit.id);
        return;
      }

      const tagCubeId = this.raycastPurchasableTagAtClient(e.clientX, e.clientY);
      if (tagCubeId !== null) {
        this.onCubeClick(tagCubeId);
        return;
      }

      const cellId = this.raycastCellAtClient(e.clientX, e.clientY);
      if (cellId !== null) {
        this.onCubeClick(cellId);
      } else if (this.latestState?.activeBuildTheme) {
        // V3.368: a placement tap that hits no plot is still an
        // attempt — report it (cubeId -1) so the player hears why
        // nothing was built instead of silence (Instinct: house on
        // (12,11), no acceptance, no refusal, no change).
        this.onCubeClick(-1);
      }
    }
  };

  private handlePointerLeave = () => {
    this.hoveredCubeId = null;
    this.hoverDecalMesh.visible = false;
    // The pointer left the canvas: edge auto-pan must stop with it.
    this.pointerOnCanvas = false;
  };

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY > 0 ? 1.1 : 0.91;
    this.zoomBy(zoomFactor);
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (
      [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
      ].includes(e.code)
    ) {
      this.pressedKeys.add(e.code);
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.pressedKeys.delete(e.code);
  };

  private handleWindowBlur = () => {
    this.pressedKeys.clear();
    this.isDragging = false;
    this.activePointers.clear();
    this.panVelocityX = 0;
    this.panVelocityY = 0;
    this.pointerOnCanvas = false;
  };

  private handleContextRestored = () => {
    // V3.192: context back — resize + repaint now, never leave the
    // restored (blank) canvas waiting for the heartbeat.
    if (this.disposed) return;
    this.updateSize();
    try { this.renderer.render(this.scene, this.camera); } catch { this.tickErrorCount++; }
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    // Context gone: pending queries can never resolve — release
    // them and stop GPU timing instead of leaking handles or
    // recording results from a dead context.
    this.releaseGpuQueries();
    this.gpuTimerExt = null;
    this.gpuTimerBroken = true;
  };

  private bindEvents(): void {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('pointercancel', this.handlePointerUp);
    canvas.addEventListener('pointerleave', this.handlePointerLeave);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    canvas.addEventListener('contextmenu', this.handleContextMenu);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
  }

  private unbindEvents(): void {
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('pointermove', this.handlePointerMove);
    canvas.removeEventListener('pointerup', this.handlePointerUp);
    canvas.removeEventListener('pointercancel', this.handlePointerUp);
    canvas.removeEventListener('pointerleave', this.handlePointerLeave);
    canvas.removeEventListener('wheel', this.handleWheel);
    canvas.removeEventListener('contextmenu', this.handleContextMenu);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
  }

  private stepSimulation(dt: number): void {
    this.elapsedTime += dt;
    // Dynamic quality: frame counter for the sky-cycle throttle (T2+).
    this.qualityFrameCount += 1;

    // Element 2.1: Update living people agents on delta time.
    // Weak tiers update movement every 2nd/3rd frame with the full
    // accumulated dt, preserving speed and visibility while cutting
    // CPU work; camera/rendering still run every frame.
    // Animation must match the rendered frame rate at every tier:
    // throttling people to every 3rd/4th frame made motion look weak
    // even when the FPS counter read 32.
    // V3.49/V3.501: neighbour AND own people step in tick from
    // their own wall clocks — not here, never double-stepped,
    // never slowed by the capped sim dt.
    // V5 Prompt 7: carried goods walk their street routes in real time
    this.transportVisuals.update();

    // Element 2.3: Smooth camera follow target for followed citizen
    if (this.followAgentId !== null) {
      if (
        this.peopleAgents.getAgentPosition(
          this.followAgentId,
          this.scratchFollowPos
        )
      ) {
        this.desiredTarget.set(
          THREE.MathUtils.clamp(this.scratchFollowPos.x, -PAN_LIMIT, PAN_LIMIT),
          0,
          THREE.MathUtils.clamp(this.scratchFollowPos.z, -PAN_LIMIT, PAN_LIMIT)
        );
      } else {
        this.followAgentId = null;
      }
    }

    // Keyboard WASD / Arrow camera pan
    if (this.pressedKeys.size > 0) {
      const panSpeed = this.currentFrustumHeight * 0.72 * dt;
      if (this.pressedKeys.has('KeyW') || this.pressedKeys.has('ArrowUp')) {
        this.desiredTarget.addScaledVector(CAM_FORWARD, panSpeed);
      }
      if (this.pressedKeys.has('KeyS') || this.pressedKeys.has('ArrowDown')) {
        this.desiredTarget.addScaledVector(CAM_FORWARD, -panSpeed);
      }
      if (this.pressedKeys.has('KeyD') || this.pressedKeys.has('ArrowRight')) {
        this.desiredTarget.addScaledVector(CAM_RIGHT, panSpeed);
      }
      if (this.pressedKeys.has('KeyA') || this.pressedKeys.has('ArrowLeft')) {
        this.desiredTarget.addScaledVector(CAM_RIGHT, -panSpeed);
      }
      this.desiredTarget.x = THREE.MathUtils.clamp(
        this.desiredTarget.x,
        -PAN_LIMIT,
        PAN_LIMIT
      );
      this.desiredTarget.z = THREE.MathUtils.clamp(
        this.desiredTarget.z,
        -PAN_LIMIT,
        PAN_LIMIT
      );
      if (['KeyW', 'KeyS', 'KeyD', 'KeyA', 'ArrowUp',
        'ArrowDown', 'ArrowRight', 'ArrowLeft']
        .some((k) => this.pressedKeys.has(k)))
        this.onUserCameraMove?.();
    }

    // Placement-camera freedom (owner live defect 21:01): flick inertia
    // and edge auto-pan, applied to the damped target BEFORE damping so
    // both ride the same silky exponential smoothing as a drag.
    let cameraSliding = false;
    // Inertia never fights a citizen-follow: the follow target owns the
    // camera while it is active, so a leftover flick is dropped, not
    // applied for a frame and overwritten the next.
    if (this.followAgentId !== null) {
      this.panVelocityX = 0;
      this.panVelocityY = 0;
    } else if (this.panVelocityX !== 0 || this.panVelocityY !== 0) {
      this.panByScreenDelta(
        this.panVelocityX * dt,
        this.panVelocityY * dt
      );
      this.panVelocityX = decayPanVelocity(this.panVelocityX, dt);
      this.panVelocityY = decayPanVelocity(this.panVelocityY, dt);
      cameraSliding = true;
    }
    const placing = this.latestState?.activeBuildTheme != null;
    if (
      placing &&
      this.pointerOnCanvas &&
      this.activePointers.size !== 2 &&
      this.followAgentId === null
    ) {
      const edge = edgePanScreenDeltaPerSec(
        this.lastPointerClientX,
        this.lastPointerClientY,
        this.viewportWidth,
        this.viewportHeight,
        true
      );
      if (edge.dx !== 0 || edge.dy !== 0) {
        this.panByScreenDelta(edge.dx * dt, edge.dy * dt);
        cameraSliding = true;
      }
    }
    // While the world slides under a still pointer (edge-pan or inertia),
    // the ghost's cell changes without any pointer move — re-raycast it
    // every frame so its position and validity tint stay live.
    if (placing && cameraSliding) {
      const cellId = this.raycastCellAtClient(
        this.lastPointerClientX,
        this.lastPointerClientY
      );
      if (cellId !== this.hoveredCubeId) {
        this.hoveredCubeId = cellId;
        this.updateHoverDecal();
      }
    }

    // Exponential damping for silky pan & zoom
    const dampLambda = this.isSoftwareGl ? 24 : 11;
    this.currentTarget.x = THREE.MathUtils.damp(
      this.currentTarget.x,
      this.desiredTarget.x,
      dampLambda,
      dt
    );
    this.currentTarget.z = THREE.MathUtils.damp(
      this.currentTarget.z,
      this.desiredTarget.z,
      dampLambda,
      dt
    );

    const prevFrustum = this.currentFrustumHeight;
    this.currentFrustumHeight = THREE.MathUtils.damp(
      this.currentFrustumHeight,
      this.desiredFrustumHeight,
      dampLambda,
      dt
    );
    if (Math.abs(this.currentFrustumHeight - prevFrustum) > 0.001) {
      this.updateCameraProjection();
    }
    this.updateCameraTransform();

    // V5 Prompt 1 Element 2: Smooth continuous sky/sun/moon update between 1s ticks
    const dayLen = CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY;
    const rawDiff =
      (this.targetClockSeconds - this.renderedClockSeconds + dayLen) % dayLen;
    if (rawDiff > 0 && rawDiff < 12) {
      this.renderedClockSeconds =
        (this.renderedClockSeconds + Math.min(rawDiff, dt * CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK)) %
        dayLen;
    } else {
      this.renderedClockSeconds = this.targetClockSeconds;
    }
    // Dynamic quality: the sky moves slowly, so at T2+ the cycle is
    // applied every 4th frame. The clock itself still advances every
    // frame, and peopleAgents.setClockSeconds stays unthrottled.
    if (this.qualityFrameCount % this.qualitySkyThrottleFrames === 0) {
      this.applySkyCycle(this.renderedClockSeconds);
    }
    this.peopleAgents.setClockSeconds(this.renderedClockSeconds);
    this.updateWeather();

    // Water shimmer texture scroll + soft foam pulse
    this.waterTexture.offset.x = (this.elapsedTime * 0.018) % 1;
    this.waterTexture.offset.y = (this.elapsedTime * 0.012) % 1;
    this.foamMaterial.opacity = 0.22 + Math.sin(this.elapsedTime * 1.9) * 0.06;

    // Subtle rising sparkles over sea bodies (dynamic quality: off at Low)
    if (this.qualityParticles) {
      for (let i = 0; i < this.seaSparkles.length; i++) {
        const sp = this.seaSparkles[i];
        const cycle = ((this.elapsedTime * sp.speed + sp.phase) % 2.4) / 2.4;
        sp.sprite.position.set(
          sp.baseX + Math.sin(this.elapsedTime + sp.phase) * 0.45,
          WATER_SURFACE_Y + 0.15 + cycle * 1.65,
          sp.baseZ + Math.cos(this.elapsedTime + sp.phase) * 0.45
        );
        const alpha = Math.sin(cycle * Math.PI) * 0.65;
        sp.sprite.material.opacity = alpha;
        const sc = 0.55 + Math.sin(cycle * Math.PI) * 0.6;
        sp.sprite.scale.set(sc, sc, 1);
      }
    }

    // Building animations: rise bounce (350ms), unstaffed badge bob, wandering pasture livestock
    for (const handle of this.buildingsMap.values()) {
      if (handle.riseAge < 1) {
        handle.riseAge = Math.min(1, handle.riseAge + dt / 0.35);
        const t = handle.riseAge;
        // Smooth ease-out-back overshoot bounce
        const c1 = 1.55;
        const c3 = c1 + 1;
        const sy =
          t >= 1
            ? 1
            : 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
        handle.bodyGroup.scale.set(1, Math.max(0.01, sy), 1);
      }

      for (const sprite of handle.alertBadgeSprites ?? []) {
        sprite.position.y =
          4.9 + Math.sin(this.elapsedTime * 3.4 + handle.cubeId) * 0.35;
        // V3.406: screen-constant badge size at any zoom.
        const badgeScale = alertBadgeScaleForFrustum(this.currentFrustumHeight);
        sprite.scale.set(badgeScale, badgeScale, 1);
      }

      if (handle.animals.length > 0) {
        for (let i = 0; i < handle.animals.length; i++) {
          const a = handle.animals[i];
          if (a.pauseTimer > 0) {
            a.pauseTimer -= dt;
            // V3.2657: settle to the ground to graze — walking
            // holds y at 0.28..0.34 (bob) above the 0.24 rest
            // height, and this branch used to continue without
            // touching the mesh, freezing the animal hovering
            // for the whole 1.2..3.6s pause. Ease back to rest,
            // frame time capped like turnToward (V3.2645).
            a.mesh.position.y += (0.24 - a.mesh.position.y) * Math.min(1, Math.min(dt, 0.1) * 6);
            continue;
          }
          const dx = a.targetX - a.x;
          const dz = a.targetZ - a.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.25) {
            a.pauseTimer = 1.2 + visualRandom() * 2.4;
            a.targetX = (visualRandom() - 0.5) * 5.2;
            a.targetZ = (visualRandom() - 0.5) * 5.2;
          } else {
            const step = Math.min(dist, a.speed * dt);
            a.x += (dx / dist) * step;
            a.z += (dz / dist) * step;
            // V3.2668: rise into the walk bob from rest
            // height instead of popping up in one frame
            // (see pastureAnimalWalkY).
            a.mesh.position.set(a.x, pastureAnimalWalkY(
              a.mesh.position.y, this.elapsedTime, i, dt), a.z);
            // V3.2646: turn like a living creature — the
            // heading was assigned directly, so a fresh
            // target after a graze pause (or the first leg
            // from spawn heading 0) snapped the animal up
            // to ~180deg in one frame while citizens turn
            // at a bounded rate.
            a.mesh.rotation.y = turnToward(
              a.mesh.rotation.y, Math.atan2(-dz, dx), dt);
          }
        }
      }

      // Round-1 LEGENDARY FX: waving cloth (vertex wave, top edge pinned),
      // night-glow windows (emissive follows the lamp-glow curve) and the
      // animated god-ray crown (golden-hour driven, slowly rotating).
      // Dynamic quality: cloth vertex writes and god-ray updates are
      // skipped at Low (the cloth freezes at its last pose and resumes
      // from base positions when re-enabled; the beams are hidden once
      // in applyQualityTier and their visibility is recomputed here
      // every frame when re-enabled). Night-glow stays at all tiers.
      if (this.qualityClothWaves && handle.clothWaves.length > 0) {
        for (let w = 0; w < handle.clothWaves.length; w++) {
          const wave = handle.clothWaves[w];
          const posAttr = wave.mesh.geometry.attributes
            .position as THREE.BufferAttribute;
          const base = wave.basePositions;
          const t = this.elapsedTime * 3.1 + wave.phase;
          for (let v = 0; v < posAttr.count; v++) {
            const bx = base[v * 3];
            const by = base[v * 3 + 1];
            const hang = Math.min(1, -by / 1.6);
            if (hang <= 0) continue;
            const sway =
              Math.sin(t + hang * 4.2 + bx * 1.6) * 0.15 * hang +
              Math.sin(t * 1.7 + hang * 7.0) * 0.05 * hang;
            posAttr.setZ(v, sway);
            posAttr.setX(v, bx + Math.sin(t * 0.9 + hang * 3.0) * 0.03 * hang);
          }
          posAttr.needsUpdate = true;
        }
      }

      // Signal tower (2026-12-09): red beacon blinks every second —
      // on one whole second, off the next (signalBlinkOn law).
      if (handle.signalLightMaterial) {
        handle.signalLightMaterial.emissiveIntensity = signalBlinkOn(
          this.elapsedTime
        )
          ? 2.2
          : 0.05;
      }

      if (handle.nightGlowMaterials.length > 0) {
        const glowIntensity = 0.3 + this.currentLampGlow * 1.7;
        for (let m = 0; m < handle.nightGlowMaterials.length; m++) {
          handle.nightGlowMaterials[m].emissiveIntensity = glowIntensity;
        }
      }

      if (this.qualityGodRays && handle.lightRayFx) {
        const fx = handle.lightRayFx;
        fx.beamsGroup.rotation.y = this.elapsedTime * 0.25;
        const pulse = 0.82 + Math.sin(this.elapsedTime * 2.3) * 0.18;
        const beamOpacity = this.currentGoldenFactor * 0.5 * pulse;
        for (let m = 0; m < fx.beamMaterials.length; m++) {
          fx.beamMaterials[m].opacity = beamOpacity;
        }
        fx.beamsGroup.visible = beamOpacity > 0.01;
        fx.glowMaterial.opacity =
          this.currentGoldenFactor * 0.55 * pulse + this.currentLampGlow * 0.3;
      }
    }

    // V3.1076 hoisted: purchasable-tag badge scale once per frame,
    // not once per building per badge (was B*A ops/frame).
    for (const item of this.alertBadgeSprites) {
      const badgeScale = alertBadgeScaleForFrustum(this.currentFrustumHeight);
      item.sprite.scale.set(badgeScale, badgeScale, 1);
    }

    // Dust puff particles (dynamic quality: off at Low)
    if (this.qualityParticles) {
      for (let i = this.dustParticles.length - 1; i >= 0; i--) {
        const p = this.dustParticles[i];
        p.age += dt;
        if (p.age >= p.life) {
          this.fxGroup.remove(p.sprite);
          p.sprite.material.dispose();
          this.dustParticles.splice(i, 1);
          continue;
        }
        const progress = p.age / p.life;
        p.sprite.position.x += p.vx * dt;
        p.sprite.position.y += p.vy * dt * (1 - progress * 0.5);
        p.sprite.position.z += p.vz * dt;
        const sc = p.baseScale * (1 + progress * 0.9);
        p.sprite.scale.set(sc, sc, 1);
        p.sprite.material.opacity = (1 - progress) * 0.72;
      }
    }

    // Element 3.1: Gentle shimmer pulse + subtle float on purchasable land markers
    if (this.purchasableSprites.length > 0) {
      this.purchasableShimmerMat.opacity =
        0.22 + Math.sin(this.elapsedTime * 2.4) * 0.08;
      for (let i = 0; i < this.purchasableSprites.length; i++) {
        const item = this.purchasableSprites[i];
        item.sprite.position.y =
          item.baseY + Math.sin(this.elapsedTime * 2.1 + item.phase) * 0.16;
      }
    }

    for (const item of this.alertBadgeSprites) {
      item.sprite.position.y =
        item.baseY + Math.sin(this.elapsedTime * 3.4 + item.phase) * 0.3;
    }

    // Element 5.2: Subtle breeze flutter on built private-business golden pennants
    // (dynamic quality: sway off at Low; the pennants themselves stay)
    if (this.qualityPennantSway && this.privatePennants.length > 0) {
      for (let i = 0; i < this.privatePennants.length; i++) {
        const item = this.privatePennants[i];
        item.sprite.position.y =
          item.baseY + Math.sin(this.elapsedTime * 2.6 + item.phase) * 0.12;
      }
    }

    // Prompt 5 B4: Subtle breeze flutter on bank silver pennants
    if (this.qualityPennantSway && this.bankPennants.length > 0) {
      for (let i = 0; i < this.bankPennants.length; i++) {
        const item = this.bankPennants[i];
        item.sprite.position.y =
          item.baseY + Math.sin(this.elapsedTime * 2.6 + item.phase) * 0.12;
      }
    }

    // Prompt 7 Element 2: Province center flagpole breeze wave & 2s join color transition
    for (let i = 0; i < this.provinceFlags.length; i++) {
      const f = this.provinceFlags[i];
      if (this.qualityPennantSway) {
        f.pennantMesh.rotation.y = Math.sin(this.elapsedTime * 2.8 + f.phase) * 0.22;
      }
      if (f.startColor && f.colorLerpAge < 2.0) {
        f.colorLerpAge = Math.min(2.0, f.colorLerpAge + dt);
        const t = f.colorLerpAge / 2.0;
        f.pennantMat.color.copy(f.startColor).lerp(f.targetColor, t);
      }
    }

    // Mega-audit Tier 1 (V7): the decree pennant stirs in the wind.
    if (this.qualityPennantSway && this.decreeBannerPennant) {
      this.decreeBannerPennant.rotation.y =
        Math.sin(this.elapsedTime * 1.8) * 0.18;
    }

    // Prompt 7 Element 2: House banner gentle sway & 2s join color transition
    for (let i = 0; i < this.houseBanners.length; i++) {
      const b = this.houseBanners[i];
      if (this.qualityPennantSway) {
        b.mesh.rotation.z = Math.sin(this.elapsedTime * 2.2 + b.phase) * 0.08;
      }
      if (b.startColor && b.colorLerpAge < 2.0) {
        b.colorLerpAge = Math.min(2.0, b.colorLerpAge + dt);
        const t = b.colorLerpAge / 2.0;
        b.mat.color.copy(b.startColor).lerp(b.targetColor, t);
      }
    }

    // Prompt 7 Element 2: Newly formed province roads draw smoothly from palace to center over 2.0s
    for (const road of this.activeProvinceRoads.values()) {
      if (road.drawAge < road.drawDuration) {
        road.drawAge = Math.min(road.drawDuration, road.drawAge + dt);
        const t = road.drawAge / road.drawDuration;
        const count = Math.floor((road.totalIndices / 6) * t) * 6;
        road.mesh.geometry.setDrawRange(0, Math.min(road.totalIndices, count));
      }
    }

    // Prompt 7 Element 2: Dissolved/defected roads & lowered flags fade out over 2.0s
    for (let i = this.fadingObjects.length - 1; i >= 0; i--) {
      const item = this.fadingObjects[i];
      item.age += dt;
      if (item.age >= item.duration) {
        this.fadingFxGroup.remove(item.root);
        this.disposeObjectTree(item.root);
        this.fadingObjects.splice(i, 1);
        continue;
      }
      const alpha = Math.max(0, 1 - item.age / item.duration);
      for (let m = 0; m < item.materials.length; m++) {
        item.materials[m].opacity = alpha * 0.88;
      }
      if (item.lowerY) {
        item.root.position.y = item.startY - (item.age / item.duration) * 1.6;
      }
    }

    // Prompt 7 Element 4: 3s province center highlight pulse
    if (this.provinceHighlightTimer > 0) {
      this.provinceHighlightTimer = Math.max(0, this.provinceHighlightTimer - dt);
      const pulse = 1 + Math.sin(this.elapsedTime * 5.2) * 0.14;
      this.provinceHighlightRingMesh.scale.set(pulse, 1, pulse);
      this.provinceHighlightRingMat.opacity =
        Math.min(1, this.provinceHighlightTimer / 0.6) * 0.9;
      if (this.provinceHighlightTimer <= 0) {
        this.provinceHighlightRingMesh.visible = false;
        this.provinceHighlightCubeId = null;
      }
    }

    // Prompt 7 Element 3: Subtle campfire flicker at Arrival Camp
    if (this.campFlameMesh) {
      const flick = 0.88 + Math.sin(this.elapsedTime * 11.5) * 0.14 + Math.cos(this.elapsedTime * 17.3) * 0.08;
      this.campFlameMesh.scale.set(0.92 + (flick - 0.88) * 0.5, flick, 0.92 + (flick - 0.88) * 0.5);
      if (this.campGlowLight) {
        this.campGlowLight.intensity = 1.9 + flick * 0.55;
      }
    }

    // Gentle pulse on organic hover decal and selection ground ring
    if (this.hoverDecalMesh.visible) {
      this.hoverDecalMat.opacity = 0.28 + Math.sin(this.elapsedTime * 4.2) * 0.08;
    }
    if (this.selectionRingMesh.visible) {
      const pulse = 1 + Math.sin(this.elapsedTime * 3.2) * 0.035;
      this.selectionRingMesh.scale.set(pulse, 1, pulse);
    }
  }

  // FPS cap fix: never fence-wait between frames. Serializing
  // sim+submit behind full software rasterization capped FPS at
  // 1/raster-time (~4). rAF alone paces presentation; the browser
  // pipelines rasterization behind the next frame's sim/submit.

  /** Called by WorldCanvas when a heavy window opens/closes over the
   *  world. Resuming resets the frame clock so the covered interval
   *  never arrives as one giant simulation step. */
  private clearPendingFrameWork(): void {
    this.pendingSimMs = 0;
    this.pendingRenderMs = 0;
  }

  /** V3.2731: renderer context beside every pacing snapshot.
   *  Read at publish time (2Hz / suspension edge), never per
   *  frame; diagnostic only, no quality or light behaviour. */
  private captureFrameContext(atMs: number): void {
    this.framePacing.setFrameContext({
      bufferWidth: this.renderer.domElement.width,
      bufferHeight: this.renderer.domElement.height,
      pixelRatio: this.renderer.getPixelRatio(),
      qualityTier: this.qualityTier,
      visiblePointLights:
        this.streetLamps.getVisiblePointLightCount() +
        (this.campGlowLight?.visible &&
          this.campGlowLight.intensity > 0 ? 1 : 0),
      programCount: this.renderer.info.programs?.length ?? -1,
      capturedAtMs: atMs,
    });
  }

  private publishPacingStats(atMs: number, publishedAtMs = atMs): void {
    this.captureFrameContext(atMs);
    publishFramePacingStats(this.framePacing.stats(atMs), publishedAtMs);
  }

  public setRenderSuspended(suspended: boolean): void {
    if (this.renderSuspended === suspended) return;
    this.renderSuspended = suspended;
    this.clearPendingFrameWork();
    this.lastFrameStampMs = 0;
    this.framePacing.setRuntimeState(this.renderSuspended, this.isSoftwareGl);
    if (!suspended) { const r = performance.now(); this.lastTickNowMs = r; this.lastNeighbourStepAtMs = r; this.lastPeopleStepAtMs = r; this.lastFrameStampMs = 0; }
    // Publish the suspension/resume state immediately: the FPS
    // readout must switch to «معلّق بسبب نافذة» (and back) at
    // once, not at the next heartbeat publish.
    const publishAt = performance.now();
    this.publishPacingStats(publishAt);
  }

  // V3.501: own citizens walk in wall-clock real time, chunked
  // 0.1s, cap 2s — at tick top before the render gate, and on
  // the 250ms heartbeat. Replaces V3.496 overlay-only stepping:
  // normal low-FPS rendering also starved prayer walks.
  private stepPeopleAt(nowMs: number): void {
    const rawDt = Math.max(0, (nowMs - this.lastPeopleStepAtMs) / 1000);
    this.lastPeopleStepAtMs = nowMs;
    for (const dt of planPeopleSteps(rawDt)) {
      try { this.peopleAgents.update(dt); } catch { this.tickErrorCount++; break; }
    }
  }

  private tick = (rafTimestampMs?: number) => {
    if (this.disposed) return;

    const now = performance.now();
    const frameStampMs =
      typeof rafTimestampMs === 'number' && rafTimestampMs > 0
        ? rafTimestampMs
        : now;
    const willRender =
      shouldRenderFrame(this.renderSuspended, now, this.lastRenderAtMs);
    if (willRender) {
      // Capture the ended interval's work BEFORE any
      // current-tick work runs (V3.2690). First frame /
      // resume / transition has no baseline: capture is
      // discarded and this stamp becomes the baseline.
      const capturedSimMs = this.pendingSimMs;
      const capturedRenderMs = this.pendingRenderMs;
      this.clearPendingFrameWork();
      const frameMs =
        this.lastFrameStampMs > 0
          ? frameStampMs - this.lastFrameStampMs : 0;
      if (frameMs > 0) {
        this.framePacing.record(
          frameMs, capturedSimMs, capturedRenderMs,
          this.lastDrawCalls, frameStampMs,
          { triangles: this.lastTriangles,
            shadowFrame: this.lastShadowFrame,
            timeOfDaySeconds: this.lastTimeOfDaySeconds,
            skyPhase: this.lastSkyPhase }
        );
      }
      this.lastFrameStampMs = frameStampMs;
      this.lastRenderAtMs = now;
    } else {
      this.clearPendingFrameWork();
    }
    // V3.49: neighbour people first, BEFORE the gate below can
    // return — their clock must survive skipped callbacks.
    // Their CPU belongs to the interval starting at this
    // stamp; under suspension it is discarded, not saved
    // up to poison the return frame.
    const peopleStart = performance.now();
    try { this.stepNeighbourPeopleAt(now); }
    catch { this.tickErrorCount++; }
    try { this.stepPeopleAt(now); }
    catch { this.tickErrorCount++; }
    if (willRender)
      this.pendingSimMs += performance.now() - peopleStart;
    if (!willRender) {
      // Covered by a heavy window: keep the loop alive cheaply and
      // draw only on the heartbeat (renderThrottle.ts). No baseline:
      // the covered interval must not pollute frame-time stats.
      // V3.496 prayer root cause: this early return froze citizen
      // agents while App game-time kept running — anyone reading the
      // advisor/offices/bourse during a prayer session watched the
      // deadline pass with completed=0 (Instinct live, 16 selected).
      // Rendering stays throttled; people keep walking in real time.
      this.lastFrameStampMs = 0;
      this.lastTickNowMs = now;
      // V3.58: chunked rebuilds keep progressing under a heavy
      // window too — one bounded slice, never a freeze.
      try { this.secondaryWork.runSlice(); } catch { this.tickErrorCount++; }
      this.frameId = requestAnimationFrame(this.tick);
      return;
    }
    // V3.48: one exception in sim/render must NEVER kill the RAF
    // loop — a dead loop froze the visit scene (people statues)
    // while App game-time kept advancing. Count it in diag, keep
    // presenting; neighbour people step first in stepSimulation.
    try {
    const rawDt = (now - this.lastTickNowMs) / 1000;
    this.lastTickNowMs = now;
    // V3.47: neighbour people step by wall clock (see
    // neighbourPeopleStepDt) — sim dt below stays capped.
    this.lastRawDtSec = rawDt;

    const simStart = performance.now();
    let simFailed = false;
    try {
      for (const dt of planSimulationSteps(rawDt)) this.stepSimulation(dt);
    } catch (err) {
      simFailed = true;
      throw err;
    } finally {
      // V3.2693: a failed sim submits no frame, so its
      // work must not pair with the next interval as
      // unattributed/GPU time. Clear and re-baseline.
      if (simFailed) {
        this.clearPendingFrameWork();
        this.lastFrameStampMs = 0;
      } else {
        this.pendingSimMs += performance.now() - simStart;
      }
    }
    // V3.2696: assign needsUpdate every frame so a
    // stale true never survives castShadow turning
    // off, then classify from the actual property
    // after assignment — not a recomputation.
    // Measurement only; cadence law untouched.
    this.renderer.shadowMap.needsUpdate =
      this.sunLight.castShadow &&
      this.qualityFrameCount %
        this.qualityShadowUpdateEveryFrames === 0;
    const shadowFrameThisFrame =
      this.renderer.shadowMap.enabled &&
      this.sunLight.castShadow &&
      this.renderer.shadowMap.needsUpdate === true;
    const gpuQuery = this.beginGpuTimer(shadowFrameThisFrame);
    this.diagOnBeforeRenderThisFrame = 0;
    // Render span is renderer.render() alone (V3.2690):
    // shadow-flag, GPU-timer and diagnostics work stay
    // unattributed instead of inflating renderMs.
    const renderStart = performance.now();
    let renderMs = 0;
    let renderFailed = false;
    this.sceneDrawAttribution.beginFrame();
    this.sceneDrawAttributionArmed = true;
    try {
      this.renderer.render(this.scene, this.camera);
      // V3.2696: the query carries its own frame's
      // draws/triangles/clock/phase, read from the
      // render that just ran inside the query span.
      if (gpuQuery) {
        gpuQuery.frame = {
          drawCalls: this.renderer.info.render.calls,
          triangles: this.renderer.info.render.triangles,
          timeOfDaySeconds: this.renderedClockSeconds,
          skyPhase: this.diagSky.phase,
        };
      }
    } catch (err) {
      renderFailed = true;
      throw err;
    } finally {
      renderMs = performance.now() - renderStart;
      // V3.2693: settle the begun GPU query even when
      // render throws — TIME_ELAPSED left active makes
      // the next beginQuery a WebGL error. Success
      // ends+queues; failure ends+discards so partial
      // failed-render GPU time is never evidence.
      // Failed work never accumulates; pending clears
      // and the next stamp is a fresh baseline.
      this.sceneDrawAttributionArmed = false;
      if (renderFailed) this.discardGpuTimer(gpuQuery);
      else this.endGpuTimer(gpuQuery);
      if (renderFailed) {
        this.clearPendingFrameWork();
        this.lastFrameStampMs = 0;
      }
      if (!renderFailed) this.pendingRenderMs += renderMs;
    }
    this.presentedFrames++;
    this.lastDrawCalls = this.renderer.info.render.calls;
    this.lastTriangles = this.renderer.info.render.triangles;
    // Outside the render span: validate group sums
    // against this same frame's renderer.info totals.
    this.framePacing.recordSceneDrawGroups(
      this.sceneDrawAttribution.finishFrame(
        this.lastDrawCalls, this.lastTriangles),
      shadowFrameThisFrame);
    this.lastShadowFrame = shadowFrameThisFrame;
    this.lastTimeOfDaySeconds = this.renderedClockSeconds;
    this.lastSkyPhase = this.diagSky.phase;
    if (this.diagWindowStartMs === 0) this.diagWindowStartMs = now;
    this.diagOnBeforeRenderWindow += this.diagOnBeforeRenderThisFrame;
    if (now - this.diagWindowStartMs >= 1000) {
      this.diagPerSecond = Math.round(
        (this.diagOnBeforeRenderWindow * 1000) /
          (now - this.diagWindowStartMs)
      );
      this.diagOnBeforeRenderWindow = 0;
      this.diagWindowStartMs = now;
    }
    // Diagnostics traverse is neither render submission
    // nor simulation: outside both spans.
    this.publishDiagnostics(now);
    this.pollGpuTimers();
    if (this.pendingTransitionApplyMs !== null) {
      this.framePacing.recordQualityTransition(
        this.pendingTransitionApplyMs, renderMs
      );
      this.pendingTransitionApplyMs = null;
    }
    // The sample for the interval ending at this stamp
    // was recorded at tick top from captured pending
    // work; current work accumulates for the next one.
    // Stats publish at 2Hz below.
    if (this.pacingPublishRetryAt !== null) {
      const retryAt = this.pacingPublishRetryAt;
      if (this.secondaryWork.enqueue('diagnostics:frame-pacing', () => {
        this.publishPacingStats(retryAt, performance.now());
      })) this.pacingPublishRetryAt = null;
    }
    if (now - this.lastPacingPublishAt >= 500) {
      this.lastPacingPublishAt = now;
      const publishAt = frameStampMs;
      const accepted = this.secondaryWork.enqueue('diagnostics:frame-pacing', () => {
        this.publishPacingStats(publishAt);
      });
      if (!accepted) {
        // Queue full: caller keeps ownership and retries next
        // frame — backpressure honoured, publish not dropped.
        this.pacingPublishRejections += 1;
        this.pacingPublishRetryAt = publishAt;
      }
    }
    this.secondaryWork.runSlice();
    } catch (err) {
      this.tickErrorCount++;
      if (this.tickErrorCount <= 3) console.warn('[noor] tick error (loop kept alive)', err);
    } finally {
      if (!this.disposed) this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private gpuTimer(): { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null {
    if (this.gpuTimerBroken) return null;
    if (!this.gpuTimerExt) {
      try {
        const gl = this.renderer.getContext();
        if (!(gl instanceof WebGL2RenderingContext)) { this.gpuTimerBroken = true; return null; }
        this.gpuTimerExt = gl.getExtension('EXT_disjoint_timer_query_webgl2');
        if (!this.gpuTimerExt) this.gpuTimerBroken = true;
      } catch { this.gpuTimerBroken = true; }
    }
    return this.gpuTimerExt;
  }

  private beginGpuTimer(shadowFrame: boolean): {
    query: WebGLQuery; generation: number; startedAtMs: number;
    shadowFrame: boolean;
    frame?: {
      drawCalls: number; triangles: number;
      timeOfDaySeconds: number; skyPhase: string;
    };
  } | null {
    const ext = this.gpuTimer();
    if (!ext || this.gpuQueries.length >= 8) return null;
    let q: WebGLQuery | null = null;
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      q = gl.createQuery();
      if (!q) return null;
      const pending = {
        query: q,
        generation: this.framePacing.evidenceGeneration,
        startedAtMs: performance.now(),
        shadowFrame,
      };
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
      return pending;
    } catch {
      this.gpuTimerBroken = true;
      if (q) {
        try {
          (this.renderer.getContext() as WebGL2RenderingContext)
            .deleteQuery(q);
        } catch { /* context already gone */ }
      }
      return null;
    }
  }

  private endGpuTimer(pending: {
    query: WebGLQuery; generation: number; startedAtMs: number;
    shadowFrame: boolean;
    frame?: {
      drawCalls: number; triangles: number;
      timeOfDaySeconds: number; skyPhase: string;
    };
  } | null): void {
    if (!pending) return;
    const ext = this.gpuTimerExt;
    if (!ext) { this.deleteGpuQuery(pending.query); return; }
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      this.gpuQueries.push(pending);
    } catch {
      this.gpuTimerBroken = true;
      this.deleteGpuQuery(pending.query);
    }
  }

  /** Failed render: end the active query, then delete
   *  it without queueing — never valid GPU evidence. */
  private discardGpuTimer(pending: {
    query: WebGLQuery; generation: number; startedAtMs: number;
    shadowFrame: boolean;
    frame?: {
      drawCalls: number; triangles: number;
      timeOfDaySeconds: number; skyPhase: string;
    };
  } | null): void {
    if (!pending) return;
    const ext = this.gpuTimerExt;
    if (ext) {
      try {
        const gl = this.renderer.getContext() as WebGL2RenderingContext;
        gl.endQuery(ext.TIME_ELAPSED_EXT);
      } catch {
        this.gpuTimerBroken = true;
      }
    }
    this.deleteGpuQuery(pending.query);
  }

  private deleteGpuQuery(q: WebGLQuery): void {
    try {
      (this.renderer.getContext() as WebGL2RenderingContext)
        .deleteQuery(q);
    } catch { /* context already gone: handle dies with it */ }
  }

  /** Release every pending query (dispose / context loss). */
  private releaseGpuQueries(): void {
    for (const pending of this.gpuQueries) {
      this.deleteGpuQuery(pending.query);
    }
    this.gpuQueries = [];
  }

  private pollGpuTimers(): void {
    const ext = this.gpuTimerExt;
    if (!ext || this.gpuQueries.length === 0) return;
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      while (this.gpuQueries.length > 0) {
        const pending = this.gpuQueries[0];
        if (!gl.getQueryParameter(pending.query, gl.QUERY_RESULT_AVAILABLE)) break;
        this.gpuQueries.shift();
        const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT);
        if (!disjoint) {
          const ns = gl.getQueryParameter(pending.query, gl.QUERY_RESULT) as number;
          // Generation + start stamp from begin: pre-reset results
          // are rejected inside the recorder.
          this.framePacing.recordGpu(ns / 1e6, {
            generation: pending.generation,
            startedAtMs: pending.startedAtMs,
            atMs: performance.now(),
            shadowFrame: pending.shadowFrame,
            frame: pending.frame,
          });
        }
        gl.deleteQuery(pending.query);
      }
    } catch {
      this.gpuTimerBroken = true;
      this.releaseGpuQueries();
    }
  }

  private startLoop(): void {
    // Long-task evidence for the triple-agreement lag gate: main-
    // thread blocks >50ms, counted beside frame time. Guarded —
    // unsupported browsers simply report zero.
    try {
      if (typeof PerformanceObserver !== 'undefined') {
        this.longTaskObserver = new PerformanceObserver((list) => {
          for (const e of list.getEntries()) {
            this.framePacing.recordLongTask(e.duration);
          }
        });
        this.longTaskObserver.observe({ entryTypes: ['longtask'] });
      }
    } catch { this.longTaskObserver = null; }
    this.lastTickNowMs = performance.now();
    this.lastFrameStampMs = 0;
    this.lastNeighbourStepAtMs = performance.now();
    this.lastPeopleStepAtMs = performance.now();
    // V3.50: 250ms neighbour heartbeat, independent of RAF.
    // V3.501: own people ride the same heartbeat.
    if (this.neighbourHeartbeat === null) {
      this.neighbourHeartbeat = setInterval(() => {
        if (this.disposed) return;
        const peopleStart = performance.now();
        try { this.stepNeighbourPeopleAt(performance.now()); this.stepPeopleAt(performance.now()); }
        catch { this.tickErrorCount++; }
        if (!this.renderSuspended)
          this.pendingSimMs += performance.now() - peopleStart;
      }, 250);
    }
    this.tick();
  }

  public dispose(): void {
    this.disposed = true;
    if (this.neighbourHeartbeat !== null) {
      clearInterval(this.neighbourHeartbeat);
      this.neighbourHeartbeat = null;
    }
    this.releaseGpuQueries();
    this.longTaskObserver?.disconnect();
    this.longTaskObserver = null;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.unbindEvents();

    this.clearEmbassyPlots();
    if (this.decreeBannerGroup) {
      this.scene.remove(this.decreeBannerGroup);
      this.disposeObjectTree(this.decreeBannerGroup);
      this.decreeBannerGroup = null;
      this.decreeBannerPennant = null;
    }
    for (const handle of this.buildingsMap.values()) {
      disposeBuildingVisual(handle, this.buildingLib);
    }
    this.buildingsMap.clear();
    this.scene.remove(this.weatherFx.group);
    this.weatherFx.dispose();
    this.buildingLib.dispose();
    this.wilderness.dispose();
    this.streetLamps.dispose();
    this.peopleAgents.dispose();
    this.transportVisuals.dispose();
    this.cemeteryVisuals.dispose();

    for (const item of this.purchasableSprites) {
      item.sprite.material.dispose();
    }
    this.purchasableSprites = [];
    for (const item of this.privatePennants) {
      item.sprite.material.dispose();
    }
    this.privatePennants = [];
    for (const item of this.bankPennants) {
      item.sprite.material.dispose();
    }
    this.bankPennants = [];
    this.priceTagCache.forEach((tex) => tex.dispose());
    this.priceTagCache.clear();
    this.purchasableShimmerGeo.dispose();
    this.purchasableShimmerMat.dispose();

    for (const p of this.dustParticles) {
      p.sprite.material.dispose();
    }
    this.dustParticles.length = 0;

    for (const sp of this.seaSparkles) {
      sp.sprite.material.dispose();
    }
    this.seaSparkles = [];

    this.terrainGeometry.dispose();
    this.horizonTerrainGeometry.dispose();
    this.horizonTerrainMaterial.dispose();
    this.terrainMaterial.dispose();
    this.ownedTerrainMaterial.dispose();
    this.waterMaterial.dispose();
    this.foamMaterial.dispose();
    this.hoverDecalMesh.geometry.dispose();
    this.hoverDecalMat.dispose();
    this.selectionRingMesh.geometry.dispose();
    this.selectionRingMat.dispose();
    this.bulkSelectionMat.dispose();
    this.provinceHighlightRingMesh.geometry.dispose();
    this.provinceHighlightRingMat.dispose();

    while (this.provinceDressGroup.children.length > 0) {
      const ch = this.provinceDressGroup.children[0];
      this.provinceDressGroup.remove(ch);
      this.disposeObjectTree(ch);
    }
    while (this.provinceRoadsGroup.children.length > 0) {
      const ch = this.provinceRoadsGroup.children[0];
      this.provinceRoadsGroup.remove(ch);
      this.disposeObjectTree(ch);
    }
    while (this.fadingFxGroup.children.length > 0) {
      const ch = this.fadingFxGroup.children[0];
      this.fadingFxGroup.remove(ch);
      this.disposeObjectTree(ch);
    }
    while (this.campGroup.children.length > 0) {
      const ch = this.campGroup.children[0];
      this.campGroup.remove(ch);
      this.disposeObjectTree(ch);
    }
    this.provinceFlags = [];
    this.houseBanners = [];
    this.activeProvinceRoads.clear();
    this.fadingObjects = [];

    this.starField.geometry.dispose();
    this.starFieldMat.dispose();
    this.moonTexture.dispose();
    this.moonSpriteMat.dispose();

    this.brickTexture.dispose();
    this.naturalGroundTexture.dispose();
    this.terrainPatternsTexture.dispose();
    this.sandBumpTexture.dispose();
    this.waterTexture.dispose();
    this.skyTexture.dispose();
    this.skyDome.geometry.dispose();
    this.skyDomeMat.dispose();
    this.awningTexture.dispose();
    this.dustTexture.dispose();
    this.unstaffedTexture.dispose();
    this.footprintTexture.dispose();
    this.blobShadowTexture.dispose();
    this.privatePennantTexture.dispose();
    this.bankPennantTexture.dispose();
    this.envTexture?.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
