import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateSkyState } from '../src/world3d/skyCycle';
import { STRINGS } from '../src/game/strings';

const noon = evaluateSkyState(12 * 3600);
assert.ok(noon.sunIntensity / noon.hemiIntensity >= 3.8, 'noon sun/hemi contrast');
assert.ok(noon.exposure <= 1.09, 'noon exposure preserves contrast');
assert.ok(noon.envIntensity <= 0.85, 'environment does not wash buildings');

const textures = readFileSync(new URL('../src/world3d/textures.ts', import.meta.url), 'utf8');
for (const hex of ['#EBCB9E', '#B33A22', '#575149', '#B98A3E']) {
  assert.ok(textures.includes(hex), `rich building texture ${hex}`);
}
const buildings = readFileSync(new URL('../src/world3d/buildings.ts', import.meta.url), 'utf8');
for (const hex of ['0xffe0b8', '0xffd2b8', '0xd8e2e8', '0x0f766e', '0xb91c1c']) {
  assert.ok(buildings.includes(hex), `rich building tint ${hex}`);
}
const night = evaluateSkyState(4 * 60);
assert.ok(night.sunIntensity >= 0.45 && night.sunIntensity <= 0.60, 'night moonlight readable'); // V3.3090 owner 2026-12-29 kingdoms black: moonlit readable band
assert.ok(night.hemiIntensity >= 0.45 && night.hemiIntensity <= 0.55, 'night hemisphere readable'); // V3.3090
assert.ok(night.exposure >= 0.90 && night.exposure <= 1.0, 'night exposure readable'); // V3.3090
assert.ok(night.envIntensity >= 0.35 && night.envIntensity <= 0.45, 'night environment readable'); // V3.3090
assert.equal(STRINGS.inspector.secondsRemaining(57.333000000000003), '58 ثانية متبقية');
assert.equal(STRINGS.inspector.secondsRemaining(0.2), '1 ثانية متبقية');
assert.ok(Math.min((night.fogColorHex >> 16) & 0xff, (night.fogColorHex >> 8) & 0xff, night.fogColorHex & 0xff) >= 0x27, 'night fog not near-black'); // deliberate 0x272c33 palette
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
assert.ok(engine.includes('packedEarth.color.setRGB(decalTint'), 'unlit foundation tinted by darkness');
console.log('building-design 20/20');
