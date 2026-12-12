import * as THREE from 'three';
import { THEMES } from '../game/constants';
import type { Citizen, Cube, TransportJob } from '../game/types';
import { bridgeCells, type Bridge } from '../game/bridges';
import { citizenAppearance } from '../game/kingdomShape';
import { CITIZEN_HAIR_COLORS, ELDER_HAIR_COLOR } from '../game/citizenLook';
import { cubeFieldTheme, getBuildingAnchors } from './anchors';
import { buildStreetGrid, computeStreetPath } from './streetPathing';
import { cellToWorldCenter, getTerrainHeightAt } from './worldMath';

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
  lamb: 0xc25e6e, // rose lamb crate
  beef: 0x8e3b46, // deep-red beef crate
};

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
  /** Layout fingerprint the points were built under. */
  routeSig: string;
  /** Sealed route: body holds position, never walks the old line. */
  held: boolean;
  displayFraction: number;
  lastNowTick: number | null;
}

export class TransportVisualsManager {
  public readonly group = new THREE.Group();
  private readonly visuals = new Map<number, ActiveVisual>();
  private readonly sackGeo = new THREE.SphereGeometry(0.34, 8, 6);
  private readonly crateGeo = new THREE.BoxGeometry(0.55, 0.4, 0.55);
  private readonly materials = new Map<number, THREE.MeshStandardMaterial>();
  private lastTick = 0;
  private lastSyncAtMs = 0;

  private materialFor(color: number): THREE.MeshStandardMaterial {
    let mat = this.materials.get(color);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
      this.materials.set(color, mat);
    }
    return mat;
  }

  private buildPoints(cubes: Cube[], job: TransportJob, bridges: readonly Bridge[] = []): THREE.Vector3[] | null {
    const from = cubes.find((c) => c.id === job.fromCubeId);
    const to = cubes.find((c) => c.id === job.toCubeId);
    if (!from || !to) return null;
    const bridgeKeys = new Set(bridges.flatMap((b) => bridgeCells(b).map((c) => `${c.r},${c.c}`)));
    const seaCoords = cubes
      .filter((c) => (c.themeId === 'sea' || c.secondThemeId === 'sea') && !bridgeKeys.has(`${c.row},${c.col}`))
      .map((c) => cellToWorldCenter(c.row, c.col));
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
    return pts.map((pt) => {
      const y = getTerrainHeightAt(pt.x, pt.z, seaCoords) + 0.55;
      return new THREE.Vector3(pt.x, y, pt.z);
    });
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

  private static targetFraction(
    phase: TransportJob['phase'], departTick: number,
    arriveTick: number, nowTick: number,
  ): number {
    const span = Math.max(1, arriveTick - departTick);
    const raw = THREE.MathUtils.clamp((nowTick - departTick) / span, 0, 1);
    return phase === 'to_source' || phase === 'returning' ? 1 - raw
      : phase === 'loading' || phase === 'return_blocked' ? 0
      : phase === 'unloading' ? 1
      : raw;
  }

  sync(
    jobs: TransportJob[], cubes: Cube[], chainTick: number,
    bridges: readonly Bridge[] = [],
    // V3.88 identity: the living registry. A job whose carrier is
    // absent/null draws NOTHING — no substitute body, ever.
    citizens: readonly Citizen[] = [],
    totalMonths = 0,
    pharaonic = false,
  ): void {
    this.lastTick = chainTick;
    this.lastSyncAtMs = performance.now();
    const citizenById = new Map(citizens.map((c) => [c.id, c]));
    const routeSig = TransportVisualsManager.routeSig(cubes, bridges);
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
        existing.phase = job.phase;
        existing.departTick = job.departTick;
        existing.arriveTick = job.arriveTick;
        existing.sack.visible = job.phase !== 'to_source';
        if (existing.routeSig !== routeSig) {
          // Bridge/road changed under him: rebuild the walked line.
          const points = this.buildPoints(cubes, job, bridges);
          if (points) {
            const totalLength = TransportVisualsManager.pathLength(points);
            // Remap to the nearest point of the new route: he walks
            // on from where he stands, never teleports.
            const pos = existing.group.position;
            const tmp = new THREE.Vector3();
            let bestF = existing.displayFraction, bestD = Infinity;
            for (let i = 0; i <= 100; i++) {
              TransportVisualsManager.pointAt(points, totalLength, i / 100, tmp);
              const d = Math.hypot(tmp.x - pos.x, tmp.z - pos.z);
              if (d < bestD) { bestD = d; bestF = i / 100; }
            }
            existing.points = points;
            existing.totalLength = totalLength;
            existing.displayFraction = bestF;
            existing.held = false;
          } else {
            existing.held = true; // sealed: hold, do not cross
          }
          existing.routeSig = routeSig;
        }
        continue;
      }
      const points = this.buildPoints(cubes, job, bridges);
      if (!points) continue;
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
      const appearance = citizenAppearance(citizen, totalMonths, pharaonic);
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
      const displayFraction = TransportVisualsManager.targetFraction(
        job.phase, job.departTick, job.arriveTick, chainTick);
      const start = new THREE.Vector3();
      TransportVisualsManager.pointAt(points, totalLength, displayFraction, start);
      group.position.copy(start);
      this.visuals.set(job.id, {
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
        routeSig,
        held: false,
        displayFraction,
        lastNowTick: null,
      });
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
      // to_source: worker walks shop->warehouse (route reversed);
      // loading waits at warehouse; to_dest loaded; unloading at shop.
      const target = TransportVisualsManager.targetFraction(
        visual.phase, visual.departTick, visual.arriveTick, nowTick);
      // V3.88: display walks toward the economy fraction (catch-up
      // capped) — a route rebuild can never teleport the carrier;
      // a sealed route holds him exactly where he stands.
      if (visual.lastNowTick === null) {
        visual.displayFraction = target;
      } else if (!visual.held) {
        const dtTicks = Math.max(0, nowTick - visual.lastNowTick);
        const maxDelta = (dtTicks / span) * 2.5;
        visual.displayFraction += THREE.MathUtils.clamp(
          target - visual.displayFraction, -maxDelta, maxDelta);
      }
      visual.lastNowTick = nowTick;
      const fraction = visual.displayFraction;
      TransportVisualsManager.pointAt(visual.points, visual.totalLength, fraction, tmp);
      const walking = !visual.held && visual.phase !== 'loading' && visual.phase !== 'unloading' && visual.phase !== 'return_blocked';
      tmp.y += walking ? Math.abs(Math.sin(nowTick * Math.PI * 2)) * 0.05 : 0;
      visual.group.position.copy(tmp);
      const swing = walking ? Math.sin(nowTick * Math.PI * 4) * 0.55 : 0;
      visual.legL.rotation.x = swing;
      visual.legR.rotation.x = -swing;
    }
  }

  dispose(): void {
    for (const visual of this.visuals.values()) this.group.remove(visual.group);
    this.visuals.clear();
    this.sackGeo.dispose();
    this.crateGeo.dispose();
    for (const mat of this.materials.values()) mat.dispose();
    this.materials.clear();
  }
}
