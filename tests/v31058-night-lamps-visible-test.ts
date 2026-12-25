// V3.1058 — night lighting + lamps visible (Instinct live: general
// dimming, no lit lamp head, no halo, no light pool; ChatGPT audit
// on V3.1057). ONE visible lighting phase source (evaluateSkyState):
// icon/entry palette, sky and lamps all derive from it; citizen
// schedules untouched. Night values inside the visibility-test
// ranges; noon anchors untouched; lamp rule floor(lands/6) kept.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { evaluateSkyState } from '../src/world3d/skyCycle';
import {
  computeStreetLampPlacements,
  StreetLampsManager,
  STREET_LAMP_NIGHT_INTENSITY,
} from '../src/world3d/streetLamps';
import { paletteOfClock } from '../src/game/entryScreen';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
const at = (h: number, m = 0) => evaluateSkyState(h * 3600 + m * 60);

ok(Number(GAME_VERSION.match(/^V3\.(\d+)$/)?.[1]) >= 1058, `version >= V3.1058 (${GAME_VERSION})`);

// --- One visible phase source, acceptance times ---
ok(at(17, 29).lampGlow === 0 && at(17, 29).phase === 'day', '17:29 no glow, day phase');
ok(at(17, 30).phase === 'dusk' && at(17, 45).lampGlow > 0, '17:30 dusk transition starts');
const h18 = at(18);
ok(h18.isNight && h18.phase === 'dusk' && h18.lampGlow > 0 && h18.lampGlow < 1,
  '18:00 icon/sky/lamps agree (night icon, dusk sky, lamps ramping)');
ok(paletteOfClock({ clock: { secondsOfDay: 18 * 3600 } } as never) === 'night',
  '18:00 entry palette derives night from same source');
ok(paletteOfClock({ clock: { secondsOfDay: 12 * 3600 } } as never) === 'day',
  '12:00 entry palette day from same source');
const h19 = at(19);
ok(h19.phase === 'night' && h19.darkness === 1 && h19.lampGlow === 1 && h19.isNight,
  '19:00 full night, lamps lit');
ok(at(5).phase === 'dawn' && at(5, 30).darkness < 1 && at(5, 30).darkness > 0,
  '05:00 dawn recession starts');
ok(at(6, 30).phase === 'day' && at(6, 30).darkness === 0 && at(6, 30).lampGlow === 0,
  '06:30 full day, lamps off');
ok(!at(12).isNight && at(12).phase === 'day', 'noon day, not night');

// --- Night values inside visibility ranges, noon anchors kept ---
const night = at(2, 30);
ok(night.sunIntensity >= 0.25 && night.sunIntensity <= 0.45, `night moon ${night.sunIntensity}`);
ok(night.hemiIntensity >= 0.22 && night.hemiIntensity <= 0.4, `night hemi ${night.hemiIntensity}`);
ok(night.exposure >= 0.82 && night.exposure <= 0.95, `night exposure ${night.exposure}`);
ok(night.envIntensity >= 0.25 && night.envIntensity <= 0.45, `night env ${night.envIntensity}`);
const noon = at(12);
ok(Math.abs(noon.sunIntensity - 2.55) < 0.01, 'noon sun anchor 2.55 kept');
ok(Math.abs(noon.exposure - 1.08) < 0.01, 'noon exposure anchor 1.08 kept');
ok(night.sunIntensity < noon.sunIntensity * 0.35, 'night still clearly darker than noon');

// --- Lamp count rule floor(lands/6): 9=1, 12=2, 5=0 ---
const lands = (n: number) => Array.from({ length: n }, (_, i) => ({
  id: i, row: Math.floor(i / 4), col: i % 4,
  owner: 'player', isRocky: false, themeId: null, secondThemeId: null,
})) as never;
ok(computeStreetLampPlacements(lands(9)).length === 1, '9 lands = 1 lamp');
ok(computeStreetLampPlacements(lands(12)).length === 2, '12 lands = 2 lamps');
ok(computeStreetLampPlacements(lands(5)).length === 0, '5 lands = 0 lamps');
ok(STREET_LAMP_NIGHT_INTENSITY === 30, 'point intensity kept 36 (not sole source)');

// --- Touch lamp head + pool clearly visible at night, off by day ---
const lamps: any = new (StreetLampsManager as any)(true);
lamps.sync(lands(9), [], 45, 45);
ok(lamps.getLampCount() === 1, 'touch manager places 1 lamp on 9 lands');
const meshes: any[] = [];
lamps.group.traverse((o: any) => { if (o.isMesh) meshes.push(o); });
lamps.updateGlow(1);
const pools = meshes.filter((m) => m.name === 'lamp-pool-instances');
ok(pools.length === 1 && pools[0].visible && pools[0].material.opacity >= 0.4,
  `ground pool clearly visible (opacity ${pools[0]?.material.opacity})`);
const halos = meshes.filter((m) => m.name === 'lamp-halo-instances');
ok(halos.length === 1 && halos[0].visible && halos[0].material.opacity >= 0.28,
  'lamp head halo visible on touch');
const glass = meshes.find((m) => m.name === 'lamp-glass-instances');
const lit = glass.material.color;
ok(lit.r > 0.95 && lit.g > 0.85, `touch glass clearly lit (${lit.r.toFixed(2)},${lit.g.toFixed(2)})`);
lamps.updateGlow(0);
ok(pools.every((p) => !p.visible || p.material.opacity === 0), 'pool hidden by day');
ok(halos.every((p) => !p.visible || p.material.opacity === 0), 'halo hidden by day');
lamps.dispose();

// --- Single source wiring: entry palette reads evaluateSkyState ---
const entrySrc = readFileSync('src/game/entryScreen.ts', 'utf8');
ok(/evaluateSkyState/.test(entrySrc), 'entry palette derives from evaluateSkyState');

console.log(`v31058-night-lamps-visible ${checks}/${checks}`);
