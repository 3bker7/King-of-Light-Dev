// V3.2486 — real citizen model (owner: movement /
// animation / characters «very bad and unrealistic»).
// Quaternius Man, public domain CC0, pruned to
// idle/walk/punch + procedural shemagh covering the
// face: 83,560 bytes raw, 1,378 triangles, 5 draws.
// Loaded LAZILY once after the scene starts (idle
// callback + dynamic import), never blocking entry;
// until it lands — and forever if it fails — the
// procedural body in peopleAgents is the fallback.
// Clones share geometry (SkeletonUtils) and cached
// tint materials; only skeletons/mixers are per body.
import * as THREE from 'three';
import { actionForRole, actionPose } from './actionPose';

export const CITIZEN_MODEL_URL =
  '/models/citizen-quaternius-pruned.glb';
/** World scale: model height 4.76 -> adult 2.13. */
export const CITIZEN_MODEL_SCALE = 0.447;
export const CITIZEN_MODEL_HEIGHT = 2.13;
/** V3.2488 Instinct live: ~20px, shemagh unreadable.
 *  Height law (2.13 vs 2.00 door) stays; silhouette
 *  widens 1.18 so body + shemagh read at phone size. */
export const CITIZEN_MODEL_WIDTH_SCALE = 1.18;
/** V3.2503: white shemagh vs sand/robe contrast is
 *  1.28-1.41:1 — unreadable at ~15px. Dark agal band
 *  baked as vertex colours multiplying the tint
 *  (advisor gold / elder white keep identity below
 *  it): crown ring 0.06, next ring 0.22 so the
 *  gradient band itself stays dark at 4px head. */
export const AGAL_MULTIPLIER = 0.06;
export const AGAL_MID_MULTIPLIER = 0.22;

export type CitizenClip = 'idle' | 'walk' | 'punch' | 'fish';

/** Roles whose real work is a strike (dig/hoe/saw/
 *  hammer/knead): punch is their work clip. Fisher,
 *  shopkeeper, manager, police keep idle — no fake
 *  punch renamed as fishing or serving. */
const PUNCH_ROLES: ReadonlySet<string> = new Set([
  'miner', 'farmer', 'woodcutter', 'baker', 'miller',
]);

/** Clip by the agent's REAL ground speed and state:
 *  moving walks at his pace, strike-work punches,
 *  everything else idles (bodyPivot poses for pray/
 *  eat/play/talk still ride on top in peopleAgents).
 *  V3.2526: theme rides along — workshop/blacksmith/
 *  shoe staff carry role 'shopkeeper' while their
 *  pose law is hammer, so role alone idled the rig
 *  at the bench. Same actionForRole law as the pose:
 *  strike actions punch, serve/tend/fish idle. */
const STRIKE_ACTIONS: ReadonlySet<string> = new Set([
  'dig', 'hoe', 'saw', 'hammer', 'knead',
]);
export function clipForCitizen(input: {
  speed: number; state: string; role: string;
  themeId?: string;
}): CitizenClip {
  if (input.speed > 0.12) return 'walk';
  // V3.2544: fisher WORKING is fish (cast/wait/reel
  // overlay + rod), never idle and never fake punch.
  if (input.state === 'WORKING' &&
    actionForRole(input.role, input.themeId) === 'fish')
    return 'fish';
  if (input.state === 'WORKING' && (
    PUNCH_ROLES.has(input.role) ||
    STRIKE_ACTIONS.has(actionForRole(input.role, input.themeId))
  )) return 'punch';
  return 'idle';
}

/** Walk clip (1.04s) pace follows ground speed AND
 *  stature (V3.2520): stride length scales with the
 *  body, so a child (0.6) at adult cadence slid his
 *  feet ~40% behind the ground. Authored stride is
 *  1.7 u/s at adult stature; clamps scale with it so
 *  feet never blur or crawl at any height. */
export function walkTimeScale(
  speed: number, heightScale = 1,
): number {
  if (!Number.isFinite(speed)) return 1;
  const h = Number.isFinite(heightScale) && heightScale > 0
    ? Math.min(1.4, Math.max(0.4, heightScale)) : 1;
  return Math.min(1.9 / h, Math.max(0.5, speed / (1.7 * h)));
}

export interface CitizenRigOptions {
  agentId: number;
  /** Garment colour (role uniform / owned outfit /
   *  dress / child / advisor teal) — truthful tint. */
  shirt: number;
  pants: number;
  skin: number;
  shemagh: number;
  woman: boolean;
  /** V3.2544: fisher carries a visible rod in the rig. */
  fisher?: boolean;
  /** Touch devices: basic materials, the guaranteed-
   *  visible precedent (Redmi citizens vanished on
   *  standard materials, 2026-12-10). */
  basic: boolean;
}

export interface CitizenRig {
  root: THREE.Group;
  materials: THREE.Material[];
  update(dt: number, clip: CitizenClip, speed: number,
    heightScale?: number): void;
}

type LoadState = 'idle' | 'loading' | 'ready' | 'failed';

export class CitizenModelLibrary {
  private state: LoadState = 'idle';
  private scene: THREE.Object3D | null = null;
  private clips: THREE.AnimationClip[] = [];
  private cloneFn: ((o: THREE.Object3D) => THREE.Object3D) | null =
    null;
  private waiters: Array<() => void> = [];
  private materialCache = new Map<string, THREE.Material>();
  /** Women wear hijab, never an agal: shared clone of
   *  the shemagh geometry with colour=1 everywhere. */
  private plainShemaghGeo: THREE.BufferGeometry | null = null;

  get ready(): boolean { return this.state === 'ready'; }
  get failed(): boolean { return this.state === 'failed'; }

  /** Schedule the one lazy load after scene start.
   *  Safe to call every construction: only the first
   *  call loads; ready callers fire immediately. */
  ensureLoaded(onReady: () => void): void {
    if (this.state === 'ready') { onReady(); return; }
    if (this.state === 'failed') return;
    this.waiters.push(onReady);
    if (this.state !== 'idle') return;
    this.state = 'loading';
    if (typeof document === 'undefined') {
      this.state = 'failed';
      this.waiters = [];
      return;
    }
    const start = () => { void this.load(); };
    const ric = (window as unknown as {
      requestIdleCallback?: (
        cb: () => void, opts?: { timeout: number }) => void;
    }).requestIdleCallback;
    if (ric) ric(start, { timeout: 2500 });
    else window.setTimeout(start, 0);
  }

  private async load(): Promise<void> {
    try {
      const [{ GLTFLoader }, SkeletonUtils] = await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/utils/SkeletonUtils.js'),
      ]);
      const gltf = await new GLTFLoader()
        .loadAsync(CITIZEN_MODEL_URL);
      const names = gltf.animations.map((a) => a.name);
      if (!names.includes('idle') || !names.includes('walk') ||
          !names.includes('punch')) {
        throw new Error(`citizen clips missing: ${names}`);
      }
      // V3.2503: bake agal vertex colours ONCE on the
      // shared shemagh geometry before ready (clones
      // share it; a vertexColors material on geometry
      // without colour renders black). Bind-pose z is
      // height: crown ring z>=0.0478, next z>=0.0435.
      gltf.scene.traverse((o) => {
        const mesh = o as THREE.SkinnedMesh;
        if (!mesh.isMesh) return;
        const mat = mesh.material as THREE.Material;
        if (mat.name !== 'Shemagh') return;
        const geo = mesh.geometry;
        const pos = geo.getAttribute('position');
        const colours = new Float32Array(pos.count * 3);
        for (let i = 0; i < pos.count; i++) {
          const z = pos.getZ(i);
          const m = z >= 0.0478 ? AGAL_MULTIPLIER
            : z >= 0.0435 ? AGAL_MID_MULTIPLIER : 1;
          colours.set([m, m, m], i * 3);
        }
        geo.setAttribute('color',
          new THREE.BufferAttribute(colours, 3));
        const plain = geo.clone();
        plain.setAttribute('color', new THREE.BufferAttribute(
          new Float32Array(pos.count * 3).fill(1), 3));
        this.plainShemaghGeo = plain;
      });
      this.scene = gltf.scene;
      this.clips = gltf.animations;
      this.cloneFn = SkeletonUtils.clone as
        (o: THREE.Object3D) => THREE.Object3D;
      this.state = 'ready';
      const waiters = this.waiters;
      this.waiters = [];
      for (const w of waiters) {
        try { w(); } catch { /* one body never blocks others */ }
      }
    } catch {
      // Procedural fallback stays forever; never retry
      // in a loop on a phone connection.
      this.state = 'failed';
      this.waiters = [];
    }
  }

  /** Shared tint material per part+colour+device class. */
  materialFor(part: string, hex: number, basic: boolean):
      THREE.Material {
    const key = `${basic ? 'b' : 's'}:${part}:${hex}`;
    let mat = this.materialCache.get(key);
    if (!mat) {
      mat = basic
        ? new THREE.MeshBasicMaterial({
            color: hex,
            vertexColors: part === 'shemagh',
            side: part === 'shemagh'
              ? THREE.DoubleSide : THREE.FrontSide,
          })
        : new THREE.MeshStandardMaterial({
            color: hex, roughness: 0.87, metalness: 0,
            vertexColors: part === 'shemagh',
            side: part === 'shemagh'
              ? THREE.DoubleSide : THREE.FrontSide,
          });
      this.materialCache.set(key, mat);
    }
    return mat;
  }

  /** One rig: skeleton clone (geometry shared with
   *  every citizen), tint materials from the cache,
   *  own mixer with idle/walk/punch crossfades.
   *  Null until ready — caller keeps procedural. */
  createRig(opts: CitizenRigOptions): CitizenRig | null {
    if (!this.ready || !this.scene || !this.cloneFn) return null;
    const root = new THREE.Group();
    root.name = 'citizenModel';
    // bodyPivot already carries adult 1.6 / child 0.6 /
    // advisor 1.12 / per-citizen height; rig local
    // scale lands the adult at exactly 2.13 world.
    const local = CITIZEN_MODEL_SCALE / 1.6;
    root.scale.set(
      local * CITIZEN_MODEL_WIDTH_SCALE * (opts.woman ? 0.92 : 1),
      local,
      local * CITIZEN_MODEL_WIDTH_SCALE * (opts.woman ? 0.92 : 1));
    // Measured animated bounds: feet rest ~0.13 model
    // units above origin in every clip — drop the rig
    // so shoes touch the ground, never float.
    root.position.y = -0.13 * CITIZEN_MODEL_SCALE / 1.6;
    const body = this.cloneFn(this.scene);
    const tint: Record<string, number> = {
      Shirt: opts.shirt, Pants: opts.pants,
      Socks: opts.pants, Skin: opts.skin,
      Shemagh: opts.shemagh,
    };
    const materials: THREE.Material[] = [];
    body.traverse((o) => {
      const mesh = o as THREE.SkinnedMesh;
      if (!mesh.isMesh) return;
      const src = mesh.material as THREE.Material;
      const part = (src.name || 'Shirt').toLowerCase();
      const hex = tint[src.name] ?? opts.shirt;
      // V3.2503: hijab carries no agal band.
      if (opts.woman && src.name === 'Shemagh' &&
          this.plainShemaghGeo)
        mesh.geometry = this.plainShemaghGeo;
      mesh.material = this.materialFor(part, hex, opts.basic);
      if (!materials.includes(mesh.material))
        materials.push(mesh.material);
      mesh.castShadow = true;
      // Skinned bounds are bind-pose; culling by them
      // pops limbs at screen edges.
      mesh.frustumCulled = false;
      mesh.userData.agentId = opts.agentId;
      // Shared geometry/materials: neighbour disposal
      // must never dispose these (WorldEngine guard).
      mesh.userData.sharedCitizenModel = true;
    });
    root.add(body);
    // V3.2544: visible fishing rod in rig-local model
    // units (procedural rod 1.25u world / 0.447 scale),
    // pivoting at the casting hand height; hidden
    // unless the fish clip is actually playing.
    let fisherRod: THREE.Group | null = null;
    if (opts.fisher) {
      fisherRod = new THREE.Group();
      fisherRod.name = 'fisherRod';
      fisherRod.position.set(0.85, 2.58, 0.3);
      const rodGeo = new THREE.CylinderGeometry(
        0.03, 0.055, 2.8, 6);
      rodGeo.translate(0, 1.4, 0);
      const rod = new THREE.Mesh(rodGeo,
        this.materialFor('shirt', 0x8a6b42, opts.basic));
      rod.castShadow = true;
      rod.frustumCulled = false;
      rod.userData.agentId = opts.agentId;
      fisherRod.add(rod);
      fisherRod.visible = false;
      root.add(fisherRod);
    }
    const bone = (name: string) =>
      body.getObjectByName(name) ?? null;
    const upperArmR = bone('UpperArm.R');
    const upperArmL = bone('UpperArm.L');
    const mixer = new THREE.AnimationMixer(body);
    const actions = {} as Record<
      Exclude<CitizenClip, 'fish'>, THREE.AnimationAction>;
    for (const name of ['idle', 'walk', 'punch'] as const) {
      const clip = this.clips.find((c) => c.name === name)!;
      const action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopRepeat, Infinity);
      actions[name] = action;
    }
    // Deterministic phase offset: a crowd never idles
    // or walks in sync.
    const phase = (Math.abs(opts.agentId) % 97) / 97;
    actions.idle.time = phase * actions.idle.getClip().duration;
    actions.walk.time = phase * actions.walk.getClip().duration;
    actions.idle.play();
    let current: Exclude<CitizenClip, 'fish'> = 'idle';
    let fishPhase = phase * Math.PI * 4;
    const swing = new THREE.Quaternion();
    const parentWorld = new THREE.Quaternion();
    const parentInv = new THREE.Quaternion();
    const xAxis = new THREE.Vector3(1, 0, 0);
    // Rotate a bone around the WORLD x axis (cast
    // forward/back) whatever its local bind axes are.
    const swingBone = (b: THREE.Object3D | null,
      angle: number) => {
      if (!b?.parent) return;
      b.parent.getWorldQuaternion(parentWorld);
      parentInv.copy(parentWorld).invert();
      swing.setFromAxisAngle(xAxis, angle);
      const local = parentInv.clone()
        .multiply(swing).multiply(parentWorld);
      b.quaternion.premultiply(local);
    };
    return {
      root,
      materials,
      update(dt: number, clip: CitizenClip, speed: number,
        heightScale = 1) {
        if (dt <= 0) return;
        const base = clip === 'fish' ? 'idle' : clip;
        if (base !== current) {
          const next = actions[base];
          next.reset().setEffectiveWeight(1).play();
          actions[current].crossFadeTo(next, 0.18, false);
          current = base;
        }
        actions.walk.setEffectiveTimeScale(
          walkTimeScale(speed, heightScale));
        mixer.update(dt);
        if (fisherRod) fisherRod.visible = clip === 'fish';
        if (clip === 'fish') {
          fishPhase += dt * 5.0;
          const pose = actionPose('fish', fishPhase);
          swingBone(upperArmR, pose.armR);
          swingBone(upperArmL, pose.armL);
          if (fisherRod)
            fisherRod.rotation.x = pose.armR * 0.55 - 0.9;
        }
      },
    };
  }
}

export const citizenModel = new CitizenModelLibrary();
