// Triple-agreement dynamic quality gate (2026-12-09): exactly
// High/Medium/Low, decisions from frame-time p95/p99 (never an
// instantaneous FPS), hysteresis/cooldown, DPR floor Medium>=95%
// Low>=90% of baseline, shadows at every tier; Low sheds ornaments only.
import { readFileSync } from 'node:fs';
import {
  baselinePixelRatio,
  createQualityGovernor,
  initialTierForDevice,
  pixelRatioForTier,
  qualityTierSettings,
  QUALITY_TIER_COUNT,
  type QualityTier,
} from '../src/game/qualityGovernor';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
};

check('exactly three tiers', QUALITY_TIER_COUNT === 3);
for (const [tier, name] of [[0, 'high'], [1, 'medium'], [2, 'low']] as Array<[QualityTier, string]>) {
  const s = qualityTierSettings(tier);
  check(`${name}: shadows exist`, s.shadowMapSize > 0, `${s.shadowMapSize}`);
  check(`${name}: viewport never shrinks`, s.viewportScale === 1);
  if (tier < 2) {
    check(`${name}: ornaments kept`, s.godRays && s.clothWaves && s.weather && s.particles && s.pennantSway);
  } else {
    check('low: expensive ornaments really stop',
      !s.godRays && !s.clothWaves && !s.weather && !s.particles && !s.pennantSway);
  }
}
check('shadow sizes 2048/1024/512',
  [0, 1, 2].map((t) => qualityTierSettings(t as QualityTier).shadowMapSize).join('/') === '2048/1024/512');
check('shadow cadence 1/2/3',
  [0, 1, 2].map((t) => qualityTierSettings(t as QualityTier).shadowUpdateEveryFrames).join('/') === '1/2/3');

for (const [dpr, coarse] of [[2.75, true], [2, true], [1.5, true], [1, true], [2, false], [3, false]] as Array<[number, boolean]>) {
  const base = baselinePixelRatio(dpr, coarse);
  check(`DPR floor dpr=${dpr} coarse=${coarse}`,
    pixelRatioForTier(0, dpr, coarse) === base &&
    pixelRatioForTier(1, dpr, coarse) >= base * 0.95 - 1e-9 &&
    pixelRatioForTier(2, dpr, coarse) >= base * 0.9 - 1e-9 &&
    pixelRatioForTier(2, dpr, coarse) >= 1);
}
check('touch medium DPR 1.425 (95% of 1.5)', Math.abs(pixelRatioForTier(1, 2.75, true) - 1.425) < 1e-9);
check('touch low DPR 1.35 (90% of 1.5)', Math.abs(pixelRatioForTier(2, 2.75, true) - 1.35) < 1e-9);

check('desktop starts high', initialTierForDevice({ coarsePointer: false }) === 0);
check('ordinary touch starts medium', initialTierForDevice({ coarsePointer: true, hardwareConcurrency: 8, deviceMemoryGb: 6 }) === 1);
check('weak touch starts low', initialTierForDevice({ coarsePointer: true, hardwareConcurrency: 4 }) === 2);

const pressure = { p50Ms: 28, p95Ms: 40, p99Ms: 60, worstMs: 90, frames: 240, bottleneck: 'gpu' as const, bottleneckConfidence: 0.9 };
const severe = { p50Ms: 40, p95Ms: 60, p99Ms: 80, worstMs: 120, frames: 240, bottleneck: 'gpu' as const, bottleneckConfidence: 0.9 };
const headroom = { p50Ms: 12, p95Ms: 16, p99Ms: 25, worstMs: 40, frames: 240, bottleneck: 'unknown' as const, bottleneckConfidence: 0.25 };
const deadBand = { p50Ms: 20, p95Ms: 28, p99Ms: 44, worstMs: 60, frames: 240, bottleneck: 'mixed' as const, bottleneckConfidence: 0.7 };

{ // sustained pressure steps down one tier after dwell, cooldown blocks next
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 0 });
  for (let t = 0; t <= 1500; t += 500) gov.feedFrameTime(pressure, t);
  check('no step before dwell', gov.getTier() === 0);
  gov.feedFrameTime(pressure, 2000);
  check('sustained p95/p99 pressure steps to medium', gov.getTier() === 1);
  for (let t = 2500; t <= 6500; t += 500) gov.feedFrameTime(severe, t);
  check('cooldown blocks immediate second step', gov.getTier() === 1, `tier=${gov.getTier()}`);
  gov.feedFrameTime(severe, 7000);
  check('after cooldown severe pressure steps to low', gov.getTier() === 2);
  for (let t = 7500; t <= 20000; t += 500) gov.feedFrameTime(severe, t);
  check('low is the floor (no fourth tier)', gov.getTier() === 2);
}
{ // instantaneous FPS alone never decides: p95/p99 healthy, fps low
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 0 });
  for (let t = 0; t <= 10000; t += 500) gov.feed(12, t, 16, 25, 240, 'gpu', 0.9);
  check('low FPS with healthy p95/p99 does not shed quality', gov.getTier() === 0);
  const gov2 = createQualityGovernor({ mode: 'auto', initialTier: 0 });
  for (let t = 0; t <= 3000; t += 500) gov2.feed(90, t, 40, 60, 240, 'gpu', 0.9);
  check('high FPS with bad p95/p99 still steps down', gov2.getTier() === 1);
}
{ // headroom earns one tier up after long dwell; dead band holds
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 2 });
  for (let t = 0; t <= 9500; t += 500) gov.feedFrameTime(headroom, t);
  check('no step up before dwell', gov.getTier() === 2);
  gov.feedFrameTime(headroom, 10000);
  check('sustained headroom earns medium', gov.getTier() === 1);
  for (let t = 10500; t <= 30000; t += 500) gov.feedFrameTime(deadBand, t);
  check('dead band holds tier (hysteresis)', gov.getTier() === 1);
}
{ // alternating evidence never oscillates
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 1 });
  for (let t = 0; t <= 30000; t += 500) {
    gov.feedFrameTime(t % 2000 === 0 ? severe : headroom, t);
  }
  check('alternating samples do not oscillate', gov.getTier() === 1, `tier=${gov.getTier()}`);
}
{ // manual pins tier
  const gov = createQualityGovernor({ mode: 'low', initialTier: 0 });
  for (let t = 0; t <= 20000; t += 500) gov.feedFrameTime(headroom, t);
  check('manual low stays pinned', gov.getTier() === 2);
}

const app = readFileSync('src/App.tsx', 'utf8');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
check('App feeds frame-time percentiles to governor',
  app.includes('governor.feedFrameTime(stats, performance.now())'));
check('engine shadow cadence from tier', engine.includes('qualityShadowUpdateEveryFrames'));
check('engine never disables shadows by tier', !engine.includes('shadowMapSize === 0'));
check('citizen shadows at every tier', engine.includes('citizen shadows at every tier'));
check('no tier hides people/buildings',
  !engine.includes('peopleAgents.group.visible = false') &&
  !engine.includes('buildingsGroup.visible = false'));

console.log(`dynamic-quality: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
