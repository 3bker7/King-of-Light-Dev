import * as THREE from 'three';
import { GRID_SIZE } from '../game/constants';
import type { Cube } from '../game/types';
import {
  cellToWorldCenter,
  getLandformWeightsAt,
  getSeaShoreDistAt,
  getTerrainHeightAt,
  hash2D,
  PLAYABLE_HALF,
  worldToCell,
} from './worldMath';

// V3.10 (احمد V3.9 phone): aesthetic terrain features must fill
// the REST of the world, not only beside the kingdom. Props used
// to stop at the playable grid + one near ring, so the horizon
// world was bare sand. Deterministic seeded landmarks now scatter
// across the whole world by biome: groves and flower meadows on
// plains, rock spires and scrub on plateaus, palm oases and scrub
// in desert — calm colours, instanced basic material, no shadows,
// hidden in sea/shore at sync so coast and purchased sea stay true.
export type WorldBeautyKind = 'grove' | 'flowers' | 'spire' | 'oasis' | 'scrub';
export interface WorldBeautyPlacement {
  kind: WorldBeautyKind; x: number; z: number; rotY: number; scale: number; tint: THREE.Color;
}
export const WORLD_BEAUTY_CAP = 420;
export function generateWorldBeautyPlacements(): WorldBeautyPlacement[] {
  const out: WorldBeautyPlacement[] = [];
  const tints: Record<WorldBeautyKind, THREE.Color[]> = {
    grove: [0x5d7f45, 0x6b8a4e, 0x52753f].map((h) => new THREE.Color(h)),
    flowers: [0xe3c878, 0xd8b878, 0xb7c48a, 0xcbb27a].map((h) => new THREE.Color(h)), // owner 12:16 map identity: warm desert/plains tones, no random pink/purple blotches
    spire: [0xa99b83, 0x9a9182, 0xb5a58c].map((h) => new THREE.Color(h)),
    oasis: [0x4f7f46, 0x5d8a4e].map((h) => new THREE.Color(h)),
    scrub: [0x7c7444, 0x8d7b4a, 0x6b6a3c].map((h) => new THREE.Color(h)),
  };
  for (let gx = -21; gx <= 21 && out.length < WORLD_BEAUTY_CAP; gx++) {
    for (let gz = -21; gz <= 21 && out.length < WORLD_BEAUTY_CAP; gz++) {
      const x = gx * 26 + (hash2D(gx + 90, gz + 90) - 0.5) * 17;
      const z = gz * 26 + (hash2D(gx + 130, gz + 50) - 0.5) * 17;
      const dist = Math.hypot(x - 45, z - 45);
      if (dist < 78 || dist > 560) continue;
      const roll = hash2D(gx * 7 + 3, gz * 11 + 5);
      if (roll > 0.19) continue; // owner 12:16 deeper6: calmer world, less random scatter, biome identity leads
      const w = getLandformWeightsAt(x, z);
      let kind: WorldBeautyKind;
      if (w.plain >= w.plateau && w.plain >= w.desert)
        kind = roll < 0.34 ? 'grove' : 'flowers';
      else if (w.plateau >= w.desert)
        kind = roll < 0.3 ? 'spire' : 'scrub';
      else kind = roll < 0.18 ? 'oasis' : roll < 0.42 ? 'scrub' : 'spire';
      const list = tints[kind];
      out.push({
        kind, x, z,
        rotY: hash2D(gx + 7, gz + 9) * Math.PI * 2,
        scale: (kind === 'spire' ? 0.8 : 0.85) * (0.8 + hash2D(gx * 3, gz * 5) * 0.55), // V3.48: never giant shards
        tint: list[Math.floor(hash2D(gx + 21, gz + 23) * list.length)],
      });
    }
  }
  return out;
}

// V2.2 (owner 2026-12-10 13:43): trees/forests on the green
// plains, clustered as forests — never scattered on desert or
// plateaus, never on purchased ordinary land. One capped
// instanced draw for trunks + one for canopies, basic material
// (touch-visible, light), no shadows.
export const FOREST_TREE_CAP = 110;

export function generateForestTreePlacements(cubes: Cube[]): PropPlacement[] {
  const out: PropPlacement[] = [];
  const canopyColors = [0x5d7f45, 0x6b8a4e, 0x52753f, 0x74945a].map((h) => new THREE.Color(h));
  const blocked = (x: number, z: number): boolean => {
    const cell = worldToCell(x, z);
    if (!cell) return false;
    const cube = cubes[cell.id];
    if (!cube) return false;
    if (cube.naturalFeature === 'sea' || cube.themeId === 'sea') return true;
    if (cube.owner === 'player' && cube.naturalFeature !== 'forest') return true;
    if (cube.isVillage) return true;
    return false;
  };
  const addTree = (x: number, z: number, seed: number) => {
    if (out.length >= FOREST_TREE_CAP) return;
    if (getLandformWeightsAt(x, z).plain <= 0.45) return;
    if (blocked(x, z)) return;
    const cell = worldToCell(x, z);
    out.push({
      x, z,
      rotY: hash2D(seed, 7) * Math.PI * 2,
      scale: 0.8 + hash2D(seed, 13) * 0.55,
      cellId: cell ? cell.id : null,
      tint: canopyColors[Math.floor(hash2D(seed, 29) * canopyColors.length)],
    });
  };
  // Dense trees on the ready forest cubes themselves.
  for (const cube of cubes) {
    if (cube.naturalFeature !== 'forest') continue;
    const c = cellToWorldCenter(cube.row, cube.col);
    for (let i = 0; i < 8; i++) {
      const a = hash2D(cube.id * 10 + i, 3) * Math.PI * 2;
      const r = 1.2 + hash2D(cube.id * 10 + i, 5) * 3.1;
      addTree(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, cube.id * 100 + i);
    }
  }
  // Clustered groves across the surrounding green plains.
  for (let gx = -6; gx <= 6; gx++) {
    for (let gz = -6; gz <= 6; gz++) {
      const cx = 45 + gx * 13 + (hash2D(gx + 40, gz + 40) - 0.5) * 6;
      const cz = 45 + gz * 13 + (hash2D(gx + 60, gz + 20) - 0.5) * 6;
      const dist = Math.hypot(cx - 45, cz - 45);
      if (dist < 17 || dist > 62) continue;
      if (getLandformWeightsAt(cx, cz).plain <= 0.6) continue;
      const n = 5 + Math.floor(hash2D(gx + 80, gz + 80) * 4);
      for (let i = 0; i < n; i++) {
        const a = hash2D(gx * 31 + i, gz * 17) * Math.PI * 2;
        const r = hash2D(gx * 13 + i, gz * 29) * 4.6;
        addTree(cx + Math.cos(a) * r, cz + Math.sin(a) * r, (gx + 20) * 1000 + (gz + 20) * 50 + i);
      }
    }
  }
  return out;
}

interface PropPlacement {
  x: number;
  z: number;
  rotY: number;
  scale: number;
  cellId: number | null; // null = outer wilderness beyond 12x12
  tint: THREE.Color;
}

export class WildernessProps {
  public readonly group = new THREE.Group();
  // V3.48: a neighbour's wilderness is HIS cells only. The world-
  // beauty scatter + outer ring belong to my world view; duplicating
  // them inside his group stood giant shards over his desert and
  // cost a full beauty generation on every neighbour rebuild.
  private readonly includeBeauty: boolean;

  private readonly rockPlacements: PropPlacement[] = [];
  private readonly bushPlacements: PropPlacement[] = [];
  private readonly palmPlacements: PropPlacement[] = [];

  private readonly rocksMesh: THREE.InstancedMesh;
  private readonly bushesMesh: THREE.InstancedMesh;
  private readonly palmTrunksMesh: THREE.InstancedMesh;
  private readonly palmCrownsMesh: THREE.InstancedMesh;
  private readonly forestTrunksMesh: THREE.InstancedMesh;
  private readonly forestCanopiesMesh: THREE.InstancedMesh;
  private readonly forestTrunkMat: THREE.MeshBasicMaterial;
  private readonly forestCanopyMat: THREE.MeshBasicMaterial;
  private forestSignature = '';
  // V3.41: world-beauty spires/rocks scatter across the whole
  // world; without neighbour exclusion a grey spire can stand
  // وسط مباني الجار. Centres registered by the engine.
  private neighbourCenters: Array<{ x: number; z: number }> = [];
  public setNeighbourCenters(centers: Array<{ x: number; z: number }>): void {
    this.neighbourCenters = centers.map((c) => ({ x: c.x, z: c.z }));
  }
  private insideNeighbourKingdom(x: number, z: number): boolean {
    // V3.48: exclusion covers his WHOLE terrain patch (half 92.5)
    // plus prop radius — at 66 my grey spires stood on his desert
    // as giant floating shards beside his buildings.
    return this.neighbourCenters.some(
      (c) => Math.abs(x - c.x) <= 102 && Math.abs(z - c.z) <= 102
    );
  }
  private beautyPlacements: WorldBeautyPlacement[] = [];
  private readonly beautyMeshes: Array<{
    mesh: THREE.InstancedMesh; items: WorldBeautyPlacement[]; yOffset: number;
  }> = [];
  private readonly beautyMats: Array<{ mat: THREE.MeshBasicMaterial; base: THREE.Color }> = [];

  private readonly dummy = new THREE.Object3D();

  constructor(opts?: { neighbour?: boolean }) {
    this.includeBeauty = !opts?.neighbour;
    this.generateSeededPlacements();

    // Rocks (low-poly sandstone/grey dodecahedrons)
    const rockGeo = new THREE.DodecahedronGeometry(1.15, 0);
    rockGeo.scale(1.25, 0.72, 1.0);
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.02,
    });
    this.rocksMesh = new THREE.InstancedMesh(
      rockGeo,
      rockMat,
      Math.max(1, this.rockPlacements.length)
    );
    this.rocksMesh.castShadow = true;
    this.rocksMesh.receiveShadow = true;
    this.rocksMesh.frustumCulled = false;

    this.rockPlacements.forEach((p, idx) => {
      this.rocksMesh.setColorAt(idx, p.tint);
    });
    if (this.rocksMesh.instanceColor) this.rocksMesh.instanceColor.needsUpdate = true;

    // Dry desert bushes (olive-brown scrub spheres/cones)
    const bushGeo = new THREE.DodecahedronGeometry(0.85, 1);
    bushGeo.scale(1.15, 0.65, 1.15);
    const bushMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
    });
    this.bushesMesh = new THREE.InstancedMesh(
      bushGeo,
      bushMat,
      Math.max(1, this.bushPlacements.length)
    );
    this.bushesMesh.castShadow = true;
    this.bushesMesh.receiveShadow = true;
    this.bushesMesh.frustumCulled = false;

    this.bushPlacements.forEach((p, idx) => {
      this.bushesMesh.setColorAt(idx, p.tint);
    });
    if (this.bushesMesh.instanceColor) this.bushesMesh.instanceColor.needsUpdate = true;

    // Sparse desert palm trees (curved tapered trunks + radiating frond canopies)
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 4.2, 6);
    trunkGeo.translate(0, 2.1, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: 0x86613e,
      roughness: 0.9,
      metalness: 0.0,
    });
    this.palmTrunksMesh = new THREE.InstancedMesh(
      trunkGeo,
      trunkMat,
      Math.max(1, this.palmPlacements.length)
    );
    this.palmTrunksMesh.castShadow = true;
    this.palmTrunksMesh.receiveShadow = true;
    this.palmTrunksMesh.frustumCulled = false;

    const crownGeo = new THREE.ConeGeometry(2.1, 1.25, 6);
    crownGeo.scale(1, 0.68, 1);
    crownGeo.translate(0, 4.25, 0);
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0x4f7f46,
      roughness: 0.82,
      metalness: 0.0,
    });
    this.palmCrownsMesh = new THREE.InstancedMesh(
      crownGeo,
      crownMat,
      Math.max(1, this.palmPlacements.length)
    );
    this.palmCrownsMesh.castShadow = true;
    this.palmCrownsMesh.receiveShadow = true;
    this.palmCrownsMesh.frustumCulled = false;

    // V2.2 forest trees: calm greens, basic material, no shadows.
    const forestTrunkGeo = new THREE.CylinderGeometry(0.16, 0.3, 2.6, 5);
    forestTrunkGeo.translate(0, 1.3, 0);
    this.forestTrunkMat = new THREE.MeshBasicMaterial({ color: 0x7a5a3c });
    this.forestTrunksMesh = new THREE.InstancedMesh(forestTrunkGeo, this.forestTrunkMat, FOREST_TREE_CAP);
    this.forestTrunksMesh.frustumCulled = false;
    const canopyGeo = new THREE.ConeGeometry(1.55, 3.4, 7);
    canopyGeo.translate(0, 4.1, 0);
    this.forestCanopyMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.forestCanopiesMesh = new THREE.InstancedMesh(canopyGeo, this.forestCanopyMat, FOREST_TREE_CAP);
    this.forestCanopiesMesh.frustumCulled = false;

    this.group.add(
      this.rocksMesh,
      this.bushesMesh,
      this.palmTrunksMesh,
      this.palmCrownsMesh,
      this.forestTrunksMesh,
      this.forestCanopiesMesh
    );
    if (this.includeBeauty) {
      this.beautyPlacements = generateWorldBeautyPlacements();
      this.buildBeautyMeshes();
    }
  }

  // V3.10 world beauty: one instanced basic-material draw per part,
  // no shadows — the whole horizon world gains landmarks cheaply.
  private buildBeautyMeshes(): void {
    const byKind = (k: WorldBeautyKind) => this.beautyPlacements.filter((p) => p.kind === k);
    const add = (geo: THREE.BufferGeometry, color: number,
      items: WorldBeautyPlacement[], yOffset: number, tinted = false) => {
      if (!items.length) return;
      const mat = new THREE.MeshBasicMaterial({ color });
      this.beautyMats.push({ mat, base: new THREE.Color(color) });
      const mesh = new THREE.InstancedMesh(geo, mat, items.length);
      mesh.frustumCulled = false;
      if (tinted) items.forEach((p, i) => mesh.setColorAt(i, p.tint));
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      this.beautyMeshes.push({ mesh, items, yOffset });
      this.group.add(mesh);
    };
    const trunk = new THREE.CylinderGeometry(0.16, 0.3, 2.6, 5); trunk.translate(0, 1.3, 0);
    const canopy = new THREE.ConeGeometry(1.7, 3.8, 7); canopy.translate(0, 4.4, 0);
    add(trunk, 0x7a5a3c, byKind('grove'), -0.08);
    add(canopy, 0xffffff, byKind('grove'), -0.08, true);
    const flower = new THREE.SphereGeometry(1.5, 8, 5); flower.scale(1.5, 0.32, 1.5);
    add(flower, 0xffffff, byKind('flowers'), 0.12, true);
    const spire = new THREE.DodecahedronGeometry(1.3, 0); spire.scale(0.85, 2.3, 0.85);
    spire.translate(0, 1.6, 0);
    add(spire, 0xffffff, byKind('spire'), -0.15, true);
    const palmTrunk = new THREE.CylinderGeometry(0.18, 0.34, 4.2, 6); palmTrunk.translate(0, 2.1, 0);
    const palmCrown = new THREE.ConeGeometry(2.2, 1.3, 6); palmCrown.scale(1, 0.68, 1);
    palmCrown.translate(0, 4.3, 0);
    add(palmTrunk, 0x86613e, byKind('oasis'), -0.1);
    add(palmCrown, 0xffffff, byKind('oasis'), -0.1, true);
    const scrub = new THREE.DodecahedronGeometry(0.95, 1); scrub.scale(1.25, 0.7, 1.25);
    add(scrub, 0xffffff, byKind('scrub'), 0.25, true);
  }

  private generateSeededPlacements(): void {
    const rockColors = [
      new THREE.Color(0x9a9182),
      new THREE.Color(0x887f70),
      new THREE.Color(0xa99b83),
    ];
    const bushColors = [
      new THREE.Color(0x7c7444),
      new THREE.Color(0x6b6a3c),
      new THREE.Color(0x8d7b4a),
    ];

    // Seed props sparsely on playable cells (filtered out on owned cells in update)
    for (let row = 0; row < GRID_SIZE; row++) {
      for (let col = 0; col < GRID_SIZE; col++) {
        const cellId = row * GRID_SIZE + col;
        const roll = hash2D(row * 19 + 3, col * 23 + 7);
        const center = cellToWorldCenter(row, col);
        const jx = (hash2D(row * 31, col * 11) - 0.5) * 6.5;
        const jz = (hash2D(row * 17, col * 37) - 0.5) * 6.5;
        const x = center.x + jx;
        const z = center.z + jz;

        if (roll < 0.11 && this.rockPlacements.length < 22) { // owner 12:16 deeper6: sparser rocks, world not random clutter
          this.rockPlacements.push({
            x,
            z,
            rotY: hash2D(row + 5, col + 9) * Math.PI * 2,
            scale: 0.55 + hash2D(row * 7, col * 13) * 0.85,
            cellId,
            tint: rockColors[Math.floor(hash2D(row, col) * rockColors.length)],
          });
        } else if (roll >= 0.11 && roll < 0.22 && this.bushPlacements.length < 18) {
          this.bushPlacements.push({
            x,
            z,
            rotY: hash2D(row + 15, col + 19) * Math.PI * 2,
            scale: 0.65 + hash2D(row * 11, col * 3) * 0.7,
            cellId,
            tint: bushColors[Math.floor(hash2D(col, row) * bushColors.length)],
          });
        } else if (roll >= 0.94 && this.palmPlacements.length < 10) {
          this.palmPlacements.push({
            x,
            z,
            rotY: hash2D(row + 25, col + 29) * Math.PI * 2,
            scale: 0.85 + hash2D(row * 2, col * 5) * 0.35,
            cellId,
            tint: new THREE.Color(0x4f7f46),
          });
        }
      }
    }

    // Outer wilderness ring beyond playable 12x12 (fading naturally into fog)
    if (!this.includeBeauty) return;
    for (let i = 0; i < 84; i++) {
      const angle = (i / 84) * Math.PI * 2 + hash2D(i, 41) * 0.22;
      const radius = PLAYABLE_HALF + 14 + hash2D(i * 3, 71) * 46;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const mapped = worldToCell(x, z);
      if (mapped) continue;

      if (i % 3 === 0) {
        this.bushPlacements.push({
          x,
          z,
          rotY: hash2D(i, 9) * Math.PI * 2,
          scale: 0.85 + hash2D(i, 19) * 0.8,
          cellId: null,
          tint: bushColors[i % bushColors.length],
        });
      } else {
        this.rockPlacements.push({
          x,
          z,
          rotY: hash2D(i, 12) * Math.PI * 2,
          scale: 0.8 + hash2D(i, 24) * 1.25,
          cellId: null,
          tint: rockColors[i % rockColors.length],
        });
      }
    }
  }

  public sync(
    cubes: Cube[],
    seaCoords: Array<{ x: number; z: number }>
  ): void {
    const ownedIds = new Set<number>();
    for (const c of cubes) {
      if (c.owner === 'player' || c.naturalFeature) ownedIds.add(c.id);
    }
    // Forest trees follow ownership/feature changes only.
    const signature = cubes
      .map((c) => `${c.owner === 'player' ? 1 : 0}${c.naturalFeature ?? ''}`)
      .join(',');
    if (signature !== this.forestSignature) {
      this.forestSignature = signature;
      const trees = generateForestTreePlacements(cubes);
      this.forestTrunksMesh.count = trees.length;
      this.forestCanopiesMesh.count = trees.length;
      trees.forEach((tree, i) => {
        const y = getTerrainHeightAt(tree.x, tree.z, seaCoords) - 0.08;
        this.dummy.position.set(tree.x, y, tree.z);
        this.dummy.rotation.set(0, tree.rotY, 0);
        this.dummy.scale.setScalar(tree.scale);
        this.dummy.updateMatrix();
        this.forestTrunksMesh.setMatrixAt(i, this.dummy.matrix);
        this.forestCanopiesMesh.setMatrixAt(i, this.dummy.matrix);
        this.forestCanopiesMesh.setColorAt(i, tree.tint);
      });
      this.forestTrunksMesh.instanceMatrix.needsUpdate = true;
      this.forestCanopiesMesh.instanceMatrix.needsUpdate = true;
      if (this.forestCanopiesMesh.instanceColor) {
        this.forestCanopiesMesh.instanceColor.needsUpdate = true;
      }
    }

    const updateList = (
      placements: PropPlacement[],
      mesh: THREE.InstancedMesh,
      yOffset: number,
      tilt = 0
    ) => {
      for (let i = 0; i < placements.length; i++) {
        const p = placements[i];
        const actualCell = worldToCell(p.x, p.z);
        const hidden = (p.cellId !== null && ownedIds.has(p.cellId))
          || (actualCell !== null && ownedIds.has(actualCell.id))
          || this.insideNeighbourKingdom(p.x, p.z);
        if (hidden) {
          this.dummy.position.set(0, -50, 0);
          this.dummy.scale.setScalar(0.0001);
        } else {
          const y = getTerrainHeightAt(p.x, p.z, seaCoords) + yOffset;
          this.dummy.position.set(p.x, y, p.z);
          this.dummy.rotation.set(tilt, p.rotY, tilt * 0.5);
          this.dummy.scale.setScalar(p.scale);
        }
        this.dummy.updateMatrix();
        mesh.setMatrixAt(i, this.dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    updateList(this.rockPlacements, this.rocksMesh, 0.35);
    updateList(this.bushPlacements, this.bushesMesh, 0.28);
    updateList(this.palmPlacements, this.palmTrunksMesh, -0.1, 0.08);
    updateList(this.palmPlacements, this.palmCrownsMesh, -0.1, 0.08);
    // V3.10: world beauty sits on the same height field and hides
    // in sea/shore, so coast, beach and purchased sea stay true.
    for (const { mesh, items, yOffset } of this.beautyMeshes) {
      items.forEach((p, i) => {
        if (this.insideNeighbourKingdom(p.x, p.z) || getSeaShoreDistAt(p.x, p.z, seaCoords) < 3) {
          this.dummy.position.set(0, -60, 0);
          this.dummy.scale.setScalar(0.0001);
        } else {
          this.dummy.position.set(p.x, getTerrainHeightAt(p.x, p.z, seaCoords) + yOffset, p.z);
          this.dummy.rotation.set(0, p.rotY, 0);
          this.dummy.scale.setScalar(p.scale);
        }
        this.dummy.updateMatrix();
        mesh.setMatrixAt(i, this.dummy.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  // Night grading like the basic terrain: visible, never glowing.
  public setNightTint(factor: number): void {
    this.forestTrunkMat.color.setHex(0x7a5a3c).multiplyScalar(factor);
    this.forestCanopyMat.color.setScalar(factor);
    for (const { mat, base } of this.beautyMats) mat.color.copy(base).multiplyScalar(factor);
  }

  public dispose(): void {
    const meshes = [
      this.rocksMesh,
      this.bushesMesh,
      this.palmTrunksMesh,
      this.palmCrownsMesh,
      this.forestTrunksMesh,
      this.forestCanopiesMesh,
      ...this.beautyMeshes.map((b) => b.mesh),
    ];
    for (const m of meshes) {
      m.geometry.dispose();
      if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
      else m.material.dispose();
    }
  }
}
