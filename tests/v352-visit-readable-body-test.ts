/**
 * V3.52 — live V3.51 sim: neighbour people move with dark legs,
 * but head+torso read as ONE white mass, arms invisible, because
 * unpublished neutral cloth covered everything (light robe +
 * white turban + sleeves in robe colour inside robe silhouette).
 * Fix: even unpublished, body reads as a real citizen — skin
 * head/arms/hands separated from torso, dark neutral headgear,
 * neutral belt/trim/shoes separating parts. No guessed owner
 * colours: one identical neutral scheme for everyone, declared.
 * Published real clothes stay exactly as published.
 */
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import type { CitizenAppearance } from '../src/game/kingdomShape';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
};

const mgr = new PeopleAgentsManager(null, true);
const build = mgr.createNeighbourBody.bind(mgr);
const meshesOf = (root: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); });
  return out;
};
const colour = (m: THREE.Mesh) =>
  (m.material as THREE.MeshBasicMaterial)?.color?.getHex?.() ?? -1;
const coloursOf = (root: THREE.Object3D) => meshesOf(root)
  .filter((m) => m.visible && !(m.material as THREE.Material).transparent)
  .map(colour);

const plain = build(null, 0);
const plain2 = build(null, 5);
const cols = coloursOf(plain.root);
const SKIN = 0xd2a47c;

// Head + 2 arms + 2 hands all skin, distinct from cloth.
check('unpublished: head/arms/hands skin (>=5 skin parts)',
  cols.filter((c) => c === SKIN).length >= 5);
// Arms are separate pivots outside torso silhouette, swinging.
check('unpublished: arm pivots separated from torso (|x|>=0.32)',
  Math.abs(plain.limbs.armL.position.x) >= 0.32
  && Math.abs(plain.limbs.armR.position.x) >= 0.32);
mgr.swingNeighbourLimbs(plain.limbs, plain.role, Math.PI / 2, true);
check('unpublished: arms swing counterphase',
  plain.limbs.armL.rotation.x < -0.1 && plain.limbs.armR.rotation.x > 0.1);
// At least 4 distinct part colours: skin / robe / headgear+trim / belt+shoes.
const distinct = [...new Set(cols.filter((c) => c >= 0))];
check('unpublished: >=4 distinct part colours (not one white mass)',
  distinct.length >= 4);
// No near-white part dominates: lightest colour is the neutral robe,
// clearly darker than the old white turban 0xeee2c4.
const lum = (c: number) => ((c >> 16 & 255) + (c >> 8 & 255) + (c & 255)) / 3;
check('unpublished: no near-white part (max luminance < 190)',
  Math.max(...distinct.map(lum)) < 190);
// Headgear/trim dark neutral present, distinct from skin and robe.
check('unpublished: dark neutral headgear/trim present',
  distinct.some((c) => c !== SKIN && lum(c) < 110));
// Identical neutral scheme for everyone — no per-person guess.
check('unpublished: identical scheme for everyone',
  JSON.stringify([...cols].sort()) === JSON.stringify(coloursOf(plain2.root).sort()));
check('unpublished: same full body, no capsule',
  meshesOf(plain.root).length >= 10
  && meshesOf(plain.root).every((m) => m.geometry.type !== 'CapsuleGeometry'));

// Published: exact real clothes untouched by neutral scheme.
const app: CitizenAppearance = {
  robe: 0x7a2e2e, accent: 0xd8ab3d, skin: 0x8a5f3d,
  shoes: 0x4a2f1d, role: 'farmer',
};
const pub = build(app, 2);
const pubCols = coloursOf(pub.root);
check('published robe/skin/shoes/accent exact',
  [app.robe, app.skin, app.shoes, app.accent].every((c) => pubCols.includes(c as number)));
check('version stamp V3.52',
  readFileSync('src/game/updateGuard.ts', 'utf8').includes("'V3.52'"));

console.log(`\nv352 ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
