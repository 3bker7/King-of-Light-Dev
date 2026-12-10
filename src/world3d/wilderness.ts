import * as THREE from 'three';
import { GRID_SIZE } from '../game/constants';
import type { Cube } from '../game/types';
import {
  cellToWorldCenter,
  getLandformWeightsAt,
  getTerrainHeightAt,
  hash2D,
  PLAYABLE_HALF,
  worldToCell,
} from './worldMath';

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

  private readonly dummy = new THREE.Object3D();

  constructor() {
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

        if (roll < 0.30 && this.rockPlacements.length < 58) {
          this.rockPlacements.push({
            x,
            z,
            rotY: hash2D(row + 5, col + 9) * Math.PI * 2,
            scale: 0.55 + hash2D(row * 7, col * 13) * 0.85,
            cellId,
            tint: rockColors[Math.floor(hash2D(row, col) * rockColors.length)],
          });
        } else if (roll >= 0.30 && roll < 0.56 && this.bushPlacements.length < 52) {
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
        const hidden = p.cellId !== null && ownedIds.has(p.cellId);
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
  }

  // Night grading like the basic terrain: visible, never glowing.
  public setNightTint(factor: number): void {
    this.forestTrunkMat.color.setHex(0x7a5a3c).multiplyScalar(factor);
    this.forestCanopyMat.color.setScalar(factor);
  }

  public dispose(): void {
    const meshes = [
      this.rocksMesh,
      this.bushesMesh,
      this.palmTrunksMesh,
      this.palmCrownsMesh,
      this.forestTrunksMesh,
      this.forestCanopiesMesh,
    ];
    for (const m of meshes) {
      m.geometry.dispose();
      if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
      else m.material.dispose();
    }
  }
}
