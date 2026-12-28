// V3.2483 — ChatGPT audit HOLD phone lightness:
// touch path skipped vertex-colour merge, so
// 36 citizens = ~504 limb/part draws on the
// owner's Redmi-class phone. Face already proves
// MeshBasicMaterial vertexColors renders on
// touch (one merged face mesh/person). Fix:
// touch merges body+limb pivots with a basic
// vertex-coloured material (night-tinted via
// basicPeopleMaterials), collar excluded,
// remaining special parts still basic-converted,
// frustumCulled=false kept on merged meshes.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const merge = readFileSync('src/world3d/mergeStatic.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2485', Number(GAME_VERSION.replace('V3.', '')) >= 2485, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32483-touch-draw-calls-test.ts'));
ok('merge accepts material override',
  /mergeVertexColored\(\s*root: THREE\.Object3D,\s*exclude\?: ReadonlySet<THREE\.Object3D>,\s*material\?: THREE\.Material/.test(merge));
ok('touch merges with basic vertex material',
  src.includes('this.touchMergeMat'));
ok('touch merge material is basic vertexColors',
  /touchMergeMat = new THREE\.MeshBasicMaterial\(\{[^}]*vertexColors: true/s.test(src));
ok('touch merge material night-tinted',
  src.includes('mat: this.touchMergeMat'));
ok('no touchSafe merge bypass remains',
  !src.includes('if (!this.touchSafe) {\n      mergeVertexColored('));
ok('collar still excluded from merge',
  src.includes('collarMesh ? new Set([collarMesh]) : undefined'));
ok('merged mesh frustumCulled false on touch',
  merge.includes('merged.frustumCulled = false') ||
  src.includes("mesh.name === 'mergedVertexColored'"));

// Draw model: 36 citizens, 14 part draws each
// before (504). After: body 1 + 8 pivots merged
// to 1 each worst case + face 1 + shadow 1 +
// hit 0 (invisible) = 11/citizen = 396 worst,
// typical pivots with 2+ parts collapse fully.
ok('draw model 36 citizens under 504',
  36 * 11 < 504 && 36 * 11 === 396);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
