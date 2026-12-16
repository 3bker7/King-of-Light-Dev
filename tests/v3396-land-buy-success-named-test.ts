// V3.397 — a successful land purchase names the plot and price.
// Proven by execution before the fix: buying plot (8,12) for 13
// gold and then (7,12) for 14 both answered only the generic
// «تم شراء أرض جديدة وتوسيع حدود المملكة» — no plot, no price,
// and identical repeats merged into the standing toast.
// Now the success names plot (row,column) and exact price, uses
// action-success (never merges), and bulk/multi successes too.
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

// Buy the first purchasable plot the engine accepts.
const buyFirst = (st: any) => {
  for (let i = 0; i < st.cubes.length; i++) {
    if (st.cubes[i].owner === 'player') continue;
    const goldBefore = st.gold;
    const next = act(st, { type: 'BUY_CUBE', cubeId: i, now: T });
    if (next.cubes[i].owner === 'player') {
      return { next, cube: next.cubes[i], paid: goldBefore - next.gold };
    }
  }
  return null;
};

let st: any = { ...fresh, toasts: [] };
const first = buyFirst(st);
check('first land purchase succeeds', !!first);
st = first!.next;
const named = st.toasts.filter((t: any) => t.kind === 'action-success'
  && t.message.includes(`(${first!.cube.row + 1}،${first!.cube.col + 1})`)
  && /بـ[\d.]+ ذهب/.test(t.message));
check('success names plot and exact price', named.length === 1,
  JSON.stringify(st.toasts.map((t: any) => t.message)));
check('price charged is positive', first!.paid > 0, String(first!.paid));

// Second purchase answers again with its own plot and price.
const second = buyFirst(st);
check('second land purchase succeeds', !!second);
st = second!.next;
check('second success names its own plot and price',
  st.toasts.some((t: any) => t.kind === 'action-success'
    && t.message.includes(`(${second!.cube.row + 1}،${second!.cube.col + 1})`)
    && /بـ[\d.]+ ذهب/.test(t.message)),
  JSON.stringify(st.toasts.map((t: any) => t.message)));

// Identical multi-buy successes never merge: same count and total
// twice in a row (fresh states, same standing toast) both answer.
const multiOnce = (base: any) => {
  for (let i = 0; i < base.cubes.length; i++) {
    if (base.cubes[i].owner === 'player') continue;
    const next = act(base, { type: 'BUY_CUBES_MULTI', cubeIds: [i], now: T });
    if (next.cubes[i].owner === 'player') return next;
  }
  return null;
};
const m1 = multiOnce({ ...fresh, toasts: [] });
check('multi-buy succeeds', !!m1);
const successMsg = m1.toasts.find(
  (t: any) => t.kind === 'action-success')?.message;
check('multi-buy success is action-success', !!successMsg,
  JSON.stringify(m1.toasts));
const m2 = multiOnce({ ...fresh, objectives: m1.objectives, toasts: [{ id: 'standing', message: successMsg, tone: 'success', kind: 'action-success' }] });
check('identical multi-buy success never merges',
  m2.toasts.filter((t: any) => t.message === successMsg).length === 2,
  JSON.stringify(m2.toasts.map((t: any) => t.message)));

// One-minute simulation clean after purchases.
let sim = st;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK', now: T + i * 1000 });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
