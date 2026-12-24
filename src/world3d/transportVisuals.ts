import * as THREE from 'three';
import { THEMES } from '../game/constants';
import type { Citizen, Cube, TransportJob } from '../game/types';
import { bridgeCells, type Bridge } from '../game/bridges';
import { citizenAppearance } from '../game/kingdomShape';
import { workingCitizenIds } from '../game/workerCounts';
import { CITIZEN_HAIR_COLORS, ELDER_HAIR_COLOR } from '../game/citizenLook';
import { cubeFieldTheme, getBuildingAnchors } from './anchors';
import {
  BRIDGE_DECK_CAPACITY, bridgeDeckAtPoint, buildStreetGrid,
  computeStreetPath, isPointOnBridgeDeck, type StreetGrid,
} from './streetPathing';
import { cellToWorldCenter, getTerrainHeightAt } from './worldMath';
import { turnToward, gaitBlendStep } from './gaitMotion';

/**
 * V5 Prompt 7 (E3 visual): goods in transit are VISIBLE in the world.
 * Every active transport job renders as a carried sack walking the exact
 * street route the chain engine computed for it (transit-legal cells
 * only — never across water, never through a building), progressing with
 * the chain tick so the sack arrives when the stock does. No teleporting
 * visuals for a simulation that does not teleport.
 */

const RESOURCE_COLORS: Record<TransportJob['resource'], number> = {
  seeds: 0x8a6d2f, // seed sack, darker than grain
  wheat: 0xd9a441, // golden grain sack
  flour: 0xf2ead8, // pale flour sack
  bread: 0xb06a32, // baked-bread crate
  cotton: 0xf7f3e8, // white cotton bale
  // Chain-plan element 4 (flax): the blue-flowered fiber rides in a
  // blue bale — the same flax blue as the field (0x6a86dc), distinct
  // from white cotton and the dyed-cloth bolt.
  flax: 0x6a86dc, // blue flax bale
  cloth: 0x7d9bb3, // dyed cloth bolt
  clothes: 0x9e4c5b, // folded garments crate
  // Chain-plan element 5 (leather → shoes): the raw hide rides as a
  // pale-tan hide roll, the tanned leather as a brown hide stack, the
  // shoes as a dark-brown shoe crate — each distinct on the road.
  hide: 0xc9a06a, // pale raw-hide roll
  leather: 0x8b5a2b, // tanned leather stack
  shoes: 0x5a3a22, // dark shoe crate
  // Chain-plan element 6 (iron/tools): forged tools ride as a steel-grey
  // tool crate — metal, distinct from every bale and food crate.
  tools: 0x8a8f98, // steel tool crate
  meal: 0xb06a32, // never transported (venue-local) — completeness only
  drink: 0x7d9bb3, // never transported (venue-local) — completeness only
  // Chain-plan element 7 (B23): the restock legs carry raw food from the
  // central warehouse to the shelves — each food its own crate colour.
  fish: 0x4a7d9b, // blue-grey fish crate
  crops: 0x5e9e4a, // green vegetable crate
  fruit: 0xd97b2f, // orange fruit crate
  dates: 0x7a3b1e, // dark date crate
  honey: 0xe0a81c, // golden honey jars
  tea: 0x3f6b35, // tea leaf sacks
  wool: 0xe8e0cc, // pale wool bales
  brick: 0xa84f32, // fired bricks
  glass: 0x9fd4d8, // glass panes
  coal: 0x2b2b2b, // coal lumps
  steel: 0xb8c4cc, // steel ingots
  rubber: 0x3a3a3a,
  gears: 0xc9a227,
  lamb: 0xc25e6e, // rose lamb crate
  beef: 0x8e3b46, // deep-red beef crate
  oil: 0x1a1a2e, // V3.200 dark oil/gas barrel on the restock leg
  jewelry: 0xffd700, // V3.200 gold jewelry case to the shop shelf
};

/** V3.2666: a route rebuild reprojects the carrier to bestF
 * on the NEW line; the return/hold anchor must follow him
 * there. Blocked simply re-anchors the hold. Returning also
 * re-founds a local return clock at the reprojection tick:
 * anchor=bestF alone would target bestF*(1-raw) < bestF, an
 * unjustified extra retreat (team audit correction). Other
 * phases keep their law untouched. */
export function returnReprojection(
  phase: TransportJob['phase'], bestF: number, nowTick: number,
): { anchor: number; clockDepartTick: number | null } | null {
  if (phase === 'return_blocked') {
    return { anchor: bestF, clockDepartTick: null };
  }
  if (phase === 'returning') {
    return { anchor: bestF, clockDepartTick: nowTick };
  }
  return null;
}

/** V3.2666: returning target. With a local clock (set by a
 * route rebuild) it starts at the anchor on the clock tick
 * and decays to 0 at the ORIGINAL arriveTick, however often
 * sync() recopies depart/arrive from the job; without one
 * the V3.2660 anchor*(1-raw) law stands. */
export function returningTargetFraction(
  anchor: number, departTick: number, arriveTick: number,
  nowTick: number, clockDepartTick: number | null,
): number {
  const from = clockDepartTick ?? departTick;
  const span = Math.max(1, arriveTick - from);
  const raw = Math.min(1, Math.max(0, (nowTick - from) / span));
  return anchor * (1 - raw);
}

interface ActiveVisual {
  jobId: number;
  /** V3.88: the real citizen this body IS (carrierCitizenId). */
  carrierCitizenId: number;
  group: THREE.Group;
  points: THREE.Vector3[];
  totalLength: number;
  departTick: number;
  arriveTick: number;
  phase?: TransportJob['phase'];
  sack: THREE.Object3D;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  /** V3.2658: shoulder pivots — the carrier had no arms. */
  armL: THREE.Group;
  armR: THREE.Group;
  /** V3.2658: 0 empty-handed .. 1 right arm cradling sack. */
  carryBlend: number;
  /** V3.2659: 0.66*(heightScale-1) — feet on the surface
   * for every stature, not only scale 1. */
  footLift: number;
  /** V3.2659: sea cells the route was built under, so the
   * ground under his exact position can be re-sampled. */
  seaCoords: Array<{ x: number; z: number }>;
  /** Layout fingerprint the points were built under. */
  routeSig: string;
  /** Sealed route: body holds position, never walks the old line. */
  held: boolean;
  displayFraction: number;
  /** V3.2660: display fraction where 'returning'/'return_blocked'
   * caught him — the return/hold target anchors there, so a
   * carrier cancelled at the source or mid-road never first
   * walks to the shop, and a blocked carrier holds his load
   * where he stands instead of walking home then out again. */
  phaseAnchorFraction: number;
  /** V3.2666: local return clock founded at a route-rebuild
   * reprojection; null = the job's own depart/arrive govern.
   * Cleared on every phase change. */
  returnClockDepartTick: number | null;
  lastNowTick: number | null;
  /** V3.2656: gait intensity 0..1, ramped like a person's. */
  gaitBlend: number;
  // V3.86 bridge journey law: the route remembers which bridges it
  // was built with, where its deck span sits along the fraction,
  // and a display fraction that walks (never teleports) toward the
  // economy tick fraction — holding at the bank when the bridge is
  // removed before him or the deck is full, finishing across a
  // retiring deck when it is removed under his feet.
  bridgesSig: string;
  routeBridges: Bridge[];
  grid: StreetGrid;
  deckBridgeId: number | null;
  deckKind: Bridge['kind'] | null;
  deckEntryFraction: number;
  deckExitFraction: number;
  retiring: Bridge[];
}

export class TransportVisualsManager {
  public readonly group = new THREE.Group();
  private readonly visuals = new Map<number, ActiveVisual>();
  private readonly sackGeo = new THREE.SphereGeometry(0.34, 8, 6);
  private readonly crateGeo = new THREE.BoxGeometry(0.55, 0.4, 0.55);
  // V3.2658: shared carrier arm/hand geometry, like sackGeo.
  private readonly armGeo = new THREE.CapsuleGeometry(0.055, 0.3, 3, 6);
  private readonly handGeo = new THREE.SphereGeometry(0.055, 8, 6);
  private readonly materials = new Map<number, THREE.MeshStandardMaterial>();
  private lastTick = 0;
  private lastSyncAtMs = 0;
  /** V3.86: citizen bodies on a deck count toward its capacity. */
  private externalDeckOccupants: Array<{ x: number; z: number }> = [];

  /** V3.86: decks removed under a carrier, kept visible until he
   * finishes crossing. */
  retiringBridges(): Bridge[] {
    const byId = new Map<number, Bridge>();
    for (const v of this.visuals.values()) {
      for (const b of v.retiring) byId.set(b.id, b);
    }
    return [...byId.values()];
  }

  /** V3.86: carrier bodies currently on a deck (citizen queue law). */
  deckOccupantPoints(): Array<{ x: number; z: number }> {
    const pts: Array<{ x: number; z: number }> = [];
    for (const v of this.visuals.values()) {
      const pos = v.group.position;
      if (bridgeDeckAtPoint(v.grid, pos.x, pos.z)) {
        pts.push({ x: pos.x, z: pos.z });
      }
    }
    return pts;
  }

  private seaCoordsFor(cubes: Cube[], bridges: readonly Bridge[]) {
    const bridgeKeys = new Set(
      bridges.flatMap((b) => bridgeCells(b).map((c) => `${c.r},${c.c}`)));
    return cubes
      .filter((c) => (c.themeId === 'sea' || c.secondThemeId === 'sea')
        && !bridgeKeys.has(`${c.row},${c.col}`))
      .map((c) => cellToWorldCenter(c.row, c.col));
  }

  /** Deck span along the route fraction (entry/exit), sampled
   * per segment at ~0.5u so a carrier creation stays cheap. */
  private deckSpan(
    points: THREE.Vector3[], totalLength: number, grid: StreetGrid,
  ): Pick<ActiveVisual, 'deckBridgeId' | 'deckKind'
    | 'deckEntryFraction' | 'deckExitFraction'> {
    let entry = -1, exit = -1;
    let deckBridgeId: number | null = null;
    let deckKind: Bridge['kind'] | null = null;
    if (grid.bridges.length === 0 || totalLength <= 0) {
      return { deckBridgeId, deckKind, deckEntryFraction: entry, deckExitFraction: exit };
    }
    let travelled = 0;
    for (let i = 1; i < points.length; i++) {
      const seg = points[i].distanceTo(points[i - 1]);
      const steps = Math.max(1, Math.ceil(seg / 0.5));
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const x = points[i - 1].x + (points[i].x - points[i - 1].x) * t;
        const z = points[i - 1].z + (points[i].z - points[i - 1].z) * t;
        const deck = bridgeDeckAtPoint(grid, x, z);
        if (deck) {
          const f = (travelled + seg * t) / totalLength;
          if (entry < 0) { entry = f; deckBridgeId = deck.bridgeId; deckKind = deck.kind; }
          exit = f;
        }
      }
      travelled += seg;
    }
    return {
      deckBridgeId, deckKind,
      deckEntryFraction: entry, deckExitFraction: exit,
    };
  }

  private static targetFraction(
    phase: TransportJob['phase'], departTick: number,
    arriveTick: number, nowTick: number, anchor = 1,
    clockDepartTick: number | null = null,
  ): number {
    const span = Math.max(1, arriveTick - departTick);
    const raw = THREE.MathUtils.clamp((nowTick - departTick) / span, 0, 1);
    // V3.2660: 'returning' walks home from the anchor where
    // the cancel caught him (1 = destination, the fresh-spawn
    // default), 'return_blocked' holds at that anchor with
    // the load — never a fresh trip to the shop first.
    // V3.2666: after a route rebuild the local return clock
    // (returningTargetFraction) governs instead of raw.
    return phase === 'to_source' ? 1 - raw
      : phase === 'returning' ? returningTargetFraction(
          anchor, departTick, arriveTick, nowTick, clockDepartTick)
      : phase === 'return_blocked' ? anchor
      : phase === 'loading' ? 0
      : phase === 'unloading' ? 1
      : raw;
  }

  private materialFor(color: number): THREE.MeshStandardMaterial {
    let mat = this.materials.get(color);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
      this.materials.set(color, mat);
    }
    return mat;
  }

  private buildPoints(cubes: Cube[], job: TransportJob, bridges: readonly Bridge[] = []): { points: THREE.Vector3[]; grid: StreetGrid; seaCoords: Array<{ x: number; z: number }> } | null {
    const from = cubes.find((c) => c.id === job.fromCubeId);
    const to = cubes.find((c) => c.id === job.toCubeId);
    if (!from || !to) return null;
    const seaCoords = this.seaCoordsFor(cubes, bridges);
    // Farm law: the carried sack is walked by a person — the visual
    // route goes around cultivated land. It may EXIT the source
    // field (either slot) by the nearest edge — the harvest
    // leaving — and ends at the destination doorstep, never
    // crossing anyone's crops, its own included. (Chain travel
    // TIME is economy and is unchanged; only the walked line is
    // lawful — open case in the build record.)
    const fromCentre = cellToWorldCenter(from.row, from.col);
    const toCentre = cellToWorldCenter(to.row, to.col);
    const toAnchors = to.themeId
      ? getBuildingAnchors(to.themeId, THEMES[to.themeId].footprint, 0, toCentre, {
          cubes, seaCoords, row: to.row, col: to.col,
        })
      : null;
    const dest = toAnchors ? toAnchors.doorstep : toCentre;
    const grid = buildStreetGrid(cubes, seaCoords, bridges);
    const path = computeStreetPath(grid, fromCentre.x, fromCentre.z, dest, {
      destCubeId: to.id,
      destThemeId: to.themeId,
      destApproachOffset: toAnchors?.approachOffset,
      respectCorridors: true,
      respectFields: true,
      exitOnlyFieldCubeId:
        cubeFieldTheme(from) !== null ? from.id : undefined,
    });
    if (!path.reachable || path.waypoints.length === 0) return null;
    const pts = [fromCentre, ...path.waypoints];
    const points = pts.map((pt) => {
      // V3.86: on the deck the carrier's feet stand on the deck top
      // (y=0.42; group origin sits 0.66 above his feet).
      const y = isPointOnBridgeDeck(grid, pt.x, pt.z)
        ? 0.42 + 0.66
        : getTerrainHeightAt(pt.x, pt.z, seaCoords) + 0.66;
      return new THREE.Vector3(pt.x, y, pt.z);
    });
    return { points, grid, seaCoords };
  }

  /** V3.2659: group-origin height with feet ON the surface
   * at his exact position — deck top on a deck, terrain
   * else. His y used to be interpolated between sparse
   * route waypoints (and the land offset was 0.55, not the
   * 0.66 his legs measure), so feet sank under or floated
   * over every slope. Citizens sample groundY at their
   * exact x,z; now the carrier does too. */
  private groundOriginY(
    v: Pick<ActiveVisual, 'grid' | 'seaCoords'>, x: number, z: number,
  ): number {
    return isPointOnBridgeDeck(v.grid, x, z)
      ? 0.42 + 0.66
      : getTerrainHeightAt(x, z, v.seaCoords) + 0.66;
  }

  private static pathLength(points: THREE.Vector3[]): number {
    let total = 0;
    for (let i = 1; i < points.length; i++) total += points[i].distanceTo(points[i - 1]);
    return total;
  }

  private static pointAt(
    points: THREE.Vector3[],
    totalLength: number,
    fraction: number,
    out: THREE.Vector3
  ): void {
    if (points.length === 0) return;
    if (points.length === 1 || totalLength <= 0) {
      out.copy(points[0]);
      return;
    }
    let remaining = THREE.MathUtils.clamp(fraction, 0, 1) * totalLength;
    for (let i = 1; i < points.length; i++) {
      const seg = points[i].distanceTo(points[i - 1]);
      if (remaining <= seg) {
        const t = seg > 0 ? remaining / seg : 0;
        out.lerpVectors(points[i - 1], points[i], t);
        return;
      }
      remaining -= seg;
    }
    out.copy(points[points.length - 1]);
  }

  /** Layout fingerprint: bridge built/removed or road blocked/opened
   * changes it, forcing a route rebuild (mirrors chains.ts law). */
  private static routeSig(cubes: Cube[], bridges: readonly Bridge[]): string {
    let h = 2166136261;
    const mix = (s: string) => {
      for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
    };
    for (const c of [...cubes].sort((a, b) => a.id - b.id)) {
      mix(`${c.id}:${c.owner}:${c.themeId ?? ''}:${c.secondThemeId ?? ''};`);
    }
    for (const b of [...bridges].sort((a, b) => a.id - b.id)) {
      mix(`B${b.id}:${b.kind}:${b.row},${b.col}:${b.dir};`);
    }
    return (h >>> 0).toString(36);
  }


  sync(
    jobs: TransportJob[], cubes: Cube[], chainTick: number,
    bridges: readonly Bridge[] = [],
    // V3.88 identity: the living registry. A job whose carrier is
    // absent/null draws NOTHING — no substitute body, ever.
    citizens: readonly Citizen[] = [],
    totalMonths = 0,
    pharaonic = false,
    externalDeckOccupants: readonly { x: number; z: number }[] = [],
  ): void {
    this.lastTick = chainTick;
    this.lastSyncAtMs = performance.now();
    const citizenById = new Map(citizens.map((c) => [c.id, c]));
    // V3.650: carrier profession reads working seats only.
    const carrierWorking = workingCitizenIds(cubes, citizens, totalMonths);
    const routeSig = TransportVisualsManager.routeSig(cubes, bridges);
    this.externalDeckOccupants = [...externalDeckOccupants];
    const bridgesSig = JSON.stringify(bridges);
    const seen = new Set<number>();
    for (const job of jobs) {
      const citizen = job.carrierCitizenId !== null
        ? citizenById.get(job.carrierCitizenId) : undefined;
      if (!citizen) continue; // waiting leg: no fake body
      seen.add(job.id);
      let existing = this.visuals.get(job.id);
      if (existing && existing.carrierCitizenId !== citizen.id) {
        // Takeover by another real citizen: rebuild as HIM.
        this.group.remove(existing.group);
        this.visuals.delete(job.id);
        existing = undefined;
      }
      if (existing) {
        // V3.2660: a cancel catching him in 'loading' or
        // mid-'to_dest' anchors the return/hold where he
        // actually stands (see phaseAnchorFraction).
        if (job.phase !== existing.phase) {
          // V3.2666: a phase change ends any local return
          // clock; the new phase's own depart/arrive govern.
          existing.returnClockDepartTick = null;
          if (job.phase === 'returning'
            || job.phase === 'return_blocked') {
            existing.phaseAnchorFraction = existing.displayFraction;
          }
        }
        // V3.2666: arriveTick can drift under a local return
        // clock without a reprojection (economy freeze shifts
        // depart+arrive together; a rescale moves arrive
        // alone). An equal shift shifts the clock with it,
        // preserving raw; any other drift re-founds the clock
        // where he stands — never a target jump or reversal.
        if (existing.returnClockDepartTick !== null
          && existing.phase === 'returning'
          && job.phase === 'returning'
          && job.arriveTick !== existing.arriveTick) {
          const dArrive = job.arriveTick - existing.arriveTick;
          if (job.departTick - existing.departTick === dArrive) {
            existing.returnClockDepartTick += dArrive;
          } else {
            existing.phaseAnchorFraction = existing.displayFraction;
            existing.returnClockDepartTick = chainTick;
          }
        }
        existing.phase = job.phase;
        existing.departTick = job.departTick;
        existing.arriveTick = job.arriveTick;
        existing.sack.visible = job.phase !== 'to_source';
        if (existing.bridgesSig !== bridgesSig || existing.routeSig !== routeSig) {
          // V3.86: bridges changed under a moving carrier. On the
          // removed deck: finish across it (retiring, mesh kept).
          // Already past it: keep walking the lawful far segment.
          // Before it: rebuild the route; sealed sea = hold at
          // this bank, visible, never cross the ghost deck.
          const pos = existing.group.position;
          const removed = existing.routeBridges.filter(
            (b) => !bridges.some((n) => n.id === b.id));
          const underFeet = removed.filter(
            (b) => bridgeDeckAtPoint(existing.grid, pos.x, pos.z)?.bridgeId === b.id);
          const decreasing = job.phase === 'to_source'
            || job.phase === 'returning';
          const pastDeck = existing.deckEntryFraction >= 0 && (decreasing
            ? existing.displayFraction < existing.deckEntryFraction
            : existing.displayFraction > existing.deckExitFraction);
          if (underFeet.length > 0) {
            existing.retiring = underFeet;
            existing.held = false;
          } else if (pastDeck && removed.length > 0) {
            existing.retiring = [];
            existing.held = false;
          } else {
            const built = this.buildPoints(cubes, job, bridges);
            if (built) {
              const { points } = built;
              const totalLength = TransportVisualsManager.pathLength(points);
              // Remap to the nearest point of the new route: the
              // carrier walks on from where he stands, no teleport.
              const tmp = new THREE.Vector3();
              let bestF = 0, bestD = Infinity;
              for (let i = 0; i <= 100; i++) {
                TransportVisualsManager.pointAt(points, totalLength, i / 100, tmp);
                const d = Math.hypot(tmp.x - pos.x, tmp.z - pos.z);
                if (d < bestD) { bestD = d; bestF = i / 100; }
              }
              existing.points = points;
              existing.seaCoords = built.seaCoords;
              existing.totalLength = totalLength;
              existing.displayFraction = bestF;
              // V3.2666: the return/hold anchor follows him
              // onto the new line (see returnReprojection) —
              // a stale old-line anchor walked a blocked
              // carrier off his spot and could reverse a
              // returning one toward the shop.
              const reproj = returnReprojection(job.phase, bestF, chainTick);
              if (reproj) {
                existing.phaseAnchorFraction = reproj.anchor;
                existing.returnClockDepartTick = reproj.clockDepartTick;
              } else {
                existing.returnClockDepartTick = null;
              }
              existing.grid = built.grid;
              existing.routeBridges = [...bridges];
              Object.assign(existing,
                this.deckSpan(points, totalLength, existing.grid));
              existing.retiring = [];
              existing.held = false;
            } else {
              existing.held = true;
              existing.retiring = [];
            }
          }
          existing.bridgesSig = bridgesSig;
          existing.routeSig = routeSig;
        }
        continue;
      }
      const built = this.buildPoints(cubes, job, bridges);
      if (!built) continue;
      const { points, grid, seaCoords } = built;
      const group = new THREE.Group();
      const color = RESOURCE_COLORS[job.resource];
      const isCrate =
        job.resource === 'bread' || job.resource === 'cloth' || job.resource === 'clothes';
      const sack = new THREE.Mesh(
        isCrate ? this.crateGeo : this.sackGeo,
        this.materialFor(color)
      );
      if (!isCrate) sack.scale.set(1, 0.82, 1);
      sack.castShadow = true;
      sack.position.set(0.34, 0.18, 0);
      const sackGroup = new THREE.Group();
      sackGroup.add(sack);
      sackGroup.visible = job.phase !== 'to_source';
      group.add(sackGroup);
      // V3.78/V3.88: the carrier body IS the carrierCitizenId citizen
      // — his real robe/skin/accent/hair/beard/stature from the same
      // citizenAppearance the owner view and visits render. Empty-
      // handed to the warehouse, loaded on the way back.
      const appearance = citizenAppearance(citizen, totalMonths, pharaonic, carrierWorking);
      const skin = this.materialFor(appearance.skin);
      const cloth = this.materialFor(appearance.robe);
      const accent = this.materialFor(appearance.accent);
      const hairColor = appearance.role === 'elder'
        ? ELDER_HAIR_COLOR
        : CITIZEN_HAIR_COLORS[appearance.look?.hairIdx ?? 0];
      const hair = this.materialFor(hairColor);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 3, 8), cloth);
      body.position.y = 0.08; body.castShadow = true;
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.38), accent);
      sash.position.y = 0.02;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skin);
      head.position.y = 0.52; head.castShadow = true;
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.165, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
        hair);
      hairCap.position.y = 0.545;
      group.add(body, sash, head, hairCap);
      if ((appearance.look?.beard ?? 0) > 0) {
        const beard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.08), hair);
        beard.position.set(0, 0.42, 0.13);
        group.add(beard);
      }
      const legGeo = new THREE.CapsuleGeometry(0.07, 0.34, 3, 6);
      const legL = new THREE.Mesh(legGeo, cloth);
      legL.position.set(-0.1, -0.42, 0);
      const legR = new THREE.Mesh(legGeo, cloth);
      legR.position.set(0.1, -0.42, 0);
      group.add(legL, legR);
      // V3.2658: arms. The carrier had none — the sack floated
      // beside an armless capsule, held by nothing, and
      // empty-handed he walked with no arm swing. Shoulder
      // pivots swing opposite the same-side leg like a person;
      // the right arm cradles the sack whenever it is shown.
      const makeArm = (side: number) => {
        const pivot = new THREE.Group();
        pivot.position.set(0.2 * side, 0.36, 0);
        const arm = new THREE.Mesh(this.armGeo, cloth);
        arm.position.y = -0.2;
        const hand = new THREE.Mesh(this.handGeo, skin);
        hand.position.y = -0.42;
        pivot.add(arm, hand);
        pivot.rotation.z = 0.12 * side;
        group.add(pivot);
        return pivot;
      };
      const armL = makeArm(-1);
      const armR = makeArm(1);
      group.scale.set(
        appearance.look?.buildScale ?? 1,
        appearance.look?.heightScale ?? 1,
        appearance.look?.buildScale ?? 1);
      group.name = `carrier:${citizen.id}`;
      group.userData = {
        carrierCitizenId: citizen.id,
        carrierName: citizen.name,
        robeColor: appearance.robe,
        skinColor: appearance.skin,
        accentColor: appearance.accent,
      };
      // A second smaller sack when the load is a full batch — the load
      // shown matches the amount carried (1 sack < 4, 2 sacks = 4).
      if (job.amount >= 4) {
        const sack2 = new THREE.Mesh(this.sackGeo, this.materialFor(color));
        sack2.scale.set(0.8, 0.66, 0.8);
        sack2.position.set(0.42, 0.02, 0.18);
        sackGroup.add(sack2);
      }
      this.group.add(group);
      const totalLength = TransportVisualsManager.pathLength(points);
      const visual: ActiveVisual = {
        jobId: job.id,
        carrierCitizenId: citizen.id,
        group,
        points,
        totalLength,
        departTick: job.departTick,
        arriveTick: job.arriveTick,
        phase: job.phase,
        sack: sackGroup,
        legL, legR,
        armL, armR,
        // Spawned already loaded: start cradling, matching the
        // sack shown from the first frame.
        carryBlend: job.phase !== 'to_source' ? 1 : 0,
        footLift: 0.66 * ((appearance.look?.heightScale ?? 1) - 1),
        seaCoords,
        routeSig,
        bridgesSig,
        routeBridges: [...bridges],
        grid,
        ...this.deckSpan(points, totalLength, grid),
        displayFraction: TransportVisualsManager.targetFraction(
          job.phase, job.departTick, job.arriveTick, chainTick,
          job.phase === 'return_blocked' ? 0 : 1),
        // V3.2660 fresh-spawn anchors keep the old law: a
        // returning carrier spawns from the destination side,
        // a blocked one at the source he waits beside.
        phaseAnchorFraction: job.phase === 'return_blocked' ? 0 : 1,
        returnClockDepartTick: null,
        lastNowTick: null,
        // V3.2662: first seen mid-leg he is already at
        // full travel speed, so his legs already walk —
        // like carryBlend above. A leg spawning exactly
        // at its start ramps up from rest, and the
        // stationary phases spawn still.
        // The phase test mirrors update()'s walking
        // predicate, so legacy phase-less loaded legs
        // (which update treats as walking) spawn walking
        // too; chainTick < arriveTick keeps a forged /
        // stale save standing at the target still.
        gaitBlend: job.phase !== 'loading'
          && job.phase !== 'unloading'
          && job.phase !== 'return_blocked'
          && chainTick > job.departTick
          && chainTick < job.arriveTick ? 1 : 0,
        held: false,
        retiring: [],
      };
      const start = new THREE.Vector3();
      TransportVisualsManager.pointAt(
        points, totalLength, visual.displayFraction, start);
      start.y = this.groundOriginY(visual, start.x, start.z)
        + visual.footLift;
      group.position.copy(start);
      // V3.2661: spawn facing the travel direction. The
      // group default rotation.y=0 faces south whatever
      // the route, so an east/west carrier crab-walked
      // and a northbound one walked backwards until the
      // bounded walking turn caught up, and a carrier
      // spawned loading/unloading/blocked kept the
      // arbitrary south facing for the whole phase (those
      // phases never turn). Face along the route in the
      // phase's travel direction: decreasing fraction for
      // to_source/returning, increasing else (loading
      // faces the road ahead, unloading the doorstep).
      const eps = totalLength > 0
        ? Math.min(0.05, 0.5 / totalLength) : 0;
      const ahead = new THREE.Vector3();
      const behind = new THREE.Vector3();
      TransportVisualsManager.pointAt(points, totalLength,
        visual.displayFraction + eps, ahead);
      TransportVisualsManager.pointAt(points, totalLength,
        visual.displayFraction - eps, behind);
      const dirSign = job.phase === 'to_source'
        || job.phase === 'returning' ? -1 : 1;
      const hdx = (ahead.x - behind.x) * dirSign;
      const hdz = (ahead.z - behind.z) * dirSign;
      const spawnHeading = Math.hypot(hdx, hdz) > 1e-6
        ? Math.atan2(hdx, hdz) : 0;
      group.rotation.y = spawnHeading;
      this.visuals.set(job.id, visual);
    }
    for (const [id, visual] of this.visuals) {
      if (seen.has(id)) continue;
      this.group.remove(visual.group);
      this.visuals.delete(id);
    }
  }

  update(): void {
    if (this.visuals.size === 0) return;
    // Smooth interpolation between 1-second chain ticks.
    const elapsedTicks = (performance.now() - this.lastSyncAtMs) / 1000;
    const nowTick = this.lastTick + elapsedTicks;
    const tmp = new THREE.Vector3();
    for (const visual of this.visuals.values()) {
      const span = Math.max(1, visual.arriveTick - visual.departTick);
      const target = TransportVisualsManager.targetFraction(
        visual.phase, visual.departTick, visual.arriveTick, nowTick,
        visual.phaseAnchorFraction, visual.returnClockDepartTick);
      // V3.86: the display fraction WALKS toward the economy
      // fraction at walking pace (catching up at most 2.5x after a
      // hold) — a bridge removal/restore or a tick jump can never
      // teleport the carrier.
      const prevFraction = visual.displayFraction;
      const frameDt = visual.lastNowTick === null
        ? 0 : Math.max(0, nowTick - visual.lastNowTick);
      let moved = false;
      if (visual.lastNowTick === null) {
        visual.displayFraction = target;
        moved = true;
      } else if (!visual.held) {
        const dtTicks = Math.max(0, nowTick - visual.lastNowTick);
        let maxDelta = dtTicks / span;
        if (Math.abs(target - visual.displayFraction) > maxDelta * 2) {
          maxDelta *= 2.5;
        }
        const delta = THREE.MathUtils.clamp(
          target - visual.displayFraction, -maxDelta, maxDelta);
        visual.displayFraction += delta;
        moved = Math.abs(delta) > 1e-6;
      }
      visual.lastNowTick = nowTick;
      // V3.86 narrow-deck queue: before the deck, a full deck
      // (citizens + other carriers) holds him at the bank.
      if (!visual.held && visual.deckBridgeId !== null && visual.deckKind) {
        const pos = visual.group.position;
        const onDeck = bridgeDeckAtPoint(visual.grid, pos.x, pos.z)
          ?.bridgeId === visual.deckBridgeId;
        if (!onDeck) {
          let occupants = 0;
          for (const pt of this.externalDeckOccupants) {
            if (bridgeDeckAtPoint(visual.grid, pt.x, pt.z)?.bridgeId
              === visual.deckBridgeId) occupants++;
          }
          for (const other of this.visuals.values()) {
            if (other === visual) continue;
            const op = other.group.position;
            if (bridgeDeckAtPoint(other.grid, op.x, op.z)?.bridgeId
              === visual.deckBridgeId) occupants++;
          }
          if (occupants >= BRIDGE_DECK_CAPACITY[visual.deckKind]) {
            const decreasing = visual.phase === 'to_source'
              || visual.phase === 'returning';
            if (!decreasing
              && prevFraction < visual.deckEntryFraction) {
              visual.displayFraction = Math.min(
                visual.displayFraction, visual.deckEntryFraction - 0.01);
            } else if (decreasing
              && prevFraction > visual.deckExitFraction) {
              visual.displayFraction = Math.max(
                visual.displayFraction, visual.deckExitFraction + 0.01);
            }
          }
        }
      }
      const fraction = visual.displayFraction;
      TransportVisualsManager.pointAt(visual.points, visual.totalLength, fraction, tmp);
      const walking = !visual.held
        && visual.phase !== 'loading' && visual.phase !== 'unloading'
        && visual.phase !== 'return_blocked'
        && moved;
      // V3.2656: legs and bob settle like a person's. Binary
      // `walking` snapped the swing between its full phase
      // value (up to 0.55 rad) and zero in one frame at every
      // loading/unloading edge and catch-up stop, and the
      // absolute-time phase started mid-stride. Ramp the same
      // gaitBlendStep citizens use, visible time capped at
      // 0.1s like turnToward so a stall cannot finish the
      // ramp in one presented frame.
      visual.gaitBlend = gaitBlendStep(
        visual.gaitBlend, walking ? 1 : 0, Math.min(frameDt, 0.1));
      // V3.2659: feet on the surface at his exact position
      // (see groundOriginY); the bob only lifts from there.
      tmp.y = this.groundOriginY(visual, tmp.x, tmp.z)
        + visual.footLift;
      tmp.y += Math.abs(Math.sin(nowTick * Math.PI * 2)) * 0.05 * visual.gaitBlend;
      // V3.2633: the carrier body has a front (beard +z, legs
      // swinging on z) but rotation.y was never set — east/west
      // he crab-walked sideways, north he walked backwards.
      // Turn at the bounded human rate toward the ACTUAL
      // displacement while walking; loading/unloading/held
      // keep the last heading, never a fake spin.
      if (walking) {
        const dx = tmp.x - visual.group.position.x;
        const dz = tmp.z - visual.group.position.z;
        if (Math.hypot(dx, dz) > 1e-4) {
          visual.group.rotation.y = turnToward(
            visual.group.rotation.y, Math.atan2(dx, dz), frameDt);
        }
      }
      visual.group.position.copy(tmp);
      const swing = Math.sin(nowTick * Math.PI * 4) * 0.55 * visual.gaitBlend;
      visual.legL.rotation.x = swing;
      visual.legR.rotation.x = -swing;
      // V3.2658: arms swing opposite the same-side leg (the
      // swing already carries gaitBlend, so they settle with
      // the legs); the right arm ramps into the sack cradle
      // whenever the sack is shown, stepped like the gait
      // with the 0.1s visible-time cap so a phase edge or a
      // stall never snaps it.
      visual.carryBlend = gaitBlendStep(
        visual.carryBlend, visual.sack.visible ? 1 : 0,
        Math.min(frameDt, 0.1));
      // Arm amplitude 0.38 rad like the fallback citizen
      // (0.69 of the 0.55 leg swing); loaded, the left arm
      // swings reduced and the right hand settles under the
      // sack (z 0.30, x -0.10: hand at the sack/crate bottom).
      visual.armL.rotation.x =
        -0.69 * swing * (1 - 0.45 * visual.carryBlend);
      visual.armR.rotation.x = 0.69 * swing * (1 - visual.carryBlend)
        - 0.1 * visual.carryBlend;
      visual.armR.rotation.z = 0.12 + 0.18 * visual.carryBlend;
      // Retiring deck drops once the carrier is off it.
      if (visual.retiring.length > 0) {
        visual.retiring = visual.retiring.filter((b) =>
          bridgeDeckAtPoint(visual.grid, tmp.x, tmp.z)?.bridgeId === b.id);
      }
    }
  }

  dispose(): void {
    for (const visual of this.visuals.values()) this.group.remove(visual.group);
    this.visuals.clear();
    this.sackGeo.dispose();
    this.crateGeo.dispose();
    this.armGeo.dispose();
    this.handGeo.dispose();
    for (const mat of this.materials.values()) mat.dispose();
    this.materials.clear();
  }
}
