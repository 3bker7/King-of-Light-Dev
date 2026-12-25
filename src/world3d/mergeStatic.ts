import * as THREE from 'three';

// Perf68 (owner 2026-12-07 21:37: pop 68, FPS 13-15 at lowest graphics):
// a mature kingdom issued ~1,226 visible draw objects/frame for buildings
// + citizens alone (measured headless, tests/perf68-test.ts) while total
// triangles were only ~38k — the frame is DRAW-CALL bound, not geometry
// bound, and the lowest tier had already shed shadows/DPR/particles, so
// nothing in the tier table could help. This merges STATIC meshes that
// share one material (and shadow/render flags) into a single mesh per
// material, baking each part's transform relative to the merge root.
// Appearance is unchanged: same material, same vertices, same triangles.
// Animated/toggled subtrees are excluded by the caller (cloth waves,
// shelf tiers, pasture animals, god-ray beams, pharaonic collar).

export interface MergeStaticOptions {
  /** Subtrees never merged (animated, visibility-toggled, instanced). */
  exclude?: ReadonlySet<THREE.Object3D>;
  /** Only merge meshes that are direct children of root. */
  directChildrenOnly?: boolean;
  /**
   * Building-body safety mode (owner disappearance 2026-12-09 +
   * FPS 3-4 after unmerging): merged mesh keeps a LIVE matrix and
   * frustumCulled=false, and the merge is validated (finite
   * positions, sane bounding sphere) BEFORE any original part is
   * removed — an invalid group stays unmerged, never invisible.
   */
  liveMatrix?: boolean;
}

function isExcluded(
  obj: THREE.Object3D,
  exclude: ReadonlySet<THREE.Object3D> | undefined
): boolean {
  let o: THREE.Object3D | null = obj;
  while (o) {
    if (exclude?.has(o)) return true;
    o = o.parent;
  }
  return false;
}

/**
 * Merge static same-material meshes under `root` in place.
 * Returns the number of draw objects removed.
 * Merged meshes (and untouched singletons) get matrixAutoUpdate=false:
 * their local transform never changes again; ancestors still animate.
 */
export function mergeStaticMeshes(
  root: THREE.Object3D,
  options: MergeStaticOptions = {}
): number {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

  const candidates: THREE.Mesh[] = [];
  const collect = (o: THREE.Object3D) => {
    for (const child of o.children) {
      if (isExcluded(child, options.exclude)) continue;
      const mesh = child as THREE.Mesh;
      if (
        mesh.isMesh &&
        !(mesh as THREE.InstancedMesh).isInstancedMesh &&
        !Array.isArray(mesh.material) &&
        child.visible
      ) {
        candidates.push(mesh);
      }
      if (!options.directChildrenOnly) collect(child);
    }
  };
  collect(root);
  if (candidates.length < 2) return 0;

  const groups = new Map<string, THREE.Mesh[]>();
  for (const mesh of candidates) {
    const mat = mesh.material as THREE.Material;
    const key = `${mat.uuid}|${mesh.castShadow ? 1 : 0}|${
      mesh.receiveShadow ? 1 : 0
    }|${mesh.renderOrder}`;
    const g = groups.get(key);
    if (g) g.push(mesh);
    else groups.set(key, [mesh]);
  }

  let removed = 0;
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    // Concatenate position/normal/uv with an offset index. Geometries
    // without uv get zeros (untextured materials ignore uv); without
    // normal get computed normals after the merge.
    let vertTotal = 0;
    let indexTotal = 0;
    const parts: Array<{
      geo: THREE.BufferGeometry;
      verts: number;
      index: ArrayLike<number> | null;
    }> = [];
    let ok = true;
    for (const mesh of meshes) {
      const rel = new THREE.Matrix4().multiplyMatrices(
        invRoot,
        mesh.matrixWorld
      );
      const geo = mesh.geometry.clone().applyMatrix4(rel);
      const pos = geo.attributes.position;
      if (!pos) { ok = false; break; }
      const verts = pos.count;
      const index = geo.index ? geo.index.array : null;
      parts.push({ geo, verts, index });
      vertTotal += verts;
      indexTotal += index ? index.length : verts;
    }
    if (!ok) {
      for (const p of parts) p.geo.dispose();
      continue;
    }
    const position = new Float32Array(vertTotal * 3);
    const normal = new Float32Array(vertTotal * 3);
    const uv = new Float32Array(vertTotal * 2);
    const indexArr =
      vertTotal > 65535
        ? new Uint32Array(indexTotal)
        : new Uint16Array(indexTotal);
    let vOff = 0;
    let iOff = 0;
    for (const part of parts) {
      const pos = part.geo.attributes.position;
      position.set(pos.array as Float32Array, vOff * 3);
      const nor = part.geo.attributes.normal;
      if (nor) normal.set(nor.array as Float32Array, vOff * 3);
      const uvAttr = part.geo.attributes.uv;
      if (uvAttr) uv.set(uvAttr.array as Float32Array, vOff * 2);
      if (part.index) {
        for (let i = 0; i < part.index.length; i++) {
          indexArr[iOff + i] = part.index[i] + vOff;
        }
        iOff += part.index.length;
      } else {
        for (let i = 0; i < part.verts; i++) indexArr[iOff + i] = vOff + i;
        iOff += part.verts;
      }
      vOff += part.verts;
      part.geo.dispose();
    }
    const mergedGeo = new THREE.BufferGeometry();
    mergedGeo.setAttribute('position', new THREE.BufferAttribute(position, 3));
    mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    mergedGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    mergedGeo.setIndex(new THREE.BufferAttribute(indexArr, 1));
    mergedGeo.computeBoundingSphere();
    if (options.liveMatrix) {
      // Validate before replacing anything: finite vertices and a
      // sane sphere, else keep the original parts untouched.
      let finite = true;
      for (let i = 0; i < position.length; i++) {
        if (!Number.isFinite(position[i])) { finite = false; break; }
      }
      const sphere = mergedGeo.boundingSphere;
      if (
        !finite || !sphere ||
        !Number.isFinite(sphere.radius) ||
        sphere.radius <= 0 || sphere.radius > 20 ||
        !Number.isFinite(sphere.center.x) ||
        !Number.isFinite(sphere.center.y) ||
        !Number.isFinite(sphere.center.z)
      ) {
        mergedGeo.dispose();
        continue;
      }
    }

    const first = meshes[0];
    const merged = new THREE.Mesh(mergedGeo, first.material);
    merged.castShadow = first.castShadow;
    merged.receiveShadow = first.receiveShadow;
    merged.renderOrder = first.renderOrder;
    merged.name = 'mergedStatic';
    // Preserve raycast identity (citizen agentId) when uniform.
    if (first.userData.agentId !== undefined) {
      merged.userData.agentId = first.userData.agentId;
    }
    if (options.liveMatrix) {
      merged.matrixAutoUpdate = true;
      merged.frustumCulled = false;
    } else {
      merged.matrixAutoUpdate = false;
      merged.updateMatrix();
    }
    root.add(merged);
    for (const mesh of meshes) {
      mesh.parent?.remove(mesh);
      removed++;
    }
    removed -= 1; // the merged mesh replaces the group
  }
  return removed;
}

/**
 * Freeze local matrices of every mesh under root except excluded
 * subtrees. Only for parts whose local transform is set once at build
 * time (building parts, citizen body parts inside their pivots).
 */
export function freezeStaticMatrices(
  root: THREE.Object3D,
  exclude?: ReadonlySet<THREE.Object3D>
): void {
  root.traverse((o) => {
    if (isExcluded(o, exclude)) return;
    if ((o as THREE.Mesh).isMesh) {
      o.updateMatrix();
      o.matrixAutoUpdate = false;
    }
  });
}

/**
 * V3.2725: palace-only instancing of exactly identical static parts.
 * This is deliberately NOT mergeBodies: no geometry is concatenated,
 * baked, vertex-coloured or frozen. Parts join only when they already
 * share the same geometry object, material object, shadow flags,
 * renderOrder and layers; transparent, named, animated/excluded and
 * userData-carrying meshes stay originals. Every group is validated
 * (finite geometry/matrices, sane bounds, positive determinant)
 * before any original is removed, and the InstancedMesh keeps a live
 * matrix with frustumCulled=false — the disappearance guards that
 * keep mergeBodies:false in force are preserved, not bypassed.
 */
export function instanceIdenticalBuildingParts(
  root: THREE.Object3D,
  options: { exclude?: ReadonlySet<THREE.Object3D> } = {}
): number {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

  const candidates: THREE.Mesh[] = [];
  const collect = (o: THREE.Object3D) => {
    for (const child of o.children) {
      if (!child.visible || isExcluded(child, options.exclude)) continue;
      const mesh = child as THREE.Mesh;
      if (
        mesh.isMesh &&
        !(mesh as THREE.InstancedMesh).isInstancedMesh &&
        !(mesh as THREE.SkinnedMesh).isSkinnedMesh &&
        !Array.isArray(mesh.material) &&
        !mesh.material.transparent &&
        mesh.name === '' &&
        Object.keys(mesh.userData).length === 0 &&
        !mesh.geometry.morphAttributes.position
      ) {
        candidates.push(mesh);
      }
      collect(child);
    }
  };
  collect(root);
  if (candidates.length < 2) return 0;

  const groups = new Map<string, THREE.Mesh[]>();
  for (const mesh of candidates) {
    const key = [
      mesh.geometry.uuid,
      (mesh.material as THREE.Material).uuid,
      mesh.castShadow ? 1 : 0,
      mesh.receiveShadow ? 1 : 0,
      mesh.renderOrder,
      mesh.layers.mask,
    ].join('|');
    const group = groups.get(key);
    if (group) group.push(mesh);
    else groups.set(key, [mesh]);
  }

  let removed = 0;
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    const first = meshes[0];
    const position = first.geometry.attributes.position;
    if (!position || position.count === 0) continue;
    let finite = true;
    for (let i = 0; i < position.array.length; i++) {
      if (!Number.isFinite(position.array[i])) { finite = false; break; }
    }
    if (!finite) continue;
    first.geometry.computeBoundingSphere();
    const geoSphere = first.geometry.boundingSphere;
    if (
      !geoSphere ||
      !Number.isFinite(geoSphere.radius) ||
      geoSphere.radius <= 0 ||
      geoSphere.radius > 20 ||
      !Number.isFinite(geoSphere.center.x) ||
      !Number.isFinite(geoSphere.center.y) ||
      !Number.isFinite(geoSphere.center.z)
    ) {
      continue;
    }

    const matrices: THREE.Matrix4[] = [];
    let valid = true;
    for (const mesh of meshes) {
      const rel = new THREE.Matrix4().multiplyMatrices(
        invRoot,
        mesh.matrixWorld
      );
      if (
        !rel.elements.every(Number.isFinite) ||
        !(rel.determinant() > 0)
      ) {
        valid = false;
        break;
      }
      matrices.push(rel);
    }
    if (!valid) continue;

    const instanced = new THREE.InstancedMesh(
      first.geometry,
      first.material,
      meshes.length
    );
    instanced.name = 'palaceInstancedParts';
    instanced.castShadow = first.castShadow;
    instanced.receiveShadow = first.receiveShadow;
    instanced.renderOrder = first.renderOrder;
    instanced.layers.mask = first.layers.mask;
    instanced.frustumCulled = false;
    instanced.matrixAutoUpdate = true;
    matrices.forEach((matrix, i) => instanced.setMatrixAt(i, matrix));
    instanced.instanceMatrix.needsUpdate = true;
    instanced.computeBoundingSphere();
    const sphere = instanced.boundingSphere;
    if (
      !sphere ||
      !Number.isFinite(sphere.radius) ||
      sphere.radius <= 0 ||
      sphere.radius > 20 ||
      !Number.isFinite(sphere.center.x) ||
      !Number.isFinite(sphere.center.y) ||
      !Number.isFinite(sphere.center.z)
    ) {
      instanced.dispose();
      continue;
    }

    root.add(instanced);
    for (const mesh of meshes) mesh.parent?.remove(mesh);
    removed += meshes.length - 1;
  }
  return removed;
}

// One shared program for all vertex-coloured citizen parts.
const vertexColorMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.87,
  metalness: 0,
});

/**
 * Merge static direct-child meshes with DIFFERENT flat colours into one
 * vertex-coloured mesh (citizen torso/limbs: ~14 draws/body -> ~7).
 * Only plain MeshStandardMaterial without map/emissive/metalness joins;
 * anything special (lantern glow, gold trim, collar) stays separate.
 * Colours are baked at build time — palette toggles rebuild every
 * existing body in setPharaonicOutfits and wardrobe changes rebuild
 * through sync, so they stay truthful.
 */
export function mergeVertexColored(
  root: THREE.Object3D,
  exclude?: ReadonlySet<THREE.Object3D>,
  material?: THREE.Material
): number {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const meshes: THREE.Mesh[] = [];
  for (const child of root.children) {
    if (exclude?.has(child) || !child.visible) continue;
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) continue;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (
      !mat.isMeshStandardMaterial ||
      mat.map ||
      mat.transparent ||
      mat.opacity < 1 ||
      mat.vertexColors ||
      mat.metalness > 0.1 ||
      (mat.emissiveIntensity > 0 && mat.emissive.getHex() !== 0)
    ) {
      continue;
    }
    meshes.push(mesh);
  }
  if (meshes.length < 2) return 0;
  // Shadow flags must be uniform to merge honestly.
  const cast = meshes[0].castShadow;
  const recv = meshes[0].receiveShadow;
  const group = meshes.filter(
    (m) => m.castShadow === cast && m.receiveShadow === recv
  );
  if (group.length < 2) return 0;

  let vertTotal = 0;
  let indexTotal = 0;
  const parts: Array<{
    geo: THREE.BufferGeometry;
    verts: number;
    index: ArrayLike<number> | null;
    color: THREE.Color;
  }> = [];
  for (const mesh of group) {
    const rel = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
    const geo = mesh.geometry.clone().applyMatrix4(rel);
    const verts = geo.attributes.position.count;
    const index = geo.index ? geo.index.array : null;
    parts.push({
      geo,
      verts,
      index,
      color: (mesh.material as THREE.MeshStandardMaterial).color,
    });
    vertTotal += verts;
    indexTotal += index ? index.length : verts;
  }
  const position = new Float32Array(vertTotal * 3);
  const normal = new Float32Array(vertTotal * 3);
  const color = new Float32Array(vertTotal * 3);
  const indexArr =
    vertTotal > 65535 ? new Uint32Array(indexTotal) : new Uint16Array(indexTotal);
  let vOff = 0;
  let iOff = 0;
  for (const part of parts) {
    position.set(part.geo.attributes.position.array as Float32Array, vOff * 3);
    const nor = part.geo.attributes.normal;
    if (nor) normal.set(nor.array as Float32Array, vOff * 3);
    for (let i = 0; i < part.verts; i++) {
      color[(vOff + i) * 3] = part.color.r;
      color[(vOff + i) * 3 + 1] = part.color.g;
      color[(vOff + i) * 3 + 2] = part.color.b;
    }
    if (part.index) {
      for (let i = 0; i < part.index.length; i++) {
        indexArr[iOff + i] = part.index[i] + vOff;
      }
      iOff += part.index.length;
    } else {
      for (let i = 0; i < part.verts; i++) indexArr[iOff + i] = vOff + i;
      iOff += part.verts;
    }
    vOff += part.verts;
    part.geo.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geo.setIndex(new THREE.BufferAttribute(indexArr, 1));
  geo.computeBoundingSphere();
  const merged = new THREE.Mesh(geo, material ?? vertexColorMat);
  merged.castShadow = cast;
  merged.receiveShadow = recv;
  merged.name = 'mergedVertexColored';
  // Touch basic-material merge: never frustum-cull
  // (Redmi-class disappearance guard, same as parts).
  if (material) merged.frustumCulled = false;
  if (group[0].userData.agentId !== undefined) {
    merged.userData.agentId = group[0].userData.agentId;
  }
  // Touch merge keeps a live matrix (Redmi safety
  // precedent: merged building bodies stay live).
  if (!material) { merged.matrixAutoUpdate = false; merged.updateMatrix(); }
  root.add(merged);
  for (const mesh of group) mesh.parent?.remove(mesh);
  return group.length - 1;
}

/** Dispose only merged (per-instance) geometries under root. */
export function disposeMergedGeometries(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (
      (o as THREE.Mesh).isMesh &&
      (o.name === 'mergedStatic' || o.name === 'mergedVertexColored')
    ) {
      (o as THREE.Mesh).geometry.dispose();
    }
  });
}

/**
 * Deep vertex-colour merge (triple-agreement lag fix, 2026-12-09):
 * buildings still issued 433 draws/52 buildings after same-material
 * merging because each flat colour is its own material instance.
 * Plain MeshStandardMaterial parts (no map/emissive/metalness) merge
 * across colours into vertex-coloured meshes, grouped by EXACT
 * shading params (roughness/flatShading/transparent/opacity/side)
 * and shadow/render flags — same vertices, same colours, same
 * shading, fewer draw calls. Quality/DPR/details untouched.
 * Materials mutated later (night glow) are excluded by the caller.
 */
export function mergeVertexColoredDeep(
  root: THREE.Object3D,
  options: MergeStaticOptions & {
    excludeMaterials?: ReadonlySet<THREE.Material>;
  } = {}
): number {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map<string, THREE.Mesh[]>();
  const collect = (o: THREE.Object3D) => {
    for (const child of o.children) {
      if (isExcluded(child, options.exclude)) continue;
      const mesh = child as THREE.Mesh;
      if (
        mesh.isMesh &&
        !(mesh as THREE.InstancedMesh).isInstancedMesh &&
        !Array.isArray(mesh.material) &&
        child.visible &&
        !options.excludeMaterials?.has(mesh.material as THREE.Material)
      ) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (
          mat.isMeshStandardMaterial &&
          !mat.emissiveMap && !mat.normalMap && !mat.aoMap &&
          !mat.alphaMap && !mat.bumpMap && !mat.displacementMap &&
          !(mat.emissiveIntensity > 0 && mat.emissive.getHex() !== 0) &&
          !mat.vertexColors
        ) {
          const key = [
            mat.map?.uuid ?? '', mat.roughnessMap?.uuid ?? '',
            mat.roughness, mat.metalness, mat.flatShading ? 1 : 0,
            mat.transparent ? 1 : 0, mat.opacity, mat.side,
            mesh.castShadow ? 1 : 0, mesh.receiveShadow ? 1 : 0,
            mesh.renderOrder,
          ].join('|');
          const g = groups.get(key);
          if (g) g.push(mesh);
          else groups.set(key, [mesh]);
        }
      }
      collect(child);
    }
  };
  collect(root);
  let removed = 0;
  for (const meshes of groups.values()) {
    if (meshes.length < 2) continue;
    let vertTotal = 0;
    let indexTotal = 0;
    const parts: Array<{
      geo: THREE.BufferGeometry; verts: number;
      index: ArrayLike<number> | null; color: THREE.Color;
    }> = [];
    let ok = true;
    for (const mesh of meshes) {
      const rel = new THREE.Matrix4().multiplyMatrices(invRoot, mesh.matrixWorld);
      const geo = mesh.geometry.clone().applyMatrix4(rel);
      if (!geo.attributes.position) { ok = false; geo.dispose(); break; }
      const verts = geo.attributes.position.count;
      const index = geo.index ? geo.index.array : null;
      parts.push({
        geo, verts, index,
        color: (mesh.material as THREE.MeshStandardMaterial).color,
      });
      vertTotal += verts;
      indexTotal += index ? index.length : verts;
    }
    if (!ok) { for (const p of parts) p.geo.dispose(); continue; }
    const position = new Float32Array(vertTotal * 3);
    const normal = new Float32Array(vertTotal * 3);
    const uv = new Float32Array(vertTotal * 2);
    const color = new Float32Array(vertTotal * 3);
    const indexArr = vertTotal > 65535
      ? new Uint32Array(indexTotal) : new Uint16Array(indexTotal);
    let vOff = 0; let iOff = 0;
    for (const part of parts) {
      position.set(part.geo.attributes.position.array as Float32Array, vOff * 3);
      const nor = part.geo.attributes.normal;
      if (nor) normal.set(nor.array as Float32Array, vOff * 3);
      const uvAttr = part.geo.attributes.uv;
      if (uvAttr) uv.set(uvAttr.array as Float32Array, vOff * 2);
      for (let i = 0; i < part.verts; i++) {
        color[(vOff + i) * 3] = part.color.r;
        color[(vOff + i) * 3 + 1] = part.color.g;
        color[(vOff + i) * 3 + 2] = part.color.b;
      }
      if (part.index) {
        for (let i = 0; i < part.index.length; i++) {
          indexArr[iOff + i] = part.index[i] + vOff;
        }
        iOff += part.index.length;
      } else {
        for (let i = 0; i < part.verts; i++) indexArr[iOff + i] = vOff + i;
        iOff += part.verts;
      }
      vOff += part.verts;
      part.geo.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
    geo.setIndex(new THREE.BufferAttribute(indexArr, 1));
    geo.computeBoundingSphere();
    const src = meshes[0].material as THREE.MeshStandardMaterial;
    const mat = new THREE.MeshStandardMaterial({
      // map * vertexColour == map * old material colour, exactly.
      map: src.map ?? undefined,
      roughnessMap: src.roughnessMap ?? undefined,
      vertexColors: true,
      roughness: src.roughness,
      metalness: src.metalness,
      flatShading: src.flatShading,
      transparent: src.transparent,
      opacity: src.opacity,
      side: src.side,
    });
    const merged = new THREE.Mesh(geo, mat);
    merged.castShadow = meshes[0].castShadow;
    merged.receiveShadow = meshes[0].receiveShadow;
    merged.renderOrder = meshes[0].renderOrder;
    merged.name = 'mergedVertexColored';
    if (meshes[0].userData.agentId !== undefined) {
      merged.userData.agentId = meshes[0].userData.agentId;
    }
    merged.matrixAutoUpdate = false;
    merged.updateMatrix();
    root.add(merged);
    for (const mesh of meshes) mesh.parent?.remove(mesh);
    removed += meshes.length - 1;
  }
  return removed;
}

/**
 * Cross-building ground-decal merge (triple-agreement lag gate,
 * 2026-12-09): every building root carried its own packed-earth
 * foundation + blob-shadow plane — 2 transparent draws x 52
 * buildings = 104 of the 656 perf68 draws, all sharing two
 * materials. Merge them across building roots into one mesh per
 * material (same geometry/texture/alpha, baked world transforms),
 * hiding the originals. Rebuildable: calling again first removes
 * the previous merged meshes and restores the originals, so a
 * layout change re-merges from truth. Decals are not raycast
 * targets (cell picking is a math plane), cast no shadow, and
 * merged renderOrder keeps foundation under blob under every
 * other transparent. Quality/DPR/details untouched.
 */
export interface GroundDecalMergeResult {
  drawsBefore: number;
  drawsAfter: number;
  mergedMeshes: number;
}
export function mergeGroundDecals(
  group: THREE.Group
): GroundDecalMergeResult {
  // Restore previous merge so rebuild starts from the originals.
  for (const child of [...group.children]) {
    if (child.name === 'mergedGroundDecal') {
      group.remove(child);
      (child as THREE.Mesh).geometry.dispose();
    }
  }
  const decals: THREE.Mesh[] = [];
  for (const root of group.children) {
    for (const child of root.children) {
      if (
        child.name === 'groundFoundation' ||
        child.name === 'groundBlobShadow' ||
        // V3.2705: static progress tracks merge the same way
        // (shared Basic material, no shadow); the animated
        // gold arc is a different name/material and stays live.
        child.name === 'groundProgressTrack'
      ) {
        child.visible = true;
        decals.push(child as THREE.Mesh);
      }
    }
  }
  if (decals.length < 2) {
    return { drawsBefore: decals.length, drawsAfter: decals.length, mergedMeshes: 0 };
  }
  group.updateMatrixWorld(true);
  const invGroup = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const byMaterial = new Map<string, THREE.Mesh[]>();
  for (const mesh of decals) {
    const key = `${mesh.name}|${(mesh.material as THREE.Material).uuid}`;
    const g = byMaterial.get(key);
    if (g) g.push(mesh);
    else byMaterial.set(key, [mesh]);
  }
  let mergedMeshes = 0;
  for (const meshes of byMaterial.values()) {
    if (meshes.length < 2) continue;
    let vertTotal = 0;
    let indexTotal = 0;
    const parts: Array<{
      geo: THREE.BufferGeometry; verts: number;
      index: ArrayLike<number> | null;
    }> = [];
    for (const mesh of meshes) {
      const rel = new THREE.Matrix4().multiplyMatrices(invGroup, mesh.matrixWorld);
      const geo = mesh.geometry.clone().applyMatrix4(rel);
      const verts = geo.attributes.position.count;
      const index = geo.index ? geo.index.array : null;
      parts.push({ geo, verts, index });
      vertTotal += verts;
      indexTotal += index ? index.length : verts;
    }
    const position = new Float32Array(vertTotal * 3);
    const normal = new Float32Array(vertTotal * 3);
    const uv = new Float32Array(vertTotal * 2);
    const indexArr = vertTotal > 65535
      ? new Uint32Array(indexTotal) : new Uint16Array(indexTotal);
    let vOff = 0; let iOff = 0;
    for (const part of parts) {
      position.set(part.geo.attributes.position.array as Float32Array, vOff * 3);
      const nor = part.geo.attributes.normal;
      if (nor) normal.set(nor.array as Float32Array, vOff * 3);
      const uvAttr = part.geo.attributes.uv;
      if (uvAttr) uv.set(uvAttr.array as Float32Array, vOff * 2);
      if (part.index) {
        for (let i = 0; i < part.index.length; i++) {
          indexArr[iOff + i] = part.index[i] + vOff;
        }
        iOff += part.index.length;
      } else {
        for (let i = 0; i < part.verts; i++) indexArr[iOff + i] = vOff + i;
        iOff += part.verts;
      }
      vOff += part.verts;
      part.geo.dispose();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(indexArr, 1));
    geo.computeBoundingSphere();
    const merged = new THREE.Mesh(geo, meshes[0].material);
    merged.name = 'mergedGroundDecal';
    // V3.2492 shadow above roads (3); V3.2705 merged track
    // under its gold arc (0), foundation (1), roads and blob,
    // and never frustum-culled (one mesh spans every plot).
    merged.renderOrder = meshes[0].name === 'groundFoundation'
      ? 1
      : meshes[0].name === 'groundProgressTrack' ? -1 : 4;
    if (meshes[0].name === 'groundProgressTrack') {
      merged.frustumCulled = false;
    }
    merged.matrixAutoUpdate = false;
    merged.updateMatrix();
    group.add(merged);
    for (const mesh of meshes) mesh.visible = false;
    mergedMeshes++;
  }
  return {
    drawsBefore: decals.length,
    drawsAfter: decals.length - [...byMaterial.values()]
      .filter((g) => g.length >= 2)
      .reduce((sum, g) => sum + g.length - 1, 0),
    mergedMeshes,
  };
}

/**
 * V3.2718: gold progress arcs merge into ONE preallocated mesh.
 * Every cycle producer drew its own arc (9 measured live); the
 * shared goldRing Basic material, no shadow, renderOrder 0.
 * Unlike the static tracks (V3.2705) arcs change geometry per
 * progress bucket (36 buckets, a change somewhere most seconds
 * with many producers), so the merged buffers are preallocated
 * per-arc slots (max ring: 38 segments = 78 verts / 228 indices)
 * and rewritten in place — no per-bucket alloc/dispose, and the
 * caller's signature (key@position:bucket) decides when.
 * Originals stay in their roots hidden (truth for rebuild and
 * for the single-producer restore); merged mesh is not a raycast
 * target (excluded by name in WorldEngine).
 */
const ARC_MAX_VERTS = 78;
const ARC_MAX_INDICES = 228;

export interface ProgressArcMergeResult {
  drawsBefore: number;
  drawsAfter: number;
}

export function mergeProgressArcs(
  group: THREE.Group
): ProgressArcMergeResult {
  const arcs: THREE.Mesh[] = [];
  for (const root of group.children) {
    if (root.name === 'mergedProgressArc') continue;
    for (const child of root.children) {
      if (child.name === 'groundProgressArc') arcs.push(child as THREE.Mesh);
    }
  }
  let merged = group.children.find(
    (c) => c.name === 'mergedProgressArc') as THREE.Mesh | undefined;
  if (arcs.length < 2) {
    if (merged) {
      group.remove(merged);
      merged.geometry.dispose();
    }
    for (const arc of arcs) arc.visible = true;
    return { drawsBefore: arcs.length, drawsAfter: arcs.length };
  }
  const capacity = merged?.userData.arcCapacity as number | undefined;
  if (!merged || !capacity || capacity < arcs.length) {
    if (merged) {
      group.remove(merged);
      merged.geometry.dispose();
    }
    const cap = Math.max(arcs.length, capacity ?? 0);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(
      new Float32Array(cap * ARC_MAX_VERTS * 3), 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(
      new Float32Array(cap * ARC_MAX_VERTS * 3), 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(
      new Float32Array(cap * ARC_MAX_VERTS * 2), 2));
    geo.setIndex(new THREE.BufferAttribute(
      new Uint32Array(cap * ARC_MAX_INDICES), 1));
    merged = new THREE.Mesh(geo, arcs[0].material);
    merged.name = 'mergedProgressArc';
    merged.renderOrder = 0;
    merged.frustumCulled = false;
    merged.castShadow = false;
    merged.receiveShadow = false;
    merged.matrixAutoUpdate = false;
    merged.updateMatrix();
    merged.userData.arcCapacity = cap;
    group.add(merged);
  }
  group.updateMatrixWorld(true);
  const invGroup = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const geo = merged.geometry;
  const position = geo.attributes.position.array as Float32Array;
  const normal = geo.attributes.normal.array as Float32Array;
  const uv = geo.attributes.uv.array as Float32Array;
  const indexArr = geo.index!.array as Uint32Array;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  let iOff = 0;
  arcs.forEach((arc, slot) => {
    const rel = new THREE.Matrix4().multiplyMatrices(invGroup, arc.matrixWorld);
    normalMatrix.getNormalMatrix(rel);
    const src = arc.geometry;
    const srcPos = src.attributes.position;
    const srcNor = src.attributes.normal;
    const srcUv = src.attributes.uv;
    const verts = Math.min(srcPos.count, ARC_MAX_VERTS);
    const vBase = slot * ARC_MAX_VERTS;
    for (let i = 0; i < verts; i++) {
      v.fromBufferAttribute(srcPos, i).applyMatrix4(rel);
      position[(vBase + i) * 3] = v.x;
      position[(vBase + i) * 3 + 1] = v.y;
      position[(vBase + i) * 3 + 2] = v.z;
      if (srcNor) {
        n.fromBufferAttribute(srcNor, i).applyMatrix3(normalMatrix).normalize();
        normal[(vBase + i) * 3] = n.x;
        normal[(vBase + i) * 3 + 1] = n.y;
        normal[(vBase + i) * 3 + 2] = n.z;
      }
      if (srcUv) {
        uv[(vBase + i) * 2] = srcUv.getX(i);
        uv[(vBase + i) * 2 + 1] = srcUv.getY(i);
      }
    }
    const srcIndex = src.index;
    const indexCount = srcIndex ? srcIndex.count : verts;
    for (let i = 0; i < indexCount; i++) {
      indexArr[iOff++] = (srcIndex ? srcIndex.getX(i) : i) + vBase;
    }
    arc.visible = false;
  });
  geo.setDrawRange(0, iOff);
  geo.attributes.position.needsUpdate = true;
  geo.attributes.normal.needsUpdate = true;
  geo.attributes.uv.needsUpdate = true;
  geo.index!.needsUpdate = true;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
  return { drawsBefore: arcs.length, drawsAfter: 1 };
}
