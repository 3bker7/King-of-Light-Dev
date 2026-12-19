// V3.1076 — owner phone 2026-12-19 13:17: game clock 21:07 yet
// daylight-bright scene, and the game felt heavy/slow («بطيء»).
// Root: evaluateSkyState was correct (darkness=1, lamps lit — the
// screenshot shows lit lamp pools), but most visible surfaces are
// UNLIT MeshBasicMaterial (terrain, touch building/people bodies)
// tinted only 0.60/0.65 at full night, so night read as day.
// Instinct's live night/day median 1.052 said the same. Fix: one
// tint source in the sky sample (terrain/basic/water), deep enough
// that 21:07 reads night while lamp pools carry warm light; noon
// anchors and lamp-visibility floors untouched.
// Perf: the purchasable-tag badge scale loop ran INSIDE the
// per-building loop (B*A ops/frame); hoisted to A. Basic-material
// re-tint loops now run only when darkness actually moved.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { evaluateSkyState } from '../src/world3d/skyCycle';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
const at = (h: number, m = 0) => evaluateSkyState(h * 3600 + m * 60);

ok(Number(GAME_VERSION.match(/^V3\.(\d+)$/)?.[1]) >= 1076, `version >= V3.1076 (${GAME_VERSION})`);

// --- Four phases stay in sync with the game clock ---
const noon = at(12);
ok(noon.phase === 'day' && noon.darkness === 0 && noon.lampGlow === 0, '12:00 day, lamps off');
ok(noon.terrainTint === 1 && noon.basicTint === 1, '12:00 full-colour tints');
const dusk = at(18, 26);
ok(dusk.phase === 'dusk' && dusk.lampGlow > 0.6 && dusk.lampGlow < 0.75,
  `18:26 dusk, lamps ~68% (${dusk.lampGlow.toFixed(2)})`);
const night = at(21, 7);
ok(night.phase === 'night' && night.darkness === 1 && night.lampGlow === 1 && night.isNight,
  '21:07 full night, lamps lit');
ok(night.terrainTint <= 0.32, `21:07 terrain reads night (tint ${night.terrainTint})`);
ok(night.basicTint <= 0.4, `21:07 bodies read night (tint ${night.basicTint})`);
ok(night.terrainTint >= 0.2 && night.basicTint >= 0.26, 'night still readable, not black');
const dawn = at(5, 30);
ok(dawn.phase === 'dawn' && dawn.darkness > 0 && dawn.darkness < 1, '05:30 dawn receding');
ok(at(6, 30).phase === 'day' && at(6, 30).terrainTint === 1, '06:30 day restored');
// Monotonic darkening noon -> dusk -> night, brightening dawn -> day.
ok(noon.terrainTint > dusk.terrainTint && dusk.terrainTint > night.terrainTint,
  'terrain tint monotonic into night');
ok(dawn.terrainTint > night.terrainTint && dawn.terrainTint < 1, 'dawn tint between');
// Lamp-visibility floors from V3.1058 unchanged (lamps must read).
ok(night.sunIntensity >= 0.25 && night.exposure >= 0.82, 'lamp-visibility floors kept');
ok(Math.abs(noon.sunIntensity - 2.55) < 0.01, 'noon anchor kept');

// --- Engine consumes the one tint source; perf structure ---
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(engine.includes('sky.terrainTint') && engine.includes('sky.basicTint'),
  'engine tints from sky sample, no second table');
ok(!engine.includes('1 - sky.darkness * 0.35') && !engine.includes('1 - sky.darkness * 0.4'),
  'old shallow night tints gone');
ok(engine.includes('\n    for (const item of this.alertBadgeSprites)'),
  'badge scale loop hoisted out of per-building loop');
ok(!engine.includes('\n      for (const item of this.alertBadgeSprites)'),
  'no nested B*A badge loop remains');
ok(engine.includes('lastTintDarkness'), 'material re-tint gated on darkness movement');

console.log(`v31076-night-darkness-perf ${checks}/${checks}`);
