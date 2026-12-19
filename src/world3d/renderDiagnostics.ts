/**
 * In-scene building render diagnostic (council merged audit
 * 2026-12-10). Headless tests prove building bodies are created;
 * only the live scene can prove they reach a draw call. WorldEngine
 * counts onBeforeRender on body meshes and publishes a snapshot
 * here; the Settings performance section renders it as one small
 * line a simulation (or a screenshot) can read. Purely local,
 * zero requests, no visual change to normal play.
 */
export interface FirstBodyDiagnostics {
  parentChain: string;
  parentVisible: boolean;
  matchingLayers: number;
  worldScale: [number, number, number];
  worldBoxMin: [number, number, number];
  worldBoxMax: [number, number, number];
  inFrustum: boolean;
}

export interface RenderDiagnostics {
  buildings: number;
  bodyMeshes: number;
  onBeforeRenderLastFrame: number;
  onBeforeRenderPerSecond: number;
  firstBody: FirstBodyDiagnostics | null;
  environmentPresent: boolean;
  environmentIntensity: number;
  shadowEnabled: boolean;
  shadowAutoUpdate: boolean;
  coarsePointer?: boolean;
  qualityTier?: number;
  softwareGl?: boolean;
  /** Actual renderer pixel ratio (not the device's): the quality
   *  governor lowers it, so the device value alone misdiagnoses
   *  a blurry picture. */
  pixelRatio?: number;
  darkness?: number;
  terrainTint?: number;
  basicTint?: number;
  waterTint?: number;
  skyPhase?: string;
  neighbourPeople?: number;
  neighbourMoved?: number;
  neighbourRoot0?: [number, number] | null;
  tickErrors?: number;
  presentedFrames?: number;
  renderSuspended?: boolean;
  publishedAtMs: number;
}

let latest: RenderDiagnostics | null = null;
// V3.50: mv is monotonic within the page session — an engine
// remount or stale publish must never reset the visit counter
// (live readings appeared to fall 9 -> 1).
let neighbourMovedFloor = 0;

export function publishRenderDiagnostics(snap: RenderDiagnostics): void {
  neighbourMovedFloor = Math.max(
    neighbourMovedFloor, snap.neighbourMoved ?? 0);
  latest = { ...snap, neighbourMoved: neighbourMovedFloor };
}

/** V3.50: light neighbour-only publish from the movement
 * heartbeat, so the visit banner stays fresh even when presented
 * frames are rare (full publish only ran after a rendered frame). */
export function publishNeighbourDiag(patch: {
  neighbourPeople: number;
  neighbourMoved: number;
  neighbourRoot0: [number, number] | null;
  tickErrors: number;
  presentedFrames: number;
  renderSuspended: boolean;
  publishedAtMs: number;
}): void {
  neighbourMovedFloor = Math.max(neighbourMovedFloor, patch.neighbourMoved);
  latest = {
    buildings: latest?.buildings ?? 0,
    bodyMeshes: latest?.bodyMeshes ?? 0,
    onBeforeRenderLastFrame: latest?.onBeforeRenderLastFrame ?? 0,
    onBeforeRenderPerSecond: latest?.onBeforeRenderPerSecond ?? 0,
    firstBody: latest?.firstBody ?? null,
    environmentPresent: latest?.environmentPresent ?? false,
    environmentIntensity: latest?.environmentIntensity ?? 0,
    shadowEnabled: latest?.shadowEnabled ?? false,
    shadowAutoUpdate: latest?.shadowAutoUpdate ?? false,
    coarsePointer: latest?.coarsePointer,
    qualityTier: latest?.qualityTier,
    softwareGl: latest?.softwareGl,
    pixelRatio: latest?.pixelRatio,
    darkness: latest?.darkness,
    terrainTint: latest?.terrainTint,
    basicTint: latest?.basicTint,
    waterTint: latest?.waterTint,
    skyPhase: latest?.skyPhase,
    ...patch,
    neighbourMoved: neighbourMovedFloor,
  };
}

export function getRenderDiagnostics(): RenderDiagnostics | null {
  return latest;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function formatRenderDiagnostics(
  snap: RenderDiagnostics | null
): string {
  if (!snap) return 'diag —';
  const f = snap.firstBody;
  const first = f
    ? ` ${f.parentChain} vis=${f.parentVisible ? 1 : 0} layers=${f.matchingLayers}` +
      ` scale=${f.worldScale.map(r2).join(',')}` +
      ` boxY=${r2(f.worldBoxMin[1])}..${r2(f.worldBoxMax[1])}` +
      ` frustum=${f.inFrustum ? 1 : 0}`
    : ' first=none';
  return (
    `diag b=${snap.buildings} meshes=${snap.bodyMeshes}` +
    ` obr=${snap.onBeforeRenderLastFrame} obr/s=${snap.onBeforeRenderPerSecond}` +
    `${first} env=${snap.environmentPresent ? 1 : 0}@${r2(snap.environmentIntensity)}` +
    ` shadow=${snap.shadowEnabled ? 1 : 0}/auto${snap.shadowAutoUpdate ? 1 : 0}` +
    ` touch=${snap.coarsePointer ? 1 : 0} tier=${snap.qualityTier ?? '-'} soft=${snap.softwareGl ? 1 : 0}` +
    ` dpr=${snap.pixelRatio ?? '-'} dark=${snap.darkness ?? '-'} phase=${snap.skyPhase ?? '-'}` +
    ` tint=${snap.terrainTint ?? '-'}/${snap.basicTint ?? '-'}/${snap.waterTint ?? '-'}` +
    ` nb=${snap.neighbourPeople ?? 0} mv=${r2(snap.neighbourMoved ?? 0)}` +
    ` p0=${snap.neighbourRoot0 ? snap.neighbourRoot0.map(r2).join(',') : '-'}` +
    ` err=${snap.tickErrors ?? 0}` +
    ` fr=${snap.presentedFrames ?? 0} susp=${snap.renderSuspended ? 1 : 0}`
  );
}
