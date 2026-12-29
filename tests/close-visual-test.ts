// No-repeat gate (close-visual, 2026-12-09): visual quality,
// collision and starting balance improved together, measurably,
// without hiding citizens/buildings or adding draw-call families.
// Baselines measured on the parent sandbox before the fix:
//   exact head-on (opposite lane seeds) minD 0.006u, perpendicular
//   crossing minD 0.000u, 4-way minD 0.029u, opposite lanes contact
//   (<1u) 20.92 pair-s, dense crossing contact 94.93 pair-s;
//   low-tier DPR 1.15, terrain anisotropy 8, starting gold 1,500.
// Run: ./node_modules/.bin/tsx tests/close-visual-test.ts
import { readFileSync } from 'node:fs';
import { computeVisionSteer } from '../src/world3d/streetPathing';
import { pixelRatioForTier, qualityTierSettings } from '../src/game/qualityGovernor';
import {
  STARTING_GOLD, STARTING_CROPS, STARTING_WATER, THEMES,
} from '../src/game/constants';
import { createFreshGameState, rollGenesisEndowment } from '../src/game/gameState';

let pass = 0, fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

interface Agent { x: number; z: number; dx: number; dz: number; speed?: number }
function sim(agents: Agent[], fps = 40, frames = 300) {
  const dt = 1 / fps;
  const a = agents.map((v, i) => ({ id: i + 1, ...v, speed: v.speed ?? 2.25 }));
  let minD = Infinity, contact = 0;
  for (let f = 0; f < frames; f++) {
    const bodies = a.map((v) => ({ id: v.id, x: v.x, z: v.z, headingX: v.dx, headingZ: v.dz }));
    // Alternate lane seeds: the pairing that used to crash head-on.
    const steers = a.map((v) =>
      computeVisionSteer(v.x, v.z, v.dx, v.dz, bodies, v.id, v.id % 2 ? 1 : -1));
    a.forEach((v, i) => { v.x += steers[i].x * v.speed * dt; v.z += steers[i].z * v.speed * dt; });
    for (let i = 0; i < a.length; i++)
      for (let j = i + 1; j < a.length; j++) {
        const d = Math.hypot(a[i].x - a[j].x, a[i].z - a[j].z);
        minD = Math.min(minD, d);
        if (d < 1.0) contact += dt;
      }
  }
  return { minD, contact, end: a };
}

const headOn = sim([{ x: -6, z: 0, dx: 1, dz: 0 }, { x: 6, z: 0, dx: -1, dz: 0 }]);
check('exact head-on, opposite seeds: clearance >= 1.05u', headOn.minD >= 1.05, `minD=${headOn.minD.toFixed(3)}`);
check('exact head-on: both arrive (no freeze)', headOn.end[0].x > 6.5 && headOn.end[1].x < -6.5);

const cross = sim([{ x: -6, z: 0, dx: 1, dz: 0 }, { x: 0, z: -6, dx: 0, dz: 1 }]);
check('perpendicular crossing: clearance >= 1.05u', cross.minD >= 1.05, `minD=${cross.minD.toFixed(3)}`);
check('perpendicular crossing: both arrive', cross.end[0].x > 6.5 && cross.end[1].z > 6.5);

const cross20 = sim([{ x: -6, z: 0, dx: 1, dz: 0 }, { x: 0, z: -6, dx: 0, dz: 1 }], 20, 150);
check('perpendicular crossing at 20 FPS: clearance >= 1.05u', cross20.minD >= 1.05, `minD=${cross20.minD.toFixed(3)}`);

const four = sim([
  { x: -6, z: 0, dx: 1, dz: 0 }, { x: 6, z: 0, dx: -1, dz: 0 },
  { x: 0, z: -6, dx: 0, dz: 1 }, { x: 0, z: 6, dx: 0, dz: -1 },
]);
check('4-way crossing: clearance >= 1.05u', four.minD >= 1.05, `minD=${four.minD.toFixed(3)}`);

const lanes = sim([-1.2, -0.4, 0.4, 1.2].flatMap((z) => [
  { x: -7, z, dx: 1, dz: 0 }, { x: 7, z: z + 0.2, dx: -1, dz: 0 },
]));
check('opposite lanes: contact < 8 pair-s (was 20.92)', lanes.contact < 8, `contact=${lanes.contact.toFixed(2)}`);
check('opposite lanes: nobody overlaps (<0.7u pair-s = 0 via minD)', lanes.minD >= 0.7, `minD=${lanes.minD.toFixed(3)}`);

// Visual quality: clarity up, nobody hidden, no new draw families.
check('low tier DPR >= 1.35 (90% of baseline)', pixelRatioForTier(2, 2.75, true) >= 1.35);
check('medium tier DPR >= 1.4249 (95% of baseline)', pixelRatioForTier(1, 2.75, true) >= 1.4249);
check('every tier full viewport',
  [0,1,2].every((t) => qualityTierSettings(t as any).viewportScale === 1));
const textures = readFileSync(new URL('../src/world3d/textures.ts', import.meta.url), 'utf8');
check('terrain anisotropy 16 (sand + bump, was 8)',
  (textures.match(/anisotropy = Math\.min\(16/g) ?? []).length >= 2);
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
const applyTier = engine.slice(engine.indexOf('public applyQualityTier'), engine.indexOf('private applyCitizenShadowTier'));
check('quality tiers hide no citizens/buildings',
  !/peopleAgents\.group\.visible\s*=\s*false|buildingsMap.*visible\s*=\s*false/.test(applyTier));

// Starting balance: less rich, costs meaningful, session one easy.
const bundle = THEMES.farm.cost + THEMES.well.cost + THEMES.house.cost + THEMES.sea.cost;
const dearest = Math.max(...Object.values(THEMES).map((t) => t.cost));
check('starting gold halved to 750', STARTING_GOLD === 750, `got ${STARTING_GOLD}`);
check('essential first bundle <= 20% of treasury (easy start)',
  bundle / STARTING_GOLD <= 0.2, `bundle=${bundle}`);
check('treasury still funds >= 5 essential bundles (mistakes ok)',
  STARTING_GOLD / bundle >= 5, `ratio=${(STARTING_GOLD / bundle).toFixed(1)}`);
check('dearest building >= 35% of treasury (cost is a decision)',
  dearest / STARTING_GOLD >= 0.35, `dearest=${dearest}`);
check('food/water buffer untouched (10 days for 10 citizens)',
  STARTING_CROPS === 100 && STARTING_WATER === 50);
let bandOk = true;
for (let seed = 1; seed <= 200; seed++) {
  const e = rollGenesisEndowment(seed);
  if (e.treasuryGold < 1200 || e.treasuryGold > 1800) bandOk = false;
}
check('seeded treasury band 1200-1800 for 200 seeds', bandOk);
const fresh = createFreshGameState(1_700_000_000_000);
check('fresh kingdom: 750 gold, satisfaction anchor 95, pop 10',
  fresh.gold === 750 && fresh.satisfaction === 95 && fresh.population === 10,
  `gold=${fresh.gold} sat=${fresh.satisfaction} pop=${fresh.population}`);
const seeded = createFreshGameState(1_700_000_000_000, 42);
check('seeded kingdom: gold in band, satisfaction anchor 95',
  seeded.gold >= 1200 && seeded.gold <= 1800 && seeded.satisfaction === 95,
  `gold=${seeded.gold} sat=${seeded.satisfaction}`);

console.log(`close-visual: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
