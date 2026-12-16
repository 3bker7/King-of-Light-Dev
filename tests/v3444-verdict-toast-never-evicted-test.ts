// V3.444 — verdict toast eviction (same silence class Instinct
// reported V3.436/V3.440/V3.441): action verdicts stay until
// dismissed (V3.442) and announce via role=status (V3.443), but
// appendToasts capped state at slice(-3), so three ambient notices
// arriving after e.g. a bridge demolition silently evicted the
// verdict before the player could read it. The cap now keeps the
// newest verdict plus the two latest others.
import { appendToasts, createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, ToastItem } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped (${GAME_VERSION})`);

const verdict: ToastItem = {
  id: 'v1', message: 'اتهدت قطعة الكوبري دي', tone: 'success', kind: 'action-success',
};
const ambient = (n: number): ToastItem => ({
  id: `a${n}`, message: `إشعار ${n}`, tone: 'info',
});

// Three ambient notices after the verdict: verdict survives the cap.
const flooded = appendToasts([verdict], [ambient(1), ambient(2), ambient(3)]);
ok(flooded.length === 3, 'cap stays 3', flooded.map((t) => t.id));
ok(flooded.some((t) => t.id === 'v1'), 'verdict not evicted by ambient flood',
  flooded.map((t) => t.id));
ok(flooded[flooded.length - 1].id === 'a3', 'newest ambient still shown');

// Placement refusal verdict is protected the same way.
const refusal: ToastItem = {
  id: 'r1', message: 'مش هينفع هنا', tone: 'warning', kind: 'placement-refusal',
};
const floodedRefusal = appendToasts([refusal, ambient(1), ambient(2)], [ambient(3)]);
ok(floodedRefusal.some((t) => t.id === 'r1'), 'placement refusal not evicted');

// A newer verdict replaces protection; older verdict may age out.
const verdict2: ToastItem = { ...verdict, id: 'v2', message: 'اتهدت قطعة تانية' };
const two = appendToasts([verdict, ambient(1)], [verdict2, ambient(2), ambient(3)]);
ok(two.some((t) => t.id === 'v2'), 'newest verdict protected', two.map((t) => t.id));

// No verdict: plain last-3 behaviour unchanged.
const plain = appendToasts([ambient(1), ambient(2)], [ambient(3), ambient(4)]);
ok(plain.map((t) => t.id).join(',') === 'a2,a3,a4', 'plain cap unchanged');

// Execution through the reducer: demolish, then flood state with
// ambient notices via appendToasts as ticks would; verdict remains.
const T0 = 1_700_000_000_000;
let sim: GameState = createFreshGameState(T0, T0, undefined, true, undefined, true);
const sea = sim.cubes.find((c) => c.owner !== 'player') ?? sim.cubes[0];
sim = {
  ...sim,
  bridges: [{ id: 99, kind: 'wooden', row: sea.row, col: sea.col, dir: 'E' }],
} as GameState;
const after = gameReducer(sim, { type: 'DEMOLISH_BRIDGE', cubeId: sea.id } as never);
const demolitionVerdict = after.toasts.find((t) => t.kind === 'action-success');
ok(Boolean(demolitionVerdict), 'demolition verdict emitted');
const afterFlood = appendToasts(after.toasts, [ambient(11), ambient(12), ambient(13)]);
ok(afterFlood.some((t) => t.id === demolitionVerdict?.id),
  'demolition verdict survives ambient flood', afterFlood.map((t) => t.message));

// One-minute live simulation stays healthy.
let run: GameState = createFreshGameState(T0, T0, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) run = gameReducer(run, { type: 'TICK' } as never);
ok(run.citizens.length > 0 && Number.isFinite(run.gold),
  'one-minute simulation healthy', { pop: run.citizens.length, gold: run.gold });

if (failures > 0) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('v3444 verdict toast never evicted: all ok');
