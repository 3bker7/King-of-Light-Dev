import * as THREE from 'three';
import { THEMES } from '../game/constants';
import type { Cube, TransportJob } from '../game/types';
import { bridgeCells, type Bridge } from '../game/bridges';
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
  group: THREE.Group;
  points: THREE.Vector3[];
  totalLength: number;
  departTick: number;
  arriveTick: number;
  phase?: TransportJob['phase'];
  sack: THREE.Object3D;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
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

  sync(jobs: TransportJob[], cubes: Cube[], chainTick: number, bridges: readonly Bridge[] = []): void {
    this.lastTick = chainTick;
    this.lastSyncAtMs = performance.now();
    const seen = new Set<number>();
    for (const job of jobs) {
      seen.add(job.id);
      const existing = this.visuals.get(job.id);
      if (existing) {
        existing.phase = job.phase;
        existing.departTick = job.departTick;
        existing.arriveTick = job.arriveTick;
        existing.sack.visible = job.phase !== 'to_source';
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
      // V3.78: the carrier is a visible worker, not a floating sack —
      // body, head and swinging legs; empty-handed to the warehouse,
      // loaded on the way back.
      const skin = this.materialFor(0xc98d5e);
      const cloth = this.materialFor(0x5a6e8c);
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.42, 3, 8), cloth);
      body.position.y = 0.08; body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), skin);
      head.position.y = 0.52; head.castShadow = true;
      const legGeo = new THREE.CapsuleGeometry(0.07, 0.34, 3, 6);
      const legL = new THREE.Mesh(legGeo, cloth);
      legL.position.set(-0.1, -0.42, 0);
      const legR = new THREE.Mesh(legGeo, cloth);
      legR.position.set(0.1, -0.42, 0);
      group.add(body, head, legL, legR);
      // A second smaller sack when the load is a full batch — the load
      // shown matches the amount carried (1 sack < 4, 2 sacks = 4).
      if (job.amount >= 4) {
        const sack2 = new THREE.Mesh(this.sackGeo, this.materialFor(color));
        sack2.scale.set(0.8, 0.66, 0.8);
        sack2.position.set(0.42, 0.02, 0.18);
        sackGroup.add(sack2);
      }
      this.group.add(group);
      this.visuals.set(job.id, {
        jobId: job.id,
        group,
        points,
        totalLength: TransportVisualsManager.pathLength(points),
        departTick: job.departTick,
        arriveTick: job.arriveTick,
        phase: job.phase,
        sack: sackGroup,
        legL, legR,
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
      const raw = THREE.MathUtils.clamp((nowTick - visual.departTick) / span, 0, 1);
      // to_source: worker walks shop->warehouse (route reversed);
      // loading waits at warehouse; to_dest loaded; unloading at shop.
      const fraction = visual.phase === 'to_source' || visual.phase === 'returning' ? 1 - raw
        : visual.phase === 'loading' || visual.phase === 'return_blocked' ? 0
        : visual.phase === 'unloading' ? 1
        : raw;
      TransportVisualsManager.pointAt(visual.points, visual.totalLength, fraction, tmp);
      const walking = visual.phase !== 'loading' && visual.phase !== 'unloading' && visual.phase !== 'return_blocked';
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
