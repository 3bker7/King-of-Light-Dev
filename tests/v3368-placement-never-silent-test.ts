// V3.368 — Instinct on V3.366: placing a house on plot (12,11)
// did nothing, with no refusal or acceptance message, gold and
// materials unchanged. Silence is forbidden: every placement
// attempt ends in acceptance or a named refusal. Proven paths:
// a tap hitting no plot (engine cellId null) ended silently, and
// the reducer's !cube return was silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.368 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));

// Miss: no plot under the tap -> named refusal, nothing deducted.
for (const type of ['PLACE_THEME', 'PLACE_THEME_WITH_LAND'] as const) {
  const next: any = gameReducer(fresh, { type, cubeId: -1, themeId: 'house' });
  ok(next.toasts.some((t: any) => t.kind === 'placement-refusal'
      && t.message.includes('ما وقعتش على قطعة أرض')),
    `${type} miss names the refusal`);
  ok(next.gold === fresh.gold
    && JSON.stringify(next.warehouse) === JSON.stringify(fresh.warehouse),
    `${type} miss deducts nothing`);
}

// Sweep: house on EVERY plot ends built or with a toast verdict.
let silent = 0, built = 0, refused = 0;
for (const cube of fresh.cubes) {
  const next: any = gameReducer(
    { ...fresh, gold: 1000000 },
    { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house' });
  const placed = next.cubes[cube.id].themeId === 'house'
    || next.cubes[cube.id].secondThemeId === 'house';
  const wasPlaced = cube.themeId === 'house' || cube.secondThemeId === 'house';
  const verdict = next.toasts.length > fresh.toasts.length
    || next.toasts.some((t: any, i: number) => t !== fresh.toasts[i]);
  if (placed && !wasPlaced) built++;
  else if (verdict) refused++;
  else silent++;
}
console.log(`house sweep built=${built} refused=${refused} silent=${silent}`);
ok(silent === 0, 'no silent house placement on any plot');
ok(refused > 0, 'sweep covers named refusal');
// Acceptance path: a lawful build still builds and deducts.
let accepted = false;
for (const cube of fresh.cubes) {
  const next: any = gameReducer(
    { ...fresh, gold: 1000000 },
    { type: 'PLACE_THEME_WITH_LAND', cubeId: cube.id, themeId: 'sea' });
  if (next.cubes[cube.id].themeId === 'sea' && cube.themeId !== 'sea') {
    accepted = true; break;
  }
}
ok(accepted, 'lawful placement still accepted');

// Wiring: engine reports the miss, App routes it to the verdict.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(engine.includes('this.onCubeClick(-1)')
  && engine.includes('activeBuildTheme'),
  'engine reports placement miss while placing');
const app = readFileSync('src/App.tsx', 'utf8');
ok(app.includes('if (cubeId < 0)')
  && app.includes("dispatch({ type: 'PLACE_THEME', cubeId, themeId: activeBuildTheme })"),
  'app routes miss to reducer verdict');

// One minute of real ticks stays consistent.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} satisfaction=${sim.satisfaction} gold=${sim.gold}`);
ok(sim.population === sim.citizens.length, '60 ticks population === citizens');

console.log(`v3368-placement-never-silent ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
