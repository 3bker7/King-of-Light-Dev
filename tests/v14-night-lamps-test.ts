// V1.4 dev-only (owner 2026-12-10 11:24, phone screenshot 12:32 am):
// «ارض عامله ليه كده وكمان مفيش عواميد نور» — night ground was deep
// unnatural blue and no lamp posts / warm pools were visible on the
// Redmi 13. Lamp posts used MeshStandardMaterial, the same program
// the phone GPU drops for building/people bodies (V1.1 fix), and the
// night palette was saturated blue over sand.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { evaluateSkyState } from '../src/world3d/skyCycle';

let checks = 0;
const ok = (cond: boolean, msg: string) => { assert.ok(cond, msg); checks += 1; };

ok(/^V[1-9]\d*\.\d+$/.test(GAME_VERSION), `plain version V1.4+ (got ${GAME_VERSION})`);

// Natural night ground: palette must not be saturated blue. Warmth =
// red channel not far below blue on fog/sky/hemi-ground at full night,
// so sand reads as dark warm sand, not blue water.
const night = evaluateSkyState(32 * 60); // 00:32, owner's screenshot
const rgb = (hex: number) => [(hex >> 16) & 0xff, (hex >> 8) & 0xff, hex & 0xff];
for (const [name, hex] of [
  ['fog', night.fogColorHex],
  ['sky', night.skyColorHex],
  ['hemiSky', night.hemiSkyHex],
] as const) {
  const [r, , b] = rgb(hex);
  ok(b - r <= 28, `night ${name} not saturated blue (r=${r} b=${b})`);
}
const [gr, , gb] = rgb(night.hemiGroundHex);
ok(gr > gb, 'night hemi ground warm (sand bounce)');
ok(night.darkness === 1 && night.lampGlow === 1, 'full night, lamps full');
const noon = evaluateSkyState(12 * 3600);
ok(noon.lampGlow === 0, 'lamps off at noon, colours natural');
ok(Math.abs(noon.sunIntensity - 2.55) < 0.01, 'noon anchor untouched');

// Lamp posts guaranteed visible on touch: basic material path + a
// visible warm ground pool disc at night (not only a PointLight,
// whose pool the phone did not show).
const lampsSrc = readFileSync('src/world3d/streetLamps.ts', 'utf8');
ok(/MeshBasicMaterial/.test(lampsSrc), 'lamp posts have basic-material path');
ok(/pool/i.test(lampsSrc), 'lamp warm ground pool disc exists');
const engineSrc = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(/new StreetLampsManager\(this\.coarsePointer\)/.test(engineSrc),
  'engine passes touch flag to lamps');

const { StreetLampsManager } = await import('../src/world3d/streetLamps');
const lamps: any = new (StreetLampsManager as any)(true);
const fakeCubes: any[] = [];
for (let i = 0; i < 9; i++) {
  fakeCubes.push({
    id: i, row: Math.floor(i / 3), col: i % 3,
    owner: 'player', isRocky: false, themeId: null, secondThemeId: null,
  });
}
lamps.sync(fakeCubes, [], 45, 45);
ok(lamps.getLampCount() === 1, 'one lamp post on 9 lands (floor(9/6)=1, V3.1058)');
const meshes: any[] = [];
lamps.group.traverse((o: any) => { if (o.isMesh) meshes.push(o); });
ok(meshes.length > 0 && meshes.every((m) => m.material?.isMeshBasicMaterial),
  'touch lamp meshes all basic material (phone-guaranteed)');
lamps.updateGlow(1);
const pools = meshes.filter((m) => m.name === 'lamp-pool-instances');
ok(pools.length === 1, 'warm pool instanced disc (1 lamp on 9 lands)');
// V3.2755: later deliberate law superseded the old >= 0.5 demand —
// V3.1058 clearly visible >= 0.4, V3.1256 softer natural <= 0.45.
ok(pools.every((p) => p.visible && p.material.opacity >= 0.4 &&
  p.material.opacity <= 0.45),
  'pools visible at night');
lamps.updateGlow(0);
ok(pools.every((p) => !p.visible || p.material.opacity === 0),
  'pools off by day');
lamps.dispose();

console.log(`v14-night-lamps ${checks}/${checks}`);
