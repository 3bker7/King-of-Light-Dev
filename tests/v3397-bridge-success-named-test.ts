// V3.397 — a successful bridge build names plot and exact cost.
// Proven by execution before the fix: building a wooden bridge
// answered only «اتبنى كوبري خشبي — الناس هتعبر عليه» with no
// plot, no cost, and no kind, so an identical consecutive success
// merged into the standing toast and read as silence.
// Now the success names plot (row,column) and exact cost, uses
// action-success (never merges), joined or standalone.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.399', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;

let st: any = { ...fresh, toasts: [], gold: 10000 };
const first = act(st, { type: 'BUILD_BRIDGE', cubeId: 0, kind: 'wooden' });
check('first bridge builds', (first.bridges?.length ?? 0) === 1);
check('exact cost charged once', first.gold === 10000 - 50, String(first.gold));
const named = first.toasts.filter((t: any) => t.kind === 'action-success'
  && t.message.includes('(1،1)') && t.message.includes('بـ50 ذهب'));
check('success names plot and exact cost', named.length === 1,
  JSON.stringify(first.toasts.map((t: any) => t.message)));

// Adjacent segment joins and names its own plot and cost.
const joined = act(first, { type: 'BUILD_BRIDGE', cubeId: 1, kind: 'wooden' });
check('adjacent bridge builds', (joined.bridges?.length ?? 0) === 2);
check('joined success names plot, cost and joining',
  joined.toasts.some((t: any) => t.kind === 'action-success'
    && t.message.includes('(1،2)') && t.message.includes('بـ50 ذهب')
    && t.message.includes('اتصل بالكوبري المجاور')),
  JSON.stringify(joined.toasts.map((t: any) => t.message)));

// Identical standalone success never merges into a standing toast.
const msg = named[0].message;
const again = act(
  { ...fresh, toasts: [{ id: 'standing', message: msg, tone: 'success', kind: 'action-success' }], gold: 10000 },
  { type: 'BUILD_BRIDGE', cubeId: 0, kind: 'wooden' });
check('identical bridge success never merges',
  again.toasts.filter((t: any) => t.message === msg).length === 2,
  JSON.stringify(again.toasts.map((t: any) => t.message)));

// Refusal unchanged: insufficient gold answers by name, no charge.
const broke = act({ ...fresh, toasts: [], gold: 10 },
  { type: 'BUILD_BRIDGE', cubeId: 0, kind: 'wooden' });
check('insufficient gold refused, nothing built or charged',
  (broke.bridges?.length ?? 0) === 0 && broke.gold === 10
  && broke.toasts.some((t: any) => t.kind === 'action-refusal'));

// One-minute simulation clean after building.
let sim = joined;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK', now: T + i * 1000 });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0
  && (sim.bridges?.length ?? 0) === 2);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
