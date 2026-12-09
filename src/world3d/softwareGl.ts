// Software-WebGL classification (FPS 3 fix, 2026-12-09).
// ONLY a positively identified software renderer name counts.
// A failed probe (no context, exception, missing renderer string)
// is absence of evidence, never evidence of software rendering:
// misclassifying a real GPU disabled shadows/antialias, pinned
// DPR to 1 and forced an artificial per-frame delay.
export function isSoftwareRendererName(
  rendererName: string | null | undefined
): boolean {
  if (!rendererName) return false;
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
}
