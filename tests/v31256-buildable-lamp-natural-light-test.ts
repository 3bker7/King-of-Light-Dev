// V3.1256 — owner: lamp posts buildable in build menu as a
// feature, bigger natural light pool, warm and bounded — never
// sun/daylight. Built lamps join the automatic every-6 lamps.
import { readFileSync } from 'node:fs';
import { THEMES, CATEGORY_THEMES } from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
import {
  computeStreetLampPlacements,
  STREET_LAMP_POOL_RADIUS,
  STREET_LAMP_POOL_NIGHT_OPACITY,
  STREET_LAMP_NIGHT_INTENSITY,
} from '../src/world3d/streetLamps';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const def: any = (THEMES as any).lamp_post;
ok('lamp theme exists', Boolean(def));
ok('in welfare build menu', (CATEGORY_THEMES.welfare as string[]).includes('lamp_post'));
ok('declared cost, level 1, no workers', def?.cost > 0 && def?.unlockLevel === 1 && def?.workers === 0, JSON.stringify(def));
ok('named عمود نور', (STRINGS.themes as any).lamp_post?.name === 'عمود نور');
ok('summary under 12 words', ((STRINGS.themes as any).lamp_post?.summary ?? '').split(/\s+/).length < 12);
// built lamp placement: fresh kingdom + one built lamp cube
const sim0: any = createFreshGameState(7);
const cubes = sim0.cubes.map((c: any, i: number) => i === 0 ? { ...c, owner: 'player', themeId: 'lamp_post' } : c);
const placed = computeStreetLampPlacements(cubes);
ok('built lamp lit', placed.some((p: any) => p.cubeId === cubes[0].id), JSON.stringify(placed.map((p: any) => p.cubeId)));
ok('pool bigger', STREET_LAMP_POOL_RADIUS >= 4.4, String(STREET_LAMP_POOL_RADIUS));
ok('pool softer natural', STREET_LAMP_POOL_NIGHT_OPACITY <= 0.45, String(STREET_LAMP_POOL_NIGHT_OPACITY));
ok('intensity bounded not sun', STREET_LAMP_NIGHT_INTENSITY <= 32, String(STREET_LAMP_NIGHT_INTENSITY));
const buildings = readFileSync('src/world3d/buildings.ts', 'utf8');
ok('lamp visual case', buildings.includes("case 'lamp_post':"));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1256, GAME_VERSION);
let sim: any = createFreshGameState(7); const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31256 ok ${pass}/${pass}`);
if (fail) process.exit(1);
