// V1.5 dev-only (owner 2026-12-10 11:52): V1.4 fast/light but ground
// has no detail, looks like flat white light, not realistic land, no
// effective colour contrast / light interaction.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { evaluateSkyState } from '../src/world3d/skyCycle';

let checks = 0;
const ok = (cond: boolean, msg: string) => { assert.ok(cond, msg); checks += 1; };

ok(/^V1\.[5-9]$/.test(GAME_VERSION), `plain version >= V1.5 (got ${GAME_VERSION})`);

const tex = readFileSync('src/world3d/textures.ts', 'utf8');
const sandRepeat = /tex\.repeat\.set\((\d+), \1\)/.exec(tex);
ok(!!sandRepeat && Number(sandRepeat[1]) >= 6 && Number(sandRepeat[1]) <= 12, // V1.6 supersedes: coarse = visible
  `sand detail repeats at ground scale, not washed (got ${sandRepeat?.[1]})`);
const bumpSection = tex.slice(tex.indexOf('createSandBumpTexture'));
const bumpRepeat = /tex\.repeat\.set\((\d+), \1\)/.exec(bumpSection);
ok(!!bumpRepeat && Number(bumpRepeat[1]) >= 6 && Number(bumpRepeat[1]) <= 12,
  `sand bump repeats with colour map (got ${bumpRepeat?.[1]})`);
// Contrast baked into the existing texture (no new texture/mesh cost):
ok(/rgba\(150, 132, 104, 0\.40\)/.test(tex), 'dark sand patches have real contrast (V1.9 neutral)');
ok(/rgba\(138, 120, 92, 0\.40\)/.test(tex), 'wind ripples have real contrast (V1.9 neutral)');

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const bumpScale = /bumpScale: ([\d.]+)/.exec(engine);
ok(!!bumpScale && Number(bumpScale[1]) >= 0.5,
  `terrain bump interacts with light (got ${bumpScale?.[1]})`);
const env = /terrainMaterial = new THREE\.MeshStandardMaterial\(\{([\s\S]*?)\}\);/.exec(engine);
ok(!!env && /envMapIntensity: 0\.[0-4]/.test(env[1]),
  'terrain env wash reduced so sun/moon contrast shows');
ok(/groundMottle/.test(engine), 'large-scale ground mottling breaks flat white');
ok(!/0xf2d492/.test(engine), 'owned tint no longer near-white wash');

const noon = evaluateSkyState(12 * 3600);
ok(Math.abs(noon.sunIntensity - 2.55) < 0.01, 'noon anchor untouched (speed/light balance kept)');
const night = evaluateSkyState(32 * 60);
ok(night.darkness === 1 && night.lampGlow === 1, 'night/lamps untouched');

console.log(`v15-ground-detail ${checks}/${checks}`);
