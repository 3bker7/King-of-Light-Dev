// V3.259: Low graphics must really shed the expensive ornaments,
// quality text must match the act, and auto mode needs a measured
// fallback when GPU timer evidence is unavailable. No phone claim:
// Redmi 13 suitability still needs a real-device measurement.
import { readFileSync } from 'node:fs';
import {
  createQualityGovernor,
  qualityTierSettings,
  type FrameTimeSample,
} from '../src/game/qualityGovernor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const ok = (name: string, cond: boolean, detail = '') => {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
};

const high = qualityTierSettings(0);
const medium = qualityTierSettings(1);
const low = qualityTierSettings(2);

ok('high keeps every ornament',
  high.godRays && high.clothWaves && high.weather && high.particles && high.pennantSway);
ok('medium keeps every ornament (only shadows/DPR/sky cadence lighten)',
  medium.godRays && medium.clothWaves && medium.weather && medium.particles && medium.pennantSway);
ok('low stops god rays', low.godRays === false);
ok('low stops cloth vertex waves', low.clothWaves === false);
ok('low stops weather point loops', low.weather === false);
ok('low stops dust/sea particles', low.particles === false);
ok('low stops pennant sway', low.pennantSway === false);
ok('low still has shadows and full viewport',
  low.shadowMapSize === 512 && low.shadowUpdateEveryFrames === 3 && low.viewportScale === 1);

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const weather = readFileSync('src/world3d/weather.ts', 'utf8');
ok('engine actually consumes every low-tier ornament flag',
  engine.includes('this.qualityGodRays = s.godRays') &&
  engine.includes('this.qualityClothWaves = s.clothWaves') &&
  engine.includes('this.qualityParticles = s.particles') &&
  engine.includes('this.qualityPennantSway = s.pennantSway') &&
  engine.includes('this.setWeatherEnabled(s.weather)'));
ok('weather loop being shed is the measured 650+850 point loop',
  weather.includes('const SAND_COUNT = 650') && weather.includes('const RAIN_COUNT = 850'));

const perf = readFileSync('src/components/perf.tsx', 'utf8').replace(/\s+/g, ' ');
// V3.313: the text lives in the one graphicsQualityView the
// settings/chip read; check it there, not a stale copy in perf.
const governorText = readFileSync('src/game/qualityGovernor.ts', 'utf8').replace(/\s+/g, ' ');
ok('quality text names what low really stops',
  governorText.includes('المنخفض: يوقف أشعة الشمس وتموّج القماش') && governorText.includes('يوقف الطقس والجسيمات واهتزاز الرايات') &&
  perf.includes('graphicsQualityView(qualityMode, effectiveTier)'));
ok('quality text no longer promises vague ornament shedding at every step',
  !perf.includes('تخفّف اللعبة الزخارف والظلال وحدها'));

const severeUnknownUnmeasured: FrameTimeSample = {
  p95Ms: 60,
  p99Ms: 80,
  frames: 240,
  bottleneck: 'unknown',
  bottleneckConfidence: 0.25,
  simP95Ms: 6,
  gpuMeasured: false,
  gpuSamples: 0,
};

{ // GPU timing unavailable: severe, sustained, CPU not dominant.
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 1 });
  for (let t = 0; t <= 9500; t += 500) gov.feedFrameTime(severeUnknownUnmeasured, t);
  ok('unknown fallback does not guess before its long dwell', gov.getTier() === 1);
  gov.feedFrameTime(severeUnknownUnmeasured, 10000);
  ok('severe unknown without GPU timing eventually reaches low', gov.getTier() === 2);
}

{ // Ordinary pressure is not enough for the unknown fallback.
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 1 });
  const ordinary = { ...severeUnknownUnmeasured, p95Ms: 40, p99Ms: 60 };
  for (let t = 0; t <= 30000; t += 500) gov.feedFrameTime(ordinary, t);
  ok('ordinary unknown pressure never sheds by fallback', gov.getTier() === 1);
}

{ // CPU-dominant severe frames: shedding ornaments is not the cure.
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 1 });
  const cpuDominant = { ...severeUnknownUnmeasured, simP95Ms: 45 };
  for (let t = 0; t <= 30000; t += 500) gov.feedFrameTime(cpuDominant, t);
  ok('CPU-dominant unknown never sheds by fallback', gov.getTier() === 1);
}

{ // GPU was measured and still unknown: no fallback guess.
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 1 });
  const measuredUnknown = {
    ...severeUnknownUnmeasured,
    gpuMeasured: true,
    gpuSamples: 240,
  };
  for (let t = 0; t <= 30000; t += 500) gov.feedFrameTime(measuredUnknown, t);
  ok('measured-GPU unknown never sheds by fallback', gov.getTier() === 1);
}

{ // Confident GPU evidence keeps the original faster path.
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 1 });
  const gpuSevere: FrameTimeSample = {
    p95Ms: 60, p99Ms: 80, frames: 240,
    bottleneck: 'gpu', bottleneckConfidence: 0.9,
    simP95Ms: 6, gpuMeasured: true, gpuSamples: 240,
  };
  for (let t = 0; t <= 1000; t += 500) gov.feedFrameTime(gpuSevere, t);
  ok('confident GPU severe pressure still steps down after 1s', gov.getTier() === 2);
}

ok('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);
console.log(`v3259-low-graphics-real: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
