import * as THREE from 'three';
import {
  mergeVertexColored,
  freezeStaticMatrices,
  disposeMergedGeometries,
} from './mergeStatic';
import { visualRandom, CHILD_GARDEN_PLAY_CHANCE } from './visualRng';
import { turnToward, gaitBlendStep } from './gaitMotion';
import {
  citizenModel, clipForCitizen, type CitizenRig,
  AUTHORED_WALK_SPEED, WALK_CLIP_SECONDS,
} from './citizenModel';
import { actionPose, actionForRole, runFactorForSpeed } from './actionPose';
import type { CitizenInfo, CitizenRoleId } from '../components/CitizenCard';
import {
  CAMP_CAPACITY,
  CAMP_CITIZEN_CARD_TEXT_AR,
  campExitShelterTarget,
  computeCampToHouseWalk,
} from '../game/arrivalCamp';
import { ageYears } from '../game/citizens';
import type { Bridge } from '../game/bridges';
import { CLOCK_CONSTANTS } from '../game/clock';
import { MAX_VISIBLE_CITIZEN_FIGURES, THEMES } from '../game/constants';
import {
  computeCitizenMood,
  DRIVE_FACTOR_ORDER,
  explainCitizenDrive,
  moodBandAr,
  type CitizenDriveFactor,
} from '../game/decisions';
import {
  placeOfNeeds,
  type Place,
} from '../game/localModel/townPlaces';
import {
  getIllnessWorldBehaviour,
  type IllnessWorldMode,
} from '../game/health';
import { FEMALE_NAMES, MALE_NAMES } from '../game/names';
import { generateTraits } from '../game/personality';
import {
  getCitizenRenderWardrobe,
  wardrobeRenderKey,
} from '../game/wardrobe';
import { findPalaceCube, makeSlotKey } from '../game/production';
import type { CitizenAppearance } from '../game/kingdomShape';
import {
  CITIZEN_HAIR_COLORS,
  CITIZEN_SKIN_TONES,
  ELDER_HAIR_COLOR,
  citizenLook,
  displayRoleForIdentity,
  identityKey,
  professionForTheme,
  visualIdentityForCitizen,
  type CitizenLook,
  type CitizenProfession,
  type CitizenVisualIdentity,
} from '../game/citizenLook';
import { isTownsfolkCandidate, workingCitizenIds } from '../game/workerCounts';
import { standingShelterCube } from '../game/houses';
import {
  formatWorkplaceNameAr,
  isOwnWorkplace,
} from '../game/workplaceNaming';
import {
  getCitizenShift,
  getSchedulePhase,
  type SchedulePhase,
  type ScheduleStateView,
} from '../game/schedules';
import type {
  ActivePrayerSession,
  ArrivalCamp,
  Citizen,
  Cube,
  EstateRecord,
  GameState,
  SlotIndex,
  ThemeId,
} from '../game/types';
import {
  type AnchorPoint,
  type BuildingAnchors,
  type FootprintRect,
  getBuildingAnchors,
  getBuildingFootprintRect,
  isPointInRect,
  isPointInsideAnyBuildingFootprint,
  isPointOverWater,
  WALKABLE_FIELD_THEMES,
} from './anchors';
import {
  bridgeAdmission,
  bridgeDeckAtPoint,
  bridgesToRetire,
  buildStreetGrid,
  computeStreetPath,
  computeVisionSteer,
  CONVERSATION_SPEAKING_DISTANCE,
  isCellWalkable,
  isCorridorPinchPoint,
  isPointOnBridgeDeck,
  isPointOverWaterForGrid,
  isSegmentClear,
  pointInFootprintBucket,
  offsetStreetWaypoints,
  PERSONAL_SPACE_RADIUS,
  type StreetGrid,
  type VisionBody,
} from './streetPathing';
import {
  cellToWorldCenter,
  getTerrainHeightAt,
  WATER_SURFACE_Y,
  worldToCell,
} from './worldMath';

export type { CitizenInfo, CitizenRoleId };

const MAX_VISIBLE_AGENTS = MAX_VISIBLE_CITIZEN_FIGURES;

/** V3.2524: staffed workers filled every visible slot before
 * familyCycle ran, so at 36 bound seats every child age<14
 * vanished from the world. Reserve up to 2 slots for real
 * available children; never reserve the whole target. */
/** V3.2525/V3.2527: crowded escape may roam 5.2u, but a
 * WORKING mill stays within 1.0u of the work-spot anchor
 * (shift check cancels beyond 1.8u) — inside the workplace
 * or right beside it, never an empty cube away. */
export function millAnchorCap(
  state: string, crowdedEscape: boolean, action?: string,
  themeId?: string,
): number {
  // V3.2554/V3.2556: doorstep station workers tend
  // the frontage itself — serve/tend, knead (oven),
  // hammer (anvil), dig (mine face): 0.45u from the
  // personal spot, never wandering around the shop
  // or kneading/hammering/digging in air away from
  // the station (Instinct trader drift 20.7px).
  // V3.2563: carpenter saw is a bench station; the
  // woodcutter's saw in the forest stays field work.
  if (state === 'WORKING' &&
      (action === 'serve' || action === 'tend' ||
       action === 'knead' || action === 'hammer' ||
       action === 'dig' ||
       (action === 'saw' && themeId === 'carpenter')))
    return 0.45;
  return state === 'WORKING' ? 1.0 : crowdedEscape ? 5.2 : 3.4;
}
/** V3.2554/V3.2556: mill step radii match the cap. */
/** V3.3009 farm statue remeasure: dense farm frontage rejected
 * every mill target at 1.15 clearance (statue 16.4%, moving
 * 48.6%); accept 0.95 — still body-width lawful, separation
 * holds personal space after arrival. */
/** Owner 16:48: citizens stuck in a movement loop, not
 *  actually going anywhere — milling bounced A->B->A.
 *  A new mill point must break the loop: never within
 *  1.0u of the previous mill point. */
export function millTargetBreaksLoop(
  prev: { x: number; z: number } | null, cx: number, cz: number,
): boolean {
  return !prev || Math.hypot(cx - prev.x, cz - prev.z) >= 3.8; // owner 16:48 deeper9: wider anti-loop radius, real travel not bounce
}
export function millAcceptClearance(crowdedEscape: boolean, nearest: number): number {
  // V3.3050 farm remeasure after mill step: moving 52.4%,
  // statue 17.5%. Dense frontage still rejects every target
  // at 0.95 clearance; 0.8 is body-width lawful and the
  // separation pass keeps personal space after arrival.
  return crowdedEscape ? Math.max(1.05, nearest + 0.35) : 0.8;
}
export function millRadii(
  state: string, crowdedEscape: boolean, action?: string,
  themeId?: string,
): number[] {
  if (state === 'WORKING' &&
      (action === 'serve' || action === 'tend' ||
       action === 'knead' || action === 'hammer' ||
       action === 'dig' ||
       (action === 'saw' && themeId === 'carpenter')))
    return [0.2, 0.35, 0.45];
  if (state === 'WORKING') return [0.45, 0.7, 0.95];
  // V3.3000 farm statue: tight frontage rejected every 1.6u+
  // target (footprint/clearance), freezing non-working dwellers.
  // Local 0.9/1.3 steps first — still past the 0.6 statue band.
  // V3.3042 farm remeasure after camp dwell: moving 49.9%,
  // statue 17.6% (was 47.2/19.0). Tight frontage still
  // rejects every 1.3u+ mill target, so offer the lawful
  // 0.9u local step the V3.3000 comment promised.
  return crowdedEscape
    ? [0.9, 1.3, 1.9, 2.6, 3.4, 4.3] : [0.9, 1.3, 1.9, 2.6, 3.4];
}
/** V3.2623: hand tool on the procedural fallback body.
 * Tend/hammer/saw crews wear a borrowed profession for
 * seat and uniform (kiln miner, weaver shopkeeper,
 * orchard farmer), but the old role-only tool switch put
 * a pickaxe/ledger/hoe in their hands while they tend,
 * hammer or saw — the visible work contradicted the
 * real action (owner law 2026-12-23). With a known work
 * theme the tool follows actionForRole; unknown theme
 * (visitor/camp/advisor) keeps the legacy role tool. */
export type FallbackTool =
  | 'hoe' | 'pickaxe' | 'tray' | 'ledger'
  | 'scroll' | 'lantern' | 'log' | 'none';
export function fallbackToolFor(
  role: string, themeId?: string,
): FallbackTool {
  const action = themeId ? actionForRole(role, themeId) : null;
  switch (role) {
    case 'farmer':
      return !action || action === 'hoe' ? 'hoe' : 'none';
    case 'miner':
      return !action || action === 'dig' ? 'pickaxe' : 'none';
    case 'shopkeeper':
      return !action || action === 'serve' ? 'ledger' : 'none';
    case 'baker': return 'tray';
    case 'manager': return 'scroll';
    case 'police': return 'lantern';
    case 'woodcutter': return 'log';
    default: return 'none';
  }
}

/** V3.2541: crowding-separation offset cap. A WORKING body
 * stands inside his workplace or right beside it (owner law,
 * Stronghold): his logical mill wander is already capped at
 * 1.0u, but the visual separation fan-out had no WORKING
 * exception, so a standing worker in a crowd earned 2.3u and
 * rendered far from his work spot. WORKING caps at 0.55u in
 * every crowd/motion case; everyone else keeps the proven
 * fan-out (standing crowd 2.3, moving crowd 1.45, else 1.0). */
export function separationCap(
  state: string | null, moving: boolean, neighbours: number,
): number {
  if (state === 'WORKING') return 0.55;
  return moving
    ? neighbours >= 4 ? 1.45 : 1.0
    : neighbours >= 2 ? 2.3 : 1.0;
}
/** Clamp a separation offset candidate to the cap, preserving
 * direction. Applied to EVERY candidate (including the held
 * current offset) so a stale offset above the cap decays at
 * the rate cap instead of parking the body away from its
 * lawful point forever. */
export function clampSeparationOffset(
  x: number, z: number, cap: number,
): [number, number] {
  const len = Math.hypot(x, z);
  if (len <= cap || len < 1e-9) return [x, z];
  return [(x / len) * cap, (z / len) * cap];
}

/** V3.2614: frontage-station crews inside the field-entry
 * set. coal_mine and the V3.2610 industry/grove five are
 * WALKABLE_FIELD_THEMES (their plot is protected land),
 * but their work spots are stations OUTSIDE the
 * footprint on the door line — mine face / kiln front —
 * exactly like iron_mine and workshop. The field-rotation
 * branch incremented their workSpotIdx every 3.2-5.6s
 * with no claim condition, so a full crew walked onto
 * each other's claimed spots and shared them while the
 * timers were out of phase, undoing the V3.2613 claim
 * law. Station crews tend their own claimed spot with
 * station mill (0.45u cap); only true field themes,
 * whose spots lie inside the plot they tend, rotate.
 * The field-entry set itself is unchanged. */
const FRONTAGE_STATION_THEMES: ReadonlySet<ThemeId> =
  new Set<ThemeId>([
    'coal_mine',
    'brick_kiln',
    'glass_furnace',
    'steel_furnace',
    'rubber_grove',
    'gear_workshop',
  ]);

export function rotatesBetweenWorkSpots(
  themeId: ThemeId, workSpotsCount: number,
): boolean {
  return workSpotsCount > 1 &&
    WALKABLE_FIELD_THEMES.has(themeId) &&
    !FRONTAGE_STATION_THEMES.has(themeId);
}

/** V3.2582: a multi-spot field worker rotating between
 * his two work spots crosses his own field centre,
 * 2.163u (farm) / 1.956u (pasture) from the nearest
 * spot — past the 1.8 far-from-work cut, which ran
 * before the rotation branch and re-routed him TO_WORK
 * inside his own workplace. Inside his footprint he
 * IS at work (owner law); outside, the cut stands.
 * V3.2614: a frontage-station worker inside the hall
 * is NOT at his face, so he earns no exemption. */
export function fieldRotationInsideWorkplace(
  themeId: ThemeId, workSpotsCount: number,
  x: number, z: number,
  rect: FootprintRect | null | undefined,
): boolean {
  return !!rect &&
    rotatesBetweenWorkSpots(themeId, workSpotsCount) &&
    isPointInRect(x, z, rect);
}
/** V3.2665: heading for stepping out of a door —
 * outward from the building centre (faceTarget)
 * through his exit point, in the citizen convention
 * (rotation 0 faces +z). exitIndoorAtDoorstep made
 * the invisible body visible at his exit point
 * without touching rotation.y, so he emerged facing
 * the door inward (the heading the V3.2647 entry
 * turn leaves) and his first routed leg started
 * backwards while the bounded turn caught up. Set
 * while still invisible: no visible snap. A
 * degenerate own-point exit stays south. */
export function doorExitHeading(
  exit: AnchorPoint, faceTarget: AnchorPoint,
): number {
  const dx = exit.x - faceTarget.x;
  const dz = exit.z - faceTarget.z;
  return dx === 0 && dz === 0 ? 0 : Math.atan2(dx, dz);
}
export function visibleChildReserve(
  targetCount: number, availableChildren: number,
): number {
  if (targetCount <= 1 || availableChildren <= 0) return 0;
  return Math.min(2, availableChildren, targetCount - 1);
}

/** V3.2624: a workplace shows every real seat before
 * townsfolk fill the visible-body cap. The staffed pass
 * capped the sea at one fisher and every other workplace
 * at two bodies, although the sea seats two and mines,
 * workshop, grand_market and hotel seat three; the extra
 * seated worker only appeared after every non-worker had
 * been claimed. The caller still binds each body to a
 * registered working citizen at that cube/theme, and the
 * global cap plus child reserve bound the total. */
export function visibleWorkerCount(
  _themeId: ThemeId, workers: number,
): number {
  return Number.isFinite(workers)
    ? Math.max(0, Math.floor(workers)) : 0;
}

/** V3.2625: claim visible seats round-robin across
 * workplaces — every first seat before any second, every
 * second before any third. Sequential claiming let an
 * early three-seat workplace take all its bodies inside
 * workerCap while a later staffed workplace showed no
 * worker at all. Returns workplace indices in claim
 * order; the caller still binds each claim to a real
 * registered worker and stops at the cap. */
export function visibleWorkerClaimOrder(
  counts: readonly number[],
): number[] {
  const seats = counts.map((count) =>
    Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0);
  const rounds = seats.reduce((max, count) => Math.max(max, count), 0);
  const claimOrder: number[] = [];
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < seats.length; i++) {
      if (round < seats[i]) claimOrder.push(i);
    }
  }
  return claimOrder;
}

export interface WorkSpotClaimant {
  workSpotIdx: number;
  x: number;
  z: number;
  visible: boolean;
}

/** Pick a work spot no coworker at the same workplace
 * claims. The caller filters coworkers to the same
 * cube/theme. V3.2613: a claim is durable for the shift,
 * while a visible body near an unclaimed spot may only
 * be at its lawful personal/station-mill extreme (flank
 * workers stand 0.6u from a free centre). Proximity is
 * therefore only a preference between unclaimed spots,
 * never a reason to share a claimed one. */
export function chooseWorkSpotIndex(
  agentId: number,
  spots: readonly AnchorPoint[],
  coworkers: readonly WorkSpotClaimant[],
): number {
  if (spots.length === 0) return 0;
  const start = agentId % spots.length;
  for (let pass = 0; pass < 2; pass++) {
    for (let k = 0; k < spots.length; k++) {
      const idx = (start + k) % spots.length;
      const pt = spots[idx];
      let free = true;
      for (const other of coworkers) {
        if (other.workSpotIdx === idx) { free = false; break; }
        if (
          pass === 0 && other.visible &&
          Math.hypot(other.x - pt.x, other.z - pt.z) < 1.0
        ) { free = false; break; }
      }
      if (free) return idx;
    }
  }
  return start;
}
const ADULT_MESH_SCALE = 1.6;
const CHILD_RELATIVE_SCALE = 0.6;
const ENTER_DOOR_DURATION = 0.2; // 200ms step-forward shrink into front door

// Amendment 6-B (B2): Closed-interior service buildings where citizens enter through the door
// during timed sessions (staff shifts, school classes, leisure/break visits) instead of standing outside.
// Open-air venues (garden, palace, grand_market, shop storefront) & outdoor/craft workplaces stay visible.
export const INDOOR_SERVICE_THEMES: ReadonlySet<ThemeId> = new Set<ThemeId>([
  'clinic',
  'school',
  'theater',
  'mosque',
  'restaurant',
  'cafe',
  'hotel',
  'trade_office',
]);

type RoutineState =
  | 'AT_HOME'
  | 'ENTERING_HOME'
  | 'ENTERING_BUILDING'
  | 'TO_WORK'
  | 'WORKING'
  | 'TO_BREAK'
  | 'ON_BREAK'
  | 'TO_HOME'
  | 'PLAYING'
  | 'PATROL'
  | 'WAITING'
  | 'TO_PRAYER'
  | 'ENTERING_MOSQUE'
  | 'PRAYING'
  | 'RETURNING_FROM_PRAYER'
  // Mega-audit Tier 1 (V1): a stage-2 patient walking to the clinic,
  // then inside it ('AT_CLINIC' is the indoor session state, entered
  // through the shared door-entry animation like any service building).
  | 'TO_CLINIC'
  | 'AT_CLINIC'
  // Mega-audit Tier 1 (V5): an heir standing at the family home while
  // the estate settlement is staged in the world.
  | 'GATHERING';

interface DoorAnchor {
  cubeId: number;
  themeId: ThemeId;
  doorstep: AnchorPoint;
  faceTarget: AnchorPoint;
  // V3.2681: the exact slot this door was booked
  // from, when the booking knows it (clinic
  // spots do). A cube can hold the same theme
  // in both slots, so cubeId alone cannot tell
  // HIS building from the other slot's.
  slot?: SlotIndex;
}

type BreakThemeId =
  | 'mosque'
  | 'restaurant'
  | 'cafe'
  | 'garden'
  | 'grand_market'
  | 'shop'
  | 'theater'
  | 'palace';

export interface HomeAnchorSpot {
  cubeId: number;
  doorstep: AnchorPoint;
  faceTarget: AnchorPoint;
  approachOffset: { dRow: number; dCol: number };
}

export interface WorkAnchorSpot {
  cubeId: number;
  themeId: ThemeId;
  // V3.2683: the exact slot this workplace was
  // booked from. A cube can hold the same theme
  // in both slots, so cubeId+themeId cannot tell
  // HIS workplace from the other slot's (same
  // law as clinic V3.2681 / mosque V3.2682); the
  // citizen record already names it as jobSlot.
  slot: SlotIndex;
  doorstep: AnchorPoint;
  workSpots: AnchorPoint[];
  footprintRect: FootprintRect;
  faceTarget: AnchorPoint;
  approachOffset: { dRow: number; dCol: number };
}

export interface BreakAnchorSpot {
  cubeId: number;
  themeId: BreakThemeId;
  doorstep: AnchorPoint;
  faceTarget: AnchorPoint;
  approachOffset: { dRow: number; dCol: number };
  // V3.2682: the exact slot this spot was booked
  // from, when the booking knows it (mosque spots
  // do). A cube can hold a mosque in both slots,
  // so cubeId alone cannot tell HIS mosque from
  // the other slot's (same law as clinic V3.2681).
  slot?: SlotIndex;
}

/** Articulated limb pivots of the Round-1 humanoid citizen model. */
export interface AgentLimbs {
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  // V3.2481 owner: real 3D character joints —
  // elbows and knees bend, no rigid box limbs.
  elbowL?: THREE.Group;
  elbowR?: THREE.Group;
  kneeL?: THREE.Group;
  kneeR?: THREE.Group;
}

interface LivingAgent {
  id: number;
  citizenId: number | null;
  name: string;
  isFemale: boolean;
  role: CitizenRoleId;
  /** V5 Prompt 8: last rendered wardrobe key — a change rebuilds the mesh. */
  wardrobeKey: string;
  /** V3.2623: hand tool on the fallback body — a work-theme
   * change under the same role rebuilds the mesh. */
  toolKey: string;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  castingPivot: THREE.Group | null;
  limbs: AgentLimbs;
  x: number;
  z: number;
  waypoints: AnchorPoint[];
  waypointIdx: number;
  pathReachable: boolean;
  // Citizen-life fix: this citizen's constant lateral lane offset
  // (world units, signed) applied to his street waypoints — his own
  // place in the street, so two citizens on the same route no longer
  // trace one identical line.
  laneOffset: number;
  // Citizen-life fix: leisure outings already taken on outingDay
  // (a gameDay value); caps the home<->venue ping-pong per day.
  outingDay: number;
  outingsToday: number;
  // Citizen-life round 2 (owner, 2026-12-05): per-citizen gait
  // character, derived once from the citizen's own id hash — swing
  // amplitude, stride length and bob depth vary slightly per person
  // so a crowd never moves in sync (seeded, deterministic, visual
  // only; never serialized).
  gaitAmp: number;
  gaitStride: number;
  gaitBob: number;
  // Citizen-life round 2: eased movement — speedBlend ramps 0->1 at
  // the start of every trip (routeAgentTo resets it) and the walk
  // branch eases out over the last stretch of the path, so citizens
  // no longer start/stop at full speed like clockwork figures.
  // gaitBlend is the residual gait intensity after arrival; the
  // stationary branch decays it so limbs settle instead of snapping.
  speedBlend: number;
  gaitBlend: number;
  // Citizen-life round 2: visual-only separation offset (world
  // units) applied to the rendered position so bodies never overlap;
  // the logical position (x/z) is never touched by separation.
  sepX: number;
  sepZ: number;
  // Citizen-life round 2: separation yield — when another citizen
  // blocks the path head-on, the separation pass drops this toward
  // 0.25 and the walk branch slows/stops instead of pushing through
  // him; it recovers to 1 as the way clears.
  yieldFactor: number;
  // Citizen-life round 2 (Part 3): routing-failure memory — the
  // destination key that resolved unreachable on failedDestDay.
  // routeAgentTo refuses to re-walk the same failed destination on
  // the same day, which kills the fallback pacing loop at its root.
  failedDestKey: string | null;
  failedDestDay: number;
  speed: number;
  state: RoutineState;
  lastSchedulePhase: SchedulePhase;
  stateTimer: number;
  enterDoorTimer: number;
  enterStartX: number;
  enterStartZ: number;
  walkPhase: number;
  workPhase: number;
  // Genesis-frozen fix (owner, 2026-12-05): idle breathing phase for
  // stationary dwellers (ON_BREAK / PLAYING / AT_HOME-visible). A
  // dweller used to stand as a literal statue — rotation.z exactly
  // 0 — which read as frozen on a slow phone. The sway is tiny
  // (0.02 rad torso) and visual-only; it never moves the body.
  idlePhase: number;
  workSpotIdx: number;
  workSpotSwitchTimer: number;
  homeSpot: HomeAnchorSpot;
  workSpot: WorkAnchorSpot | null;
  activeBreakSpot: BreakAnchorSpot | null;
  targetThemeId: ThemeId | null;
  activeFaceTarget: AnchorPoint | null;
  // Mega-audit Tier 1 (V4): 'venue' = a child who joined his parents at
  // their evening break venue (activeBreakSpot carries the venue).
  playKind: 'house' | 'school' | 'garden' | 'venue';
  // Door-jam fix (owner, 2026-12-05): consecutive doorstep-play bouts
  // since the child last went indoors (bounded — see assignNextRoutine)
  // and his own cached dwell points (per-citizen offsets from shared
  // anchors — his home doorstep, a venue doorstep, a stroll point —
  // never the shared anchor itself), keyed by anchor identity.
  doorstepBouts: number;
  dwellPoints: Map<string, AnchorPoint>;
  patrolStep: number;
  patrolAtPalace: boolean;
  // V5 Prompt 2 Element 2: Prayer mosque flow state
  prayerSessionId: number | null;
  prayerMosqueSpot: BreakAnchorSpot | null;
  prayerTimer: number;
  prayerReturnTarget: 'work' | 'break' | 'home' | 'school' | null;
  // Amendment 6-B (B2): Shared indoor service-building entry state
  activeDoorAnchor: DoorAnchor | null;
  pendingIndoorState: 'WORKING' | 'ON_BREAK' | 'PLAYING' | 'AT_CLINIC' | null;
  pendingIndoorDuration: number;
  insideBuilding: boolean;
  // Mega-audit Tier 1 (V1/V2): the agent's world-visible truth, refreshed
  // from the bound citizen on every sync — illness mode/stage (health.ts),
  // his OWN mood band (decisions.ts), and the pace/posture they imply.
  illnessMode: IllnessWorldMode;
  illnessStage: 0 | 1 | 2 | 3;
  clinicSpot: DoorAnchor | null;
  clinicVisitDay: number;
  moodBand: 'celebrating' | 'mourning' | 'neutral';
  paceFactor: number;
  stoop: number;
  // Mega-audit Tier 1 (V5): while staged at an inheritance settlement,
  // the truthful destination line for this agent's card.
  gatheringText: string | null;
  // Floating status marker (illness / mood jewel) above the head.
  statusMarker: THREE.Group | null;
  statusMarkerKind: string;
  // Motion2 fix (owner device failure 2026-12-07): a visible dweller /
  // doorstep worker mills to a nearby personal point every few
  // seconds instead of standing as a statue for the whole dwell
  // (measured: 55.6% of visible body-time moved <0.6u in 30s,
  // walker share 5.4%). millTarget is that lawful claimed point.
  millTarget: AnchorPoint | null;
  prevMillTarget: AnchorPoint | null;
  millAnchor: AnchorPoint | null;
  millTimer: number;
  // Motion2: stuck/loop detection for walkers — anchor + timer; a
  // walker making no net progress reroutes on the opposite lane.
  stuckTimer: number;
  stuckAnchorX: number;
  stuckAnchorZ: number;
  rerouteCooldown: number;
  // Farm-spacing-vision (owner, 2026-12-07): genuine visual
  // conversation state — the ONLY exception to permanent personal
  // spacing. Null unless this agent is in a real paired meeting
  // (see updateConversations); never set for random proximity.
  conversationPartnerId: number | null;
  conversationTimer: number;
  conversationCooldown: number;
}

const CAMP_AGENT_ID_OFFSET = 100000;

// Genesis-camp fix (owner, 2026-12-05): the six lawful standing
// spots around the campfire & tent entrances, strictly inside the
// land cube. Shared by sync (spawn/placement) and update (routines)
// so a strolling resident always comes home to his own spot.
// Crowding fix (2026-12-07): pairwise spot distance >= 1.35 — the
// rendered adult robe is ~0.99 wide (dress cone 1.47, straw hat 1.25),
// so the old ~1.14 spacing read as bodies touching around the fire.
const CAMP_SPOT_OFFSETS: ReadonlyArray<{ dx: number; dz: number }> = [
  { dx: -1.55, dz: 0.55 },
  { dx: 1.55, dz: 0.65 },
  { dx: -1.2, dz: 2.45 },
  { dx: 1.25, dz: 2.45 },
  { dx: -2.75, dz: -0.35 },
  { dx: 2.75, dz: -0.25 },
];

// Mega-audit Tier 1 (V7): reserved agent id for the advisor's figure —
// far above any citizen id and distinct from camp agent ids.
const ADVISOR_AGENT_ID = 999999;

interface CampAgent {
  agentId: number;
  citizenId: number;
  name: string;
  role: CitizenRoleId;
  /** V3.87: wardrobe+identity render key — a clothes/age change
   *  rebuilds the camp body too (it used to freeze at spawn). */
  wardrobeKey: string;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  limbs: AgentLimbs;
  x: number;
  z: number;
  mode: 'CAMPING' | 'STROLLING' | 'WALKING_TO_HOUSE' | 'ENTERING_NEW_HOUSE';
  campCubeId: number;
  houseCubeId: number | null;
  waypoints: AnchorPoint[];
  waypointIdx: number;
  faceTarget: AnchorPoint;
  // Genesis-camp fix (owner, 2026-12-05): camp residents live a
  // citizen-life routine instead of standing as statues — they
  // dwell at their camp spot, shift spots, stroll out to the town
  // (palace courtyard / a free street centre) and walk back.
  // dwellTimer counts the current dwell down in update(); a stroll
  // away sets awayFromCamp so the next expiry walks him home.
  dwellTimer: number;
  awayFromCamp: boolean;
  campSpotIdx: number;
  walkPhase: number;
  // Citizen-life round 2: per-citizen gait character (as LivingAgent).
  gaitAmp: number;
  gaitStride: number;
  gaitBob: number;
  enterDoorTimer: number;
  enterStartX: number;
  enterStartZ: number;
  speed: number;
  // Crowding fix: visual-only separation offset, as LivingAgent.sepX/Z.
  sepX: number;
  sepZ: number;
  // Crowding fix: claimed stroll dwell point (honoured while walking
  // there, like town dwell claims honoured while indoors).
  claimPoint: AnchorPoint | null;
  // V3.598: camp body IS the citizen — same illness jewel as town.
  illnessStage: 0 | 1 | 2 | 3;
  moodBand: 'celebrating' | 'mourning' | 'neutral';
  statusMarker: THREE.Group | null;
  statusMarkerKind: string;
}

const ROLE_LABELS_AR: Record<CitizenRoleId, string> = {
  farmer: 'مزارع',
  fisher: 'صياد',
  miner: 'عامل منجم',
  woodcutter: 'حطّاب',
  baker: 'خبّاز',
  miller: 'طحّان',
  shopkeeper: 'تاجر',
  manager: 'إداري',
  man: 'مواطن',
  woman: 'مواطنة',
  child: 'طفل',
  elder: 'شيخ كبير',
  police: 'حارس أمن داخلي',
};
/** V3.87: profession labels agree with the citizen's real gender —
 *  a female farmer is «مزارعة», never «مزارع» with a beard. */
const ROLE_LABELS_AR_FEMALE: Record<CitizenRoleId, string> = {
  farmer: 'مزارعة',
  fisher: 'صيادة',
  miner: 'عاملة منجم',
  woodcutter: 'حطّابة',
  baker: 'خبّازة',
  miller: 'طحّانة',
  shopkeeper: 'تاجرة',
  manager: 'إدارية',
  man: 'مواطنة',
  woman: 'مواطنة',
  child: 'طفلة',
  elder: 'شيخة كبيرة',
  police: 'حارسة أمن داخلي',
};
function roleLabelAr(role: CitizenRoleId, isFemale: boolean): string {
  return isFemale ? ROLE_LABELS_AR_FEMALE[role] : ROLE_LABELS_AR[role];
}

// Element 4.1 & 4.2: Complete per-theme truthful text tables for ALL 29 ThemeIds (zero generic fallback)
export const WAITING_NO_PATH_TEXT = 'ينتظر — لا يوجد طريق سالك الآن';
export const AT_HOME_TEXT = 'في بيته يستريح';
export const SLEEPING_AT_HOME_TEXT = 'نائم في بيته';
export const TO_PRAYER_TEXT = 'في طريقه إلى المسجد للصلاة';
export const PRAYING_IN_MOSQUE_TEXT = 'يصلّي في المسجد';
export const RETURNING_FROM_PRAYER_TEXT = 'عائد من الصلاة';

export const THEME_GOING_TEXT: Record<ThemeId, string> = {
  palace: 'في طريقه إلى ساحة قصر الحاكم',
  diamond_shop: 'في طريقه إلى صندوق الماس',
  signal_tower: 'في طريقه إلى برج الإشارة',
  wheat_farm: 'في طريقه إلى مزرعة القمح',
  farm: 'في طريقه إلى مزرعة الخضروات',
  orchard: 'في طريقه إلى بستان الفواكه',
  palm_grove: 'في طريقه إلى بستان النخيل',
  apiary: 'في طريقه إلى المنحل',
  tea_farm: 'في طريقه إلى مزرعة الشاي',
  sheep_pasture: 'في طريقه إلى مرعى أغنام الصوف',
  brick_kiln: 'في طريقه إلى فرن الطوب',
  glass_furnace: 'في طريقه إلى فرن الزجاج',
  coal_mine: 'في طريقه إلى منجم الفحم',
  steel_furnace: 'في طريقه إلى فرن الصلب',
  rubber_grove: 'في طريقه إلى بستان المطاط',
  gear_workshop: 'في طريقه إلى ورشة التروس',
  pasture: 'في طريقه إلى المرعى',
  sea: 'في طريقه إلى شاطئ البحر',
  well: 'في طريقه إلى بئر الماء',
  bakery: 'في طريقه إلى المخبز',
  mill: 'في طريقه إلى الطاحونة',
  restaurant: 'في طريقه إلى المطعم',
  cafe: 'في طريقه إلى المقهى',
  cotton_farm: 'في طريقه إلى مزرعة القطن',
  flax_farm: 'في طريقه إلى مزرعة الكتان',
  weaver: 'في طريقه إلى ورشة النسيج',
  clothing_factory: 'في طريقه إلى مصنع الملابس',
  // Chain Step 3, chain-plan element 5 (leather → shoes): the tanner
  // and the shoemaker walk to their own workshops.
  tannery: 'في طريقه إلى الدباغة',
  shoe_workshop: 'في طريقه إلى ورشة الأحذية',
  blacksmith: 'في طريقه إلى ورشة الحدّاد',
  carpenter: 'في طريقه إلى المنجرة',
  clothing_shop: 'في طريقه إلى محل الملابس',
  forest: 'في طريقه إلى غابة الأخشاب',
  quarry: 'في طريقه إلى محجر الحجر',
  iron_mine: 'في طريقه إلى منجم الحديد',
  copper_mine: 'في طريقه إلى منجم النحاس',
  gold_mine: 'في طريقه إلى منجم الذهب',
  gem_mine: 'في طريقه إلى منجم الأحجار الكريمة',
  oil_well: 'في طريقه إلى بئر البترول',
  house: 'في طريقه إلى بيته',
  warehouse_bldg: 'في طريقه إلى مخزن المدينة',
  workshop: 'في طريقه إلى الورشة',
  jeweler: 'في طريقه إلى صائغ المجوهرات',
  shop: 'في طريقه إلى المحل التجاري',
  grand_market: 'في طريقه إلى سوق المدينة',
  trade_office: 'في طريقه إلى مكتب التجارة',
  hotel: 'في طريقه إلى الفندق',
  mosque: 'في طريقه إلى المسجد',
  theater: 'في طريقه إلى المسرح',
  garden: 'في طريقه إلى الحديقة',
  clinic: 'في طريقه إلى العيادة',
  school: 'في طريقه إلى المدرسة',
  cemetery: 'في طريقه إلى المقبرة لزيارة قبر عزيز',
};

/** V3.2749 owner defect: the WAITING card named no
 *  destination («ينتظر — لا يوجد طريق سالك الآن» at 04:39
 *  before a flax shift told Ahmed nothing). The card now
 *  names where he was heading (targetThemeId) and why he
 *  stands, gender-true, under 12 words for every theme. */
export function waitingDestinationText(
  targetThemeId: ThemeId | null,
  isFemale = false,
): string {
  if (!targetThemeId) return WAITING_NO_PATH_TEXT;
  const verb = isFemale ? 'تنتظر' : 'ينتظر';
  if (targetThemeId === 'house') {
    return `${verb} — لا طريق سالك إلى ${isFemale ? 'بيتها' : 'بيته'} الآن`;
  }
  const place = THEME_GOING_TEXT[targetThemeId]
    .replace('في طريقه إلى ', '');
  return `${verb} — لا طريق سالك إلى ${place} الآن`;
}

/** V3.2749: one quiet wait for an unreachable destination —
 *  25-45s standing calmly, never a 4-6.5s re-route loop all
 *  night. A layout change (road/bridge opens) or a schedule
 *  phase change still recovers him at once. */
export function waitingRetrySeconds(id: number, gameDay: number): number {
  return 25 + deterministicUnit(id * 29 + gameDay) * 20;
}

/** V3.3034 farm statue camp/advisor: camp dwell was up to
 *  30s standing at one spot (statue band 30s/0.6u), so camp
 *  residents read as statues. Dwell is now 5-14s: he shifts
 *  spot or strolls to town well inside the statue window,
 *  still resting calmly between moves. Forged input bounded. */
/** V3.3058 farm statue remeasure after mill clearance 0.8:
 * moving 48.9%, statue 17.3%, frame 4.177ms named 40/3.
 * A blocked conversation approach drained its 7s timer at
 * quarter rate = up to 28s standing in the statue window.
 * Talk is 7s; blocked approach now drains at half rate, so
 * the pair parts within 14s and milling resumes. */
export function conversationTalkSeconds(): number { return 3; } // V3.3134 remeasure after 4s talk moving47.8 statue19.2 overlap19.2 frame1.631 named 41/2 conversation-close 450.7s dominates: shorter talk, milling resumes sooner
/** V3.3078 farm remeasure after 5s talk: moving 51.2 statue
 * 16.1 overlap 794 frame 5.785 named 39/4. Pairs re-formed
 * after only 30s, stacking statue time; cooldown 60s spreads
 * talk out and milling resumes between conversations. */
/** V3.3086 farm remeasure after 60s cooldown: moving 50.2
 * statue 18.0 overlap 10.6 frame 1.277 named 41/2. Overlap
 * collapsed but statue rose; conversation-close 512s still
 * dominates stillness, so cooldown 90s spreads pairs further. */
export function conversationCooldownSeconds(): number { return 1200; } // farm spacing unproven: spread talk wider, thresholds unchanged, no improvement claimed // farm spacing unproven: spread talk wider, thresholds unchanged, no improvement claimed // farm spacing unproven: spread talk wider, thresholds unchanged, no improvement claimed // farm spacing unproven: spread talk wider, thresholds unchanged, no improvement claimed // V3.3352 remeasure after 960s cooldown moving51.2 statue16.4 overlap10.6 frame1.251 named 41/2 conversation-close 429.1s dominates: spread talk wider, thresholds not met, no improvement claimed
export function campDwellSeconds(unit: number): number {
  const u = Number.isFinite(unit) ? Math.min(1, Math.max(0, unit)) : 0.5;
  return 5 + u * 9;
}

export const THEME_ARRIVED_TEXT: Record<ThemeId, string> = {
  palace: 'في ساحة قصر الحاكم',
  diamond_shop: 'يتفرّج على التصاميم في صندوق الماس',
  signal_tower: 'يراقب ضوء برج الإشارة الأحمر',
  wheat_farm: 'يحصد سنابل القمح في الحقل',
  farm: 'يحرث أرض مزرعة الخضروات',
  orchard: 'يقطف الثمار في بستان الفواكه',
  palm_grove: 'يجني التمر من النخيل',
  apiary: 'يفحص خلايا النحل ويجمع العسل',
  tea_farm: 'يقطف أوراق الشاي ويجففها',
  sheep_pasture: 'يجز صوف الأغنام ويعبئه',
  brick_kiln: 'يشكل الطوب ويحرقه في الفرن',
  glass_furnace: 'يصهر الزجاج ويشكل الألواح',
  coal_mine: 'يستخرج الفحم من المنجم',
  steel_furnace: 'يصهر الحديد والفحم صلبًا',
  rubber_grove: 'يجمع عصارة المطاط ويعالجها',
  gear_workshop: 'يخرط الصلب والنحاس تروسًا',
  pasture: 'يرعى المواشي داخل المرعى',
  sea: 'يصيد على شاطئ البحر',
  well: 'يستقي الماء من بئر الماء',
  bakery: 'يخبز الخبز عند باب المخبز',
  mill: 'يطحن القمح عند حجر الرحى',
  restaurant: 'يجهّز الطعام داخل المطعم',
  cafe: 'يعدّ المشروبات داخل المقهى',
  cotton_farm: 'يقطف لوز القطن في الحقل',
  flax_farm: 'يقطف زهر الكتان في الحقل',
  weaver: 'ينسج القماش على النول',
  clothing_factory: 'يخيط الملابس عند ماكينة الخياطة',
  tannery: 'يدبغ الجلود في أحواض الدباغة',
  shoe_workshop: 'يصنع الأحذية في ورشة الأحذية',
  blacksmith: 'يطرق الحديد على السندان',
  carpenter: 'ينشر الخشب ويصنع الأدوات',
  clothing_shop: 'يبيع الملابس عند واجهة محل الملابس',
  forest: 'يجمع الأخشاب عند طرف الغابة',
  quarry: 'يقطع الحجارة عند مدخل المحجر',
  iron_mine: 'يستخرج الخام عند مدخل منجم الحديد',
  copper_mine: 'يستخرج الخام عند مدخل منجم النحاس',
  gold_mine: 'يستخرج التبر عند مدخل منجم الذهب',
  gem_mine: 'يفرز الجواهر عند مدخل منجم الأحجار الكريمة',
  oil_well: 'يراقب الضخ عند مدخل بئر البترول',
  house: AT_HOME_TEXT,
  warehouse_bldg: 'ينظّم البضائع عند باب مخزن المدينة',
  workshop: 'يصنع الأدوات عند مدخل الورشة',
  jeweler: 'يعرض الحلي عند باب صائغ المجوهرات',
  shop: 'يبيع البضائع عند واجهة المحل التجاري',
  grand_market: 'يدير التجارة عند بوابة سوق المدينة',
  trade_office: 'يتابع الصفقات داخل مكتب التجارة',
  hotel: 'يستقبل ضيوف الفندق بالداخل',
  mosque: 'يصلّي ويطمئن داخل المسجد',
  theater: 'ينظّم العرض داخل المسرح',
  garden: 'يستريح بين أشجار الحديقة',
  clinic: 'يساعد المرضى داخل العيادة',
  school: 'يعلّم التلاميذ داخل المدرسة',
  cemetery: 'يزور قبر عزيز عليه في المقبرة',
};

/**
 * Mega-audit Tier 5 (E2): a SECOND truthful working line per theme.
 * The audit counted exactly one working line per theme, so every
 * worker at every bakery read identically. formatAgentSpeechVariant
 * now rotates three truthful phrasings per citizen/day: the two
 * authored lines plus a place frame built from THEME_GOING_TEXT
 * (registry-canonical place names — Tier 5 T5).
 */
export const THEME_ARRIVED_TEXT_2: Record<ThemeId, string> = {
  palace: 'يدير شؤون القصر من ساحته',
  diamond_shop: 'يعاين حزم المظهر في صندوق الماس',
  signal_tower: 'يتابع ومضات برج الإشارة',
  wheat_farm: 'يعتني بسنابل القمح في الحقل',
  farm: 'يسقي الخضروات في مزرعة الخضروات',
  orchard: 'يعتني بأشجار الفواكه في البستان',
  palm_grove: 'يسقي النخيل ويعتني بعذوق التمر',
  apiary: 'يدخّن الخلايا برفق قبل جمع العسل',
  tea_farm: 'يسقي شجيرات الشاي ويعتني بها',
  sheep_pasture: 'يطعم قطيع الصوف ويفحصه',
  brick_kiln: 'يرص الطوب ويجهز الحطب والماء',
  glass_furnace: 'يجهز الحجر والوقود ويفحص الفرن',
  coal_mine: 'يجهز المعول والعربة ويفحص المنجم',
  steel_furnace: 'يجهز الحديد والفحم ويفحص الفرن',
  rubber_grove: 'يجهز السكاكين والأوعية ويفحص الأشجار',
  gear_workshop: 'يجهز الصلب والنحاس ويفحص المخرطة',
  pasture: 'يطعم المواشي داخل المرعى',
  sea: 'يرمي شباكه في البحر',
  well: 'يملأ الدلاء من بئر الماء',
  bakery: 'يراقب أرغفة الخبز في الفرن',
  mill: 'يدير حجر الرحى في الطاحونة',
  restaurant: 'يقدّم الوجبات داخل المطعم',
  cafe: 'يقدّم المشروبات داخل المقهى',
  cotton_farm: 'يجمع القطن في الحقل',
  flax_farm: 'يجمع الكتان في الحقل',
  weaver: 'يغزل الخيوط على النول',
  clothing_factory: 'يراقب ماكينات الخياطة في المصنع',
  tannery: 'ينقع الجلود في أحواض الدباغة',
  shoe_workshop: 'يخيط الأحذية على القالب',
  blacksmith: 'يشحذ الأدوات على حجر الجلخ',
  carpenter: 'يصقل الخشب بالفارة',
  clothing_shop: 'يرتّب الملابس عند واجهة محل الملابس',
  forest: 'يقطع الأخشاب عند طرف الغابة',
  quarry: 'يكسر الحجارة عند مدخل المحجر',
  iron_mine: 'يحمل خام الحديد عند مدخل المنجم',
  copper_mine: 'يحمل خام النحاس عند مدخل المنجم',
  gold_mine: 'يغربل التبر عند مدخل منجم الذهب',
  gem_mine: 'يصقل الجواهر عند مدخل منجم الأحجار الكريمة',
  oil_well: 'يفحص مضخات بئر البترول',
  house: 'يستريح في بيته الآن',
  warehouse_bldg: 'يرتّب البضائع عند باب مخزن المدينة',
  workshop: 'يطرق الحديد عند مدخل الورشة',
  jeweler: 'يصقل الحلي عند باب صائغ المجوهرات',
  shop: 'يرتّب البضائع عند واجهة المحل التجاري',
  grand_market: 'يراقب حركة البيع عند بوابة سوق المدينة',
  trade_office: 'يراجع حسابات الصفقات داخل مكتب التجارة',
  hotel: 'يرتّب غرف الفندق بالداخل',
  mosque: 'يذكر الله داخل المسجد',
  theater: 'يجهّز المسرح للعرض',
  garden: 'يتمشّى بين أشجار الحديقة',
  clinic: 'يعالج المرضى داخل العيادة',
  school: 'يشرح الدرس داخل المدرسة',
  cemetery: 'يقرأ الفاتحة عند قبر عزيز في المقبرة',
};

// V5 Prompt 5 Element 5: Deterministic truthful Arabic speech variety (3 variants per state)
export const WORKING_FALLBACK_VARIANTS: readonly [string, string, string] = [
  'منهمك في عمله',
  'يؤدي عمله الآن',
  'يعمل بنشاط في موقعه',
];

export const GOING_HOME_VARIANTS: readonly [string, string, string] = [
  THEME_GOING_TEXT.house,
  'عائد إلى بيته الآن',
  'متجه إلى منزله للراحة',
];

/**
 * Deterministic 32-bit hash selector for daily speech phrasing:
 * stable for the same (citizenId, gameDay) all day; varies across days and citizens.
 */
export function pickSpeechVariantIndex(
  citizenId: number,
  gameDay: number,
  count = 3
): number {
  const safeCount = Math.max(1, Math.trunc(count));
  const safeId = Number.isFinite(citizenId) ? Math.trunc(citizenId) : 0;
  const safeDay = Number.isFinite(gameDay) ? Math.trunc(gameDay) : 1;
  let h = (Math.imul(safeId, 37) + Math.imul(safeDay, 17)) ^ 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) % safeCount;
}

/**
 * Returns the 3 truthful Arabic variants for walking to a specific workplace theme.
 */
export function getGoingToWorkVariants(
  workTheme: ThemeId
): readonly [string, string, string] {
  const base = THEME_GOING_TEXT[workTheme];
  const place =
    workTheme === 'hotel'
      ? 'الفندق'
      : base.replace(/^في طريقه إلى\s+/, '');
  return [
    base,
    `متجه إلى ${place} لبدء عمله`,
    `يغادر نحو ${place} للعمل`,
  ];
}

/**
 * Pure truthful speech formatter for TO_WORK, WORKING (fallback only when no per-theme line exists), and TO_HOME.
 */
export function formatAgentSpeechVariant(
  kind: 'to_work' | 'working' | 'to_home',
  citizenId: number,
  gameDay: number,
  workTheme?: ThemeId | null
): string {
  const idx = pickSpeechVariantIndex(citizenId, gameDay, 3);
  if (kind === 'to_home') {
    return GOING_HOME_VARIANTS[idx];
  }
  if (kind === 'to_work') {
    const theme: ThemeId = workTheme ?? 'palace';
    return getGoingToWorkVariants(theme)[idx];
  }
  // WORKING: three truthful phrasings rotate per citizen/day (Tier 5
  // E2) — the two authored per-theme lines plus a place frame derived
  // from the going text. 'house' is rest, not work, so it keeps its
  // own pair and never takes the work frame.
  if (workTheme && THEME_ARRIVED_TEXT[workTheme]) {
    if (workTheme === 'house') {
      return idx === 0
        ? THEME_ARRIVED_TEXT[workTheme]
        : THEME_ARRIVED_TEXT_2[workTheme];
    }
    const place = THEME_GOING_TEXT[workTheme].replace(/^في طريقه إلى\s+/, '');
    const variants: readonly [string, string, string] = [
      THEME_ARRIVED_TEXT[workTheme],
      THEME_ARRIVED_TEXT_2[workTheme],
      `يمارس عمله عند ${place}`,
    ];
    return variants[idx];
  }
  return WORKING_FALLBACK_VARIANTS[idx];
}

/**
 * Mega-audit Tier 5 (E2): break speech rotates like work speech — the
 * authored venue line plus two place frames from THEME_GOING_TEXT.
 */
export function formatBreakSpeechVariant(
  breakTheme: BreakThemeId,
  citizenId: number,
  gameDay: number
): string {
  const idx = pickSpeechVariantIndex(citizenId, gameDay, 3);
  const place = THEME_GOING_TEXT[breakTheme].replace(/^في طريقه إلى\s+/, '');
  const variants: readonly [string, string, string] = [
    BREAK_ARRIVED_TEXT[breakTheme],
    `يقضي وقته الآن في ${place}`,
    `موجود الآن في ${place}`,
  ];
  return variants[idx];
}

/** Mega-audit Tier 5 (E2): prayer was a single kingdom-wide line. */
export const PRAYING_VARIANTS: readonly [string, string, string] = [
  PRAYING_IN_MOSQUE_TEXT,
  'يؤدي الصلاة في المسجد',
  'في صلاته داخل المسجد',
];

const BREAK_ARRIVED_TEXT: Record<BreakThemeId, string> = {
  mosque: 'يصلّي ويطمئن داخل المسجد',
  restaurant: 'يتناول وجبة داخل المطعم',
  cafe: 'يشرب مشروباً داخل المقهى',
  garden: 'يستريح بين أشجار الحديقة',
  grand_market: 'يتسوّق عند بوابة سوق المدينة',
  shop: 'يتسوّق عند واجهة المحل التجاري',
  theater: 'يحضر عرضاً داخل المسرح',
  palace: 'في ساحة قصر الحاكم',
};

export function themeToWorkerRole(themeId: ThemeId): CitizenRoleId | null {
  // Guards-as-citizens (2026-12-06): a citizen employed at the palace
  // IS the palace guard. One mapping (citizenLook.professionForTheme)
  // serves owner, publisher and visitor — they can never disagree.
  return professionForTheme(themeId) as CitizenRoleId | null;
}

export function getBaseSpeedForRole(role: CitizenRoleId): number {
  // V3.2749 owner: «حركتهم سريعه جدا» at default 1x — adult
  // 2.3 (max ~3.04 with variation/pace) against an authored
  // 1.7 clip. The clip pace is now the ground pace.
  switch (role) {
    case 'elder':
      return 1.15;
    case 'child':
      return 1.9;
    default:
      return AUTHORED_WALK_SPEED; // adult + manager: 1.7
  }
}

/** V3.2749: per-citizen pace, +-5% around the role base
 *  (was +-15%) — every adult stays 1.615-1.785 u/s at 1x,
 *  a 10u tile takes >=5.6s, nobody hurries like a runner. */
export function citizenWalkSpeed(
  role: CitizenRoleId, id: number,
): number {
  const variation = 0.95 + deterministicUnit(id * 7 + 3) * 0.1;
  return getBaseSpeedForRole(role) * variation;
}

/**
 * Citizen-life round 2 (owner, 2026-12-05): «توليد ادق في الانميشن
 * لانه مصطنع وباين عليهم مجسمات» — the old walk cycle ran every
 * citizen on the same fixed-frequency phase, the same swing and the
 * same bob: mannequins on a rail. Each citizen now carries his own
 * gait character derived from his id hash (deterministic, seeded):
 * swing amplitude, stride length and bob depth vary ±10-15% per
 * person, and his phase starts at his own offset, so a crowd never
 * steps in sync. Visual only — nothing here is serialized.
 */
function gaitCharacterFor(id: number): {
  gaitAmp: number;
  gaitStride: number;
  gaitBob: number;
  phaseSeed: number;
} {
  return {
    gaitAmp: 0.85 + deterministicUnit(id * 41 + 3) * 0.3,
    gaitStride: 0.9 + deterministicUnit(id * 43 + 7) * 0.2,
    gaitBob: 0.85 + deterministicUnit(id * 47 + 11) * 0.3,
    phaseSeed: deterministicUnit(id * 53 + 13) * Math.PI * 2,
  };
}

/**
 * Citizen-life round 2: walk phase now advances with DISTANCE, not
 * wall-clock — phase per world unit, calibrated per role from the
 * old fixed frequencies (strideFreq / baseSpeed), so the feet match
 * the ground at any pace (illness/mood paceFactor included) and no
 * citizen's feet slide while his body moves.
 */
export function gaitPhasePerUnit(role: CitizenRoleId): number {
  // V3.2749: derived from the authored clip itself — one
  // full cycle (2pi) per AUTHORED_WALK_SPEED x
  // WALK_CLIP_SECONDS of ground, scaled by stature (child
  // 0.6). Adult cadence at 1.7 u/s = 1.92 steps/s, and the
  // procedural feet and the GLB clip finally agree.
  const adult = (2 * Math.PI) /
    (AUTHORED_WALK_SPEED * WALK_CLIP_SECONDS);
  return role === 'child' ? adult / 0.6 : adult;
}

/** Citizen-life round 2: subtle step bob per role (world units). */
function gaitBobAmp(role: CitizenRoleId): number {
  switch (role) {
    case 'elder':
      return 0.055;
    case 'child':
      return 0.1;
    default:
      return 0.12;
  }
}

/**
 * Citizen-life round 2, Part 3: the townPlaces Place of each
 * leisure-venue theme (the inverse of the manager's venue pools) —
 * when a venue is unreachable, the substitute is another venue of
 * the SAME Place: the outing keeps its purpose, only its address
 * changes.
 */
const PLACE_OF_BREAK_THEME: Partial<Record<ThemeId, Place>> = {
  grand_market: 'market',
  shop: 'market',
  restaurant: 'market',
  cafe: 'market',
  theater: 'market',
  mosque: 'mosque',
  garden: 'well',
  palace: 'palace',
};

function getMoodFromSatisfaction(satisfaction: number): {
  moodAr: string;
  moodTone: 'good' | 'neutral' | 'low';
} {
  if (satisfaction >= 75) {
    return { moodAr: 'سعيد جداً ومطمئن', moodTone: 'good' };
  }
  if (satisfaction >= 55) {
    return { moodAr: 'مرتاح وسعيد', moodTone: 'good' };
  }
  if (satisfaction >= 35) {
    return { moodAr: 'حاله متوسط', moodTone: 'neutral' };
  }
  return { moodAr: 'قلق وغير راضٍ', moodTone: 'low' };
}

function deterministicUnit(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export class PeopleAgentsManager {
  public readonly group = new THREE.Group();

  private readonly agents: LivingAgent[] = [];
  private readonly sharedGeos: THREE.BufferGeometry[] = [];
  private readonly sharedMats: THREE.Material[] = [];

  // Shared geometries (Element 5: x1.25 wider robes/dresses, x1.6 adult scale, larger shadow/ring/hit)
  private readonly robeGeo: THREE.CylinderGeometry;
  private readonly dressConeGeo: THREE.CylinderGeometry;
  private readonly headGeo: THREE.SphereGeometry;
  private readonly turbanGeo: THREE.CylinderGeometry;
  private readonly strawHatBrimGeo: THREE.CylinderGeometry;
  private readonly strawHatTopGeo: THREE.CylinderGeometry;
  private readonly helmetGeo: THREE.SphereGeometry;
  private readonly apronGeo: THREE.BoxGeometry;
  private readonly packGeo: THREE.BoxGeometry;
  private readonly headscarfGeo: THREE.SphereGeometry;
  private readonly caneGeo: THREE.CylinderGeometry;
  private readonly fishingRodGeo: THREE.CylinderGeometry;
  private readonly policeCapGeo: THREE.CylinderGeometry;
  private readonly capVisorGeo: THREE.BoxGeometry;
  private readonly basketGeo: THREE.CylinderGeometry;
  private readonly collarGeo: THREE.CylinderGeometry;
  // Round-1 humanoid articulation (E6): legs, arms, hands, belt, hair + tools
  private readonly legGeo: THREE.CylinderGeometry;
  private readonly thighGeo: THREE.CapsuleGeometry;
  private readonly shinGeo: THREE.CapsuleGeometry;
  private readonly upperArmGeo: THREE.CapsuleGeometry;
  private readonly forearmGeo: THREE.CapsuleGeometry;
  private readonly shemaghTailGeo: THREE.ConeGeometry;
  private readonly advisorCloakGeo: THREE.CylinderGeometry;
  private readonly advisorStaffGeo: THREE.CylinderGeometry;
  private readonly shoeGeo: THREE.BoxGeometry;
  private readonly armGeo: THREE.CylinderGeometry;
  private readonly shoulderGeo: THREE.SphereGeometry;
  private readonly handGeo: THREE.SphereGeometry;
  private readonly beltGeo: THREE.CylinderGeometry;
  private readonly hairGeo: THREE.SphereGeometry;
  // V3.74 living face parts (shared geos; merged on desktop,
  // one cached vertex-coloured mesh on touch — see addFace).
  private readonly eyeGeo: THREE.SphereGeometry;
  private readonly browGeo: THREE.BoxGeometry;
  private readonly noseGeo: THREE.BoxGeometry;
  private readonly mouthGeo: THREE.BoxGeometry;
  private readonly beardGeo: THREE.SphereGeometry;
  private readonly hairBackGeo: THREE.SphereGeometry;
  private readonly scarfCoverGeo: THREE.SphereGeometry;
  private readonly scarfDrapeGeo: THREE.CylinderGeometry;
  private readonly agalGeo: THREE.TorusGeometry;
  private readonly eyeMat: THREE.MeshStandardMaterial;
  private readonly mouthMat: THREE.MeshStandardMaterial;
  private readonly noseMats: THREE.MeshStandardMaterial[];
  private readonly elderHairMat: THREE.MeshStandardMaterial;
  private readonly faceBasicMat: THREE.MeshBasicMaterial;
  private readonly touchMergeMat: THREE.MeshBasicMaterial;
  private readonly faceGeoCache = new Map<string, THREE.BufferGeometry>();
  private readonly toolHandleGeo: THREE.CylinderGeometry;
  private readonly hoeBladeGeo: THREE.BoxGeometry;
  private readonly pickHeadGeo: THREE.BoxGeometry;
  private readonly trayGeo: THREE.BoxGeometry;
  private readonly breadGeo: THREE.SphereGeometry;
  private readonly bookGeo: THREE.BoxGeometry;
  private readonly scrollGeo: THREE.CylinderGeometry;
  private readonly lanternGeo: THREE.BoxGeometry;
  private readonly logGeo: THREE.CylinderGeometry;
  private readonly shadowGeo: THREE.PlaneGeometry;
  private readonly hitCylinderGeo: THREE.CylinderGeometry;
  private readonly selectRingGeo: THREE.RingGeometry;

  // Shared materials
  private readonly skinMat: THREE.MeshStandardMaterial;
  private readonly skinMats: THREE.MeshStandardMaterial[];
  private readonly hairMats: THREE.MeshStandardMaterial[];
  private readonly legMats: THREE.MeshStandardMaterial[];
  private readonly breadMat: THREE.MeshStandardMaterial;
  private readonly lanternGlowMat: THREE.MeshStandardMaterial;
  private readonly farmerMat: THREE.MeshStandardMaterial;
  private readonly strawMat: THREE.MeshStandardMaterial;
  private readonly fisherMat: THREE.MeshStandardMaterial;
  private readonly minerMat: THREE.MeshStandardMaterial;
  private readonly helmetMat: THREE.MeshStandardMaterial;
  private readonly woodcutterMat: THREE.MeshStandardMaterial;
  private readonly leatherMat: THREE.MeshStandardMaterial;
  private readonly bakerMat: THREE.MeshStandardMaterial;
  private readonly apronWhiteMat: THREE.MeshStandardMaterial;
  private readonly shopkeeperMat: THREE.MeshStandardMaterial;
  private readonly apronAccentMat: THREE.MeshStandardMaterial;
  private readonly managerMat: THREE.MeshStandardMaterial;
  private readonly goldTrimMat: THREE.MeshStandardMaterial;
  private readonly manMats: THREE.MeshStandardMaterial[];
  private readonly womanMats: THREE.MeshStandardMaterial[];
  private readonly scarfMats: THREE.MeshStandardMaterial[];
  private readonly childMats: THREE.MeshStandardMaterial[];
  private readonly elderMat: THREE.MeshStandardMaterial;
  private readonly policeMat: THREE.MeshStandardMaterial;
  private readonly policeCapMat: THREE.MeshStandardMaterial;
  private readonly caneMat: THREE.MeshStandardMaterial;
  private readonly shadowMat: THREE.MeshBasicMaterial;
  private readonly hitMat: THREE.MeshBasicMaterial;
  private readonly selectRingMat: THREE.MeshBasicMaterial;
  // Owner 2026-12-10 10:27: buildings visible on Redmi 13/Brave but
  // «الناس مختفيه». Same isolation as building bodies: touch people
  // use basic guaranteed-visible materials, no vertex-colour merge.
  readonly basicPeopleMaterials: Array<{ mat: THREE.MeshBasicMaterial; base: THREE.Color }> = [];
  private readonly basicPeopleCache = new WeakMap<THREE.MeshStandardMaterial, THREE.MeshBasicMaterial>();
  private readonly touchSafe: boolean;

  private readonly selectedRingMesh: THREE.Mesh;
  private selectedAgentId: number | null = null;
  private nextAgentId = 1;

  // World data rebuilt from Element 1 building anchors + Element 2 street grid
  private houseSpots: HomeAnchorSpot[] = [];
  private hotelSpots: HomeAnchorSpot[] = [];
  private breakSpots: BreakAnchorSpot[] = [];
  private schoolSpots: BreakAnchorSpot[] = [];
  private gardenSpots: BreakAnchorSpot[] = [];
  private freeStreetCenters: AnchorPoint[] = [];
  private palaceSpot: BreakAnchorSpot = {
    cubeId: 130,
    themeId: 'palace',
    doorstep: { x: 45, z: 49.5 },
    faceTarget: { x: 45, z: 45 },
    approachOffset: { dRow: 1, dCol: 0 },
  };
  private seaCoords: AnchorPoint[] = [];
  // Fix round: validated workSpotPoint cache (the field-worker
  // branch asks every frame; pinch validation scans obstacle
  // rects). Cleared on every sync — the kingdom may have changed.
  private workSpotPointCache = new Map<string, AnchorPoint>();
  private streetGrid: StreetGrid | null = null;
  /** V3.84: kingdom bridges feeding the owner street grid. */
  private bridges: Bridge[] = [];
  /** V3.84 deferred removal: deck kept until occupants leave. */
  private retiringBridgeIds = new Set<number>();
  /** V3.86: carrier bodies on a deck count toward its capacity. */
  private externalDeckOccupants: Array<{ x: number; z: number }> = [];

  /** V3.86: decks removed from the kingdom but kept (mesh + grid)
   * until the citizen on them finishes crossing. */
  public retiringBridges(): Bridge[] {
    return this.bridges.filter((b) => this.retiringBridgeIds.has(b.id));
  }

  /** V3.86: citizen bodies currently on a deck (carrier queue law). */
  public deckOccupantPoints(): Array<{ x: number; z: number }> {
    if (!this.streetGrid) return [];
    return this.agents
      .filter((a) => a.group.visible && !a.insideBuilding
        && bridgeDeckAtPoint(this.streetGrid!, a.x, a.z))
      .map((a) => ({ x: a.x, z: a.z }));
  }
  private streetGridSignature = '';
  private lastCubes: Cube[] = [];
  private lastSatisfaction = 60;
  private lastRoleSignature = '';
  private campAgents = new Map<number, CampAgent>();
  private prevCampResidentIds = new Set<number>();
  private prevCampCubeId: number | null = null;
  private initialCampSyncDone = false;
  // V5 Prompt 1 Element S1: Living Clock + Registry Citizen schedule wiring
  private clockSecondsOfDay: number = CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY;
  private totalMonths = 0;
  private gameDay = 1;
  private lastPopulation = 0;
  private lastStaffedSlots: Set<string> = new Set();
  // Graphics Round 2 (E5): Pharaonic outfit palette state. The engine feeds
  // this from a PURE function of the theme-package selection (complete
  // package only); setPharaonicOutfits recolours the shared garment
  // materials and rebuilds every existing body (perf68 baked colours).
  private pharaonicOutfits = false;
  private paletteBackup: Map<THREE.Material, number> | null = null;
  private lastCitizens: Citizen[] = [];
  // V3.650: working-seat set for visual profession, rebuilt per sync.
  private workingIds: ReadonlySet<number> = new Set();
  private citizenById = new Map<number, Citizen>();
  // Citizen-life round 2: the slice of live game state the AI
  // decision layer's drive computation reads (decisions.ts
  // explainCitizenDrive needs the warehouse food aggregate and the
  // eternal record). Fed from the REAL GameState through
  // WorldEngine (setDriveStateView) — never fabricated here. While
  // null, the AI layer has no live input to speak with and leisure
  // destination choice falls back to the citizen's recorded
  // preference or the always-open palace courtyard.
  private driveStateView: Pick<
    GameState,
    'citizens' | 'cubes' | 'warehouse' | 'population' | 'totalMonths' | 'eternalRecord'
  > | null = null;
  // Citizen-life round 2 (Part 3): routing-failure accounting. Every
  // route that resolves unreachable is counted here (and per agent);
  // the count is the proof surface for the reachability work — a
  // fallback may happen, a disappearance may not.
  public routeFallbackCount = 0;
  private routeFallbacksByAgent = new Map<number, number>();
  // Mega-audit Tier 1 (V1): clinic door anchors (patients route here).
  private clinicSpots: DoorAnchor[] = [];
  // Mega-audit Tier 1 (V5): estates already staged in the world, keyed
  // `${deceasedCitizenId}:${settledMonth}` — a settlement moment is
  // staged at most once.
  private stagedEstateKeys = new Set<string>();
  // Mega-audit Tier 1 (V7): the advisor's figure at the palace — a
  // presentation-only courtier (never a citizen, never counted).
  private advisorAgent: LivingAgent | null = null;
  // V3.2486: every built body registers here with its
  // truthful tints; when the lazy citizen model lands
  // each body swaps procedural -> rig in place (same
  // bodyPivot, routine, heading). Until then, and on
  // load failure, the procedural body IS the citizen.
  private modelBodies = new Map<THREE.Group, {
    rig: CitizenRig | null;
    role: CitizenRoleId;
    agentId: number;
    shirt: number; pants: number; skin: number;
    shemagh: number; woman: boolean;
    prevX: number; prevZ: number; hasPrev: boolean;
  }>();
  private advisorCubeId: number | null = null;
  // V5 Prompt 2 Element 2: Mosque anchors, prayer completion callback & off-screen attendee timers
  // V3.2682: every standing mosque slot of a cube,
  // not one spot per cube — the second slot used
  // to overwrite the first, so a booked slot could
  // not be told from the other slot's mosque.
  private mosqueSpots = new Map<number, BreakAnchorSpot[]>();
  private onPrayerCompleted?: (sessionId: number, citizenId: number) => void;
  private offscreenPrayerTimers = new Map<
    number,
    { sessionId: number; mosqueCubeId: number;
      mosqueSlot: SlotIndex; remaining: number }
  >();
  private offscreenPrayerDispatchedKey: string | null = null;
  // Guards-as-citizens fallout (2026-12-06): while sync() builds the
  // new roster, agents created so far live in a local nextAgents list,
  // NOT in this.agents — dwell-claim checks that scan only this.agents
  // are blind to siblings created moments earlier in the same pass, so
  // two children of one house could claim dwell points 0.02 apart
  // (citizen-life D1). sync() publishes the in-progress roster here so
  // dwellSlotClaimed can see it; it is null outside roster building.
  private rosterInProgress: LivingAgent[] | null = null;
  // Farm-spacing-vision: conversation accounting (probe surface).
  private conversationCheckTimer = 0;
  private conversationsStarted = 0;
  private conversationsEnded = 0;
  // 3-cube vision: body snapshot rebuilt once per update() (town +
  // camp + advisor, with headings) — every walker steers against
  // the same sensed picture, no per-walker allocation.
  private visionBodies: VisionBody[] = [];
  // Separation solver pools (GC hidden cost): bodies + buckets are
  // reused every frame instead of allocated at 60fps.
  private sepBodies: {
    a: LivingAgent | null; camp: CampAgent | null;
    ox: number; oz: number; fx: number; fz: number; moving: boolean;
  }[] = [];
  private sepBuckets = new Map<number, number[]>();

  constructor(blobShadowTexture: THREE.CanvasTexture | null, touchSafe = false) {
    this.touchSafe = touchSafe;
    // Round-1 (E6): the robe is now a torso tunic over separate
    // articulated legs — the old floor-length cone is what read as a "blob".
    // V3.2481 owner/Instinct: at the 32deg camera the front hem
    // edge projects far below its world height and swallows the
    // legs (woman ~1px visible). Narrower + shorter garment so
    // both legs read below the hem; tops unchanged.
    // V3.2481: curved lathe torso (waist, chest,
    // sloped shoulders) instead of a straight
    // cylinder — one shared geometry for every
    // citizen, no model download, no texture.
    const lathe = (pts: [number, number][]) => {
      const g = new THREE.LatheGeometry(
        pts.map(([r, y]) => new THREE.Vector2(r, y)), 14);
      g.scale(1, 1, 0.82);
      return g;
    };
    this.robeGeo = lathe([[0.25,0.54],[0.235,0.66],[0.225,0.78],
      [0.245,0.95],[0.2,1.08],[0.11,1.14]]) as never;
    this.dressConeGeo = lathe([[0.27,0.44],[0.24,0.62],[0.225,0.78],
      [0.24,0.95],[0.19,1.08],[0.11,1.12]]) as never;

    this.headGeo = new THREE.SphereGeometry(0.21, 9, 7);
    this.headGeo.translate(0, 1.12, 0);

    this.turbanGeo = new THREE.CylinderGeometry(0.235, 0.225, 0.14, 8);
    this.turbanGeo.translate(0, 1.26, 0);

    this.strawHatBrimGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.045, 10);
    this.strawHatBrimGeo.translate(0, 1.24, 0);

    this.strawHatTopGeo = new THREE.CylinderGeometry(0.17, 0.23, 0.14, 8);
    this.strawHatTopGeo.translate(0, 1.32, 0);

    this.helmetGeo = new THREE.SphereGeometry(
      0.245,
      9,
      6,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.58
    );
    this.helmetGeo.translate(0, 1.15, 0);

    // Accessories offset slightly outward to clear the torso cleanly
    this.apronGeo = new THREE.BoxGeometry(0.31, 0.34, 0.06);
    this.apronGeo.translate(0, 0.61, 0.26);

    this.packGeo = new THREE.BoxGeometry(0.28, 0.38, 0.17);
    this.packGeo.translate(0, 0.64, -0.33);

    this.headscarfGeo = new THREE.SphereGeometry(
      0.245,
      9,
      6,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.72
    );
    this.headscarfGeo.translate(0, 1.13, -0.02);

    this.caneGeo = new THREE.CylinderGeometry(0.032, 0.026, 0.86, 6);
    this.caneGeo.translate(0.33, 0.43, 0.18);

    // Non-weapon bamboo fishing pole held by the fisher for casting-arm bob animation (Element 3.3)
    this.fishingRodGeo = new THREE.CylinderGeometry(0.014, 0.026, 1.25, 6);
    this.fishingRodGeo.rotateX(Math.PI * 0.38);
    this.fishingRodGeo.translate(0, 0.18, 0.56);

    this.policeCapGeo = new THREE.CylinderGeometry(0.22, 0.23, 0.12, 8);
    this.policeCapGeo.translate(0, 1.28, 0);

    this.capVisorGeo = new THREE.BoxGeometry(0.24, 0.035, 0.15);
    this.capVisorGeo.translate(0, 1.23, 0.19);

    this.basketGeo = new THREE.CylinderGeometry(0.15, 0.115, 0.24, 8);
    this.basketGeo.translate(-0.42, 0.36, 0.04);

    this.collarGeo = new THREE.CylinderGeometry(0.245, 0.27, 0.1, 8);
    this.collarGeo.translate(0, 0.9, 0);

    // Round-1 (E6) articulated humanoid parts. Legs/arms hang from hip/shoulder
    // pivots created per agent; geometries are authored hanging DOWN from the
    // pivot origin so a rotation.x on the pivot swings them naturally.
    this.legGeo = new THREE.CylinderGeometry(0.09, 0.062, 0.56, 10);
    this.legGeo.translate(0, -0.28, 0);
    this.shoeGeo = new THREE.BoxGeometry(0.13, 0.07, 0.23);
    this.shoeGeo.translate(0, -0.545, 0.04);
    this.armGeo = new THREE.CylinderGeometry(0.075, 0.045, 0.54, 10);
    this.armGeo.translate(0, -0.27, 0);
    // V3.2481 jointed limbs: capsule upper/lower
    // segments, shared by every citizen (instanced
    // by geometry reuse + merge, zero download).
    this.thighGeo = new THREE.CapsuleGeometry(0.09, 0.13, 2, 10);
    this.thighGeo.translate(0, -0.14, 0);
    this.shinGeo = new THREE.CapsuleGeometry(0.062, 0.14, 2, 8);
    this.shinGeo.translate(0, -0.13, 0);
    this.upperArmGeo = new THREE.CapsuleGeometry(0.075, 0.16, 2, 10);
    this.upperArmGeo.translate(0, -0.14, 0);
    this.forearmGeo = new THREE.CapsuleGeometry(0.052, 0.15, 2, 8);
    this.forearmGeo.translate(0, -0.13, 0);
    this.shemaghTailGeo = new THREE.ConeGeometry(0.09, 0.34, 6);
    this.shemaghTailGeo.scale(1, 1, 0.35);
    this.shemaghTailGeo.rotateX(Math.PI);
    this.advisorCloakGeo = new THREE.CylinderGeometry(
      0.26, 0.42, 0.78, 14, 1, true, Math.PI * 0.65, Math.PI * 0.7);
    this.advisorCloakGeo.translate(0, 0.72, 0);
    this.advisorStaffGeo = new THREE.CylinderGeometry(0.022, 0.028, 1.0, 8);
    this.advisorStaffGeo.translate(0, -0.32, 0);
    // V3.1255: shoulder mass so the arm grows out of the torso
    // instead of hanging off a cone (mannequin tell in the shot).
    this.shoulderGeo = new THREE.SphereGeometry(0.095, 10, 8);
    this.shoulderGeo.scale(1, 0.82, 1);
    this.handGeo = new THREE.SphereGeometry(0.068, 8, 6);
    this.handGeo.translate(0, -0.6, 0);
    this.beltGeo = new THREE.CylinderGeometry(0.265, 0.275, 0.09, 8);
    this.beltGeo.translate(0, 0.6, 0);
    this.hairGeo = new THREE.SphereGeometry(
      0.218,
      9,
      6,
      0,
      Math.PI * 2,
      0,
      Math.PI * 0.55
    );
    this.hairGeo.translate(0, 1.145, -0.012);
    this.eyeGeo = new THREE.SphereGeometry(0.03, 6, 5);
    this.browGeo = new THREE.BoxGeometry(0.075, 0.02, 0.02);
    this.noseGeo = new THREE.BoxGeometry(0.045, 0.095, 0.055);
    this.mouthGeo = new THREE.BoxGeometry(0.07, 0.016, 0.02);
    this.beardGeo = new THREE.SphereGeometry(0.19, 8, 6);
    this.hairBackGeo = new THREE.SphereGeometry(0.2, 8, 6);
    // V3.497 owner design law: faces never appear — the Arab scarf
    // covers the whole head/face for every citizen and visitor.
    this.scarfCoverGeo = new THREE.SphereGeometry(0.232, 14, 10);
    this.scarfCoverGeo.translate(0, 1.12, 0);
    this.scarfDrapeGeo = new THREE.CylinderGeometry(0.228, 0.3, 0.36, 14);
    this.scarfDrapeGeo.translate(0, 0.9, 0);
    this.agalGeo = new THREE.TorusGeometry(0.225, 0.028, 6, 14);
    this.agalGeo.rotateX(Math.PI / 2);
    this.agalGeo.translate(0, 1.3, 0);
    // Profession tools (work tools only — strictly zero weapons)
    this.toolHandleGeo = new THREE.CylinderGeometry(0.02, 0.024, 0.62, 6);
    this.hoeBladeGeo = new THREE.BoxGeometry(0.17, 0.035, 0.06);
    this.pickHeadGeo = new THREE.BoxGeometry(0.34, 0.045, 0.05);
    this.trayGeo = new THREE.BoxGeometry(0.36, 0.04, 0.26);
    this.breadGeo = new THREE.SphereGeometry(0.075, 7, 5);
    this.breadGeo.scale(1.25, 0.72, 0.9);
    this.bookGeo = new THREE.BoxGeometry(0.2, 0.27, 0.055);
    this.scrollGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.36, 7);
    this.lanternGeo = new THREE.BoxGeometry(0.12, 0.17, 0.12);
    this.logGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.52, 7);
    this.logGeo.rotateZ(Math.PI / 2);

    // Element 5.1: Blob shadow grows 1.1 -> 1.7 plane
    this.shadowGeo = new THREE.PlaneGeometry(2.4, 2.4); // V3.2476 owner/Instinct: no visible shadow
    this.shadowGeo.rotateX(-Math.PI / 2);

    // Element 5.3: Raycast hit cylinder grows to radius 0.95, height 2.9
    this.hitCylinderGeo = new THREE.CylinderGeometry(0.95, 0.95, 2.9, 8);
    this.hitCylinderGeo.translate(0, 1.45, 0);

    // Element 5.1: Selection ring grows 0.9 -> 1.4 outer radius
    this.selectRingGeo = new THREE.RingGeometry(1.0, 1.4, 28);
    this.selectRingGeo.rotateX(-Math.PI / 2);

    this.sharedGeos.push(
      this.robeGeo,
      this.dressConeGeo,
      this.headGeo,
      this.turbanGeo,
      this.strawHatBrimGeo,
      this.strawHatTopGeo,
      this.helmetGeo,
      this.apronGeo,
      this.packGeo,
      this.headscarfGeo,
      this.caneGeo,
      this.fishingRodGeo,
      this.policeCapGeo,
      this.capVisorGeo,
      this.basketGeo,
      this.collarGeo,
      this.legGeo,
      this.shoeGeo,
      this.armGeo,
      this.handGeo,
      this.beltGeo,
      this.hairGeo,
      this.eyeGeo,
      this.browGeo,
      this.noseGeo,
      this.mouthGeo,
      this.beardGeo,
      this.hairBackGeo,
      this.toolHandleGeo,
      this.hoeBladeGeo,
      this.pickHeadGeo,
      this.trayGeo,
      this.breadGeo,
      this.bookGeo,
      this.scrollGeo,
      this.lanternGeo,
      this.logGeo,
      this.shadowGeo,
      this.hitCylinderGeo,
      this.selectRingGeo
    );

    // Distinct role clothing materials (zero weapons)
    this.skinMat = new THREE.MeshStandardMaterial({ color: 0xd2a47c, roughness: 0.85 });
    this.farmerMat = new THREE.MeshStandardMaterial({ color: 0x5c7a44, roughness: 0.88 });
    this.strawMat = new THREE.MeshStandardMaterial({ color: 0xd9b866, roughness: 0.9 });
    this.fisherMat = new THREE.MeshStandardMaterial({ color: 0x2f6d94, roughness: 0.85 });
    this.minerMat = new THREE.MeshStandardMaterial({ color: 0x6b635a, roughness: 0.9 });
    this.helmetMat = new THREE.MeshStandardMaterial({
      color: 0x9b948a,
      roughness: 0.55,
      metalness: 0.3,
    });
    this.woodcutterMat = new THREE.MeshStandardMaterial({ color: 0x7b502c, roughness: 0.9 });
    this.leatherMat = new THREE.MeshStandardMaterial({ color: 0x4b2f19, roughness: 0.86 });
    this.bakerMat = new THREE.MeshStandardMaterial({ color: 0xeee2c4, roughness: 0.88 });
    this.apronWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfbf7ee, roughness: 0.85 });
    this.shopkeeperMat = new THREE.MeshStandardMaterial({ color: 0xe3cca0, roughness: 0.86 });
    this.apronAccentMat = new THREE.MeshStandardMaterial({ color: 0x9c4636, roughness: 0.84 });
    this.managerMat = new THREE.MeshStandardMaterial({ color: 0x243b55, roughness: 0.78 });
    this.goldTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd8ab3d,
      roughness: 0.4,
      metalness: 0.35,
    });

    this.manMats = [
      new THREE.MeshStandardMaterial({ color: 0x9b7e58, roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ color: 0x8a6244, roughness: 0.88 }),
      new THREE.MeshStandardMaterial({ color: 0x6e7855, roughness: 0.88 }),
    ];

    this.womanMats = [
      new THREE.MeshStandardMaterial({ color: 0x9e4c5b, roughness: 0.86 }),
      new THREE.MeshStandardMaterial({ color: 0x4f747b, roughness: 0.86 }),
      new THREE.MeshStandardMaterial({ color: 0xb56d49, roughness: 0.86 }),
      new THREE.MeshStandardMaterial({ color: 0x775a78, roughness: 0.86 }),
    ];

    this.scarfMats = [
      new THREE.MeshStandardMaterial({ color: 0xf2e8d2, roughness: 0.86 }),
      new THREE.MeshStandardMaterial({ color: 0xd9bc84, roughness: 0.86 }),
    ];

    this.childMats = [
      new THREE.MeshStandardMaterial({ color: 0xe8ab3d, roughness: 0.84 }),
      new THREE.MeshStandardMaterial({ color: 0x52a674, roughness: 0.84 }),
      new THREE.MeshStandardMaterial({ color: 0xd96b52, roughness: 0.84 }),
      new THREE.MeshStandardMaterial({ color: 0x4b93ba, roughness: 0.84 }),
    ];

    this.elderMat = new THREE.MeshStandardMaterial({ color: 0xd5d0c4, roughness: 0.9 });
    this.policeMat = new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: 0.78 });
    this.policeCapMat = new THREE.MeshStandardMaterial({ color: 0x142640, roughness: 0.65 });
    this.caneMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2d, roughness: 0.9 });

    // Round-1 (E6): varied skin tones, hair colours and trouser shades, chosen
    // deterministically per citizen variant so a crowd reads as individuals.
    this.skinMats = CITIZEN_SKIN_TONES.map((color, i) =>
      i === 0 ? this.skinMat
        : new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
    // V3.74: hair colour is hashed independently of skin tone.
    this.hairMats = CITIZEN_HAIR_COLORS.map((color) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.92 }));
    this.elderHairMat = new THREE.MeshStandardMaterial({
      color: ELDER_HAIR_COLOR, roughness: 0.92,
    });
    this.eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 0.6 });
    this.mouthMat = new THREE.MeshStandardMaterial({ color: 0x7a463c, roughness: 0.85 });
    this.noseMats = CITIZEN_SKIN_TONES.map((color) =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(color).multiplyScalar(0.8), roughness: 0.85,
      }));
    // Touch face: ONE vertex-coloured basic mesh per person (the
    // parts would cost ~7 draws each on Redmi-class GPUs); night
    // tint rides basicPeopleMaterials like every touch material.
    // Colour is a neutral multiplier under the baked vertex
    // colours (never a near-white part on an unpublished body).
    this.faceBasicMat = new THREE.MeshBasicMaterial({
      color: 0xbcbcbc, vertexColors: true, side: THREE.DoubleSide,
    });
    // V3.2483 touch draw calls: body/limb pivots merge
    // into basic vertex-coloured meshes (face already
    // proves this renders on touch); white multiplier
    // under baked colours, night-tinted like the rest.
    this.touchMergeMat = new THREE.MeshBasicMaterial({
      color: 0xffffff, vertexColors: true, side: THREE.DoubleSide,
    });
    if (this.touchSafe) {
      this.basicPeopleMaterials.push({
        mat: this.faceBasicMat, base: new THREE.Color(0xbcbcbc),
      });
      this.basicPeopleMaterials.push({
        mat: this.touchMergeMat, base: new THREE.Color(0xffffff),
      });
    }
    this.legMats = [
      new THREE.MeshStandardMaterial({ color: 0x4f4237, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: 0x37414d, roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: 0x6b5a43, roughness: 0.9 }),
    ];
    this.breadMat = new THREE.MeshStandardMaterial({ color: 0xd9a860, roughness: 0.82 });
    this.lanternGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffdf9e,
      emissive: 0xe8a430,
      emissiveIntensity: 0.9,
      roughness: 0.4,
    });

    // Element 6.3: Blob shadows larger (1.7 plane) with opacity 0.55
    this.shadowMat = new THREE.MeshBasicMaterial({
      ...(blobShadowTexture ? { map: blobShadowTexture } : {}),
      color: blobShadowTexture ? 0xffffff : 0x221b12,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    this.hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    // Perf68: opacity-0 still costs a draw call per body. material.visible
    // =false skips rendering entirely; Mesh.raycast ignores it, so citizen
    // tapping is unchanged.
    this.hitMat.visible = false;

    this.selectRingMat = new THREE.MeshBasicMaterial({
      color: 0xf2c95e,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });

    this.selectedRingMesh = new THREE.Mesh(this.selectRingGeo, this.selectRingMat);
    this.selectedRingMesh.visible = false;
    this.selectedRingMesh.renderOrder = 22;
    this.group.add(this.selectedRingMesh);

    this.sharedMats.push(
      this.touchMergeMat,
      this.skinMat,
      this.farmerMat,
      this.strawMat,
      this.fisherMat,
      this.minerMat,
      this.helmetMat,
      this.woodcutterMat,
      this.leatherMat,
      this.bakerMat,
      this.apronWhiteMat,
      this.shopkeeperMat,
      this.apronAccentMat,
      this.managerMat,
      this.goldTrimMat,
      ...this.manMats,
      ...this.womanMats,
      ...this.scarfMats,
      ...this.childMats,
      this.elderMat,
      this.policeMat,
      this.policeCapMat,
      this.caneMat,
      ...this.skinMats.slice(1),
      ...this.hairMats,
      this.elderHairMat,
      this.eyeMat,
      this.mouthMat,
      ...this.noseMats,
      this.faceBasicMat,
      ...this.legMats,
      this.breadMat,
      this.lanternGlowMat,
      this.shadowMat,
      this.hitMat,
      this.selectRingMat
    );
    // V3.2486: lazy citizen model, once, after scene
    // start (idle callback inside) — entry never waits
    // on the 83,560-byte download; bodies built before
    // it lands upgrade in place, failure keeps fallback.
    citizenModel.ensureLoaded(() => {
      for (const bodyPivot of this.modelBodies.keys())
        this.attachCitizenModel(bodyPivot);
    });
  }

  // V5 Prompt 8: lazily cached materials for truthful wardrobe colours.
  private wardrobeMats = new Map<number, THREE.MeshStandardMaterial>();

  private wardrobeMaterial(color: number): THREE.Material {
    let mat = this.wardrobeMats.get(color);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({ color, roughness: 0.87 });
      this.wardrobeMats.set(color, mat);
    }
    return mat;
  }

  // Chain Step 3, chain-plan element 5 (leather → shoes): lazily cached
  // materials for the bought pair's leather colour, by band. Same
  // pattern as the wardrobe colours — one material per colour, kept for
  // the agent system's lifetime.
  private shoeLeatherMats = new Map<number, THREE.MeshStandardMaterial>();

  private shoeLeatherMaterial(color: number): THREE.Material {
    let mat = this.shoeLeatherMats.get(color);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({ color, roughness: 0.86 });
      this.shoeLeatherMats.set(color, mat);
    }
    return mat;
  }

  /**
   * V5 Prompt 8 (E5) + V3.352: the robe material a citizen's body
   * should wear. An outfit he actually bought and wears shows on
   * EVERY role — farmer, fisher, miner, woodcutter, baker, miller,
   * police and child included; his profession kit (hat, helmet,
   * apron, cap, tools) still rides on top. Only a citizen with no
   * owned outfit keeps the work-uniform / child garment colour.
   * The colour itself comes from the pure wardrobe mapping, so the
   * body never claims wealth or clothes the citizen does not have.
   */
  private wardrobeRobeMaterial(
    citizen: Citizen | undefined,
    role: CitizenRoleId
  ): THREE.Material | null {
    if (!citizen) return null;
    const render = getCitizenRenderWardrobe(citizen, this.workingIds);
    if (
      !render.wearingOwnedOutfit && (
        role === 'police' ||
        role === 'child' ||
        role === 'farmer' ||
        role === 'fisher' ||
        role === 'miner' ||
        role === 'woodcutter' ||
        role === 'miller' ||
        role === 'baker'
      )
    ) {
      return null; // no owned outfit: work uniform / child garment
    }
    return this.wardrobeMaterial(render.robeColor);
  }

  /** V3.74/V3.87: class trim — gold for the rich, grey for the
   *  fallen — worn on the belt (men/children) or scarf (women) for
   *  EVERY role, uniform workers included, zero extra parts. It is
   *  exactly the accent published to visitors. */
  private wardrobeAccentMaterial(
    citizen: Citizen | undefined,
    _role: CitizenRoleId
  ): THREE.Material | null {
    if (!citizen) return null;
    return this.wardrobeMaterial(getCitizenRenderWardrobe(citizen, this.workingIds).accentColor);
  }

  /** V3.87: identity from the citizen's own record (gender/age/
   *  profession independent axes) — never from the display role. */
  private identityOf(
    citizen: Citizen | null | undefined
  ): CitizenVisualIdentity | undefined {
    return citizen
      ? visualIdentityForCitizen(citizen, this.totalMonths, this.workingIds) : undefined;
  }
  private lookOf(
    citizen: Citizen | null | undefined
  ): CitizenLook | undefined {
    const identity = this.identityOf(citizen);
    return citizen && identity ? citizenLook(citizen.id, identity) : undefined;
  }
  private styleOf(citizen: Citizen | null | undefined): number | undefined {
    return citizen ? getCitizenRenderWardrobe(citizen, this.workingIds).styleVariant % 3 : undefined;
  }
  /** Rebuild key: clothes cycle + identity (age band crossing,
   *  profession change) both re-dress the body in the same sync. */
  private renderKeyOf(citizen: Citizen): string {
    return `${wardrobeRenderKey(citizen, this.workingIds)}:${identityKey(this.identityOf(citizen)!)}`;
  }

  /**
   * V3.74 living face. One spec list drives both render paths:
   * desktop adds standard-material parts that mergeVertexColored
   * folds into the body (zero extra draws); touch adds ONE cached
   * vertex-coloured mesh. look=null (unpublished neighbour) =
   * anatomy only — eyes/nose/mouth, no guessed hair or beard.
   * Women keep hair under the scarf; elders go grey.
   */
  private addFace(
    bodyPivot: THREE.Group,
    agentId: number,
    role: CitizenRoleId,
    look: CitizenLook | null,
    skinIdx: number,
    identity: CitizenVisualIdentity | null = null,
    pharaonic = false,
  ): void {
    // Grey follows the real age band (an elder farmer is grey too),
    // never the display role alone.
    const grey = identity ? identity.ageBand === 'elder' : role === 'elder';
    // Pharaonic package darkens hair to kohl (owner's palette),
    // independent of the visitor kingdom's own package setting.
    const hairColor = grey
      ? ELDER_HAIR_COLOR
      : pharaonic
        ? [0x17110c, 0x1f150d, 0x120d09][(look?.hairIdx ?? 0) % 3]
        : CITIZEN_HAIR_COLORS[look?.hairIdx ?? 0];
    const skin = CITIZEN_SKIN_TONES[skinIdx];
    type Part = {
      geo: THREE.BufferGeometry; x: number; y: number; z: number;
      sx: number; sy: number; sz: number; color: number;
      mat: THREE.Material;
    };
    const hairMat = grey
      ? this.elderHairMat
      : pharaonic
        ? this.wardrobeMaterial(hairColor)
        : this.hairMats[look?.hairIdx ?? 0];
    const scarfMat = this.scarfMats[Math.abs(agentId) % this.scarfMats.length];
    const scarfColor = Math.abs(agentId) % 2 === 0 ? 0xf2e8d2 : 0xd9bc84;
    const parts: Part[] = [
      { geo: this.scarfCoverGeo, x: 0, y: 0, z: 0, sx: 1, sy: 1.08, sz: 1, color: scarfColor, mat: scarfMat },
      { geo: this.scarfDrapeGeo, x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, color: scarfColor, mat: scarfMat },
      { geo: this.agalGeo, x: 0, y: 0, z: 0, sx: 1, sy: 1, sz: 1, color: 0x2b2118, mat: this.eyeMat },
      // V3.2481 shemagh tails beside/behind the
      // covered face — cloth, never features.
      { geo: this.shemaghTailGeo, x: -0.2, y: 0.92, z: -0.04, sx: 1, sy: 1, sz: 1, color: scarfColor, mat: scarfMat },
      { geo: this.shemaghTailGeo, x: 0.2, y: 0.92, z: -0.04, sx: 1, sy: 1, sz: 1, color: scarfColor, mat: scarfMat },
      { geo: this.shemaghTailGeo, x: 0, y: 0.9, z: -0.2, sx: 1.2, sy: 1, sz: 1, color: scarfColor, mat: scarfMat },
    ];
    if (!this.touchSafe) {
      for (const part of parts) {
        const m = new THREE.Mesh(part.geo, part.mat);
        m.position.set(part.x, part.y, part.z);
        m.scale.set(part.sx, part.sy, part.sz);
        m.castShadow = true; // uniform flags so the body merge folds it in
        m.userData.agentId = agentId;
        bodyPivot.add(m);
      }
      return;
    }
    const key = look
      ? `${identity ? `${identity.gender}:${identity.ageBand}` : role}:${skinIdx}:${look.hairIdx}:${look.hairStyle}:${look.beard}`
      : `n:${skinIdx}`;
    let geo = this.faceGeoCache.get(key);
    if (!geo) {
      let verts = 0; let idx = 0;
      const baked = parts.map((part) => {
        const g = part.geo.clone();
        g.applyMatrix4(new THREE.Matrix4().compose(
          new THREE.Vector3(part.x, part.y, part.z),
          new THREE.Quaternion(),
          new THREE.Vector3(part.sx, part.sy, part.sz),
        ));
        verts += g.attributes.position.count;
        idx += g.index ? g.index.count : g.attributes.position.count;
        return { g, color: new THREE.Color(part.color) };
      });
      const position = new Float32Array(verts * 3);
      const normal = new Float32Array(verts * 3);
      const color = new Float32Array(verts * 3);
      const index = new Uint32Array(idx);
      let vOff = 0; let iOff = 0;
      for (const { g, color: c } of baked) {
        const n = g.attributes.position.count;
        position.set(g.attributes.position.array as Float32Array, vOff * 3);
        if (g.attributes.normal) {
          normal.set(g.attributes.normal.array as Float32Array, vOff * 3);
        }
        for (let i = 0; i < n; i++) {
          color[(vOff + i) * 3] = c.r;
          color[(vOff + i) * 3 + 1] = c.g;
          color[(vOff + i) * 3 + 2] = c.b;
        }
        const gi = g.index;
        for (let i = 0; i < (gi ? gi.count : n); i++) {
          index[iOff + i] = (gi ? gi.getX(i) : i) + vOff;
        }
        iOff += gi ? gi.count : n;
        vOff += n;
        g.dispose();
      }
      geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
      geo.setIndex(new THREE.BufferAttribute(index, 1));
      geo.computeBoundingSphere();
      this.faceGeoCache.set(key, geo);
    }
    const face = new THREE.Mesh(geo, this.faceBasicMat);
    face.name = 'citizenFace';
    face.castShadow = false;
    face.frustumCulled = false;
    face.userData.agentId = agentId;
    bodyPivot.add(face);
  }

  /** Perf68: merged per-body geometries must be freed on removal. */
  private removeAgentGroup(group: THREE.Group): void {
    this.releaseModelBody(group);
    disposeMergedGeometries(group);
    this.group.remove(group);
  }

  private createAgentMesh(
    agentId: number,
    role: CitizenRoleId,
    variantIdx: number,
    robeOverride: THREE.Material | null = null,
    // Chain Step 3, chain-plan element 5 (leather → shoes): the colour
    // of the pair the citizen bought (a number), null = barefoot (the
    // feet render in his skin tone), undefined = the legacy leather
    // (agents with no citizen: the advisor, the camp crowd).
    shoeColor?: number | null,
    // V3.51: neighbour body wears his PUBLISHED robe exactly,
    // even for work-uniform roles / pharaonic linen.
    garmentOverride: THREE.Material | null = null,
    // V3.52: unpublished neighbour — neutral scheme that still
    // reads as a citizen (skin arms, dark headgear, separated
    // arm pivots), never one white mass, never guessed colours.
    neutralNeighbour = false,
    // V3.74: class-trim material (belt/scarf) + the citizen's real
    // face. lookOverride undefined = derive from variantIdx (own
    // kingdom), null = unpublished neighbour (anatomy only).
    accentOverride: THREE.Material | null = null,
    lookOverride?: CitizenLook | null,
    // V3.87 explicit identity: undefined = derive from role (own
    // anonymous figures: advisor), null = unknown (unpublished /
    // old-publish neighbour — no gender is guessed, no beard/hair).
    identityOverride?: CitizenVisualIdentity | null,
    // Published trouser colour for a visitor body; undefined =
    // owner's own leg palette by citizen variant.
    legColorOverride?: number | null,
    // Visitor body: owner's published package/style, independent
    // of this kingdom's own package toggle.
    packageOverride?: boolean,
    outfitStyle?: number,
    // V3.2623: real work theme, so the fallback hand tool
    // matches the real action (tend/hammer/saw crews held
    // pickaxe/ledger/hoe by borrowed profession).
    workThemeId?: string
  ): {
    root: THREE.Group;
    bodyPivot: THREE.Group;
    castingPivot: THREE.Group | null;
    limbs: AgentLimbs;
  } {
    const root = new THREE.Group();
    root.userData.agentId = agentId;

    const shadow = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    shadow.position.y = 0.09;
    shadow.renderOrder = 4; // V3.2492 above roads (3)
    if (role === 'child') {
      shadow.scale.setScalar(0.68);
    }
    shadow.userData.agentId = agentId;
    root.add(shadow);

    // Element 5.3: Generous invisible raycast hit cylinder (r=0.95, h=2.9)
    const hitMesh = new THREE.Mesh(this.hitCylinderGeo, this.hitMat);
    hitMesh.userData.agentId = agentId;
    root.add(hitMesh);

    const bodyPivot = new THREE.Group();
    bodyPivot.userData.agentId = agentId;
    const WORKER_ROLES: ReadonlySet<string> = new Set([
      'farmer', 'fisher', 'miner', 'woodcutter', 'baker', 'miller',
      'shopkeeper', 'manager', 'police',
    ]);
    const identity: CitizenVisualIdentity | null =
      identityOverride !== undefined ? identityOverride
      : role === 'woman' ? { gender: 'f', ageBand: 'adult', profession: null }
      : role === 'child' ? { gender: 'm', ageBand: 'child', profession: null }
      : role === 'elder' ? { gender: 'm', ageBand: 'elder', profession: null }
      : WORKER_ROLES.has(role)
        ? { gender: 'm', ageBand: 'adult', profession: role as CitizenProfession }
        : { gender: 'm', ageBand: 'adult', profession: null };
    const look = lookOverride === undefined
      ? (identity ? citizenLook(variantIdx, identity) : null)
      : lookOverride;
    // Element 5.1: Scale every agent mesh x1.6 (child keeps 0.6 relative
    // scale on top); V3.74 adult stature varies per citizen.
    bodyPivot.scale.setScalar(
      (role === 'child' ? ADULT_MESH_SCALE * CHILD_RELATIVE_SCALE : ADULT_MESH_SCALE)
      * (look?.heightScale ?? 1)
    );
    root.add(bodyPivot);

    let castingPivot: THREE.Group | null = null;

    const addPart = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      parent: THREE.Object3D = bodyPivot,
      cast = true
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = cast;
      m.userData.agentId = agentId;
      parent.add(m);
      return m;
    };

    // Round-1 (E6): per-citizen skin tone — head and hands always share it.
    // V3.74: skin/hair/trousers hash independently (no 3-person crowd).
    const skinIdx = look?.skinIdx
      ?? Math.abs(variantIdx) % this.skinMats.length;
    const skinMat = this.skinMats[skinIdx];
    const legMat = legColorOverride !== undefined && legColorOverride !== null
      ? this.wardrobeMaterial(legColorOverride)
      : this.legMats[Math.abs(variantIdx * 7 + 1) % this.legMats.length];

    // Garment (torso clothing mass) per role; headgear/accessories per role.
    // The torso itself is added after the switch so arms can reuse its cloth.
    let garmentGeo: THREE.BufferGeometry = this.robeGeo;
    let garmentMat: THREE.Material =
      this.manMats[variantIdx % this.manMats.length];

    // MERGE COMPOSITION (logic line × graphics line): two wardrobe layers.
    // (1) V5 Prompt 8 per-citizen wardrobe: robeOverride is the truthful
    // colour of the clothes this citizen actually owns (civilian roles
    // only — see wardrobeRobeMaterial). (2) Graphics Round 2 theme-package
    // palette: while the COMPLETE Pharaonic package is applied, the
    // package scheme is the base for EVERY citizen — the shared garment
    // materials are recoloured by setPharaonicOutfits (which rebuilds
    // every existing body), so the per-citizen override is suppressed
    // and the body wears the shared
    // (linen) material. When no complete package is active, the override
    // differentiates citizens exactly as Prompt 8 built it.
    const pharaonic = packageOverride ?? this.pharaonicOutfits;
    const effectiveRobeOverride = pharaonic ? null : robeOverride;
    // Pharaonic accent is gold (collar/scarf/belt), matching the
    // published accent; base accent is the citizen's class trim.
    // A visitor body keeps the owner's published accent material.
    const effectiveAccent = packageOverride !== undefined
      ? accentOverride
      : pharaonic ? this.goldTrimMat : accentOverride;

    // V3.87: garment/headgear from the three identity axes, not one
    // role. An adult/elder woman ALWAYS wears dress + scarf (her
    // class trim); her profession adds its uniform colour, kit and
    // tools on top — a female farmer is a scarfed woman in farmer
    // green with a straw hat and hoe, never a bearded man. An elder
    // worker keeps grey hair; a child never wears a uniform.
    const isWoman = identity?.gender === 'f' && identity.ageBand !== 'child';
    const isChild = identity ? identity.ageBand === 'child' : role === 'child';
    const profession: CitizenProfession | null = identity
      ? identity.profession
      : WORKER_ROLES.has(role) ? role as CitizenProfession : null;
    if (isWoman) garmentGeo = this.dressConeGeo;
    // V3.352: an owned outfit's robe (effectiveRobeOverride, set
    // only for a bought outfit or civilian dress) wins on every
    // profession and on children; the uniform colour is the
    // fallback for a citizen who owns no outfit. Kit parts below
    // (hat/helmet/apron/cap) keep the profession readable.
    garmentMat =
      profession === 'farmer' ? effectiveRobeOverride ?? this.farmerMat
      : profession === 'fisher' ? effectiveRobeOverride ?? this.fisherMat
      : profession === 'miner' ? effectiveRobeOverride ?? this.minerMat
      : profession === 'woodcutter'
        ? effectiveRobeOverride ?? this.woodcutterMat
      : profession === 'baker' ? effectiveRobeOverride ?? this.bakerMat
      // Miller uniform: fixed flour-dusted robe (manMats[1] =
      // 0x8a6244, pharaonic linen 0xe9dcc0) — the exact colour
      // published to visitors, same for women and men.
      : profession === 'miller'
        ? effectiveRobeOverride ?? this.manMats[1]
      : profession === 'police' ? effectiveRobeOverride ?? this.policeMat
      : profession === 'shopkeeper'
        ? effectiveRobeOverride ?? this.shopkeeperMat
      : profession === 'manager'
        ? effectiveRobeOverride ?? this.managerMat
      : isChild
        ? effectiveRobeOverride
          ?? this.childMats[Math.abs(variantIdx) % this.childMats.length]
      : identity?.ageBand === 'elder' || role === 'elder'
        ? effectiveRobeOverride ?? this.elderMat
      : isWoman
        ? effectiveRobeOverride
          ?? this.womanMats[Math.abs(variantIdx) % this.womanMats.length]
        : effectiveRobeOverride
          ?? this.manMats[Math.abs(variantIdx) % this.manMats.length];

    addPart(this.headGeo, skinMat);
    if (isWoman) {
      addPart(this.headscarfGeo, effectiveAccent
        ?? this.scarfMats[Math.abs(variantIdx) % this.scarfMats.length]);
    }
    switch (profession) {
      case 'farmer':
        addPart(this.strawHatBrimGeo, this.strawMat);
        addPart(this.strawHatTopGeo, this.strawMat);
        break;
      case 'fisher': {
        if (!isWoman) addPart(this.turbanGeo, this.strawMat);
        addPart(this.basketGeo, this.strawMat);
        castingPivot = new THREE.Group();
        castingPivot.position.set(0.28, 0.72, 0.14);
        castingPivot.userData.agentId = agentId;
        bodyPivot.add(castingPivot);
        addPart(this.fishingRodGeo, this.caneMat, castingPivot);
        break;
      }
      case 'miner':
        addPart(this.helmetGeo, this.helmetMat);
        break;
      case 'woodcutter':
        addPart(this.packGeo, this.leatherMat);
        break;
      case 'baker':
        addPart(this.apronGeo, this.apronWhiteMat);
        if (!isWoman) addPart(this.turbanGeo, this.apronWhiteMat);
        break;
      case 'miller':
        // Flour-dusted apron + grain basket: the miller's visible kit.
        addPart(this.apronGeo, this.apronWhiteMat);
        addPart(this.basketGeo, this.strawMat);
        break;
      case 'shopkeeper':
        addPart(this.apronGeo, packageOverride !== undefined
          ? this.wardrobeMaterial(pharaonic ? 0x2fa3a0 : 0x9c4636)
          : this.apronAccentMat);
        if (!isWoman) addPart(this.turbanGeo, this.bakerMat);
        break;
      case 'manager':
        addPart(this.collarGeo, this.goldTrimMat);
        if (!isWoman) addPart(this.turbanGeo, this.bakerMat);
        break;
      case 'police':
        addPart(this.policeCapGeo, this.policeCapMat);
        addPart(this.capVisorGeo, this.policeCapMat);
        addPart(this.collarGeo, this.goldTrimMat);
        break;
      default:
        if (isChild) {
          // Hair only; class trim rides the belt below.
        } else if (identity?.ageBand === 'elder' || role === 'elder') {
          if (!isWoman) addPart(this.turbanGeo, this.apronWhiteMat);
          addPart(this.caneGeo, this.caneMat);
          bodyPivot.rotation.x = 0.14;
        } else if (isWoman) {
          addPart(this.basketGeo, this.strawMat);
        } else {
          addPart(this.turbanGeo, neutralNeighbour
            ? this.wardrobeMaterial(0x6b5a44) : this.bakerMat);
        }
        break;
    }

    if (garmentOverride) garmentMat = garmentOverride;
    // Torso clothing mass + waist belt (robe wearers; not dresses/children).
    // V3.74: torso breadth varies per citizen; the belt carries his
    // class trim (gold rich / grey fallen) at zero extra parts.
    const torso = addPart(garmentGeo, garmentMat);
    if (look) {
      torso.scale.x = look.buildScale;
      torso.scale.z = look.buildScale;
    }
    // Belt carries the class trim on robe bodies (men, children,
    // unknown neighbours); dress bodies carry it on the scarf.
    if (garmentGeo === this.robeGeo) {
      const belt = addPart(this.beltGeo, effectiveAccent ?? this.leatherMat);
      if (outfitStyle === 2) belt.scale.y = 1.7; // wide sash style
    }
    this.addFace(bodyPivot, agentId, role, look, skinIdx, identity, pharaonic);

    // Graphics Round 2 (E5): gold collar band of the Pharaonic linen outfit.
    // Built for every robe/dress wearer but VISIBLE only while the complete
    // Pharaonic package is applied (manager/police already wear a gold
    // collar as part of their base uniform, so they are not doubled).
    if (
      role !== 'child' &&
      role !== 'manager' &&
      role !== 'police' &&
      (garmentGeo === this.robeGeo || garmentGeo === this.dressConeGeo)
    ) {
      const collar = addPart(this.collarGeo,
        outfitStyle === 1 && !pharaonic
          ? effectiveAccent ?? this.goldTrimMat : this.goldTrimMat);
      collar.name = 'pharaonicCollar';
      // Visible for the pharaonic package, or as outfit style 1's
      // accent collar in the base package.
      collar.visible = pharaonic || outfitStyle === 1;
    }

    // Articulated legs: hip pivots at y=0.58, geometry hangs down from them
    // Chain Step 3, chain-plan element 5 (leather → shoes): the feet
    // wear the bought pair's leather — or bare skin when the citizen
    // owns no shoes. The shoe geometry is unchanged; only its material
    // tells the truth.
    const shoeMat =
      shoeColor === null
        ? skinMat
        : shoeColor === undefined
          ? this.leatherMat
          : this.shoeLeatherMaterial(shoeColor);
    const makeLeg = (side: -1 | 1): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.13, 0.58, 0);
      pivot.userData.agentId = agentId;
      bodyPivot.add(pivot);
      addPart(this.thighGeo, legMat, pivot);
      const knee = new THREE.Group();
      knee.position.set(0, -0.29, 0);
      knee.userData.agentId = agentId;
      pivot.add(knee);
      addPart(this.shinGeo, legMat, knee);
      const shoe = addPart(this.shoeGeo, shoeMat, knee);
      shoe.position.y = 0.29;
      pivot.userData.knee = knee;
      return pivot;
    };
    // Articulated arms: shoulder pivots, sleeves in the garment's own cloth,
    // hands in the citizen's skin tone
    const makeArm = (side: -1 | 1): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(side * (neutralNeighbour ? 0.34 : 0.32), 1.08, 0);
      pivot.userData.agentId = agentId;
      bodyPivot.add(pivot);
      // V3.52: unpublished neighbour arms are bare skin, visibly
      // separate from the neutral robe (sleeves in robe colour
      // inside the robe silhouette read as no arms at all).
      // V3.2478: sleeve one shade darker than the
      // garment so the swinging arm reads against
      // the torso instead of vanishing into it.
      addPart(this.shoulderGeo, neutralNeighbour ? skinMat : this.sleeveMaterial(garmentMat), pivot);
      addPart(this.upperArmGeo, neutralNeighbour ? skinMat : this.sleeveMaterial(garmentMat), pivot);
      const elbow = new THREE.Group();
      elbow.position.set(0, -0.3, 0);
      elbow.userData.agentId = agentId;
      pivot.add(elbow);
      addPart(this.forearmGeo, neutralNeighbour ? skinMat : this.sleeveMaterial(garmentMat), elbow);
      const hand = addPart(this.handGeo, skinMat, elbow);
      hand.position.y = 0.3;
      pivot.userData.elbow = elbow;
      return pivot;
    };
    const legL = makeLeg(-1);
    const legR = makeLeg(1);
    const armL = makeArm(-1);
    const armR = makeArm(1);
    const limbs: AgentLimbs = { armL, armR, legL, legR,
      elbowL: armL.userData.elbow as THREE.Group,
      elbowR: armR.userData.elbow as THREE.Group,
      kneeL: legL.userData.knee as THREE.Group,
      kneeR: legR.userData.knee as THREE.Group };

    // Profession tools in hand (work tools only — strictly zero weapons).
    // Tools parent into the arm pivot, so they swing with the arm for free.
    const addTool = (
      parent: THREE.Group,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x: number,
      y: number,
      z: number,
      rx = 0
    ) => {
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = true;
      m.userData.agentId = agentId;
      m.position.set(x, y, z);
      m.rotation.x = rx;
      parent.add(m);
      return m;
    };
    switch (fallbackToolFor(role, workThemeId)) {
      case 'hoe':
        // Hoe: handle angled forward from the right hand + iron blade
        addTool(limbs.elbowR!, this.toolHandleGeo, this.caneMat, 0, -0.62, 0.1, 0.5);
        addTool(limbs.elbowR!, this.hoeBladeGeo, this.helmetMat, 0, -0.89, 0.25, 0.5);
        break;
      case 'pickaxe':
        // Pickaxe: handle + cross head (the miner's work tool)
        addTool(limbs.elbowR!, this.toolHandleGeo, this.caneMat, 0, -0.6, 0.06, 0.35);
        addTool(limbs.elbowR!, this.pickHeadGeo, this.helmetMat, 0, -0.85, 0.16, 0.35);
        break;
      case 'tray':
        // Serving tray with two loaves in the left hand
        addTool(limbs.elbowL!, this.trayGeo, this.caneMat, 0, -0.6, 0.1);
        addTool(limbs.elbowL!, this.breadGeo, this.breadMat, -0.08, -0.54, 0.1);
        addTool(limbs.elbowL!, this.breadGeo, this.breadMat, 0.09, -0.54, 0.12);
        break;
      case 'ledger':
        // Ledger book in the left hand
        addTool(limbs.elbowL!, this.bookGeo, this.leatherMat, 0, -0.62, 0.08, -0.25);
        break;
      case 'scroll':
        // Paper scroll in the right hand
        addTool(limbs.elbowR!, this.scrollGeo, this.apronWhiteMat, 0, -0.6, 0.05);
        break;
      case 'lantern':
        // Patrol lantern in the left hand (glows warm)
        addTool(limbs.elbowL!, this.lanternGeo, this.lanternGlowMat, 0, -0.66, 0.05);
        break;
      case 'log':
        // Cut log carried in the left hand
        addTool(limbs.elbowL!, this.logGeo, this.woodcutterMat, 0, -0.58, 0.05);
        break;
      default:
        break;
    }
    if (role === 'fisher') {
      // Right arm raised toward the casting rod (swing skips this arm)
      armR.rotation.x = -0.55;
    } else if (role === 'elder') {
      // Right arm bent onto the cane (swing skips this arm)
      armR.rotation.x = -0.3;
    }

    // Perf68: merge static torso/limb parts into vertex-coloured meshes
    // (one draw per pivot instead of one per part) and freeze part
    // matrices inside their pivots.
    // Limbs/tools live in pivot groups (not direct children) and the
    // pharaonic collar toggles visibility, so both stay unmerged.
    const collarMesh = bodyPivot.getObjectByName('pharaonicCollar');
    const mergeMat = this.touchSafe ? this.touchMergeMat : undefined;
    mergeVertexColored(
      bodyPivot,
      collarMesh ? new Set([collarMesh]) : undefined,
      mergeMat
    );
    for (const pivot of [limbs.armL, limbs.armR, limbs.legL, limbs.legR,
      limbs.elbowL!, limbs.elbowR!, limbs.kneeL!, limbs.kneeR!]) {
      mergeVertexColored(pivot, undefined, mergeMat);
    }
    if (!this.touchSafe) {
      freezeStaticMatrices(root);
    } else {
      // Touch: simplest guaranteed-visible basic material per part,
      // same natural colour, DoubleSide, shadows kept, no merge and
      // no forced emissive. Engine tints basicPeopleMaterials by
      // darkness so night colours stay natural.
      root.traverse((child) => {
        if (!(child as THREE.Mesh).isMesh) return;
        const mesh = child as THREE.Mesh;
        mesh.frustumCulled = false;
        const mat = mesh.material;
        if (mat instanceof THREE.MeshStandardMaterial && !mat.transparent) {
          let basic = this.basicPeopleCache.get(mat);
          if (!basic) {
            const designedGlow =
              mat.emissiveIntensity > 0 && mat.emissive.getHex() !== 0;
            basic = new THREE.MeshBasicMaterial({
              color: designedGlow ? mat.emissive.clone() : mat.color.clone(),
              map: mat.map,
              side: THREE.DoubleSide,
            });
            this.basicPeopleCache.set(mat, basic);
            this.basicPeopleMaterials.push({ mat: basic, base: basic.color.clone() });
          }
          mesh.material = basic;
        }
      });
    }
    // V3.2486: register truthful tints for the model
    // swap (garment = role uniform / owned outfit /
    // dress / child; advisor teal robe + gold shemagh).
    const hexOf = (m: THREE.Material) =>
      (m as THREE.MeshStandardMaterial).color?.getHex() ?? 0x8a6244;
    this.modelBodies.set(bodyPivot, {
      rig: null, role, agentId,
      shirt: hexOf(garmentMat),
      pants: hexOf(legMat),
      skin: hexOf(skinMat),
      shemagh: agentId === ADVISOR_AGENT_ID ? 0xd4af37
        : isWoman ? hexOf(effectiveAccent
            ?? this.scarfMats[Math.abs(variantIdx) % this.scarfMats.length])
        : identity?.ageBand === 'elder' || role === 'elder'
          ? 0xffffff
          // V3.2488: plain white shemagh reads against
          // skin/shirt at ~20px; accent tint vanished.
          : 0xf8f4ea,
      woman: isWoman,
      prevX: 0, prevZ: 0, hasPrev: false,
    });
    this.attachCitizenModel(bodyPivot);
    return { root, bodyPivot, castingPivot, limbs };
  }

  /** V3.2486: swap one procedural body for the model
   *  rig in place. No-op until the lazy load lands
   *  (fallback) and idempotent after. Role kit (hats/
   *  tools) stays fallback-only until hand-bone attach
   *  is measured; role reads by truthful garment tint,
   *  women by dress tint + skirt + scarf shemagh,
   *  children by their 0.6 bodyPivot scale, advisor by
   *  teal + gold shemagh + cloak/staff (keepWithModel). */
  private attachCitizenModel(bodyPivot: THREE.Group): void {
    const entry = this.modelBodies.get(bodyPivot);
    if (!entry || entry.rig) return;
    const rig = citizenModel.createRig({
      agentId: entry.agentId,
      shirt: entry.shirt, pants: entry.pants,
      skin: entry.skin, shemagh: entry.shemagh,
      woman: entry.woman, basic: this.touchSafe,
      fisher: entry.role === 'fisher',
    });
    if (!rig) return;
    entry.rig = rig;
    bodyPivot.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh && !o.userData.keepWithModel)
        mesh.visible = false;
    });
    if (entry.woman) {
      const skirt = new THREE.Mesh(
        this.dressConeGeo,
        citizenModel.materialFor('shirt', entry.shirt, this.touchSafe));
      skirt.scale.y = 0.55;
      skirt.castShadow = true;
      skirt.frustumCulled = false;
      skirt.userData.agentId = entry.agentId;
      skirt.userData.keepWithModel = true;
      bodyPivot.add(skirt);
      if (!rig.materials.includes(skirt.material as THREE.Material))
        rig.materials.push(skirt.material as THREE.Material);
    }
    bodyPivot.add(rig.root);
    if (this.touchSafe) {
      for (const mat of rig.materials) {
        const basic = mat as THREE.MeshBasicMaterial;
        if (!this.basicPeopleMaterials.some((e) => e.mat === basic))
          this.basicPeopleMaterials.push(
            { mat: basic, base: basic.color.clone() });
      }
    }
  }

  /** V3.2486: forget rigs under a removed body (shared
   *  geometry/materials are never disposed here). */
  public releaseModelBody(root: THREE.Object3D): void {
    root.traverse((o) => {
      if (this.modelBodies.has(o as THREE.Group))
        this.modelBodies.delete(o as THREE.Group);
    });
    if (this.modelBodies.has(root as THREE.Group))
      this.modelBodies.delete(root as THREE.Group);
  }

  /** V3.2520: the GLB walk clip bobs its own root; the
   *  procedural bodyPivot bob on top lifted the planted
   *  foot ~0.12u (double bob). Rigged bodies keep the
   *  clip's bob only; fallback bodies keep theirs. */
  private walkBob(bodyPivot: THREE.Group, amp: number): number {
    return this.modelBodies.get(bodyPivot)?.rig ? 0 : amp;
  }

  public hasCitizenRig(bodyPivot: THREE.Group): boolean {
    return !!this.modelBodies.get(bodyPivot)?.rig;
  }

  /** V3.2486: neighbour rig follows his real walk.
   *  V3.2520: cadence from travelled speed + stature,
   *  never an assumed 2 u/s. */
  public updateNeighbourModel(
    bodyPivot: THREE.Group, moving: boolean, dt: number,
    speed = 0,
  ): void {
    const entry = this.modelBodies.get(bodyPivot);
    if (entry?.rig && dt > 0)
      entry.rig.update(dt, moving ? 'walk' : 'idle',
        moving ? speed : 0,
        bodyPivot.scale.y / ADULT_MESH_SCALE);
  }

  /** V3.2486: advance mixers for VISIBLE bodies only
   *  (FPS guard), clip by real displacement speed +
   *  state + role. Teleports (door exits) never walk. */
  private updateModelRigs(dt: number): void {
    if (dt <= 0) return;
    const step = (
      bodyPivot: THREE.Group, x: number, z: number,
      state: string, role: CitizenRoleId, visible: boolean,
      themeId?: string,
      breakThemeId?: string, talking?: boolean,
      atWorkplace?: boolean,
    ) => {
      const entry = this.modelBodies.get(bodyPivot);
      if (!entry?.rig) return;
      const dist = entry.hasPrev
        ? Math.hypot(x - entry.prevX, z - entry.prevZ) : 0;
      entry.prevX = x; entry.prevZ = z; entry.hasPrev = true;
      if (!visible) return;
      const speed = dist > 3 ? 0 : dist / dt;
      entry.rig.update(dt,
        clipForCitizen({ speed, state, role, themeId,
          breakThemeId, talking, atWorkplace: atWorkplace }), speed,
        bodyPivot.scale.y / ADULT_MESH_SCALE);
    };
    for (const a of this.agents) {
      // V3.2627: the rig reads the same real venue and
      // conversation the procedural pose branches read.
      // V3.2777: work clip only at his own work spots
      // (inside/adjacent, mill cap 1.0 + separation slack).
      const atWorkplace = a.state === 'WORKING' && a.workSpot
        ? a.workSpot.workSpots.some((_, idx) => {
            const p = this.workSpotPoint(a, idx);
            return Math.hypot(a.x + a.sepX - p.x,
              a.z + a.sepZ - p.z) <= 1.6;
          })
        : false;
      step(a.bodyPivot, a.x + a.sepX, a.z + a.sepZ, a.state, a.role,
        a.group.visible && !a.insideBuilding, a.workSpot?.themeId,
        a.activeBreakSpot?.themeId,
        a.conversationPartnerId !== null, atWorkplace);
    }
    for (const c of this.campAgents.values())
      step(c.bodyPivot, c.x + c.sepX, c.z + c.sepZ,
        // V3.2630: camp dwell rests like a waiting town
        // dweller; ON_BREAK with no venue idled the rig.
        c.mode === 'CAMPING' ? 'WAITING' : 'TO_WORK',
        c.role, c.group.visible);
    if (this.advisorAgent)
      step(this.advisorAgent.bodyPivot,
        this.advisorAgent.x, this.advisorAgent.z,
        'WAITING', 'manager', this.advisorAgent.group.visible);
  }


  /**
   * V3.51 (owner screenshot V3.50: neighbour people were white
   * featureless capsules, only his own kingdom worked right):
   * a neighbour citizen is built by the SAME createAgentMesh as
   * the owner's citizens — head/skin/arms/legs/shoes/headgear/
   * tools, same scale. Published appearance = his real robe/
   * accent/skin/shoes/role exactly. Unpublished = one neutral
   * undyed cloth on the same full body for everyone (declared
   * in the visit banner), never per-person guessed colours.
   */
  public createNeighbourBody(
    appearance: CitizenAppearance | null,
    variantIdx: number,
  ): {
    root: THREE.Group;
    bodyPivot: THREE.Group;
    limbs: AgentLimbs;
    role: CitizenRoleId;
  } {
    const NEUTRAL_CLOTH = 0xa08b6d; // V3.52 mid neutral, not near-white
    const role = (appearance?.role ?? 'man') as CitizenRoleId;
    const skinTones = [0xd2a47c, 0xbd8c5f, 0x8a5f3d];
    const variant = appearance
      ? Math.max(0, skinTones.indexOf(appearance.skin))
      : 0;
    void variantIdx;
    const robeMat = this.wardrobeMaterial(appearance?.robe ?? NEUTRAL_CLOTH);
    // V3.87: his published identity exactly (female farmer =
    // scarf + dress + uniform, no beard). No identity published =
    // unknown: profession kit + neutral anatomy, gender unguessed.
    const identity: CitizenVisualIdentity | null =
      appearance?.gender && appearance.ageBand
        ? {
            gender: appearance.gender,
            ageBand: appearance.ageBand,
            profession: appearance.profession ?? null,
          }
        : null;
    const built = this.createAgentMesh(
      -1, role, variant, robeMat,
      appearance ? appearance.shoes : 0x5a4632,
      robeMat,
      !appearance,
      // Published accent exactly, on belt/scarf as the owner wears
      // it (no extra visitor-only collar). Unpublished: dark
      // neutral trim separating head from torso, declared.
      this.wardrobeMaterial(appearance ? appearance.accent : 0x6b5a44),
      // His published face exactly; an old publish without a lawful
      // look renders anatomy only, never guessed.
      appearance?.look ? { ...appearance.look, skinIdx: variant } : null,
      identity,
      appearance?.legs ?? 0x4f4237,
      appearance ? appearance.pharaonic === true : undefined,
      appearance?.style,
    );
    return { root: built.root, bodyPivot: built.bodyPivot, limbs: built.limbs, role };
  }

  private sleeveMatCache = new WeakMap<THREE.Material, THREE.Material>();

  /** V3.2478: same cloth, one shade darker, cached
   * per source material so rebuilds never leak. */
  private sleeveMaterial(garment: THREE.Material): THREE.Material {
    const src = garment as THREE.MeshStandardMaterial;
    const cached = this.sleeveMatCache.get(garment) as
      THREE.MeshStandardMaterial | undefined;
    if (cached) {
      // Pharaonic recolour mutates shared garment
      // colours; re-sync so sleeves never go stale.
      if (cached.color && src.color)
        cached.color.copy(src.color).multiplyScalar(0.78);
      return cached;
    }
    const clone = garment.clone() as THREE.MeshStandardMaterial;
    if (clone.color) clone.color.multiplyScalar(0.78);
    this.sleeveMatCache.set(garment, clone);
    return clone;
  }

  /** V3.51: neighbour walk animation = owner's limb swing.
   *  V3.2635: with dt, the neighbour carries the owner's
   *  gaitBlend — swing ramps in on resume, settles over
   *  ~0.2s at a doorstep pause instead of snapping to
   *  exact rest in one frame, then breathes in the
   *  owner's 'rest' pose for the rest of the pause (the
   *  fallback body has no idle clip; it froze frozen).
   *  Returns the next blend. No dt = legacy instant
   *  contract (v351/v352 guards). */
  public swingNeighbourLimbs(
    limbs: AgentLimbs, role: CitizenRoleId, phase: number,
    moving: boolean, dt = 0,
    blend = moving ? 1 : 0, idlePhase = 0,
  ): number {
    if (!(dt > 0)) {
      if (moving) this.swingLimbs(limbs, role, phase);
      else this.resetLimbs(limbs, role);
      return moving ? 1 : 0;
    }
    const next = gaitBlendStep(
      Math.max(0, Math.min(1, blend)), moving ? 1 : 0, dt);
    // Settle uses the owner's settleLimbs scale; the
    // rest pose fades in as the blend leaves, so pause
    // and resume are both continuous, never a snap.
    const scale = moving
      ? next : (0.3 + 0.7 * next) * next;
    this.swingLimbs(limbs, role, phase, 0.55, 0.38, scale);
    const restW = 1 - next;
    if (restW > 0) {
      const rest = actionPose('rest', idlePhase);
      const lerp = (cur: number, to: number) =>
        cur + (to - cur) * restW;
      limbs.armL.rotation.x = lerp(limbs.armL.rotation.x, rest.armL);
      limbs.legL.rotation.x = lerp(limbs.legL.rotation.x, rest.legL);
      limbs.legR.rotation.x = lerp(limbs.legR.rotation.x, rest.legR);
      // Fisher rod / elder cane arm keeps its built pose.
      if (role !== 'fisher' && role !== 'elder')
        limbs.armR.rotation.x =
          lerp(limbs.armR.rotation.x, rest.armR);
      else
        limbs.armR.rotation.x = role === 'fisher' ? -0.55 : -0.3;
    }
    return next;
  }

  // Round-1 (E6): walk-cycle limb swing in counterphase. The fisher's rod arm
  // and the elder's cane arm keep their built pose; all other arms swing.
  // Citizen-life round 2: ampScale carries the citizen's own gait
  // character (gaitAmp) and the eased speed blend, so the swing
  // breathes with his actual pace instead of snapping on/off.
  private swingLimbs(
    limbs: AgentLimbs,
    role: CitizenRoleId,
    phase: number,
    legAmp = 0.55,
    armAmp = 0.38,
    ampScale = 1
  ): void {
    const s = Math.sin(phase);
    // V3.1251 gait life (merged): knee-lift asymmetry + body sway.
    // V3.1255 human gait readable from afar: hipRoll toward the
    // stance leg, shoulderRoll countering it, arms hanging slightly
    // outward and breathing with the stride — a person, not a
    // mannequin sliding on two sticks.
    const gaitLift = Math.max(0, Math.cos(phase)) * 0.16 * ampScale;
    const hipRoll = s * 0.045 * ampScale;
    const shoulderRoll = -s * 0.03 * ampScale;
    limbs.legL.rotation.x = s * legAmp * ampScale + gaitLift;
    limbs.legR.rotation.x = -s * legAmp * ampScale + Math.max(0, -Math.cos(phase)) * 0.16 * ampScale;
    limbs.legL.rotation.z = hipRoll;
    limbs.legR.rotation.z = hipRoll;
    // V3.2481 knees bend in swing phase only,
    // elbows counter-swing — a walking person.
    if (limbs.kneeL) limbs.kneeL.rotation.x =
      (0.12 + 0.55 * Math.max(0, Math.sin(phase - 0.9))) * ampScale;
    if (limbs.kneeR) limbs.kneeR.rotation.x =
      (0.12 + 0.55 * Math.max(0, Math.sin(phase + Math.PI - 0.9))) * ampScale;
    if (limbs.elbowL) limbs.elbowL.rotation.x =
      -0.3 - 0.2 * s * ampScale;
    if (limbs.elbowR && role !== 'fisher' && role !== 'elder')
      limbs.elbowR.rotation.x = -0.3 + 0.2 * s * ampScale;
    limbs.armL.rotation.x = -s * armAmp * ampScale;
    limbs.armL.rotation.z = -0.14 - Math.max(0, s) * 0.05 * ampScale + shoulderRoll;
    if (role !== 'fisher' && role !== 'elder') {
      limbs.armR.rotation.x = s * armAmp * ampScale;
      limbs.armR.rotation.z = 0.14 + Math.max(0, -s) * 0.05 * ampScale + shoulderRoll;
    }
  }

  private resetLimbs(limbs: AgentLimbs, role: CitizenRoleId): void {
    limbs.legL.rotation.x = 0;
    limbs.legR.rotation.x = 0;
    limbs.legL.rotation.z = 0;
    limbs.legR.rotation.z = 0;
    limbs.armL.rotation.x = 0;
    if (limbs.kneeL) limbs.kneeL.rotation.x = 0.06;
    if (limbs.kneeR) limbs.kneeR.rotation.x = 0.06;
    if (limbs.elbowL) limbs.elbowL.rotation.x = -0.22;
    if (limbs.elbowR) limbs.elbowR.rotation.x = -0.22;
    limbs.armL.rotation.z = -0.14;
    limbs.armR.rotation.z = 0.14;
    limbs.armR.rotation.x =
      role === 'fisher' ? -0.55 : role === 'elder' ? -0.3 : 0;
  }

  /**
   * Citizen-life round 2: when a citizen stops, his limbs SETTLE —
   * the gait intensity (gaitBlend) decays over ~0.2s while the swing
   * continues at the decaying amplitude, then the limbs come fully
   * to rest. Replaces the old instant resetLimbs snap, one of the
   * mannequin tells (legs froze mid-stride the frame he arrived).
   */
  private settleLimbs(a: LivingAgent, dt: number): void {
    if (a.gaitBlend > 0.02) {
      a.gaitBlend = Math.max(0, a.gaitBlend - dt * 5);
      const scale = a.gaitAmp * (0.3 + 0.7 * a.gaitBlend) * a.gaitBlend;
      this.swingLimbs(a.limbs, a.role, a.walkPhase, 0.55, 0.38, scale);
      if (a.gaitBlend <= 0.02) this.resetLimbs(a.limbs, a.role);
    } else {
      this.resetLimbs(a.limbs, a.role);
    }
  }

  /**
   * Citizen-life round 2 — Part 1: SEPARATION (owner, 2026-12-05:
   * «الشخصيات بيدخلوا في بعض يخبطوا»). Before this pass, citizens
   * had NO mutual avoidance at all: two bodies could occupy the same
   * point (measured: pairs at distance 0, sustained overlaps of
   * 400+ seconds at shared doorsteps).
   *
   * Method (visual layer only — logical positions never change):
   * bodies are bucketed on a coarse spatial grid (3-unit cells, 3x3
   * neighbourhood — never an O(n^2) town scan). Inside a personal
   * radius of 1.05 units each body earns a push: radially away from
   * the neighbour, biased to the citizen's own RIGHT when the two
   * are oncoming (so a street passes on consistent sides, on top of
   * round 1's lane offsets), and — when someone blocks the path
   * head-on — a yield: yieldFactor drops toward 0.25 and the walk
   * branch slows/stops instead of pushing through him. Camp
   * residents and the advisor count as standing obstacles.
   *
   * The target offset is validated exactly like round 1's lane
   * offsets (isSegmentClear against water and building footprints):
   * full step, half step, either perpendicular, or nothing — if no
   * valid step exists the citizen yields in place rather than
   * clipping through a wall or a neighbour. The offset eases in/out
   * (dt*7 smoothing), so nobody teleports or jitters.
   */
  /**
   * Crowding fix: footprint test against only the 3x3 cells around
   * the point (phone-cheap; the full-map scan per separation
   * candidate would cost more than the separation itself).
   */
  /**
   * The one field cube this agent may enter right now: his own
   * workplace field, and only while actually working it or walking
   * to/from that work (TO_WORK / WORKING). On break, at home, on
   * patrol — even his own field is closed to him (owner law:
   * «غير المزارعين» working that land, not owning a job title).
   */
  private ownFieldCubeId(a: LivingAgent): number | undefined {
    if (!a.workSpot || !WALKABLE_FIELD_THEMES.has(a.workSpot.themeId)) {
      return undefined;
    }
    if (a.state !== 'WORKING' && a.state !== 'TO_WORK') return undefined;
    return a.workSpot.cubeId;
  }

  private pointInFootprintNear(
    x: number,
    z: number,
    allowedFieldCubeId?: number
  ): boolean {
    // Perf: exact spatial-bucket equivalent (streetPathing) — the
    // old 3x3 scan allocated a themes array + centre + rect object
    // per building per call, and separation calls this up to
    // 8 candidates x 2 passes x every body every frame.
    if (this.streetGrid) {
      return pointInFootprintBucket(
        this.streetGrid, x, z, allowedFieldCubeId
      );
    }
    const cell = worldToCell(x, z);
    if (!cell) return false;
    for (let r = cell.row - 1; r <= cell.row + 1; r++) {
      for (let c = cell.col - 1; c <= cell.col + 1; c++) {
        if (r < 0 || r >= 12 || c < 0 || c >= 12) continue;
        const cube = this.lastCubes[r * 12 + c];
        if (!cube || cube.owner !== 'player') continue;
        const center = cellToWorldCenter(cube.row, cube.col);
        const themes: Array<[0 | 1, ThemeId | null]> = [
          [0, cube.themeId],
          [1, cube.secondThemeId],
        ];
        for (const [slot, themeId] of themes) {
          if (!themeId || themeId === 'sea') continue;
          if (
            WALKABLE_FIELD_THEMES.has(themeId) &&
            cube.id === allowedFieldCubeId
          ) {
            continue;
          }
          const rect = getBuildingFootprintRect(
            themeId,
            THEMES[themeId].footprint,
            slot,
            center
          );
          if (isPointInRect(x, z, rect, -0.02)) return true;
        }
      }
    }
    return false;
  }


  /**
   * Motion2 fix: milling. A visible stationary citizen (leisure
   * dwell, doorstep rest, play pause, doorstep worker) walks slowly
   * to a nearby personal point every few seconds — people at a
   * market, mosque door or farm frontage shift, browse and chat;
   * they do not stand as statues for a 40-105s dwell (owner device
   * proof: «الحركه وقفت خالص»). The point is lawful (segment-clear,
   * never footprint/water/corridor-pinch) and keeps >=1.15u from
   * every other standing body and dwell claim, so milling spreads
   * a crowd instead of re-knotting it. Returns true while walking.
   */
  private stepMill(a: LivingAgent, dt: number): boolean {
    if (!a.group.visible || a.insideBuilding || !this.streetGrid) return false;
    // V3.2749 quiet wait: a citizen whose road is closed
    // stands calmly (rest pose) instead of pacing mill
    // steps around the blockage all night.
    if (a.state === 'WAITING' && !a.pathReachable) {
      a.millTarget = null;
      return false;
    }
    if (a.millTarget) {
      const dx = a.millTarget.x - a.x;
      const dz = a.millTarget.z - a.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.12) {
        a.prevMillTarget = a.millTarget; // owner 16:48 anti-loop memory
        a.millTarget = null;
        a.millTimer = 2.4 + visualRandom() * 1.4; // owner 16:48: settle at the point, no perpetual loop
        return false;
      }
      const step = Math.min(dist, a.speed * 0.85 * a.paceFactor * dt); // V3.2480
      a.x += (dx / dist) * step;
      a.z += (dz / dist) * step;
      a.walkPhase += step * gaitPhasePerUnit(a.role) * a.gaitStride;
      a.gaitBlend = gaitBlendStep(a.gaitBlend, 0.85, dt) // V3.2480 stride matches pace;
      const groundY = this.getLandHeight(a.x, a.z);
      const bob = this.walkBob(a.bodyPivot, Math.abs(Math.sin(a.walkPhase)) * gaitBobAmp(a.role) * a.gaitBob * a.gaitBlend);
      a.group.position.set(a.x, groundY, a.z);
      a.bodyPivot.position.y = bob; // V3.2515 shadow stays grounded
      a.group.rotation.y = turnToward(a.group.rotation.y, Math.atan2(dx, dz), dt);
      this.swingLimbs(a.limbs, a.role, a.walkPhase, 0.55, 0.38, a.gaitAmp * a.gaitBlend);
      return true;
    }
    // Crowded-area avoidance: someone stands inside personal space
    // — when the mill timer next fires, accept a nearer-clearance
    // target (1.1u instead of 1.35u below) so a crowded dweller can
    // still shift away; the timer itself still gates departure.
    let nearest = Infinity;
    for (const o of this.agents) {
      if (o === a || !o.group.visible || o.insideBuilding) continue;
      nearest = Math.min(nearest, Math.hypot(o.x + o.sepX - a.x, o.z + o.sepZ - a.z));
    }
    // Limbs settle after arrival before any milling step. Decay
    // here too: doorstep WORKING never calls settleLimbs, so a
    // mill walk's gaitBlend would block milling forever.
    if (a.gaitBlend > 0.15) {
      this.settleLimbs(a, dt);
      return false;
    }
    // V1.3 (owner: «ناس بتتجمع في نفس المكان ويقفوا وبيخبطوا»):
    // a dweller inside someone's personal space does not wait out
    // the leisurely mill timer standing in the knot — he escapes
    // now, unless this is an intended conversation meeting.
    const crowdedEscape = nearest < 1.0 && a.conversationPartnerId === null;
    a.millTimer -= dt;
    if (a.millTimer > 0 && !crowdedEscape) return false;
    a.millTimer = crowdedEscape ? 0.3 : 3.4 + visualRandom() * 2.6; // owner 16:48 lag deeper7: calmer mill retry, less search churn
    if (a.state === 'WORKING' && a.workSpot) a.millAnchor = this.workSpotPoint(a, a.workSpotIdx);
    else if (!a.millAnchor) a.millAnchor = { x: a.x, z: a.z };
    const baseAng = deterministicUnit(a.id * 197 + 31) * Math.PI * 2 +
      visualRandom() * Math.PI * 2;
    let best: AnchorPoint | null = null;
    let bestClearance = 0;
    const millAction = a.state === 'WORKING'
      ? actionForRole(a.role, a.workSpot?.themeId) : undefined;
    for (const r of millRadii(a.state, crowdedEscape, millAction, a.workSpot?.themeId)) {
      for (let k = 0; k < 4; k++) { // owner 16:48 lag deeper2: fewer mill candidates, same lawful checks
        const ang = baseAng + (k * Math.PI) / 2;
        const cx = a.x + Math.cos(ang) * r;
        const cz = a.z + Math.sin(ang) * r;
        // Stay at his place: milling is local, never a drift away
        // from the workplace / venue / doorstep he belongs to.
        if (Math.hypot(cx - a.millAnchor.x, cz - a.millAnchor.z) > millAnchorCap(a.state, crowdedEscape, millAction, a.workSpot?.themeId)) continue;
        if (!millTargetBreaksLoop(a.prevMillTarget, cx, cz)) continue; // owner 16:48: no A-B-A loop
        if (this.overWater(cx, cz)) continue;
        if (this.pointInFootprintNear(cx, cz, this.ownFieldCubeId(a))) continue;
        if (isCorridorPinchPoint(this.streetGrid, cx, cz)) continue;
        if (
          !isSegmentClear(
            this.streetGrid, a.x, a.z, cx, cz, undefined, this.ownFieldCubeId(a)
          )
        ) continue;
        // No corner-cutting through a footprint on the mill walk.
        let cutsFootprint = false;
        for (const f of [0.25, 0.5, 0.75]) {
          const mx = a.x + (cx - a.x) * f;
          const mz = a.z + (cz - a.z) * f;
          if (
            this.pointInFootprintNear(mx, mz, this.ownFieldCubeId(a)) ||
            this.overWater(mx, mz)
          ) {
            cutsFootprint = true;
            break;
          }
        }
        if (cutsFootprint) continue;
        let clearance = Infinity;
        for (const o of this.agents) {
          if (o === a) continue;
          if (o.millTarget) clearance = Math.min(clearance, Math.hypot(o.millTarget.x - cx, o.millTarget.z - cz));
          if (!o.group.visible || o.insideBuilding) continue;
          clearance = Math.min(clearance, Math.hypot(o.x + o.sepX - cx, o.z + o.sepZ - cz));
        }
        for (const c of this.campAgents.values()) {
          clearance = Math.min(clearance, Math.hypot(c.x + c.sepX - cx, c.z + c.sepZ - cz));
        }
        if (clearance >= 1.55) { best = { x: cx, z: cz }; bestClearance = clearance; break; }
        if (clearance > bestClearance) { bestClearance = clearance; best = { x: cx, z: cz }; }
      }
      if (best && bestClearance >= 1.55) break;
    }
    // Crowded escape accepts any lawful point clearly emptier than
    // where he stands, so he never stays frozen in the knot just
    // because no perfect 1.45u slot exists.
    if (best && bestClearance >= millAcceptClearance(crowdedEscape, nearest)) a.millTarget = best;
    return false;
  }

  /**
   * Genuine visual conversation (owner, 2026-12-07): the monthly
   * conversation engine (game/conversations.ts) has NO visual pair
   * state, so this is the narrowest honest version — a real paired
   * meeting state in the visual layer. Two adults already dwelling
   * near each other (leisure/home, never working/patrolling/
   * walking) may stop and talk: they approach to speaking
   * distance, face each other for a few seconds, then part and
   * personal spacing resumes. Random proximity is never relabelled
   * a conversation: the pair, the approach, the facing and the
   * ending are all explicit state, counted for the probe.
   */
  private updateConversations(dt: number): void {
    for (const a of this.agents) {
      a.conversationCooldown = Math.max(0, a.conversationCooldown - dt);
      if (a.conversationPartnerId === null) continue;
      const partner = this.agents.find((o) => o.id === a.conversationPartnerId);
      const valid =
        partner !== undefined &&
        partner.conversationPartnerId === a.id &&
        a.group.visible && partner.group.visible &&
        !a.insideBuilding && !partner.insideBuilding &&
        (a.state === 'ON_BREAK' || a.state === 'AT_HOME') &&
        (partner.state === 'ON_BREAK' || partner.state === 'AT_HOME');
      // V3.1069: the timer is talk time, not approach time. A pair
      // may form up to 7u apart and stroll in at 0.4 pace, which
      // alone can eat the whole 7s — the pair then parted at ~1.5u
      // having never spoken. Count down only once they stand at
      // speaking distance; a blocked approach still ends when a
      // side's state changes (validity above).
      if (
        partner !== undefined &&
        Math.hypot(partner.x - a.x, partner.z - a.z) <=
          CONVERSATION_SPEAKING_DISTANCE + 0.08
      ) {
        a.conversationTimer -= dt;
      } else if (partner !== undefined) {
        // Blocked approach must still end: slow drain caps a
        // never-arriving pair instead of standing statue-still.
        a.conversationTimer -= dt; // V3.3072 blocked approach parts within talk window
      }
      if (!valid || a.conversationTimer <= 0) {
        if (partner && partner.conversationPartnerId === a.id) {
          partner.conversationPartnerId = null;
          partner.conversationCooldown = conversationCooldownSeconds();
          if (a.id < partner.id) this.conversationsEnded++;
        }
        a.conversationPartnerId = null;
        a.conversationCooldown = conversationCooldownSeconds();
      }
    }
    this.conversationCheckTimer -= dt;
    if (this.conversationCheckTimer > 0 || !this.streetGrid) return;
    this.conversationCheckTimer = 1;
    const eligible = this.agents.filter(
      (a) =>
        a.group.visible && !a.insideBuilding &&
        (a.state === 'ON_BREAK' || a.state === 'AT_HOME') &&
        a.role !== 'child' && a.role !== 'police' &&
        a.conversationPartnerId === null &&
        a.conversationCooldown <= 0 &&
        a.stateTimer > 10 &&
        a.millTarget === null
    );
    for (let i = 0; i < eligible.length; i++) {
      for (let j = i + 1; j < eligible.length; j++) {
        const a = eligible[i];
        const b = eligible[j];
        if (a.conversationPartnerId !== null || b.conversationPartnerId !== null) continue;
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        if (d < 1.3 || d > 7) continue;
        if (!isSegmentClear(this.streetGrid, a.x, a.z, b.x, b.z)) continue;
        if (visualRandom() > 0.35) continue;
        a.conversationPartnerId = b.id;
        b.conversationPartnerId = a.id;
        a.conversationTimer = conversationTalkSeconds();
        b.conversationTimer = conversationTalkSeconds();
        a.millTarget = null;
        b.millTarget = null;
        this.conversationsStarted++;
      }
    }
  }

  /** Approach/stand at speaking distance with the partner. */
  private stepConversation(a: LivingAgent, dt: number): boolean {
    if (a.conversationPartnerId === null) return false;
    const partner = this.agents.find((o) => o.id === a.conversationPartnerId);
    if (!partner) return false;
    const dx = partner.x - a.x;
    const dz = partner.z - a.z;
    const dist = Math.hypot(dx, dz);
    if (dist > CONVERSATION_SPEAKING_DISTANCE + 0.08) {
      const step = Math.min(
        dist - CONVERSATION_SPEAKING_DISTANCE,
        a.speed * 0.4 * a.paceFactor * dt
      );
      const nx = a.x + (dx / dist) * step;
      const nz = a.z + (dz / dist) * step;
      if (
        !this.pointInFootprintNear(nx, nz) &&
        !isPointOverWater(nx, nz, this.seaCoords)
      ) {
        a.x = nx;
        a.z = nz;
        a.walkPhase += step * gaitPhasePerUnit(a.role) * a.gaitStride;
        a.gaitBlend = gaitBlendStep(a.gaitBlend, 0.85, dt) // V3.2480 stride matches pace;
        const groundY = this.getLandHeight(a.x, a.z);
        // V3.2640: the approach walk renders its bob
        // like every other walk (main/field/mill/camp);
        // it slid flat after the frame reset. walkBob
        // keeps rig bodies on the clip's own bob only.
        const bob = this.walkBob(a.bodyPivot,
          Math.abs(Math.sin(a.walkPhase)) *
          gaitBobAmp(a.role) * a.gaitBob * a.gaitBlend);
        a.group.position.set(a.x, groundY, a.z);
        a.bodyPivot.position.y = bob;
        this.swingLimbs(a.limbs, a.role, a.walkPhase, 0.55, 0.38, a.gaitAmp * a.gaitBlend);
      }
    } else {
      // V3.2479: talking is an action — gesture, nod,
      // shift weight. The talk pose used to sit in an
      // update else-branch this function always
      // pre-empted (returns true for any partner), so
      // speakers froze mid-stride for the whole talk.
      a.workPhase += dt * 3.6;
      const talkPose = actionPose('talk', a.workPhase + a.id);
      a.limbs.armL.rotation.x = talkPose.armL;
      a.limbs.armR.rotation.x = talkPose.armR;
      a.limbs.legL.rotation.x = talkPose.legL;
      a.limbs.legR.rotation.x = talkPose.legR;
      a.bodyPivot.rotation.x = talkPose.bodyX + a.stoop;
      a.bodyPivot.rotation.z = talkPose.bodyZ;
      // V3.2640: render the designed talk lift —
      // talkPose.bob was discarded after the frame
      // reset, like WORKING bob before V3.2639.
      a.bodyPivot.position.y = talkPose.bob;
    }
    a.group.rotation.y = turnToward(a.group.rotation.y, Math.atan2(dx, dz), dt);
    return true;
  }

  /** Conversation accounting for probes (started/ended pairs). */
  public getConversationStats(): { started: number; ended: number } {
    return { started: this.conversationsStarted, ended: this.conversationsEnded };
  }

  private applySeparation(dt: number): void {
    if (!this.streetGrid) return;
    // Crowding fix: personal radius must cover the RENDERED body
    // (robe diameter ~0.99, dress 1.47, hat 1.25 at ADULT_MESH_SCALE
    // 1.6) — at R=1.05 bodies that never "overlapped" (d<0.7) still
    // stood visually glued (measured contact d<1.0: ~2,600-3,000
    // pair-seconds/day in a 44-citizen kingdom).
    // Farm-spacing-vision: permanent personal space, sensed early
    // (vision field) and held in walking/standing/work/milling —
    // R widened 1.3 -> 1.6 with the deadband at PERSONAL_SPACE.
    const R = 1.75;
    const CELL = 3;
    const bodies = this.sepBodies;
    let bodyCount = 0;
    const putBody = (
      a: LivingAgent | null, camp: CampAgent | null,
      ox: number, oz: number, fx: number, fz: number, moving: boolean
    ) => {
      const b = bodies[bodyCount] ??
        (bodies[bodyCount] = { a, camp, ox, oz, fx, fz, moving });
      b.a = a; b.camp = camp; b.ox = ox; b.oz = oz;
      b.fx = fx; b.fz = fz; b.moving = moving;
      bodyCount += 1;
    };
    for (const a of this.agents) {
      if (!a.group.visible || a.insideBuilding) continue;
      if (
        a.state === 'ENTERING_HOME' ||
        a.state === 'ENTERING_MOSQUE' ||
        a.state === 'ENTERING_BUILDING'
      ) {
        // Door-entry convergence is by design (0.2s, shrinking into
        // the doorway) — not a body to separate. AT_HOME citizens DO
        // take part: a family "at home" stands visible at its own
        // doorstep, and a household must fan out there like anywhere
        // else (measured: 9 visible bodies on one doorstep point).
        continue;
      }
      // A milling dweller is walking too: his separation offset
      // must decay like a walker's, not ride stale on the mill path.
      putBody(a, null, 0, 0,
        Math.sin(a.group.rotation.y), Math.cos(a.group.rotation.y),
        (a.waypoints.length > 0 && a.waypointIdx < a.waypoints.length) ||
          a.millTarget !== null);
    }
    for (const c of this.campAgents.values()) {
      // Crowding fix: camp residents are bodies too — they earn a
      // visual separation offset like town citizens instead of being
      // immovable obstacles camp-mates stack onto.
      putBody(null, c, c.x + c.sepX, c.z + c.sepZ,
        Math.sin(c.group.rotation.y), Math.cos(c.group.rotation.y),
        c.mode === 'STROLLING' || c.mode === 'WALKING_TO_HOUSE');
    }
    if (this.advisorAgent) {
      putBody(null, null, this.advisorAgent.x, this.advisorAgent.z, 0, 0, false);
    }

    bodies.length = bodyCount;
    const k = Math.min(1, dt * 6.5);
    // Two relaxation passes per frame: the second pass reads the
    // offsets the first one just wrote, so a crowd at one point
    // settles in half the time (a single pass left 1-4s brushes at
    // shared doorsteps — measured).
    for (let iter = 0; iter < 2; iter++) {
      const buckets = this.sepBuckets;
      for (const arr of buckets.values()) arr.length = 0;
      for (let idx = 0; idx < bodies.length; idx++) {
        const b = bodies[idx];
        const bx = b.a ? b.a.x + b.a.sepX : b.camp ? b.camp.x + b.camp.sepX : b.ox;
        const bz = b.a ? b.a.z + b.a.sepZ : b.camp ? b.camp.z + b.camp.sepZ : b.oz;
        const key = (Math.floor(bx / CELL) + 64) * 128 + (Math.floor(bz / CELL) + 64);
        const arr = buckets.get(key);
        if (arr) arr.push(idx);
        else buckets.set(key, [idx]);
      }
      for (let i = 0; i < bodies.length; i++) {
        const me = bodies[i];
        if (!me.a && !me.camp) continue;
        const a = me.a;
        const myId = a ? a.id : me.camp!.agentId;
        const mySepX = a ? a.sepX : me.camp!.sepX;
        const mySepZ = a ? a.sepZ : me.camp!.sepZ;
        const myX = a ? a.x : me.camp!.x;
        const myZ = a ? a.z : me.camp!.z;
        const mx = myX + mySepX;
        const mz = myZ + mySepZ;
        let px = 0;
        let pz = 0;
        let blocked = false;
        let neighbours = 0;
        let minNeighbourDist = Infinity;
        const bx = Math.floor(mx / CELL);
        const bz = Math.floor(mz / CELL);
        for (let gx = bx - 1; gx <= bx + 1; gx++) {
          for (let gz = bz - 1; gz <= bz + 1; gz++) {
            const arr = buckets.get((gx + 64) * 128 + (gz + 64));
            if (!arr) continue;
            for (const j of arr) {
              if (j === i) continue;
              const o = bodies[j];
              // Conversation exception: a genuine paired meeting
              // stands at speaking distance — separation does not
              // push the partners apart (everyone else still does).
              if (
                a && o.a &&
                a.conversationPartnerId === o.a.id &&
                o.a.conversationPartnerId === a.id
              ) {
                continue;
              }
              const ox = o.a
                ? o.a.x + o.a.sepX
                : o.camp
                  ? o.camp.x + o.camp.sepX
                  : o.ox;
              const oz = o.a
                ? o.a.z + o.a.sepZ
                : o.camp
                  ? o.camp.z + o.camp.sepZ
                  : o.oz;
              const dx = mx - ox;
              const dz = mz - oz;
              const d2 = dx * dx + dz * dz;
              if (d2 >= R * R) continue;
              neighbours++;
              const d = Math.sqrt(d2);
              if (d < minNeighbourDist) minNeighbourDist = d;
              let nx: number;
              let nz: number;
              if (d > 1e-4) {
                nx = dx / d;
                nz = dz / d;
              } else {
                // Exactly stacked (a shared doorstep): fan out along
                // a deterministic per-pair direction so the stack
                // opens.
                const ang =
                  deterministicUnit(myId * 131 + (o.a ? o.a.id : o.camp ? o.camp.agentId : 977)) *
                  Math.PI *
                  2;
                nx = Math.cos(ang);
                nz = Math.sin(ang);
              }
              // Motion2: steeper falloff — a neighbour at body-width
              // distance must not shove; only real overlap pushes hard.
              const w = Math.sqrt(1 - d / R);
              px += nx * w;
              pz += nz * w;
              if (d < 0.35) {
                // Symmetry break: two bodies at (nearly) the same
                // point read the same crowd and earn the same push —
                // they would travel as one blob forever (measured:
                // family members sharing one identical offset). At
                // close range each citizen also drifts toward his
                // OWN deterministic compass point, so a stack fans
                // into distinct slots instead.
                const personalAng =
                  deterministicUnit(myId * 197 + 31) * Math.PI * 2;
                px += Math.cos(personalAng) * (0.35 - d) * 1.4;
                pz += Math.sin(personalAng) * (0.35 - d) * 1.4;
              }
              const facing = me.fx * o.fx + me.fz * o.fz;
              const toward = me.fx * -nx + me.fz * -nz;
              if (o.moving && facing < -0.4 && toward > 0.3) {
                // Oncoming: keep right.
                px += -me.fz * w * 0.8;
                pz += me.fx * w * 0.8;
              }
              if (me.moving && toward > 0.45 && d < 0.85) blocked = true;
            }
          }
        }
        if (iter === 0 && a) {
          a.yieldFactor = blocked
            ? Math.max(0.45, a.yieldFactor - dt * 4)
            : Math.min(1, a.yieldFactor + dt * 2);
        }

        // Strong overshoot gain: the push must carry the body PAST
        // body width, not merely toward it — with a ~1x gain the
        // ring equilibrates inside the overlap zone and the crowd
        // never opens (measured). With no neighbour in reach the
        // target is the CURRENT offset: a standing citizen holds
        // his ground instead of drifting back onto the shared
        // point.
        let tx = px * 2.4;
        let tz = pz * 2.4;
        if (!me.moving && Math.hypot(px, pz) > 1e-3) {
          // A standing crowd at one point (a family at its
          // doorstep) reads ONE push direction — away from the
          // shared point — and the whole family would land on the
          // same capped target (measured: identical offsets, bodies
          // still stacked). Blend the push direction with the
          // citizen's own deterministic compass direction so the
          // crowd fans AROUND the point, each man to his own side.
          const pushLen = Math.hypot(px, pz);
          const personalAng =
            deterministicUnit(myId * 197 + 31) * Math.PI * 2;
          const ux = px / pushLen + Math.cos(personalAng) * 0.9;
          const uz = pz / pushLen + Math.sin(personalAng) * 0.9;
          const ul = Math.hypot(ux, uz) || 1;
          tx = (ux / ul) * pushLen * 2.2;
          tz = (uz / ul) * pushLen * 2.2;
          // Interior-man rule: a body buried in the middle of a
          // tight cluster reads near-zero net push (his neighbours
          // cancel out) and would stay buried while the ring opens
          // around him (measured: pairs lingering at 0.2-0.65 for
          // seconds at doorsteps). If anyone is closer than 0.5,
          // his escape vector is guaranteed a real magnitude.
          if (neighbours > 0 && minNeighbourDist < 0.5) {
            const tlNow = Math.hypot(tx, tz);
            if (tlNow < 0.9) {
              const dirx = tlNow > 1e-3 ? tx / tlNow : Math.cos(personalAng);
              const dirz = tlNow > 1e-3 ? tz / tlNow : Math.sin(personalAng);
              tx = dirx * 0.9;
              tz = dirz * 0.9;
            }
          }
        }
        if (Math.hypot(tx, tz) < 1e-3 && !me.moving) {
          tx = mySepX;
          tz = mySepZ;
        }
        // Motion2 deadband: personal space already satisfied
        // (nearest body >= 1.02u, wider than the rendered robe) —
        // hold the current offset instead of chasing a flipping
        // target. This is the loop-collision kill: the old solver
        // pushed at d<1.3 with no deadband, bodies crossed, the
        // push reversed, and pairs oscillated into each other
        // forever (measured 1,130 direction reversals / morning).
        // Fix round: a MOVING body instead decays the offset to
        // zero once personal space is satisfied — a stale offset
        // held forever shifted his whole lawful path sideways
        // into footprint corners (all-state footprint samples
        // 3-5x pristine, senior review blocker 2). A standing
        // body still holds: the fan-out at a shared doorstep is
        // the point. Decay is rate-capped below, never a snap.
        if (neighbours > 0 && minNeighbourDist >= PERSONAL_SPACE_RADIUS) {
          tx = me.moving ? 0 : mySepX;
          tz = me.moving ? 0 : mySepZ;
        }
        // A crowd earns a wider fan: with 4+ neighbours inside the
        // personal radius, a 1.0 ring cannot hold everyone at body
        // width. A walking citizen may reach 1.45; a STANDING one
        // (a family at its own doorstep, a gathering at a venue)
        // may spread to 2.3 — people mill around a doorway, they
        // do not stack on one point. V3.2540: a WORKING body is
        // the exception — 0.55u always, inside/beside his work.
        const capLen = separationCap(a?.state ?? null, me.moving, neighbours);
        [tx, tz] = clampSeparationOffset(tx, tz, capLen);
        // Every candidate is clamped to the cap: the escape
        // steps and the held current offset are built from the
        // PREVIOUS offset, which may exceed today's cap (a
        // worker who just started his shift, a crowd that
        // thinned) — unclamped, the deadband held that stale
        // offset forever. Clamped, it decays at the rate cap.
        const candidates: [number, number][] = ([
          [tx, tz],
          [tx * 0.55, tz * 0.55],
          [-tz, tx],
          [tz, -tx],
          // Motion2 escape steps: a pair jammed at a footprint /
          // pinch edge rejected every full step and stayed overlapped
          // for 86s (measured) — small lawful steps still open it.
          [mySepX + tx * 0.18, mySepZ + tz * 0.18],
          [mySepX - tz * 0.18, mySepZ + tx * 0.18],
          [mySepX + tz * 0.18, mySepZ - tx * 0.18],
          [mySepX, mySepZ],
        ] as [number, number][]).map(([cx, cz]) =>
          clampSeparationOffset(cx, cz, capLen));
        // Fallback is the clamped current offset, not the raw
        // one: if every candidate is rejected, a stale over-cap
        // offset still decays toward the cap instead of parking.
        let [chosenX, chosenZ] =
          clampSeparationOffset(mySepX, mySepZ, capLen);
        // Corridor rule (owner, 2026-12-05): separation may never
        // push a body INTO a corridor pinch — a fan-out that parks
        // citizens inside a sub-two-abreast slit is the door jam
        // wearing a different coat. A body already inside one may
        // still move (escaping is always lawful).
        const currentIsPinch = isCorridorPinchPoint(
          this.streetGrid,
          myX + mySepX,
          myZ + mySepZ
        );
        const myField = a ? this.ownFieldCubeId(a) : undefined;
        const currentInFootprint = this.pointInFootprintNear(
          myX + mySepX,
          myZ + mySepZ,
          myField
        );
        // Fix round escape: rendered body already in a footprint /
        // over water while his logical point is lawful — the offset
        // itself is the trespass, so decay it straight to zero
        // (rate-capped below) instead of letting the candidate
        // search pick another unlawful endpoint (the footprint
        // check is waived while escaping, which parked bodies
        // inside buildings).
        // Cheap rect-distance water test (same 1.9u margin the
        // candidate law below uses; isPointOverWater's terrain
        // sampling per body per pass cost ~0.25ms/step measured).
        // V3.86: sea-centre margin PLUS deck-strip law — a rendered
        // body pushed beside the deck strip is over water even
        // though the deck cell centre is filtered out of seaCoords
        // (measured: 90 rendered sea samples). Cheap cell test, no
        // terrain sampling per body per pass.
        const hasBridges = this.streetGrid.bridges.length > 0;
        const logicalOnDeck = hasBridges
          && !!bridgeDeckAtPoint(this.streetGrid, myX, myZ);
        const offDeckStrip = (px: number, pz: number) => {
          if (!hasBridges) return false;
          const cell = worldToCell(px, pz);
          return !!cell
            && this.streetGrid!.bridgeDeckCells[cell.id] === 1
            && !isPointOnBridgeDeck(this.streetGrid!, px, pz);
        };
        let currentOverWater = offDeckStrip(myX + mySepX, myZ + mySepZ);
        if (!currentOverWater) {
          for (const sc of this.seaCoords) {
            const ddx = Math.max(Math.abs(myX + mySepX - sc.x) - 5, 0);
            const ddz = Math.max(Math.abs(myZ + mySepZ - sc.z) - 5, 0);
            if (ddx * ddx + ddz * ddz < 3.61) { currentOverWater = true; break; }
          }
        }
        const escaping =
          (currentInFootprint || currentOverWater) &&
          !this.pointInFootprintNear(myX, myZ, myField) &&
          !isPointOverWater(myX, myZ, this.seaCoords);
        if (escaping) {
          chosenX = 0;
          chosenZ = 0;
        }
        for (const [cx, cz] of escaping ? [] : candidates) {
          if (
            !currentIsPinch &&
            // Motion2: escaping a deep overlap outranks the pinch
            // rule — two bodies on one point is the worse jam.
            minNeighbourDist >= 0.35 &&
            isCorridorPinchPoint(this.streetGrid, myX + cx, myZ + cz)
          ) {
            continue;
          }
          // Crowding fix: endpoint law — separation may not push a
          // body into a footprint or over water (segment sampling
          // never checked the endpoint). Escaping stays lawful.
          if (
            !currentInFootprint &&
            this.pointInFootprintNear(myX + cx, myZ + cz, myField)
          ) {
            continue;
          }
          let overWater = offDeckStrip(myX + cx, myZ + cz);
          if (!overWater) {
            for (const sc of this.seaCoords) {
              const ddx = Math.max(Math.abs(myX + cx - sc.x) - 5, 0);
              const ddz = Math.max(Math.abs(myZ + cz - sc.z) - 5, 0);
              if (Math.hypot(ddx, ddz) < 1.9) { overWater = true; break; }
            }
          }
          if (overWater) continue;
          // V3.86 queue truth: separation may not push a waiting
          // body ONTO the deck (visual capacity breach) — only a
          // body whose logical point is admitted stands there.
          if (hasBridges && !logicalOnDeck
            && bridgeDeckAtPoint(this.streetGrid, myX + cx, myZ + cz)) {
            continue;
          }
          if (
            isSegmentClear(
              this.streetGrid,
              myX + mySepX,
              myZ + mySepZ,
              myX + cx,
              myZ + cz,
              undefined,
              // Farm law: an escape step may enter only his own
              // working field, never a neighbour's crops.
              myField
            )
          ) {
            chosenX = cx;
            chosenZ = cz;
            break;
          }
        }
        // Motion2 rate cap: the offset itself may not move faster
        // than a walking pace, so separation can never snap a body
        // back and forth across its neighbour between frames.
        // V3.2521: cap is TOTAL across both passes (was
        // 1.8/pass = 3.6 u/s sideways slide, faster
        // than walking itself).
        const maxDelta = 0.9 * dt;
        const ddx = (chosenX - mySepX) * k;
        const ddz = (chosenZ - mySepZ) * k;
        const dl = Math.hypot(ddx, ddz);
        const dScale = dl > maxDelta ? maxDelta / dl : 1;
        // V3.2521: separation travel is real rendered
        // travel — advance the procedural walk phase by
        // its actual delta so feet step with the slide
        // instead of skating sideways on planted feet.
        const sepDelta = dl * dScale;
        if (a) {
          a.sepX += ddx * dScale;
          a.sepZ += ddz * dScale;
          a.group.position.x = a.x + a.sepX;
          a.group.position.z = a.z + a.sepZ;
          // V3.2959 gait cause: a walking agent's phase already
          // follows his path distance; adding the lateral
          // separation slide on top double-advanced it (measured
          // up to ~1.9x clip cadence, feet churning). Only a
          // standing body steps with its slide.
          if (sepDelta > 0 && !me.moving) {
            a.walkPhase += sepDelta *
              gaitPhasePerUnit(a.role) * a.gaitStride;
            if (dt > 0 && sepDelta / dt > 0.12 &&
              a.state !== 'WORKING' &&
              a.state !== 'ON_BREAK' &&
              a.conversationPartnerId === null)
              a.gaitBlend = Math.max(a.gaitBlend,
                Math.min(0.85, sepDelta / dt / 1.8));
          }
        } else if (me.camp) {
          me.camp.sepX += ddx * dScale;
          me.camp.sepZ += ddz * dScale;
          me.camp.group.position.x = me.camp.x + me.camp.sepX;
          me.camp.group.position.z = me.camp.z + me.camp.sepZ;
          if (sepDelta > 0)
            me.camp.walkPhase += sepDelta *
              gaitPhasePerUnit(me.camp.role) *
              me.camp.gaitStride;
        }
      }
    }
  }
  /** Water law with bridges (deck strip dry, beside it sea). */
  private overWater(x: number, z: number): boolean {
    return this.streetGrid
      ? isPointOverWaterForGrid(this.streetGrid, x, z)
      : isPointOverWater(x, z, this.seaCoords);
  }

  /**
   * V3.84 narrow-deck queue: a citizen whose next waypoints enter
   * a bridge deck within one cell, while the deck already holds
   * its capacity of bodies (wooden 2 / stone 4) counting nearer
   * waiters ahead of him, holds at the bank — a queue forms
   * instead of a crowd shoving on the deck or into the sea.
   * Bodies already on the deck always finish crossing.
   */
  private bridgeQueueHold(a: LivingAgent): boolean {
    if (!this.streetGrid || this.bridges.length === 0) return false;
    if (bridgeDeckAtPoint(this.streetGrid, a.x, a.z)) return false;
    let deckWp: { x: number; z: number } | null = null;
    let deckInfo: ReturnType<typeof bridgeDeckAtPoint>;
    for (let i = a.waypointIdx; i < a.waypoints.length; i++) {
      const info = bridgeDeckAtPoint(
        this.streetGrid, a.waypoints[i].x, a.waypoints[i].z);
      if (info) { deckWp = a.waypoints[i]; deckInfo = info; break; }
    }
    if (!deckWp || !deckInfo) return false;
    const myDist = Math.hypot(deckWp.x - a.x, deckWp.z - a.z);
    if (myDist > 11) return false;
    // Retiring deck (deferred removal): no new entrants at all —
    // he queues at the bank, then reroutes once it drops.
    if (this.retiringBridgeIds.has(deckInfo.bridgeId)) return true;
    let occupants = 0;
    let queueRank = 0;
    for (const o of this.agents) {
      if (o === a || !o.group.visible || o.insideBuilding) continue;
      const on = bridgeDeckAtPoint(this.streetGrid, o.x, o.z);
      if (on?.bridgeId === deckInfo.bridgeId) { occupants++; continue; }
      // A nearer waiter for the same deck is ahead in the queue.
      for (let i = o.waypointIdx; i < o.waypoints.length; i++) {
        const info = bridgeDeckAtPoint(
          this.streetGrid, o.waypoints[i].x, o.waypoints[i].z);
        if (!info) continue;
        if (info.bridgeId === deckInfo.bridgeId) {
          const d = Math.hypot(o.waypoints[i].x - o.x, o.waypoints[i].z - o.z);
          if (d <= 11 && (d < myDist - 0.01
            || (Math.abs(d - myDist) <= 0.01 && o.id < a.id))) queueRank++;
        }
        break;
      }
    }
    for (const c of this.campAgents.values()) {
      const on = bridgeDeckAtPoint(this.streetGrid, c.x, c.z);
      if (on?.bridgeId === deckInfo.bridgeId) occupants++;
    }
    for (const pt of this.externalDeckOccupants) {
      const on = bridgeDeckAtPoint(this.streetGrid, pt.x, pt.z);
      if (on?.bridgeId === deckInfo.bridgeId) occupants++;
    }
    return !bridgeAdmission(deckInfo.kind, occupants, queueRank);
  }

  private getLandHeight(x: number, z: number): number {
    // V3.84: on a bridge deck the citizen stands on the deck top
    // (mesh deck top y=0.42), visibly above the water he crosses.
    if (this.streetGrid && isPointOnBridgeDeck(this.streetGrid, x, z)) {
      return 0.42;
    }
    // Element 2.4: Land height everywhere on valid walkable paths (never dip into seabed)
    return Math.max(WATER_SURFACE_Y + 0.08, getTerrainHeightAt(x, z, this.seaCoords));
  }

  /**
   * Citizen-life round 2 (owner direction, 2026-12-05): «واستعين
   * بذكاء الاصطناعي» — WHERE a citizen spends his leisure is a BRAIN
   * decision and now flows through the AI decision layer, not local
   * heuristics. Round 1's "nearest-3 deterministic tie-breaker" (a
   * declared temporary yield) is REPLACED:
   *
   *  1. The citizen's own recorded venue preference
   *     (preferredVenueCubeId — written by the town-decision layer)
   *     still wins when the venue exists.
   *  2. Otherwise the AI layer speaks: the citizen's live drives
   *     (decisions.ts explainCitizenDrive — his real need weights
   *     from the real game state) are offered, strongest first, to
   *     townPlaces.placeOfNeeds (NB-057, copied verbatim from
   *     sandbox/chain5 @ b52bc21): each need names the PLACE it
   *     belongs to (food/work -> market, prayer -> mosque,
   *     family/health -> well, leisure/rest -> the open road). The
   *     first place that actually has a venue in this town wins;
   *     this module only supplies the GEOMETRY (nearest venue of
   *     that place to the citizen). A 'road' answer is a street
   *     stroll — townPlaces' own fallback place for leisure/rest.
   *  3. Only when the AI layer has no live input at all (no drive
   *     state fed yet) does the choice fall back to the palace
   *     courtyard — the always-open public ground, a documented
   *     non-heuristic default, never an invented preference.
   *
   * Hopes/dreams do not exist on Citizen in this codebase (verified
   * in the link study), so roundOf/gather are not callable here;
   * placeOfNeeds is townPlaces' own needs-based live input and is
   * used exactly as the module prescribes.
   */

  /** V1.3: live occupancy of a leisure venue — citizens heading
   * there, dwelling there, or standing at its doorstep. Destination
   * choice used to ignore this, so every citizen with the same
   * strongest drive picked the same nearest venue and the crowd
   * formed by construction («مبرمجين على كده»). */
  private venueOccupancy(spot: BreakAnchorSpot, self: LivingAgent): number {
    let n = 0;
    for (const o of this.agents) {
      if (o === self || !o.group.visible || o.insideBuilding) continue;
      if ((o.state === 'TO_BREAK' || o.state === 'ON_BREAK') &&
          o.activeBreakSpot?.cubeId === spot.cubeId) { n++; continue; }
      if (Math.hypot(o.x - spot.doorstep.x, o.z - spot.doorstep.z) < 3.2) n++;
    }
    return n;
  }

  /** V1.3: how strongly this citizen's own sociability trait makes
   * him avoid a crowded destination. A loner pays dearly for every
   * body already there; a social citizen barely minds. This is the
   * citizen intelligence (traits + drives) deciding movement. */
  private sociabilityCrowdPenalty(agent: LivingAgent): number {
    const citizen = agent.citizenId !== null
      ? this.citizenById.get(agent.citizenId) : undefined;
    switch (citizen?.traits.sociability) {
      case 'loner': return 6;
      case 'reserved': return 4;
      case 'balanced': return 2.5;
      case 'friendly': return 1.5;
      case 'social': return 0.8;
      default: return 2.5;
    }
  }

  private pickLeisureDestination(
    agent: LivingAgent
  ): { kind: 'venue'; spot: BreakAnchorSpot } | { kind: 'street'; point: AnchorPoint } {
    const citizen =
      agent.citizenId !== null
        ? (this.citizenById.get(agent.citizenId) ?? null)
        : null;
    if (citizen && citizen.preferredVenueCubeId !== null) {
      const pref = this.breakSpots.find(
        (b) => b.cubeId === citizen.preferredVenueCubeId
      );
      if (pref && this.venueOccupancy(pref, agent) * this.sociabilityCrowdPenalty(agent) < 18)
        return { kind: 'venue', spot: pref };
    }
    if (citizen && this.driveStateView) {
      const weights = explainCitizenDrive(citizen, this.driveStateView)
        .weights;
      const needs = DRIVE_FACTOR_ORDER.map((key, order) => ({
        key: key as CitizenDriveFactor,
        level: weights[key],
        order,
      })).sort((a, b) => b.level - a.level || a.order - b.order);
      for (const need of needs) {
        const place = placeOfNeeds([{ key: need.key, level: need.level }]);
        if (place === 'road') {
          const stroll = this.pickStreetStrollPoint(agent);
          if (stroll) return { kind: 'street', point: stroll };
          continue;
        }
        const pool = this.breakSpotsForPlace(place);
        if (pool.length === 0) continue;
        let best = pool[0];
        let bestScore = Infinity;
        for (const s of pool) {
          const score = Math.hypot(
            s.doorstep.x - agent.x,
            s.doorstep.z - agent.z
          ) + this.venueOccupancy(s, agent) * this.sociabilityCrowdPenalty(agent);
          if (score < bestScore) {
            bestScore = score;
            best = s;
          }
        }
        // Saturated place: his next drive / a street stroll beats
        // joining a standing crowd.
        if (this.venueOccupancy(best, agent) >= 8) {
          const stroll = this.pickStreetStrollPoint(agent);
          if (stroll) return { kind: 'street', point: stroll };
        }
        return { kind: 'venue', spot: best };
      }
    }
    if (this.venueOccupancy(this.palaceSpot, agent) >= 7) {
      const stroll = this.pickStreetStrollPoint(agent);
      if (stroll) return { kind: 'street', point: stroll };
    }
    return { kind: 'venue', spot: this.palaceSpot };
  }

  /** The venues of one townPlaces Place (geometry pool only). */
  private breakSpotsForPlace(place: Place): BreakAnchorSpot[] {
    switch (place) {
      case 'market':
        return this.breakSpots.filter(
          (b) =>
            b.themeId === 'grand_market' ||
            b.themeId === 'shop' ||
            b.themeId === 'restaurant' ||
            b.themeId === 'cafe' ||
            b.themeId === 'theater'
        );
      case 'mosque':
        return this.breakSpots.filter((b) => b.themeId === 'mosque');
      case 'well':
        return this.breakSpots.filter((b) => b.themeId === 'garden');
      case 'palace':
        return this.breakSpots.filter((b) => b.themeId === 'palace');
      case 'road':
        return [];
    }
  }

  /**
   * A street-stroll target for the 'road' place: a deterministic
   * pick among the town's walkable street centers (round 1's
   * freeStreetCenters — walkable, player-owned, building-free cells),
   * varied per citizen, day and outing so strolls spread out.
   */
  private pickStreetStrollPoint(agent: LivingAgent): AnchorPoint | null {
    const centers = this.freeStreetCenters;
    if (centers.length === 0) return null;
    const used = this.outingsUsedToday(agent);
    const start = Math.floor(
      deterministicUnit(agent.id * 37 + this.gameDay * 11 + used * 17) *
        centers.length
    ) % centers.length;
    // V1.3: stroll to an unoccupied street center — occupancy of
    // each candidate (bodies within 3.2u) plus his sociability
    // crowd penalty decides, deterministic order breaks ties.
    let best = centers[start];
    let bestScore = Infinity;
    for (let k = 0; k < centers.length; k++) {
      const c = centers[(start + k) % centers.length];
      let occupancy = 0;
      for (const o of this.agents) {
        if (o === agent || !o.group.visible || o.insideBuilding) continue;
        if (Math.hypot(o.x - c.x, o.z - c.z) < 3.2) occupancy++;
      }
      const score = occupancy * this.sociabilityCrowdPenalty(agent) + k * 0.01;
      if (score < bestScore) { bestScore = score; best = c; }
      if (occupancy === 0) break;
    }
    return best;
  }

  /** Routes a citizen out on a leisure outing (venue or street). */
  private routeAgentToLeisure(agent: LivingAgent): void {
    const dest = this.pickLeisureDestination(agent);
    if (dest.kind === 'street') {
      agent.activeBreakSpot = null;
      // Door-jam fix: even a street-stroll point is a shared anchor
      // when two citizens pick it — he strolls to his own point
      // beside it.
      this.routeAgentTo(
        agent,
        this.dwellPointAround(
          agent,
          dest.point,
          `street:${Math.round(dest.point.x)},${Math.round(dest.point.z)}`,
          -1,
          1.6,
          1.25
        ),
        null,
        null
      );
      return;
    }
    agent.activeBreakSpot = dest.spot;
    // Door-jam fix: at an OUTDOOR venue he walks to HIS OWN
    // standing point, not the one doorstep point the whole town
    // shares. Indoor venues still route to the doorstep itself —
    // he enters through it (the arrival branch reads
    // activeBreakSpot either way).
    this.routeAgentTo(
      agent,
      INDOOR_SERVICE_THEMES.has(dest.spot.themeId)
        ? dest.spot.doorstep
        : this.venueDwellPoint(agent, dest.spot),
      dest.spot.themeId,
      dest.spot.faceTarget,
      dest.spot.cubeId,
      dest.spot.approachOffset
    );
  }

  /** Outings already taken today (resets when the game day rolls). */
  private outingsUsedToday(agent: LivingAgent): number {
    return agent.outingDay === this.gameDay ? agent.outingsToday : 0;
  }

  /** Records that this citizen is heading out on a leisure outing. */
  private beginOuting(agent: LivingAgent): void {
    if (agent.outingDay !== this.gameDay) {
      agent.outingDay = this.gameDay;
      agent.outingsToday = 0;
    }
    agent.outingsToday++;
  }

  /**
   * Citizen-life fix: leisure dwell in GAME minutes, not heartbeats.
   * The old stays were 2.8-5.2 real seconds (~1-2 game minutes), so a
   * citizen bounced home<->venue dozens of times a day. A real outing
   * lasts 16-42 game minutes (x REAL_SECONDS_PER_GAME_MINUTE, the
   * same game-scaled seconds every other timer here uses), varied
   * deterministically per citizen and outing.
   */
  private leisureStaySeconds(agent: LivingAgent): number {
    const minutes =
      16 +
      deterministicUnit(agent.id * 17 + this.outingsUsedToday(agent) * 3) * 26;
    return minutes * CLOCK_CONSTANTS.REAL_SECONDS_PER_GAME_MINUTE;
  }

  /** A child's outdoor play stay: 8-18 game minutes. */
  private playStaySeconds(agent: LivingAgent): number {
    const minutes =
      8 +
      deterministicUnit(agent.id * 19 + this.outingsUsedToday(agent) * 5) * 10;
    return minutes * CLOCK_CONSTANTS.REAL_SECONDS_PER_GAME_MINUTE;
  }

  /**
   * Door-jam fix (owner, 2026-12-05): «واقفين قدام الباب بيخبطوا في
   * بعض ومش بيتحركوا خالص» — citizens who dwell at a shared anchor
   * (a family's doorstep, a venue's doorstep, a stroll point) all
   * held the ONE logical point, and separation jittered their
   * rendered bodies around it for the whole dwell (measured at a
   * house door: ~2,400 continuous seconds; the same crowding fired
   * at the town garden's doorstep in the evening). A citizen now
   * dwells at HIS OWN point — a deterministic offset around the
   * anchor, validated as a lawful standing point under the free
   * walking space rule (two-abreast span, never over water, never
   * inside a footprint, one clear step from the anchor). Citizens
   * fan out to different slots; nobody's logical position is the
   * shared anchor any more.
   */
  private dwellPointAround(
    agent: LivingAgent,
    anchor: AnchorPoint,
    key: string,
    cubeId: number,
    radius: number,
    minSeparation = 1.35
  ): AnchorPoint {
    const cached = agent.dwellPoints.get(key);
    if (cached) {
      // Farm law: a cached dwell point is re-proven against the
      // current kingdom — a field built where he used to stand
      // evicts the claim instead of letting him dwell in crops.
      // V3.2655: the pinch clause venueDwellPoint already had —
      // a building raised beside the booked point can shrink
      // its free span under the two-abreast 1.05 without a
      // footprint/water hit, and he kept parking in the slit.
      if (
        !this.pointInFootprintNear(cached.x, cached.z) &&
        !isPointOverWater(cached.x, cached.z, this.seaCoords) &&
        !(this.streetGrid && isCorridorPinchPoint(this.streetGrid, cached.x, cached.z))
      ) {
        return cached;
      }
      agent.dwellPoints.delete(key);
    }
    let chosen: AnchorPoint = anchor;
    if (this.streetGrid) {
      const baseAngle = deterministicUnit(agent.id * 197 + 31) * Math.PI * 2;
      // Bunching fix (owner, 2026-12-06): the single ring at the
      // caller's radius fits only ~4 citizens once the pinch / water /
      // footprint filters and the claim separation have spoken
      // (measured at a genesis doorstep: citizens 5 and 6 of 6 fell
      // back) — and the old fallback was the SHARED ANCHOR itself, so
      // every overflow citizen stacked on one identical point (the
      // owner's motionless knot between two houses). The search now
      // widens ring by ring; the first ring is tried exactly as
      // before, so every citizen who used to win a slot keeps it.
      // Crowding fix: wider/finer search + endpoint footprint law
      // (isSegmentClear samples the segment interior only, so a
      // candidate could land inside a wall; measured AT_HOME bodies
      // inside footprints). Spacing degrades by distance, never by
      // stacking or clipping.
      const radii = [radius, radius + 0.65, radius + 1.3, radius + 2.05, radius + 2.9, radius + 3.8, radius + 4.8];
      let bestEffort: AnchorPoint | null = null;
      let bestEffortClearance = -1;
      let found = false;
      for (const r of radii) {
        if (found) break;
        for (let k = 0; k < 16; k++) {
          const ang = baseAngle + (k * Math.PI) / 8;
          const cx = anchor.x + Math.cos(ang) * r;
          const cz = anchor.z + Math.sin(ang) * r;
          if (this.overWater(cx, cz)) continue;
          if (isCorridorPinchPoint(this.streetGrid, cx, cz)) continue;
          if (
            this.pointInFootprintNear(cx, cz)
          ) {
            continue;
          }
          if (
            !isSegmentClear(this.streetGrid, anchor.x, anchor.z, cx, cz, cubeId)
          ) {
            continue;
          }
          const clearance = this.dwellNearestOccupantDistance(agent, key, cx, cz);
          if (clearance >= minSeparation) {
            chosen = { x: cx, z: cz };
            found = true;
            break;
          }
          if (clearance > bestEffortClearance) {
            bestEffortClearance = clearance;
            bestEffort = { x: cx, z: cz };
          }
        }
      }
      if (!found) {
        // No fully-separated lawful slot exists. The shared anchor is
        // a lawful last resort ONLY when it is not itself a corridor
        // pinch (a passage is for passing — nobody stands in it) and
        // nobody already holds or occupies it. Otherwise take the
        // lawful candidate with the most clearance from every other
        // citizen: spacing degrades gracefully, an exact stack never
        // forms.
        const anchorClearance = this.dwellNearestOccupantDistance(
          agent,
          key,
          anchor.x,
          anchor.z
        );
        const anchorIsPinch = isCorridorPinchPoint(
          this.streetGrid,
          anchor.x,
          anchor.z
        );
        if (
          bestEffort &&
          (anchorIsPinch || bestEffortClearance > anchorClearance)
        ) {
          chosen = bestEffort;
        }
      }
      // Guards-as-citizens fallout (2026-12-06): at the palace
      // doorstep the first ring collapses — most angles step into
      // the palace footprint, so nearly every courtyard visitor was
      // handed the bare doorstep anchor and bodies stacked on one
      // point for a whole leisure stay (citizen-life A3, worst
      // streak ~31s, measured on this build's reshuffled roster).
      // When the ring yields nothing, scan ONE wider ring before
      // surrendering to the shared anchor; venueDwellPoint's own
      // face-target fallback still engages when even that fails
      // (chosen stays the anchor only in that case).
      if (chosen === anchor) {
        for (let k = 0; k < 16; k++) {
          const ang = baseAngle + (k * Math.PI) / 8;
          const cx = anchor.x + Math.cos(ang) * radius * 1.8;
          const cz = anchor.z + Math.sin(ang) * radius * 1.8;
          if (this.overWater(cx, cz)) continue;
          if (isCorridorPinchPoint(this.streetGrid, cx, cz)) continue;
          if (
            this.pointInFootprintNear(cx, cz)
          ) {
            continue;
          }
          if (
            !isSegmentClear(this.streetGrid, anchor.x, anchor.z, cx, cz, cubeId)
          ) {
            continue;
          }
          if (this.dwellSlotClaimed(agent, key, cx, cz, minSeparation)) {
            continue;
          }
          chosen = { x: cx, z: cz };
          break;
        }
      }
    }
    agent.dwellPoints.set(key, chosen);
    return chosen;
  }

  /**
   * Bunching fix: distance from a candidate dwell point to the
   * nearest other citizen who holds a claim at this anchor or is
   * standing near the candidate. A claim counts even while its
   * holder is indoors or invisible — his point is still his when he
   * steps back out (the old visibility skip let two citizens book
   * the same slot, one of them unseen inside his house).
   */
  private dwellNearestOccupantDistance(
    agent: LivingAgent,
    key: string,
    cx: number,
    cz: number
  ): number {
    let nearest = Infinity;
    // Guards-as-citizens reconciliation (adoption, 2026-12-06): during a
    // roster rebuild the incoming citizens live in rosterInProgress, not
    // yet in this.agents — their dwell claims must count too, or two
    // citizens are handed points ~0.02 apart (citizen-life D1).
    const roster = this.rosterInProgress
      ? [...this.agents, ...this.rosterInProgress]
      : this.agents;
    for (const other of roster) {
      if (other === agent) continue;
      // Crowding fix: claims are honoured across ALL anchors, not
      // just this key — a home dwell point and an exit/patrol point
      // beside the same door are the same physical ground, and
      // key-scoped claims let two citizens book it twice.
      void key;
      for (const od of other.dwellPoints.values()) {
        const d = Math.hypot(od.x - cx, od.z - cz);
        if (d < nearest) nearest = d;
      }
      if (other.workSpot) {
        for (const ws of other.workSpot.workSpots) {
          const d = Math.hypot(ws.x - cx, ws.z - cz);
          if (d < nearest) nearest = d;
        }
      }
      if (other.group.visible && !other.insideBuilding) {
        const otherWalking = other.waypointIdx < other.waypoints.length;
        if (!otherWalking) {
          const d = Math.hypot(other.x - cx, other.z - cz);
          if (d < nearest) nearest = d;
        }
      }
    }
    // Crowding fix: camp residents and the advisor are standing
    // bodies a dwell point must not be booked on top of.
    for (const c of this.campAgents.values()) {
      if (c.claimPoint) {
        const d = Math.hypot(c.claimPoint.x - cx, c.claimPoint.z - cz);
        if (d < nearest) nearest = d;
      }
      if (c.mode === 'STROLLING' || c.mode === 'WALKING_TO_HOUSE') continue;
      const d = Math.hypot(c.x - cx, c.z - cz);
      if (d < nearest) nearest = d;
    }
    if (this.advisorAgent) {
      const d = Math.hypot(this.advisorAgent.x - cx, this.advisorAgent.z - cz);
      if (d < nearest) nearest = d;
    }
    return nearest;
  }

  /**
   * Occupancy for dwell slots: a slot another citizen already
   * claimed at this anchor — or is standing in — is not his to
   * take; two dwell points a hand's breadth apart recreate the
   * crowd this fix exists to dissolve.
   */
  private dwellSlotClaimed(
    agent: LivingAgent,
    key: string,
    cx: number,
    cz: number,
    minSeparation: number
  ): boolean {
    // Bunching fix: claims are honoured even while the holder is
    // indoors/invisible (see dwellNearestOccupantDistance) — the old
    // visibility skip let an unseen holder's slot be re-booked.
    return (
      this.dwellNearestOccupantDistance(agent, key, cx, cz) < minSeparation
    );
  }

  /** A child's own play point at his family's doorstep. */
  private doorstepDwellPoint(agent: LivingAgent): AnchorPoint {
    const home = agent.homeSpot;
    return this.dwellPointAround(
      agent,
      home.doorstep,
      `home:${home.cubeId}`,
      home.cubeId,
      0.95
    );
  }

  /**
   * Crowding fix: a citizen's own point beside ANY shared anchor
   * (patrol post, garden door, building exit) — the remaining
   * shared-anchor standing destinations the bunching fix did not
   * cover, where guards/children/exiting crowds stacked on one point.
   */
  private personalPointAround(
    agent: LivingAgent,
    anchor: AnchorPoint,
    key: string,
    cubeId: number,
    radius = 1.3
  ): AnchorPoint {
    return this.dwellPointAround(agent, anchor, key, cubeId, radius, 1.35);
  }

  /** A citizen's own standing point at a leisure venue's doorstep. */
  private venueDwellPoint(
    agent: LivingAgent,
    spot: BreakAnchorSpot
  ): AnchorPoint {
    // A venue draws the whole town, not one family: claimed
    // points keep a full personal-radius separation so the
    // separation solver never has to squeeze a crowd into one
    // escape pocket (measured at the garden doorstep).
    const key = `venue:${spot.cubeId}`;
    const cached = agent.dwellPoints.get(key);
    if (cached) {
      // Re-proven like every dwell claim (senior review note): a
      // field/building placed where he used to dwell evicts the
      // claim instead of letting him stand in crops.
      if (
        !this.pointInFootprintNear(cached.x, cached.z) &&
        !isPointOverWater(cached.x, cached.z, this.seaCoords) &&
        !(this.streetGrid && isCorridorPinchPoint(this.streetGrid, cached.x, cached.z))
      ) {
        return cached;
      }
      agent.dwellPoints.delete(key);
    }
    const doorstepPoint = this.dwellPointAround(
      agent,
      spot.doorstep,
      key,
      spot.cubeId,
      1.15,
      1.45
    );
    const doorstepClearance = this.dwellNearestOccupantDistance(
      agent,
      key,
      doorstepPoint.x,
      doorstepPoint.z
    );
    if (
      Math.hypot(doorstepPoint.x - spot.doorstep.x, doorstepPoint.z - spot.doorstep.z) >
        0.01 &&
      doorstepClearance >= 0.85
    ) {
      return doorstepPoint;
    }
    // Crowding fix: a best-effort doorstep point with no personal
    // space is not accepted while the venue plot itself has room —
    // that fallback stacked whole leisure crowds on one point.
    // The doorstep ring had no lawful free slot for him (a small
    // plot on the kingdom's edge: the building's own body on one
    // side, unowned land on the other — measured at the half-
    // footprint garden). A venue's visitors stand IN the venue:
    // try a ring around its face target (the plot centre), each
    // candidate proven reachable by a real street path from where
    // he stands, so the no-disappear law is never traded away.
    if (this.streetGrid) {
      const baseAngle = deterministicUnit(agent.id * 197 + 31) * Math.PI * 2;
      let bestFace: AnchorPoint | null = null;
      let bestFaceClearance = doorstepClearance;
      for (const ringR of [2.3, 3.2, 4.1]) {
      for (let k = 0; k < 16; k++) {
        const ang = baseAngle + (k * Math.PI) / 8;
        const cx = spot.faceTarget.x + Math.cos(ang) * ringR;
        const cz = spot.faceTarget.z + Math.sin(ang) * ringR;
        if (this.overWater(cx, cz)) continue;
        if (this.pointInFootprintNear(cx, cz)) continue;
        if (isCorridorPinchPoint(this.streetGrid, cx, cz)) continue;
        const clearance = this.dwellNearestOccupantDistance(agent, key, cx, cz);
        if (clearance <= bestFaceClearance) continue;
        const probe = computeStreetPath(
          this.streetGrid,
          agent.x,
          agent.z,
          { x: cx, z: cz },
          {
            destCubeId: spot.cubeId,
            destThemeId: spot.themeId,
            destApproachOffset: spot.approachOffset,
            respectCorridors: true,
            respectFields: true,
          }
        );
        if (!probe.reachable) continue;
        if (clearance >= 1.45) {
          const chosen = { x: cx, z: cz };
          agent.dwellPoints.set(key, chosen);
          return chosen;
        }
        bestFace = { x: cx, z: cz };
        bestFaceClearance = clearance;
      }
      }
      if (bestFace) {
        agent.dwellPoints.set(key, bestFace);
        return bestFace;
      }
    }
    return doorstepPoint;
  }

  /**
   * Crowding fix: a work spot is a claim — two workers whose ids
   * share parity used to be assigned the identical spot all shift
   * (measured: one pair overlapped 1,022s). Pick a spot no
   * coworker at the same workplace claims; transient nearness
   * only breaks ties between unclaimed spots (V3.2613).
   */
  private chooseWorkSpotIdx(agent: LivingAgent): number {
    const spots = agent.workSpot?.workSpots ?? [];
    if (!agent.workSpot) return 0;
    const coworkers = this.agents
      .filter((other) =>
        other !== agent && other.workSpot &&
        other.workSpot.cubeId === agent.workSpot!.cubeId &&
        other.workSpot.themeId === agent.workSpot!.themeId &&
        other.workSpot.slot === agent.workSpot!.slot)
      .map((other) => ({
        workSpotIdx: other.workSpotIdx,
        x: other.x,
        z: other.z,
        visible: other.group.visible,
      }));
    return chooseWorkSpotIndex(agent.id, spots, coworkers);
  }


  /**
   * Motion2: a field worker's own standing point around a shared
   * work spot (personal offset, so spot swaps pass beside).
   * Fix round (senior review blocker 1): the offset is LAWFUL or it
   * does not happen — the unchecked +0.55u put a fisher in the sea
   * for ~67 body-seconds of a morning (shoreline anchors are never
   * over water; the offset undid that), and this point is also the
   * routing target for single-spot doorstep workers. Same checks
   * stepMill uses (water / footprint / corridor pinch); try the
   * personal angle first (unchanged point when lawful), then other
   * angles/radii, then the raw spot. If the raw spot itself is in
   * water or a footprint (measured on pristine too), search a
   * widening ring for the nearest lawful point instead of standing
   * there. Deterministic per (id, spot): repeated calls agree.
   */
  private workSpotPoint(agent: LivingAgent, idx: number): AnchorPoint {
    const raw = agent.workSpot?.workSpots[idx] ?? agent.workSpot?.doorstep ?? agent.homeSpot.doorstep;
    const cacheKey = `${agent.id}:${idx}:${raw.x.toFixed(2)},${raw.z.toFixed(2)}`;
    const cached = this.workSpotPointCache.get(cacheKey);
    if (cached) return cached;
    const point = this.computeWorkSpotPoint(agent, raw);
    this.workSpotPointCache.set(cacheKey, point);
    return point;
  }

  private computeWorkSpotPoint(agent: LivingAgent, raw: AnchorPoint): AnchorPoint {
    const hardLawful = (x: number, z: number) =>
      !isPointOverWater(x, z, this.seaCoords) &&
      !this.pointInFootprintNear(
        x,
        z,
        agent.workSpot && WALKABLE_FIELD_THEMES.has(agent.workSpot.themeId)
          ? agent.workSpot.cubeId
          : undefined
      );
    const lawful = (x: number, z: number) =>
      hardLawful(x, z) &&
      !(this.streetGrid && isCorridorPinchPoint(this.streetGrid, x, z));
    const offAng = deterministicUnit(agent.id * 197 + 31) * Math.PI * 2;
    for (const r of [0.55, 0.4, 0.7, 0.25]) {
      for (let k = 0; k < 8; k++) {
        const ang = offAng + (k * Math.PI) / 4;
        const cx = raw.x + Math.cos(ang) * r;
        const cz = raw.z + Math.sin(ang) * r;
        if (lawful(cx, cz)) return { x: cx, z: cz };
      }
    }
    if (hardLawful(raw.x, raw.z)) return { x: raw.x, z: raw.z };
    for (const r of [0.8, 1.1, 1.5, 2.0]) {
      for (let k = 0; k < 12; k++) {
        const ang = offAng + (k * Math.PI) / 6;
        const cx = raw.x + Math.cos(ang) * r;
        const cz = raw.z + Math.sin(ang) * r;
        if (lawful(cx, cz)) return { x: cx, z: cz };
      }
    }
    return { x: raw.x, z: raw.z };
  }

  /**
   * V3.86: the ORIGINAL destination of a trip, for revalidation /
   * stuck reroutes. A partial fallback route's last waypoint is a
   * waiting bank cell, NOT the destination — re-routing to it
   * marked it reachable and arrival flipped TO_WORK -> WORKING on
   * the wrong bank. Falls back to the last waypoint when the trip
   * purpose names no anchor.
   */
  private routeDestination(
    agent: LivingAgent,
  ): { dest: AnchorPoint; destCubeId?: number } | null {
    const lastWp = agent.waypoints[agent.waypoints.length - 1];
    if (!agent.pathReachable) {
      if (agent.state === 'TO_WORK' && agent.workSpot) {
        return {
          dest: this.workSpotPoint(agent, agent.workSpotIdx),
          destCubeId: agent.workSpot.cubeId,
        };
      }
      if (agent.state === 'TO_HOME') {
        return {
          dest: this.doorstepDwellPoint(agent),
          destCubeId: agent.homeSpot.cubeId,
        };
      }
      if (agent.state === 'TO_BREAK' && agent.activeBreakSpot) {
        return {
          dest: agent.activeBreakSpot.doorstep,
          destCubeId: agent.activeBreakSpot.cubeId,
        };
      }
      if (agent.state === 'TO_PRAYER' && agent.prayerMosqueSpot) {
        return {
          dest: agent.prayerMosqueSpot.doorstep,
          destCubeId: agent.prayerMosqueSpot.cubeId,
        };
      }
      if (agent.state === 'TO_CLINIC' && agent.clinicSpot) {
        return {
          dest: agent.clinicSpot.doorstep,
          destCubeId: agent.clinicSpot.cubeId,
        };
      }
    }
    if (!lastWp) return null;
    return {
      dest: lastWp,
      destCubeId: agent.state === 'TO_PRAYER'
        ? agent.prayerMosqueSpot?.cubeId
        : agent.workSpot?.cubeId,
    };
  }

  private routeAgentTo(
    agent: LivingAgent,
    destAnchor: AnchorPoint,
    targetThemeId: ThemeId | null,
    faceTarget: AnchorPoint | null,
    destCubeId?: number,
    destApproachOffset?: { dRow: number; dCol: number }
  ): void {
    agent.targetThemeId = targetThemeId;
    agent.activeFaceTarget = faceTarget;
    agent.waypointIdx = 0;
    // Motion2: a fresh trip cancels milling; arrival settles first.
    agent.millTarget = null;
    agent.millAnchor = null;
    agent.millTimer = Math.max(agent.millTimer, 2.5);
    // Citizen-life round 2: every new trip eases in from a standstill.
    agent.speedBlend = 0;

    if (!this.streetGrid) {
      agent.waypoints = [];
      agent.pathReachable = false;
      agent.state = 'WAITING';
      agent.stateTimer =
        waitingRetrySeconds(agent.id, this.gameDay);
      return;
    }

    // Citizen-life round 2, Part 3: routing-failure memory. The old
    // code re-issued an unreachable destination every few seconds
    // forever (WAITING -> assignNextRoutine -> routeAgentTo -> the
    // same unreachable door), which is exactly the owner's «بتتلخبط
    // وبترجع تاني تروح اي مكان»: the citizen paced out and back all
    // evening. A destination that failed TODAY is not retried today.
    const destKey =
      destCubeId !== undefined && destCubeId !== null
        ? `cube:${destCubeId}`
        : `pt:${Math.round(destAnchor.x)},${Math.round(destAnchor.z)}`;
    if (
      agent.failedDestKey === destKey &&
      agent.failedDestDay === this.gameDay
    ) {
      agent.waypoints = [];
      agent.pathReachable = false;
      agent.state = 'WAITING';
      agent.stateTimer =
        waitingRetrySeconds(agent.id, this.gameDay);
      return;
    }

    // Farm law, exact exception (senior review blocker 1): the
    // full allowance is granted ONLY to the worker of that exact
    // field on a trip whose purpose AND endpoint are that field —
    // walking TO his work (TO_WORK, prayer-return-to-work, a
    // WORKING reroute). Origin grants nothing: a farmer dwelling
    // in his field's margin on leisure, or leaving work for home,
    // gets no whole-trip allowance — computeStreetPath gives him
    // an exit-only leg to the nearest lawful edge and routes him
    // AROUND the crops like everyone else.
    const workPurpose =
      agent.state === 'TO_WORK' ||
      agent.state === 'WORKING' ||
      (agent.state === 'RETURNING_FROM_PRAYER' &&
        agent.prayerReturnTarget === 'work');
    const destInOwnField =
      workPurpose &&
      agent.workSpot !== null &&
      WALKABLE_FIELD_THEMES.has(agent.workSpot.themeId) &&
      targetThemeId === agent.workSpot.themeId &&
      (destCubeId === agent.workSpot.cubeId ||
        (destCubeId === undefined &&
          this.lastCubes[agent.workSpot.cubeId] !== undefined &&
          Math.abs(
            destAnchor.x -
              cellToWorldCenter(
                this.lastCubes[agent.workSpot.cubeId].row,
                this.lastCubes[agent.workSpot.cubeId].col
              ).x
          ) <= 5 &&
          Math.abs(
            destAnchor.z -
              cellToWorldCenter(
                this.lastCubes[agent.workSpot.cubeId].row,
                this.lastCubes[agent.workSpot.cubeId].col
              ).z
          ) <= 5));
    const allowedFieldCubeId = destInOwnField
      ? agent.workSpot!.cubeId
      : undefined;
    const originCell = worldToCell(agent.x, agent.z);
    // Exit-only names HIS OWN field only (re-review blocker A):
    // a worker leaving his own rect may cross it, but a citizen
    // stranded in a foreign field gets no such allowance — he
    // leaves by the margin corridor or waits, never transits.
    const exitOnlyFieldCubeId =
      allowedFieldCubeId === undefined &&
      originCell &&
      this.streetGrid.fieldCells?.[originCell.id] === 1 &&
      agent.workSpot !== null &&
      WALKABLE_FIELD_THEMES.has(agent.workSpot.themeId) &&
      agent.workSpot.cubeId === originCell.id
        ? originCell.id
        : undefined;
    const result = computeStreetPath(
      this.streetGrid,
      agent.x,
      agent.z,
      destAnchor,
      {
        destCubeId,
        destThemeId: targetThemeId,
        destApproachOffset,
        // Door-jam/corridor fix: citizens walk the corridor rule —
        // sub-two-abreast gaps are not passages for a body.
        respectCorridors: true,
        respectFields: true,
        allowedFieldCubeId,
        exitOnlyFieldCubeId,
        // Vision/crowding: prefer streets without bodies in them.
        avoidPoints: this.agents
          .filter((o) => o !== agent && o.group.visible && !o.insideBuilding)
          .map((o) => ({ x: o.x, z: o.z })),
      }
    );

    if (result.reachable) {
      // Citizen-life fix: shift the intermediate waypoints by this
      // citizen's own lane offset (validated per segment against
      // water and building footprints inside offsetStreetWaypoints)
      // so a street full of citizens reads as a street, not a
      // conveyor belt.
      agent.waypoints = offsetStreetWaypoints(
        this.streetGrid,
        result.waypoints,
        agent.laneOffset,
        { x: agent.x, z: agent.z },
        destCubeId,
        allowedFieldCubeId
      );
      agent.pathReachable = true;
      return;
    }

    // ---- The destination does not resolve: count it, remember it,
    // and fall back — NEVER despawn, hide, or teleport the citizen.
    // Exception (blocker A): waiting for a field exit is not a
    // failed destination — no failure memory, no substitute venue
    // (every route out is equally blocked), and a short wait so he
    // recovers promptly when a corridor opens.
    const waitingForFieldExit = result.waitingForFieldExit === true;
    this.routeFallbackCount++;
    this.routeFallbacksByAgent.set(
      agent.id,
      (this.routeFallbacksByAgent.get(agent.id) ?? 0) + 1
    );
    if (!waitingForFieldExit) {
      agent.failedDestKey = destKey;
      agent.failedDestDay = this.gameDay;
    }

    // Part 3 + the AI-routing rule: when a leisure venue is
    // unreachable, the substitute is chosen by PURPOSE through the
    // AI layer — another venue of the SAME townPlaces Place (the
    // geometry, nearest reachable first, is ours). His outing keeps
    // its meaning; only the address changes.
    const place = targetThemeId
      ? PLACE_OF_BREAK_THEME[targetThemeId]
      : undefined;
    if (place && agent.state === 'TO_BREAK' && !waitingForFieldExit) {
      const substitutes = this.breakSpotsForPlace(place)
        .filter((s) => s.cubeId !== destCubeId)
        .sort(
          (a, b) =>
            Math.hypot(a.doorstep.x - agent.x, a.doorstep.z - agent.z) -
            Math.hypot(b.doorstep.x - agent.x, b.doorstep.z - agent.z)
        );
      for (const sub of substitutes) {
        const subResult = computeStreetPath(
          this.streetGrid,
          agent.x,
          agent.z,
          INDOOR_SERVICE_THEMES.has(sub.themeId)
            ? sub.doorstep
            : this.venueDwellPoint(agent, sub),
          {
            destCubeId: sub.cubeId,
            destThemeId: sub.themeId,
            destApproachOffset: sub.approachOffset,
            respectCorridors: true,
            respectFields: true,
          }
        );
        if (subResult.reachable) {
          agent.activeBreakSpot = sub;
          agent.activeFaceTarget = sub.faceTarget;
          agent.targetThemeId = sub.themeId;
          agent.waypoints = offsetStreetWaypoints(
            this.streetGrid,
            subResult.waypoints,
            agent.laneOffset,
            { x: agent.x, z: agent.z },
            sub.cubeId
          );
          agent.pathReachable = true;
          return;
        }
      }
    }

    // V3.2944 crowding: a street stroll has no Place, so the
    // substitute-venue branch above never ran for it. An enclosed
    // street centre (camp plot hemmed in by buildings) sent every
    // stroller down the same partial path to one shared cell
    // centre, where they stacked WAITING for the full retry timer
    // (compact44 measured WAITING+WAITING overlap 1095
    // pair-seconds, worst pair streak 245s). A leisure stroll is
    // never worth a knot: try the other street centres, nearest
    // first, skipping the failed centre's vicinity, and take the
    // first whose own dwell point is actually reachable.
    if (!place && agent.state === 'TO_BREAK' && !waitingForFieldExit) {
      const substituteStreetStroll = this.freeStreetCenters
        .filter(
          (c) =>
            Math.hypot(c.x - destAnchor.x, c.z - destAnchor.z) > 3
        )
        .sort(
          (a, b) =>
            Math.hypot(a.x - agent.x, a.z - agent.z) -
            Math.hypot(b.x - agent.x, b.z - agent.z)
        );
      for (const centre of substituteStreetStroll) {
        const point = this.dwellPointAround(
          agent,
          centre,
          `street:${Math.round(centre.x)},${Math.round(centre.z)}`,
          -1,
          1.6,
          1.25
        );
        const subResult = computeStreetPath(
          this.streetGrid,
          agent.x,
          agent.z,
          point,
          {
            respectCorridors: true,
            respectFields: true,
          }
        );
        if (subResult.reachable) {
          agent.activeBreakSpot = null;
          agent.activeFaceTarget = null;
          agent.targetThemeId = null;
          agent.waypoints = offsetStreetWaypoints(
            this.streetGrid,
            subResult.waypoints,
            agent.laneOffset,
            { x: agent.x, z: agent.z }
          );
          agent.pathReachable = true;
          return;
        }
      }
      // No reachable street centre (compact44 has exactly one,
      // the enclosed camp plot): the outing falls back home —
      // his own doorstep dwell point — or the palace courtyard, never the shared partial-path stack.
      const fallbacks: Array<{
        point: AnchorPoint;
        spot: BreakAnchorSpot | null;
        themeId: ThemeId | null;
        cubeId?: number;
        approachOffset?: { dRow: number; dCol: number };
      }> = [
        {
          point: this.doorstepDwellPoint(agent),
          spot: null,
          themeId: 'house',
          cubeId: agent.homeSpot.cubeId,
          approachOffset: agent.homeSpot.approachOffset,
        },
        {
          point: this.venueDwellPoint(agent, this.palaceSpot),
          spot: this.palaceSpot,
          themeId: 'palace',
          cubeId: this.palaceSpot.cubeId,
          approachOffset: this.palaceSpot.approachOffset,
        },
      ];
      for (const fb of fallbacks) {
        const subResult = computeStreetPath(
          this.streetGrid,
          agent.x,
          agent.z,
          fb.point,
          {
            destCubeId: fb.cubeId,
            destThemeId: fb.themeId,
            destApproachOffset: fb.approachOffset,
            respectCorridors: true,
            respectFields: true,
          }
        );
        if (subResult.reachable) {
          agent.activeBreakSpot = fb.spot;
          agent.activeFaceTarget = fb.spot
            ? fb.spot.faceTarget
            : agent.homeSpot.faceTarget;
          agent.targetThemeId = fb.themeId;
          agent.waypoints = offsetStreetWaypoints(
            this.streetGrid,
            subResult.waypoints,
            agent.laneOffset,
            { x: agent.x, z: agent.z },
            fb.cubeId
          );
          agent.pathReachable = true;
          return;
        }
      }
    }

    // Element 2.5 partial path (walk to the nearest reachable cell)
    // when one exists; otherwise a long, quiet wait where he stands.
    // The old code's 4-6.5s timer here is what re-issued the same
    // unreachable destination all evening — with the failure memory
    // above, the retry now lands on the memory and waits properly.
    agent.waypoints = result.waypoints;
    agent.pathReachable = false;
    if (result.waypoints.length === 0) {
      agent.state = 'WAITING';
      // V3.2749: field-exit waits join the same quiet
      // 25-45s law; a layout change wakes him at once.
      agent.stateTimer =
        waitingRetrySeconds(agent.id, this.gameDay);
    }
  }

  private exitIndoorAtDoorstep(agent: LivingAgent): void {
    const needsExit =
      !agent.group.visible ||
      agent.insideBuilding ||
      agent.state === 'ENTERING_BUILDING' ||
      agent.state === 'ENTERING_HOME' ||
      // V3.2671: a mosque door-entry interrupted
      // mid-shrink (work change, new prayer session)
      // is visible at scale down to 0.05 — without
      // this he was routed onward tiny, facing back
      // inside; the prayer-spot anchor below already
      // knows his door. PRAYING is invisible, covered.
      agent.state === 'ENTERING_MOSQUE';
    if (needsExit) {
      const exitDoorstep =
        agent.activeDoorAnchor?.doorstep ??
        ((agent.state === 'PRAYING' || agent.state === 'ENTERING_MOSQUE') &&
        agent.prayerMosqueSpot
          ? agent.prayerMosqueSpot.doorstep
          : this.guardLivesAtPalace(agent)
            ? this.palaceSpot.doorstep
            : agent.homeSpot.doorstep);
      // Bunching fix (owner, 2026-12-06): a citizen stepping out of
      // his OWN home emerges onto his own doorstep dwell point, not
      // the shared doorstep anchor his whole household exits through
      // — otherwise a family leaving home one after another re-forms
      // the knot on the anchor before anyone walks away.
      // Crowding fix (2026-12-07): EVERY exit is personal — mosque,
      // workplace and venue crowds all emerged on the one shared
      // doorstep point and re-formed the knot there.
      const homeDoor = agent.homeSpot.doorstep;
      const exitCubeId =
        agent.activeDoorAnchor?.cubeId ??
        ((agent.state === 'PRAYING' || agent.state === 'ENTERING_MOSQUE') &&
        agent.prayerMosqueSpot
          ? agent.prayerMosqueSpot.cubeId
          : this.guardLivesAtPalace(agent)
            ? this.palaceSpot.cubeId
            : agent.homeSpot.cubeId);
      const exitPoint =
        Math.hypot(exitDoorstep.x - homeDoor.x, exitDoorstep.z - homeDoor.z) <
        0.01
          ? this.doorstepDwellPoint(agent)
          : this.personalPointAround(
              agent,
              exitDoorstep,
              `exit:${exitCubeId}`,
              exitCubeId,
              1.15
            );
      agent.x = exitPoint.x;
      agent.z = exitPoint.z;
      const y = this.getLandHeight(agent.x, agent.z);
      agent.group.position.set(agent.x, y, agent.z);
      agent.bodyPivot.position.y = 0;
      agent.group.scale.setScalar(1);
      // V3.2665: step out facing outward (see
      // doorExitHeading), set while still invisible —
      // never emerge facing back into the building.
      const exitFaceTarget =
        agent.activeDoorAnchor?.faceTarget ??
        ((agent.state === 'PRAYING' || agent.state === 'ENTERING_MOSQUE') &&
        agent.prayerMosqueSpot
          ? agent.prayerMosqueSpot.faceTarget
          : this.guardLivesAtPalace(agent)
            ? this.palaceSpot.faceTarget
            : agent.homeSpot.faceTarget);
      agent.group.rotation.y = doorExitHeading(
        exitPoint, exitFaceTarget);
      agent.group.visible = true;
    }
    agent.insideBuilding = false;
    agent.activeDoorAnchor = null;
    agent.pendingIndoorState = null;
    agent.pendingIndoorDuration = 0;
    agent.enterDoorTimer = 0;
  }

  private beginEnteringBuilding(
    agent: LivingAgent,
    anchor: DoorAnchor,
    targetState: 'WORKING' | 'ON_BREAK' | 'PLAYING' | 'AT_CLINIC',
    durationSec: number
  ): void {
    agent.state = 'ENTERING_BUILDING';
    agent.enterDoorTimer = ENTER_DOOR_DURATION;
    agent.enterStartX = agent.x;
    agent.enterStartZ = agent.z;
    agent.activeDoorAnchor = anchor;
    agent.pendingIndoorState = targetState;
    agent.pendingIndoorDuration = durationSec;
    agent.insideBuilding = false;
    agent.waypoints = [];
    agent.waypointIdx = 0;
  }

  /**
   * Shared 200ms step-forward shrink animation used by houses, mosques, and all indoor service buildings.
   * Returns true once the citizen has stepped cleanly through the doorway and is now invisible inside.
   * Mega-audit Tier 1 (V8): house doors are now ≥94% of an adult's
   * height, so entering a house needs only a slight duck (minScale
   * 0.85) — the old shrink-to-5% cartoon trick survives only where
   * door geometry was not part of the V8 pass.
   */
  private stepDoorEntryAnimation(
    agent: LivingAgent,
    doorAnchor: { doorstep: AnchorPoint; faceTarget: AnchorPoint },
    dt: number,
    minScale = 0.05
  ): boolean {
    agent.enterDoorTimer -= dt;
    const progress = THREE.MathUtils.clamp(
      1 - agent.enterDoorTimer / ENTER_DOOR_DURATION,
      0,
      1
    );
    const fx = doorAnchor.faceTarget.x - agent.enterStartX;
    const fz = doorAnchor.faceTarget.z - agent.enterStartZ;
    const flen = Math.hypot(fx, fz) || 1;
    const stepIn = 0.55 * progress;
    const curX = agent.enterStartX + (fx / flen) * stepIn;
    const curZ = agent.enterStartZ + (fz / flen) * stepIn;
    const groundY = this.getLandHeight(agent.enterStartX, agent.enterStartZ);
    agent.group.position.set(curX, groundY, curZ);
    // V3.2647: turn into the doorway like a person. The
    // final street leg can approach from any side, so the
    // direct atan2 assignment snapped the presented
    // heading up to ~180deg in one frame while stepping in.
    agent.group.rotation.y = turnToward(
      agent.group.rotation.y, Math.atan2(fx, fz), dt);
    agent.group.scale.setScalar(
      Math.max(minScale, 1 - progress * (1 - minScale))
    );

    if (agent.enterDoorTimer <= 0) {
      agent.x = doorAnchor.doorstep.x;
      agent.z = doorAnchor.doorstep.z;
      agent.group.position.set(agent.x, groundY, agent.z);
      agent.group.scale.setScalar(1);
      agent.group.visible = false;
      return true;
    }
    return false;
  }

  private buildScheduleStateView(): ScheduleStateView {
    return {
      clock: {
        secondsOfDay: this.clockSecondsOfDay,
        // minuteOfDayOf derives the minute from totalGameSeconds when
        // present; a literal 0 froze every schedule at 08:00, so
        // citizens stayed WORKING/PLAYING past the 22:00 sleep law.
        totalGameSeconds:
          (this.clockSecondsOfDay -
            CLOCK_CONSTANTS.DEFAULT_START_SECONDS_OF_DAY +
            CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY) %
          CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY,
      },
      cubes: this.lastCubes,
      totalMonths: this.totalMonths,
      population: this.lastPopulation,
      citizens: this.lastCitizens,
    };
  }

  /**
   * Guards-as-citizens (2026-12-06): a guard bound to a registry citizen
   * LIVES at his real home like every citizen — the palace is his
   * workplace, not his house. Only a citizen-less police figure (none
   * exist after this build; the advisor is a separate figure) would
   * bunk at the palace, as the old synthetic guards did.
   */
  private guardLivesAtPalace(agent: LivingAgent): boolean {
    return agent.role === 'police' && agent.citizenId === null;
  }

  private resolveAgentSchedule(agent: LivingAgent): {
    phase: SchedulePhase;
    isStudent: boolean;
    hasRealShift: boolean;
  } {
    const view = this.buildScheduleStateView();
    let citizen =
      agent.citizenId !== null
        ? this.citizenById.get(agent.citizenId) ?? null
        : null;

    if (!citizen) {
      // Visual-only fallback for citizen-less figures (the advisor's
      // kind) or shoreline fishers. Guards are registry citizens since
      // 2026-12-06 and never take this path — they resolve above.
      const synthAge =
        agent.role === 'child' ? 9 : agent.role === 'elder' ? 62 : 28;
      const synthBirthMonth = this.totalMonths - synthAge;
      citizen = {
        id: agent.id,
        name: agent.name,
        gender: agent.isFemale ? 'f' : 'm',
        birthMonth: synthBirthMonth,
        householdId: 0,
        homeCubeId: agent.homeSpot.cubeId,
        spouseId: null,
        parentIds: null,
        jobCubeId:
          agent.role === 'police' || agent.role === 'child'
            ? null
            : agent.workSpot?.cubeId ?? null,
        jobThemeId:
          agent.role === 'police' || agent.role === 'child'
            ? null
            : agent.workSpot?.themeId ?? null,
        wealth: 0,
        attrs: {
          physical: 50,
          professional: 50,
          social: 50,
          health: 50,
          intelligence: 50,
        },
        traits: generateTraits(agent.id, synthBirthMonth),
        memories: [],
        opinionOfKing: 0,
        needHistory7: [],
        preferredVenueCubeId: null,
        cvFiled: false,
        housingRequestMonth: null,
      };
    }

    const shift = getCitizenShift(citizen, view, this.lastStaffedSlots, this.workingIds);
    const phase = getSchedulePhase(citizen, view, this.lastStaffedSlots, this.workingIds);
    return {
      phase,
      isStudent: shift?.template === 'SCHOOL',
      hasRealShift: shift !== null,
    };
  }

  private tuckAgentIndoors(agent: LivingAgent): void {
    agent.doorstepBouts = 0;
    const anchor =
      this.guardLivesAtPalace(agent) ? this.palaceSpot : agent.homeSpot;
    agent.x = anchor.doorstep.x;
    agent.z = anchor.doorstep.z;
    const y = this.getLandHeight(agent.x, agent.z);
    agent.group.position.set(agent.x, y, agent.z);
    agent.bodyPivot.position.y = 0;
    agent.group.scale.setScalar(1);
    agent.group.visible = false;
    agent.state = 'AT_HOME';
    agent.stateTimer = 3.0;
    agent.waypoints = [];
    agent.waypointIdx = 0;
    agent.activeBreakSpot = null;
    agent.targetThemeId = 'house';
    agent.activeFaceTarget = anchor.faceTarget;
    agent.insideBuilding = false;
    agent.activeDoorAnchor = null;
    agent.pendingIndoorState = null;
    agent.pendingIndoorDuration = 0;
  }

  private routeAgentHome(agent: LivingAgent): void {
    if (agent.state === 'AT_HOME' && !agent.group.visible) {
      agent.stateTimer = 3.0;
      return;
    }
    if (agent.state === 'ENTERING_HOME' || agent.state === 'TO_HOME') {
      return;
    }
    this.exitIndoorAtDoorstep(agent);
    const anchor =
      this.guardLivesAtPalace(agent) ? this.palaceSpot : agent.homeSpot;
    agent.activeBreakSpot = null;
    agent.state = 'TO_HOME';
    agent.stateTimer = 0;
    // Crowding fix: he walks to HIS OWN doorstep point — a household
    // arriving together no longer converges on the one shared anchor
    // and queues inside each other's bodies at the door.
    this.routeAgentTo(
      agent,
      this.guardLivesAtPalace(agent)
        ? this.personalPointAround(
            agent,
            anchor.doorstep,
            `exit:${anchor.cubeId}`,
            anchor.cubeId,
            1.15
          )
        : this.doorstepDwellPoint(agent),
      this.guardLivesAtPalace(agent) ? 'palace' : 'house',
      anchor.faceTarget,
      anchor.cubeId,
      anchor.approachOffset
    );
  }

  public setOnPrayerCompleted(
    cb?: (sessionId: number, citizenId: number) => void
  ): void {
    this.onPrayerCompleted = cb;
  }

  private isInPrayerFlow(state: RoutineState): boolean {
    return (
      state === 'TO_PRAYER' ||
      state === 'ENTERING_MOSQUE' ||
      state === 'PRAYING' ||
      state === 'RETURNING_FROM_PRAYER'
    );
  }

  private routeReturnFromPrayer(agent: LivingAgent): void {
    const { phase, isStudent, hasRealShift } = this.resolveAgentSchedule(agent);
    agent.lastSchedulePhase = phase;
    agent.activeBreakSpot = null;
    agent.state = 'RETURNING_FROM_PRAYER';
    agent.stateTimer = 0;

    if (
      (phase === 'commute' || phase === 'working') &&
      hasRealShift &&
      agent.workSpot &&
      !isStudent
    ) {
      agent.prayerReturnTarget = 'work';
      agent.workSpotIdx = this.chooseWorkSpotIdx(agent);
      const targetPt =
        this.workSpotPoint(agent, agent.workSpotIdx);
      this.routeAgentTo(
        agent,
        targetPt,
        agent.workSpot.themeId,
        agent.workSpot.faceTarget,
        agent.workSpot.cubeId,
        agent.workSpot.approachOffset
      );
      return;
    }

    if (
      (phase === 'school' || (phase === 'commute' && isStudent)) &&
      this.schoolSpots.length > 0
    ) {
      agent.prayerReturnTarget = 'school';
      const s = this.schoolSpots[agent.id % this.schoolSpots.length];
      agent.playKind = 'school';
      this.routeAgentTo(
        agent,
        s.doorstep,
        'school',
        s.faceTarget,
        s.cubeId,
        s.approachOffset
      );
      return;
    }

    if (phase === 'evening') {
      agent.prayerReturnTarget = 'break';
      // Citizen-life fix: the post-prayer evening venue is the same
      // personal choice as any outing (and counts as the day's outing).
      this.beginOuting(agent);
      this.routeAgentToLeisure(agent);
      return;
    }

    // sleep or home_morning -> walk home cleanly
    agent.prayerReturnTarget = 'home';
    const anchor = this.guardLivesAtPalace(agent) ? this.palaceSpot : agent.homeSpot;
    this.routeAgentTo(
      agent,
      anchor.doorstep,
      this.guardLivesAtPalace(agent) ? 'palace' : 'house',
      anchor.faceTarget,
      anchor.cubeId,
      anchor.approachOffset
    );
  }

  private syncActivePrayer(session: ActivePrayerSession | null): void {
    if (!session || session.logged) {
      this.offscreenPrayerTimers.clear();
      this.offscreenPrayerDispatchedKey = null;
      for (let i = 0; i < this.agents.length; i++) {
        const a = this.agents[i];
        if (a.state === 'TO_PRAYER') {
          a.prayerMosqueSpot = null;
          a.prayerReturnTarget = null;
          this.assignNextRoutine(a);
        }
      }
      return;
    }

    const attendeeMosque = new Map<number, {
      mosqueCubeId: number; mosqueSlot: SlotIndex;
    }>();
    for (let i = 0; i < session.attendees.length; i++) {
      const att = session.attendees[i];
      attendeeMosque.set(att.citizenId, att);
    }
    const completedSet = new Set<number>(session.completedCitizenIds);
    const visibleCitizenIds = new Set<number>();

    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      if (a.citizenId === null) continue;
      visibleCitizenIds.add(a.citizenId);

      const booked = attendeeMosque.get(a.citizenId);
      if (booked === undefined || completedSet.has(a.citizenId)) continue;
      // V3.493: an attendee knocked out of the prayer flow (unreachable
      // doorstep -> WAITING, routine interruption) was skipped forever
      // by session id and never completed. Only skip while actually
      // walking/entering/praying; otherwise route him again.
      if (a.prayerSessionId === session.id && this.isInPrayerFlow(a.state)) continue;

      // V3.2684: dispatch to the exact slot the
      // session booked — no fallback to any other
      // mosque slot of the cube; if his slot no
      // longer stands he is not sent to the other.
      const mosqueSpot = this.mosqueSpots
        .get(booked.mosqueCubeId)
        ?.find((s) => s.slot === booked.mosqueSlot);
      if (!mosqueSpot) continue;

      this.exitIndoorAtDoorstep(a);
      a.prayerSessionId = session.id;
      a.prayerMosqueSpot = mosqueSpot;
      a.prayerTimer = 0;
      a.prayerReturnTarget = null;
      a.activeBreakSpot = null;
      a.state = 'TO_PRAYER';
      a.stateTimer = 0;
      a.bodyPivot.rotation.x = a.role === 'elder' ? 0.14 : 0;
      a.bodyPivot.rotation.z = 0;
      if (a.castingPivot) {
        a.castingPivot.rotation.x = 0;
      }

      this.routeAgentTo(
        a,
        mosqueSpot.doorstep,
        'mosque',
        mosqueSpot.faceTarget,
        mosqueSpot.cubeId,
        mosqueSpot.approachOffset
      );
    }

    // Prune any offscreen prayer timers for citizens no longer alive in the registry
    if (this.lastCitizens.length > 0 || this.citizenById.size === 0) {
      for (const cid of this.offscreenPrayerTimers.keys()) {
        if (!this.citizenById.has(cid)) {
          this.offscreenPrayerTimers.delete(cid);
        }
      }
    }

    // For kingdoms with > MAX_VISIBLE_AGENTS citizens (or visual police offset), track off-screen selected attendees
    // using real street-grid reachability + realistic walk time + 1 game-minute prayer duration (never teleporting)
    const dispatchKey = `${session.id}`;
    if (this.offscreenPrayerDispatchedKey !== dispatchKey) {
      this.offscreenPrayerTimers.clear();
      this.offscreenPrayerDispatchedKey = dispatchKey;

      for (let i = 0; i < session.attendees.length; i++) {
        const att = session.attendees[i];
        if (
          completedSet.has(att.citizenId) ||
          visibleCitizenIds.has(att.citizenId)
        ) {
          continue;
        }
        const mosqueSpot = this.mosqueSpots
          .get(att.mosqueCubeId)
          ?.find((s) => s.slot === att.mosqueSlot);
        if (!mosqueSpot || !this.streetGrid) continue;
        const cit = this.citizenById.get(att.citizenId);
        if (!cit) continue;
        // V3.732: start from standing shelter (V3.704 law), not raw
        // homeCubeId — a hotel tenant walks from his hotel, a stale
        // home id on a farm/foreign plot starts nobody there.
        const startCubeId = cit.jobCubeId ??
          standingShelterCube(this.lastCubes, cit)?.id ??
          this.palaceSpot.cubeId;
        const startCube = this.lastCubes[startCubeId];
        const startPt = startCube
          ? cellToWorldCenter(startCube.row, startCube.col)
          : this.palaceSpot.doorstep;
        const path = computeStreetPath(
          this.streetGrid,
          startPt.x,
          startPt.z,
          mosqueSpot.doorstep,
          {
            destCubeId: mosqueSpot.cubeId,
            destThemeId: 'mosque',
            destApproachOffset: mosqueSpot.approachOffset,
            respectCorridors: true,
            respectFields: true,
          }
        );
        if (!path.reachable) continue;
        let pathLen = 0;
        let px = startPt.x;
        let pz = startPt.z;
        for (let w = 0; w < path.waypoints.length; w++) {
          pathLen += Math.hypot(path.waypoints[w].x - px, path.waypoints[w].z - pz);
          px = path.waypoints[w].x;
          pz = path.waypoints[w].z;
        }
        const walkSeconds = pathLen / AUTHORED_WALK_SPEED;
        this.offscreenPrayerTimers.set(att.citizenId, {
          sessionId: session.id,
          mosqueCubeId: att.mosqueCubeId,
          mosqueSlot: att.mosqueSlot,
          remaining: walkSeconds + CLOCK_CONSTANTS.REAL_SECONDS_PER_GAME_MINUTE,
        });
      }
    }
  }

  private enforceScheduleTransition(agent: LivingAgent): void {
    agent.millTarget = null;
    agent.millAnchor = null;
    agent.millTimer = Math.max(agent.millTimer, 2.5);
    if (this.isInPrayerFlow(agent.state)) {
      return;
    }
    const { phase, isStudent, hasRealShift } = this.resolveAgentSchedule(agent);
    agent.lastSchedulePhase = phase;

    // Mega-audit Tier 1 (V1): illness outranks the schedule — a stage-2
    // patient leaves for the clinic, a stage-3 patient goes home, at
    // the first phase change after the illness lands.
    if (phase !== 'sleep' && this.applyIllnessBehaviour(agent)) {
      return;
    }

    if (phase === 'sleep') {
      if (agent.state === 'AT_HOME') {
        this.tuckAgentIndoors(agent);
      } else {
        this.routeAgentHome(agent);
      }
      return;
    }

    if (phase === 'commute' || phase === 'working') {
      if (isStudent && this.schoolSpots.length > 0) {
        const alreadyInSchoolFlow =
          (agent.state === 'PLAYING' && agent.playKind === 'school') ||
          (agent.state === 'ENTERING_BUILDING' &&
            agent.pendingIndoorState === 'PLAYING' &&
            agent.playKind === 'school');
        if (!alreadyInSchoolFlow) {
          this.exitIndoorAtDoorstep(agent);
          const s = this.schoolSpots[agent.id % this.schoolSpots.length];
          agent.state = 'PLAYING';
          agent.stateTimer = 0;
          agent.playKind = 'school';
          this.routeAgentTo(
            agent,
            s.doorstep,
            'school',
            s.faceTarget,
            s.cubeId,
            s.approachOffset
          );
        }
        return;
      }
      if (hasRealShift && agent.workSpot) {
        const alreadyInWorkFlow =
          agent.state === 'TO_WORK' ||
          agent.state === 'WORKING' ||
          (agent.state === 'ENTERING_BUILDING' &&
            agent.pendingIndoorState === 'WORKING');
        if (!alreadyInWorkFlow) {
          this.exitIndoorAtDoorstep(agent);
          agent.activeBreakSpot = null;
          agent.state = 'TO_WORK';
          agent.stateTimer = 0;
          agent.workSpotIdx = this.chooseWorkSpotIdx(agent);
          const targetPt =
this.workSpotPoint(agent, agent.workSpotIdx);
          this.routeAgentTo(
            agent,
            targetPt,
            agent.workSpot.themeId,
            agent.workSpot.faceTarget,
            agent.workSpot.cubeId,
            agent.workSpot.approachOffset
          );
        }
        return;
      }
    }

    if (phase === 'school' && this.schoolSpots.length > 0) {
      const alreadyInSchoolFlow =
        (agent.state === 'PLAYING' && agent.playKind === 'school') ||
        (agent.state === 'ENTERING_BUILDING' &&
          agent.pendingIndoorState === 'PLAYING' &&
          agent.playKind === 'school');
      if (!alreadyInSchoolFlow) {
        this.exitIndoorAtDoorstep(agent);
        const s = this.schoolSpots[agent.id % this.schoolSpots.length];
        agent.state = 'PLAYING';
        agent.stateTimer = 0;
        agent.playKind = 'school';
        this.routeAgentTo(
          agent,
          s.doorstep,
          'school',
          s.faceTarget,
          s.cubeId,
          s.approachOffset
        );
      }
      return;
    }

    if (phase === 'home_morning' && hasRealShift) {
      if (agent.state === 'AT_HOME') {
        agent.stateTimer = 3.0;
      } else {
        this.routeAgentHome(agent);
      }
      return;
    }

    if (
      phase === 'evening' &&
      (agent.state === 'WORKING' ||
        agent.state === 'TO_WORK' ||
        (agent.state === 'PLAYING' && agent.playKind === 'school') ||
        (agent.state === 'ENTERING_BUILDING' &&
          (agent.pendingIndoorState === 'WORKING' ||
            agent.pendingIndoorState === 'PLAYING')))
    ) {
      agent.stateTimer = 0;
      this.assignNextRoutine(agent);
    }
  }

  public setClockSeconds(secondsOfDay: number): void {
    const prevMinute = Math.floor(this.clockSecondsOfDay / 60);
    this.clockSecondsOfDay = secondsOfDay;
    const nextMinute = Math.floor(this.clockSecondsOfDay / 60);
    if (prevMinute === nextMinute) return;

    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      if (this.isInPrayerFlow(a.state)) continue;
      const { phase } = this.resolveAgentSchedule(a);
      if (phase !== a.lastSchedulePhase) {
        this.enforceScheduleTransition(a);
      }
    }
  }

  private assignNextRoutine(agent: LivingAgent): void {
    // Motion2: a new routine cancels milling and lets limbs settle.
    agent.millTarget = null;
    agent.millAnchor = null;
    agent.millTimer = Math.max(agent.millTimer, 2.5);
    const { phase, isStudent, hasRealShift } = this.resolveAgentSchedule(agent);
    agent.lastSchedulePhase = phase;

    // Sleep (22:00–05:00 for all non-NIGHT citizens): remain indoors invisible, or walk straight home
    if (phase === 'sleep') {
      if (agent.state === 'AT_HOME') {
        this.tuckAgentIndoors(agent);
      } else {
        this.routeAgentHome(agent);
      }
      return;
    }

    // Mega-audit Tier 1 (V1): any new routine decision re-checks the
    // illness takeover first (this is also the exit from a finished
    // clinic session: visited today -> home to rest). A fresh routine
    // likewise ends any staged inheritance gathering.
    agent.gatheringText = null;
    if (this.applyIllnessBehaviour(agent)) {
      return;
    }

    // Morning before shift for scheduled workers/students: remain resting at home until commute window
    if (phase === 'home_morning' && hasRealShift) {
      if (agent.state === 'AT_HOME') {
        this.tuckAgentIndoors(agent);
      } else {
        this.routeAgentHome(agent);
      }
      return;
    }

    // Commute or active work shift for citizens with real registry jobs
    if ((phase === 'commute' || phase === 'working') && hasRealShift && agent.workSpot && !isStudent) {
      if (agent.state === 'WORKING') {
        if (INDOOR_SERVICE_THEMES.has(agent.workSpot.themeId) && !agent.insideBuilding) {
          this.beginEnteringBuilding(
            agent,
            {
              cubeId: agent.workSpot.cubeId,
              themeId: agent.workSpot.themeId,
              slot: agent.workSpot.slot,
              doorstep: agent.workSpot.doorstep,
              faceTarget: agent.workSpot.faceTarget,
            },
            'WORKING',
            5.2 + visualRandom() * 3.5
          );
          return;
        }
        agent.stateTimer = 5.2 + visualRandom() * 3.5;
        return;
      }
      this.exitIndoorAtDoorstep(agent);
      agent.activeBreakSpot = null;
      agent.state = 'TO_WORK';
      agent.stateTimer = 0;
      agent.workSpotIdx = this.chooseWorkSpotIdx(agent);
      const targetPt = this.workSpotPoint(agent, agent.workSpotIdx);
      this.routeAgentTo(
        agent,
        targetPt,
        agent.workSpot.themeId,
        agent.workSpot.faceTarget,
        agent.workSpot.cubeId,
        agent.workSpot.approachOffset
      );
      return;
    }

    // Student commute / active school hours when a staffed school exists
    if ((phase === 'school' || (phase === 'commute' && isStudent)) && this.schoolSpots.length > 0) {
      if (agent.state === 'PLAYING' && agent.playKind === 'school' && agent.insideBuilding) {
        agent.stateTimer = 4.0 + visualRandom() * 2.5;
        return;
      }
      this.exitIndoorAtDoorstep(agent);
      agent.activeBreakSpot = null;
      const s = this.schoolSpots[agent.id % this.schoolSpots.length];
      agent.state = 'PLAYING';
      agent.stateTimer = 0;
      agent.playKind = 'school';
      this.routeAgentTo(
        agent,
        s.doorstep,
        'school',
        s.faceTarget,
        s.cubeId,
        s.approachOffset
      );
      return;
    }

    this.exitIndoorAtDoorstep(agent);
    agent.activeBreakSpot = null;

    if (agent.role === 'police') {
      agent.state = 'PATROL';
      agent.patrolStep += 1;
      if (agent.patrolStep % 2 === 0 || this.freeStreetCenters.length === 0) {
        agent.patrolAtPalace = true;
        // Crowding fix: each guard pauses at his OWN palace post
        // point, not the one doorstep both guards (and the advisor
        // beside it) converged on.
        this.routeAgentTo(
          agent,
          this.personalPointAround(
            agent,
            this.palaceSpot.doorstep,
            `patrol:${this.palaceSpot.cubeId}`,
            this.palaceSpot.cubeId,
            1.5
          ),
          'palace',
          this.palaceSpot.faceTarget,
          this.palaceSpot.cubeId,
          this.palaceSpot.approachOffset
        );
      } else {
        agent.patrolAtPalace = false;
        const streetPt =
          this.freeStreetCenters[
            (agent.patrolStep * 3 + agent.id) % this.freeStreetCenters.length
          ];
        this.routeAgentTo(
          agent,
          this.personalPointAround(
            agent,
            streetPt,
            `patrol-street:${Math.round(streetPt.x)},${Math.round(streetPt.z)}`,
            -1,
            1.5
          ),
          null,
          null
        );
      }
      return;
    }

    if (agent.role === 'child') {
      agent.state = 'PLAYING';
      // Mega-audit Tier 1 (V4): in the evening a child joins his
      // parents at their break venue when a parent is visibly there —
      // the family spends the evening together in the world, not as a
      // name list in a card.
      if (phase === 'evening') {
        const childCitizen =
          agent.citizenId !== null
            ? (this.citizenById.get(agent.citizenId) ?? null)
            : null;
        const parentIds = childCitizen?.parentIds ?? null;
        if (parentIds) {
          for (const p of this.agents) {
            const parentSpot = p.activeBreakSpot;
            if (
              p.citizenId !== null &&
              (parentIds[0] === p.citizenId || parentIds[1] === p.citizenId) &&
              (p.state === 'TO_BREAK' || p.state === 'ON_BREAK') &&
              parentSpot &&
              // V3.2675: never copy a family venue
              // that no longer stands — a parent not
              // yet released by the safety guard in
              // this same pass still carries the
              // demolished spot.
              this.breakSpots.some(
                (s) =>
                  s.cubeId === parentSpot.cubeId &&
                  s.themeId === parentSpot.themeId
              )
            ) {
              agent.playKind = 'venue';
              agent.doorstepBouts = 0;
              agent.activeBreakSpot = parentSpot;
              this.beginOuting(agent);
              this.routeAgentTo(
                agent,
                INDOOR_SERVICE_THEMES.has(parentSpot.themeId)
                  ? parentSpot.doorstep
                  : this.venueDwellPoint(agent, parentSpot),
                parentSpot.themeId,
                parentSpot.faceTarget,
                parentSpot.cubeId,
                parentSpot.approachOffset
              );
              return;
            }
          }
        }
      }
      const roll = visualRandom();
      // Citizen-life fix: at most three garden trips a day — after
      // that a child plays at his own doorstep instead of bouncing
      // house<->garden every few seconds.
      if (
        this.gardenSpots.length > 0 &&
        roll < CHILD_GARDEN_PLAY_CHANCE &&
        this.outingsUsedToday(agent) < 3
      ) {
        const g = this.gardenSpots[agent.id % this.gardenSpots.length];
        agent.playKind = 'garden';
        agent.doorstepBouts = 0;
        this.beginOuting(agent);
        this.routeAgentTo(
          agent,
          // Crowding fix: children play at personal points in the
          // garden, not stacked on its one doorstep.
          this.personalPointAround(agent, g.doorstep, `venue:${g.cubeId}`, g.cubeId, 1.4),
          'garden',
          g.faceTarget,
          g.cubeId,
          g.approachOffset
        );
      } else {
        // Mega-audit Tier 1 (V4): a child plays at HIS OWN family's
        // doorstep — never at a stranger's randomly chosen house.
        //
        // Door-jam fix (owner, 2026-12-05): two changes. (1) BOUNDED
        // bouts: after one doorstep-play bout the child goes INDOORS
        // for a rest instead of re-rolling the same doorstep all day
        // (the pre-fix behaviour pinned children at the door for
        // ~2,400 continuous seconds, measured). (2) HIS OWN point:
        // he plays at his per-citizen doorstep dwell offset, not the
        // shared anchor his siblings all target too.
        if (agent.doorstepBouts >= 1) {
          this.routeAgentHome(agent);
          return;
        }
        agent.doorstepBouts++;
        agent.playKind = 'house';
        const h = agent.homeSpot;
        this.routeAgentTo(
          agent,
          this.doorstepDwellPoint(agent),
          'house',
          h.faceTarget,
          h.cubeId,
          h.approachOffset
        );
      }
      return;
    }

    if (agent.role === 'elder') {
      if (agent.state === 'AT_HOME' || agent.state === 'WAITING') {
        // Citizen-life fix: at most two leisure outings a day — after
        // that an elder stays home instead of pacing home<->venue.
        if (this.outingsUsedToday(agent) >= 2) {
          // Crowding fix: outings done = rest INDOORS (truthful
          // AT_HOME), not standing visible at the shared doorstep
          // for 25-50s with the whole household.
          if (agent.state === 'AT_HOME') this.tuckAgentIndoors(agent);
          else agent.stateTimer =
            25 + deterministicUnit(agent.id * 23 + this.gameDay) * 25;
          return;
        }
        this.beginOuting(agent);
        agent.state = 'TO_BREAK';
        this.routeAgentToLeisure(agent);
      } else {
        agent.state = 'TO_HOME';
        this.routeAgentTo(
          agent,
          this.doorstepDwellPoint(agent),
          'house',
          agent.homeSpot.faceTarget,
          agent.homeSpot.cubeId,
          agent.homeSpot.approachOffset
        );
      }
      return;
    }

    // Evening / post-work routine for workers (shift ended, before 22:00 sleep)
    if (agent.workSpot && hasRealShift) {
      if (agent.state === 'WORKING' || agent.state === 'AT_HOME' || agent.state === 'WAITING') {
        // Citizen-life fix: ONE evening outing after the shift — then
        // home for the night, not an endless home<->venue shuttle.
        if (this.outingsUsedToday(agent) >= 1) {
          if (agent.state === 'AT_HOME') {
            this.tuckAgentIndoors(agent);
          } else {
            this.routeAgentHome(agent);
          }
          return;
        }
        this.beginOuting(agent);
        agent.state = 'TO_BREAK';
        this.routeAgentToLeisure(agent);
        return;
      }
      agent.state = 'TO_HOME';
      this.routeAgentTo(
        agent,
        this.doorstepDwellPoint(agent),
        'house',
        agent.homeSpot.faceTarget,
        agent.homeSpot.cubeId,
        agent.homeSpot.approachOffset
      );
      return;
    }

    // General townsfolk (unemployed adults without assigned workplace — never routed to a workplace)
    if (agent.state === 'AT_HOME' || agent.state === 'WAITING') {
      // Citizen-life fix: at most two leisure outings a day, then
      // home — a townsman has a day, not a shuttle route.
      if (this.outingsUsedToday(agent) >= 2) {
        if (agent.state === 'AT_HOME') this.tuckAgentIndoors(agent);
        else agent.stateTimer =
          25 + deterministicUnit(agent.id * 23 + this.gameDay) * 25;
        return;
      }
      this.beginOuting(agent);
      agent.state = 'TO_BREAK';
      this.routeAgentToLeisure(agent);
    } else {
      agent.state = 'TO_HOME';
      this.routeAgentTo(
        agent,
        this.doorstepDwellPoint(agent),
        'house',
        agent.homeSpot.faceTarget,
        agent.homeSpot.cubeId,
        agent.homeSpot.approachOffset
      );
    }
  }

  /**
   * Graphics Round 2 (E5): switch the citizen outfit palette. Pharaonic
   * mode = white/cream linen garments, one lapis accent dress, turquoise
   * apron accent, dark kohl hair, gold collar bands on. Base mode restores
   * the exact captured colours. Perf68: citizen colours are baked
   * vertex-colours at build time, so recolouring the shared materials
   * alone cannot move an existing body — every existing body (town incl.
   * anonymous, camp, advisor) is rebuilt here, both ways, preserving
   * transform/visibility/pose; createAgentMesh builds the pharaonic
   * collar with the new palette's visibility. One-time cost on toggle.
   */
  public setPharaonicOutfits(active: boolean): void {
    if (active === this.pharaonicOutfits) return;
    this.pharaonicOutfits = active;

    const garmentMats: THREE.MeshStandardMaterial[] = [
      this.farmerMat,
      this.fisherMat,
      this.minerMat,
      this.woodcutterMat,
      this.bakerMat,
      this.shopkeeperMat,
      this.managerMat,
      this.elderMat,
      this.policeMat,
      this.apronAccentMat,
      ...this.manMats,
      ...this.womanMats,
      ...this.childMats,
      ...this.scarfMats,
      ...this.hairMats,
      ...this.legMats,
    ];

    if (!this.paletteBackup) {
      this.paletteBackup = new Map();
      for (const m of garmentMats) {
        this.paletteBackup.set(m, m.color.getHex());
      }
    }

    if (!active) {
      for (const m of garmentMats) {
        const hex = this.paletteBackup.get(m);
        if (hex !== undefined) m.color.setHex(hex);
      }
    } else {
      const setAll = (mats: THREE.MeshStandardMaterial[], hexes: number[]) => {
        mats.forEach((m, i) => m.color.setHex(hexes[i % hexes.length]));
      };
      // White/cream linen for every working garment, role told by trim only
      this.farmerMat.color.setHex(0xe6d7b4);
      this.fisherMat.color.setHex(0xdccfae);
      this.minerMat.color.setHex(0xd8c9a4);
      this.woodcutterMat.color.setHex(0xe2d2ac);
      this.bakerMat.color.setHex(0xf7efdd);
      this.shopkeeperMat.color.setHex(0xefe0bc);
      this.managerMat.color.setHex(0xf2e6c8);
      this.elderMat.color.setHex(0xf5eedd);
      this.policeMat.color.setHex(0x2c56a8); // lapis uniform
      this.apronAccentMat.color.setHex(0x2fa3a0); // turquoise accent
      setAll(this.manMats, [0xf2e8d5, 0xe9dcc0, 0xdfcfa8]);
      setAll(this.womanMats, [0xf5eedd, 0x2c56a8, 0xe8d9b8, 0xf0e2c4]);
      setAll(this.childMats, [0xf7efdd, 0xefe3c2, 0xe9d9ae, 0xf3e8ce]);
      setAll(this.scarfMats, [0xf5eedd, 0xe9bc55]); // linen + gold
      setAll(this.hairMats, [0x17110c, 0x1f150d, 0x120d09]); // dark kohl
      setAll(this.legMats, [0xe8dcc0, 0xdfcfa8, 0xefe3c2]);
    }

    // Perf68 B1 (senior review): rebuild EVERY existing body now.
    // The old path only invalidated town agents' wardrobeKey, but the
    // sync matching pass is signature-gated (palette is not in the
    // signature), camp/advisor bodies have no such path at all, and
    // anonymous town bodies fail the spec.citizen rebuild condition —
    // all of them kept stale baked colours (and stale collars).
    // createAgentMesh applies the composition rule (package palette
    // suppresses the per-citizen wardrobe override while active; the
    // override returns when the package is switched off).
    const swapBody = (
      holder: {
        group: THREE.Group;
        bodyPivot: THREE.Group;
        limbs: AgentLimbs;
        castingPivot?: THREE.Group | null;
      },
      built: ReturnType<PeopleAgentsManager['createAgentMesh']>
    ): void => {
      const old = holder.group;
      built.root.position.copy(old.position);
      built.root.rotation.copy(old.rotation);
      built.root.scale.copy(old.scale);
      built.root.visible = old.visible;
      built.bodyPivot.rotation.copy(holder.bodyPivot.rotation);
      built.limbs.armL.rotation.copy(holder.limbs.armL.rotation);
      built.limbs.armR.rotation.copy(holder.limbs.armR.rotation);
      built.limbs.legL.rotation.copy(holder.limbs.legL.rotation);
      built.limbs.legR.rotation.copy(holder.limbs.legR.rotation);
      if (built.castingPivot && holder.castingPivot) {
        built.castingPivot.rotation.copy(holder.castingPivot.rotation);
      }
      this.removeAgentGroup(old);
      this.group.add(built.root);
      holder.group = built.root;
      holder.bodyPivot = built.bodyPivot;
      holder.limbs = built.limbs;
      if ('castingPivot' in holder) holder.castingPivot = built.castingPivot;
    };

    for (const agent of this.agents) {
      const citizen =
        agent.citizenId !== null
          ? this.citizenById.get(agent.citizenId)
          : undefined;
      const built = this.createAgentMesh(
        agent.id,
        agent.role,
        citizen?.id ?? agent.id,
        this.wardrobeRobeMaterial(citizen, agent.role),
        citizen ? getCitizenRenderWardrobe(citizen).shoesColor : undefined,
        null, false,
        this.wardrobeAccentMaterial(citizen, agent.role),
        this.lookOf(citizen),
        this.identityOf(citizen), undefined, undefined,
        this.styleOf(citizen),
        agent.workSpot?.themeId
      );
      agent.toolKey = fallbackToolFor(
        agent.role, agent.workSpot?.themeId);
      // V3.1255 owner: no mark above any head — drop any legacy
      // marker instead of carrying it to the rebuilt body.
      if (agent.statusMarker?.parent) agent.statusMarker.parent.remove(agent.statusMarker);
      agent.statusMarker = null;
      agent.statusMarkerKind = 'none';
      swapBody(agent, built);
      agent.wardrobeKey = citizen ? this.renderKeyOf(citizen) : '';
    }
    for (const campAgent of this.campAgents.values()) {
      const citizen = this.citizenById.get(campAgent.citizenId);
      const built = this.createAgentMesh(
        campAgent.agentId,
        campAgent.role,
        campAgent.citizenId,
        this.wardrobeRobeMaterial(citizen, campAgent.role),
        citizen ? getCitizenRenderWardrobe(citizen).shoesColor : undefined,
        null, false,
        this.wardrobeAccentMaterial(citizen, campAgent.role),
        this.lookOf(citizen),
        this.identityOf(citizen), undefined, undefined,
        this.styleOf(citizen)
      );
      swapBody(campAgent, built);
      campAgent.wardrobeKey = citizen ? this.renderKeyOf(citizen) : '';
    }
    if (this.advisorAgent) {
      const built = this.createAgentMesh(
        ADVISOR_AGENT_ID,
        'manager',
        ADVISOR_AGENT_ID,
        this.wardrobeMaterial(0x14524a),
        undefined, null, false, null, undefined,
        { gender: 'm', ageBand: 'adult', profession: 'manager' }
      );
      // V3.2488: rebuild kept a plain manager body —
      // cloak/staff/scale were spawn-only and
      // ensureAdvisorFigure early-returns afterwards,
      // so switching the package stripped the advisor
      // for good. Decorate every rebuild like spawn.
      this.decorateAdvisor(built);
      swapBody(this.advisorAgent, built);
      this.advisorAgent.wardrobeKey = '';
    }
  }

  public sync(
    cubes: Cube[],
    population: number,
    satisfaction: number,
    staffedSlots: Set<string>,
    seaCoords: AnchorPoint[],
    camp?: ArrivalCamp,
    citizens?: Citizen[],
    clockSecondsOfDay?: number,
    totalMonths?: number,
    activePrayer?: ActivePrayerSession | null,
    gameDay?: number,
    // Mega-audit Tier 1 (V5): settled estates, for staging the
    // inheritance moment in the world during its settlement month.
    estates?: EstateRecord[],
    // V3.84 P0: the kingdom's bridges. The owner street grid is
    // built WITH them, so his citizens route over the deck (the
    // drawn mesh alone never made the sea cell walkable).
    bridges: readonly Bridge[] = [],
    // V3.88: citizens carrying a transport leg right now — drawn by
    // the transport layer as themselves; never duplicated here.
    carrierCitizenIds: ReadonlySet<number> = new Set(),
    externalDeckOccupants: readonly { x: number; z: number }[] = []
  ): void {
    this.externalDeckOccupants = [...externalDeckOccupants];
    // Safe deferred removal: a bridge removed under a citizen's
    // feet stays in the grid (retiring) until the deck empties;
    // admission holds new entrants at the bank meanwhile.
    if (this.streetGrid && this.bridges.length > 0) {
      const occupantPoints = [
        ...this.agents.filter((a) => a.group.visible && !a.insideBuilding)
          .map((a) => ({ x: a.x, z: a.z })),
        ...[...this.campAgents.values()].map((c) => ({ x: c.x, z: c.z })),
      ];
      const retiring = bridgesToRetire(
        this.bridges, bridges, this.streetGrid, occupantPoints);
      this.retiringBridgeIds = new Set(retiring.map((b) => b.id));
      if (retiring.length > 0) bridges = [...bridges, ...retiring];
    } else {
      this.retiringBridgeIds = new Set();
    }
    this.bridges = [...bridges];
    this.lastCubes = cubes;
    this.workSpotPointCache.clear();
    this.lastPopulation = population;
    this.lastSatisfaction = satisfaction;
    this.lastStaffedSlots = staffedSlots;
    // Effective sea for people: deck centres are dry strip, every
    // other sea cell (and the sea beside a deck) stays water.
    const deckCenters = new Set(
      bridges.flatMap((b) => {
        const span = b.kind === 'stone' ? 2 : 1;
        return Array.from({ length: span }, (_, i) => {
          const c = cellToWorldCenter(
            b.dir === 'S' ? b.row + i : b.row,
            b.dir === 'E' ? b.col + i : b.col);
          return `${c.x},${c.z}`;
        });
      }));
    seaCoords = deckCenters.size
      ? seaCoords.filter((sc) => !deckCenters.has(`${sc.x},${sc.z}`))
      : seaCoords;
    this.seaCoords = seaCoords;
    if (typeof clockSecondsOfDay === 'number' && Number.isFinite(clockSecondsOfDay)) {
      this.clockSecondsOfDay = clockSecondsOfDay;
    }
    if (typeof totalMonths === 'number' && Number.isFinite(totalMonths)) {
      this.totalMonths = totalMonths;
    }
    if (typeof gameDay === 'number' && Number.isFinite(gameDay)) {
      this.gameDay = Math.max(1, Math.trunc(gameDay));
    }
    this.lastCitizens = citizens ?? [];
    this.workingIds = workingCitizenIds(this.lastCubes, this.lastCitizens, this.totalMonths);
    this.citizenById.clear();
    if (citizens) {
      for (let i = 0; i < citizens.length; i++) {
        this.citizenById.set(citizens[i].id, citizens[i]);
      }
      // Immediately drop any offscreen prayer timer for a citizen no longer in the living registry
      for (const cid of this.offscreenPrayerTimers.keys()) {
        if (!this.citizenById.has(cid)) {
          this.offscreenPrayerTimers.delete(cid);
        }
      }
    }
    this.houseSpots = [];
    this.hotelSpots = [];
    this.breakSpots = [];
    this.schoolSpots = [];
    this.gardenSpots = [];
    this.freeStreetCenters = [];
    this.mosqueSpots.clear();
    this.clinicSpots = [];

    // Element 2.1: 12x12 walkability street grid. Perf: rebuild only
    // when the layout (owner/themes/sea) actually changed — sync runs
    // ~1/s and a full rebuild (rects + buckets + pinch scan) was a
    // recurring hitch with an unchanged kingdom. Cube/sea references
    // still refresh so readers never see stale objects.
    let layoutSig = `${seaCoords.length}|${JSON.stringify(bridges)}|`;
    for (let i = 0; i < cubes.length; i++) {
      const c = cubes[i];
      layoutSig += `${c.owner === 'player' ? 1 : 0}${c.themeId ?? ''}/${c.secondThemeId ?? ''};`;
    }
    for (const sc of seaCoords) layoutSig += `${sc.x},${sc.z};`;
    const layoutChanged = !this.streetGrid
      || layoutSig !== this.streetGridSignature;
    if (layoutChanged) {
      this.streetGrid = buildStreetGrid(cubes, seaCoords, bridges);
      this.streetGridSignature = layoutSig;
      // V3.86: the world changed (bridge built/removed, sea or
      // building placed) — a destination that failed under the old
      // layout is retryable now, and a citizen waiting on a
      // partial route retries promptly instead of sitting out a
      // 30s failure memory after his bridge is restored.
      for (const a of this.agents) {
        a.failedDestKey = null;
        a.failedDestDay = -1;
        if (a.state === 'WAITING' && !a.pathReachable) {
          a.stateTimer = Math.min(a.stateTimer, 0.5);
        }
      }
    } else if (this.streetGrid) {
      this.streetGrid.cubes = cubes;
      this.streetGrid.seaCoords = seaCoords;
    }

    const staffedWorkSlots: Array<{
      role: CitizenRoleId;
      spot: WorkAnchorSpot;
      count: number;
    }> = [];
    const workSpotByCubeThemeSlot = new Map<string, WorkAnchorSpot>();

    // Rebuild Palace courtyard anchor first
    const palaceCube = findPalaceCube(cubes);
    if (palaceCube) {
      const palaceCellPos = cellToWorldCenter(palaceCube.row, palaceCube.col);
      const palaceAnchors = getBuildingAnchors(
        'palace',
        'full',
        0,
        palaceCellPos,
        { cubes, seaCoords, row: palaceCube.row, col: palaceCube.col }
      );
      this.palaceSpot = {
        cubeId: palaceCube.id,
        themeId: 'palace',
        doorstep: palaceAnchors.doorstep,
        faceTarget: palaceAnchors.faceTarget,
        approachOffset: palaceAnchors.approachOffset,
      };
    }

    // Element 1.2: Rebuild houseSpots, breakSpots, schoolSpots, gardenSpots, and workSpots from building anchors
    for (let i = 0; i < cubes.length; i++) {
      const c = cubes[i];
      if (c.owner !== 'player') continue;
      const cellCenter = cellToWorldCenter(c.row, c.col);

      // Crowding fix: a "street centre" must be building-free land.
      // The old test (walkable cell) included house/market cubes, so
      // strollers and patrols dwelled at the centre of someone's
      // house plot, stacked with its residents.
      if (
        isCellWalkable(this.streetGrid!, c.row, c.col) &&
        c.themeId === null &&
        c.secondThemeId === null
      ) {
        this.freeStreetCenters.push(cellCenter);
      }

      const slotEntries: Array<{ slot: SlotIndex; themeId: ThemeId | null }> = [
        { slot: 0, themeId: c.themeId },
        { slot: 1, themeId: c.secondThemeId },
      ];

      for (let s = 0; s < slotEntries.length; s++) {
        const entry = slotEntries[s];
        if (!entry.themeId) continue;

        const def = THEMES[entry.themeId];
        const anchors: BuildingAnchors = getBuildingAnchors(
          entry.themeId,
          def.footprint,
          entry.slot,
          cellCenter,
          { cubes, seaCoords, row: c.row, col: c.col }
        );

        if (entry.themeId === 'house') {
          this.houseSpots.push({
            cubeId: c.id,
            doorstep: anchors.doorstep,
            faceTarget: anchors.faceTarget,
            approachOffset: anchors.approachOffset,
          });
        } else if (entry.themeId === 'hotel' && !c.degraded) {
          // V3.728: a standing hotel is its tenants' visual home
          // (V3.704 law); a degraded hotel roofs nobody.
          this.hotelSpots.push({
            cubeId: c.id,
            doorstep: anchors.doorstep,
            faceTarget: anchors.faceTarget,
            approachOffset: anchors.approachOffset,
          });
        } else if (entry.themeId === 'clinic' && !c.degraded && staffedSlots.has(makeSlotKey(c.id, entry.slot))) {
          // V3.1251 law, restored V3.1270: patients walk only to a
          // standing, staffed clinic. An unstaffed or degraded
          // clinic heals nobody, so sending a patient to its door
          // would promise treatment that never happens.
          this.clinicSpots.push({
            cubeId: c.id,
            themeId: 'clinic',
            doorstep: anchors.doorstep,
            faceTarget: anchors.faceTarget,
            slot: entry.slot,
          });
        } else if (entry.themeId === 'school') {
          const spot: BreakAnchorSpot = {
            cubeId: c.id,
            themeId: 'palace', // placeholder unused; schoolSpots used for children
            doorstep: anchors.doorstep,
            faceTarget: anchors.faceTarget,
            approachOffset: anchors.approachOffset,
          };
          this.schoolSpots.push(spot);
        } else if (entry.themeId === 'garden') {
          const spot: BreakAnchorSpot = {
            cubeId: c.id,
            themeId: 'garden',
            doorstep: anchors.doorstep,
            faceTarget: anchors.faceTarget,
            approachOffset: anchors.approachOffset,
          };
          this.gardenSpots.push(spot);
          this.breakSpots.push(spot);
        } else if (
          entry.themeId === 'mosque' ||
          entry.themeId === 'restaurant' ||
          entry.themeId === 'cafe' ||
          entry.themeId === 'grand_market' ||
          entry.themeId === 'shop' ||
          entry.themeId === 'theater'
        ) {
          const spot: BreakAnchorSpot = {
            cubeId: c.id,
            themeId: entry.themeId,
            doorstep: anchors.doorstep,
            faceTarget: anchors.faceTarget,
            approachOffset: anchors.approachOffset,
            slot: entry.slot,
          };
          this.breakSpots.push(spot);
          if (entry.themeId === 'mosque') {
            const slots = this.mosqueSpots.get(c.id) ?? [];
            slots.push(spot);
            this.mosqueSpots.set(c.id, slots);
          }
        }

        // Staffed workplace assignment: every seated worker
        // is claimed before townsfolk (V3.2624).
        const role = themeToWorkerRole(entry.themeId);
        const slotKey = makeSlotKey(c.id, entry.slot);
        if (role && (entry.themeId === 'sea' || staffedSlots.has(slotKey))) {
          const desired = visibleWorkerCount(entry.themeId, def.workers);
          const workSpot: WorkAnchorSpot = {
            cubeId: c.id,
            themeId: entry.themeId,
            slot: entry.slot,
            doorstep: anchors.doorstep,
            workSpots: anchors.workSpots,
            footprintRect: anchors.footprintRect,
            faceTarget: anchors.faceTarget,
            approachOffset: anchors.approachOffset,
          };
          workSpotByCubeThemeSlot.set(`${c.id}:${entry.themeId}:${entry.slot}`, workSpot);
          staffedWorkSlots.push({
            role,
            spot: workSpot,
            count: desired,
          });
        }
      }
    }

    // Farm law: with no real palace, the default palace spot must
    // not send leisure/camp walkers into whatever now stands on the
    // genesis cube (a field included) — the open street is the
    // lawful public ground instead.
    if (
      (!palaceCube || palaceCube.themeId !== 'palace') &&
      this.freeStreetCenters.length > 0
    ) {
      const centre = this.freeStreetCenters[0];
      const cell = worldToCell(centre.x, centre.z);
      this.palaceSpot = {
        cubeId: cell ? cell.id : this.palaceSpot.cubeId,
        themeId: 'palace',
        doorstep: centre,
        faceTarget: centre,
        approachOffset: { dRow: 1, dCol: 0 },
      };
    }

    // Palace courtyard is always a valid open-air break destination
    this.breakSpots.push(this.palaceSpot);

    // V3.728: a citizen with no standing shelter has no house —
    // his visual anchor is the palace courtyard, never a
    // stranger's house picked by roster index.
    const fallbackHome: HomeAnchorSpot = {
      cubeId: this.palaceSpot.cubeId,
      doorstep: this.palaceSpot.doorstep,
      faceTarget: this.palaceSpot.faceTarget,
      approachOffset: this.palaceSpot.approachOffset,
    };

    // Visible agents capped at min(living population, 36); never exceed living registry count
    const effectivePopulation =
      citizens !== undefined ? Math.min(population, citizens.length) : population;
    const targetCount = Math.min(
      MAX_VISIBLE_AGENTS,
      Math.max(0, Math.floor(effectivePopulation))
    );
    const campSet = new Set<number>(camp?.residentIds ?? []);
    const availableCitizens = (citizens ?? []).filter(
      (c) => !campSet.has(c.id) && !carrierCitizenIds.has(c.id));
    const claimedCitizenIds = new Set<number>();
    // V1.2 (owner: people appear/disappear suddenly): roster claim
    // prefers citizens already rendered, so a sync never swaps a
    // visible body for a different citizen at the cap.
    const existingCitizenIds = new Set<number>(
      this.agents.map((a) => a.citizenId).filter((id): id is number => id !== null)
    );
    const claimCitizen = (predicate: (c: Citizen) => boolean): Citizen | null => {
      for (const preferExisting of [true, false]) {
        for (let k = 0; k < availableCitizens.length; k++) {
          const c = availableCitizens[k];
          if (claimedCitizenIds.has(c.id)) continue;
          if (preferExisting !== existingCitizenIds.has(c.id)) continue;
          if (predicate(c)) {
            claimedCitizenIds.add(c.id);
            return c;
          }
        }
      }
      return null;
    };

    const desiredSpecs: Array<{
      role: CitizenRoleId;
      workSpot: WorkAnchorSpot | null;
      citizen: Citizen | null;
    }> = [];

    // Guards-as-citizens (owner law, 2026-12-06): there are NO synthetic
    // police specs anymore. The palace guard posts are real crown crew
    // seats (THEMES.palace.workers) at the palace cube, filled by the
    // labor office from the registry; a seated guard flows through the
    // staffed-workers pass below (themeToWorkerRole('palace') ===
    // 'police') bound to his real citizen record, and his card is the
    // full citizen profile. A post the labor office could not fill
    // stands EMPTY — this layer never invents a guard body. (The old
    // code pushed 1-2 citizen:null 'police' specs by population size;
    // the owner called that card «وهمية» — fake.)

    // Staffed workers — bound to real registry citizens employed at each exact cube + theme + slot (V3.2683).
    // A slot whose job is held by NO registry citizen spawns NO figure:
    // the visual layer must never invent a person. An unbound staffed
    // figure used to appear at the workplace wearing a plausible name
    // from the citizens' own name pool, and clicking it opened a
    // nameless reduced card whose "mood" was the kingdom-wide
    // satisfaction fallback — a fake citizen indistinguishable from a
    // real employed one (owner report 2026-12-05: "كده تحسه بج").
    // A workplace with 1 of 2 jobs filled now truthfully shows 1 worker.
    // V3.2525: reserve counts every minor — youth 14-17 cannot
    // work until 18, so age<14 reserve still hid all youth.
    const availableChildCount = availableCitizens.filter(
      (c) => ageYears(c, this.totalMonths) < 18).length;
    const workerCap = targetCount -
      visibleChildReserve(targetCount, availableChildCount);
    // V3.2625: round-robin seat claims, so the cap can
    // never leave a later staffed workplace with no visible
    // worker while an early one shows its full crew. Each
    // workplace needs at most workerCap attempts.
    for (const slotIndex of visibleWorkerClaimOrder(
      staffedWorkSlots.map((ws) => Math.min(ws.count, workerCap))
    )) {
      if (desiredSpecs.length >= workerCap) break;
      const ws = staffedWorkSlots[slotIndex];
      // V3.664: the visible worker body is a registered seat
      // only — a minor, the owner's spouse, a dead-employer or
      // second-slot private record stands at no workplace
      // (workerCounts law, V3.611).
      const bound = claimCitizen(
        (c) =>
          this.workingIds.has(c.id) &&
          c.jobCubeId === ws.spot.cubeId &&
          c.jobThemeId === ws.spot.themeId &&
          c.jobSlot === ws.spot.slot
      );
      if (bound) {
        desiredSpecs.push({ role: ws.role, workSpot: ws.spot, citizen: bound });
      }
    }

    // Fill remaining visible citizens with real registry townsfolk
    // (children, elders, and anyone not actually working — V3.683:
    // a degraded stopped holder bound as no worker body must not
    // also vanish as townsfolk).
    // V3.2524: claim reserved child slots first — familyCycle
    // starts with 'woman', which would eat a 1-slot reserve.
    const childReserve = targetCount - workerCap;
    for (let i = 0; i < childReserve; i++) {
      const kid = claimCitizen(
        (c) => ageYears(c, this.totalMonths) < 18);
      if (!kid) break;
      desiredSpecs.push({
        role: displayRoleForIdentity(
          this.identityOf(kid)!) as CitizenRoleId,
        workSpot: null, citizen: kid });
    }
    const familyCycle: CitizenRoleId[] = ['woman', 'child', 'man', 'woman', 'elder', 'child'];
    let cycleIdx = 0;
    while (desiredSpecs.length < targetCount) {
      const preferredRole = familyCycle[cycleIdx % familyCycle.length];
      let bound: Citizen | null = null;
      let resolvedRole: CitizenRoleId = preferredRole;

      if (preferredRole === 'child') {
        bound = claimCitizen((c) => ageYears(c, this.totalMonths) < 14);
      } else if (preferredRole === 'elder') {
        bound = claimCitizen(
          (c) => ageYears(c, this.totalMonths) >= 55 && isTownsfolkCandidate(c, this.workingIds)
        );
      } else if (preferredRole === 'woman') {
        bound = claimCitizen(
          (c) =>
            ageYears(c, this.totalMonths) >= 14 &&
            c.gender === 'f' &&
            isTownsfolkCandidate(c, this.workingIds)
        );
      } else {
        bound = claimCitizen(
          (c) =>
            ageYears(c, this.totalMonths) >= 14 &&
            c.gender === 'm' &&
            isTownsfolkCandidate(c, this.workingIds)
        );
      }

      let resolvedWorkSpot: WorkAnchorSpot | null = null;
      if (!bound) bound = claimCitizen((c) => isTownsfolkCandidate(c, this.workingIds));
      if (!bound) {
        bound = claimCitizen(() => true);
        if (
          bound &&
          this.workingIds.has(bound.id) &&
          bound.jobCubeId !== null &&
          bound.jobThemeId !== null
        ) {
          resolvedWorkSpot =
            workSpotByCubeThemeSlot.get(`${bound.jobCubeId}:${bound.jobThemeId}:${bound.jobSlot}`) ??
            null;
        }
      }
      if (bound) {
        // V3.87: role is derived from his explicit identity, so an
        // elder woman is 'elder' (scarf+grey, no beard), a child
        // with a stale job theme is 'child', a worker keeps his
        // profession role with his real gender/age on the body.
        resolvedRole = displayRoleForIdentity(
          this.identityOf(bound)!) as CitizenRoleId;
      }

      // Every visible townsfolk figure is a real registry citizen. When
      // every available citizen is already claimed (e.g. the remaining
      // registry members are arrival-camp residents, who get their own
      // camp figures), STOP — never pad the street with an invented
      // person carrying a borrowed name and a fake profile.
      if (!bound) break;

      desiredSpecs.push({
        role: resolvedRole,
        workSpot: resolvedWorkSpot,
        citizen: bound,
      });
      cycleIdx += 1;
    }

    // V3.2962 (Instinct live): 12 citizens vanished mid-walk and
    // returned. At the body cap a rebuild could evict a currently
    // visible WALKING citizen to seat a newly claimed spec. A
    // visible walking body keeps his seat: swap him back in over a
    // spec whose citizen is not visibly walking (prefer one not
    // rendered at all), never over another walking body.
    {
      const visibleWalking = this.agents.filter(
        (a) => a.citizenId !== null && a.group.visible &&
          !a.insideBuilding &&
          a.waypointIdx < a.waypoints.length);
      const walkingIds = new Set(visibleWalking.map((a) => a.citizenId));
      for (const a of visibleWalking) {
        if (claimedCitizenIds.has(a.citizenId!)) continue;
        const citizen = availableCitizens.find((c) => c.id === a.citizenId);
        if (!citizen) continue;
        let swapIdx = desiredSpecs.findIndex(
          (sp) => sp.citizen && !existingCitizenIds.has(sp.citizen.id));
        if (swapIdx < 0) {
          swapIdx = desiredSpecs.findIndex(
            (sp) => sp.citizen && !walkingIds.has(sp.citizen.id));
        }
        if (swapIdx < 0) continue;
        const evicted = desiredSpecs[swapIdx].citizen;
        if (evicted) claimedCitizenIds.delete(evicted.id);
        claimedCitizenIds.add(citizen.id);
        desiredSpecs[swapIdx] = {
          role: a.role, workSpot: a.workSpot, citizen,
        };
      }
    }

    // The number of figures this sync actually wants: police + every
    // spec bound to a real citizen. It can be BELOW targetCount now
    // that unfilled jobs and exhausted registries no longer spawn
    // invented figures — the matching pass below runs on specCount.
    const specCount = desiredSpecs.length;

    const roleSig = desiredSpecs
      .map(
        (s) =>
          // Mega-audit Tier 1 (V3): the wardrobe render key is part of
          // the signature — a class change (which re-dresses the body)
          // or a wardrobe change alone must re-run the stable matching
          // pass so the body is rebuilt, even when nothing else moved.
          // V3.2623: work theme in the signature — a same-cube
          // theme flip (shop -> weaver, same doorstep) must
          // re-run matching so the hand tool is rebuilt.
          `${s.role}:${s.citizen ? s.citizen.id : '-'}:${s.workSpot ? `${s.workSpot.cubeId}:${s.workSpot.themeId}:${s.workSpot.slot}:${s.workSpot.doorstep.x.toFixed(1)},${s.workSpot.doorstep.z.toFixed(1)}` : '-'}:${s.citizen ? this.renderKeyOf(s.citizen) : ''}`
      )
      .join('|');
    const gridSig = `${seaCoords.length}:${this.houseSpots.length}:${this.freeStreetCenters.length}`;
    const fullSig = `${roleSig}#${gridSig}`;

    // Drop any agent whose bound citizen is no longer in the living registry (death / emigration)
    let droppedDeceased = false;
    if (citizens !== undefined) {
      for (let i = this.agents.length - 1; i >= 0; i--) {
        const a = this.agents[i];
        if (a.citizenId !== null && !this.citizenById.has(a.citizenId)) {
          this.removeAgentGroup(a.group);
          if (this.selectedAgentId === a.id) {
            this.selectedAgentId = null;
            this.selectedRingMesh.visible = false;
          }
          this.agents.splice(i, 1);
          droppedDeceased = true;
        }
      }
    }

    if (
      droppedDeceased ||
      fullSig !== this.lastRoleSignature ||
      this.agents.length !== specCount
    ) {
      this.lastRoleSignature = fullSig;

      // Match existing agents stably by citizenId so a death removes ONLY the dead citizen's agent
      // (preventing surviving agents from swapping IDs or hijacking an open CitizenCard)
      const existingByCitizenId = new Map<number, LivingAgent>();
      const existingUnbound: LivingAgent[] = [];
      for (let i = 0; i < this.agents.length; i++) {
        const a = this.agents[i];
        if (a.citizenId !== null) {
          existingByCitizenId.set(a.citizenId, a);
        } else {
          existingUnbound.push(a);
        }
      }
      const nextAgents: LivingAgent[] = [];
      this.rosterInProgress = nextAgents;
      const consumedAgentIds = new Set<number>();

      for (let i = 0; i < specCount; i++) {
        const spec = desiredSpecs[i];
        // V3.728: visual home reads standing shelter (V3.704
        // law) — house, else standing hotel, else palace. A
        // hotel tenant no longer walks/sleeps at a stranger's
        // house, and a stale home id anchors nowhere.
        const shelterCube = spec.citizen
          ? standingShelterCube(cubes, spec.citizen)
          : null;
        const homeByCube = shelterCube
          ? this.houseSpots.find((h) => h.cubeId === shelterCube.id) ??
            this.hotelSpots.find((h) => h.cubeId === shelterCube.id) ??
            null
          : null;
        const home = homeByCube ?? fallbackHome;

        let existing: LivingAgent | undefined;
        if (spec.citizen) {
          existing = existingByCitizenId.get(spec.citizen.id);
          if (existing) {
            existingByCitizenId.delete(spec.citizen.id);
          }
        } else {
          const idx = existingUnbound.findIndex((a) => a.role === spec.role);
          if (idx >= 0) {
            existing = existingUnbound.splice(idx, 1)[0];
          } else if (existingUnbound.length > 0) {
            existing = existingUnbound.shift();
          }
        }
        if (existing) {
          consumedAgentIds.add(existing.id);
          // V3.2676: mirror workChanged for the home
          // anchor — demolishing his house swaps
          // homeSpot to the fallback shelter below,
          // and a TO_HOME / ENTERING_HOME citizen
          // must turn back where he stands instead
          // of entering the empty plot (see the
          // re-route branch after the rebuilds).
          const homeChanged =
            existing.homeSpot.cubeId !== home.cubeId ||
            existing.homeSpot.doorstep.x !== home.doorstep.x ||
            existing.homeSpot.doorstep.z !== home.doorstep.z;
          existing.homeSpot = home;
          existing.citizenId = spec.citizen?.id ?? null;
          if (spec.citizen) {
            existing.name = spec.citizen.name;
            existing.isFemale = spec.citizen.gender === 'f';
          }
          const workChanged =
            existing.workSpot?.cubeId !== spec.workSpot?.cubeId ||
            existing.workSpot?.themeId !== spec.workSpot?.themeId ||
            existing.workSpot?.slot !== spec.workSpot?.slot;
          existing.workSpot = spec.workSpot;
          const desiredTool = fallbackToolFor(
            spec.role, spec.workSpot?.themeId);

          // If a new building or sea was built under an agent, nudge cleanly to doorstep
          // V3.86: the water SAFE MARGIN around a sea cell is not
          // the sea. A citizen who just exited a removed bridge
          // stands on the land bank inside that margin; resetting
          // him to his home doorstep teleported him across the
          // sealed sea (measured 38-40u in one sync). Only a body
          // actually in a sea cell (sea built under him / off the
          // deck strip) is stranded; a margin body walks out under
          // the step-law escape below.
          const strandedCell = worldToCell(existing.x, existing.z);
          const strandedCube = strandedCell && this.streetGrid
            ? this.streetGrid.cubes[strandedCell.id] : undefined;
          const inSeaCell = !!strandedCube
            && (strandedCube.themeId === 'sea'
              || strandedCube.secondThemeId === 'sea');
          const strandedOnWater = inSeaCell && (this.streetGrid
            ? isPointOverWaterForGrid(this.streetGrid, existing.x, existing.z)
            : isPointOverWater(existing.x, existing.z, seaCoords));
          const allowedFieldId =
            existing.state === 'WORKING' &&
            existing.workSpot &&
            WALKABLE_FIELD_THEMES.has(existing.workSpot.themeId)
              ? existing.workSpot.cubeId
              : undefined;
          const strandedInWall = isPointInsideAnyBuildingFootprint(
            existing.x,
            existing.z,
            cubes,
            allowedFieldId
          );
          if (strandedOnWater || strandedInWall) {
            existing.x = home.doorstep.x;
            existing.z = home.doorstep.z;
            const y = this.getLandHeight(existing.x, existing.z);
            existing.group.position.set(existing.x, y, existing.z);
            existing.bodyPivot.position.y = 0;
            // V3.2667: reset to his doorstep facing
            // outward, not his stale street heading.
            existing.group.rotation.y = doorExitHeading(
              home.doorstep, home.faceTarget);
            existing.group.visible = true;
            existing.group.scale.setScalar(1);
            existing.insideBuilding = false;
            existing.activeDoorAnchor = null;
            existing.pendingIndoorState = null;
            existing.pendingIndoorDuration = 0;
            existing.state = 'AT_HOME';
            existing.stateTimer = 0.25;
            existing.waypoints = [];
          }

          if (existing.role !== spec.role) {
            this.removeAgentGroup(existing.group);
            existing.role = spec.role;
            existing.isFemale = spec.citizen
              ? spec.citizen.gender === 'f'
              : spec.role === 'woman' || (spec.role === 'child' && existing.id % 2 === 1);
            existing.name = spec.citizen
              ? spec.citizen.name
              : existing.isFemale
                ? FEMALE_NAMES[existing.id % FEMALE_NAMES.length]
                : MALE_NAMES[existing.id % MALE_NAMES.length];
            existing.speed = citizenWalkSpeed(spec.role, existing.id);

            existing.wardrobeKey = spec.citizen
              ? this.renderKeyOf(spec.citizen)
              : '';
            const built = this.createAgentMesh(
              existing.id,
              spec.role,
              spec.citizen?.id ?? existing.id,
              this.wardrobeRobeMaterial(spec.citizen ?? undefined, spec.role),
              // Chain-plan element 5: the citizen's shoes colour (or
              // barefoot) rides the same rebuild as his robe.
              spec.citizen ? getCitizenRenderWardrobe(spec.citizen).shoesColor : undefined,
              null, false,
              this.wardrobeAccentMaterial(spec.citizen ?? undefined, spec.role),
              this.lookOf(spec.citizen),
              this.identityOf(spec.citizen), undefined, undefined,
              this.styleOf(spec.citizen),
              spec.workSpot?.themeId
            );
            existing.toolKey = desiredTool;
            const y = this.getLandHeight(existing.x, existing.z);
            built.root.position.set(existing.x, y, existing.z);
            built.root.rotation.y = existing.group.rotation.y;
            // V1.2: role change must not pop a body into view or
            // teleport its routine — preserve visibility/inside/state.
            built.root.visible = existing.group.visible;
            built.root.scale.copy(existing.group.scale);
            this.group.add(built.root);
            existing.group = built.root;
            existing.bodyPivot = built.bodyPivot;
            existing.castingPivot = built.castingPivot;
            existing.limbs = built.limbs;
          } else if (
            (spec.citizen &&
              existing.wardrobeKey !== this.renderKeyOf(spec.citizen)) ||
            existing.toolKey !== desiredTool
          ) {
            // V5 Prompt 8: wardrobe changed (bought clothes, outfit wore
            // out, wealth tier moved) — swap the body only; the citizen
            // keeps walking his current routine uninterrupted.
            // V3.2623: same swap when only the hand tool changes
            // (same role, new work theme: farm hoe -> orchard none).
            if (spec.citizen)
              existing.wardrobeKey = this.renderKeyOf(spec.citizen);
            existing.toolKey = desiredTool;
            const built = this.createAgentMesh(
              existing.id,
              existing.role,
              spec.citizen?.id ?? existing.id,
              this.wardrobeRobeMaterial(spec.citizen ?? undefined, existing.role),
              spec.citizen ? getCitizenRenderWardrobe(spec.citizen).shoesColor : undefined,
              null, false,
              this.wardrobeAccentMaterial(spec.citizen ?? undefined, existing.role),
              this.lookOf(spec.citizen),
              this.identityOf(spec.citizen), undefined, undefined,
              this.styleOf(spec.citizen),
              spec.workSpot?.themeId
            );
            const y = this.getLandHeight(existing.x, existing.z);
            built.root.position.set(existing.x, y, existing.z);
            built.root.rotation.y = existing.group.rotation.y;
            built.root.visible = existing.group.visible;
            built.root.scale.copy(existing.group.scale);
            this.removeAgentGroup(existing.group);
            this.group.add(built.root);
            existing.group = built.root;
            existing.bodyPivot = built.bodyPivot;
            existing.castingPivot = built.castingPivot;
            // MERGE FIX: the rebuilt body has NEW limb pivots — without
            // this the walk cycle kept animating the removed body's limbs
            // (the role-change rebuild above already copies limbs).
            existing.limbs = built.limbs;
          }
          // V3.2676: his house was demolished (or his
          // shelter moved) while he walked home or
          // was mid door-entry — homeSpot above now
          // points at the fallback shelter, but his
          // route still ends at the demolished
          // doorstep, so he entered the empty plot,
          // vanished indoors there, then exited at
          // a shelter he never walked to. Turn back
          // where he stands: restore scale/visibility
          // in place (never the doorstep exit, which
          // would move him to the new shelter door),
          // then let the routine walk him to the
          // real shelter. AT_HOME already indoors is
          // invisible either way and untouched.
          // V3.2677: the same stale doorstep is booked
          // by a prayer return home (RETURNING_FROM_
          // PRAYER, returnTarget home) whose arrival
          // else-branch enters it the same way — clear
          // the prayer-return fields too so the fresh
          // routine is not read as a prayer flow (his
          // completion was already recorded before the
          // return walk, so the session never
          // re-dispatches him).
          if (
            homeChanged &&
            (existing.state === 'TO_HOME' ||
              existing.state === 'ENTERING_HOME' ||
              (existing.state === 'RETURNING_FROM_PRAYER' &&
                existing.prayerReturnTarget === 'home'))
          ) {
            existing.group.scale.setScalar(1);
            existing.group.visible = true;
            existing.insideBuilding = false;
            existing.prayerReturnTarget = null;
            existing.prayerMosqueSpot = null;
            existing.state = 'WAITING';
            existing.stateTimer = 0;
            this.assignNextRoutine(existing);
          } else if (
            // V3.2473 owner defect: workChanged re-route
            // must run after a role/wardrobe rebuild too,
            // not else-if behind it — a citizen moved to
            // a mine while WORKING (role+work change in
            // one sync) kept his old place/state and dug
            // at the palace all shift.
            // V3.2678: the same stale work spot is
            // booked by a prayer return to work
            // (RETURNING_FROM_PRAYER, returnTarget
            // work) — demolishing the job building
            // to no work left workSpot null and the
            // visible return walker matched none of
            // the states below, so he walked to the
            // empty plot and stood WORKING on it.
            // Clear the prayer-return fields too so
            // the fresh routine is not read as a
            // prayer flow (completion was recorded
            // before the return walk).
            workChanged &&
            (existing.workSpot ||
              existing.insideBuilding ||
              existing.state === 'WORKING' ||
              existing.state === 'TO_WORK' ||
              existing.state === 'ENTERING_BUILDING' ||
              (existing.state === 'RETURNING_FROM_PRAYER' &&
                existing.prayerReturnTarget === 'work'))
          ) {
            this.exitIndoorAtDoorstep(existing);
            existing.prayerReturnTarget = null;
            existing.prayerMosqueSpot = null;
            existing.state = 'AT_HOME';
            existing.stateTimer = 0.1;
            this.assignNextRoutine(existing);
          } else if (
            existing.state !== 'AT_HOME' &&
            existing.state !== 'ENTERING_HOME' &&
            existing.state !== 'ENTERING_BUILDING' &&
            existing.state !== 'ENTERING_MOSQUE' &&
            existing.state !== 'PRAYING' &&
            !existing.insideBuilding &&
            existing.stateTimer <= 0
          ) {
            // Re-validate active path against updated street grid
            // (e.g. player just built a sea or building, or removed
            // a bridge). V3.86: when the current route is a PARTIAL
            // fallback (pathReachable=false, walking to the nearest
            // reachable bank cell), revalidate against the ORIGINAL
            // destination — never the partial waypoint. The old
            // code re-routed to that bank cell, marked it reachable,
            // and arrival flipped TO_WORK -> WORKING on the wrong
            // bank; the field-work rotation then walked him in a
            // straight line through the sea to his farm (measured
            // 90 rendered sea samples). A layout change also clears
            // the failed-destination memory: the world changed, so
            // a restored bridge is retryable the same day.
            const target = this.routeDestination(existing);
            if (target) {
              this.routeAgentTo(
                existing,
                target.dest,
                existing.targetThemeId,
                existing.activeFaceTarget,
                target.destCubeId
              );
            }
          }
          nextAgents.push(existing);
        } else {
          const id = this.nextAgentId++;
          const isFemale = spec.citizen
            ? spec.citizen.gender === 'f'
            : spec.role === 'woman' || (spec.role === 'child' && id % 2 === 1);
          const name = spec.citizen
            ? spec.citizen.name
            : isFemale
              ? FEMALE_NAMES[id % FEMALE_NAMES.length]
              : MALE_NAMES[id % MALE_NAMES.length];
          const baseSpeed = citizenWalkSpeed(spec.role, id);

          // Spawn cleanly on valid doorstep / palace courtyard anchor (never inside walls or water)
          const startAnchor =
            spec.role === 'police' && !spec.citizen
              ? this.palaceSpot.doorstep
              : home.doorstep;
          const built = this.createAgentMesh(
            id,
            spec.role,
            spec.citizen?.id ?? id,
            this.wardrobeRobeMaterial(spec.citizen ?? undefined, spec.role),
            spec.citizen ? getCitizenRenderWardrobe(spec.citizen).shoesColor : undefined,
            null, false,
            this.wardrobeAccentMaterial(spec.citizen ?? undefined, spec.role),
            this.lookOf(spec.citizen),
            this.identityOf(spec.citizen), undefined, undefined,
            this.styleOf(spec.citizen),
            spec.workSpot?.themeId
          );
          const startY = this.getLandHeight(startAnchor.x, startAnchor.z);
          built.root.position.set(startAnchor.x, startY, startAnchor.z);
          // V3.2667: first seen on his doorstep facing
          // outward, not mesh-default south (AT_HOME
          // never facePoints; first leg went backwards).
          built.root.rotation.y = doorExitHeading(
            startAnchor,
            spec.role === 'police' && !spec.citizen
              ? this.palaceSpot.faceTarget
              : home.faceTarget);
          this.group.add(built.root);

          const agent: LivingAgent = {
            id,
            citizenId: spec.citizen?.id ?? null,
            name,
            isFemale,
            role: spec.role,
            wardrobeKey: spec.citizen ? this.renderKeyOf(spec.citizen) : '',
            toolKey: fallbackToolFor(spec.role, spec.workSpot?.themeId),
            group: built.root,
            bodyPivot: built.bodyPivot,
            castingPivot: built.castingPivot,
            limbs: built.limbs,
            x: startAnchor.x,
            z: startAnchor.z,
            waypoints: [],
            waypointIdx: 0,
            pathReachable: true,
            laneOffset: (deterministicUnit(id * 13 + 7) - 0.5) * 3.2,
            outingDay: -1,
            outingsToday: 0,
            gaitAmp: gaitCharacterFor(id).gaitAmp,
            gaitStride: gaitCharacterFor(id).gaitStride,
            gaitBob: gaitCharacterFor(id).gaitBob,
            speedBlend: 0,
            gaitBlend: 0,
            sepX: 0,
            sepZ: 0,
            yieldFactor: 1,
            failedDestKey: null,
            failedDestDay: -1,
            speed: baseSpeed,
            state: 'AT_HOME',
            lastSchedulePhase: 'home_morning',
            stateTimer: deterministicUnit(id * 11) * 1.2,
            enterDoorTimer: 0,
            enterStartX: startAnchor.x,
            enterStartZ: startAnchor.z,
            walkPhase: gaitCharacterFor(id).phaseSeed,
            idlePhase: deterministicUnit(id * 29 + 5) * Math.PI * 2,
            workPhase: id * 0.7,
            workSpotIdx: 0,
            workSpotSwitchTimer: 0,
            homeSpot: home,
            workSpot: spec.workSpot,
            activeBreakSpot: null,
            targetThemeId: 'house',
            activeFaceTarget: home.faceTarget,
            playKind: 'house',
            doorstepBouts: 0,
            dwellPoints: new Map(),
            patrolStep: id,
            patrolAtPalace: true,
            prayerSessionId: null,
            prayerMosqueSpot: null,
            prayerTimer: 0,
            prayerReturnTarget: null,
            activeDoorAnchor: null,
            pendingIndoorState: null,
            pendingIndoorDuration: 0,
            insideBuilding: false,
            illnessMode: 'none',
            illnessStage: 0,
            clinicSpot: null,
            clinicVisitDay: -1,
            moodBand: 'neutral',
            paceFactor: 1,
            stoop: 0,
            gatheringText: null,
            statusMarker: null,
            statusMarkerKind: '',
            millTarget: null,
            prevMillTarget: null,
            millAnchor: null,
            millTimer: 2 + deterministicUnit(id * 41 + 7) * 6,
            stuckTimer: 0,
            stuckAnchorX: 0,
            stuckAnchorZ: 0,
            rerouteCooldown: 0,
            conversationPartnerId: null,
            conversationTimer: 0,
            conversationCooldown: 0,
          };
          // V3.2961 (Instinct live): spawn on HIS OWN claimed
          // doorstep point, never the shared anchor — the whole
          // household started on one identical point (28 exact
          // pairs measured at genesis spawn) and separation took
          // seconds to fan the stack out. Push first so the next
          // spawn's claim scan sees this claim.
          nextAgents.push(agent);
          const spawnPoint = this.doorstepDwellPoint(agent);
          agent.x = spawnPoint.x;
          agent.z = spawnPoint.z;
          agent.enterStartX = spawnPoint.x;
          agent.enterStartZ = spawnPoint.z;
          agent.group.position.set(
            spawnPoint.x, this.getLandHeight(spawnPoint.x, spawnPoint.z),
            spawnPoint.z);
          this.assignNextRoutine(agent);
        }
      }

      // Remove any remaining old agents that were not reused
      for (let i = 0; i < this.agents.length; i++) {
        const old = this.agents[i];
        if (!consumedAgentIds.has(old.id)) {
          this.removeAgentGroup(old.group);
          if (this.selectedAgentId === old.id) {
            this.selectedAgentId = null;
            this.selectedRingMesh.visible = false;
          }
        }
      }
      this.agents.length = 0;
      for (let i = 0; i < nextAgents.length; i++) {
        this.agents.push(nextAgents[i]);
      }
      this.rosterInProgress = null;
      // Bunching fix (owner, 2026-12-06): citizens spawn standing ON
      // their home doorstep anchor — the whole household on one
      // identical point (in genesis both founding households share
      // one house cube, so up to ten citizens held the same logical
      // position, and separation's visual fan-out could not open the
      // stack at a hemmed-in doorstep: the owner's knot). A citizen
      // who stands at home now stands at HIS OWN doorstep dwell
      // point. This runs on every roster rebuild — including the
      // first sync of an EXISTING kingdom — so old saves are fixed
      // by behaviour, never by moving a building.
      for (const a of this.agents) {
        if (a.state !== 'AT_HOME' || !a.group.visible || a.insideBuilding) {
          continue;
        }
        if (a.waypoints.length > 0 && a.waypointIdx < a.waypoints.length) {
          continue;
        }
        const door = a.homeSpot.doorstep;
        if (Math.hypot(a.x - door.x, a.z - door.z) > 0.35) continue;
        const p = this.doorstepDwellPoint(a);
        if (Math.hypot(p.x - door.x, p.z - door.z) > 0.01) {
          a.x = p.x;
          a.z = p.z;
          a.group.position.set(a.x, this.getLandHeight(a.x, a.z), a.z);
          a.bodyPivot.position.y = 0;
        }
      }
    } else {
      // Even when roster signature is unchanged, ensure schedule phases stay aligned with latest clock
      for (let i = 0; i < this.agents.length; i++) {
        const a = this.agents[i];
        if (this.isInPrayerFlow(a.state)) continue;
        const { phase } = this.resolveAgentSchedule(a);
        if (phase !== a.lastSchedulePhase) {
          this.enforceScheduleTransition(a);
        }
      }
    }

    // Safety guard: if a mosque or indoor service building was demolished while an agent was entering / inside it, release cleanly; same for a patient still walking to a clinic that stopped standing/staffed; same for a citizen walking to / dwelling at a demolished leisure venue; same for a child walking to a demolished school
    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      if (
        (a.state === 'TO_PRAYER' ||
          a.state === 'ENTERING_MOSQUE' ||
          a.state === 'PRAYING') &&
        a.prayerMosqueSpot &&
        // V3.2682: identity is cubeId+slot — a mosque
        // standing in the same cube's other slot is a
        // different mosque, and matching cubeId alone
        // still received him at the booked slot's dead
        // door to pray inside the empty half. A spot
        // booked without a slot keeps the old cube law.
        !(this.mosqueSpots.get(a.prayerMosqueSpot.cubeId) ?? []).some(
          (s) =>
            a.prayerMosqueSpot?.slot === undefined ||
            s.slot === a.prayerMosqueSpot?.slot
        )
      ) {
        // V3.2670: step out through the demolished
        // mosque's door like every other indoor exit
        // (personal doorstep point, facing outward,
        // V3.2665) instead of popping visible where
        // the hidden/shrunk body stood facing back
        // inside. Hide first so ENTERING_MOSQUE
        // (visible, mid door-shrink) takes the same
        // exit path; a TO_PRAYER walker is already
        // visible outdoors and is not moved.
        if (a.state !== 'TO_PRAYER') a.group.visible = false;
        this.exitIndoorAtDoorstep(a);
        a.group.visible = true;
        a.group.scale.setScalar(1);
        a.prayerMosqueSpot = null;
        a.prayerReturnTarget = null;
        a.prayerTimer = 0;
        this.assignNextRoutine(a);
      } else if (
        (a.insideBuilding || a.state === 'ENTERING_BUILDING') &&
        a.activeDoorAnchor
      ) {
        const hostCube = cubes[a.activeDoorAnchor.cubeId];
        // V3.2681: when the door was booked from a
        // known slot (clinic), that slot must still
        // hold the theme — the same theme standing
        // in the cube's other slot is a different
        // building, and entering it through this
        // doorstep would treat him at a door he
        // never reached.
        const bookedSlotTheme =
          a.activeDoorAnchor.slot === 0
            ? hostCube?.themeId
            : a.activeDoorAnchor.slot === 1
              ? hostCube?.secondThemeId
              : undefined;
        const stillExists =
          Boolean(hostCube) &&
          hostCube.owner === 'player' &&
          (bookedSlotTheme !== undefined
            ? bookedSlotTheme === a.activeDoorAnchor.themeId
            : hostCube.themeId === a.activeDoorAnchor.themeId ||
              hostCube.secondThemeId === a.activeDoorAnchor.themeId);
        if (!stillExists) {
          this.exitIndoorAtDoorstep(a);
          a.state = 'AT_HOME';
          a.stateTimer = 0;
          this.assignNextRoutine(a);
        }
      } else if (
        a.state === 'TO_CLINIC' &&
        a.clinicSpot &&
        !this.clinicSpots.some(
          (s) =>
            s.cubeId === a.clinicSpot?.cubeId &&
            s.slot === a.clinicSpot?.slot
        )
      ) {
        // V3.2672: the clinic he is walking to was
        // demolished (or lost its staff / degraded)
        // after dispatch — clinicSpots holds only
        // standing, staffed clinics (V3.1251), but
        // clinicSpot was never revalidated, so he
        // walked to the empty plot and shrank into
        // it for treatment that cannot happen.
        // V3.2681: identity is cubeId+slot — a
        // clinic standing in the same cube's other
        // slot is a different clinic, and matching
        // cubeId alone still received him at the
        // booked slot's dead door.
        // Turn back where he stands, like TO_PRAYER
        // above; WAITING lets illness re-evaluate
        // (rest at home) instead of early-returning
        // on the dead clinic trip.
        a.clinicSpot = null;
        a.state = 'WAITING';
        a.stateTimer = 0;
        this.assignNextRoutine(a);
      } else if (
        (a.state === 'TO_BREAK' || a.state === 'ON_BREAK' ||
          (a.state === 'RETURNING_FROM_PRAYER' &&
            a.prayerReturnTarget === 'break') ||
          (a.state === 'PLAYING' && a.playKind === 'venue')) &&
        a.activeBreakSpot &&
        !a.insideBuilding &&
        !this.breakSpots.some(
          (s) =>
            s.cubeId === a.activeBreakSpot?.cubeId &&
            s.themeId === a.activeBreakSpot?.themeId
        )
      ) {
        // V3.2673: the leisure venue he is walking to
        // (or dwelling outdoors at) was demolished —
        // or its slot now holds another theme — after
        // dispatch. breakSpots holds only standing
        // venues plus the palace courtyard, but
        // activeBreakSpot was never revalidated, so
        // he walked to the empty plot and shrank into
        // it (indoor venue) or idled ON_BREAK on it
        // for the whole stay (outdoor venue). Turn
        // back where he stands, like TO_CLINIC above;
        // WAITING lets the routine pick a real venue,
        // a street stroll, or home. A street stroll
        // (activeBreakSpot null) never reaches here,
        // and indoor ON_BREAK exits via the indoor
        // branch above. V3.2674: the same stale spot
        // is booked by an evening prayer return
        // (RETURNING_FROM_PRAYER, returnTarget break)
        // whose arrival reads it the same way — he
        // turned back nowhere and entered / idled on
        // the empty plot. Clear the prayer-return
        // fields too so the fresh routine is not
        // read as a prayer flow. V3.2675: the same
        // stale spot is copied by an evening child
        // joining his parents (PLAYING, playKind
        // venue) whose arrival enters it the same
        // way — clear playKind too so the fresh
        // routine is not read as venue play.
        a.activeBreakSpot = null;
        a.playKind = 'house';
        a.prayerReturnTarget = null;
        a.prayerMosqueSpot = null;
        a.state = 'WAITING';
        a.stateTimer = 0;
        this.assignNextRoutine(a);
      } else if (
        ((a.state === 'PLAYING' && a.playKind === 'school') ||
          (a.state === 'RETURNING_FROM_PRAYER' &&
            a.prayerReturnTarget === 'school')) &&
        !a.insideBuilding &&
        !this.schoolSpots.some(
          (s) =>
            a.activeFaceTarget !== null &&
            s.faceTarget.x === a.activeFaceTarget.x &&
            s.faceTarget.z === a.activeFaceTarget.z
        )
      ) {
        // V3.2679: the school he is walking to was
        // demolished after dispatch — schoolSpots
        // holds only standing schools, but the
        // booked school walk (PLAYING, playKind
        // school) and the prayer return to school
        // were never revalidated, so he walked to
        // the empty plot and stood PLAYING on it
        // for the arrival timer. Turn back where
        // he stands, like TO_CLINIC above; WAITING
        // lets the routine pick home or play, and
        // it never dispatches to a school that is
        // not there. Already inside the school
        // exits via the indoor branch above. Clear
        // playKind and the prayer-return fields so
        // the fresh routine is not read as school
        // play or a prayer flow. V3.2680: the
        // revalidation names HIS school, not any
        // school — activeFaceTarget is booked at
        // dispatch to that school's faceTarget
        // (its deterministic slot centre, unique
        // per school slot) and only a new trip
        // changes it. With another school still
        // standing he used to walk to the empty
        // plot and arrival entered the other
        // school from where he stood; now he
        // turns back and the routine re-dispatches
        // him to a standing school.
        a.playKind = 'house';
        a.prayerReturnTarget = null;
        a.prayerMosqueSpot = null;
        a.state = 'WAITING';
        a.stateTimer = 0;
        this.assignNextRoutine(a);
      }
    }

    // Mega-audit Tier 1: refresh every agent's world-visible truth
    // (illness mode, his OWN mood band, pace, posture) from the bound
    // citizens, stage this month's inheritance settlements in the
    // world, and keep the advisor's figure standing at the palace.
    for (let i = 0; i < this.agents.length; i++) {
      this.refreshAgentWorldStatus(this.agents[i]);
      // V3.598: marker follows the refreshed truth at sync time too,
      // not only inside the next update step.
      this.syncStatusMarker(this.agents[i]);
    }
    if (estates) {
      this.stageInheritanceGatherings(estates);
    }
    this.ensureAdvisorFigure();

    this.syncActivePrayer(activePrayer ?? null);
    this.syncCampAgents(cubes, seaCoords, camp, citizens);
  }

  /**
   * Mega-audit Tier 1 (V1/V2): refresh one agent's world-visible truth
   * from his bound citizen — illness mode/stage from the pure health
   * function, his OWN mood band from his own memories, and the walk
   * pace + posture those two imply. A citizen-less agent (only the
   * advisor's kind remains) stays neutral, full pace, upright.
   */
  private refreshAgentWorldStatus(agent: LivingAgent): void {
    const citizen =
      agent.citizenId !== null
        ? (this.citizenById.get(agent.citizenId) ?? null)
        : null;
    if (!citizen) {
      agent.illnessMode = 'none';
      agent.illnessStage = 0;
      agent.moodBand = 'neutral';
      agent.paceFactor = 1;
      agent.stoop = 0;
      return;
    }
    const behaviour = getIllnessWorldBehaviour(citizen, this.totalMonths);
    agent.illnessMode = behaviour.mode;
    agent.illnessStage = behaviour.stage;
    const mood = computeCitizenMood(citizen, this.totalMonths);
    agent.moodBand =
      mood >= 40 ? 'celebrating' : mood <= -40 ? 'mourning' : 'neutral';
    let pace = behaviour.walkPace;
    if (agent.moodBand === 'mourning') pace *= 0.85;
    if (agent.moodBand === 'celebrating') pace *= 1.1;
    agent.paceFactor = Math.max(0.45, Math.min(1.15, pace));
    agent.stoop =
      behaviour.mode !== 'none' && behaviour.stage >= 2 ? 0.17 : agent.moodBand === 'mourning' ? 0.1 : 0;
  }

  private isInClinicFlow(agent: LivingAgent): boolean {
    return (
      agent.state === 'TO_CLINIC' ||
      agent.state === 'AT_CLINIC' ||
      (agent.state === 'ENTERING_BUILDING' &&
        agent.pendingIndoorState === 'AT_CLINIC')
    );
  }

  /**
   * Mega-audit Tier 1 (V1): the illness takeover of an agent's routine.
   * Returns true when illness owns the agent now:
   * - 'rest' (stage 3): he goes home and stays there — no work, no
   *   venues; his body finally agrees with his health record.
   * - 'clinic' (stage 2): once per game day he walks to the nearest
   *   clinic, enters through its door for a treatment session, then
   *   goes home to rest; with no clinic in the kingdom he rests at
   *   home (the honest fallback — there is nowhere to be treated).
   * Prayer is never interrupted mid-flow, and sleep routing already
   * sends everyone home, so neither is overridden here.
   */
  private applyIllnessBehaviour(agent: LivingAgent): boolean {
    if (agent.illnessMode !== 'clinic' && agent.illnessMode !== 'rest') {
      return false;
    }
    if (this.isInPrayerFlow(agent.state)) return false;
    // A clinic trip in progress (walking there, or stepping through
    // the door) is never interrupted. State 'AT_CLINIC' deliberately
    // falls through: it reaches this function only after its session
    // timer expired, when the post-visit rest logic below takes over.
    if (
      agent.state === 'TO_CLINIC' ||
      (agent.state === 'ENTERING_BUILDING' &&
        agent.pendingIndoorState === 'AT_CLINIC')
    ) {
      return true;
    }
    if (agent.state === 'ENTERING_HOME') return true;
    const { phase } = this.resolveAgentSchedule(agent);
    if (phase === 'sleep') return false;

    if (
      agent.illnessMode === 'clinic' &&
      agent.clinicVisitDay !== this.gameDay &&
      this.clinicSpots.length > 0
    ) {
      let best = this.clinicSpots[0];
      let bestD = Infinity;
      for (let i = 0; i < this.clinicSpots.length; i++) {
        const s = this.clinicSpots[i];
        const d = Math.hypot(s.doorstep.x - agent.x, s.doorstep.z - agent.z);
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      agent.clinicSpot = best;
      agent.clinicVisitDay = this.gameDay;
      agent.gatheringText = null;
      this.exitIndoorAtDoorstep(agent);
      agent.activeBreakSpot = null;
      agent.state = 'TO_CLINIC';
      agent.stateTimer = 0;
      this.routeAgentTo(
        agent,
        best.doorstep,
        'clinic',
        best.faceTarget,
        best.cubeId
      );
      return true;
    }

    // Rest at home: stage 3 always; stage 2 after today's clinic visit
    // or when the kingdom has no clinic at all.
    if (agent.state === 'AT_HOME') {
      agent.stateTimer = Math.max(agent.stateTimer, 2.0);
      return true;
    }
    if (agent.state === 'TO_HOME') return true;
    agent.gatheringText = null;
    this.routeAgentHome(agent);
    return true;
  }

  /**
   * Mega-audit Tier 1 (V5): stage the inheritance moment in the world.
   * For each estate settled THIS month, its living heirs who are
   * visible agents walk to the deceased's family home and stand at its
   * doorstep together — the transfer the panels record becomes a
   * moment the player can watch. (Plot transfers already re-draw the
   * private pennant automatically: WorldEngine's pennant signature
   * includes the cube's privateOwnerId.) Staged at most once per
   * estate; heirs who are asleep, praying, ill, or indoors are not
   * dragged out — the moment simply passes without them.
   */
  private stageInheritanceGatherings(estates: EstateRecord[]): void {
    const offsets = [
      { x: 0.55, z: 0.35 },
      { x: -0.55, z: 0.35 },
      { x: 0.35, z: -0.55 },
      { x: -0.35, z: -0.55 },
    ];
    for (const estate of estates) {
      if (estate.settledMonth !== this.totalMonths) continue;
      const key = `${estate.citizenId}:${estate.settledMonth}`;
      if (this.stagedEstateKeys.has(key)) continue;
      this.stagedEstateKeys.add(key);
      const home =
        estate.homeCubeId !== null
          ? (this.houseSpots.find((h) => h.cubeId === estate.homeCubeId) ??
            null)
          : null;
      if (!home) continue;
      let staged = 0;
      for (const share of estate.shares) {
        if (staged >= offsets.length) break;
        const heir = this.agents.find((a) => a.citizenId === share.heirId);
        if (!heir) continue;
        if (
          heir.insideBuilding ||
          this.isInPrayerFlow(heir.state) ||
          this.isInClinicFlow(heir) ||
          heir.illnessMode === 'clinic' ||
          heir.illnessMode === 'rest'
        ) {
          continue;
        }
        const { phase } = this.resolveAgentSchedule(heir);
        if (phase === 'sleep') continue;
        const off = offsets[staged];
        heir.gatheringText = `يحضر تقسيم تركة ${estate.name}`;
        heir.state = 'GATHERING';
        heir.stateTimer = 0;
        heir.activeBreakSpot = null;
        this.routeAgentTo(
          heir,
          { x: home.doorstep.x + off.x, z: home.doorstep.z + off.z },
          'house',
          home.faceTarget,
          home.cubeId,
          home.approachOffset
        );
        staged++;
      }
    }
  }

  /**
   * Mega-audit Tier 1 (V7): the advisor exists in the world — a
   * courtier figure standing in the palace courtyard, in the palace's
   * own teal with the manager's scroll. Presentation only: he is not a
   * citizen, holds no state, and his counsel remains the palace's
   * advisor panel; the figure simply makes the office visible where
   * the natural-building rule says it lives.
   */
  /** V3.2481 distinct 3D advisor: taller, open cloak,
   *  staff in his right hand — never a picture, never
   *  a plain manager body. V3.2488: one helper for
   *  spawn AND package-switch rebuild, so the figure
   *  cannot lose cloak/staff/scale on a rebuild. */
  private decorateAdvisor(
    built: ReturnType<PeopleAgentsManager['createAgentMesh']>
  ): void {
    if (built.bodyPivot.userData.advisorDecorated) return;
    built.bodyPivot.userData.advisorDecorated = true;
    built.bodyPivot.scale.multiplyScalar(1.12);
    const cloak = new THREE.Mesh(this.advisorCloakGeo,
      this.wardrobeMaterial(0x0e3a34));
    cloak.castShadow = true;
    cloak.userData.agentId = ADVISOR_AGENT_ID;
    cloak.userData.keepWithModel = true;
    built.bodyPivot.add(cloak);
    if (built.limbs.elbowR) {
      const staff = new THREE.Mesh(this.advisorStaffGeo, this.caneMat);
      staff.castShadow = true;
      staff.userData.agentId = ADVISOR_AGENT_ID;
      staff.userData.keepWithModel = true;
      built.limbs.elbowR.add(staff);
      const knob = new THREE.Mesh(this.handGeo, this.goldTrimMat);
      knob.scale.setScalar(0.8);
      knob.position.y = 0.2;
      knob.userData.agentId = ADVISOR_AGENT_ID;
      knob.userData.keepWithModel = true;
      built.limbs.elbowR.add(knob);
    }
  }

  private ensureAdvisorFigure(): void {
    const palaceCube = findPalaceCube(this.lastCubes);
    // Farm law: the advisor stands in a real palace courtyard only.
    // findPalaceCube falls back to the genesis cube when no palace
    // exists — if that cube is now a field, the advisor must not
    // materialise standing in someone's crops.
    if (!palaceCube || palaceCube.themeId !== 'palace') {
      if (this.advisorAgent) {
        this.removeAgentGroup(this.advisorAgent.group);
        this.advisorAgent = null;
        this.advisorCubeId = null;
      }
      return;
    }
    if (this.advisorAgent && this.advisorCubeId === palaceCube.id) return;
    if (this.advisorAgent) {
      this.removeAgentGroup(this.advisorAgent.group);
      this.advisorAgent = null;
    }
    const spot = this.palaceSpot;
    const dx = spot.faceTarget.x - spot.doorstep.x;
    const dz = spot.faceTarget.z - spot.doorstep.z;
    const len = Math.hypot(dx, dz) || 1;
    // Beside the doorstep, OUTSIDE the palace footprint rect: the
    // old courtyard point (1.1u toward the face target) stood the
    // advisor inside the building footprint every sample. Among
    // lawful side points he takes the one furthest from every
    // body/claim/work spot — a fixed side point stacked him on a
    // palace guard's work point in the compact kingdom.
    let px = spot.doorstep.x;
    let pz = spot.doorstep.z;
    let bestScore = -1;
    for (const sideSign of [1, -1]) {
      for (const sideDist of [1.1, 1.9]) {
        for (const outward of [0.3, 1.0]) {
          const cx =
            spot.doorstep.x - (dx / len) * outward +
            (dz / len) * sideDist * sideSign;
          const cz =
            spot.doorstep.z - (dz / len) * outward -
            (dx / len) * sideDist * sideSign;
          if (this.pointInFootprintNear(cx, cz)) continue;
          if (this.overWater(cx, cz)) continue;
          if (
            this.streetGrid &&
            isCorridorPinchPoint(this.streetGrid, cx, cz)
          ) {
            continue;
          }
          let score = Math.hypot(cx - spot.doorstep.x, cz - spot.doorstep.z);
          for (const a of this.agents) {
            if (a.group.visible && !a.insideBuilding) {
              score = Math.min(score, Math.hypot(a.x - cx, a.z - cz));
            }
            if (a.workSpot && a.workSpot.cubeId === palaceCube.id) {
              for (const ws of a.workSpot.workSpots) {
                score = Math.min(score, Math.hypot(ws.x - cx, ws.z - cz));
              }
            }
            for (const claim of a.dwellPoints.values()) {
              score = Math.min(score, Math.hypot(claim.x - cx, claim.z - cz));
            }
          }
          for (const c of this.campAgents.values()) {
            score = Math.min(score, Math.hypot(c.x - cx, c.z - cz));
          }
          if (score > bestScore) {
            bestScore = score;
            px = cx;
            pz = cz;
          }
        }
      }
    }
    const built = this.createAgentMesh(
      ADVISOR_AGENT_ID,
      'manager',
      ADVISOR_AGENT_ID,
      this.wardrobeMaterial(0x14524a),
      undefined, null, false, null, undefined,
      { gender: 'm', ageBand: 'adult', profession: 'manager' }
    );
    this.decorateAdvisor(built);
    const y = this.getLandHeight(px, pz);
    built.root.position.set(px, y, pz);
    built.root.rotation.y = Math.atan2(
      spot.doorstep.x - px,
      spot.doorstep.z - pz
    );
    this.group.add(built.root);
    this.advisorCubeId = palaceCube.id;
    this.advisorAgent = {
      id: ADVISOR_AGENT_ID,
      citizenId: null,
      name: 'المستشار',
      isFemale: false,
      role: 'manager',
      wardrobeKey: '',
      toolKey: 'scroll',
      group: built.root,
      bodyPivot: built.bodyPivot,
      castingPivot: built.castingPivot,
      limbs: built.limbs,
      x: px,
      z: pz,
      waypoints: [],
      waypointIdx: 0,
      pathReachable: true,
      laneOffset: 0,
      outingDay: -1,
      outingsToday: 0,
      gaitAmp: 1,
      gaitStride: 1,
      gaitBob: 1,
      speedBlend: 0,
      gaitBlend: 0,
      sepX: 0,
      sepZ: 0,
      yieldFactor: 1,
      failedDestKey: null,
      failedDestDay: -1,
      speed: 0,
      state: 'WAITING',
      lastSchedulePhase: 'home_morning',
      stateTimer: 0,
      enterDoorTimer: 0,
      enterStartX: px,
      enterStartZ: pz,
      walkPhase: 0,
      idlePhase: 0,
      workPhase: 0,
      workSpotIdx: 0,
      workSpotSwitchTimer: 0,
      homeSpot: spot,
      workSpot: null,
      activeBreakSpot: null,
      targetThemeId: 'palace',
      activeFaceTarget: spot.faceTarget,
      playKind: 'house',
      doorstepBouts: 0,
      dwellPoints: new Map(),
      patrolStep: 0,
      patrolAtPalace: true,
      prayerSessionId: null,
      prayerMosqueSpot: null,
      prayerTimer: 0,
      prayerReturnTarget: null,
      activeDoorAnchor: null,
      pendingIndoorState: null,
      pendingIndoorDuration: 0,
      insideBuilding: false,
      illnessMode: 'none',
      illnessStage: 0,
      clinicSpot: null,
      clinicVisitDay: -1,
      moodBand: 'neutral',
      paceFactor: 1,
      stoop: 0,
      gatheringText: null,
      statusMarker: null,
      statusMarkerKind: '',
      millTarget: null,
      millAnchor: null,
      millTimer: 9999,
      stuckTimer: 0,
      stuckAnchorX: 0,
      stuckAnchorZ: 0,
      rerouteCooldown: 0,
      conversationPartnerId: null,
      conversationTimer: 0,
      conversationCooldown: 0,
    };
  }

  /**
   * Mega-audit Tier 1 (V1/V2): the floating status marker above an
   * agent's head — a red cross for a worsening patient, an amber cross
   * for a mild illness, a gold jewel for a celebrating citizen, a slate
   * jewel for a mourning one. It is a pure display of the agent's
   * refreshed truth (illness first, mood second); neutral, healthy
   * citizens carry nothing.
   */
  private syncStatusMarker(a: {
    group: THREE.Group;
    statusMarker: THREE.Group | null;
    statusMarkerKind: string;
  }): void {
    // V3.1255 owner: no mark above any head, in any path (town,
    // camp, carrier, farm, work, visit). Illness/mood stay in the
    // citizen card and his real behaviour. Any legacy marker from
    // an older build is removed here and never recreated.
    if (a.statusMarker) {
      if (a.statusMarker.parent) a.statusMarker.parent.remove(a.statusMarker);
      a.statusMarker = null;
    }
    a.statusMarkerKind = 'none';
  }

  /**
   * Mega-audit Tier 1 (V2): a citizen's mood is HIS OWN — computed from
   * his own memories — never the kingdom's satisfaction wearing a
   * personal label. Only a citizen-less figure (the advisor), who has
   * no memories to read, falls back to the kingdom mood. A guard is a
   * registry citizen since 2026-12-06: his mood is his own.
   */
  private moodForCitizen(citizenId: number | null): {
    moodAr: string;
    moodTone: 'good' | 'neutral' | 'low';
  } {
    const citizen =
      citizenId !== null ? (this.citizenById.get(citizenId) ?? null) : null;
    if (!citizen) return getMoodFromSatisfaction(this.lastSatisfaction);
    const mood = computeCitizenMood(citizen, this.totalMonths);
    return {
      moodAr: moodBandAr(mood),
      moodTone: mood >= 15 ? 'good' : mood <= -15 ? 'low' : 'neutral',
    };
  }

  private syncCampAgents(
    cubes: Cube[],
    seaCoords: AnchorPoint[],
    camp: ArrivalCamp | undefined,
    citizens: Citizen[] | undefined
  ): void {
    const campCubeId = camp?.cubeId ?? null;
    const residentIds = (camp?.residentIds ?? []).slice(0, CAMP_CAPACITY);
    const residentSet = new Set<number>(residentIds);
    const citizenById = new Map<number, Citizen>();
    if (citizens) {
      for (let i = 0; i < citizens.length; i++) {
        citizenById.set(citizens[i].id, citizens[i]);
      }
    }

    // 1. Check previously camping citizens who left the camp: if deceased/removed drop immediately; if granted a house live, walk them via street A*
    for (const [citId, agent] of this.campAgents.entries()) {
      const stillAlive = citizens === undefined || citizenById.has(citId);
      if (!stillAlive) {
        this.removeAgentGroup(agent.group);
        if (this.selectedAgentId === agent.agentId) {
          this.selectedAgentId = null;
          this.selectedRingMesh.visible = false;
        }
        this.campAgents.delete(citId);
        continue;
      }
      if (residentSet.has(citId)) continue;
      if (agent.mode === 'WALKING_TO_HOUSE' || agent.mode === 'ENTERING_NEW_HOUSE') {
        continue;
      }

      const cit = citizenById.get(citId);
      // V3.726: camp exit walks to standing shelter (house or
      // hotel, V3.704 law), never to a stale raw home id.
      const target = cit ? campExitShelterTarget(cubes, cit) : null;
      const exitCube = target?.cube ?? null;
      if (this.initialCampSyncDone && cit && target && exitCube) {
        const walk = computeCampToHouseWalk(
          cubes,
          seaCoords,
          agent.campCubeId,
          exitCube.id,
          this.bridges,
          target.themeId
        );
        const houseCube = exitCube;
        const houseCenter = cellToWorldCenter(houseCube.row, houseCube.col);
        if (walk.reachable && walk.waypoints.length > 0) {
          const wasAway = agent.mode === 'STROLLING' || agent.awayFromCamp;
          // V3.2654: the stroll claim dies with the stroll.
          // A resident granted a house while dwelling away
          // kept claimPoint on his town point for the whole
          // walk home and door entry — a ghost honoured by
          // campPersonalPoint and town dwell points against
          // everybody else, on ground nobody occupies.
          agent.claimPoint = null;
          agent.mode = 'WALKING_TO_HOUSE';
          agent.houseCubeId = exitCube.id;
          // Hardening (linker 2026-12-07): a resident granted a house
          // while strolling/dwelling away from camp walks from where
          // he IS — street A* to the camp-walk's first waypoint —
          // never a straight line through buildings to rejoin it.
          agent.waypoints =
            wasAway && this.streetGrid
              ? [
                  ...computeStreetPath(
                    this.streetGrid,
                    agent.x,
                    agent.z,
                    walk.waypoints[0],
                    { respectCorridors: true, respectFields: true }
                  ).waypoints,
                  ...walk.waypoints,
                ]
              : walk.waypoints;
          agent.waypointIdx = 0;
          agent.faceTarget = houseCenter;
          continue;
        }
      }

      // Otherwise remove cleanly
      this.removeAgentGroup(agent.group);
      if (this.selectedAgentId === agent.agentId) {
        this.selectedAgentId = null;
        this.selectedRingMesh.visible = false;
      }
      this.campAgents.delete(citId);
    }

    // 2. Spawn or reposition current camp residents around tents & campfire on camp.cubeId
    if (campCubeId !== null && residentIds.length > 0) {
      const campCube = cubes[campCubeId];
      if (campCube && campCube.owner === 'player') {
        const center = cellToWorldCenter(campCube.row, campCube.col);
        const firePos: AnchorPoint = { x: center.x, z: center.z + 1.15 };
        const campMoved = this.prevCampCubeId !== campCubeId;
        // V3.2651: the previous fire, for the away-facing
        // refresh below — computed while prevCampCubeId
        // still names the old cube (it advances at the
        // end of this sync).
        const prevFire = campMoved && this.prevCampCubeId !== null
          ? this.campFireTarget(this.prevCampCubeId) : null;

        for (let idx = 0; idx < residentIds.length; idx++) {
          const citId = residentIds[idx];
          const cit = citizenById.get(citId);
          if (citizens !== undefined && !cit) continue;
          // Crowding fix: a camp spot is a CLAIM. The old code
          // re-derived spotIdx from resident order on every sync and
          // spot-shifts picked a random spot with no claim check, so
          // several residents dwelled on the identical spot for a
          // whole dwell (measured: 4 camp bodies on one point,
          // ~2,100 exact-stack pair-seconds/day). Existing residents
          // keep their claimed spot; a newcomer/conflict takes a
          // spot nobody claims.
          const existingClaim = this.campAgents.get(citId);
          const claimedByOthers = new Set<number>();
          for (const [otherId, other] of this.campAgents.entries()) {
            if (otherId !== citId && residentSet.has(otherId)) {
              claimedByOthers.add(other.campSpotIdx);
            }
          }
          let spotIdx = existingClaim ? existingClaim.campSpotIdx : idx % CAMP_SPOT_OFFSETS.length;
          if (claimedByOthers.has(spotIdx)) {
            const free = CAMP_SPOT_OFFSETS.findIndex((_, k) => !claimedByOthers.has(k));
            if (free >= 0) spotIdx = free;
          }
          const spot = CAMP_SPOT_OFFSETS[spotIdx];
          const wx = center.x + spot.dx;
          const wz = center.z + spot.dz;
          const wy = this.getLandHeight(wx, wz);

          const existing = this.campAgents.get(citId);
          if (existing && cit
            && existing.wardrobeKey !== this.renderKeyOf(cit)) {
            // V3.87 clothing cycle in camp too: bought/worn-out
            // clothes, class move or age-band crossing re-dresses
            // the body in place, routine untouched.
            existing.role = displayRoleForIdentity(
              this.identityOf(cit)!) as CitizenRoleId;
            existing.wardrobeKey = this.renderKeyOf(cit);
            const rebuilt = this.createAgentMesh(
              existing.agentId, existing.role, cit.id,
              this.wardrobeRobeMaterial(cit, existing.role),
              getCitizenRenderWardrobe(cit).shoesColor,
              null, false,
              this.wardrobeAccentMaterial(cit, existing.role),
              this.lookOf(cit), this.identityOf(cit), undefined,
              undefined, this.styleOf(cit)
            );
            rebuilt.root.position.copy(existing.group.position);
            rebuilt.root.rotation.copy(existing.group.rotation);
            rebuilt.root.scale.copy(existing.group.scale);
            rebuilt.root.visible = existing.group.visible;
            this.removeAgentGroup(existing.group);
            this.group.add(rebuilt.root);
            existing.group = rebuilt.root;
            existing.bodyPivot = rebuilt.bodyPivot;
            existing.limbs = rebuilt.limbs;
          }
          if (existing) {
            // Genesis-camp fix (owner, 2026-12-05): NEVER teleport a
            // resident who is living his routine. The old code
            // re-pinned every CAMPING agent to his fixed spot on
            // EVERY sync — and the world syncs every second — so a
            // resident was snapped back before he had taken a step,
            // which is why the camp read as statues («ثابت، مش
            // ليهم لازمة، وجماد»).
            existing.campCubeId = campCubeId;
            existing.campSpotIdx = spotIdx;
            // V3.2648: a camp that MOVED (its cube was built on,
            // sold or lost, so a new border cube was picked — up
            // to 110 units away) used to re-pin dwellers to the
            // new ground in one sync: position and fire-facing
            // heading snapped together. Now a resident at camp
            // or already walking home re-routes through the same
            // street-A* return walk as a stroll homecoming, from
            // where he stands, turning at the bounded rate.
            // Hardening (linker 2026-12-07): a resident dwelling
            // or strolling AWAY keeps his town destination and
            // returns to the new cube when his dwell expires.
            if (campMoved && !existing.awayFromCamp &&
              (existing.mode === 'CAMPING' ||
                existing.mode === 'STROLLING')) {
              this.startCampReturn(existing);
            } else if (prevFire && existing.awayFromCamp &&
              (existing.mode === 'CAMPING' || existing.mode === 'STROLLING') &&
              existing.faceTarget.x === prevFire.x &&
              existing.faceTarget.z === prevFire.z) {
              // V3.2651: an away resident whose facing IS
              // the old fire (settled far by a partial /
              // unreachable return, V3.2650) kept turning
              // toward the old camp ground until his dwell
              // expired. Refresh to the new fire only on
              // an exact old-fire match — a town dweller
              // faces a cell centre (palace / street),
              // never a fire point (centre z + 1.15), and
              // a house-bound resident faces his door;
              // neither is touched, and his town
              // destination / return-at-expiry law stands.
              existing.faceTarget = firePos;
            }
          } else {
            const agentId = CAMP_AGENT_ID_OFFSET + citId;
            // Camp children/elders render their real age band too.
            const role: CitizenRoleId = cit
              ? displayRoleForIdentity(this.identityOf(cit)!) as CitizenRoleId
              : idx % 2 === 0
                ? 'man'
                : 'woman';
            const name =
              cit?.name ??
              (role === 'woman'
                ? FEMALE_NAMES[citId % FEMALE_NAMES.length]
                : MALE_NAMES[citId % MALE_NAMES.length]);

            const built = this.createAgentMesh(
              agentId,
              role,
              citId,
              this.wardrobeRobeMaterial(cit, role),
              cit ? getCitizenRenderWardrobe(cit).shoesColor : undefined,
              null, false,
              this.wardrobeAccentMaterial(cit, role),
              this.lookOf(cit),
              this.identityOf(cit), undefined, undefined,
              this.styleOf(cit)
            );
            built.root.position.set(wx, wy, wz);
            built.root.rotation.y = Math.atan2(firePos.x - wx, firePos.z - wz);
            this.group.add(built.root);

            this.campAgents.set(citId, {
              agentId,
              citizenId: citId,
              name,
              role,
              wardrobeKey: cit ? this.renderKeyOf(cit) : '',
              group: built.root,
              bodyPivot: built.bodyPivot,
              limbs: built.limbs,
              x: wx,
              z: wz,
              mode: 'CAMPING',
              campCubeId,
              houseCubeId: null,
              waypoints: [],
              waypointIdx: 0,
              faceTarget: firePos,
              walkPhase: gaitCharacterFor(citId).phaseSeed,
              gaitAmp: gaitCharacterFor(citId).gaitAmp,
              gaitStride: gaitCharacterFor(citId).gaitStride,
              gaitBob: gaitCharacterFor(citId).gaitBob,
              enterDoorTimer: 0,
              enterStartX: wx,
              enterStartZ: wz,
              speed: AUTHORED_WALK_SPEED,
              sepX: 0,
              sepZ: 0,
              claimPoint: null,
              illnessStage: 0,
              moodBand: 'neutral',
              statusMarker: null,
              statusMarkerKind: '',
              dwellTimer: campDwellSeconds(deterministicUnit(citId * 13 + 1)),
              awayFromCamp: false,
              campSpotIdx: spotIdx,
            });
          }
        }
      }
    }

    // V3.598: camp resident body IS the citizen — illness jewel
    // from his real record, same law as the town body.
    for (const campAgent of this.campAgents.values()) {
      const cit = citizenById.get(campAgent.citizenId);
      campAgent.illnessStage = cit
        ? getIllnessWorldBehaviour(cit, this.totalMonths).stage
        : 0;
      campAgent.moodBand = 'neutral';
      this.syncStatusMarker(campAgent);
    }

    this.prevCampResidentIds = residentSet;
    this.prevCampCubeId = campCubeId;
    this.initialCampSyncDone = true;
  }

  // ── Genesis-camp routines (owner, 2026-12-05) ──────────────────
  // Camp residents live a citizen-life routine: dwell at their own
  // camp spot, shift spots, stroll out to the town and walk back.
  // Every destination is lawful by construction (own camp spot
  // inside the land cube; palace doorstep / free street centres the
  // town layer itself uses), and every trip out uses the
  // corridor-respecting street A* — never across water or through
  // a building, never a teleport (sync no longer re-pins them).

  /** His own camp spot (lawful by construction: inside the land cube). */
  private campSpotPoint(
    campCubeId: number,
    spotIdx: number
  ): AnchorPoint | null {
    const cube = this.lastCubes[campCubeId];
    if (!cube) return null;
    const center = cellToWorldCenter(cube.row, cube.col);
    const spot = CAMP_SPOT_OFFSETS[spotIdx % CAMP_SPOT_OFFSETS.length];
    return { x: center.x + spot.dx, z: center.z + spot.dz };
  }

  private campFireTarget(campCubeId: number): AnchorPoint | null {
    const cube = this.lastCubes[campCubeId];
    if (!cube) return null;
    const center = cellToWorldCenter(cube.row, cube.col);
    return { x: center.x, z: center.z + 1.15 };
  }

  /** Walk one camp agent along his waypoints; true when he arrived. */
  private stepCampWalk(c: CampAgent, dt: number): boolean {
    // V3.86: camp walkers obey the same narrow-deck queue law.
    if (this.bridgeQueueHold({
      id: c.agentId, x: c.x, z: c.z,
      waypoints: c.waypoints, waypointIdx: c.waypointIdx,
    } as LivingAgent)) return false;
    const wp = c.waypoints[c.waypointIdx];
    if (!wp) return true;
    const dx = wp.x - c.x;
    const dz = wp.z - c.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.35) {
      c.x = wp.x;
      c.z = wp.z;
      const gy = this.getLandHeight(c.x, c.z);
      c.group.position.set(c.x + c.sepX, gy, c.z + c.sepZ);
      c.waypointIdx += 1;
      return c.waypointIdx >= c.waypoints.length;
    }
    const step = Math.min(dist, c.speed * dt);
    // 3-cube vision: camp walkers sense and bend early like town
    // walkers (senior review blocker 4) — lawful step or straight.
    let moveX = dx / dist;
    let moveZ = dz / dist;
    const steer = computeVisionSteer(
      c.x, c.z, moveX, moveZ, this.visionBodies, c.agentId,
      c.citizenId % 2 === 0 ? 1 : -1
    );
    if (Math.abs(steer.steer) > 0.02) {
      const nx = c.x + steer.x * step;
      const nz = c.z + steer.z * step;
      if (
        !this.pointInFootprintNear(nx, nz) &&
        !this.pointInFootprintNear((c.x + nx) / 2, (c.z + nz) / 2) &&
        !this.overWater(nx, nz)
      ) {
        moveX = steer.x;
        moveZ = steer.z;
      }
    }
    // V3.86 step law: never step into water/deck-side sea; a body
    // already in the land margin may walk out of it.
    if (this.overWater(c.x + moveX * step, c.z + moveZ * step)
      && !this.overWater(c.x, c.z)) {
      return false;
    }
    c.x += moveX * step;
    c.z += moveZ * step;
    // Citizen-life round 2: same distance-tied gait as the town
    // walk, calibrated per role (V3.2520: camp elder/child/
    // manager no longer borrow the adult coefficient).
    c.walkPhase += step * gaitPhasePerUnit(c.role) * c.gaitStride; // V3.2520 role calibration
    const gy = this.getLandHeight(c.x, c.z);
    const bob = this.walkBob(c.bodyPivot, Math.abs(Math.sin(c.walkPhase)) * 0.12 * c.gaitBob);
    c.group.position.set(c.x + c.sepX, gy, c.z + c.sepZ);
    c.bodyPivot.position.y = bob; // V3.2515 shadow stays grounded
    c.group.rotation.y = turnToward(c.group.rotation.y, Math.atan2(moveX, moveZ), dt);
    this.swingLimbs(c.limbs, c.role, c.walkPhase, 0.55, 0.38, c.gaitAmp);
    return false;
  }

  /** A short move to another spot around the same campfire. */
  private startCampSpotShift(c: CampAgent): void {
    c.claimPoint = null;
    // Crowding fix: shift only to a spot nobody claims and nobody
    // stands on; if the fire is full he stays at his own spot
    // instead of stacking onto a camp-mate.
    const start =
      (c.campSpotIdx +
        1 +
        Math.floor(visualRandom() * (CAMP_SPOT_OFFSETS.length - 1))) %
      CAMP_SPOT_OFFSETS.length;
    let nextIdx = -1;
    for (let k = 0; k < CAMP_SPOT_OFFSETS.length; k++) {
      const cand = (start + k) % CAMP_SPOT_OFFSETS.length;
      if (cand === c.campSpotIdx) continue;
      const pt = this.campSpotPoint(c.campCubeId, cand);
      if (!pt) continue;
      let free = true;
      for (const other of this.campAgents.values()) {
        if (other === c) continue;
        if (other.campSpotIdx === cand) { free = false; break; }
        if (Math.hypot(other.x - pt.x, other.z - pt.z) < 1.15) { free = false; break; }
      }
      if (free) { nextIdx = cand; break; }
    }
    if (nextIdx < 0) {
      c.dwellTimer = campDwellSeconds(visualRandom());
      return;
    }
    const target = this.campSpotPoint(c.campCubeId, nextIdx);
    if (!target) {
      c.dwellTimer = campDwellSeconds(visualRandom());
      return;
    }
    // V3.2649: the direct leg is lawful only inside the camp
    // cube itself (one open land cube — no footprints, no
    // water, king-owned land). A resident settled far away by
    // an unreachable camp return (awayFromCamp=false where he
    // stands) used to take this same [target] leg straight
    // across the map — through buildings and fields, or into
    // a permanent water-edge stall. From outside the camp the
    // shift routes through the same street A* as the return;
    // when even that is unreachable he stays dwelling where
    // he stands and retries on the next expiry. The spot is
    // claimed only once a lawful route exists.
    const here = worldToCell(c.x, c.z);
    const insideCamp = here !== null && here.id === c.campCubeId;
    let route: AnchorPoint[] | null = null;
    if (insideCamp) {
      route = [target];
    } else if (this.streetGrid) {
      const path = computeStreetPath(this.streetGrid, c.x, c.z, target, {
        respectCorridors: true,
        respectFields: true,
      });
      if (path.reachable && path.waypoints.length > 0) {
        route = path.waypoints;
      }
    }
    if (!route) {
      c.dwellTimer = campDwellSeconds(visualRandom());
      return;
    }
    c.campSpotIdx = nextIdx;
    c.awayFromCamp = false;
    c.waypoints = route;
    c.waypointIdx = 0;
    c.faceTarget = this.campFireTarget(c.campCubeId) ?? target;
    c.mode = 'STROLLING';
  }

  /** A camp resident's own lawful point beside a shared destination. */
  private campPersonalPoint(c: CampAgent, anchor: AnchorPoint): { point: AnchorPoint; clearance: number } {
    const baseAngle = deterministicUnit(c.citizenId * 197 + 31) * Math.PI * 2;
    let best: AnchorPoint | null = null;
    let bestClearance = -1;
    for (const r of [1.35, 2.0, 2.7, 3.5]) {
      for (let k = 0; k < 12; k++) {
        const ang = baseAngle + (k * Math.PI) / 6;
        const cx = anchor.x + Math.cos(ang) * r;
        const cz = anchor.z + Math.sin(ang) * r;
        if (this.overWater(cx, cz)) continue;
        if (this.pointInFootprintNear(cx, cz)) continue;
        if (this.streetGrid && isCorridorPinchPoint(this.streetGrid, cx, cz)) continue;
        if (
          this.streetGrid &&
          !isSegmentClear(this.streetGrid, anchor.x, anchor.z, cx, cz)
        ) {
          continue;
        }
        let clearance = Infinity;
        for (const other of this.campAgents.values()) {
          if (other === c) continue;
          clearance = Math.min(clearance, Math.hypot(other.x - cx, other.z - cz));
          if (other.claimPoint) {
            clearance = Math.min(
              clearance,
              Math.hypot(other.claimPoint.x - cx, other.claimPoint.z - cz)
            );
          }
        }
        if (this.advisorAgent) {
          clearance = Math.min(
            clearance,
            Math.hypot(this.advisorAgent.x - cx, this.advisorAgent.z - cz)
          );
        }
        for (const other of this.agents) {
          if (other.workSpot) {
            for (const ws of other.workSpot.workSpots) {
              clearance = Math.min(clearance, Math.hypot(ws.x - cx, ws.z - cz));
            }
          }
          for (const claim of other.dwellPoints.values()) {
            clearance = Math.min(clearance, Math.hypot(claim.x - cx, claim.z - cz));
          }
          if (!other.group.visible || other.insideBuilding) continue;
          if (other.waypointIdx < other.waypoints.length) continue;
          clearance = Math.min(clearance, Math.hypot(other.x - cx, other.z - cz));
        }
        if (clearance >= 1.15) return { point: { x: cx, z: cz }, clearance };
        if (clearance > bestClearance) {
          bestClearance = clearance;
          best = { x: cx, z: cz };
        }
      }
    }
    return { point: best ?? anchor, clearance: bestClearance };
  }

  /** A stroll out to the town: the palace courtyard doorstep, or a
   *  free street centre near the camp. */
  private startCampStroll(c: CampAgent): void {
    let dest: AnchorPoint | null = null;
    let face: AnchorPoint | null = null;
    if (
      visualRandom() < 0.5 &&
      this.palaceSpot &&
      this.palaceSpot.doorstep
    ) {
      dest = {
        x: this.palaceSpot.doorstep.x,
        z: this.palaceSpot.doorstep.z,
      };
      face = this.palaceSpot.faceTarget;
    } else if (this.freeStreetCenters.length > 0) {
      const pick =
        this.freeStreetCenters[
          (c.citizenId * 3 +
            Math.floor(visualRandom() * this.freeStreetCenters.length)) %
            this.freeStreetCenters.length
        ];
      dest = { x: pick.x, z: pick.z };
      face = dest;
    }
    if (!dest) {
      c.dwellTimer = campDwellSeconds(visualRandom());
      return;
    }
    // Crowding fix: he dwells at HIS OWN point beside the shared
    // destination (palace doorstep / street centre), claimed against
    // every other standing body — camp-mates used to stroll to the
    // identical point and dwell stacked there for 20-50s.
    const personal = this.campPersonalPoint(c, dest);
    if (personal.clearance < 0.7) {
      // No personal space at that destination — stay at the fire
      // rather than dwell stacked on whoever is there.
      c.dwellTimer = campDwellSeconds(visualRandom());
      return;
    }
    dest = personal.point;
    c.claimPoint = dest;
    const wps = this.streetGrid
      ? computeStreetPath(this.streetGrid, c.x, c.z, dest, {
          respectCorridors: true,
          respectFields: true,
        }).waypoints
      : [dest];
    if (wps.length === 0) {
      // V3.2652: no route, no claim — the booked personal
      // point used to stay his while he dwelled at the
      // fire, a ghost campPersonalPoint and town dwell
      // points honoured against everybody else.
      c.claimPoint = null;
      c.dwellTimer = campDwellSeconds(visualRandom());
      return;
    }
    // V3.2653: the claim equals the actual dwell point.
    // A partial route (reachable=false) ends at the
    // nearest reachable cell centre, and the final
    // approach may omit the exact point — either way he
    // dwells at the last waypoint, while the claim sat
    // on the unreachable personal point: a ghost honoured
    // against everybody else, his real ground unclaimed.
    // Re-book to the last waypoint; movement, dwell and
    // away law are untouched (no partial rejection).
    const lastWp = wps[wps.length - 1];
    c.claimPoint = { x: lastWp.x, z: lastWp.z };
    c.waypoints = wps;
    c.waypointIdx = 0;
    c.faceTarget = face ?? dest;
    c.awayFromCamp = true;
    c.mode = 'STROLLING';
  }

  /** Walk back to his own camp spot (street A* when a grid exists). */
  private startCampReturn(c: CampAgent): void {
    c.claimPoint = null;
    const target = this.campSpotPoint(c.campCubeId, c.campSpotIdx);
    // V3.2650: away truth is where he stands, not where the
    // routine wishes he were. An unreachable return used to
    // settle him far from camp with awayFromCamp=false, so
    // dwell expiry chose a town stroll or spot-shift instead
    // of retrying home, and faceTarget stayed the stale town
    // destination or old fire.
    const here = worldToCell(c.x, c.z);
    const insideCamp = here !== null && here.id === c.campCubeId;
    if (!target) {
      c.waypoints = [];
      c.waypointIdx = 0;
      c.mode = 'CAMPING';
      c.dwellTimer = campDwellSeconds(visualRandom());
      c.awayFromCamp = !insideCamp;
      const fire = this.campFireTarget(c.campCubeId);
      if (fire) c.faceTarget = fire;
      return;
    }
    const path = this.streetGrid
      ? computeStreetPath(this.streetGrid, c.x, c.z, target, {
          respectCorridors: true,
          respectFields: true,
        })
      : null;
    const wps = path ? path.waypoints : [target];
    if (wps.length === 0) {
      // Already there (or unreachable): settle where he stands.
      // V3.2648: a homeward walker re-routed by a camp move
      // must not keep his stale waypoints to the old ground.
      c.waypoints = [];
      c.waypointIdx = 0;
      c.mode = 'CAMPING';
      c.awayFromCamp = !insideCamp;
      c.faceTarget = this.campFireTarget(c.campCubeId) ?? target;
      c.dwellTimer = campDwellSeconds(visualRandom());
      return;
    }
    c.waypoints = wps;
    c.waypointIdx = 0;
    c.faceTarget = this.campFireTarget(c.campCubeId) ?? target;
    // Homeward-bound: a reachable arrival dwell is at camp, so
    // the next expiry picks a fresh outing. A partial route to
    // the nearest reachable cell is still away: arrival expiry
    // retries the walk home instead of strolling town life.
    c.awayFromCamp = path ? !path.reachable : false;
    c.mode = 'STROLLING';
  }

  /** Genesis-camp probe: live positions + modes of camp residents. */
  public getCampAgentPositions(): Array<{
    citizenId: number;
    x: number;
    z: number;
    mode: CampAgent['mode'];
  }> {
    const out: Array<{
      citizenId: number;
      x: number;
      z: number;
      mode: CampAgent['mode'];
    }> = [];
    for (const c of this.campAgents.values()) {
      out.push({
        citizenId: c.citizenId,
        x: c.x,
        z: c.z,
        mode: c.mode,
      });
    }
    return out;
  }

  public setSelectedAgent(agentId: number | null): void {
    this.selectedAgentId = agentId;
    if (agentId === null) {
      this.selectedRingMesh.visible = false;
    }
  }

  /**
   * Citizen-life round 2: feed the AI decision layer its live input —
   * the slice of the real GameState that decisions.ts
   * explainCitizenDrive reads. Called by WorldEngine on every sync
   * (read-only references; nothing here mutates game state).
   */
  public setDriveStateView(
    view: Pick<
      GameState,
      'citizens' | 'cubes' | 'warehouse' | 'population' | 'totalMonths' | 'eternalRecord'
    > | null
  ): void {
    this.driveStateView = view;
  }

  /**
   * Citizen-life round 2: the RENDERED positions of every visible
   * on-ground living agent (logical position + separation offset),
   * for headless overlap measurement and debugging. Camp agents are
   * not included (they are not part of the town movement layer).
   */
  public getRenderedPositions(): { id: number; x: number; z: number }[] {
    const out: { id: number; x: number; z: number }[] = [];
    for (const a of this.agents) {
      if (!a.group.visible || a.insideBuilding) continue;
      out.push({ id: a.id, x: a.x + a.sepX, z: a.z + a.sepZ });
    }
    return out;
  }

  /** Citizen-life round 2 (Part 3): routing-failure accounting. */
  public getRouteFallbackStats(): {
    total: number;
    byAgent: Record<number, number>;
  } {
    const byAgent: Record<number, number> = {};
    for (const [k, v] of this.routeFallbacksByAgent) byAgent[k] = v;
    return { total: this.routeFallbackCount, byAgent };
  }

  /** Citizen-life round 2: gait probe for the animation checks. */
  public getAgentGait(agentId: number): {
    walkPhase: number;
    speedBlend: number;
    gaitBlend: number;
    legSwing: number;
  } | null {
    for (const a of this.agents) {
      if (a.id === agentId) {
        return {
          walkPhase: a.walkPhase,
          speedBlend: a.speedBlend,
          gaitBlend: a.gaitBlend,
          legSwing: a.limbs.legL.rotation.x,
        };
      }
    }
    return null;
  }

  /** Genesis-frozen probe: the visible truth of one town agent —
   *  routine state, idle (breathing) torso sway and visibility. */
  public getAgentVisualState(agentId: number): {
    state: RoutineState;
    idleSway: number;
    visible: boolean;
  } | null {
    for (const a of this.agents) {
      if (a.id === agentId) {
        return {
          state: a.state,
          idleSway: a.bodyPivot.rotation.z,
          visible: a.group.visible,
        };
      }
    }
    return null;
  }

  public getAgentPosition(agentId: number, out: THREE.Vector3): boolean {
    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      if (a.id === agentId) {
        out.set(a.x, a.group.position.y, a.z);
        return true;
      }
    }
    for (const c of this.campAgents.values()) {
      if (c.agentId === agentId) {
        out.set(c.x, c.group.position.y, c.z);
        return true;
      }
    }
    return false;
  }

  /**
   * Read-only snapshot for Element 8 geometric verification tests.
   */
  public getDebugAnchors(): {
    houseSpots: HomeAnchorSpot[];
    breakSpots: BreakAnchorSpot[];
    schoolSpots: BreakAnchorSpot[];
    gardenSpots: BreakAnchorSpot[];
    palaceSpot: BreakAnchorSpot;
    workSpots: WorkAnchorSpot[];
    streetGrid: StreetGrid | null;
  } {
    const workSpots: WorkAnchorSpot[] = [];
    for (let i = 0; i < this.agents.length; i++) {
      const ws = this.agents[i].workSpot;
      if (ws) workSpots.push(ws);
    }
    return {
      houseSpots: this.houseSpots,
      breakSpots: this.breakSpots,
      schoolSpots: this.schoolSpots,
      gardenSpots: this.gardenSpots,
      palaceSpot: this.palaceSpot,
      workSpots,
      streetGrid: this.streetGrid,
    };
  }

  public getAgentSnapshots(): Array<{
    id: number;
    citizenId: number | null;
    role: CitizenRoleId;
    state: RoutineState;
    visible: boolean;
    insideBuilding: boolean;
    activeDoorThemeId: ThemeId | null;
    phase: SchedulePhase;
    workThemeId: ThemeId | null;
    destinationAr: string;
  }> {
    return this.agents.map((a) => {
      const info = this.getAgentInfo(a.id);
      return {
        id: a.id,
        citizenId: a.citizenId,
        role: a.role,
        state: a.state,
        visible: a.group.visible,
        insideBuilding: a.insideBuilding,
        activeDoorThemeId: a.activeDoorAnchor?.themeId ?? null,
        phase: this.resolveAgentSchedule(a).phase,
        workThemeId: a.workSpot?.themeId ?? null,
        destinationAr: info?.destinationAr ?? '',
      };
    });
  }

  /**
   * Element 4.1: Truthful Arabic card text derived strictly from the agent's actual current leg,
   * target anchor theme, and current visibility/waiting state. Zero generic fallback.
   */
  /**
   * V5 Prompt 10 (E7): resolve a living-registry citizen id to his live
   * agent id, so the CitizenCard family list can navigate to a relative.
   * Returns null when the citizen has no live agent (not rendered).
   */
  /** V3.2494: advisor figure position so territory
   *  framing keeps him in frame on asymmetric
   *  expansion; null before he exists / no palace. */
  public advisorWorldPosition(): { x: number; z: number } | null {
    return this.advisorAgent
      ? { x: this.advisorAgent.x, z: this.advisorAgent.z }
      : null;
  }

  public getAgentIdForCitizen(citizenId: number): number | null {
    for (let i = 0; i < this.agents.length; i++) {
      if (this.agents[i].citizenId === citizenId) return this.agents[i].id;
    }
    return null;
  }

  /**
   * Workplace naming law (owner ruling 2026-12-06): the owner-aware
   * live work line for an agent whose workplace is NOT his own private
   * project — «في طريقه إلى مزرعة قمح الملك رقم (1)» / «يعمل في مزرعة
   * قمح الملك رقم (1)». Returns null when the possessive speech
   * variants are the truthful ones (his own project) or when the
   * workplace cannot be resolved from the registry.
   */
  private ownerAwareWorkLine(
    a: LivingAgent,
    kind: 'to_work' | 'working'
  ): string | null {
    if (a.citizenId === null || !a.workSpot) return null;
    const citizen = this.citizenById.get(a.citizenId);
    if (!citizen) return null;
    const cube = this.lastCubes.find((c) => c.id === a.workSpot!.cubeId);
    if (!cube) return null;
    if (isOwnWorkplace(citizen, cube)) return null;
    const name = formatWorkplaceNameAr(
      citizen,
      cube,
      this.lastCubes,
      [...this.citizenById.values()]
    );
    return kind === 'to_work' ? `في طريقه إلى ${name}` : `يعمل في ${name}`;
  }

  public getAgentInfo(agentId: number): CitizenInfo | null {
    // Mega-audit Tier 1 (V7): the advisor's figure has its own card —
    // he is court staff, not a citizen (citizenId stays null).
    if (agentId === ADVISOR_AGENT_ID && this.advisorAgent) {
      const mood = getMoodFromSatisfaction(this.lastSatisfaction);
      return {
        id: ADVISOR_AGENT_ID,
        citizenId: null,
        name: 'المستشار',
        role: 'manager',
        roleLabelAr: 'مستشار الملك',
        destinationAr:
          'يقف في ساحة القصر، يدبّر شؤون المملكة ويعرضها على الملك',
        moodAr: mood.moodAr,
        moodTone: mood.moodTone,
        workThemeId: 'palace',
        prayerStatus: null,
        x: this.advisorAgent.x,
        z: this.advisorAgent.z,
      };
    }
    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      if (a.id !== agentId) continue;

      const { phase } = this.resolveAgentSchedule(a);
      let destinationAr: string;
      switch (a.state) {
        case 'WAITING':
          destinationAr =
            waitingDestinationText(a.targetThemeId, a.isFemale);
          break;
        case 'AT_HOME':
          // Mega-audit Tier 1 (V1): a sick citizen at home is RESTING
          // because he is ill — the card says so, never a generic line.
          destinationAr =
            phase === 'sleep'
              ? SLEEPING_AT_HOME_TEXT
              : a.illnessMode === 'rest' ||
                  (a.illnessMode === 'clinic' &&
                    a.clinicVisitDay === this.gameDay)
                ? 'مريض — يستريح في بيته'
                : AT_HOME_TEXT;
          break;
        case 'ENTERING_HOME':
        case 'TO_HOME':
          destinationAr =
            a.role === 'police' && a.citizenId === null
              ? THEME_GOING_TEXT.palace
              : a.illnessMode === 'clinic' || a.illnessMode === 'rest'
                ? 'في طريقه إلى بيته للراحة — مريض'
                : formatAgentSpeechVariant(
                    'to_home',
                    a.citizenId ?? a.id,
                    this.gameDay
                  );
          break;
        case 'TO_CLINIC':
          destinationAr = 'في طريقه إلى العيادة للعلاج';
          break;
        case 'AT_CLINIC':
          destinationAr = 'يتلقى العلاج داخل العيادة';
          break;
        case 'GATHERING':
          destinationAr = a.gatheringText ?? 'يحضر تقسيم تركة قريب';
          break;
        case 'ENTERING_BUILDING': {
          // Mega-audit Tier 1 (V1): a patient stepping into the clinic
          // is going for treatment — not "to the clinic" as staff.
          if (a.pendingIndoorState === 'AT_CLINIC') {
            destinationAr = 'في طريقه إلى العيادة للعلاج';
            break;
          }
          const doorTheme: ThemeId =
            a.activeDoorAnchor?.themeId ?? a.targetThemeId ?? 'palace';
          destinationAr = THEME_GOING_TEXT[doorTheme];
          break;
        }
        case 'TO_WORK': {
          const workTheme: ThemeId = a.targetThemeId ?? a.workSpot?.themeId ?? 'palace';
          // Workplace naming law (owner ruling 2026-12-06): when the
          // workplace is NOT the citizen's own project, the live line
          // names it owner-aware (owner + type + registry serial);
          // the possessive speech variants remain only for his own
          // project, where they are true.
          const named = this.ownerAwareWorkLine(a, 'to_work');
          destinationAr =
            named ??
            formatAgentSpeechVariant(
              'to_work',
              a.citizenId ?? a.id,
              this.gameDay,
              workTheme
            );
          break;
        }
        case 'WORKING': {
          const workTheme: ThemeId = a.targetThemeId ?? a.workSpot?.themeId ?? 'palace';
          const named = this.ownerAwareWorkLine(a, 'working');
          destinationAr =
            named ??
            formatAgentSpeechVariant(
              'working',
              a.citizenId ?? a.id,
              this.gameDay,
              workTheme
            );
          break;
        }
        case 'TO_BREAK': {
          const breakTheme: BreakThemeId = a.activeBreakSpot?.themeId ?? 'palace';
          destinationAr = THEME_GOING_TEXT[breakTheme];
          break;
        }
        case 'ON_BREAK': {
          const breakTheme: BreakThemeId = a.activeBreakSpot?.themeId ?? 'palace';
          destinationAr = formatBreakSpeechVariant(
            breakTheme,
            a.citizenId ?? a.id,
            this.gameDay
          );
          break;
        }
        case 'PLAYING': {
          // Mega-audit Tier 1 (V4): a child who joined his parents at
          // their evening venue plays beside them — the text names the
          // family, and while travelling names the venue itself.
          if (a.playKind === 'venue') {
            destinationAr =
              a.stateTimer > 0
                ? 'يلعب قرب أهله'
                : a.activeBreakSpot
                  ? THEME_GOING_TEXT[a.activeBreakSpot.themeId]
                  : 'يلعب قرب أهله';
            break;
          }
          if (a.stateTimer > 0) {
            destinationAr =
              a.playKind === 'school'
                ? a.insideBuilding
                  ? 'يتعلّم داخل المدرسة'
                  : phase === 'school'
                    ? 'يتعلّم في المدرسة'
                    : 'يلعب عند مدخل المدرسة'
                : a.playKind === 'garden'
                  ? 'يلعب بين أشجار الحديقة'
                  : 'يلعب قرب باب البيت';
          } else {
            const playTheme: ThemeId =
              a.playKind === 'school'
                ? 'school'
                : a.playKind === 'garden'
                  ? 'garden'
                  : 'house';
            destinationAr = THEME_GOING_TEXT[playTheme];
          }
          break;
        }
        case 'PATROL': {
          if (a.patrolAtPalace) {
            destinationAr =
              a.stateTimer > 0
                ? 'يحرس ساحة قصر الحاكم'
                : THEME_GOING_TEXT.palace;
          } else {
            const curCell = worldToCell(a.x, a.z);
            const curCube = curCell ? this.lastCubes[curCell.id] : undefined;
            destinationAr =
              curCube?.themeId && curCube.themeId !== 'sea'
                ? `يتفقد الأمن قرب ${THEME_GOING_TEXT[curCube.themeId].replace('في طريقه إلى ', '')}`
                : 'في جولة أمنية بشوارع المملكة';
          }
          break;
        }
        case 'TO_PRAYER':
        case 'ENTERING_MOSQUE':
          destinationAr = TO_PRAYER_TEXT;
          break;
        case 'PRAYING':
          destinationAr =
            PRAYING_VARIANTS[
              pickSpeechVariantIndex(a.citizenId ?? a.id, this.gameDay, 3)
            ];
          break;
        case 'RETURNING_FROM_PRAYER':
          destinationAr = RETURNING_FROM_PRAYER_TEXT;
          break;
      }

      const prayerStatus: CitizenInfo['prayerStatus'] =
        a.state === 'TO_PRAYER' || a.state === 'ENTERING_MOSQUE'
          ? 'to_prayer'
          : a.state === 'PRAYING'
            ? 'praying'
            : a.state === 'RETURNING_FROM_PRAYER'
              ? 'returning'
              : null;

      // Mega-audit Tier 1 (V2): the card's mood is the citizen's OWN
      // mood (his memories), not the kingdom's satisfaction.
      const mood = this.moodForCitizen(a.citizenId);
      return {
        id: a.id,
        citizenId: a.citizenId,
        name: a.name,
        role: a.role,
        roleLabelAr: roleLabelAr(a.role, a.isFemale),
        destinationAr,
        moodAr: mood.moodAr,
        moodTone: mood.moodTone,
        workThemeId: a.workSpot?.themeId ?? null,
        prayerStatus,
        x: a.x,
        z: a.z,
      };
    }

    // Element 3.2: Truthful Arabic card text for Arrival Camp residents
    for (const c of this.campAgents.values()) {
      if (c.agentId !== agentId) continue;
      const mood = this.moodForCitizen(c.citizenId);
      return {
        id: c.agentId,
        citizenId: c.citizenId,
        name: c.name,
        role: c.role,
        roleLabelAr: roleLabelAr(c.role, this.citizenById.get(c.citizenId)?.gender === 'f'),
        destinationAr:
          c.mode === 'CAMPING'
            ? CAMP_CITIZEN_CARD_TEXT_AR
            : THEME_GOING_TEXT.house,
        moodAr: mood.moodAr,
        moodTone: mood.moodTone,
        workThemeId: null,
        x: c.x,
        z: c.z,
      };
    }
    return null;
  }

  private facePoint(agent: LivingAgent, target: AnchorPoint | null, dt: number): void {
    if (!target) return;
    const dx = target.x - agent.x;
    const dz = target.z - agent.z;
    if (dx * dx + dz * dz > 0.0001) {
      agent.group.rotation.y = turnToward(agent.group.rotation.y, Math.atan2(dx, dz), dt);
    }
  }

  /** Sense picture for 3-cube vision steering, rebuilt once per
   * update: every visible body (town, camp, advisor) with its
   * walk heading (0,0 standing). */
  private buildVisionBodies(): void {
    // GC hidden cost: reuse the same array + body objects every
    // frame instead of allocating ~40 objects/frame at 60fps.
    const bodies = this.visionBodies;
    let n = 0;
    const put = (id: number, x: number, z: number, hx: number, hz: number) => {
      const b = bodies[n] ?? (bodies[n] = { id, x, z, headingX: hx, headingZ: hz });
      b.id = id; b.x = x; b.z = z; b.headingX = hx; b.headingZ = hz;
      n += 1;
    };
    for (const a of this.agents) {
      if (!a.group.visible || a.insideBuilding) continue;
      let hx = 0;
      let hz = 0;
      const wp = a.waypoints[a.waypointIdx];
      if (wp && a.stateTimer <= 0) {
        const d = Math.hypot(wp.x - a.x, wp.z - a.z);
        if (d > 0.01) { hx = (wp.x - a.x) / d; hz = (wp.z - a.z) / d; }
      } else if (a.millTarget) {
        const d = Math.hypot(a.millTarget.x - a.x, a.millTarget.z - a.z);
        if (d > 0.01) { hx = (a.millTarget.x - a.x) / d; hz = (a.millTarget.z - a.z) / d; }
      }
      put(a.id, a.x + a.sepX, a.z + a.sepZ, hx, hz);
    }
    for (const c of this.campAgents.values()) {
      let hx = 0;
      let hz = 0;
      const wp = c.waypoints[c.waypointIdx];
      if (wp && (c.mode === 'STROLLING' || c.mode === 'WALKING_TO_HOUSE')) {
        const d = Math.hypot(wp.x - c.x, wp.z - c.z);
        if (d > 0.01) { hx = (wp.x - c.x) / d; hz = (wp.z - c.z) / d; }
      }
      put(c.agentId, c.x + c.sepX, c.z + c.sepZ, hx, hz);
    }
    if (this.advisorAgent) {
      put(ADVISOR_AGENT_ID, this.advisorAgent.x, this.advisorAgent.z, 0, 0);
    }
    bodies.length = n;
  }

  public update(dt: number): void {
    let selectedFound = false;
    this.buildVisionBodies();
    this.updateConversations(dt);

    for (let i = 0; i < this.agents.length; i++) {
      const a = this.agents[i];
      a.bodyPivot.position.y = 0; // V3.2515 walk/pose writes overwrite

      // Shared 200ms step-forward shrink into front door (houses, mosques, and indoor service buildings)
      if (a.state === 'ENTERING_HOME') {
        const doorAnchor =
          this.guardLivesAtPalace(a) ? this.palaceSpot : a.homeSpot;
        // V8: house (and palace) doors fit an adult — a slight duck only.
        if (this.stepDoorEntryAnimation(a, doorAnchor, dt, 0.85)) {
          a.state = 'AT_HOME';
          a.stateTimer = 2.4 + visualRandom() * 2.0;
          // Door-jam fix: a child who came in from a doorstep-play
          // bout rests indoors for a play-length stay (not the
          // generic 2.4-4.4s), and his bout counter resets — the
          // doorstep is a place he visits, not a place he lives.
          if (a.role === 'child' && a.doorstepBouts > 0) {
            a.stateTimer = Math.max(a.stateTimer, this.playStaySeconds(a));
            a.doorstepBouts = 0;
          }
        }
      } else if (a.state === 'ENTERING_MOSQUE') {
        // V5 Prompt 2 Element 2: 200ms step-forward shrink into mosque front door -> invisible inside during prayer
        const mosqueAnchor = a.prayerMosqueSpot ?? this.palaceSpot;
        if (this.stepDoorEntryAnimation(a, mosqueAnchor, dt)) {
          a.state = 'PRAYING';
          a.prayerTimer = CLOCK_CONSTANTS.REAL_SECONDS_PER_GAME_MINUTE;
        }
      } else if (a.state === 'ENTERING_BUILDING') {
        // Amendment 6-B (B2): 200ms step-forward shrink into service building front door -> invisible during session
        const doorAnchor = a.activeDoorAnchor ?? {
          cubeId: this.palaceSpot.cubeId,
          themeId: 'palace' as ThemeId,
          doorstep: this.palaceSpot.doorstep,
          faceTarget: this.palaceSpot.faceTarget,
        };
        if (this.stepDoorEntryAnimation(a, doorAnchor, dt)) {
          const targetState = a.pendingIndoorState ?? 'ON_BREAK';
          const duration =
            a.pendingIndoorDuration > 0 ? a.pendingIndoorDuration : 3.0;
          a.insideBuilding = true;
          a.pendingIndoorState = null;
          a.pendingIndoorDuration = 0;
          a.state = targetState;
          a.stateTimer = duration;
        }
      } else if (a.state === 'PRAYING') {
        // V5 Prompt 2 Element 2: Inside mosque for exactly 1 game-minute (2.5 real seconds)
        a.prayerTimer -= dt;
        a.group.visible = false;
        if (a.prayerTimer <= 0) {
          const mosqueAnchor = a.prayerMosqueSpot ?? this.palaceSpot;
          // Crowding fix: the congregation emerges onto personal
          // points beside the mosque door, not one shared point.
          const exitPt = this.personalPointAround(
            a,
            mosqueAnchor.doorstep,
            `exit:${mosqueAnchor.cubeId}`,
            mosqueAnchor.cubeId,
            1.15
          );
          a.x = exitPt.x;
          a.z = exitPt.z;
          const groundY = this.getLandHeight(a.x, a.z);
          a.group.position.set(a.x, groundY, a.z);
          a.group.scale.setScalar(1);
          // V3.2669: step out facing outward, set
          // while still invisible — prayer completion
          // bypasses exitIndoorAtDoorstep (V3.2665),
          // so without this he emerged facing back
          // into the mosque (the entry-turn heading).
          a.group.rotation.y = doorExitHeading(
            exitPt, mosqueAnchor.faceTarget);
          a.group.visible = true;
          if (a.prayerSessionId !== null && a.citizenId !== null) {
            this.onPrayerCompleted?.(a.prayerSessionId, a.citizenId);
          }
          this.routeReturnFromPrayer(a);
        }
      } else if (a.stateTimer > 0) {
        // Stationary timed states (AT_HOME, WORKING, ON_BREAK, PLAYING pause, PATROL pause, WAITING)
        a.stateTimer -= dt;

        if (a.insideBuilding) {
          // Citizen is inside a closed-interior service building — remain hidden until session ends
          a.group.visible = false;
        } else if (this.stepConversation(a, dt)) {
          // Genuine meeting: approach/stand at speaking distance,
          // facing the partner (spacing exception, explicit state).
        } else if (a.state === 'WORKING') {
          // V3.2473 owner defect: WORKING renewed with
          // no place check and the work pose (dig etc.)
          // applied wherever the body stood. Farther
          // than mill range (3.4) + personal offset
          // (0.7) from every work spot/doorstep — or
          // no workSpot at all — he is not at work:
          // re-route TO_WORK instead of posing.
          const nearestWorkDist = a.workSpot
            ? Math.min(
                Math.hypot(a.workSpot.doorstep.x - a.x, a.workSpot.doorstep.z - a.z),
                ...a.workSpot.workSpots.map((s) => Math.hypot(s.x - a.x, s.z - a.z))
              )
            : Infinity;
          if (nearestWorkDist > 1.8 &&
              !fieldRotationInsideWorkplace(
                a.workSpot?.themeId as ThemeId,
                a.workSpot?.workSpots.length ?? 0,
                a.x, a.z, a.workSpot?.footprintRect)) {
            a.state = 'AT_HOME';
            a.stateTimer = 0.1;
            this.assignNextRoutine(a);
          } else if (
            a.workSpot &&
            rotatesBetweenWorkSpots(a.workSpot.themeId,
              a.workSpot.workSpots.length)
          ) {
            // Element 3.3: Field themes rotate slowly among their workSpots during the shift.
            // V3.2614: frontage-station crews (coal/industry)
            // never rotate onto a coworker's claimed spot —
            // they fall through to station mill below.
            a.workSpotSwitchTimer -= dt;
            const currentSpot = this.workSpotPoint(a, a.workSpotIdx);
            const dSpotX = currentSpot.x - a.x;
            const dSpotZ = currentSpot.z - a.z;
            const dSpot = Math.hypot(dSpotX, dSpotZ);

            // V3.86 step law: field rotation is a straight line to
            // the next work spot — it must never cross water or a
            // footprint (a farmer stranded on the wrong bank by a
            // removed bridge walked through the sea this way).
            const spotStep = Math.min(dSpot, a.speed * 0.85 * a.paceFactor * dt); // V3.2480
            const spotNx = dSpot > 0 ? a.x + (dSpotX / dSpot) * spotStep : a.x;
            const spotNz = dSpot > 0 ? a.z + (dSpotZ / dSpot) * spotStep : a.z;
            const spotLawful = !this.overWater(spotNx, spotNz)
              || this.overWater(a.x, a.z);
            if (dSpot > 0.25 && spotLawful) {
              const step = spotStep;
              a.x += (dSpotX / dSpot) * step;
              a.z += (dSpotZ / dSpot) * step;
              // Citizen-life round 2: phase follows the distance
              // actually covered — feet match the ground (the old
              // fixed dt*7.2 slid them at any other pace).
              a.walkPhase += step * gaitPhasePerUnit(a.role) * a.gaitStride;
              a.gaitBlend = gaitBlendStep(a.gaitBlend, 1, dt);
              const groundY = this.getLandHeight(a.x, a.z);
              const bob = this.walkBob(a.bodyPivot,
                Math.abs(Math.sin(a.walkPhase)) *
                gaitBobAmp(a.role) *
                a.gaitBob);
              a.group.position.set(a.x, groundY, a.z);
              a.bodyPivot.position.y = bob; // V3.2515 shadow stays grounded
              a.group.rotation.y = turnToward(a.group.rotation.y, Math.atan2(dSpotX, dSpotZ), dt);
              this.swingLimbs(a.limbs, a.role, a.walkPhase, 0.55, 0.38, a.gaitAmp * a.gaitBlend);
            } else {
              // V3.2959: limbs settle into the work pose —
              // residual gaitBlend decays instead of staying
              // raised for the whole shift.
              a.gaitBlend = Math.max(0, a.gaitBlend - dt * 5);
              a.workPhase += dt * 5.0;
              const fieldPose = actionPose(
                actionForRole(a.role, a.workSpot?.themeId), a.workPhase
              );
              a.limbs.armL.rotation.x = fieldPose.armL;
              a.limbs.armR.rotation.x = fieldPose.armR;
              a.limbs.legL.rotation.x = fieldPose.legL;
              a.limbs.legR.rotation.x = fieldPose.legR;
              a.bodyPivot.rotation.x = fieldPose.bodyX + a.stoop;
              a.bodyPivot.rotation.z = fieldPose.bodyZ;
              // V3.2639: render the designed work lift —
              // both WORKING branches discarded pose.bob
              // after the frame reset, unlike every
              // non-working pose branch.
              a.bodyPivot.position.y = fieldPose.bob;
              if (a.workSpotSwitchTimer <= 0) {
                // Motion2: ROTATE ALWAYS. The crowding fix rotated
                // only onto an unoccupied spot — with the normal
                // 2 workers on a farm's 2 spots each man blocked
                // the other's only target forever, so farm workers
                // stood as statues all shift (owner screenshots:
                // identical farm positions). Personal offsets
                // (above) + separation make the swap pass beside,
                // not through, the coworker.
                a.workSpotIdx = (a.workSpotIdx + 1) % a.workSpot.workSpots.length;
                a.workSpotSwitchTimer = 3.2 + visualRandom() * 2.4;
              }
            }
          } else if (this.stepMill(a, dt)) {
            // Motion2: doorstep worker tends his frontage — walks
            // to a nearby personal point instead of standing statue
            // at one spot for the whole shift.
          } else {
            // Doorstep themes face the building; fisher faces the water with casting-arm bob
            this.facePoint(a, a.activeFaceTarget, dt);
            a.gaitBlend = Math.max(0, a.gaitBlend - dt * 5);
            a.workPhase += dt * 5.0;
            // V3.1248: every action has its own real animation —
            // dig/fish/hoe/saw/hammer/knead/serve, both arms,
            // braced legs, torso driving the work.
            const pose = actionPose(
              actionForRole(a.role, a.workSpot?.themeId), a.workPhase
            );
            a.limbs.armL.rotation.x = pose.armL;
            a.limbs.armR.rotation.x = pose.armR;
            a.limbs.legL.rotation.x = pose.legL;
            a.limbs.legR.rotation.x = pose.legR;
            a.bodyPivot.rotation.x = pose.bodyX + a.stoop;
            a.bodyPivot.rotation.z = pose.bodyZ;
            a.bodyPivot.position.y = pose.bob; // V3.2639
            if (a.castingPivot) {
              a.castingPivot.rotation.x = pose.armR * 0.55;
            }
          }
        } else if (
          (a.state === 'ON_BREAK' || a.state === 'PLAYING' ||
            a.state === 'AT_HOME' || a.state === 'WAITING' ||
            a.state === 'PATROL' || a.state === 'GATHERING') &&
          this.stepMill(a, dt)
        ) {
          // Motion2 milling walk (see stepMill) — the dwell stays
          // truthful (same place/purpose), the body stays alive.
        } else {
          if (a.state === 'ON_BREAK' || a.state === 'PLAYING' || a.state === 'PATROL' ||
              a.state === 'GATHERING') {
            this.facePoint(a, a.state === 'PATROL' && a.patrolAtPalace
              ? this.palaceSpot.faceTarget : a.activeFaceTarget, dt);
          }
          // Genesis-frozen fix (owner, 2026-12-05): a dweller breathes.
          // The old branch set rotation.z to exactly 0, so a citizen
          // in a 40-105s ON_BREAK / PLAYING / AT_HOME dwell stood as
          // a literal statue — which is what "standing frozen" looks
          // like even at 60fps. A 0.02 rad torso sway, visual-only.
          if (
            a.state === 'ON_BREAK' && a.group.visible && !a.insideBuilding &&
            (a.activeBreakSpot?.themeId === 'shop' ||
              a.activeBreakSpot?.themeId === 'grand_market')
          ) {
            // V3.1248: shopping is an action — reach, inspect, take.
            a.workPhase += dt * 3.2;
            const buyPose = actionPose('buy', a.workPhase);
            a.limbs.armL.rotation.x = buyPose.armL;
            a.limbs.armR.rotation.x = buyPose.armR;
            a.limbs.legL.rotation.x = buyPose.legL;
            a.limbs.legR.rotation.x = buyPose.legR;
            a.bodyPivot.rotation.x = buyPose.bodyX + a.stoop;
            a.bodyPivot.rotation.z = buyPose.bodyZ;
          } else if (
            a.state === 'ON_BREAK' && a.group.visible && !a.insideBuilding &&
            (a.activeBreakSpot?.themeId === 'restaurant' ||
              a.activeBreakSpot?.themeId === 'cafe' ||
              a.activeBreakSpot?.themeId === 'theater')
          ) {
            // V3.1293: eating and watching are actions — these
            // venues fell through to the idle sway as statues.
            const watching = a.activeBreakSpot?.themeId === 'theater';
            a.workPhase += dt * (watching ? 3.0 : 2.6);
            const venuePose = watching
              ? actionPose('watch', a.workPhase + a.id)
              : actionPose('eat', a.workPhase + a.id);
            a.limbs.armL.rotation.x = venuePose.armL;
            a.limbs.armR.rotation.x = venuePose.armR;
            a.limbs.legL.rotation.x = venuePose.legL;
            a.limbs.legR.rotation.x = venuePose.legR;
            a.bodyPivot.rotation.x = venuePose.bodyX + a.stoop;
            a.bodyPivot.rotation.z = venuePose.bodyZ;
            a.bodyPivot.position.y = venuePose.bob;
          } else if (
            a.state === 'PLAYING' && a.group.visible && !a.insideBuilding
          ) {
            // V3.1291: a playing child hops, reaches and steps —
            // the old 0.02rad sway read as a statue at play.
            a.workPhase += dt * 4.4;
            const playPose = actionPose('play', a.workPhase + a.id);
            a.limbs.armL.rotation.x = playPose.armL;
            a.limbs.armR.rotation.x = playPose.armR;
            a.limbs.legL.rotation.x = playPose.legL;
            a.limbs.legR.rotation.x = playPose.legR;
            a.bodyPivot.rotation.x = playPose.bodyX + a.stoop;
            a.bodyPivot.rotation.z = playPose.bodyZ;
            a.bodyPivot.position.y = playPose.bob;
          } else if (
            a.state === 'ON_BREAK' && a.group.visible && !a.insideBuilding &&
            a.activeBreakSpot?.themeId === 'mosque'
          ) {
            // V3.1296: prayer is an action — folded arms standing,
            // a slow bow and rise; the mosque dwell was a statue.
            a.workPhase += dt * 1.1;
            const prayPose = actionPose('pray', a.workPhase + a.id);
            a.limbs.armL.rotation.x = prayPose.armL;
            a.limbs.armR.rotation.x = prayPose.armR;
            a.limbs.legL.rotation.x = prayPose.legL;
            a.limbs.legR.rotation.x = prayPose.legR;
            a.bodyPivot.rotation.x = prayPose.bodyX + a.stoop;
            a.bodyPivot.rotation.z = prayPose.bodyZ;
            a.bodyPivot.position.y = prayPose.bob;
          } else if (
            a.group.visible && !a.insideBuilding &&
            (a.state === 'WAITING' || a.state === 'PATROL' ||
              a.state === 'GATHERING' || a.state === 'AT_HOME' ||
              (a.state === 'ON_BREAK' &&
                (!a.activeBreakSpot ||
                  a.activeBreakSpot.themeId === 'garden' ||
                  a.activeBreakSpot.themeId === 'palace')))
          ) {
            // V3.1291: resting/waiting outdoors shifts weight and
            // breathes instead of freezing with limbs at rest.
            // V3.2632: a street-stroll outing has no break
            // spot — he rested nowhere, sway-only between
            // mill walks, while garden/palace dwellers rest.
            a.workPhase += dt * 1.6;
            const restPose = actionPose('rest', a.workPhase + a.id);
            a.limbs.armL.rotation.x = restPose.armL;
            a.limbs.armR.rotation.x = restPose.armR;
            a.limbs.legL.rotation.x = restPose.legL;
            a.limbs.legR.rotation.x = restPose.legR;
            a.bodyPivot.rotation.x = restPose.bodyX + a.stoop;
            a.bodyPivot.rotation.z = restPose.bodyZ;
            a.bodyPivot.position.y = restPose.bob;
          } else if (a.group.visible && !a.insideBuilding) {
            a.idlePhase += dt * 1.1;
            a.bodyPivot.rotation.z = Math.sin(a.idlePhase) * 0.02;
            a.bodyPivot.position.y = 0;
          } else {
            a.bodyPivot.rotation.z = 0;
            a.bodyPivot.position.y = 0;
          }
          if (!(
            (a.state === 'ON_BREAK' &&
              (!a.activeBreakSpot ||
                a.activeBreakSpot.themeId === 'shop' ||
                a.activeBreakSpot?.themeId === 'grand_market' ||
                a.activeBreakSpot?.themeId === 'restaurant' ||
                a.activeBreakSpot?.themeId === 'cafe' ||
                a.activeBreakSpot?.themeId === 'theater' ||
                a.activeBreakSpot?.themeId === 'mosque' ||
                a.activeBreakSpot?.themeId === 'garden' ||
                a.activeBreakSpot?.themeId === 'palace')) ||
            a.state === 'PLAYING' || a.state === 'WAITING' ||
            a.state === 'PATROL' || a.state === 'GATHERING' ||
            a.state === 'AT_HOME' ||
            a.conversationPartnerId !== null
          )) {
            a.bodyPivot.rotation.x =
              (a.role === 'elder' ? 0.14 : 0) + a.stoop;
            this.settleLimbs(a, dt);
          }
          if (a.castingPivot) {
            a.castingPivot.rotation.x = 0;
          }
        }

        if (a.stateTimer <= 0) {
          a.bodyPivot.rotation.x =
            (a.role === 'elder' ? 0.14 : 0) + a.stoop;
          a.bodyPivot.rotation.z = 0;
          a.bodyPivot.position.y = 0;
          if (a.castingPivot) {
            a.castingPivot.rotation.x = 0;
          }
          this.settleLimbs(a, dt);
          this.assignNextRoutine(a);
        }
      } else {
        // Walking along Element 2 A* street waypoints
        const wp = a.waypoints[a.waypointIdx];
        if (!wp) {
          if (!a.pathReachable) {
            a.state = 'WAITING';
            a.stateTimer = waitingRetrySeconds(a.id, this.gameDay);
          } else {
            this.assignNextRoutine(a);
          }
        } else {
          const dx = wp.x - a.x;
          const dz = wp.z - a.z;
          const dist = Math.hypot(dx, dz);
          // Farm statue fix: separation can hold a worker just
          // outside 0.35 of his final work point for 30s+ in
          // TO_WORK; final arrival radius 0.6 ends the statue.
          const arriveR = a.waypointIdx >= a.waypoints.length - 1 ? 0.6 : 0.35;

          if (dist < arriveR) {
            a.x = wp.x;
            a.z = wp.z;
            const groundY = this.getLandHeight(a.x, a.z);
            a.group.position.set(a.x, groundY, a.z);
            a.waypointIdx += 1;

            if (a.waypointIdx >= a.waypoints.length) {
              if (!a.pathReachable) {
                // Element 2.5: Reached nearest free cell to isolated target -> wait cleanly
                a.state = 'WAITING';
                a.stateTimer = waitingRetrySeconds(a.id, this.gameDay);
              } else if (a.state === 'TO_WORK') {
                if (a.workSpot && INDOOR_SERVICE_THEMES.has(a.workSpot.themeId)) {
                  this.beginEnteringBuilding(
                    a,
                    {
                      cubeId: a.workSpot.cubeId,
                      themeId: a.workSpot.themeId,
                      slot: a.workSpot.slot,
                      doorstep: a.workSpot.doorstep,
                      faceTarget: a.workSpot.faceTarget,
                    },
                    'WORKING',
                    5.2 + visualRandom() * 3.5
                  );
                } else {
                  a.state = 'WORKING';
                  a.stateTimer = 5.2 + visualRandom() * 3.5;
                  a.workSpotSwitchTimer = 2.4 + visualRandom() * 1.2;
                  this.facePoint(a, a.activeFaceTarget, dt);
                }
              } else if (a.state === 'TO_BREAK') {
                if (
                  a.activeBreakSpot &&
                  INDOOR_SERVICE_THEMES.has(a.activeBreakSpot.themeId)
                ) {
                  this.beginEnteringBuilding(
                    a,
                    {
                      cubeId: a.activeBreakSpot.cubeId,
                      themeId: a.activeBreakSpot.themeId,
                      doorstep: a.activeBreakSpot.doorstep,
                      faceTarget: a.activeBreakSpot.faceTarget,
                    },
                    'ON_BREAK',
                    this.leisureStaySeconds(a)
                  );
                } else {
                  a.state = 'ON_BREAK';
                  a.stateTimer = this.leisureStaySeconds(a);
                  this.facePoint(a, a.activeFaceTarget, dt);
                }
              } else if (a.state === 'TO_PRAYER') {
                // V5 Prompt 2 Element 2: Arrived at mosque doorstep -> step into mosque door
                // V3.2682: enter only while the exact
                // booked slot still stands — the sync
                // guard may not have run since his slot
                // was demolished, and the other slot's
                // mosque is not entered through his
                // door. No match: turn back here; the
                // prayer sync re-dispatches him to a
                // standing mosque of the session.
                const booked = a.prayerMosqueSpot;
                const standing =
                  booked !== null &&
                  (this.mosqueSpots.get(booked.cubeId) ?? []).some(
                    (s) =>
                      booked.slot === undefined ||
                      s.slot === booked.slot
                  );
                if (!standing) {
                  a.prayerMosqueSpot = null;
                  a.prayerReturnTarget = null;
                  a.state = 'WAITING';
                  a.stateTimer = 0;
                  this.assignNextRoutine(a);
                } else {
                  a.state = 'ENTERING_MOSQUE';
                  a.enterDoorTimer = ENTER_DOOR_DURATION;
                  a.enterStartX = a.x;
                  a.enterStartZ = a.z;
                }
              } else if (a.state === 'RETURNING_FROM_PRAYER') {
                const returnTarget = a.prayerReturnTarget;
                a.prayerMosqueSpot = null;
                a.prayerReturnTarget = null;
                if (returnTarget === 'work') {
                  if (a.workSpot && INDOOR_SERVICE_THEMES.has(a.workSpot.themeId)) {
                    this.beginEnteringBuilding(
                      a,
                      {
                        cubeId: a.workSpot.cubeId,
                        themeId: a.workSpot.themeId,
                        slot: a.workSpot.slot,
                        doorstep: a.workSpot.doorstep,
                        faceTarget: a.workSpot.faceTarget,
                      },
                      'WORKING',
                      5.2 + visualRandom() * 3.5
                    );
                  } else {
                    a.state = 'WORKING';
                    a.stateTimer = 5.2 + visualRandom() * 3.5;
                    a.workSpotSwitchTimer = 2.4 + visualRandom() * 1.2;
                    this.facePoint(a, a.activeFaceTarget, dt);
                  }
                } else if (returnTarget === 'break') {
                  if (
                    a.activeBreakSpot &&
                    INDOOR_SERVICE_THEMES.has(a.activeBreakSpot.themeId)
                  ) {
                    this.beginEnteringBuilding(
                      a,
                      {
                        cubeId: a.activeBreakSpot.cubeId,
                        themeId: a.activeBreakSpot.themeId,
                        doorstep: a.activeBreakSpot.doorstep,
                        faceTarget: a.activeBreakSpot.faceTarget,
                      },
                      'ON_BREAK',
                      this.leisureStaySeconds(a)
                    );
                  } else {
                    a.state = 'ON_BREAK';
                    a.stateTimer = this.leisureStaySeconds(a);
                    this.facePoint(a, a.activeFaceTarget, dt);
                  }
                } else if (returnTarget === 'school') {
                  a.playKind = 'school';
                  // V3.2680: enter HIS school, matched
                  // by the booked faceTarget — picking
                  // by id modulo entered another school
                  // from this doorstep when the list
                  // shifted mid-walk (demolish/build),
                  // teleporting him hidden to its door.
                  // No match: his school is gone (the
                  // sync guard may not have run yet) —
                  // re-routine at once, never dwell
                  // PLAYING on the empty plot.
                  const s = this.schoolSpots.find(
                    (sp) =>
                      a.activeFaceTarget !== null &&
                      sp.faceTarget.x === a.activeFaceTarget.x &&
                      sp.faceTarget.z === a.activeFaceTarget.z
                  );
                  if (s) {
                    this.beginEnteringBuilding(
                      a,
                      {
                        cubeId: s.cubeId,
                        themeId: 'school',
                        doorstep: s.doorstep,
                        faceTarget: s.faceTarget,
                      },
                      'PLAYING',
                      3.0 + visualRandom() * 2.0
                    );
                  } else {
                    a.playKind = 'house';
                    a.state = 'WAITING';
                    a.stateTimer = 0;
                    this.assignNextRoutine(a);
                  }
                } else {
                  a.state = 'ENTERING_HOME';
                  a.enterDoorTimer = ENTER_DOOR_DURATION;
                  a.enterStartX = a.x;
                  a.enterStartZ = a.z;
                }
              } else if (a.state === 'TO_HOME') {
                // Element 3.1: Arrived at house doorstep -> 200ms step-forward shrink -> invisible inside
                a.state = 'ENTERING_HOME';
                a.enterDoorTimer = ENTER_DOOR_DURATION;
                a.enterStartX = a.x;
                a.enterStartZ = a.z;
              } else if (a.state === 'PLAYING') {
                if (a.playKind === 'school') {
                  // V3.2680: enter HIS school, matched
                  // by the booked faceTarget (see the
                  // prayer-return arrival above); no
                  // match re-routines at once instead
                  // of entering another school from
                  // this doorstep or dwelling on the
                  // empty plot.
                  const s = this.schoolSpots.find(
                    (sp) =>
                      a.activeFaceTarget !== null &&
                      sp.faceTarget.x === a.activeFaceTarget.x &&
                      sp.faceTarget.z === a.activeFaceTarget.z
                  );
                  if (s) {
                    this.beginEnteringBuilding(
                      a,
                      {
                        cubeId: s.cubeId,
                        themeId: 'school',
                        doorstep: s.doorstep,
                        faceTarget: s.faceTarget,
                      },
                      'PLAYING',
                      4.0 + visualRandom() * 2.5
                    );
                  } else {
                    a.playKind = 'house';
                    a.state = 'WAITING';
                    a.stateTimer = 0;
                    this.assignNextRoutine(a);
                  }
                } else if (
                  // Mega-audit Tier 1 (V4): a child who joined his
                  // parents at an indoor venue goes IN with them —
                  // children do not wait outside service buildings.
                  a.playKind === 'venue' &&
                  a.activeBreakSpot &&
                  INDOOR_SERVICE_THEMES.has(a.activeBreakSpot.themeId)
                ) {
                  this.beginEnteringBuilding(
                    a,
                    {
                      cubeId: a.activeBreakSpot.cubeId,
                      themeId: a.activeBreakSpot.themeId,
                      doorstep: a.activeBreakSpot.doorstep,
                      faceTarget: a.activeBreakSpot.faceTarget,
                    },
                    'PLAYING',
                    this.leisureStaySeconds(a)
                  );
                } else {
                  a.stateTimer = this.playStaySeconds(a);
                  this.facePoint(a, a.activeFaceTarget, dt);
                }
              } else if (a.state === 'PATROL') {
                a.stateTimer = 1.4 + visualRandom() * 1.5;
                if (a.patrolAtPalace) {
                  this.facePoint(a, this.palaceSpot.faceTarget, dt);
                }
              } else if (a.state === 'TO_CLINIC') {
                // Mega-audit Tier 1 (V1): arrived at the clinic door ->
                // step inside for a treatment session (shared door
                // entry; he is invisible inside like any patient).
                // V3.2681: enter only HIS booked clinic
                // slot, still standing in clinicSpots.
                // The old fallback entered the first
                // clinic on the list from wherever he
                // stood, and a booked slot demolished
                // between syncs entered through its
                // dead door; no match turns back like
                // the sync guard (WAITING first, or
                // illness early-returns on the trip).
                const booked = a.clinicSpot;
                const spot = booked
                  ? this.clinicSpots.find(
                      (s) =>
                        s.cubeId === booked.cubeId &&
                        s.slot === booked.slot
                    ) ?? null
                  : null;
                if (spot) {
                  this.beginEnteringBuilding(
                    a,
                    spot,
                    'AT_CLINIC',
                    6 + visualRandom() * 4
                  );
                } else {
                  a.clinicSpot = null;
                  a.state = 'WAITING';
                  a.stateTimer = 0;
                  this.assignNextRoutine(a);
                }
              } else if (a.state === 'GATHERING') {
                // Mega-audit Tier 1 (V5): stand with the family at the
                // doorstep while the settlement moment plays out.
                a.stateTimer = 16 + visualRandom() * 6;
                this.facePoint(a, a.activeFaceTarget, dt);
              } else {
                this.assignNextRoutine(a);
              }
            }
          } else {
            // Mega-audit Tier 1 (V1/V2): illness and mood bend the walk
            // itself — a stage-2 patient hurries nowhere, a mourning
            // citizen drags, a celebrating one strides.
            //
            // Citizen-life round 2 (owner, 2026-12-05): the mannequin
            // fix. Movement is now EASED — speedBlend ramps up over
            // ~0.45s at the start of a trip and eases out over the
            // last ~1.25 units of the remaining path — and the walk
            // PHASE advances with the distance actually covered, so
            // feet, bob and swing all move at the body's true pace
            // (the old fixed-frequency phase slid feet whenever the
            // pace differed and swung at full amplitude from the
            // first frame). Torso leans slightly into the walk and
            // sways with the stride; amplitudes stay small and
            // believable (Stronghold restraint, no cartoon).
            // Motion2 stuck/loop detection: a walker with a real
            // remaining path who made <0.35u net progress in 4s is
            // jammed (yield deadlock / crowd pinch) — reroute to
            // the same destination on the opposite lane instead of
            // pushing into the same bodies forever.
            a.rerouteCooldown = Math.max(0, a.rerouteCooldown - dt);
            a.stuckTimer += dt;
            if (a.stuckTimer >= 2.5) {
              const net = Math.hypot(a.x - a.stuckAnchorX, a.z - a.stuckAnchorZ);
              const dest = a.waypoints[a.waypoints.length - 1];
              const destDist = dest ? Math.hypot(dest.x - a.x, dest.z - a.z) : 0;
              a.stuckTimer = 0;
              a.stuckAnchorX = a.x;
              a.stuckAnchorZ = a.z;
              // V3.86: a queue-held citizen is waiting by law, not
              // jammed; and a partial fallback route reroutes to
              // its ORIGINAL destination, never its bank waypoint.
              // V3.3026: arm just past the 0.6 arrival radius —
              // at 1.2 a worker held by the step law near his
              // destination could never reroute (statue en route).
              if (net < 0.35 && destDist > 0.65 && a.rerouteCooldown <= 0
                && dest && !this.bridgeQueueHold(a)) {
                const target = this.routeDestination(a);
                if (target) {
                  a.rerouteCooldown = 8;
                  a.laneOffset = a.laneOffset >= 0 ? -1.6 : 1.6;
                  a.yieldFactor = 1;
                  this.routeAgentTo(
                    a, target.dest, a.targetThemeId,
                    a.activeFaceTarget, target.destCubeId);
                  a.speedBlend = 0.6;
                }
              }
            }
            a.speedBlend = Math.min(1, a.speedBlend + dt / 0.32);
            let remaining = dist;
            for (let i = a.waypointIdx + 1; i < a.waypoints.length; i++) {
              remaining += Math.hypot(
                a.waypoints[i].x - a.waypoints[i - 1].x,
                a.waypoints[i].z - a.waypoints[i - 1].z
              );
            }
            const easeOut = 0.55 + 0.45 * Math.min(1, Math.max(0, (remaining - 0.35) / 0.9));
            const moveFactor = a.speedBlend * easeOut;
            const step = Math.min(dist, a.speed * a.paceFactor * moveFactor * a.yieldFactor * dt);
            // Vision steering (owner: 3-cube vision field): sense
            // bodies ahead inside 30u and bend EARLY, distance-
            // scaled (computeVisionSteer) — a crowd 20u ahead
            // earns a gentle lane choice now, not a swerve at 5u.
            // The bent step is proven lawful (never into a field/
            // building/water) or the straight step stands.
            let moveX = dx / dist;
            let moveZ = dz / dist;
            {
              const steer = computeVisionSteer(
                a.x, a.z, moveX, moveZ, this.visionBodies, a.id,
                a.laneOffset >= 0 ? 1 : -1
              );
              if (Math.abs(steer.steer) > 0.02) {
                const nx = a.x + steer.x * step;
                const nz = a.z + steer.z * step;
                if (
                  !this.pointInFootprintNear(nx, nz, this.ownFieldCubeId(a)) &&
                  !this.pointInFootprintNear(
                    (a.x + nx) / 2, (a.z + nz) / 2, this.ownFieldCubeId(a)
                  ) &&
                  !this.overWater(nx, nz)
                ) {
                  moveX = steer.x;
                  moveZ = steer.z;
                }
              }
            }
            // Step law: a walking step may not land inside a
            // footprint (field included, own working field
            // excepted) or water — vision bends and lane offsets
            // can aim the logical line at a corner the validated
            // route never touched. Slide around the corner; if
            // no slide is lawful the straight step stands (a
            // brief corner brush beats a frozen walker — the
            // stuck reroute above is the recovery, not a hold).
            let effStep = step;
            {
              const ownField = this.ownFieldCubeId(a);
              const inSeaCellAt = (px: number, pz: number) => {
                const cell = worldToCell(px, pz);
                const cube = cell && this.streetGrid
                  ? this.streetGrid.cubes[cell.id] : undefined;
                return !!cube && (cube.themeId === 'sea'
                  || cube.secondThemeId === 'sea');
              };
              // V3.86 escape: already inside the water margin on
              // land (just exited a removed deck), a step that
              // stays on land cells is lawful even while still in
              // the margin — otherwise every endpoint is refused
              // and the citizen freezes on the bank forever.
              const waterOk = (px: number, pz: number) =>
                !this.overWater(px, pz)
                || (this.overWater(a.x, a.z) && !inSeaCellAt(px, pz));
              const lawfulStep = (mx: number, mz: number) => {
                const nx = a.x + mx * step;
                const nz = a.z + mz * step;
                return (
                  !this.pointInFootprintNear(nx, nz, ownField) &&
                  !this.pointInFootprintNear(nx + a.sepX, nz + a.sepZ, ownField) &&
                  waterOk(nx, nz) &&
                  waterOk(nx + a.sepX, nz + a.sepZ)
                );
              };
              if (!lawfulStep(moveX, moveZ)) {
                let slid = false;
                for (const ang of [0.45, -0.45, 0.9, -0.9, 1.35, -1.35]) {
                  const cos = Math.cos(ang);
                  const sin = Math.sin(ang);
                  const mx = moveX * cos - moveZ * sin;
                  const mz = moveX * sin + moveZ * cos;
                  if (lawfulStep(mx, mz)) {
                    moveX = mx;
                    moveZ = mz;
                    slid = true;
                    break;
                  }
                }
                // V1.2: no lawful slide = hold, never step into a
                // building/field (own working field exempt). Escape
                // stays lawful if already inside.
                if (!slid && !this.pointInFootprintNear(a.x, a.z, ownField)) {
                  effStep = 0;
                }
              }
            }
            if (effStep > 0 && this.bridgeQueueHold(a)) effStep = 0;
            a.x += moveX * effStep;
            a.z += moveZ * effStep;
            a.walkPhase += effStep * gaitPhasePerUnit(a.role) * a.gaitStride;
            // V3.1245: gait intensity ramps with pace (no 0->full
            // snap) and the body turns at a human rate toward the
            // ACTUAL steered/slid movement heading — facing the
            // distant target while steering read as sideways slide.
            a.gaitBlend = gaitBlendStep(a.gaitBlend, moveFactor, dt);
            const runF = runFactorForSpeed(dt > 0 ? effStep / dt : 0);
            a.bodyPivot.rotation.x =
              (a.role === 'elder' ? 0.14 : 0) + a.stoop +
              (0.055 + 0.13 * runF) * a.gaitBlend;
            a.bodyPivot.rotation.z =
              Math.sin(a.walkPhase) * 0.05 * a.gaitAmp * a.gaitBlend;

            const groundY = this.getLandHeight(a.x, a.z);
            const bob = this.walkBob(a.bodyPivot,
              Math.abs(Math.sin(a.walkPhase)) *
              gaitBobAmp(a.role) *
              a.gaitBob *
              (1 + 0.9 * runF) *
              a.gaitBlend);
            a.group.position.set(a.x, groundY, a.z);
            a.bodyPivot.position.y = bob; // V3.2515 shadow stays grounded
            if (effStep > 0) {
              a.group.rotation.y = turnToward(a.group.rotation.y, Math.atan2(moveX, moveZ), dt);
            }
            this.swingLimbs(
              a.limbs,
              a.role,
              a.walkPhase,
              0.55 + 0.4 * runF,
              0.38 + 0.32 * runF,
              a.gaitAmp * a.gaitBlend
            );
          }
        }
      }

      // Mega-audit Tier 1 (V1/V2): keep the floating status marker
      // (illness / mood jewel) in step with the agent's truth.
      this.syncStatusMarker(a);

      if (this.selectedAgentId !== null && a.id === this.selectedAgentId) {
        selectedFound = true;
        const groundY = this.getLandHeight(a.x, a.z);
        this.selectedRingMesh.position.set(a.x, groundY + 0.12, a.z);
        // Hide selection ring while citizen is visibly indoors (card remains open with "في بيته يستريح")
        this.selectedRingMesh.visible = a.group.visible;
      }
    }

    // Mega-audit Tier 1 (V7): the advisor stands in the palace
    // courtyard; he never walks a routine. V3.2631: the
    // procedural body takes the same outdoor rest pose the
    // GLB rig already takes as WAITING (breathing arms,
    // weight-shifting legs, torso and bob at cadence 1.6) —
    // before the model loads, or if it fails, a torso-only
    // sway left every limb frozen at its built rotation.
    if (this.advisorAgent) {
      const adv = this.advisorAgent;
      adv.workPhase += dt * 1.6;
      const advisorPose = actionPose('rest', adv.workPhase);
      adv.limbs.armL.rotation.x = advisorPose.armL;
      adv.limbs.armR.rotation.x = advisorPose.armR;
      adv.limbs.legL.rotation.x = advisorPose.legL;
      adv.limbs.legR.rotation.x = advisorPose.legR;
      adv.bodyPivot.rotation.x = advisorPose.bodyX;
      adv.bodyPivot.rotation.z = advisorPose.bodyZ;
      adv.bodyPivot.position.y = advisorPose.bob;
    }

    // Citizen-life round 2 (owner, 2026-12-05): «الشخصيات بيدخلوا في
    // بعض يخبطوا» — local separation, after every body has moved.
    this.applySeparation(dt);

    // V3.2521: rigs after separation, speed from the
    // RENDERED position — a standing body pushed
    // sideways walks his clip instead of idling-slide.
    this.updateModelRigs(dt);

    // Element 3.2 + genesis-camp fix: Update Arrival Camp residents —
    // campfire idle, small visible routines (shift spots, stroll to
    // the palace courtyard / a free street centre and back), and the
    // walk via street A* to a granted house.
    const finishedCampIds: number[] = [];
    for (const [citId, c] of this.campAgents.entries()) {
      c.bodyPivot.position.y = 0; // V3.2515 walk writes overwrite
      if (c.mode === 'CAMPING') {
        // V3.2630: camp dwell is resting outdoors — the
        // same rest pose a town dweller takes (limbs,
        // torso, bob at cadence 1.6), never limbs frozen
        // mid-stride under a sway-only torso. The rig
        // reads this dwell as WAITING (rest overlay).
        c.walkPhase += dt * 1.6;
        const campPose = actionPose('rest', c.walkPhase + c.agentId);
        c.limbs.armL.rotation.x = campPose.armL;
        c.limbs.armR.rotation.x = campPose.armR;
        c.limbs.legL.rotation.x = campPose.legL;
        c.limbs.legR.rotation.x = campPose.legR;
        c.bodyPivot.rotation.x = campPose.bodyX;
        c.bodyPivot.rotation.z = campPose.bodyZ;
        c.bodyPivot.position.y = campPose.bob;
        // V3.2644: settle toward the fire / town facing at
        // the bounded human turn rate. Arrival used to snap
        // rotation.y in one frame (up to 180 degrees), and
        // CAMPING never turned afterward.
        const campFaceDx = c.faceTarget.x - c.x;
        const campFaceDz = c.faceTarget.z - c.z;
        if (campFaceDx * campFaceDx + campFaceDz * campFaceDz > 0.0001) {
          c.group.rotation.y = turnToward(
            c.group.rotation.y,
            Math.atan2(campFaceDx, campFaceDz), dt);
        }
        c.dwellTimer -= dt;
        if (c.dwellTimer <= 0) {
          if (c.awayFromCamp) {
            this.startCampReturn(c);
          } else if (visualRandom() < 0.45) {
            this.startCampStroll(c);
          } else {
            this.startCampSpotShift(c);
          }
        }
      } else if (c.mode === 'STROLLING') {
        if (this.stepCampWalk(c, dt)) {
          // Arrived at a stroll destination: dwell there a while,
          // facing the town (or the fire when back at camp); the
          // dwell expiry walks him on — home if he is away.
          c.mode = 'CAMPING';
          c.dwellTimer = campDwellSeconds(visualRandom());
          // Facing settles in CAMPING via turnToward above;
          // no instant rotation snap on arrival.
        }
      } else if (c.mode === 'WALKING_TO_HOUSE') {
        if (this.stepCampWalk(c, dt)) {
          c.mode = 'ENTERING_NEW_HOUSE';
          c.enterDoorTimer = ENTER_DOOR_DURATION;
          c.enterStartX = c.x;
          c.enterStartZ = c.z;
        }
      } else if (c.mode === 'ENTERING_NEW_HOUSE') {
        c.enterDoorTimer -= dt;
        const progress = THREE.MathUtils.clamp(
          1 - c.enterDoorTimer / ENTER_DOOR_DURATION,
          0,
          1
        );
        const fx = c.faceTarget.x - c.enterStartX;
        const fz = c.faceTarget.z - c.enterStartZ;
        const flen = Math.hypot(fx, fz) || 1;
        const stepIn = 0.55 * progress;
        const curX = c.enterStartX + (fx / flen) * stepIn;
        const curZ = c.enterStartZ + (fz / flen) * stepIn;
        const gy = this.getLandHeight(c.enterStartX, c.enterStartZ);
        c.group.position.set(curX, gy, curZ);
        // V3.2647: same door-entry turn law as town citizens.
        c.group.rotation.y = turnToward(
          c.group.rotation.y, Math.atan2(fx, fz), dt);
        // V8: entering his new HOUSE — tall door, slight duck only.
        c.group.scale.setScalar(Math.max(0.85, 1 - progress * 0.15));
        if (c.enterDoorTimer <= 0) {
          finishedCampIds.push(citId);
        }
      }

      if (this.selectedAgentId !== null && c.agentId === this.selectedAgentId) {
        selectedFound = true;
        const gy = this.getLandHeight(c.x, c.z);
        this.selectedRingMesh.position.set(c.x, gy + 0.12, c.z);
        this.selectedRingMesh.visible = c.group.visible;
      }
    }

    for (let i = 0; i < finishedCampIds.length; i++) {
      const citId = finishedCampIds[i];
      const c = this.campAgents.get(citId);
      if (c) {
        this.removeAgentGroup(c.group);
        this.campAgents.delete(citId);
      }
    }

    // Advance off-screen reachable prayer attendees (only active when kingdom pop > visible agent cap)
    if (this.offscreenPrayerTimers.size > 0) {
      const doneOffscreen: Array<{ sessionId: number; citizenId: number }> = [];
      for (const [citId, entry] of this.offscreenPrayerTimers.entries()) {
        if (!this.mosqueSpots.get(entry.mosqueCubeId)
          ?.some((s) => s.slot === entry.mosqueSlot)) {
          this.offscreenPrayerTimers.delete(citId);
          continue;
        }
        entry.remaining -= dt;
        if (entry.remaining <= 0) {
          doneOffscreen.push({ sessionId: entry.sessionId, citizenId: citId });
          this.offscreenPrayerTimers.delete(citId);
        }
      }
      for (let i = 0; i < doneOffscreen.length; i++) {
        this.onPrayerCompleted?.(
          doneOffscreen[i].sessionId,
          doneOffscreen[i].citizenId
        );
      }
    }

    if (this.selectedAgentId !== null && !selectedFound) {
      this.selectedAgentId = null;
      this.selectedRingMesh.visible = false;
    }
  }

  public dispose(): void {
    for (const a of this.agents) {
      this.removeAgentGroup(a.group);
    }
    this.agents.length = 0;
    if (this.advisorAgent) {
      this.removeAgentGroup(this.advisorAgent.group);
      this.advisorAgent = null;
    }
    for (const c of this.campAgents.values()) {
      this.removeAgentGroup(c.group);
    }
    this.campAgents.clear();
    this.modelBodies.clear();
    this.group.remove(this.selectedRingMesh);
    this.sharedGeos.forEach((g) => g.dispose());
    this.sharedMats.forEach((m) => m.dispose());
    this.wardrobeMats.forEach((m) => m.dispose());
    this.wardrobeMats.clear();
  }
}
