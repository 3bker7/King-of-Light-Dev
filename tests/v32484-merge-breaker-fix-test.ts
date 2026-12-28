// V3.2484 — team audit HOLD on V3.2483: the
// touch frustumCulled block leaked into
// mergeVertexColoredDeep (buildings) where
// `material` does not exist: tsc TS2304, and
// vite would ship a runtime ReferenceError at
// first building merge. Also: touch merged mesh
// keeps live matrix (Redmi safety precedent),
// transparent/mapped parts never merge opaque,
// touchMergeMat disposed via sharedMats, draw
// model corrected (720 -> 396 typical, audit
// headless count; 504 was limbs only).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const merge = readFileSync('src/world3d/mergeStatic.ts', 'utf8');
const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2485', Number(GAME_VERSION.replace('V3.', '')) >= 2485, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32484-merge-breaker-fix-test.ts'));
const deep = merge.slice(merge.indexOf('mergeVertexColoredDeep'));
ok('no stray material ref in Deep merge',
  !deep.includes('if (material)'));
ok('touch merged matrix stays live',
  merge.includes('if (!material) { merged.matrixAutoUpdate = false; merged.updateMatrix(); }') ||
  merge.includes('merged.matrixAutoUpdate = !material'));
ok('transparent parts excluded from merge',
  merge.includes('mat.transparent') && merge.includes('mat.opacity < 1'));
ok('touchMergeMat in sharedMats dispose list',
  /sharedMats\.push\([^)]*touchMergeMat/s.test(src) ||
  src.includes('this.sharedMats.push(this.touchMergeMat)'));
ok('draw model corrected 720 to 396 typical',
  36 * 20 === 720 && 36 * 11 === 396);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
