// V3.2510 — two declared residuals.
// 1) Instinct live V3.2506: cancelling placement
//    returned the tutorial to step 1 «افتح الغذاء»
//    because arming closed the sheet and cancel
//    reopened nothing. Cancel now returns the
//    player to the cancelled theme's category sheet
//    (bridge: the sheet it was armed from), so the
//    guide lands on «اختر بطاقة» with the card ring.
// 2) ChatGPT HOLD on V3.2507: NORMAL guard proved
//    bounds/unit length only — a flipped normal is
//    still unit. Semantic law: every vertex normal
//    agrees with its incident triangle winding
//    (dot with summed face normals > 0).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { buildCancelReturnCategory }
  from '../src/game/buildMenu';
import { TUTORIAL_STEPS, tutorialBeats,
  currentTutorialBeat } from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2510',
  Number(GAME_VERSION.replace('V3.', '')) >= 2510, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes(
    'v32510-cancel-return-sheet-normal-semantic-test.ts'));

// Cancel return category law.
ok('well cancel returns food sheet',
  buildCancelReturnCategory({ theme: 'well' }) === 'food');
ok('house cancel returns its own sheet',
  buildCancelReturnCategory({ theme: 'house' }) !== null &&
  buildCancelReturnCategory({ theme: 'house' }) !== 'food');
ok('bridge cancel returns armed-from sheet',
  buildCancelReturnCategory(
    { bridge: true, armedCategory: 'food' }) === 'food');
ok('bridge cancel without armed sheet invents none',
  buildCancelReturnCategory({ bridge: true }) === null);
ok('nothing armed returns nothing',
  buildCancelReturnCategory({}) === null);
ok('unknown theme falls back to armed sheet only',
  buildCancelReturnCategory(
    { theme: 'nope', armedCategory: 'food' }) === 'food' &&
  buildCancelReturnCategory({ theme: 'nope' }) === null);

// Tutorial consequence: cancel with sheet returned
// lands on choose, not back at open (step 1).
const step = TUTORIAL_STEPS.find(
  (s) => s.id === 'build-menu')!;
const flags = ['build-opened:food', 'theme-chosen:well'];
const returned = tutorialBeats(step, [], flags, 1, false,
  buildCancelReturnCategory({ theme: 'well' }), null);
ok('cancel-return lands tutorial on choose beat',
  currentTutorialBeat(returned)?.id === 'choose');

// Wiring: one shared cancel in App for strip +
// Escape, armed category remembered at arm time.
const app = read('src/App.tsx');
ok('app defines shared cancelPlacement',
  app.includes('const cancelPlacement = () => {'));
ok('strip cancel uses shared cancel',
  app.includes('onCancelBuild={cancelPlacement}'));
ok('escape armed-tool uses shared cancel',
  app.includes("case 'armed-tool':") &&
  app.split("case 'armed-tool':")[1]
    .slice(0, 600).includes('cancelPlacement();'));
ok('reopen gated on closed sheet + free scene',
  app.includes('openBuildCategory === null &&') &&
  app.includes('if (back && sceneFree)'));
ok('cancel pulses the returned card',
  app.includes('setPulsingTheme(cancelledTheme)'));
ok('arming theme remembers its category',
  app.includes('armedCategoryRef.current =\n        THEMES[themeId].category'));
ok('arming bridge remembers open sheet',
  app.includes('armedCategoryRef.current =\n                  openBuildCategory'));

// NORMAL semantic winding agreement, every mesh.
type Acc = { bufferView: number; byteOffset?: number;
  componentType: number; type: string; count: number };
function readAcc(glb: Buffer, gltf: never, i: number) {
  const g = gltf as { accessors: Acc[]; bufferViews:
    { byteOffset?: number; byteStride?: number }[] };
  const a = g.accessors[i];
  const v = g.bufferViews[a.bufferView];
  const comp = ({ 5126: 4, 5123: 2, 5125: 4, 5120: 1,
    5121: 1 } as Record<number, number>)[a.componentType];
  const n = ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 } as
    Record<string, number>)[a.type];
  const stride = v.byteStride ?? comp * n;
  const jsonLen = glb.readUInt32LE(12);
  const base = 20 + jsonLen + 8 + (v.byteOffset ?? 0) +
    (a.byteOffset ?? 0);
  const out: number[][] = [];
  for (let k = 0; k < a.count; k++) {
    const row: number[] = [];
    for (let c = 0; c < n; c++) {
      const o = base + k * stride + c * comp;
      row.push(a.componentType === 5126
        ? glb.readFloatLE(o)
        : a.componentType === 5123
          ? glb.readUInt16LE(o)
          : a.componentType === 5125
            ? glb.readUInt32LE(o)
            : a.componentType === 5120
              ? glb.readInt8(o) / 127
              : glb.readUInt8(o));
    }
    out.push(row);
  }
  return out;
}
function normalAgreement(glb: Buffer): boolean[] {
  const jsonLen = glb.readUInt32LE(12);
  const gltf = JSON.parse(
    glb.subarray(20, 20 + jsonLen).toString('utf8'));
  const verdicts: boolean[] = [];
  for (const mesh of gltf.meshes)
    for (const prim of mesh.primitives) {
      const pos = readAcc(glb, gltf,
        prim.attributes.POSITION);
      const nor = readAcc(glb, gltf,
        prim.attributes.NORMAL);
      const idx = readAcc(glb, gltf, prim.indices).flat();
      const acc = pos.map(() => [0, 0, 0]);
      for (let t = 0; t + 2 < idx.length; t += 3) {
        const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]];
        const u = pos[b].map((x, i) => x - pos[a][i]);
        const w = pos[c].map((x, i) => x - pos[a][i]);
        const fn = [u[1] * w[2] - u[2] * w[1],
          u[2] * w[0] - u[0] * w[2],
          u[0] * w[1] - u[1] * w[0]];
        for (const v of [a, b, c])
          acc[v] = acc[v].map((x, i) => x + fn[i]);
      }
      verdicts.push(nor.every((n, i) =>
        n[0] * acc[i][0] + n[1] * acc[i][1] +
        n[2] * acc[i][2] > 0));
    }
  return verdicts;
}
const glb = readFileSync(
  'public/models/citizen-quaternius-pruned.glb');
const agree = normalAgreement(glb);
ok('five primitives normals agree with winding',
  agree.length === 5 && agree.every(Boolean));
// Negative: negating one normal keeps unit length
// (V3.2505 passes it) but must fail semantics.
{
  const jsonLen = glb.readUInt32LE(12);
  const gltf = JSON.parse(
    glb.subarray(20, 20 + jsonLen).toString('utf8'));
  const na = gltf.accessors[
    gltf.meshes[0].primitives[0].attributes.NORMAL];
  const view = gltf.bufferViews[na.bufferView];
  const base = 20 + jsonLen + 8 + (view.byteOffset ?? 0) +
    (na.byteOffset ?? 0);
  const flipped = Buffer.from(glb);
  for (let k = 0; k < 3; k++)
    flipped.writeInt8(-glb.readInt8(base + k), base + k);
  const v = normalAgreement(flipped);
  ok('flipped unit normal rejected semantically',
    v[0] === false && v.slice(1).every(Boolean));
}

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold) &&
  s.citizens.length > 0);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
