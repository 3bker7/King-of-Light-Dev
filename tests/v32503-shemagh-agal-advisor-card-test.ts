// V3.2503 — Instinct live V3.2497: shemagh unreadable
// at ~15px (white on sand/robe, no dark agal like the
// procedural body) and tutorial place card covered the
// advisor pill row in step 3 at 390x844.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { tutorialCardPlacement } from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2503', Number(GAME_VERSION.replace('V3.', '')) >= 2503);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32503-shemagh-agal-advisor-card-test.ts'));

// Shemagh: dark agal band baked as vertex colours on
// the shared GLB geometry once at load; tint multiplies
// it, so advisor gold / women accent / elder white all
// keep identity with a dark crown line.
const model = read('src/world3d/citizenModel.ts');
ok('agal vertex colours baked at load',
  model.includes("setAttribute('color'") &&
  model.includes('agal'));
ok('shemagh material uses vertex colours',
  /vertexColors:\s*part === 'shemagh'/.test(model));
// Contrast law: agal multiplier <=0.2 against white
// shemagh gives >=4:1 luminance step at 5px head.
const mult = Number(model.match(/AGAL_MULTIPLIER = ([\d.]+)/)?.[1]);
ok('agal contrast step >=4:1', mult > 0 && mult <= 0.08);
ok('women hijab no agal band',
  model.includes('plainShemaghGeo'));

// Place card: team audit HOLD on scene-top+52 (fails
// landscape over the mark, covers open drawer). GO:
// place beat uses the same placement engine as every
// step, fed the mark rect as target; obstacles already
// include advisor-touch/menu-pill/side-menu/dock.
const overlay = read('src/components/TutorialOverlay.tsx');
ok('place card not pinned scene-top+8',
  !overlay.includes("calc(var(--scene-top, 118px) + 8px)"));
ok('place card uses engine place like other steps',
  !overlay.includes("beat?.id === 'place'\n          ? { left: '50%'"));
ok('mark rect fed as placement target',
  overlay.includes('markTarget') &&
  overlay.includes('target: markTarget ?? ringRect'));
const overlap = (a: {x:number;y:number;w:number;h:number},
    b: {x:number;y:number;w:number;h:number}) =>
  Math.max(0, Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)) *
  Math.max(0, Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
// 390x844: advisor pill [38,189,177x36], menu pill
// beside it, dock bottom, mark ring centre ~(195,424)
{
  const obstacles = [
    { x: 38, y: 189, w: 177, h: 36 },
    { x: 221, y: 189, w: 140, h: 36 },
    { x: 0, y: 780, w: 390, h: 64 },
    { x: 0, y: 0, w: 390, h: 189 },
  ];
  const mark = { x: 159, y: 388, w: 72, h: 72 };
  const spot = tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 360, h: 60 }, obstacles, target: mark,
    safeTop: 189 });
  const card = { x: spot.x, y: spot.y, w: 360, h: 60 };
  ok('390 card zero overlap advisor/mark/dock',
    obstacles.every((o) => overlap(card, o) === 0) &&
    overlap(card, mark) === 0);
}
// 844x390: pill row y68..112, dock 326..390, mark
// centred ring ~(386,163,72x72)
{
  const obstacles = [
    { x: 640, y: 68, w: 190, h: 44 },
    { x: 0, y: 326, w: 844, h: 64 },
    { x: 0, y: 0, w: 844, h: 68 },
  ];
  const mark = { x: 386, y: 163, w: 72, h: 72 };
  const spot = tutorialCardPlacement({ vw: 844, vh: 390,
    card: { w: 360, h: 60 }, obstacles, target: mark,
    safeTop: 68 });
  const card = { x: spot.x, y: spot.y, w: 360, h: 60 };
  ok('844 card zero overlap pill/mark/dock',
    obstacles.every((o) => overlap(card, o) === 0) &&
    overlap(card, mark) === 0);
}

// GLB integrity (Instinct V3.2500 white wedges 42% of
// map): V3.2494 widening corrupted shemagh joints /
// weights / first indices — invalid joints stretched
// white triangles across the map and the shemagh left
// the head. Every joint <30, weights sum 255, index<33.
{
  const glb = readFileSync(
    'public/models/citizen-quaternius-pruned.glb');
  const jsonLen = glb.readUInt32LE(12);
  const gltf = JSON.parse(
    glb.subarray(20, 20 + jsonLen).toString('utf8'));
  const bin = 20 + jsonLen + 8;
  let jointsOk = true, weightsOk = true, indexOk = true;
  for (const prim of gltf.meshes[0].primitives) {
    const acc = (name: string) =>
      gltf.accessors[prim.attributes[name]];
    const view = (a: { bufferView: number }) =>
      gltf.bufferViews[a.bufferView];
    const ja = acc('JOINTS_0'), jv = view(ja);
    for (let i = 0; i < ja.count * 4; i++)
      if (glb[bin + jv.byteOffset + i] >= 30) jointsOk = false;
    const wa = acc('WEIGHTS_0'), wv = view(wa);
    for (let v = 0; v < wa.count; v++) {
      let sum = 0;
      for (let k = 0; k < 4; k++)
        sum += glb[bin + wv.byteOffset + v * 4 + k];
      if (sum < 250 || sum > 260) weightsOk = false;
    }
    const ia = gltf.accessors[prim.indices];
    const iv = view(ia);
    const verts = acc('POSITION').count;
    for (let i = 0; i < ia.count; i++)
      if (glb.readUInt16LE(bin + iv.byteOffset + i * 2) >= verts)
        indexOk = false;
  }
  ok('glb joints all <30 (no white wedges)', jointsOk);
  ok('glb weights sum ~255', weightsOk);
  ok('glb indices within vertex count', indexOk);
}

let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold));
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
