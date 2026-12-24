// V3.2700 scene-group draw attribution (diagnostic only).
//
// Instinct live measurement named the remaining culprit
// base GPU (~100ms nonShadow) while sim ~1ms and render
// CPU ~5ms, but total drawCalls cannot say which part of
// the scene owns the work. This module classifies every
// ACTUAL draw submitted by the main presented render into
// exactly one group. It adds no render pass, traverses no
// scene per frame, and changes no visual/quality law:
// classification walks only the drawn object's parent
// chain to the nearest explicitly tagged root.
//
// onBeforeRender alone is not used: it does not fire for
// shadow-map draws and cannot prove the submitted draw
// count. WorldEngine feeds this accumulator from the one
// central renderBufferDirect hook, armed only around the
// main renderer.render(), then validates group sums
// against renderer.info for that same frame. A mismatch
// is rejected evidence, never published as truth.

export type SceneDrawGroup =
  | 'terrain'      // terrain / horizon / water / sky backdrop
  | 'static'       // buildings / roads / static scenery
  | 'population'   // citizens / carriers / moving people
  | 'effects'      // weather, badges, rings, particles, sprites
  | 'unclassified';

export const SCENE_DRAW_GROUPS: readonly SceneDrawGroup[] = [
  'terrain', 'static', 'population', 'effects', 'unclassified',
];

export interface SceneDrawGroupTotals {
  calls: number;
  triangles: number;
  /** Distinct objects that actually drew in this group. */
  objects: number;
}

export interface SceneDrawSnapshot {
  valid: boolean;
  totalCalls: number;
  totalTriangles: number;
  /** Group-sum minus renderer.info for the same frame. */
  mismatchCalls: number;
  mismatchTriangles: number;
  groups: Record<SceneDrawGroup, SceneDrawGroupTotals>;
}

const TAG_KEY = 'noorSceneDrawGroup';

function isSceneDrawGroup(v: unknown): v is SceneDrawGroup {
  return v === 'terrain' || v === 'static' ||
    v === 'population' || v === 'effects' ||
    v === 'unclassified';
}

/** Tag a scene root. Descendants inherit it unless a nearer
 *  root carries its own tag (mixed neighbour kingdoms). */
export function tagSceneDrawGroup(
  object: { userData: Record<string, unknown> },
  group: SceneDrawGroup
): void {
  if (!object || !isSceneDrawGroup(group)) return;
  object.userData[TAG_KEY] = group;
}

export function sceneDrawGroupOf(object: unknown): SceneDrawGroup {
  let cur: any = object;
  while (cur) {
    const tag = cur.userData?.[TAG_KEY];
    if (isSceneDrawGroup(tag)) return tag;
    cur = cur.parent;
  }
  return 'unclassified';
}

/**
 * Triangles Three.js WebGLInfo will add for this exact
 * renderBufferDirect call, or null when Three submits no
 * draw (zero instances / no index or position), or -1 when the
 * call shape cannot be proven exactly (wireframe index
 * substitution, BatchedMesh multi-draw) — the frame is
 * then rejected instead of guessed.
 */
export function actualDrawTriangles(
  object: any, geometry: any, material: any, group: any
): number | null {
  if (!object || !geometry || !material) return -1;
  if (material.wireframe === true || object.isBatchedMesh) return -1;
  const index = geometry.index ?? null;
  const drawRange = geometry.drawRange;
  const position = geometry.attributes?.position;
  if (!drawRange || !Number.isFinite(drawRange.start)) return -1;
  let drawStart = drawRange.start;
  let drawEnd = drawRange.start + drawRange.count;
  if (group !== null && group !== undefined) {
    if (!Number.isFinite(group.start) ||
        Number.isNaN(group.count) || group.count === -Infinity) return -1;
    drawStart = Math.max(drawStart, group.start);
    drawEnd = Math.min(drawEnd, group.start + group.count);
  }
  if (index !== null) {
    if (!Number.isFinite(index.count)) return -1;
    drawStart = Math.max(drawStart, 0);
    drawEnd = Math.min(drawEnd, index.count);
  } else if (position !== undefined && position !== null) {
    if (!Number.isFinite(position.count)) return -1;
    drawStart = Math.max(drawStart, 0);
    drawEnd = Math.min(drawEnd, position.count);
  }
  const drawCount = drawEnd - drawStart;
  if (Number.isNaN(drawCount)) return -1;
  if (drawCount < 0 || drawCount === Infinity) return null;

  let instanceCount = 1;
  if (object.isInstancedMesh) {
    instanceCount = object.count;
  } else if (geometry.isInstancedBufferGeometry) {
    const max = geometry._maxInstanceCount !== undefined
      ? geometry._maxInstanceCount : Infinity;
    instanceCount = Math.min(geometry.instanceCount, max);
  }
  if (!Number.isFinite(instanceCount) || instanceCount < 0) return -1;
  if (instanceCount === 0) return null;

  if (object.isMesh || object.isSprite) {
    return instanceCount * (drawCount / 3);
  }
  if (object.isLine || object.isPoints) return 0;
  return -1;
}

function emptyGroups(): Record<SceneDrawGroup, SceneDrawGroupTotals> {
  return {
    terrain: { calls: 0, triangles: 0, objects: 0 },
    static: { calls: 0, triangles: 0, objects: 0 },
    population: { calls: 0, triangles: 0, objects: 0 },
    effects: { calls: 0, triangles: 0, objects: 0 },
    unclassified: { calls: 0, triangles: 0, objects: 0 },
  };
}

export class SceneDrawAttribution {
  private groups = emptyGroups();
  private seen: Record<SceneDrawGroup, Set<unknown>> = {
    terrain: new Set(), static: new Set(),
    population: new Set(), effects: new Set(),
    unclassified: new Set(),
  };
  private invalid = false;

  beginFrame(): void {
    for (const g of SCENE_DRAW_GROUPS) {
      const t = this.groups[g];
      t.calls = 0; t.triangles = 0; t.objects = 0;
      this.seen[g].clear();
    }
    this.invalid = false;
  }

  /** A diagnostic failure must never break rendering; it
   *  invalidates this frame's evidence instead. */
  noteInvalid(): void { this.invalid = true; }

  recordDraw(
    object: any, geometry: any, material: any, group: any
  ): boolean {
    const triangles = actualDrawTriangles(
      object, geometry, material, group);
    if (triangles === null) return false;
    if (triangles < 0 || !Number.isFinite(triangles)) {
      this.invalid = true;
      return false;
    }
    const bucket = sceneDrawGroupOf(object);
    const totals = this.groups[bucket];
    totals.calls += 1;
    totals.triangles += triangles;
    this.seen[bucket].add(object);
    totals.objects = this.seen[bucket].size;
    return true;
  }

  finishFrame(
    expectedCalls: number, expectedTriangles: number
  ): SceneDrawSnapshot {
    let totalCalls = 0;
    let totalTriangles = 0;
    const groups = emptyGroups();
    for (const g of SCENE_DRAW_GROUPS) {
      groups[g] = { ...this.groups[g] };
      totalCalls += groups[g].calls;
      totalTriangles += groups[g].triangles;
    }
    const mismatchCalls = totalCalls - expectedCalls;
    const mismatchTriangles = totalTriangles - expectedTriangles;
    const valid = !this.invalid &&
      Number.isFinite(expectedCalls) && expectedCalls >= 0 &&
      Number.isFinite(expectedTriangles) && expectedTriangles >= 0 &&
      mismatchCalls === 0 &&
      Math.abs(mismatchTriangles) < 1e-6;
    return {
      valid, totalCalls, totalTriangles,
      mismatchCalls, mismatchTriangles, groups,
    };
  }
}

/** Deep-copy a snapshot for publication/storage. */
export function copySceneDrawSnapshot(
  snap: SceneDrawSnapshot
): SceneDrawSnapshot {
  const groups = emptyGroups();
  for (const g of SCENE_DRAW_GROUPS) groups[g] = { ...snap.groups[g] };
  return { ...snap, groups };
}

/** Structural truth check: sums must match totals exactly. */
export function sceneDrawSnapshotIsExact(
  snap: SceneDrawSnapshot | null | undefined
): boolean {
  if (!snap || snap.valid !== true) return false;
  if (!Number.isInteger(snap.totalCalls) || snap.totalCalls < 0) return false;
  if (!Number.isFinite(snap.totalTriangles) ||
      snap.totalTriangles < 0) return false;
  if (snap.mismatchCalls !== 0 ||
      Math.abs(snap.mismatchTriangles) >= 1e-6) return false;
  let calls = 0;
  let triangles = 0;
  for (const g of SCENE_DRAW_GROUPS) {
    const t = snap.groups?.[g];
    if (!t || !Number.isInteger(t.calls) || t.calls < 0 ||
        !Number.isFinite(t.triangles) || t.triangles < 0 ||
        !Number.isInteger(t.objects) || t.objects < 0 ||
        t.objects > t.calls) return false;
    calls += t.calls;
    triangles += t.triangles;
  }
  return calls === snap.totalCalls &&
    Math.abs(triangles - snap.totalTriangles) < 1e-6;
}
