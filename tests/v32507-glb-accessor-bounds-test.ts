// V3.2507 — GLB guard residuals (team audit on
// V3.2505): v32503 read JOINTS/WEIGHTS/indices assuming
// accessor byteOffset absent, stride = element size and
// view byteOffset present, with no total-buffer bound
// and POSITION never read — the same implicit-metadata
// trust that let V3.2494 corruption ship as white
// wedges. This guard reads every primitive accessor
// through its real byteOffset/byteStride, bounds it
// inside its bufferView AND the BIN chunk/declared
// buffer, and proves POSITION finite inside its
// declared min/max. Corrupted metadata copies are
// rejected; the shipped model passes untouched.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2507', Number(GAME_VERSION.replace('V3.', '')) >= 2507);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32507-glb-accessor-bounds-test.ts'));

type Acc = { bufferView: number; byteOffset?: number;
  componentType: number; type: string; count: number;
  normalized?: boolean; min?: number[]; max?: number[] };
type View = { buffer: number; byteOffset?: number;
  byteLength: number; byteStride?: number };

const COMP: Record<number, number> = {
  5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
const TYPE_N: Record<string, number> = {
  SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

// Parse header + JSON + BIN chunk; null on any lie.
function parseGlb(glb: Buffer) { try {
  if (glb.length < 28 ||
      glb.readUInt32LE(0) !== 0x46546c67 || // glTF
      glb.readUInt32LE(4) !== 2 ||
      glb.readUInt32LE(8) !== glb.length) return null;
  const jsonLen = glb.readUInt32LE(12);
  if (glb.toString('utf8', 16, 20) !== 'JSON') return null;
  const gltf = JSON.parse(
    glb.subarray(20, 20 + jsonLen).toString('utf8'));
  const binHead = 20 + jsonLen;
  const binLen = glb.readUInt32LE(binHead);
  if (glb.toString('utf8', binHead + 4, binHead + 8) !==
      'BIN\0') return null;
  const bin = binHead + 8;
  // Declared buffer must fit the BIN chunk, chunk must
  // fit the file: no accessor may read past either.
  if (bin + binLen > glb.length ||
      gltf.buffers?.[0]?.byteLength > binLen) return null;
  return { gltf, bin, binLen };
  } catch { return null; }
}

// Byte range of one accessor through real metadata,
// or null when offset/stride/count escape the view,
// the declared buffer, or the BIN chunk.
function accRange(g: NonNullable<ReturnType<typeof parseGlb>>,
    acc: Acc): { base: number; stride: number;
    elem: number } | null {
  const view = g.gltf.bufferViews[acc.bufferView] as View;
  if (!view || view.buffer !== 0) return null;
  const comp = COMP[acc.componentType];
  const n = TYPE_N[acc.type];
  if (!comp || !n || acc.count <= 0) return null;
  const elem = comp * n;
  const stride = view.byteStride ?? elem;
  const start = acc.byteOffset ?? 0;
  const viewOff = view.byteOffset ?? 0;
  if (stride < elem || start < 0 || viewOff < 0 ||
      view.byteLength < 0 ||
      start + (acc.count - 1) * stride + elem >
        view.byteLength ||
      viewOff + view.byteLength >
        g.gltf.buffers[0].byteLength ||
      viewOff + view.byteLength > g.binLen) return null;
  return { base: g.bin + viewOff + start, stride, elem };
}

// Per-primitive verdicts: POSITION finite in min/max,
// JOINTS <30, WEIGHTS sum ~255, indices < verts — all
// read through accRange, never assumed layout.
function primVerdicts(glb: Buffer): boolean[] { try {
  const g = parseGlb(glb);
  if (!g) return [];
  const skinJoints = g.gltf.skins?.[0]?.joints?.length ?? 0;
  return g.gltf.meshes.flatMap((m: { primitives: unknown[] }) =>
    m.primitives).map((prim: {
      attributes: Record<string, number>;
      indices: number }) => {
    const acc = (name: string) =>
      g.gltf.accessors[prim.attributes[name]] as Acc;
    const pa = acc('POSITION'), ja = acc('JOINTS_0');
    const wa = acc('WEIGHTS_0');
    const ia = g.gltf.accessors[prim.indices] as Acc;
    if (!pa || pa.componentType !== 5126 ||
        pa.type !== 'VEC3' || !pa.min || !pa.max ||
        ja.count !== pa.count || wa.count !== pa.count)
      return false;
    const na = acc('NORMAL');
    const pr = accRange(g, pa), jr = accRange(g, ja);
    const nr = na && na.count === pa.count ? accRange(g, na) : null;
    const wr = accRange(g, wa), ir = accRange(g, ia);
    if (!pr || !jr || !wr || !ir || !nr || skinJoints === 0)
      return false;
    for (let v = 0; v < pa.count; v++)
      for (let k = 0; k < 3; k++) {
        const x = glb.readFloatLE(
          pr.base + v * pr.stride + k * 4);
        if (!Number.isFinite(x) ||
            x < pa.min[k] - 1e-6 || x > pa.max[k] + 1e-6)
          return false;
      }
    for (let v = 0; v < ja.count; v++) {
      let wsum = 0;
      for (let k = 0; k < 4; k++) {
        // Skin carries 31 joints, model uses <=29; <30 is
        // the declared stricter law (V3.2503), not <31.
        if (glb[jr.base + v * jr.stride + k] >= 30)
          return false;
        wsum += glb[wr.base + v * wr.stride + k];
      }
      if (wsum < 250 || wsum > 260) return false;
    }
    for (let i = 0; i < ia.count; i++)
      if (glb.readUInt16LE(ir.base + i * ir.stride) >=
          pa.count) return false;
    return true;
  });
  } catch { return []; }
}

const glb = readFileSync(
  'public/models/citizen-quaternius-pruned.glb');
const verdicts = primVerdicts(glb);
ok('five primitives parsed in-bounds',
  verdicts.length === 5);
verdicts.forEach((v, i) =>
  ok(`primitive ${i} accessors bounded, POSITION true`, v));

// Negative copies: metadata lies the old guard trusted
// must now be rejected, untouched primitives still pass.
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
{
  // Accessor byteOffset shifted past its view.
  const shifted = mutateJson((g: {
      accessors: Acc[] }) => {
    g.accessors[2].byteOffset = 999999; });
  ok('accessor byteOffset escape rejected',
    primVerdicts(shifted)[0] === false);
  // Stride smaller than the element.
  const strided = mutateJson((g: {
      bufferViews: View[] }) => {
    g.bufferViews[2].byteStride = 2; });
  ok('stride below element rejected',
    primVerdicts(strided)[0] === false);
  // View escaping the declared buffer/BIN chunk.
  const escaped = mutateJson((g: {
      bufferViews: View[] }) => {
    g.bufferViews[0].byteLength = 999999; });
  ok('view past buffer rejected',
    primVerdicts(escaped)[0] === false);
  // POSITION min/max lying about the real vertices.
  const lied = mutateJson((g: { accessors: Acc[] }) => {
    g.accessors[0].max = [0, 0, 0]; });
  ok('POSITION min/max lie rejected',
    primVerdicts(lied)[0] === false);
  // WEIGHTS view escape (not only JOINTS/POSITION).
  const wEscaped = mutateJson((g: {
      bufferViews: View[] }) => {
    g.bufferViews[3].byteOffset = 999999; });
  ok('WEIGHTS view escape rejected',
    primVerdicts(wEscaped)[0] === false);
  // Non-finite POSITION vertex.
  const nan = Buffer.from(glb);
  const jsonLen2 = glb.readUInt32LE(12);
  nan.writeFloatLE(NaN, 20 + jsonLen2 + 8);
  ok('non-finite POSITION rejected',
    primVerdicts(nan)[0] === false);
  // Malformed JSON returns rejection, never throws.
  const broken = Buffer.from(glb);
  broken[20] = 0x21;
  ok('malformed JSON rejected without throw',
    primVerdicts(broken).length === 0);
  // Positive: valid nonzero accessor byteOffset is read
  // correctly — shift JOINTS view back 4 and offset +4.
  const shiftedOk = mutateJson((g: {
      accessors: Acc[]; bufferViews: View[] }) => {
    g.bufferViews[2].byteOffset =
      (g.bufferViews[2].byteOffset ?? 0) - 4;
    g.bufferViews[2].byteLength += 4;
    g.accessors[2].byteOffset = 4; });
  ok('valid nonzero byteOffset read correctly',
    primVerdicts(shiftedOk)[0] === true);
  ok('untouched primitives still pass on mutated copy',
    primVerdicts(shifted).slice(1).every(Boolean));
}

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
