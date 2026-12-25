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

export type SceneDrawPass = 'shadowPass' | 'mainPass';

export const SCENE_DRAW_PASSES: readonly SceneDrawPass[] = [
  'shadowPass', 'mainPass',
];

export interface SceneDrawPassTotals {
  totalCalls: number;
  totalTriangles: number;
  groups: Record<SceneDrawGroup, SceneDrawGroupTotals>;
  /** V3.2720: static split by owner for this pass. */
  staticOwners: Record<StaticDrawOwner, SceneDrawOwnerTotals>;
}

/** V3.2720 static owners: the 12 static roots tagged in
 *  WorldEngine.tagSceneDrawRoots, plus neighbour kingdom
 *  and decree banner tagged at their build sites, plus
 *  'other' for a static draw whose nearest static tag
 *  names no owner (never guessed). */
export type StaticDrawOwner =
  | 'wilderness' | 'provinceRoads' | 'boundary'
  | 'buildings' | 'provinceDress' | 'camp'
  | 'privatePennant' | 'bankPennant' | 'embassy'
  | 'bridge' | 'streetLamps' | 'cemetery'
  | 'neighbour' | 'decreeBanner' | 'other';

/** Owner totals carry calls/triangles only: per-owner
 *  object Sets (45 cleared per frame) cost GC on the
 *  owner's phone for weak information; objects stay at
 *  group level. */
export interface SceneDrawOwnerTotals {
  calls: number;
  triangles: number;
}

export const STATIC_DRAW_OWNERS: readonly StaticDrawOwner[] = [
  'wilderness', 'provinceRoads', 'boundary', 'buildings',
  'provinceDress', 'camp', 'privatePennant', 'bankPennant',
  'embassy', 'bridge', 'streetLamps', 'cemetery',
  'neighbour', 'decreeBanner', 'other',
];

export interface SceneDrawSnapshot {
  valid: boolean;
  totalCalls: number;
  totalTriangles: number;
  /** Group-sum minus renderer.info for the same frame. */
  mismatchCalls: number;
  mismatchTriangles: number;
  groups: Record<SceneDrawGroup, SceneDrawGroupTotals>;
  /** V3.2720: static split by owner; sums reconstruct
   *  groups.static exactly or the frame is invalid. */
  staticOwners: Record<StaticDrawOwner, SceneDrawOwnerTotals>;
  /** V3.2702: the same frame split by render pass.
   *  shadowPass + mainPass equals groups per group and
   *  the renderer.info totals, or the frame is invalid.
   *  One renderer.render() runs both passes, so the
   *  combined shadow-frame snapshot alone cannot name
   *  which pass owns the work. */
  passes: Record<SceneDrawPass, SceneDrawPassTotals>;
}

const TAG_KEY = 'noorSceneDrawGroup';
const OWNER_KEY = 'noorStaticDrawOwner';

function isStaticDrawOwner(v: unknown): v is StaticDrawOwner {
  return typeof v === 'string' &&
    (STATIC_DRAW_OWNERS as readonly string[]).includes(v);
}

function isSceneDrawGroup(v: unknown): v is SceneDrawGroup {
  return v === 'terrain' || v === 'static' ||
    v === 'population' || v === 'effects' ||
    v === 'unclassified';
}

/** Tag a scene root. Descendants inherit it unless a nearer
 *  root carries its own tag (mixed neighbour kingdoms). */
export function tagSceneDrawGroup(
  object: { userData: Record<string, unknown> },
  group: SceneDrawGroup,
  owner?: StaticDrawOwner
): void {
  if (!object || !isSceneDrawGroup(group)) return;
  object.userData[TAG_KEY] = group;
  // V3.2720: owner lives on the same node as the group
  // tag and only for static; retagging clears a stale
  // owner instead of leaking it into the new group.
  if (group === 'static' && isStaticDrawOwner(owner) &&
      owner !== 'other') {
    object.userData[OWNER_KEY] = owner;
  } else {
    delete object.userData[OWNER_KEY];
  }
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

/** V3.2720: owner of a static draw. Owner tags live
 *  ONLY on the 14 roots; nested static tags (a bridge
 *  mesh, neighbour wilderness/buildings) carry no owner
 *  and the walk continues past them to the owner root —
 *  so a neighbour's bridge counts to neighbour, not
 *  bridge. A nearer non-static tag (neighbour terrain/
 *  water/people inside the neighbour root) has no static
 *  owner, and the walk never continues past a non-static
 *  tag above a static one. Static with no owner root
 *  above it is honestly 'other'. No caching on the
 *  object: reparenting (fading province dress/roads to
 *  effects) must reclassify immediately. */
export function sceneDrawOwnerOf(
  object: unknown
): StaticDrawOwner | null {
  let cur: any = object;
  let sawStatic = false;
  while (cur) {
    const tag = cur.userData?.[TAG_KEY];
    if (isSceneDrawGroup(tag)) {
      if (!sawStatic) {
        if (tag !== 'static') return null;
        sawStatic = true;
      } else if (tag !== 'static') {
        return 'other';
      }
      const owner = cur.userData?.[OWNER_KEY];
      if (isStaticDrawOwner(owner)) return owner;
    }
    cur = cur.parent;
  }
  return sawStatic ? 'other' : null;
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

function emptyOwners():
  Record<StaticDrawOwner, SceneDrawOwnerTotals> {
  const out = {} as Record<StaticDrawOwner, SceneDrawOwnerTotals>;
  for (const o of STATIC_DRAW_OWNERS) {
    out[o] = { calls: 0, triangles: 0 };
  }
  return out;
}

function emptyPasses(): Record<SceneDrawPass, SceneDrawPassTotals> {
  return {
    shadowPass: {
      totalCalls: 0, totalTriangles: 0,
      groups: emptyGroups(), staticOwners: emptyOwners(),
    },
    mainPass: {
      totalCalls: 0, totalTriangles: 0,
      groups: emptyGroups(), staticOwners: emptyOwners(),
    },
  };
}

export class SceneDrawAttribution {
  private groups = emptyGroups();
  private passes = emptyPasses();
  private seen: Record<SceneDrawGroup, Set<unknown>> = {
    terrain: new Set(), static: new Set(),
    population: new Set(), effects: new Set(),
    unclassified: new Set(),
  };
  private owners = emptyOwners();
  private passSeen: Record<
    SceneDrawPass, Record<SceneDrawGroup, Set<unknown>>> = {
    shadowPass: {
      terrain: new Set(), static: new Set(),
      population: new Set(), effects: new Set(),
      unclassified: new Set(),
    },
    mainPass: {
      terrain: new Set(), static: new Set(),
      population: new Set(), effects: new Set(),
      unclassified: new Set(),
    },
  };
  private invalid = false;

  beginFrame(): void {
    for (const g of SCENE_DRAW_GROUPS) {
      const t = this.groups[g];
      t.calls = 0; t.triangles = 0; t.objects = 0;
      this.seen[g].clear();
    }
    for (const o of STATIC_DRAW_OWNERS) {
      const t = this.owners[o];
      t.calls = 0; t.triangles = 0;
    }
    for (const p of SCENE_DRAW_PASSES) {
      const pass = this.passes[p];
      pass.totalCalls = 0;
      pass.totalTriangles = 0;
      for (const g of SCENE_DRAW_GROUPS) {
        const t = pass.groups[g];
        t.calls = 0; t.triangles = 0; t.objects = 0;
        this.passSeen[p][g].clear();
      }
      for (const o of STATIC_DRAW_OWNERS) {
        const t = pass.staticOwners[o];
        t.calls = 0; t.triangles = 0;
      }
    }
    this.invalid = false;
  }

  /** A diagnostic failure must never break rendering; it
   *  invalidates this frame's evidence instead. */
  noteInvalid(): void { this.invalid = true; }

  recordDraw(
    object: any, geometry: any, material: any, group: any,
    pass: SceneDrawPass = 'mainPass'
  ): boolean {
    if (pass !== 'shadowPass' && pass !== 'mainPass') {
      this.invalid = true;
      return false;
    }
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
    const passTotals = this.passes[pass];
    passTotals.totalCalls += 1;
    passTotals.totalTriangles += triangles;
    const passGroup = passTotals.groups[bucket];
    passGroup.calls += 1;
    passGroup.triangles += triangles;
    this.passSeen[pass][bucket].add(object);
    passGroup.objects = this.passSeen[pass][bucket].size;
    if (bucket === 'static') {
      const owner = sceneDrawOwnerOf(object) ?? 'other';
      const ot = this.owners[owner];
      ot.calls += 1;
      ot.triangles += triangles;
      const pot = passTotals.staticOwners[owner];
      pot.calls += 1;
      pot.triangles += triangles;
    }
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
    const passes = emptyPasses();
    let passCalls = 0;
    let passTriangles = 0;
    let passGroupsExact = true;
    for (const p of SCENE_DRAW_PASSES) {
      passes[p].totalCalls = this.passes[p].totalCalls;
      passes[p].totalTriangles = this.passes[p].totalTriangles;
      passCalls += passes[p].totalCalls;
      passTriangles += passes[p].totalTriangles;
      for (const g of SCENE_DRAW_GROUPS) {
        passes[p].groups[g] = { ...this.passes[p].groups[g] };
      }
      for (const o of STATIC_DRAW_OWNERS) {
        passes[p].staticOwners[o] =
          { ...this.passes[p].staticOwners[o] };
      }
    }
    for (const g of SCENE_DRAW_GROUPS) {
      if (passes.shadowPass.groups[g].calls +
            passes.mainPass.groups[g].calls !== groups[g].calls ||
          Math.abs(passes.shadowPass.groups[g].triangles +
            passes.mainPass.groups[g].triangles -
            groups[g].triangles) >= 1e-6) {
        passGroupsExact = false;
      }
    }
    // V3.2720: owner sums must reconstruct static exactly,
    // combined and per pass, and pass owners must
    // reconstruct each combined owner.
    const staticOwners = emptyOwners();
    let ownersExact = true;
    let ownerCalls = 0, ownerTriangles = 0;
    for (const o of STATIC_DRAW_OWNERS) {
      staticOwners[o] = { ...this.owners[o] };
      ownerCalls += staticOwners[o].calls;
      ownerTriangles += staticOwners[o].triangles;
      if (passes.shadowPass.staticOwners[o].calls +
            passes.mainPass.staticOwners[o].calls !==
            staticOwners[o].calls ||
          Math.abs(passes.shadowPass.staticOwners[o].triangles +
            passes.mainPass.staticOwners[o].triangles -
            staticOwners[o].triangles) >= 1e-6) {
        ownersExact = false;
      }
    }
    if (ownerCalls !== groups.static.calls ||
        Math.abs(ownerTriangles - groups.static.triangles) >= 1e-6) {
      ownersExact = false;
    }
    for (const p of SCENE_DRAW_PASSES) {
      let pc = 0, pt = 0;
      for (const o of STATIC_DRAW_OWNERS) {
        pc += passes[p].staticOwners[o].calls;
        pt += passes[p].staticOwners[o].triangles;
      }
      if (pc !== passes[p].groups.static.calls ||
          Math.abs(pt - passes[p].groups.static.triangles) >= 1e-6) {
        ownersExact = false;
      }
    }
    const mismatchCalls = totalCalls - expectedCalls;
    const mismatchTriangles = totalTriangles - expectedTriangles;
    const valid = !this.invalid && passGroupsExact &&
      ownersExact &&
      passCalls === totalCalls &&
      Math.abs(passTriangles - totalTriangles) < 1e-6 &&
      Number.isFinite(expectedCalls) && expectedCalls >= 0 &&
      Number.isFinite(expectedTriangles) && expectedTriangles >= 0 &&
      mismatchCalls === 0 &&
      Math.abs(mismatchTriangles) < 1e-6;
    return {
      valid, totalCalls, totalTriangles,
      mismatchCalls, mismatchTriangles, groups,
      staticOwners, passes,
    };
  }
}

/** Deep-copy a snapshot for publication/storage. */
export function copySceneDrawSnapshot(
  snap: SceneDrawSnapshot
): SceneDrawSnapshot {
  const groups = emptyGroups();
  for (const g of SCENE_DRAW_GROUPS) groups[g] = { ...snap.groups[g] };
  const staticOwners = emptyOwners();
  for (const o of STATIC_DRAW_OWNERS) {
    if (snap.staticOwners?.[o]) {
      staticOwners[o] = { ...snap.staticOwners[o] };
    }
  }
  const passes = emptyPasses();
  for (const p of SCENE_DRAW_PASSES) {
    const src = snap.passes?.[p];
    if (!src) continue;
    passes[p].totalCalls = src.totalCalls;
    passes[p].totalTriangles = src.totalTriangles;
    for (const g of SCENE_DRAW_GROUPS) {
      passes[p].groups[g] = { ...src.groups[g] };
    }
    for (const o of STATIC_DRAW_OWNERS) {
      if (src.staticOwners?.[o]) {
        passes[p].staticOwners[o] = { ...src.staticOwners[o] };
      }
    }
  }
  return { ...snap, groups, staticOwners, passes };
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
  if (calls !== snap.totalCalls ||
      Math.abs(triangles - snap.totalTriangles) >= 1e-6) return false;
  // V3.2702: pass split must reconstruct the combined
  // groups and totals exactly, per group.
  let passCalls = 0;
  let passTriangles = 0;
  for (const p of SCENE_DRAW_PASSES) {
    const pass = snap.passes?.[p];
    if (!pass || !Number.isInteger(pass.totalCalls) ||
        pass.totalCalls < 0 ||
        !Number.isFinite(pass.totalTriangles) ||
        pass.totalTriangles < 0) return false;
    let groupCalls = 0;
    let groupTriangles = 0;
    for (const g of SCENE_DRAW_GROUPS) {
      const t = pass.groups?.[g];
      if (!t || !Number.isInteger(t.calls) || t.calls < 0 ||
          !Number.isFinite(t.triangles) || t.triangles < 0 ||
          !Number.isInteger(t.objects) || t.objects < 0 ||
          t.objects > t.calls) return false;
      groupCalls += t.calls;
      groupTriangles += t.triangles;
    }
    if (groupCalls !== pass.totalCalls ||
        Math.abs(groupTriangles - pass.totalTriangles) >= 1e-6) {
      return false;
    }
    passCalls += pass.totalCalls;
    passTriangles += pass.totalTriangles;
  }
  for (const g of SCENE_DRAW_GROUPS) {
    if (snap.passes.shadowPass.groups[g].calls +
          snap.passes.mainPass.groups[g].calls !==
          snap.groups[g].calls ||
        Math.abs(snap.passes.shadowPass.groups[g].triangles +
          snap.passes.mainPass.groups[g].triangles -
          snap.groups[g].triangles) >= 1e-6) return false;
  }
  // V3.2720: owner split must reconstruct static exactly.
  const ownerTotalsOk = (
    rec: Record<StaticDrawOwner, SceneDrawOwnerTotals> | undefined,
    statik: SceneDrawGroupTotals
  ): boolean => {
    if (!rec) return false;
    let c = 0, t = 0;
    for (const o of STATIC_DRAW_OWNERS) {
      const v = rec[o];
      if (!v || !Number.isInteger(v.calls) || v.calls < 0 ||
          !Number.isFinite(v.triangles) || v.triangles < 0) {
        return false;
      }
      c += v.calls; t += v.triangles;
    }
    return c === statik.calls &&
      Math.abs(t - statik.triangles) < 1e-6;
  };
  if (!ownerTotalsOk(snap.staticOwners, snap.groups.static)) {
    return false;
  }
  for (const p of SCENE_DRAW_PASSES) {
    if (!ownerTotalsOk(snap.passes[p].staticOwners,
        snap.passes[p].groups.static)) return false;
  }
  for (const o of STATIC_DRAW_OWNERS) {
    if (snap.passes.shadowPass.staticOwners[o].calls +
          snap.passes.mainPass.staticOwners[o].calls !==
          snap.staticOwners[o].calls ||
        Math.abs(snap.passes.shadowPass.staticOwners[o].triangles +
          snap.passes.mainPass.staticOwners[o].triangles -
          snap.staticOwners[o].triangles) >= 1e-6) return false;
  }
  return passCalls === snap.totalCalls &&
    Math.abs(passTriangles - snap.totalTriangles) < 1e-6;
}
