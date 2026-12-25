// V3.2720 — diagnostic only: split static draw
// attribution by owner (14 named owners + other).
// Instinct V3.2718: static day 713 calls is the largest
// group, but one static total cannot name which root owns
// the work, so no further static fix can be chosen by
// evidence. Owners are the 12 static roots tagged in
// tagSceneDrawRoots plus neighbour kingdom and decree
// banner (tagged at their build sites). A static draw
// whose nearest static tag carries no owner is 'other',
// never guessed. Owner sums must reconstruct static
// exactly (calls/triangles/objects), combined and per
// pass, or the snapshot is rejected. No visual/quality/
// DPR/shadow/simulation/economy/save/player-text change.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  SceneDrawAttribution,
  STATIC_DRAW_OWNERS,
  copySceneDrawSnapshot,
  sceneDrawOwnerOf,
  sceneDrawSnapshotIsExact,
  tagSceneDrawGroup,
} from '../src/world3d/sceneDrawAttribution';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2720', num(GAME_VERSION) >= 2720,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32720-static-owner-split-test.ts'"));

const NAMED = [
  'wilderness', 'provinceRoads', 'boundary', 'buildings',
  'provinceDress', 'camp', 'privatePennant', 'bankPennant',
  'embassy', 'bridge', 'streetLamps', 'cemetery',
  'neighbour', 'decreeBanner',
];
ok('14 named owners + other, unique',
  Array.isArray(STATIC_DRAW_OWNERS) &&
  STATIC_DRAW_OWNERS.length === 15 &&
  NAMED.every((o) => STATIC_DRAW_OWNERS.includes(o as never)) &&
  STATIC_DRAW_OWNERS.includes('other' as never) &&
  new Set(STATIC_DRAW_OWNERS).size === 15,
  JSON.stringify(STATIC_DRAW_OWNERS));

function node(parent: any = null): any {
  return { userData: {}, parent };
}
function meshUnder(root: any, tris: number) {
  const object: any = { isMesh: true, userData: {}, parent: root };
  const geometry: any = {
    index: { count: tris * 3 },
    drawRange: { start: 0, count: Infinity },
    attributes: { position: { count: tris * 3 } },
  };
  return { object, geometry, material: {} };
}

// Classification: nearest group tag decides; owner only
// from that same node, only for static.
for (const owner of NAMED) {
  const root = node();
  tagSceneDrawGroup(root, 'static', owner as never);
  ok(`owner ${owner}`,
    sceneDrawOwnerOf(meshUnder(root, 1).object) === owner);
}
{
  const root = node();
  tagSceneDrawGroup(root, 'static');
  ok('static without owner is other',
    sceneDrawOwnerOf(meshUnder(root, 1).object) === 'other');
}
{
  const root = node();
  tagSceneDrawGroup(root, 'static', 'bogus' as never);
  ok('invalid owner is other, never stored as truth',
    sceneDrawOwnerOf(meshUnder(root, 1).object) === 'other');
}
{
  // Neighbour terrain inside the neighbour static root:
  // group terrain, owner must NOT leak from the parent.
  const kingdom = node();
  tagSceneDrawGroup(kingdom, 'static', 'neighbour');
  const terrain = node(kingdom);
  tagSceneDrawGroup(terrain, 'terrain');
  ok('terrain inside neighbour has no static owner',
    sceneDrawOwnerOf(meshUnder(terrain, 1).object) === null);
  // Nested static tag without owner inside an owner
  // root inherits that root (bridge mesh under
  // bridgeGroup, neighbour buildings under neighbour).
  const buildings = node();
  tagSceneDrawGroup(buildings, 'static', 'buildings');
  const inner = node(buildings);
  tagSceneDrawGroup(inner, 'static');
  ok('nested static tag inherits owner root',
    sceneDrawOwnerOf(meshUnder(inner, 1).object) === 'buildings');
  // A neighbour bridge mesh (plain static tag) under the
  // neighbour root counts to neighbour, never bridge.
  const bridgeMesh = node(kingdom);
  tagSceneDrawGroup(bridgeMesh, 'static');
  ok('neighbour bridge counts to neighbour',
    sceneDrawOwnerOf(meshUnder(bridgeMesh, 1).object) ===
      'neighbour');
  // Static nested under a non-static tag above it: the
  // walk stops, honestly other (no owner leak past it).
  const terrainTop = node(kingdom);
  tagSceneDrawGroup(terrainTop, 'terrain');
  const oddStatic = node(terrainTop);
  tagSceneDrawGroup(oddStatic, 'static');
  ok('static under terrain tag does not leak neighbour',
    sceneDrawOwnerOf(meshUnder(oddStatic, 1).object) === 'other');
  // Owner argument on a non-static tag is ignored.
  const pop = node();
  tagSceneDrawGroup(pop, 'population', 'buildings' as never);
  ok('owner on population ignored',
    sceneDrawOwnerOf(meshUnder(pop, 1).object) === null);
  ok('untagged object has no owner',
    sceneDrawOwnerOf(meshUnder(node(), 1).object) === null);
}

// Attribution sums reconstruct static exactly, per pass.
{
  const attr: any = new SceneDrawAttribution();
  attr.beginFrame();
  const mk = (owner: string | null, tris: number) => {
    const root = node();
    if (owner) tagSceneDrawGroup(root, 'static', owner as never);
    else tagSceneDrawGroup(root, 'static');
    return meshUnder(root, tris);
  };
  const draws: Array<[any, string]> = [
    [mk('buildings', 100), 'mainPass'],
    [mk('buildings', 50), 'mainPass'],
    [mk('buildings', 100), 'shadowPass'],
    [mk('streetLamps', 10), 'mainPass'],
    [mk('neighbour', 200), 'shadowPass'],
    [mk(null, 7), 'mainPass'],
  ];
  let calls = 0, tris = 0;
  for (const [d, p] of draws) {
    attr.recordDraw(d.object, d.geometry, d.material, null, p);
    calls += 1;
    tris += d.geometry.index.count / 3;
  }
  const popRoot = node();
  tagSceneDrawGroup(popRoot, 'population');
  const pop = meshUnder(popRoot, 40);
  attr.recordDraw(pop.object, pop.geometry, pop.material, null,
    'mainPass');
  calls += 1; tris += 40;
  const snap = attr.finishFrame(calls, tris);
  ok('snapshot valid + exact', snap.valid &&
    sceneDrawSnapshotIsExact(snap));
  const owners = snap.staticOwners;
  ok('staticOwners present for all 15',
    !!owners && STATIC_DRAW_OWNERS.every((o) => !!owners[o]));
  const sum = (rec: any, k: string) =>
    STATIC_DRAW_OWNERS.reduce((a, o) => a + rec[o][k], 0);
  ok('owner calls reconstruct static',
    sum(owners, 'calls') === snap.groups.static.calls,
    `${sum(owners, 'calls')} vs ${snap.groups.static.calls}`);
  ok('owner triangles reconstruct static',
    sum(owners, 'triangles') === snap.groups.static.triangles);
  ok('owner totals carry no objects (audit GC cost)',
    STATIC_DRAW_OWNERS.every((o) =>
      !('objects' in owners[o])));
  ok('buildings totals literal',
    owners.buildings.calls === 3 &&
    owners.buildings.triangles === 250,
    JSON.stringify(owners.buildings));
  ok('other totals literal',
    owners.other.calls === 1 && owners.other.triangles === 7);
  for (const p of ['shadowPass', 'mainPass'] as const) {
    const po = snap.passes[p].staticOwners;
    ok(`${p} owner calls reconstruct pass static`,
      !!po && sum(po, 'calls') ===
        snap.passes[p].groups.static.calls);
    ok(`${p} owner triangles reconstruct pass static`,
      !!po && sum(po, 'triangles') ===
        snap.passes[p].groups.static.triangles);
  }
  ok('pass owners reconstruct combined owner',
    STATIC_DRAW_OWNERS.every((o) =>
      snap.passes.shadowPass.staticOwners[o].calls +
        snap.passes.mainPass.staticOwners[o].calls ===
        owners[o].calls));
  const copy = copySceneDrawSnapshot(snap);
  copy.staticOwners.buildings.calls = 999;
  copy.passes.mainPass.staticOwners.buildings.calls = 999;
  ok('copy is deep for owners',
    snap.staticOwners.buildings.calls === 3 &&
    snap.passes.mainPass.staticOwners.buildings.calls === 2);
  const tampered = copySceneDrawSnapshot(snap);
  tampered.staticOwners.camp.calls += 1;
  ok('tampered owner sum rejected',
    !sceneDrawSnapshotIsExact(tampered));
  const tamperedPass = copySceneDrawSnapshot(snap);
  tamperedPass.passes.shadowPass.staticOwners.camp.triangles += 1;
  ok('tampered pass owner rejected',
    !sceneDrawSnapshotIsExact(tamperedPass));
}

// Source pins: every static tag site in WorldEngine names
// its owner; the 12 roots + neighbour + decree are literal.
{
  const src = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
  const staticTags = src.match(
    /tagSceneDrawGroup\([^)]*'static'[^)]*\)/g) ?? [];
  ok('static tag sites exist', staticTags.length >= 17,
    String(staticTags.length));
  // Audit law: owner on the 14 roots ONLY; nested static
  // tags (bridge mesh, neighbour wilderness/buildings)
  // stay plain so they inherit their root's owner.
  const ownerSites = staticTags.filter((t) =>
    NAMED.some((o) => t.includes(`'${o}'`)));
  ok('exactly 14 owner tag sites', ownerSites.length === 14,
    ownerSites.join(' | '));
  ok('nested static tags stay plain',
    src.includes("tagSceneDrawGroup(handle.root, 'static')") &&
    src.includes(
      "tagSceneDrawGroup(hisWilderness.group, 'static')"));
  for (const o of NAMED) {
    ok(`WorldEngine tags owner ${o}`,
      src.includes(`'static', '${o}'`));
  }
  const perf = readFileSync('src/components/perf.tsx', 'utf8');
  ok('perf line publishes owners segment',
    perf.includes('owners') && perf.includes('staticOwners'));
}

console.log(`v32720-static-owner-split ${pass}/${pass + fail}`);
if (fail) process.exit(1);
