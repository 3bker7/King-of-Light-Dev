// Adaptive performance for weak phones + path-effects tick cache.
// Desktop measurements only; real weak-phone FPS still needs device proof.
import { readFileSync } from 'node:fs';
import {
  createQualityGovernor,
  initialTierForDevice,
  pixelRatioForTier,
} from '../src/game/qualityGovernor';
import {
  createKingdomPathState,
  evolveKingdomPathMonth,
  pathEffects,
} from '../src/game/pathMemory';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

check('desktop starts high', initialTierForDevice({ coarsePointer: false }) === 0);
check('ordinary touch phone starts low after Redmi 13 proof', initialTierForDevice({
  coarsePointer: true, hardwareConcurrency: 8, deviceMemoryGb: 6,
}) === 2);
check('weak phone starts low', initialTierForDevice({
  coarsePointer: true, hardwareConcurrency: 4, deviceMemoryGb: 6,
}) === 2);
check('low-memory phone starts low', initialTierForDevice({
  coarsePointer: true, hardwareConcurrency: 8, deviceMemoryGb: 2,
}) === 2);
check('medium touch resolution 1.5x', pixelRatioForTier(1, 2.75, true) === 1.5);
check('low tier keeps 1.15x clarity', pixelRatioForTier(2, 2.75, true) === 1.15);

{
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 2 });
  check('governor honours light initial tier', gov.getTier() === 2);
  for (let t = 0; t <= 13000; t += 500) gov.feed(60, t);
  check('governor earns quality back with headroom', gov.getTier() === 1, `tier=${gov.getTier()}`);
  for (let t = 14000; t <= 18000; t += 500) gov.feed(12, t);
  check('governor emergency-sheds to floor under load', gov.getTier() === 3, `tier=${gov.getTier()}`);
}

{
  let state = createKingdomPathState();
  for (let month = 1; month <= 36; month++) {
    state = evolveKingdomPathMonth(state, {
      taxMode: 'take', taxPercent: 10, grantsPaidGold: 0, taxWithheldGold: 40,
      exportUnits: 2600, importUnits: 0, privateBusinesses: 7, privateEmployees: 18,
      landApprovals: 1, landRejections: 0, monopolyShare: 0.1,
      specialization: { crops: 0.72, fish: 0.18 },
      welfareBuildings: 2, coerciveBuildings: 0, arrearsGold: 0,
      satisfaction: 80, borderOpen: true,
    }, month);
  }
  const once = pathEffects(state);
  const resources = ['crops', 'fish', 'wood', 'iron'] as const;
  check('cached path multipliers are identical to fresh derivation',
    resources.every((r) => once.productionMultiplier(r) === pathEffects(state).productionMultiplier(r)));
}

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
const production = readFileSync(new URL('../src/game/production.ts', import.meta.url), 'utf8');
const chains = readFileSync(new URL('../src/game/chains.ts', import.meta.url), 'utf8');
check('world chunk is lazy-loaded', app.includes("const WorldCanvas = lazy("));
check('touch shadow map refreshes every second frame',
  engine.includes('this.renderer.shadowMap.autoUpdate = !this.coarsePointer') &&
  engine.includes('this.renderer.shadowMap.needsUpdate = this.qualityFrameCount % 2 === 0'));
check('people animation updates every rendered frame',
  engine.includes('this.peopleAgents.update(dt)') &&
  !engine.includes('peopleUpdateEvery'));
check('production derives path effects once per tick',
  (production.match(/pathEffects\(kingdomPath\)/g) ?? []).length === 1);
check('chains derives path effects once per tick',
  (chains.match(/pathEffects\(input\.kingdomPath\)/g) ?? []).length === 1);
check('adaptive tiers do not hide people or buildings',
  !engine.includes('peopleAgents.group.visible = false') &&
  !engine.includes('buildingsGroup.visible = false'));

{
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 1 });
  gov.feed(16, 0); gov.feed(16, 500); gov.feed(16, 1000);
  check('16 FPS emergency reaches floor within 1s', gov.getTier() === 3, `tier=${gov.getTier()}`);
}
const topBar = readFileSync(new URL('../src/components/TopBar.tsx', import.meta.url), 'utf8');
check('phone menu is compact', topBar.includes('max-lg:w-[min(200px,72vw)]') && topBar.includes('max-sm:portrait:max-h-[62dvh]') && topBar.includes('max-lg:max-h-[calc(100dvh-186px)]'));
check('citizen shadows shed below high tier', engine.includes('applyCitizenShadowTier'));
{
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 2 });
  for (let t = 0; t <= 9000; t += 500) gov.feed(32, t, 36);
  check('stable 32 FPS earns one visual tier up', gov.getTier() === 1, `tier=${gov.getTier()}`);
  for (let t = 9500; t <= 16000; t += 500) gov.feed(t % 2000 === 0 ? 12 : 33, t, t % 2000 === 0 ? 84 : 36);
  check('isolated dips do not oscillate quality', gov.getTier() === 1, `tier=${gov.getTier()}`);
}
check('periodic save is deferred to idle time', app.includes('requestIdleCallback') && app.includes('scheduleIdleSave'));
console.log(`adaptive-performance: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
