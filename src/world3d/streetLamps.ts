import * as THREE from 'three';
import type { Cube } from '../game/types';
import { isSeaCube } from '../game/bridges';
import { isPointInsideAnyBuildingFootprint } from './anchors';
import { cellToWorldCenter, getTerrainHeightAt } from './worldMath';
import { mergeStaticMeshes } from './mergeStatic';

export const MAX_STREET_LAMP_POINT_LIGHTS = 8;
/** Player-facing name: عمود نور — one automatically every 6 lands,
 *  lit at night, off by day (owner 2026-12-16). */
export const STREET_LAMP_LABEL_AR = 'عمود نور';

/** Warm natural lamp colour (owner 2026-12-10 10:02: «وفين الوان
 * الاضاءه بتاعت العواميد كمان»). */
export const STREET_LAMP_WARM_HEX = 0xffb45e;
/**
 * Night point-light intensity per lamp. Three.js physical lights:
 * intensity is candela, so the old 2.8 faded to ~0.4 at 3 units and
 * no light pool was visible around the post. 36 gives a clear warm
 * pool on the ground/buildings at night; daytime glow is 0, so
 * lamps stay fully off and colours stay natural.
 */
export const STREET_LAMP_NIGHT_INTENSITY = 30;

export interface StreetLampSpec {
  cubeId: number;
  row: number;
  col: number;
  x: number;
  z: number;
}

const CORNER_OFFSETS: ReadonlyArray<{ dx: number; dz: number }> = [
  { dx: 4.35, dz: 4.35 },
  { dx: -4.35, dz: 4.35 },
  { dx: 4.35, dz: -4.35 },
  { dx: -4.35, dz: -4.35 },
];

/**
 * Element 3 — Pure street-lamp placement rule:
 * - Sort owned LAND cubes (owner === 'player', !isRocky, not sea in
 *   either slot nor natural sea — V3.596) by id ascending.
 * - Target count = floor(ownedLand.length / 6) — owner law: a lamp post every 6 lands.
 *   On the fresh 3x3 kingdom (9 owned land cubes), this yields exactly 1 lamp.
 * - If the 4th cube is themed, select the next free unthemed land cube in id order (wrapping if needed).
 * - If all owned land cubes are themed, fall back to an unused owned land cube's outer street-corner
 *   anchor (always outside building footprints, never on sea or rocky cubes).
 */
export function computeStreetLampPlacements(
  cubes: readonly Cube[]
): StreetLampSpec[] {
  const ownedLand = cubes
    .filter((c) => c.owner === 'player' && !c.isRocky && !isSeaCube(c))
    .sort((a, b) => a.id - b.id);

  const targetCount = Math.floor(ownedLand.length / 6);

  const isFreeLand = (c: Cube): boolean =>
    c.themeId === null && c.secondThemeId === null;

  const usedIds = new Set<number>();
  const placements: StreetLampSpec[] = [];

  for (let k = 0; k < targetCount; k++) {
    const baseIdx = k * 6 + 5;
    let chosen: Cube | null = null;

    const primary = ownedLand[baseIdx];
    if (primary && isFreeLand(primary) && !usedIds.has(primary.id)) {
      chosen = primary;
    } else {
      // Scan forward from baseIdx + 1, then wrap 0 .. baseIdx - 1 for the next free land cube in id order
      for (let step = 1; step < ownedLand.length; step++) {
        const cand = ownedLand[(baseIdx + step) % ownedLand.length];
        if (isFreeLand(cand) && !usedIds.has(cand.id)) {
          chosen = cand;
          break;
        }
      }
      // Fallback if every owned land cube has a building: place at outer street corner of unused land cube.
      // V3.1359: never resurrect a stopped built lamp's cube —
      // the automatic lamp must not relight what upkeep darkened.
      const isDarkLamp = (c: Cube): boolean =>
        Boolean(c.degraded) &&
        (c.themeId === 'lamp_post' || c.secondThemeId === 'lamp_post');
      if (!chosen) {
        if (primary && !usedIds.has(primary.id) && !isDarkLamp(primary)) {
          chosen = primary;
        } else {
          for (let i = 0; i < ownedLand.length; i++) {
            if (!usedIds.has(ownedLand[i].id) && !isDarkLamp(ownedLand[i])) {
              chosen = ownedLand[i];
              break;
            }
          }
        }
      }
    }

    if (!chosen) continue;
    usedIds.add(chosen.id);

    const center = cellToWorldCenter(chosen.row, chosen.col);
    let bestX = center.x + CORNER_OFFSETS[0].dx;
    let bestZ = center.z + CORNER_OFFSETS[0].dz;

    // Pick a street-corner offset guaranteed outside any building footprint
    const mutableCubes = cubes as Cube[];
    for (let cIdx = 0; cIdx < CORNER_OFFSETS.length; cIdx++) {
      const off = CORNER_OFFSETS[(chosen.id + cIdx) % CORNER_OFFSETS.length];
      const tx = center.x + off.dx;
      const tz = center.z + off.dz;
      if (!isPointInsideAnyBuildingFootprint(tx, tz, mutableCubes, 0.25)) {
        bestX = tx;
        bestZ = tz;
        break;
      }
    }

    placements.push({
      cubeId: chosen.id,
      row: chosen.row,
      col: chosen.col,
      x: bestX,
      z: bestZ,
    });
  }

  // V3.1256 owner: player-built lamp posts light too, on top of
  // the automatic every-6 lamps, deduped by cube.
  // V3.1359: a lamp stopped for unpaid upkeep is dark — a
  // degraded building serves nobody (V3.552 law), so its light
  // pool stays off until a paid month restores it.
  for (const c of cubes) {
    if (c.owner !== 'player' || isSeaCube(c) || c.degraded) continue;
    if (c.themeId !== 'lamp_post' && c.secondThemeId !== 'lamp_post') continue;
    if (usedIds.has(c.id)) continue;
    usedIds.add(c.id);
    const center = cellToWorldCenter(c.row, c.col);
    placements.push({ cubeId: c.id, row: c.row, col: c.col, x: center.x, z: center.z });
  }

  return placements;
}

/**
 * Pure selector returning indices of up to `maxLights` (hard-capped at 8) lamps nearest the focus point.
 */
export function selectNearestLampIndices(
  lamps: readonly StreetLampSpec[],
  focusX: number,
  focusZ: number,
  maxLights = MAX_STREET_LAMP_POINT_LIGHTS
): number[] {
  const cap = Math.max(0, Math.min(MAX_STREET_LAMP_POINT_LIGHTS, Math.floor(maxLights)));
  if (cap === 0 || lamps.length === 0) return [];

  const ranked = lamps.map((l, idx) => {
    const dx = l.x - focusX;
    const dz = l.z - focusZ;
    return { idx, distSq: dx * dx + dz * dz, cubeId: l.cubeId };
  });
  ranked.sort((a, b) =>
    a.distSq !== b.distSq ? a.distSq - b.distSq : a.cubeId - b.cubeId
  );

  return ranked.slice(0, cap).map((r) => r.idx);
}

interface PlacedLampVisual {
  spec: StreetLampSpec;
  y: number;
}

const UNLIT_GLASS_COLOR = new THREE.Color(0xd8d2c5);
const LIT_GLASS_COLOR = new THREE.Color(0xfff3c4); // V3.1058 clearly lit head on touch
/** V3.1058: ground pool must read without the PointLight (touch
 *  bodies ignore it) — 0.32 was invisible live. */
export const STREET_LAMP_POOL_NIGHT_OPACITY = 0.42;
/** V3.1256 owner: bigger, softer natural pool — warm and bounded,
 *  never sun/daylight. */
export const STREET_LAMP_POOL_RADIUS = 4.6;
export const STREET_LAMP_HALO_NIGHT_OPACITY = 0.30;

export class StreetLampsManager {
  public readonly group = new THREE.Group();

  private readonly plinthGeo: THREE.CylinderGeometry;
  private readonly poleGeo: THREE.CylinderGeometry;
  private readonly collarGeo: THREE.CylinderGeometry;
  private readonly bracketGeo: THREE.BoxGeometry;
  private readonly glassGeo: THREE.CylinderGeometry;
  private readonly capGeo: THREE.ConeGeometry;
  private readonly trimGeo: THREE.BufferGeometry;

  private readonly plinthMat: THREE.Material;
  private readonly poleMat: THREE.Material;
  private readonly glassMat: THREE.Material;
  private readonly poolGeo: THREE.CircleGeometry;
  private readonly poolMat: THREE.MeshBasicMaterial;
  private readonly haloGeo: THREE.SphereGeometry;
  private readonly haloMat: THREE.MeshBasicMaterial;
  private readonly touchSafe: boolean;

  private readonly pointLightPool: THREE.PointLight[] = [];
  private activeLightCount = 0;

  private lamps: PlacedLampVisual[] = [];
  private plinthInstances: THREE.InstancedMesh | null = null;
  private poleInstances: THREE.InstancedMesh | null = null;
  private trimInstances: THREE.InstancedMesh | null = null;
  private glassInstances: THREE.InstancedMesh | null = null;
  private poolInstances: THREE.InstancedMesh | null = null;
  private haloInstances: THREE.InstancedMesh | null = null;
  private lastSignature = '';
  private lastFocusCellKey = '';
  private lastGlow = -1;

  // V1.4 (owner phone 11:24 «مفيش عواميد نور»): lamp posts were
  // MeshStandardMaterial — the same program the Redmi GPU drops for
  // building/people bodies. On touch they use MeshBasicMaterial
  // (guaranteed visible, V1.1 principle) plus a warm pool disc, so
  // posts and light pools show even if the PointLight pool does not.
  constructor(touchSafe = false) {
    this.touchSafe = touchSafe;
    // 5-part composite lantern post (~2.65 units tall, bottom-center pivot at y = 0)
    this.plinthGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.28, 6);
    this.poleGeo = new THREE.CylinderGeometry(0.055, 0.085, 2.25, 8);
    this.collarGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.08, 8);
    this.bracketGeo = new THREE.BoxGeometry(0.32, 0.05, 0.05);
    this.glassGeo = new THREE.CylinderGeometry(0.13, 0.10, 0.30, 6);
    this.capGeo = new THREE.ConeGeometry(0.18, 0.14, 6);

    this.poolGeo = new THREE.CircleGeometry(STREET_LAMP_POOL_RADIUS, 28);
    this.poolMat = new THREE.MeshBasicMaterial({
      color: STREET_LAMP_WARM_HEX,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    // V3.1058 halo around the glass so the lit head reads on touch
    // (basic material, additive) even where PointLight cannot reach.
    this.haloGeo = new THREE.SphereGeometry(0.36, 12, 8);
    this.haloMat = new THREE.MeshBasicMaterial({
      color: STREET_LAMP_WARM_HEX,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    if (touchSafe) {
      this.plinthMat = new THREE.MeshBasicMaterial({ color: 0x8f7e63 });
      this.poleMat = new THREE.MeshBasicMaterial({ color: 0x4a3d2f });
      this.glassMat = new THREE.MeshBasicMaterial({
        color: UNLIT_GLASS_COLOR.clone(),
      });
    } else {
      this.plinthMat = new THREE.MeshStandardMaterial({
        color: 0x8f7e63,
        roughness: 0.88,
        metalness: 0.05,
      });
      this.poleMat = new THREE.MeshStandardMaterial({
        color: 0x2c2621,
        roughness: 0.52,
        metalness: 0.72,
      });
      this.glassMat = new THREE.MeshStandardMaterial({
        color: UNLIT_GLASS_COLOR.clone(),
        emissive: new THREE.Color(0xffb45e),
        emissiveIntensity: 0,
        roughness: 0.22,
        metalness: 0.08,
      });
    }

    // V3.2704: collar+bracket+cap share poleMat and cast no shadow;
    // merge them once into a shared trim geometry (2 fewer main-pass
    // draws per lamp, triangles/shadow/glass/pool/halo unchanged).
    const trimRoot = new THREE.Group();
    const collar = new THREE.Mesh(this.collarGeo, this.poleMat);
    collar.position.y = 2.48;
    const bracket = new THREE.Mesh(this.bracketGeo, this.poleMat);
    bracket.position.set(0.14, 2.52, 0);
    const cap = new THREE.Mesh(this.capGeo, this.poleMat);
    cap.position.set(0.24, 2.60, 0);
    trimRoot.add(collar, bracket, cap);
    mergeStaticMeshes(trimRoot, { liveMatrix: true, directChildrenOnly: true });
    const mergedTrim = trimRoot.children.find(
      (c) => c.name === 'mergedStatic'
    ) as THREE.Mesh | undefined;
    if (!mergedTrim) throw new Error('lamp trim merge failed');
    this.trimGeo = mergedTrim.geometry;

    // Hard-budgeted pool of 8 PointLights (warm 0xffb45e, modest radius, zero shadow cost)
    for (let i = 0; i < MAX_STREET_LAMP_POINT_LIGHTS; i++) {
      const light = new THREE.PointLight(STREET_LAMP_WARM_HEX, 0, 18, 1.6);
      light.castShadow = false;
      light.visible = false;
      this.pointLightPool.push(light);
      this.group.add(light);
    }
  }

  public getLampCount(): number {
    return this.lamps.length;
  }

  public getPointLightBudget(): number {
    return this.pointLightPool.length;
  }

  /** V3.2731 frame-context diagnostic: lights actually visible
   *  to the renderer right now (pool budget is not evidence). */
  public getVisiblePointLightCount(): number {
    let visible = 0;
    for (const light of this.pointLightPool) {
      if (light.visible && light.intensity > 0) visible++;
    }
    return visible;
  }

  public sync(
    cubes: readonly Cube[],
    seaCoords: ReadonlyArray<{ x: number; z: number }>,
    focusX: number,
    focusZ: number
  ): void {
    const specs = computeStreetLampPlacements(cubes);
    const sig = specs
      .map((s) => `${s.cubeId}:${s.x.toFixed(1)},${s.z.toFixed(1)}`)
      .join('|');
    if (sig === this.lastSignature) return;
    this.lastSignature = sig;

    // Remove old lamp meshes (keep pooled PointLights attached)
    this.clearInstances();
    this.lamps = [];

    for (let i = 0; i < specs.length; i++) {
      const spec = specs[i];
      const y = getTerrainHeightAt(spec.x, spec.z, seaCoords as Array<{ x: number; z: number }>);
      this.lamps.push({ spec, y });
    }

    // V3.2707: plinth+pole share geometry/material and never move
    // between syncs — two InstancedMesh total instead of 2N meshes,
    // saving (2N-2) main and shadow calls, triangles unchanged.
    // V3.2712: trim+glass likewise — two more InstancedMesh total,
    // saving another (2N-2) main calls; neither casts shadow, and
    // pool/halo/point lights are untouched.
    // V3.2716: ground pools likewise — one InstancedMesh total,
    // saving (Pv-1) main calls while glowing and zero by day;
    // renderOrder/additive material/triangles/shadow unchanged.
    // V3.2717: halos likewise — the last per-lamp mesh. One
    // InstancedMesh total, saving (Hv-1) main calls while glowing
    // and zero by day; exact legacy position (x+0.24, y+2.38, z),
    // renderOrder 3, additive material and shadow unchanged.
    // Additive + depthWrite=false makes draw order among halos
    // commutative, so one sorted object reads identically.
    if (this.lamps.length > 0) {
      const n = this.lamps.length;
      const plinth = new THREE.InstancedMesh(this.plinthGeo, this.plinthMat, n);
      plinth.name = 'lamp-plinth-instances';
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      plinth.frustumCulled = false;
      const pole = new THREE.InstancedMesh(this.poleGeo, this.poleMat, n);
      pole.name = 'lamp-pole-instances';
      pole.castShadow = true;
      pole.frustumCulled = false;
      const trim = new THREE.InstancedMesh(this.trimGeo, this.poleMat, n);
      trim.name = 'lamp-trim-instances';
      trim.frustumCulled = false;
      const glass = new THREE.InstancedMesh(this.glassGeo, this.glassMat, n);
      glass.name = 'lamp-glass-instances';
      glass.frustumCulled = false;
      const pool = new THREE.InstancedMesh(this.poolGeo, this.poolMat, n);
      pool.name = 'lamp-pool-instances';
      pool.renderOrder = 2;
      pool.frustumCulled = false;
      pool.visible = this.lastGlow > 0.01;
      const halo = new THREE.InstancedMesh(this.haloGeo, this.haloMat, n);
      halo.name = 'lamp-halo-instances';
      halo.renderOrder = 3;
      halo.frustumCulled = false;
      halo.visible = this.lastGlow > 0.01;
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const e = new THREE.Euler();
      const v = new THREE.Vector3();
      const one = new THREE.Vector3(1, 1, 1);
      for (let i = 0; i < n; i++) {
        const lamp = this.lamps[i];
        e.set(0, ((lamp.spec.cubeId % 4) * Math.PI) / 2 + Math.PI / 4, 0);
        q.setFromEuler(e);
        v.set(lamp.spec.x, lamp.y + 0.14, lamp.spec.z);
        m.compose(v, q, one);
        plinth.setMatrixAt(i, m);
        v.set(lamp.spec.x, lamp.y + 0.28 + 2.25 / 2, lamp.spec.z);
        m.compose(v, q, one);
        pole.setMatrixAt(i, m);
        // Trim geometry already carries its local y offsets.
        v.set(lamp.spec.x, lamp.y, lamp.spec.z);
        m.compose(v, q, one);
        trim.setMatrixAt(i, m);
        // Glass local offset (0.24, 2.38, 0) rotated by the lamp yaw.
        v.set(0.24, 2.38, 0).applyQuaternion(q);
        v.x += lamp.spec.x; v.y += lamp.y; v.z += lamp.spec.z;
        m.compose(v, q, one);
        glass.setMatrixAt(i, m);
        e.set(-Math.PI / 2, 0, 0);
        q.setFromEuler(e);
        v.set(lamp.spec.x, lamp.y + 0.07, lamp.spec.z);
        m.compose(v, q, one);
        pool.setMatrixAt(i, m);
        // Halo exact legacy placement: identity rotation.
        e.set(0, 0, 0);
        q.setFromEuler(e);
        v.set(lamp.spec.x + 0.24, lamp.y + 2.38, lamp.spec.z);
        m.compose(v, q, one);
        halo.setMatrixAt(i, m);
      }
      plinth.instanceMatrix.needsUpdate = true;
      pole.instanceMatrix.needsUpdate = true;
      trim.instanceMatrix.needsUpdate = true;
      glass.instanceMatrix.needsUpdate = true;
      pool.instanceMatrix.needsUpdate = true;
      halo.instanceMatrix.needsUpdate = true;
      this.plinthInstances = plinth;
      this.poleInstances = pole;
      this.trimInstances = trim;
      this.glassInstances = glass;
      this.poolInstances = pool;
      this.haloInstances = halo;
      this.group.add(plinth, pole, trim, glass, pool, halo);
    }

    this.lastFocusCellKey = '';
    this.refreshNearestLights(focusX, focusZ, true);
    if (this.lastGlow >= 0) {
      this.applyLightIntensities(this.lastGlow);
    }
  }

  private clearInstances(): void {
    // Dispose instance buffers only; shared geometry/material live on.
    if (this.plinthInstances) {
      this.group.remove(this.plinthInstances);
      this.plinthInstances.dispose();
      this.plinthInstances = null;
    }
    if (this.poleInstances) {
      this.group.remove(this.poleInstances);
      this.poleInstances.dispose();
      this.poleInstances = null;
    }
    if (this.trimInstances) {
      this.group.remove(this.trimInstances);
      this.trimInstances.dispose();
      this.trimInstances = null;
    }
    if (this.glassInstances) {
      this.group.remove(this.glassInstances);
      this.glassInstances.dispose();
      this.glassInstances = null;
    }
    if (this.poolInstances) {
      this.group.remove(this.poolInstances);
      this.poolInstances.dispose();
      this.poolInstances = null;
    }
    if (this.haloInstances) {
      this.group.remove(this.haloInstances);
      this.haloInstances.dispose();
      this.haloInstances = null;
    }
  }

  /**
   * Recomputes the nearest-8 PointLights ONLY when the camera focus cell changes (or placements changed).
   */
  public refreshNearestLights(
    focusX: number,
    focusZ: number,
    force = false
  ): void {
    const cellX = Math.floor(focusX / 10);
    const cellZ = Math.floor(focusZ / 10);
    const key = `${cellX},${cellZ}`;
    if (!force && key === this.lastFocusCellKey) return;
    this.lastFocusCellKey = key;

    const specs = this.lamps.map((l) => l.spec);
    const nearest = selectNearestLampIndices(
      specs,
      focusX,
      focusZ,
      MAX_STREET_LAMP_POINT_LIGHTS
    );
    this.activeLightCount = nearest.length;

    for (let i = 0; i < this.pointLightPool.length; i++) {
      const light = this.pointLightPool[i];
      if (i < nearest.length) {
        const lamp = this.lamps[nearest[i]];
        light.position.set(lamp.spec.x, lamp.y + 2.42, lamp.spec.z);
      } else {
        light.visible = false;
        light.intensity = 0;
      }
    }

    if (this.lastGlow >= 0) {
      this.applyLightIntensities(this.lastGlow);
    }
  }

  public updateGlow(lampGlow: number): void {
    const clamped = Number.isFinite(lampGlow)
      ? Math.max(0, Math.min(1, lampGlow))
      : 0;
    if (Math.abs(clamped - this.lastGlow) < 0.002) return;
    this.lastGlow = clamped;

    // V3.1099 dusk: real lamps switch on ahead of full darkness.
    // At 18:26 glow is 0.68 but the linear pool/halo/glass read
    // unlit against the still-bright dusk (Instinct). The visible
    // response runs ahead (sqrt: 0.68 -> 0.82); noon stays 0 and
    // full night stays 1, point-light intensity unchanged.
    const visibleGlow = Math.sqrt(clamped);
    const glass = this.glassMat as THREE.MeshStandardMaterial &
      THREE.MeshBasicMaterial;
    glass.color.copy(UNLIT_GLASS_COLOR).lerp(LIT_GLASS_COLOR, visibleGlow);
    if (!this.touchSafe) glass.emissiveIntensity = visibleGlow * 2.65;
    // Warm pool disc: visible light pool on the ground at night,
    // fully off by day so colours stay natural.
    this.poolMat.opacity = visibleGlow * STREET_LAMP_POOL_NIGHT_OPACITY;
    this.haloMat.opacity = visibleGlow * STREET_LAMP_HALO_NIGHT_OPACITY;
    if (this.poolInstances) this.poolInstances.visible = clamped > 0.01;
    if (this.haloInstances) this.haloInstances.visible = clamped > 0.01;

    this.applyLightIntensities(clamped);
  }

  private applyLightIntensities(glow: number): void {
    const lit = glow > 0.01;
    const intensity = lit ? glow * STREET_LAMP_NIGHT_INTENSITY : 0;
    for (let i = 0; i < this.pointLightPool.length; i++) {
      const light = this.pointLightPool[i];
      if (i < this.activeLightCount && lit) {
        light.visible = true;
        light.intensity = intensity;
      } else {
        light.visible = false;
        light.intensity = 0;
      }
    }
  }

  public dispose(): void {
    this.clearInstances();
    this.plinthGeo.dispose();
    this.poleGeo.dispose();
    this.collarGeo.dispose();
    this.bracketGeo.dispose();
    this.glassGeo.dispose();
    this.capGeo.dispose();
    this.trimGeo.dispose();
    this.plinthMat.dispose();
    this.poleMat.dispose();
    this.glassMat.dispose();
    this.poolGeo.dispose();
    this.poolMat.dispose();
    this.haloGeo.dispose();
    this.haloMat.dispose();
    this.lamps = [];
    this.group.clear();
  }
}
