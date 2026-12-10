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
assert.ok(night.sunIntensity >= 1.3, 'moonlight floor readable');
assert.ok(night.hemiIntensity >= 1.0, 'hemisphere floor readable');
assert.ok(night.exposure >= 1.24, 'night exposure readable');
assert.ok(night.envIntensity >= 0.82, 'night environment readable');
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
  });
  let meshes = 0;
  h.bodyGroup.traverse((o: any) => {
    if (!o.isMesh) return;
    meshes += 1;
    assert.notEqual(o.name, 'mergedStatic', `${theme} touch body unmerged`);
    assert.equal(o.visible, true, `${theme} touch part visible`);
    assert.equal(o.frustumCulled, false, `${theme} touch part never culled`);
    assert.equal(o.matrixAutoUpdate, true, `${theme} touch part matrix live`);
    const pos = o.geometry.attributes.position;
    assert.ok(pos && pos.count > 0, `${theme} touch part has vertices`);
    for (let i = 0; i < pos.array.length; i++) {
      assert.ok(Number.isFinite(pos.array[i]), `${theme} touch part finite`);
    }
  });
  assert.ok(meshes >= 5, `${theme} touch original parts present (${meshes})`);
  checks += 6;
}

// Round 3 (2026-12-10 09:30): stamped-bundle night sim still showed
// no buildings despite touch isolation + fog bound, so cache does not
// explain it. Qwen + ChatGPT decisive isolation, applied to every
// device: no merged body geometry, no roughnessMap sharing the sRGB
// colour map, and a readability floor (fog:false + emissive tint) on
// opaque body materials so night lighting/shadow can never erase a
// drawn body. Depth test stays on: occlusion remains truthful.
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
      assert.equal(m.fog, false, `${theme} body material fog-free`);
      assert.ok(m.emissiveIntensity >= 0.3, `${theme} body emissive floor`);
      assert.ok(m.emissive.getHex() !== 0, `${theme} body emissive tint present`);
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

console.log(`night-building-visibility ${checks}/${checks}`);
