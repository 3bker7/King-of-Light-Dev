// V3.445 — one verdict law for every player-press toast.
// Instinct's demolition silence (V3.436/V3.440/V3.441) was fixed
// for action-success/action-refusal/placement-refusal only
// (V3.442 stay, V3.443 role=status, V3.444 cap protection). The
// older never-deduped refusal families — trade, decree, package,
// personal-goal, project — still auto-dismissed in 2.5s and could
// be evicted from the 3-cap by ambient notices: the same silence,
// one family over. Success counterparts of those families also
// carried no kind and expired like ambient notices. Now
// isVerdictToastKind is the single predicate used by the cap, the
// auto-dismiss timer and the visible-stack guarantee, and those
// successes are tagged action-success.
import { readFileSync } from 'node:fs';
import { appendToasts, createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { isVerdictToastKind, type GameState, type ToastItem } from '../src/game/types';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}

ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped (${GAME_VERSION})`);

const KINDS: NonNullable<ToastItem['kind']>[] = [
  'placement-refusal', 'trade-refusal', 'decree-refusal',
  'package-refusal', 'personal-goal-refusal', 'project-refusal',
  'action-refusal', 'action-success',
];
for (const kind of KINDS) ok(isVerdictToastKind(kind), `${kind} is a verdict`);
ok(!isVerdictToastKind(undefined), 'kindless ambient toast is not a verdict');

const ambient = (n: number): ToastItem => ({
  id: `a${n}`, message: `إشعار ${n}`, tone: 'info',
});
for (const kind of KINDS) {
  const verdict: ToastItem = { id: 'v', message: 'حكم', tone: 'warning', kind };
  const flooded = appendToasts([verdict], [ambient(1), ambient(2), ambient(3)]);
  ok(flooded.some((t) => t.id === 'v'), `${kind} survives ambient flood`,
    flooded.map((t) => t.id));
  // Identical consecutive verdict answers again, never deduped.
  const again = appendToasts([verdict], [{ ...verdict, id: 'v2' }]);
  ok(again.length === 2, `${kind} never deduped away`);
}

// Source wiring: no surface keeps its own partial verdict list.
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const toasts = readFileSync(new URL('../src/components/Toasts.tsx', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../src/game/gameState.ts', import.meta.url), 'utf8');
ok(app.includes('!isVerdictToastKind(t.kind)'),
  'auto-dismiss timer skips every verdict kind');
ok(toasts.includes('isVerdictToastKind(t.kind)'),
  'visible stack guarantees newest verdict of any kind');
ok(!app.includes("t.kind !== 'placement-refusal'"),
  'no partial hard-coded verdict list left in App');

// Execution: a level-1 bourse attempt is refused by name
// (trade-refusal) and the verdict survives an ambient flood.
const T0 = 1_700_000_000_000;
let sim: GameState = createFreshGameState(T0, T0, undefined, true, undefined, true);
const traded = gameReducer(sim, {
  type: 'TRADE_RESOURCE', resource: 'wheat', side: 'sell', quantity: 1,
} as never);
const tradeVerdict = traded.toasts.find((t) => t.kind === 'trade-refusal');
ok(!!tradeVerdict, 'level-1 trade refused by name (trade-refusal)',
  traded.toasts.map((t) => t.message));
if (tradeVerdict) {
  const flooded = appendToasts(traded.toasts, [ambient(1), ambient(2), ambient(3)]);
  ok(flooded.some((t) => t.id === tradeVerdict.id),
    'trade refusal verdict survives flood');
}

// Execution: package claim success is a tagged verdict now.
const claimed = gameReducer(sim, {
  type: 'CLAIM_THEME_PACKAGE', packageId: 'pharaonic',
} as never);
ok(claimed.toasts.some((t) => t.kind === 'action-success'),
  'package claim success tagged action-success',
  claimed.toasts.map((t) => `${t.kind}:${t.message}`));

// One-minute simulation: 60 ticks, no crash, toasts stay capped.
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', nowMs: T0 + (i + 1) * 1000 } as never);
}
ok(sim.toasts.length <= 3, 'one-minute sim: toast cap holds', sim.toasts.length);
ok(Number.isFinite(sim.gold), 'one-minute sim: gold finite', sim.gold);

if (failures > 0) {
  console.error(`v3445: ${failures} failure(s)`);
  process.exit(1);
}
console.log('v3445 all-verdict-toasts-protected: PASS');
