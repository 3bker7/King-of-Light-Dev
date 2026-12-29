// V3.2516 — citizen/selection/kingdom cards in
// sceneFree + NORMAL offset alignment.
// 1) cancelPlacement sceneFree missed the Inspector
//    cards (citizen-card/selection in Escape order
//    below armed-tool): on desktop cancel reopened
//    the build sheet under the open card, pulse
//    unseen. Phone already clears all three cards
//    before reopening, so phone behavior is kept:
//    gate applies only when not narrow.
// 2) NORMAL guard accepted any view/accessor offset;
//    glTF bufferView offsets are 4-byte aligned in
//    this asset and a shifted view reads garbage
//    normals that can stay unit-length by luck.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { ESCAPE_LAYER_ORDER } from '../src/game/lastPanel';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');
const app = read('src/App.tsx');

ok('version at least V3.2516',
  Number(GAME_VERSION.replace('V3.', '')) >= 2516, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes(
    'v32516-citizen-scene-free-normal-align-test.ts'));

const cancel = app.slice(app.indexOf('const cancelPlacement'),
  app.indexOf('const handleToggleObjectives'));
ok('sceneFree gates citizen card',
  cancel.includes('!citizenInfo'));
ok('sceneFree gates visible selection only',
  cancel.includes('selectedCubeId === null') &&
  cancel.includes('state.cubes.some'));
ok('kingdom covered by palacePanelOpen gate',
  cancel.includes('!palacePanelOpen'));
ok('phone still clears cards before reopen',
  cancel.includes('clearCitizenSelection()') &&
  cancel.includes('setKingdomCardOpen(false)'));
const armedIdx = ESCAPE_LAYER_ORDER.indexOf('armed-tool');
ok('citizen/selection below armed-tool in Escape order',
  ['citizen-card', 'selection'].every(
    (k) => ESCAPE_LAYER_ORDER.indexOf(k) < armedIdx));

// NORMAL alignment: every primitive view+accessor
// offset 4-byte aligned; shifted view rejected.
type Acc = { bufferView: number; byteOffset?: number;
  componentType: number; type: string; count: number;
  normalized?: boolean };
type View = { buffer: number; byteOffset?: number;
  byteLength: number; byteStride?: number };
function parseGlb(glb: Buffer) { try {
  const jsonLen = glb.readUInt32LE(12);
  const gltf = JSON.parse(
    glb.subarray(20, 20 + jsonLen).toString('utf8'));
  const binHead = 20 + jsonLen;
  const binLen = glb.readUInt32LE(binHead);
  return { gltf, bin: binHead + 8, binLen };
  } catch { return null; } }
function alignVerdicts(glb: Buffer): boolean[] { try {
  const g = parseGlb(glb);
  if (!g) return [];
  return g.gltf.meshes.flatMap(
    (m: { primitives: unknown[] }) => m.primitives)
    .map((prim: { attributes: Record<string, number> }) => {
    const na = g.gltf.accessors[
      prim.attributes.NORMAL] as Acc;
    const view = g.gltf.bufferViews[na.bufferView] as View;
    if (!na || !view) return false;
    const viewOff = view.byteOffset ?? 0;
    const start = na.byteOffset ?? 0;
    if (viewOff % 4 !== 0 || start % 4 !== 0)
      return false;
    const stride = view.byteStride ?? 3;
    if (view.byteStride !== undefined &&
        (stride % 4 !== 0 || stride < 4 || stride > 252))
      return false;
    return start + (na.count - 1) * stride + 3 <=
      view.byteLength;
  });
  } catch { return []; } }
const glb = readFileSync(
  'public/models/citizen-quaternius-pruned.glb');
const verdicts = alignVerdicts(glb);
ok('five primitives NORMAL offsets aligned',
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
{
  const shiftedView = mutateJson((g: G) => {
    const prim = g.meshes[0].primitives[0];
    const acc = g.accessors[prim.attributes.NORMAL];
    g.bufferViews[acc.bufferView].byteOffset =
      (g.bufferViews[acc.bufferView].byteOffset ?? 0) + 1;
  });
  ok('view offset +1 rejected at prim 0 only',
    alignVerdicts(shiftedView)[0] === false &&
    alignVerdicts(shiftedView).slice(1).every(Boolean));
  const shiftedAcc = mutateJson((g: G) => {
    const prim = g.meshes[0].primitives[1];
    g.accessors[prim.attributes.NORMAL].byteOffset = 1;
  });
  ok('accessor offset 1 rejected at prim 1 only',
    alignVerdicts(shiftedAcc)[1] === false &&
    alignVerdicts(shiftedAcc)
      .filter((_, i) => i !== 1).every(Boolean));
}

let s = createFreshGameState();
const before = { gold: s.gold, pop: s.citizens.length };
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0 && before.pop > 0);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
