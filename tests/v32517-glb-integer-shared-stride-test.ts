// V3.2517 — GLB integer metadata + shared-view stride.
// Team-audit remainders after V3.2516: the accessor
// guards compared offsets/lengths numerically, so a
// fractional byteOffset/byteLength/count could pass
// bounds and alignment arithmetic (e.g. 4.5 % 4 !== 0
// is caught, but 8.0-style fractions such as a
// byteLength of 534.5 or a count of 178.5 are not
// integers at all and JSON has no int type to stop
// them). Separately, a bufferView shared by two or
// more accessors without byteStride means the reader
// must guess interleaving; this asset is packed one
// accessor per view. Scope corrected by team audit:
// glTF 3.6.2.4 requires byteStride only when two or
// more distinct VERTEX ATTRIBUTE accessors share a
// view; non-vertex data (indices/animation) is always
// tightly packed and must NOT carry byteStride
// (3.6.1), so animation sharing without stride is
// legal and passes. Shared vertex attributes WITH a
// valid stride still pass; reusing one accessor in
// two primitives is not sharing.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { resolveReturnWithCancelMarker }
  from '../src/game/lastPanel';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2517',
  Number(GAME_VERSION.replace('V3.', '')) >= 2517, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes(
    'v32517-glb-integer-shared-stride-test.ts'));

type Acc = { bufferView?: number; byteOffset?: number;
  componentType: number; type: string; count: number;
  normalized?: boolean; min?: number[]; max?: number[];
  sparse?: { count: number;
    indices: { bufferView: number; byteOffset?: number;
      componentType: number };
    values: { bufferView: number;
      byteOffset?: number } } };
type View = { buffer: number; byteOffset?: number;
  byteLength: number; byteStride?: number;
  target?: number };
type Gltf = {
  buffers?: { byteLength: number; uri?: string }[];
  bufferViews?: View[]; accessors?: Acc[];
  meshes?: { primitives: {
    attributes: Record<string, number>;
    targets?: Record<string, number>[];
    indices?: number }[] }[];
  skins?: { inverseBindMatrices?: number;
    joints?: number[] }[];
  animations?: { samplers?: { input: number;
      output: number }[];
    channels?: { sampler: number;
      target?: { node?: number } }[] }[];
};

const COMP = new Set([5120, 5121, 5122, 5123, 5125, 5126]);
const TYPES = new Set(
  ['SCALAR', 'VEC2', 'VEC3', 'VEC4', 'MAT2', 'MAT3', 'MAT4']);
const isInt = (x: unknown): x is number =>
  typeof x === 'number' && Number.isSafeInteger(x);
const nonNeg = (x: unknown) => isInt(x) && x >= 0;
const positive = (x: unknown) => isInt(x) && x > 0;
const optNonNeg = (x: unknown) =>
  x === undefined || nonNeg(x);
const indexIn = (x: unknown, len: number) =>
  nonNeg(x) && (x as number) < len;

function parseGlb(glb: Buffer) { try {
  if (glb.length < 28 ||
      glb.readUInt32LE(0) !== 0x46546c67 ||
      glb.readUInt32LE(4) !== 2 ||
      glb.readUInt32LE(8) !== glb.length) return null;
  const jsonLen = glb.readUInt32LE(12);
  if (glb.toString('utf8', 16, 20) !== 'JSON') return null;
  const gltf = JSON.parse(
    glb.subarray(20, 20 + jsonLen).toString('utf8')) as Gltf;
  const binHead = 20 + jsonLen;
  const binLen = glb.readUInt32LE(binHead);
  if (glb.toString('utf8', binHead + 4, binHead + 8) !==
      'BIN\0') return null;
  if (binHead + 8 + binLen > glb.length) return null;
  return { gltf, binLen };
  } catch { return null; }
}

// Whole-asset verdict: every offset/length/count/index
// is a safe integer in range, and no bufferView is
// shared by >=2 accessors without a valid byteStride.
function integerVerdict(glb: Buffer): boolean { try {
  const g = parseGlb(glb);
  if (!g) return false;
  const { gltf, binLen } = g;
  if (!Array.isArray(gltf.buffers) ||
      gltf.buffers.length !== 1 ||
      !positive(gltf.buffers[0].byteLength) ||
      gltf.buffers[0].byteLength > binLen ||
      // External uri would make the loader fetch bytes
      // the guards never read.
      gltf.buffers[0].uri !== undefined) return false;
  const views = gltf.bufferViews;
  const accs = gltf.accessors;
  if (!Array.isArray(views) || views.length === 0 ||
      !Array.isArray(accs) || accs.length === 0)
    return false;
  for (const v of views) {
    if (!v || typeof v !== 'object' ||
        !indexIn(v.buffer, gltf.buffers.length) ||
        !optNonNeg(v.byteOffset) ||
        !positive(v.byteLength) ||
        (v.byteOffset ?? 0) % 4 !== 0 ||
        (v.byteOffset ?? 0) + v.byteLength >
          gltf.buffers[v.buffer].byteLength ||
        (v.target !== undefined &&
          v.target !== 34962 && v.target !== 34963))
      return false;
    if (v.byteStride !== undefined &&
        (!isInt(v.byteStride) || v.byteStride < 4 ||
         v.byteStride > 252 || v.byteStride % 4 !== 0))
      return false;
  }
  const viewUse = new Map<number, number>();
  for (const a of accs) {
    if (!a || typeof a !== 'object' ||
        !optNonNeg(a.byteOffset) ||
        !isInt(a.componentType) ||
        !COMP.has(a.componentType) ||
        !TYPES.has(a.type) ||
        !positive(a.count) ||
        (a.normalized !== undefined &&
          typeof a.normalized !== 'boolean'))
      return false;
    // House law: every accessor in this asset is
    // buffer-backed (93/93); a viewless accessor
    // would read zeros and hide from the census.
    if (!indexIn(a.bufferView, views.length))
      return false;
    viewUse.set(a.bufferView as number,
      (viewUse.get(a.bufferView as number) ?? 0) + 1);
    // House law: no sparse anywhere (loader applies
    // replacements after the base read guards prove).
    if (a.sparse !== undefined) return false;
    // Extent: integer alone is not a safe bound.
    const compBytes = { 5120: 1, 5121: 1, 5122: 2,
      5123: 2, 5125: 4, 5126: 4 }[a.componentType]!;
    const typeN = { SCALAR: 1, VEC2: 2, VEC3: 3,
      VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 }[a.type]!;
    const elem = compBytes * typeN;
    const view = views[a.bufferView as number];
    const stride = view.byteStride ?? elem;
    const start = a.byteOffset ?? 0;
    if (start % compBytes !== 0 || stride < elem ||
        start + elem > view.byteLength ||
        a.count - 1 > Math.floor(
          (view.byteLength - elem - start) / stride))
      return false;
    for (const bound of [a.min, a.max])
      if (bound !== undefined &&
          (!Array.isArray(bound) ||
           bound.length !== typeN ||
           bound.some((x) =>
             typeof x !== 'number' ||
             !Number.isFinite(x))))
        return false;
  }
  // References that select accessors must be integers
  // in range, or the sharing census below is a lie.
  // Vertex attributes = primitive attributes + morph
  // targets, distinct accessor indices only.
  const vertexAcc = new Set<number>();
  for (const mesh of gltf.meshes ?? [])
    for (const prim of mesh.primitives ?? []) {
      const refs = [...Object.values(prim.attributes ?? {}),
        ...(prim.targets ?? []).flatMap(
          (t) => Object.values(t))];
      for (const idx of refs) {
        if (!indexIn(idx, accs.length)) return false;
        vertexAcc.add(idx);
      }
      if (prim.indices !== undefined &&
          !indexIn(prim.indices, accs.length))
        return false;
      // Primitive format table (house asset contract):
      // a wrong componentType truncates in the loader
      // while guards read another width.
      const fmt: Record<string, [number, string,
        boolean | undefined]> = {
        POSITION: [5126, 'VEC3', undefined],
        NORMAL: [5120, 'VEC3', true],
        JOINTS_0: [5121, 'VEC4', undefined],
        WEIGHTS_0: [5121, 'VEC4', true],
      };
      for (const [name, [ct, ty, norm]] of
          Object.entries(fmt)) {
        const idx = prim.attributes?.[name];
        if (idx === undefined) continue;
        const a = accs[idx];
        if (a.componentType !== ct || a.type !== ty ||
            (norm !== undefined &&
              a.normalized !== norm))
          return false;
      }
      if (prim.indices !== undefined) {
        const ia = accs[prim.indices];
        if (ia.componentType !== 5123 ||
            ia.type !== 'SCALAR') return false;
      }
    }
  const vertexPerView = new Map<number, number>();
  for (const idx of vertexAcc) {
    const bv = accs[idx].bufferView as number;
    vertexPerView.set(bv, (vertexPerView.get(bv) ?? 0) + 1);
  }
  for (const [viewIdx, uses] of vertexPerView)
    if (uses >= 2 &&
        views[viewIdx].byteStride === undefined)
      return false;
  // byteStride on a view no vertex attribute uses is
  // forbidden for tightly-packed non-vertex data.
  for (let i = 0; i < views.length; i++)
    if (views[i].byteStride !== undefined &&
        !vertexPerView.has(i)) return false;
  void viewUse;
  for (const skin of gltf.skins ?? []) {
    if (skin.inverseBindMatrices !== undefined &&
        !indexIn(skin.inverseBindMatrices, accs.length))
      return false;
    for (const j of skin.joints ?? [])
      if (!nonNeg(j)) return false;
  }
  for (const anim of gltf.animations ?? []) {
    for (const s of anim.samplers ?? [])
      if (!indexIn(s.input, accs.length) ||
          !indexIn(s.output, accs.length)) return false;
    for (const c of anim.channels ?? [])
      if (!nonNeg(c.sampler) ||
          (c.target?.node !== undefined &&
            !nonNeg(c.target.node))) return false;
  }
  return true;
  } catch { return false; }
}

const glb = readFileSync(
  'public/models/citizen-quaternius-pruned.glb');
ok('shipped GLB integers true, no shared view',
  integerVerdict(glb));

function mutateJson(fn: (gltf: never) => void): Buffer {
  const jsonLen = glb.readUInt32LE(12);
  const gltf = JSON.parse(
    glb.subarray(20, 20 + jsonLen).toString('utf8'));
  fn(gltf as never);
  let json = Buffer.from(JSON.stringify(gltf), 'utf8');
  while (json.length % 4) json = Buffer.concat(
    [json, Buffer.from(' ')]);
  const rest = glb.subarray(20 + jsonLen);
  const out = Buffer.concat([
    glb.subarray(0, 12),
    Buffer.from(new Uint32Array([json.length]).buffer),
    Buffer.from('JSON'), json, rest]);
  out.writeUInt32LE(out.length, 8);
  return out;
}
type G = Required<Pick<Gltf,
  'buffers' | 'bufferViews' | 'accessors' | 'meshes'>>;

// Fractional metadata the numeric guards tolerated.
const fracViewLen = mutateJson((g: G) => {
  g.bufferViews[1].byteLength = 534.5; });
ok('fractional view byteLength rejected',
  !integerVerdict(fracViewLen));
const fracViewOff = mutateJson((g: G) => {
  g.bufferViews[1].byteOffset = 2136.5; });
ok('fractional view byteOffset rejected',
  !integerVerdict(fracViewOff));
const fracAccOff = mutateJson((g: G) => {
  g.accessors[1].byteOffset = 0.5; });
ok('fractional accessor byteOffset rejected',
  !integerVerdict(fracAccOff));
const fracCount = mutateJson((g: G) => {
  g.accessors[1].count = 178.5; });
ok('fractional accessor count rejected',
  !integerVerdict(fracCount));
const fracBuffer = mutateJson((g: G) => {
  g.buffers[0].byteLength = 51264.5; });
ok('fractional buffer byteLength rejected',
  !integerVerdict(fracBuffer));
const negOff = mutateJson((g: G) => {
  g.accessors[1].byteOffset = -4; });
ok('negative accessor byteOffset rejected',
  !integerVerdict(negOff));
const fracRef = mutateJson((g: G) => {
  g.meshes[0].primitives[0].attributes.NORMAL = 1.5; });
ok('fractional attribute reference rejected',
  !integerVerdict(fracRef));
const fracStride = mutateJson((g: G) => {
  g.bufferViews[1].byteStride = 4.5; });
ok('fractional byteStride rejected',
  !integerVerdict(fracStride));

// Shared view: point a second accessor at NORMAL's
// view. Without stride rejected; with stride passes
// this guard (bounds/semantics stay other guards' job).
const sharedNoStride = mutateJson((g: G) => {
  g.accessors[1].bufferView = g.accessors[2].bufferView; });
ok('shared view without byteStride rejected',
  !integerVerdict(sharedNoStride));
const sharedStride = mutateJson((g: G) => {
  g.accessors[1].bufferView = g.accessors[2].bufferView;
  g.bufferViews[g.accessors[2].bufferView!].byteStride = 4;
});
ok('shared view with valid byteStride passes',
  integerVerdict(sharedStride));
// Sparse sharing does not count as accessor sharing,
// but its own offsets must still be integers.
const sparseFrac = mutateJson((g: G) => {
  g.accessors[1].sparse = { count: 1,
    indices: { bufferView: 0, byteOffset: 0.5,
      componentType: 5123 },
    values: { bufferView: 0 } }; });
ok('fractional sparse byteOffset rejected',
  !integerVerdict(sparseFrac));

// Type disguises JS coercion tolerated in old guards.
const stringCount = mutateJson((g: G) => {
  (g.accessors[26] as { count: unknown }).count = '101'; });
ok('string animation count rejected',
  !integerVerdict(stringCount));
const nullOffset = mutateJson((g: G) => {
  (g.accessors[1] as { byteOffset: unknown })
    .byteOffset = null; });
ok('null accessor byteOffset rejected',
  !integerVerdict(nullOffset));
const falseOffset = mutateJson((g: G) => {
  (g.accessors[1] as { byteOffset: unknown })
    .byteOffset = false; });
ok('false accessor byteOffset rejected',
  !integerVerdict(falseOffset));
const missingViewLen = mutateJson((g: G) => {
  delete (g.bufferViews[2] as { byteLength?: number })
    .byteLength; });
ok('missing view byteLength rejected',
  !integerVerdict(missingViewLen));
const fracAnim = mutateJson((g: G) => {
  g.accessors[26].count = 101.5; });
ok('fractional animation count rejected',
  !integerVerdict(fracAnim));
// Animation accessors sharing a view tightly packed
// without stride is legal glTF and must pass.
const animShared = mutateJson((g: G) => {
  g.accessors[39].bufferView = g.accessors[68].bufferView; });
ok('animation shared view without stride passes',
  integerVerdict(animShared));
// Reusing the same vertex accessor in a second
// primitive is not sharing and needs no stride.
const reused = mutateJson((g: G) => {
  g.meshes[0].primitives[1].attributes.NORMAL =
    g.meshes[0].primitives[0].attributes.NORMAL; });
ok('same vertex accessor reused passes',
  integerVerdict(reused));
// Stride on a non-vertex (animation) view rejected.
const animStride = mutateJson((g: G) => {
  g.bufferViews[g.accessors[26].bufferView!].byteStride = 4; });
ok('byteStride on animation view rejected',
  !integerVerdict(animStride));

// Audit blockers: extent, sparse, uri, min/max,
// primitive format, raw-JSON non-finite.
const hugeCount = mutateJson((g: G) => {
  g.accessors[26].count = 100000; });
ok('accessor extent overflow rejected',
  !integerVerdict(hugeCount));
const sparsePos = mutateJson((g: G) => {
  g.accessors[0].sparse = { count: 1,
    indices: { bufferView: 0, componentType: 5123 },
    values: { bufferView: 0 } }; });
ok('sparse POSITION rejected', !integerVerdict(sparsePos));
const uri = mutateJson((g: G) => {
  (g.buffers[0] as { uri?: string }).uri = 'evil.bin'; });
ok('external buffer uri rejected', !integerVerdict(uri));
const badIndices = mutateJson((g: G) => {
  g.accessors[4].componentType = 5121; });
ok('indices componentType 5121 rejected',
  !integerVerdict(badIndices));
const badWeights = mutateJson((g: G) => {
  g.accessors[3].componentType = 5120; });
ok('WEIGHTS signed componentType rejected',
  !integerVerdict(badWeights));
const stringMin = mutateJson((g: G) => {
  (g.accessors[0] as { min?: unknown }).min =
    ['0', '0', '0']; });
ok('string min rejected', !integerVerdict(stringMin));
function mutateRaw(from: string, to: string): Buffer {
  const jsonLen = glb.readUInt32LE(12);
  const json = glb.subarray(20, 20 + jsonLen)
    .toString('utf8');
  if (!json.includes(from)) return Buffer.alloc(0);
  let next = Buffer.from(json.replace(from, to), 'utf8');
  while (next.length % 4) next = Buffer.concat(
    [next, Buffer.from(' ')]);
  const out = Buffer.concat([glb.subarray(0, 12),
    Buffer.from(new Uint32Array([next.length]).buffer),
    Buffer.from('JSON'), next,
    glb.subarray(20 + jsonLen)]);
  out.writeUInt32LE(out.length, 8);
  return out;
}
ok('raw 1e999 buffer byteLength rejected',
  !integerVerdict(mutateRaw(
    '"byteLength":51264', '"byteLength":1e999')));
ok('raw NaN count rejected without throw',
  !integerVerdict(mutateRaw(
    '"count":178', '"count":NaN')));

// Advisor clip 2px: leading 22 both spans, 2xl bare.
const topbar = read('src/components/TopBar.tsx');
ok('advisor leading 22 both spans',
  (topbar.match(/leading-\[22px\]/g) ?? []).length === 2 &&
  !topbar.includes('leading-[19px]'));
ok('advisor leading fits pill touch kept',
  22 + 2 < 36 &&
  topbar.includes('max-sm:portrait:min-h-9'));

// Return pill orphan law (pure transitions).
const base = { objectivesOpen: false,
  provincesOpen: false, openBuildCategory: null };
const sheet = { ...base,
  openBuildCategory: 'food' as const };
const older = { kind: 'objectives' as const };
ok('voluntary sheet close registers return',
  resolveReturnWithCancelMarker(sheet, base, false,
    null, null).target?.kind === 'build');
const dismissed = resolveReturnWithCancelMarker(
  sheet, base, false, older, 'food');
ok('cancel-returned sheet close mints no orphan',
  dismissed.target === older &&
  dismissed.marker === null);
const armed = resolveReturnWithCancelMarker(
  sheet, { ...base, armedOpen: true }, false,
  null, 'food');
ok('arming from returned sheet registers normally',
  armed.target?.kind === 'build' &&
  armed.marker === null);
const info = resolveReturnWithCancelMarker(
  sheet, { ...base, infoOpen: true }, false,
  older, 'food');
ok('info detour keeps cancel marker',
  info.target === older && info.marker === 'food');
const backFromInfo = resolveReturnWithCancelMarker(
  { ...base, infoOpen: true }, sheet, false,
  older, 'food');
ok('info return keeps cancel marker',
  backFromInfo.marker === 'food');
const escaped = resolveReturnWithCancelMarker(
  sheet, base, true, older, 'food');
ok('escape clears marker and destination',
  escaped.target === null && escaped.marker === null);
const app = read('src/App.tsx');
ok('cancel marks source and consumes destination',
  app.includes(
    'cancelReturnedCategoryRef.current = back;') &&
  app.includes('resolveReturnWithCancelMarker('));

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
