// No-repeat gate (owner Redmi 13, 2026-12-09): citizens collided at
// 40 FPS and low-tier rendering was visibly blurry. This probe pins
// head-on avoidance (without freezing) and minimum visual resolution.
import { computeVisionSteer } from '../src/world3d/streetPathing';
import { pixelRatioForTier, qualityTierSettings } from '../src/game/qualityGovernor';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

// Two walkers head-on in a street, both steering every frame at 40 FPS.
{
  let ax = -6, az = 0, bx = 6, bz = 0.15;
  let minD = Infinity;
  let travelled = 0;
  const dt = 1 / 40;
  const speed = 2.25;
  for (let i = 0; i < 240; i++) {
    const bodies = [
      { id: 1, x: ax, z: az, headingX: 1, headingZ: 0 },
      { id: 2, x: bx, z: bz, headingX: -1, headingZ: 0 },
    ];
    const sa = computeVisionSteer(ax, az, 1, 0, bodies, 1, 1);
    const sb = computeVisionSteer(bx, bz, -1, 0, bodies, 2, 1);
    ax += sa.x * speed * dt; az += sa.z * speed * dt;
    bx += sb.x * speed * dt; bz += sb.z * speed * dt;
    travelled += speed * dt;
    minD = Math.min(minD, Math.hypot(ax - bx, az - bz));
    if (ax > 7 && bx < -7) break;
  }
  check('head-on walkers keep body clearance', minD >= 1.05, `minD=${minD.toFixed(2)}`);
  check('avoidance does not freeze movement', ax > 6.5 && bx < -6.5 && travelled > 10,
    `ax=${ax.toFixed(2)} bx=${bx.toFixed(2)} travelled=${travelled.toFixed(2)}`);
}

// A standing citizen directly ahead must be passed, not walked through.
{
  let x = -5, z = 0, minD = Infinity;
  const dt = 1 / 40;
  for (let i = 0; i < 220 && x < 6; i++) {
    const bodies = [
      { id: 1, x, z, headingX: 1, headingZ: 0 },
      { id: 2, x: 0, z: 0.1, headingX: 0, headingZ: 0 },
    ];
    const s = computeVisionSteer(x, z, 1, 0, bodies, 1, 1);
    x += s.x * 2.25 * dt; z += s.z * 2.25 * dt;
    minD = Math.min(minD, Math.hypot(x, z - 0.1));
  }
  check('standing citizen is passed with clearance', minD >= 1.0 && x >= 6,
    `minD=${minD.toFixed(2)} x=${x.toFixed(2)}`);
}

// Visual-quality floors: DPR >=95%/90% of baseline, shadows always.
check('medium touch resolution at least 1.425x (95% baseline)', pixelRatioForTier(1, 2.75, true) >= 1.4249,
  `got ${pixelRatioForTier(1, 2.75, true)}`);
check('low touch resolution at least 1.35x (90% baseline)', pixelRatioForTier(2, 2.75, true) >= 1.35,
  `got ${pixelRatioForTier(2, 2.75, true)}`);
check('low tier does not shrink viewport', qualityTierSettings(2).viewportScale === 1,
  `got ${qualityTierSettings(2).viewportScale}`);
check('low tier shadows exist', qualityTierSettings(2).shadowMapSize > 0,
  `got ${qualityTierSettings(2).shadowMapSize}`);

console.log(`collision-quality: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
