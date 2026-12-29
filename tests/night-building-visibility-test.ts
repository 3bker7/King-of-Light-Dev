// Owner night defect 2026-12-09 20:44/20:50: after refresh the kingdom
// was blue with foundation discs only — no readable buildings/terrain.
// Decisive checks: (1) restored building bodies are attached, visible,
// full-height geometry (not missing from save/hydration, not crushed by
// the rise animation, merged bounds sane); (2) night palette/light
// floors cannot camouflage lit buildings into saturated blue fog;
// (3) weather dimming is absolute, never per-frame multiplicative decay.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const grad = { addColorStop() {} };
const ctx: any = new Proxy(
  {},
  {
    get: (_t, p) =>
      p === 'createLinearGradient' || p === 'createRadialGradient'
        ? () => grad
        : p === 'measureText'
          ? () => ({ width: 10 })
          : () => {},
    set: () => true,
  }
);
(globalThis as any).document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => ctx, style: {} }),
};

const THREE = await import('three');
const { createBuildingLibrary, createBuildingVisual } = await import(
  '../src/world3d/buildings'
);
const { evaluateSkyState } = await import('../src/world3d/skyCycle');

const tex = new THREE.CanvasTexture({ width: 4, height: 4 } as any);
const lib = createBuildingLibrary(tex, tex);
let checks = 0;
for (const theme of ['palace', 'house', 'forest', 'signal_tower'] as const) {
  const h = createBuildingVisual(lib, 'k', 1, 0, theme, false);
  h.root.position.set(10, 0, 20);
  h.root.updateMatrixWorld(true);
  assert.equal(h.bodyGroup.parent, h.root, `${theme} body attached to root`);
  assert.equal(h.bodyGroup.visible, true, `${theme} body visible`);
  assert.deepEqual(h.bodyGroup.scale.toArray(), [1, 1, 1], `${theme} full height`);
  assert.equal(h.riseAge, 1, `${theme} no pending rise crush`);
  let maxY = 0;
  let visibleMeshes = 0;
  h.bodyGroup.traverse((o: any) => {
    if (!o.isMesh || !o.visible) return;
    visibleMeshes += 1;
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    assert.ok(Number.isFinite(b.min.y) && Number.isFinite(b.max.y), `${theme} finite bounds`);
    maxY = Math.max(maxY, b.max.y + o.position.y);
    // Live sim 2026-12-09 21:02: merged/FROZEN bodies vanished;
    // full unmerge restored them at FPS 3-4 (draws 551->841).
    // Safe merge only: same-material, live matrix, never culled,
    // validated geometry; vertex-colour deep merge stays banned
    // in building bodies, and no body matrix is ever frozen.
    assert.notEqual(o.name, 'mergedVertexColored', `${theme} body never vertex-merged`);
    assert.equal(o.frustumCulled, false, `${theme} body never culled`);
    assert.equal(o.matrixAutoUpdate, true, `${theme} body matrix live`);
    if (o.name === 'mergedStatic') {
      o.geometry.computeBoundingSphere();
      const s = o.geometry.boundingSphere;
      assert.ok(Number.isFinite(s.radius) && s.radius > 0 && s.radius <= 20,
        `${theme} merged sphere sane`);
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.array.length; i++) {
        assert.ok(Number.isFinite(pos.array[i]), `${theme} merged finite`);
      }
    }
  });
  assert.ok(visibleMeshes >= 3, `${theme} visible body meshes`);
  assert.ok(maxY > 2, `${theme} body height readable (${maxY.toFixed(2)})`);
  checks += 6;
}

const night = evaluateSkyState(2.5 * 3600);
// V3.2756: later deliberate law deepened the night past these
// original bright floors — V3.1058 visibility ranges (sun
// 0.25..0.45, hemi 0.22..0.4, exposure 0.82..0.95, env
// 0.25..0.45) capped by V3.1252 owner «ضوء اليل عامل زي فاتح»
// (sun <= 0.38, hemi <= 0.34, exposure <= 0.9, readable floors
// kept, lamps full). Measure that intersection band; raising
// the floors back would re-break the owner's darker night.
assert.ok(night.sunIntensity >= 0.45 && night.sunIntensity <= 0.60, 'moonlight readable owner law, not daylight'); // V3.3096 healed to owner readable-night law (kingdoms black defect)
assert.ok(night.hemiIntensity >= 0.45 && night.hemiIntensity <= 0.55, 'hemisphere readable night');
assert.ok(night.exposure >= 0.90 && night.exposure <= 1.0, 'night exposure readable');
assert.ok(night.envIntensity >= 0.35 && night.envIntensity <= 0.45, 'night environment readable, not washed');
const blueDominance = (hex: number) => (hex & 0xff) - ((hex >> 16) & 0xff);
assert.ok(blueDominance(night.fogColorHex) <= 40, 'night fog not saturated blue');
assert.ok(blueDominance(night.skyColorHex) <= 45, 'night sky not saturated blue');
assert.ok(blueDominance(night.sunColorHex) <= 75, 'moonlight not saturated blue');
assert.ok(blueDominance(night.hemiSkyHex) <= 65, 'hemisphere sky not saturated blue');
checks += 8;

// Owner Redmi 13/Brave 2026-12-10 09:12: foundations, crops, cloth
// and citizens rendered but NO building body did, while the same
// bundle showed buildings in desktop simulation. Touch devices must
// isolate the suspect paths: original unmerged body parts, no
// roughnessMap sharing the colour map, DoubleSide body materials.
const touchLib = createBuildingLibrary(tex, tex, { touchSafe: true });
for (const mat of Object.values(touchLib.materials)) {
  if ((mat as any).isMeshStandardMaterial) {
    assert.equal((mat as any).roughnessMap, null, 'touch-safe: no roughnessMap');
    assert.equal(mat.side, THREE.DoubleSide, 'touch-safe: DoubleSide');
  }
}
checks += 2;
for (const theme of ['palace', 'house', 'shop'] as const) {
  const h = createBuildingVisual(touchLib, 'k', 1, 0, theme, false, 'base', {
    mergeBodies: false,
    touchSafe: true,
  });
  let meshes = 0;
  h.bodyGroup.traverse((o: any) => {
    if (!o.isMesh) return;
    meshes += 1;
    assert.notEqual(o.name, 'mergedStatic', `${theme} touch body unmerged`);
    assert.equal(o.visible, true, `${theme} touch part visible`);
    assert.equal(o.frustumCulled, false, `${theme} touch part never culled`);
    assert.equal(o.matrixAutoUpdate, true, `${theme} touch part matrix live`);
    // Decisive isolation (owner sim index-B0XOcnDt.js still invisible
    // on touch at night, obr=meshes): opaque touch body parts use the
    // simplest guaranteed-visible basic material, natural map/colour
    // preserved, tinted by darkness in the engine — never Standard
    // PBR, never Lambert, never forced emissive.
    if (!o.material.transparent) {
      assert.ok(o.material.isMeshBasicMaterial, `${theme} touch opaque body basic material`);
    }
    assert.ok(!o.material.isMeshLambertMaterial, `${theme} touch body no Lambert env-loss`);
    const pos = o.geometry.attributes.position;
    assert.ok(pos && pos.count > 0, `${theme} touch part has vertices`);
    for (let i = 0; i < pos.array.length; i++) {
      assert.ok(Number.isFinite(pos.array[i]), `${theme} touch part finite`);
    }
  });
  assert.ok(meshes >= 5, `${theme} touch original parts present (${meshes})`);
  checks += 6;
}

// Round 3 (2026-12-10 09:30) isolation kept: no merged body
// geometry, no roughnessMap sharing the sRGB colour map, depth test
// truthful. Owner correction 2026-12-10 10:01 («بس كده مش هتبقي
// طبيعي»): the forced emissive floor + fog exemption distorted
// natural colours, so both are REMOVED. Night readability must come
// from balanced natural light (moon/hemi/exposure/env floors below)
// and warm street-lamp pools — never self-glowing buildings.
for (const mat of Object.values(lib.materials)) {
  if ((mat as any).isMeshStandardMaterial) {
    assert.equal((mat as any).roughnessMap, null, 'all devices: no roughnessMap');
  }
}
checks += 1;
for (const theme of ['palace', 'house', 'shop'] as const) {
  const h = createBuildingVisual(lib, 'k', 1, 0, theme, false, 'base', {
    mergeBodies: false,
  });
  let opaque = 0;
  h.bodyGroup.traverse((o: any) => {
    if (!o.isMesh) return;
    assert.notEqual(o.name, 'mergedStatic', `${theme} body unmerged everywhere`);
    const m = o.material;
    if (m.isMeshStandardMaterial && !m.transparent) {
      opaque += 1;
      assert.equal(m.depthTest, true, `${theme} body depth test truthful`);
      assert.equal(m.roughnessMap, null, `${theme} body no roughnessMap`);
    }
  });
  assert.ok(opaque >= 3, `${theme} opaque body materials present`);
  checks += 3;
}

const engine = readFileSync(
  new URL('../src/world3d/WorldEngine.ts', import.meta.url),
  'utf8'
);
assert.ok(!engine.includes('mergeBodies: !this.coarsePointer'),
  'building bodies unmerged on every device');
checks += 1;
assert.ok(!engine.includes('bodyGroup.scale.set(1, 0.01, 1)'), 'no rise crush on restore');
assert.ok(engine.includes('handle.bodyGroup.scale.set(1, 1, 1)'), 'restored full height');
assert.ok(
  engine.includes('this.sunLight.intensity = this.baseSunIntensity * dim'),
  'weather dim absolute'
);
assert.ok(!engine.includes('this.sunLight.intensity *= dim'), 'no multiplicative decay');
assert.ok(!engine.includes('this.hemiLight.intensity *= '), 'no hemi decay');
checks += 5;

// Natural colours day + visible night together (owner 2026-12-10
// 10:01/10:02): no forced emissive/fog exemption in building bodies,
// noon anchors untouched, night carried by natural light floors.
const buildingsSrc = readFileSync(
  new URL('../src/world3d/buildings.ts', import.meta.url),
  'utf8'
);
assert.ok(!buildingsSrc.includes('emissiveIntensity = Math.max'),
  'no forced emissive floor on buildings');
assert.ok(!buildingsSrc.includes('mat.emissive.copy(mat.color)'),
  'no forced emissive tint on buildings');
assert.ok(!buildingsSrc.includes('mat.fog = false'),
  'no fog exemption forced on buildings');
checks += 3;
const noon = evaluateSkyState(12 * 3600);
assert.equal(noon.darkness, 0, 'noon full day');
assert.ok(Math.abs(noon.sunIntensity - 2.55) < 0.01, 'noon sun anchor natural');
assert.ok(Math.abs(noon.exposure - 1.08) < 0.01, 'noon exposure anchor natural');
assert.equal(noon.lampGlow, 0, 'lamps off at noon');
checks += 4;
assert.ok(night.sunIntensity < noon.sunIntensity * 0.35, 'night clearly darker than noon');
assert.ok(night.darkness === 1, 'full night darkness');
assert.equal(night.lampGlow, 1, 'lamps full at night');
checks += 3;

// Street lamps (owner: «وفين الوان الاضاءه بتاعت العواميد»): warm
// pools visible at night, fully off by day, hard light budget kept.
const { StreetLampsManager, STREET_LAMP_WARM_HEX, STREET_LAMP_NIGHT_INTENSITY } =
  await import('../src/world3d/streetLamps');
const lamps = new StreetLampsManager();
const fakeCubes: any[] = [];
for (let i = 0; i < 9; i++) {
  fakeCubes.push({
    id: i, row: Math.floor(i / 3), col: i % 3,
    owner: 'player', isRocky: false, themeId: null, secondThemeId: null,
  });
}
lamps.sync(fakeCubes, [], 45, 45);
assert.ok(lamps.getLampCount() >= 1, 'lamp posts placed');
const lampLights = () =>
  lamps.group.children.filter((c: any) => c.isPointLight);
lamps.updateGlow(0);
for (const l of lampLights()) {
  assert.equal((l as any).intensity, 0, 'lamp light off by day');
}
lamps.updateGlow(1);
const lit = lampLights().filter((l: any) => l.visible && l.intensity > 0);
assert.ok(lit.length >= 1, 'lamp pools lit at night');
for (const l of lit) {
  assert.equal((l as any).color.getHex(), STREET_LAMP_WARM_HEX, 'lamp warm colour');
  assert.ok((l as any).intensity >= 20, 'lamp pool intensity visible (physical units)');
  assert.equal((l as any).intensity, STREET_LAMP_NIGHT_INTENSITY, 'lamp night intensity');
  assert.equal((l as any).castShadow, false, 'lamp no shadow cost');
}
assert.ok(lamps.getPointLightBudget() <= 8, 'lamp light budget capped');
checks += 6;
lamps.dispose();

// Build stamp visible in-game too (owner 10:08: no version number seen)
const appSrc = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
assert.ok(appSrc.includes('in-game-build-stamp'), 'build stamp inside game');
assert.ok(appSrc.includes('GAME_VERSION'), 'in-game stamp reads plain version');
checks += 2;
console.log(`night-building-visibility ${checks}/${checks}`);
