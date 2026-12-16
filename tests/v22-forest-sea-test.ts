// V2.2 dev-only (Ahmed 2026-12-10 13:43-13:44): trees/forests on
// the green plains for cutting wood + a ready sea for fishing.
// Forest/sea use price = exactly one quarter of the equivalent
// land price (land 100 -> 25). No work before purchase.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  advanceProductionTick,
  getCubePurchasePrice,
  getLandEquivalentPrice,
  getNaturalFeaturePrice,
} from '../src/game/production';
import { getLandformWeightsAt, cellToWorldCenter } from '../src/world3d/worldMath';
import { generateForestTreePlacements, FOREST_TREE_CAP } from '../src/world3d/wilderness';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version is V3.11 (got ${GAME_VERSION})`);
ok(getNaturalFeaturePrice(100) === 25, 'land 100 -> forest/sea 25 exactly');
ok(getNaturalFeaturePrice(45) === 11.25, 'quarter is exact, never rounded up');

const s = createFreshGameState(1700000000000);
const forests = s.cubes.filter((c) => c.naturalFeature === 'forest');
const seas = s.cubes.filter((c) => c.naturalFeature === 'sea');
ok(forests.length >= 3, `ready forests exist (${forests.length})`);
ok(seas.length >= 3, `ready sea exists (${seas.length})`);
for (const c of [...forests, ...seas]) {
  ok(c.owner === 'neutral' && c.themeId === null, 'ready feature unowned, not working before purchase');
  ok(getCubePurchasePrice(s.cubes, c) === getLandEquivalentPrice(s.cubes, c) / 4,
    `feature price is quarter of land at ${c.row},${c.col}`);
}
for (const c of forests) {
  const p = cellToWorldCenter(c.row, c.col);
  ok(getLandformWeightsAt(p.x, p.z).plain > 0.5, `forest on green plain ${c.row},${c.col}`);
}
// Sea is one contiguous body (merged water, natural shore).
const seaKeys = new Set(seas.map((c) => `${c.row},${c.col}`));
const seen = new Set<string>();
const stack = [`${seas[0].row},${seas[0].col}`];
while (stack.length) {
  const k = stack.pop() as string;
  if (seen.has(k)) continue;
  seen.add(k);
  const [r, col] = k.split(',').map(Number);
  for (const [dr, dc] of [[1,0],[-1,0],[0,1],[0,-1]] as const) {
    const nk = `${r + dr},${col + dc}`;
    if (seaKeys.has(nk)) stack.push(nk);
  }
}
ok(seen.size === seas.length, 'ready sea is one contiguous body');

// No harvest/fish before purchase: production tick on genesis cubes
// adds no wood/fish from the ready features.
const before = advanceProductionTick(s.cubes, { ...s.warehouse }, s.gold, s.population, s.citizens);
ok((before.warehouse.wood ?? 0) === (s.warehouse.wood ?? 0), 'no wood before forest purchase');
ok((before.warehouse.fish ?? 0) === (s.warehouse.fish ?? 0), 'no fish before sea purchase');

// Buy the adjacent forest (11,8) and sea through the real
// reducer: charged exactly quarter, theme activates ready to work.
// V2.9: sea stops at row 7 (row 8 is the beach strip before the
// platform), so buy the beach land (8,11) first, then sea (7,11).
const forestCube = forests.find((c) => c.row === 11 && c.col === 8);
const seaCube = seas.find((c) => c.row === 7 && c.col === 11);
ok(!!forestCube && !!seaCube, 'adjacent ready forest and sea reachable at genesis');
const purse = (x: typeof s) => x.gold + (x.treasurySilver ?? 0) / 100;
const gold0 = purse(s);
const priceF = getCubePurchasePrice(s.cubes, forestCube!);
const s1 = gameReducer(s, { type: 'BUY_CUBE', cubeId: forestCube!.id });
ok(s1.cubes[forestCube!.id].owner === 'player', 'forest bought');
ok(s1.cubes[forestCube!.id].themeId === 'forest', 'forest ready to cut wood after purchase');
ok(Math.abs(gold0 - purse(s1) - priceF) < 1e-9, `forest charged quarter only (${priceF})`);
ok(priceF < getLandEquivalentPrice(s.cubes, forestCube!), 'forest not charged full land price');

const beachCube = s1.cubes.find((c) => c.row === 8 && c.col === 11)!;
const s1b = gameReducer(s1, { type: 'BUY_CUBE', cubeId: beachCube.id });
ok(s1b.cubes[beachCube.id].owner === 'player', 'beach land bought before sea');
const priceS = getCubePurchasePrice(s1b.cubes, seaCube!);
const s2 = gameReducer(s1b, { type: 'BUY_CUBE', cubeId: seaCube!.id });
ok(s2.cubes[seaCube!.id].owner === 'player', 'sea bought');
ok(s2.cubes[seaCube!.id].themeId === 'sea', 'sea ready to fish after purchase');
// +20 gold is the existing build_sea objective reward, named in toast.
ok(Math.abs(purse(s1b) - purse(s2) - (priceS - 20)) < 1e-9, `sea charged quarter only (${priceS}, minus objective reward)`);

// Harvest/fish through existing production + workers + warehouse:
// staff the slots with real citizens, run enough 1s ticks.
const staffed = s2.cubes.map((c) => ({ ...c }));
const citizens = s2.citizens.map((c, i) => {
  if (i === 0) return { ...c, jobCubeId: forestCube!.id, jobSlot: 0 as const, jobThemeId: 'forest' as const };
  if (i === 1 || i === 2) return { ...c, jobCubeId: seaCube!.id, jobSlot: 0 as const, jobThemeId: 'sea' as const };
  return { ...c, jobCubeId: null };
});
let cubes = staffed;
let warehouse = { ...s2.warehouse, wood: 0, fish: 0 };
for (let t = 0; t < 130; t++) {
  const r = advanceProductionTick(cubes, warehouse, s2.gold, s2.population, citizens);
  cubes = r.cubes; warehouse = r.warehouse;
}
ok((warehouse.wood ?? 0) > 0, `wood harvested into warehouse (${warehouse.wood})`);
ok((warehouse.fish ?? 0) > 0, `fish caught into warehouse (${warehouse.fish})`);

// Trees: clustered on green only, capped, instanced, off purchased.
const trees = generateForestTreePlacements(s.cubes);
ok(trees.length > 20 && trees.length <= FOREST_TREE_CAP, `tree count bounded (${trees.length})`);
for (const t of trees) {
  ok(getLandformWeightsAt(t.x, t.z).plain > 0.45, 'tree only on green plain');
  const cell = s.cubes.find((c) => Math.abs(cellToWorldCenter(c.row, c.col).x - t.x) < 5
    && Math.abs(cellToWorldCenter(c.row, c.col).z - t.z) < 5);
  ok(!cell || cell.owner !== 'player' || cell.naturalFeature === 'forest',
    'no tree on purchased ordinary land');
}
const wild = readFileSync('src/world3d/wilderness.ts', 'utf8');
ok(/InstancedMesh/.test(wild) && /MeshBasicMaterial/.test(wild), 'trees instanced + basic (touch-visible, light)');
ok(!/castShadow = true;\s*\n\s*this\.forest/.test(wild), 'forest trees cast no heavy shadows');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(/naturalFeature === 'sea'/.test(engine), 'ready sea rendered before purchase');
ok(/waterMaterial = new THREE\.MeshBasicMaterial/.test(engine), 'water basic material (touch-visible, light)');
// Biomes remain.
const seenB = { desert: 0, plain: 0, plateau: 0 };
for (let dx = -55; dx <= 55; dx += 3) for (let dz = -55; dz <= 55; dz += 3) {
  const r = Math.hypot(dx, dz); if (r < 18 || r > 50) continue;
  const w = getLandformWeightsAt(45 + dx, 45 + dz);
  seenB[w.desert >= w.plain && w.desert >= w.plateau ? 'desert' : w.plain >= w.plateau ? 'plain' : 'plateau'] += 1;
}
ok(seenB.desert > 0 && seenB.plain > 0 && seenB.plateau > 0, 'desert/plains/plateaus remain');

// Eye comfort (Ahmed 13:46): forest/sea/shore colours harmonise
// with the calm V2.1 palette — low saturation, no harsh jumps,
// day and night (night = 62% tint).
const sat = (hex: number) => {
  const r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  return mx === 0 ? 0 : (mx - mn) / mx;
};
for (const hex of [0x5d7f45, 0x6b8a4e, 0x52753f, 0x74945a, 0x7a5a3c, 0x7fb0c2, 0x6d9993, 0x8a6f47])
  ok(sat(hex) < 0.62, `calm saturation ${hex.toString(16)} (${sat(hex).toFixed(2)})`);
const wildSrc = readFileSync('src/world3d/wilderness.ts', 'utf8');
for (const hex of ['0x5d7f45', '0x6b8a4e', '0x52753f', '0x74945a'])
  ok(wildSrc.includes(hex), `canopy colour ${hex} in code`);
ok(engine.includes('0x7fb0c2'), 'calm sea colour in code');

console.log(`v22-forest-sea ${checks}/${checks}`);
