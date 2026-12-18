/**
 * V3.51 — owner screenshot V3.50: neighbour people are white
 * featureless capsules, not walking like the real thing; only
 * the owner's own kingdom works right. Fix: neighbour bodies are
 * built by the SAME citizen body builder + walk animation as
 * peopleAgents (head/skin/arms/legs/shoes/limb swing/bob/heading).
 * Published real clothes as-is; unpublished = neutral cloth on
 * the same full body, declared, no guessed colours.
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import {
  buildKingdomShape, sanitizeKingdomShape, kingdomShapeWire,
  citizenAppearance, type CitizenAppearance,
} from '../src/game/kingdomShape';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
};

const mgr = new PeopleAgentsManager(null, true);
const build = (mgr as unknown as {
  createNeighbourBody?: (
    a: CitizenAppearance | null, variant: number,
  ) => { root: THREE.Group; bodyPivot: THREE.Group; limbs: Record<string, THREE.Group>; role: string };
}).createNeighbourBody?.bind(mgr);
check('neighbour body builder exists on PeopleAgentsManager', !!build);

const meshesOf = (root: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); });
  return out;
};
const coloursOf = (root: THREE.Object3D) => meshesOf(root).map((m) => {
  const mat = m.material as THREE.MeshBasicMaterial;
  return mat?.color?.getHex?.() ?? -1;
});

if (build) {
  const app: CitizenAppearance = {
    robe: 0x7a2e2e, accent: 0xd8ab3d, skin: 0x8a5f3d,
    shoes: 0x4a2f1d, role: 'farmer',
  };
  const body = build(app, 2);
  const meshes = meshesOf(body.root);
  check('full citizen body, not a capsule (many parts)', meshes.length >= 10);
  check('no CapsuleGeometry anywhere in neighbour body',
    meshes.every((m) => m.geometry.type !== 'CapsuleGeometry'));
  check('articulated limbs: armL/armR/legL/legR pivots',
    ['armL', 'armR', 'legL', 'legR'].every((k) => body.limbs[k]?.isGroup));
  check('limbs carry meshes (sleeves/hands/legs/shoes)',
    Object.values(body.limbs).every((p) => meshesOf(p).length >= 2));
  const colours = coloursOf(body.root);
  check('published robe colour worn exactly', colours.includes(app.robe));
  check('published skin colour worn exactly', colours.includes(app.skin));
  check('published shoe colour worn exactly', colours.includes(app.shoes));
  check('published accent colour worn exactly', colours.includes(app.accent));
  check('role preserved (farmer kit)', body.role === 'farmer');

  // Walk animation: limbs swing in counterphase, settle at rest.
  const swing = (mgr as unknown as {
    swingNeighbourLimbs?: (l: unknown, role: string, phase: number, moving: boolean) => void;
  }).swingNeighbourLimbs?.bind(mgr);
  check('neighbour limb-swing animator exists', !!swing);
  if (swing) {
    swing(body.limbs, body.role, Math.PI / 2, true);
    check('legs swing counterphase while walking',
      body.limbs.legL.rotation.x > 0.2 && body.limbs.legR.rotation.x < -0.2);
    check('arms swing counterphase while walking',
      body.limbs.armL.rotation.x < -0.1 && body.limbs.armR.rotation.x > 0.1);
    swing(body.limbs, body.role, Math.PI / 2, false);
    check('limbs settle to rest when paused',
      Math.abs(body.limbs.legL.rotation.x) < 0.01
      && Math.abs(body.limbs.armL.rotation.x) < 0.01);
  }

  // Unpublished: same full body, one neutral cloth, no guessed palette.
  const plain1 = build(null, 0);
  const plain2 = build(null, 5);
  check('unpublished = same full body structure',
    meshesOf(plain1.root).length >= 10
    && meshesOf(plain1.root).every((m) => m.geometry.type !== 'CapsuleGeometry'));
  check('unpublished cloth identical for everyone (no per-person guess)',
    JSON.stringify(coloursOf(plain1.root).sort())
    === JSON.stringify(coloursOf(plain2.root).sort()));
}

// Publish/read: an account that entered dev and published its
// clothes is seen by another visitor with those exact clothes.
const citizen = {
  id: 11, gender: 'm', birthMonth: -360, jobThemeId: 'farm',
  wealth: 200, wealthClass: 'rich',
  wardrobe: { outfits: [{ palette: 1, style: 2, band: 2, wear: 0, boughtMonth: 3 }], current: 0, shoes: { band: 2, wear: 0, boughtMonth: 3 } },
} as never;
const shape = buildKingdomShape([], 2000, {
  population: 1, citizens: [citizen], totalMonths: 12,
} as never);
const seen = sanitizeKingdomShape(kingdomShapeWire(shape)).visual?.appearances?.[0];
check('visitor reads publisher real appearance exactly',
  // Standing-seat law: publish had no workplace cubes, so the
  // direct read must also pass an empty working set.
  JSON.stringify(seen) === JSON.stringify(citizenAppearance(citizen, 12, false, new Set())));
if (build && seen) {
  const colours = coloursOf(build(seen, 0).root);
  check('visitor body wears publisher robe/skin/shoes exactly',
    colours.includes(seen.robe) && colours.includes(seen.skin)
    && (seen.shoes === null || colours.includes(seen.shoes)));
}

// Engine wiring: no capsule builder left, limbs animated in update.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
check('engine has no CapsuleGeometry neighbour person',
  !engine.includes('CapsuleGeometry'));
check('engine builds neighbour via peopleAgents body builder',
  engine.includes('createNeighbourBody'));
check('engine swings neighbour limbs while walking',
  engine.includes('swingNeighbourLimbs'));
check('version stamp V3.51+',
  /GAME_VERSION = 'V3\.(5[1-9]|[6-9]\d|\d{3,})'/.test(readFileSync('src/game/updateGuard.ts', 'utf8')));

console.log(`\nv351 ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
