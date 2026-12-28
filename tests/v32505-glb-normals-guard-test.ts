// V3.2505 — team audit HOLD on V3.2503 guard: the GLB
// integrity check that was supposed to stop another
// white-wedge corruption never read NORMAL at all, yet
// corrupted normals were part of the V3.2494 shemagh
// damage (float bytes written into an int8 slot).
// Every primitive's NORMAL must be int8 normalized
// VEC3, count-matched to POSITION, inside its buffer
// view, and unit length; a corrupted copy is rejected.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2505', Number(GAME_VERSION.replace('V3.', '')) >= 2505);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32505-glb-normals-guard-test.ts'));

type Acc = { bufferView: number; byteOffset?: number;
  componentType: number; type: string; count: number;
  normalized?: boolean };
type View = { byteOffset?: number; byteLength: number;
  byteStride?: number };

// Returns per-primitive verdicts so a failure names the
// broken part instead of one opaque boolean.
function normalVerdicts(glb: Buffer): boolean[] {
  const jsonLen = glb.readUInt32LE(12);
  const gltf = JSON.parse(
    glb.subarray(20, 20 + jsonLen).toString('utf8'));
  const bin = 20 + jsonLen + 8;
  return gltf.meshes[0].primitives.map(
    (prim: { attributes: Record<string, number> }) => {
      const na = gltf.accessors[prim.attributes.NORMAL] as Acc;
      const pa = gltf.accessors[prim.attributes.POSITION] as Acc;
      if (!na || na.type !== 'VEC3' ||
          na.componentType !== 5120 || // int8
          na.normalized !== true ||
          na.count !== pa.count || na.count === 0)
        return false;
      const view = gltf.bufferViews[na.bufferView] as View;
      const stride = view.byteStride ?? 3;
      const start = (na.byteOffset ?? 0);
      if (stride < 3 || start < 0 ||
          start + (na.count - 1) * stride + 3 > view.byteLength)
        return false;
      const base = bin + (view.byteOffset ?? 0) + start;
      for (let i = 0; i < na.count; i++) {
        let sum = 0;
        for (let k = 0; k < 3; k++) {
          const v = glb.readInt8(base + i * stride + k) / 127;
          sum += v * v;
        }
        const len = Math.sqrt(sum);
        if (!(len >= 0.99 && len <= 1.01)) return false;
      }
      return true;
    });
}

const glb = readFileSync(
  'public/models/citizen-quaternius-pruned.glb');
const verdicts = normalVerdicts(glb);
ok('five primitives carry NORMAL', verdicts.length === 5);
verdicts.forEach((v, i) =>
  ok(`primitive ${i} normals int8 unit in-view`, v));

// Negative: float-in-int8 style corruption (bytes blown
// to 127,127,127 -> length sqrt(3)) must be rejected,
// and a zeroed normal (length 0) must be rejected.
{
  const jsonLen = glb.readUInt32LE(12);
  const gltf = JSON.parse(
    glb.subarray(20, 20 + jsonLen).toString('utf8'));
  const bin = 20 + jsonLen + 8;
  const na = gltf.accessors[
    gltf.meshes[0].primitives[0].attributes.NORMAL] as Acc;
  const view = gltf.bufferViews[na.bufferView] as View;
  const base = bin + (view.byteOffset ?? 0) +
    (na.byteOffset ?? 0);
  const blown = Buffer.from(glb);
  blown[base] = 127; blown[base + 1] = 127;
  blown[base + 2] = 127;
  ok('corrupted blown normal rejected',
    normalVerdicts(blown)[0] === false);
  const zeroed = Buffer.from(glb);
  zeroed[base] = 0; zeroed[base + 1] = 0; zeroed[base + 2] = 0;
  ok('zeroed normal rejected',
    normalVerdicts(zeroed)[0] === false);
  ok('untouched primitives still pass on corrupted copy',
    normalVerdicts(blown).slice(1).every(Boolean));
}

let s = createFreshGameState();
const before = { gold: s.gold, pop: s.citizens.length };
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  Number.isFinite(before.gold) && s.citizens.length > 0);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
