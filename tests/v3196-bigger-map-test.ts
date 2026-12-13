// V3.196 (احمد): kingdom width up to 200 plots (was 50), length
// 300 in front of castle / 400 behind (was 100/100), terrain
// diversity in all directions dynamic/flexible/random, same
// terrain types in varied places, map bigger. Dev only.
import assert from 'node:assert/strict';
import { OPEN_WORLD_WIDTH_PLOTS, OPEN_WORLD_FRONT_PLOTS,
  OPEN_WORLD_BACK_PLOTS, OPEN_WORLD_LENGTH_PLOTS } from '../src/game/openWorld';
import { KINGDOM_MAX_WIDTH_PLOTS, KINGDOM_LENGTH_FRONT_PLOTS,
  KINGDOM_LENGTH_BACK_PLOTS, KINGDOM_MAX_LENGTH_PLOTS,
  isWithinKingdomStrip, setKingdomTerrainSeed,
  getLandformWeightsAt } from '../src/world3d/worldMath';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(OPEN_WORLD_WIDTH_PLOTS === 200 && KINGDOM_MAX_WIDTH_PLOTS === 200, 'width 200 both laws');
ok(OPEN_WORLD_FRONT_PLOTS === 300 && KINGDOM_LENGTH_FRONT_PLOTS === 300, 'front 300');
ok(OPEN_WORLD_BACK_PLOTS === 400 && KINGDOM_LENGTH_BACK_PLOTS === 400, 'back 400');
ok(OPEN_WORLD_LENGTH_PLOTS === 700 && KINGDOM_MAX_LENGTH_PLOTS === 700, 'length 700');
ok(isWithinKingdomStrip(99.9, 299) && isWithinKingdomStrip(-99.9, -400), 'corners inside');
ok(!isWithinKingdomStrip(100, 0) && !isWithinKingdomStrip(0, 300)
  && !isWithinKingdomStrip(0, -401), 'beyond outside');
// Diversity: every direction crosses all three terrain types and
// the dominant type changes along the way (not one fixed terrain),
// for several kingdom seeds. Sampled to 3500u = 350 plots.
for (const seed of [0, 12345, 987654, 424242]) {
  setKingdomTerrainSeed(seed);
  for (let dir = 0; dir < 8; dir++) {
    const a = dir * Math.PI / 4;
    const seen = new Set<number>(); let changes = 0; let prev = -1;
    for (let d = 100; d <= 3500; d += 50) {
      const w = getLandformWeightsAt(45 + Math.cos(a) * d, 45 + Math.sin(a) * d);
      const v = [w.desert, w.plain, w.plateau];
      ok(Math.abs(v[0] + v[1] + v[2] - 1) < 1e-9, 'weights sum 1');
      const dom = v.indexOf(Math.max(...v));
      seen.add(dom); if (prev >= 0 && dom !== prev) changes += 1; prev = dom;
    }
    ok(seen.size === 3, `seed ${seed} dir ${dir}: all 3 terrains (${[...seen]})`);
    ok(changes >= 3, `seed ${seed} dir ${dir}: dominant changes ${changes}x`);
  }
}
// Centre unchanged law: fade starts beyond 120u, weights finite.
setKingdomTerrainSeed(12345);
const c = getLandformWeightsAt(45, 45);
ok([c.desert, c.plain, c.plateau].every(Number.isFinite), 'centre finite');
console.log(`v3196-bigger-map ${checks}/${checks}`);
