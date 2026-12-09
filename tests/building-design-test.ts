import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateSkyState } from '../src/world3d/skyCycle';

const noon = evaluateSkyState(12 * 3600);
assert.ok(noon.sunIntensity / noon.hemiIntensity >= 3.8, 'noon sun/hemi contrast');
assert.ok(noon.exposure <= 1.09, 'noon exposure preserves contrast');
assert.ok(noon.envIntensity <= 0.85, 'environment does not wash buildings');

const textures = readFileSync(new URL('../src/world3d/textures.ts', import.meta.url), 'utf8');
for (const hex of ['#DFC49C', '#A94F32', '#6F6A61', '#A98245']) {
  assert.ok(textures.includes(hex), `rich building texture ${hex}`);
}
const buildings = readFileSync(new URL('../src/world3d/buildings.ts', import.meta.url), 'utf8');
for (const hex of ['0xffe0b8', '0xffd2b8', '0xd8e2e8', '0x0f766e', '0xb91c1c']) {
  assert.ok(buildings.includes(hex), `rich building tint ${hex}`);
}
console.log('building-design 12/12');
