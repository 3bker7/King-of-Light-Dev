// V3.2513 — three declared remainders (team audits):
// 1) Bridge armed from a search result cancelled onto
//    the bare scene: search open nulls the sheet, so
//    the armed-category capture stored null and cancel
//    had no sheet to return to (building-from-search
//    returns to its category sheet). Bridge cards live
//    in every sheet; food is the canonical build door.
// 2) sceneFree missed seven covering layers reachable
//    while a tool is armed (level modals, away report,
//    topbar layer, bulk-buy, visiting, advice notice):
//    cancel reopened the sheet under them, pulse unseen,
//    stale sheet after. armed-tool sits above them in
//    Escape order, so cancel really runs under them.
// 3) NORMAL format contract read meshes[0] only
//    (v32505); v32507 bounds + v32510 semantics read
//    every mesh but no format. A primitive split into
//    meshes[1] with normalized=false / non-unit /
//    sparse / stride=3 passed all three guards.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { buildCancelReturnCategory }
  from '../src/game/buildMenu';
import { ESCAPE_LAYER_ORDER } from '../src/game/lastPanel';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');
const app = read('src/App.tsx');
const dock = read('src/components/BuildDock.tsx');

ok('version at least V3.2513',
  Number(GAME_VERSION.replace('V3.', '')) >= 2513, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes(
    'v32513-cancel-return-layers-normal-format-test.ts'));

// 1) Bridge-from-search cancel return.
ok('search bridge result still arms bridge',
  dock.includes("else if (r.kind === 'bridge') onSelectBridge?.(r.bridgeKind);"));
ok('bridge arm falls back to food sheet from search',
  app.includes("openBuildCategory ?? 'food'"));
ok('bridge cancel returns food sheet',
  buildCancelReturnCategory(
    { bridge: true, armedCategory: 'food' }) === 'food');
ok('bridge cancel keeps armed-from sheet',
  buildCancelReturnCategory(
    { bridge: true, armedCategory: 'trade' }) === 'trade');

// 2) sceneFree covering layers.
const cancel = app.slice(app.indexOf('const cancelPlacement'),
  app.indexOf('const handleToggleObjectives'));
for (const term of ['!awayReport', '!showLevel2Modal',
    '!showLevel3Modal', 'topBarLayer === null',
    '!bulkBuyMode', '!visitingKingdom',
    '!adviceNoticeAr'])
  ok(`sceneFree covers ${term}`, cancel.includes(term));
const armedIdx = ESCAPE_LAYER_ORDER.indexOf('armed-tool');
ok('armed-tool above covering layers in Escape order',
  ['away-report', 'level2', 'level3', 'topbar-modal',
    'bulk-buy', 'advice-notice'].every(
    (k) => ESCAPE_LAYER_ORDER.indexOf(k) < armedIdx));

// 3) NORMAL format contract, every primitive.
type Acc = { bufferView: number; byteOffset?: number;
  componentType: number; type: string; count: number;
  normalized?: boolean; sparse?: unknown };
type View = { buffer: number; byteOffset?: number;
  byteLength: number; byteStride?: number };

function parseGlb(glb: Buffer) { try {
  if (glb.length < 28 ||
      glb.readUInt32LE(0) !== 0x46546c67 ||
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
  if (bin + binLen > glb.length ||
      gltf.buffers?.[0]?.byteLength > binLen) return null;
  return { gltf, bin, binLen };
  } catch { return null; }
}

function normalVerdicts(glb: Buffer): boolean[] { try {
  const g = parseGlb(glb);
  if (!g) return [];
  return g.gltf.meshes.flatMap(
    (m: { primitives: unknown[] }) => m.primitives)
    .map((prim: { attributes: Record<string, number> }) => {
    const pa = g.gltf.accessors[
      prim.attributes.POSITION] as Acc;
    const na = g.gltf.accessors[
      prim.attributes.NORMAL] as Acc;
    if (!pa || !na || na.type !== 'VEC3' ||
        na.componentType !== 5120 ||
        na.normalized !== true ||
        na.sparse !== undefined ||
        na.count !== pa.count || na.count <= 0)
      return false;
    const view = g.gltf.bufferViews[na.bufferView] as View;
    if (!view || view.buffer !== 0) return false;
    const stride = view.byteStride ?? 3;
    if (view.byteStride !== undefined &&
        (stride % 4 !== 0 || stride < 4 || stride > 252))
      return false;
    const start = na.byteOffset ?? 0;
    const viewOff = view.byteOffset ?? 0;
    if (stride < 3 || start < 0 || viewOff < 0 ||
        start + (na.count - 1) * stride + 3 >
          view.byteLength ||
        viewOff + view.byteLength >
          g.gltf.buffers[0].byteLength ||
        viewOff + view.byteLength > g.binLen)
      return false;
    const base = g.bin + viewOff + start;
    for (let v = 0; v < na.count; v++) {
      let len2 = 0;
      for (let k = 0; k < 3; k++) {
        const c = glb.readInt8(base + v * stride + k);
        const x = Math.max(c / 127, -1);
        len2 += x * x;
      }
      const len = Math.sqrt(len2);
      if (len < 0.99 || len > 1.01) return false;
    }
    return true;
  });
  } catch { return []; }
}

const glb = readFileSync(
  'public/models/citizen-quaternius-pruned.glb');
const verdicts = normalVerdicts(glb);
ok('five primitives NORMAL format true',
  verdicts.length === 5 && verdicts.every(Boolean));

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
type G = { meshes: { primitives: {
    attributes: Record<string, number> }[] }[];
  accessors: Acc[]; bufferViews: View[] };
const splitPrim4 = (g: G) => {
  const prim = g.meshes[0].primitives.pop()!;
  g.meshes.push({ primitives: [prim] });
  return prim;
};
{
  // Valid split passes fully — traversal is real.
  const splitOk = mutateJson((g: G) => { splitPrim4(g); });
  ok('valid split into meshes[1] passes',
    normalVerdicts(splitOk).length === 5 &&
    normalVerdicts(splitOk).every(Boolean));
  // Split + normalized=false rejected at prim 4 only.
  const splitBad = mutateJson((g: G) => {
    const prim = splitPrim4(g);
    g.accessors[prim.attributes.NORMAL].normalized = false;
  });
  ok('split normalized=false rejected',
    normalVerdicts(splitBad)[4] === false &&
    normalVerdicts(splitBad).slice(0, 4).every(Boolean));
  // Sparse override in place rejected.
  const sparse = mutateJson((g: G) => {
    const prim = g.meshes[0].primitives[0];
    g.accessors[prim.attributes.NORMAL].sparse =
      { count: 1, indices: { bufferView: 0,
        componentType: 5123 },
        values: { bufferView: 0 } };
  });
  ok('sparse NORMAL rejected',
    normalVerdicts(sparse)[0] === false &&
    normalVerdicts(sparse).slice(1).every(Boolean));
  // byteStride=3 (not multiple of 4) rejected.
  const strided = mutateJson((g: G) => {
    const prim = g.meshes[0].primitives[0];
    const acc = g.accessors[prim.attributes.NORMAL];
    g.bufferViews[acc.bufferView].byteStride = 3;
  });
  ok('byteStride=3 rejected',
    normalVerdicts(strided)[0] === false);
  // Halved normals (non-unit, sign kept) rejected.
  const g0 = parseGlb(glb)!;
  const prim0 = g0.gltf.meshes[0].primitives[0];
  const na0 = g0.gltf.accessors[
    prim0.attributes.NORMAL] as Acc;
  const view0 = g0.gltf.bufferViews[na0.bufferView] as View;
  const halved = Buffer.from(glb);
  const base = g0.bin + (view0.byteOffset ?? 0) +
    (na0.byteOffset ?? 0);
  for (let v = 0; v < na0.count; v++)
    for (let k = 0; k < 3; k++)
      halved.writeInt8(Math.trunc(
        halved.readInt8(base + v * 3 + k) / 2),
        base + v * 3 + k);
  ok('halved non-unit normals rejected',
    normalVerdicts(halved)[0] === false &&
    normalVerdicts(halved).slice(1).every(Boolean));
}

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
