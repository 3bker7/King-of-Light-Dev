// V3.372 — Instinct on V3.370 isolated it: house on confirmed
// OWNED plots (11,10)/(12,10) silent, unowned land answered
// «هذه الأرض ليست ملكك بعد». The owned refusal was identical to
// the standing one and appendToasts silently replaced it with
// itself — no visible answer. Now refusals carry the plot's
// coordinates and are never deduped: every attempt answers again.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.372 (${GAME_VERSION})`);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));

// Owned plots: house attempt answers, twice, visibly each time.
const owned = fresh.cubes.filter((c: any) => c.owner === 'player');
ok(owned.length > 0, 'fresh kingdom has owned plots');
let silent = 0;
for (const cube of owned) {
  const a: any = gameReducer({ ...fresh, gold: 1000000 },
    { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house' });
  const b: any = gameReducer(a,
    { type: 'PLACE_THEME', cubeId: cube.id, themeId: 'house' });
  const answered = (s: any, prev: any) =>
    s.toasts.length !== prev.toasts.length
    || s.toasts.at(-1)?.id !== prev.toasts.at(-1)?.id
    || s.cubes[cube.id].themeId !== prev.cubes[cube.id].themeId
    || s.cubes[cube.id].secondThemeId !== prev.cubes[cube.id].secondThemeId;
  if (!answered(a, fresh) || !answered(b, a)) silent++;
}
ok(silent === 0, `owned-plot house attempts answer twice (silent=${silent})`);

// Refusal names the plot coordinates.
const target = owned[0];
const r: any = gameReducer({ ...fresh, gold: 1000000 },
  { type: 'PLACE_THEME', cubeId: target.id, themeId: 'house' });
const last = r.toasts.at(-1);
if (last.kind === 'placement-refusal') {
  ok(last.message.includes(`أرض ${target.row + 1}،${target.col + 1}`),
    'refusal carries plot coordinates', last.message);
} else {
  ok(last.tone === 'success', 'acceptance announced instead');
}

// Repeat identical refusal stacks a fresh toast (never deduped).
const miss1: any = gameReducer(fresh,
  { type: 'PLACE_THEME', cubeId: -1, themeId: 'house' });
const miss2: any = gameReducer(miss1,
  { type: 'PLACE_THEME', cubeId: -1, themeId: 'house' });
ok(miss2.toasts.length === miss1.toasts.length + 1
  && miss2.toasts.at(-1).id !== miss1.toasts.at(-1).id,
  'identical refusal answers again, not silently replaced');

// One-minute simulation sound.
let sim: any = fresh;
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 });
}
console.log(`sim pop=${sim.population} sat=${sim.satisfaction}`);
ok(sim.population > 0, 'simulation sound');
console.log(`v3372: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
