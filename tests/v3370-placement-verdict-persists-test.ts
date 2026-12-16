// V3.370 — Instinct on V3.368: house armed, placed on confirmed
// owned plots (11,10) and (12,10), silent 2/2 — no build, no
// acceptance, no refusal, gold/materials unchanged. Root cause:
// every refusal toast auto-dismissed after 2.5s, and a successful
// build announced nothing at all, so a verdict could vanish
// before it was read. Now: acceptance is always announced by
// name+cost, and a placement refusal persists until closed or a
// build succeeds.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.370 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));

// House sweep on EVERY plot: built+announced, or refusal tagged
// placement-refusal (the persisting kind). Zero silence.
let silent = 0, built = 0, refused = 0, builtUnannounced = 0;
for (const cube of fresh.cubes) {
  const n: any = gameReducer(
    { ...fresh, gold: 1000000 },
    { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house' });
  const placed = (n.cubes[cube.id].themeId === 'house'
      || n.cubes[cube.id].secondThemeId === 'house')
    && cube.themeId !== 'house' && cube.secondThemeId !== 'house';
  const last = n.toasts[n.toasts.length - 1];
  if (placed) {
    built++;
    if (!n.toasts.some((t: any) => t.tone === 'success'
        && t.message.includes('اتبنّى'))) builtUnannounced++;
  } else if (last && last.kind === 'placement-refusal') refused++;
  else silent++;
}
console.log(`house sweep built=${built} refused=${refused} silent=${silent}`);
ok(silent === 0, 'no silent house placement on any plot');
ok(builtUnannounced === 0, 'every acceptance announced by name');
ok(refused > 0, 'sweep covers persisting refusal');

// Materials refusal also persists (tagged), not a vanishing toast.
const broke: any = gameReducer(
  { ...fresh, warehouse: { ...fresh.warehouse, brick: 0, glass: 0, wood: 0 },
    personalGoal: { ...fresh.personalGoal, level: 2 } },
  { type: 'PLACE_THEME', cubeId: fresh.cubes[0].id, themeId: 'house' });
ok(broke.toasts.at(-1).kind === 'placement-refusal'
  || broke.toasts.at(-1).message.includes('اتبنّى'),
  'materials verdict tagged persisting or announced');

// App auto-dismiss must skip placement refusals.
const app = readFileSync('src/App.tsx', 'utf8');
ok(app.includes('!isVerdictToastKind(t.kind)'),
  'auto-dismiss skips placement refusals (V3.445 one verdict law)');

// A successful build clears a standing refusal (V3.365 law kept).
const refusedState: any = gameReducer(fresh,
  { type: 'PLACE_THEME', cubeId: -1, themeId: 'house' });
ok(refusedState.toasts.some((t: any) => t.kind === 'placement-refusal'),
  'miss refusal standing');
let cleared = false;
for (const cube of fresh.cubes) {
  const n: any = gameReducer(
    { ...refusedState, gold: 1000000 },
    { type: 'PLACE_THEME_WITH_LAND', cubeId: cube.id, themeId: 'sea' });
  const placed = n.cubes[cube.id].themeId === 'sea';
  if (placed && cube.themeId !== 'sea') {
    ok(n.toasts.some((t: any) => t.tone === 'success'),
      'land+build acceptance announced');
    cleared = !n.toasts.some((t: any) => t.kind === 'placement-refusal');
    break;
  }
}
ok(cleared, 'successful build clears standing refusal');

// One-minute simulation sound.
let sim: any = fresh;
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 });
}
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} sat=${sim.satisfaction}`);
ok(sim.population > 0, 'simulation sound');

console.log(`v3370: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
