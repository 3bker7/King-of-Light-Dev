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

export type CitizenClip =
  'idle' | 'walk' | 'punch' | 'fish' | 'serve' | 'tend'
  | 'buy' | 'play' | 'rest' | 'talk';
/** Actions with no GLB clip: idle mixer base plus
 *  the actionPose arm overlay after the mixer.
 *  V3.2627: buy/play/rest/talk join the work overlays —
 *  the procedural fallback animated shopping, playing,
 *  resting and talking, but the rig idled through all
 *  of them once the model loaded. Cadence matches the
 *  procedural branch each action rides in peopleAgents. */
type OverlayClip = 'fish' | 'serve' | 'tend'
  | 'buy' | 'play' | 'rest' | 'talk';
const isOverlayClip = (clip: CitizenClip): clip is OverlayClip =>
  clip === 'fish' || clip === 'serve' || clip === 'tend' ||
  clip === 'buy' || clip === 'play' || clip === 'rest' ||
  clip === 'talk';
const OVERLAY_CADENCE: Record<OverlayClip, number> = {
  fish: 5.0, serve: 5.0, tend: 5.0,
  buy: 3.2, play: 4.4, rest: 1.6, talk: 3.6,
};

/** Roles whose real work is a strike (dig/hoe/saw/
 *  hammer/knead): punch is their work clip. Fisher,
 *  shopkeeper, manager and police use their own
 *  overlay below — no fake punch renamed as work. */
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
 *  strike actions punch; fish/serve/tend overlay. */
const STRIKE_ACTIONS: ReadonlySet<string> = new Set([
  'dig', 'hoe', 'saw', 'hammer', 'knead',
]);
export function clipForCitizen(input: {
  speed: number; state: string; role: string;
  themeId?: string;
  /** V3.2627: real leisure venue of an ON_BREAK dwell. */
  breakThemeId?: string;
  /** V3.2627: a real conversation partner stands by. */
  talking?: boolean;
  /** V3.2777 NoorBrain animation law: work clips only inside
   *  or immediately beside the real workplace — WORKING state
   *  alone never digs at the palace. Undefined keeps the
   *  legacy caller contract; peopleAgents always passes it. */
  atWorkplace?: boolean;
}): CitizenClip {
  if (input.speed > 0.12) return 'walk';
  if (input.talking) return 'talk';
  if (input.state === 'PLAYING') return 'play';
  if (input.state === 'ON_BREAK') {
    // Outdoor venues only: indoor dwellers are hidden
    // inside their building, no rig pose owed there.
    if (input.breakThemeId === 'shop' ||
        input.breakThemeId === 'grand_market') return 'buy';
    // V3.2632: no break theme = street-stroll dwell —
    // rests like garden/palace, never rig idle.
    if (!input.breakThemeId ||
        input.breakThemeId === 'garden' ||
        input.breakThemeId === 'palace') return 'rest';
    return 'idle';
  }
  if (input.state === 'WAITING' ||
      input.state === 'PATROL' ||
      input.state === 'GATHERING' ||
      input.state === 'AT_HOME') return 'rest';
  if (input.state !== 'WORKING') return 'idle';
  if (input.atWorkplace === false) return 'idle';
  const action = actionForRole(input.role, input.themeId);
  // V3.2544 fish, V3.2546 serve/tend: WORKING overlay
  // work, never idle and never fake punch. Before
  // V3.2546 shopkeeper/manager/police idled all shift
  // while their pose rode hidden procedural limbs.
  if (action === 'fish' || action === 'serve' ||
      action === 'tend')
    return action;
  if (PUNCH_ROLES.has(input.role) ||
      STRIKE_ACTIONS.has(action))
    return 'punch';
  return 'idle';
}

/** Walk clip (1.04s) pace follows ground speed AND
 *  stature (V3.2520): stride length scales with the
 *  body, so a child (0.6) at adult cadence slid his
 *  feet ~40% behind the ground. Authored stride is
 *  1.7 u/s at adult stature; clamps scale with it so
 *  feet never blur or crawl at any height. */
/** V3.2749 owner walk law: the authored clip pace IS the
 *  citizen ground speed at 1x — one constant for the clip,
 *  the body, the gait and every walk-time estimate, so feet
 *  and ground can never disagree again (adult was 2.3). */
export const AUTHORED_WALK_SPEED = 1.7;
export const WALK_CLIP_SECONDS = 1.04;

export function walkTimeScale(
  speed: number, heightScale = 1,
): number {
  if (!Number.isFinite(speed)) return 1;
  const h = Number.isFinite(heightScale) && heightScale > 0
    ? Math.min(1.4, Math.max(0.4, heightScale)) : 1;
  return Math.min(1.9 / h,
    Math.max(0.5, speed / (AUTHORED_WALK_SPEED * h)));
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
    if (typeof document === 'undefined' || typeof window === 'undefined') {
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
    const upperLegR = bone('UpperLeg.R');
    const upperLegL = bone('UpperLeg.L');
    const mixer = new THREE.AnimationMixer(body);
    const actions = {} as Record<
      Exclude<CitizenClip, OverlayClip>, THREE.AnimationAction>;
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
    let current: Exclude<CitizenClip, OverlayClip> = 'idle';
    let overlayPhase = phase * Math.PI * 4;
    let overlayBlend = 0;
    let lastOverlay: OverlayClip | null = null;
    const swing = new THREE.Quaternion();
    const parentWorld = new THREE.Quaternion();
    const parentInv = new THREE.Quaternion();
    const localSwing = new THREE.Quaternion();
    const rootWorld = new THREE.Quaternion();
    const lateralAxis = new THREE.Vector3(1, 0, 0);
    // Rotate a bone around the body's own lateral
    // axis (cast forward/back) whatever its local
    // bind axes are. V3.2641: the axis was the fixed
    // world X, so overlay limbs swung in the world
    // YZ plane whatever way the citizen faced — an
    // east-facing buyer reached south, sideways
    // across his body. The rig root's world
    // quaternion carries the facing; its X is the
    // body's lateral axis in world space.
    const swingBone = (b: THREE.Object3D | null,
      angle: number) => {
      if (!b?.parent) return;
      root.getWorldQuaternion(rootWorld);
      lateralAxis.set(1, 0, 0)
        .applyQuaternion(rootWorld).normalize();
      b.parent.getWorldQuaternion(parentWorld);
      parentInv.copy(parentWorld).invert();
      swing.setFromAxisAngle(lateralAxis, angle);
      localSwing.copy(parentInv)
        .multiply(swing).multiply(parentWorld);
      b.quaternion.premultiply(localSwing);
    };
    return {
      root,
      materials,
      update(dt: number, clip: CitizenClip, speed: number,
        heightScale = 1) {
        if (dt <= 0) return;
        const base = isOverlayClip(clip) ? 'idle' : clip;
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
        // Overlay arms fade in/out over the idle base
        // instead of snapping when work starts/stops;
        // the last overlay keeps posing while it fades
        // under walk/idle. Same dt*5 phase cadence as
        // the procedural fallback workPose; fish keeps
        // its rod, serve/tend add no floating prop.
        if (isOverlayClip(clip)) lastOverlay = clip;
        const blendTarget = isOverlayClip(clip) ? 1 : 0;
        overlayBlend += Math.sign(blendTarget - overlayBlend) *
          Math.min(Math.abs(blendTarget - overlayBlend), dt / 0.18);
        if (lastOverlay && overlayBlend > 0) {
          const overlayAction = lastOverlay;
          overlayPhase += dt * OVERLAY_CADENCE[overlayAction];
          const pose = actionPose(overlayAction, overlayPhase);
          swingBone(upperArmR, pose.armR * overlayBlend);
          swingBone(upperArmL, pose.armL * overlayBlend);
          // V3.2629: legs take the pose too — a playing
          // child steps with the hop and every overlay
          // keeps its braced stance, like the fallback.
          swingBone(upperLegR, pose.legR * overlayBlend);
          swingBone(upperLegL, pose.legL * overlayBlend);
          if (fisherRod && overlayAction === 'fish')
            fisherRod.rotation.x =
              (pose.armR * overlayBlend) * 0.55 - 0.9;
        }
      },
    };
  }
}

export const citizenModel = new CitizenModelLibrary();
