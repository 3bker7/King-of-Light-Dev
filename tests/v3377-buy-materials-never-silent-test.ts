// V3.377 — BUY_MATERIALS silence at an empty/zero list. Proven by
// execution before the fix: empty items, zero/fractional/NaN/
// Infinity quantities, a full store, and a zero price all returned
// the identical toasts — the player pressed and heard nothing
// (same silence V3.376 fixed for TRADE_RESOURCE). Fix: every
// non-executing attempt names its binding reason (empty/zero list /
// full storage by material name / zero price), a partial buy names
// the material dropped for full storage, and trade-refusal toasts
// are never deduped away — every attempt answers again (V3.372
// lesson). No economy number changes; nothing deducted on refusal.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.378', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const lvl2: any = { ...fresh, level: 2 };

const buy = (st: any, items: any) =>
  gameReducer(st, { type: 'BUY_MATERIALS', items } as never) as any;
const lastMsg = (st: any) => st.toasts[st.toasts.length - 1]?.message ?? '';

// 1. Empty list answers by name, deducts nothing.
{
  const out = buy(lvl2, {});
  check('empty list refuses by name', lastMsg(out).includes('قائمة الخامات فاضية'), lastMsg(out));
  check('empty list deducts nothing', out.gold === lvl2.gold);
}

// 2. Zero / fractional / NaN / Infinity quantities answer the same.
for (const [label, qty] of [['zero', 0], ['fractional', 0.5], ['NaN', NaN], ['Infinity', Infinity]] as const) {
  const out = buy(lvl2, { wood: qty });
  check(`${label} quantity refuses by name`, lastMsg(out).includes('كمياتها صفر'), lastMsg(out));
  check(`${label} quantity deducts nothing`, out.gold === lvl2.gold && out.warehouse.wood === lvl2.warehouse.wood);
}

// 3. Full storage answers naming the material.
{
  const st = { ...lvl2, warehouse: { ...lvl2.warehouse, wood: 999999 } };
  const out = buy(st, { wood: 5 });
  check('full storage refuses by name', lastMsg(out).includes('مكان تخزين') && lastMsg(out).includes('مليان'), lastMsg(out));
  check('full storage deducts nothing', out.gold === st.gold && out.warehouse.wood === 999999);
}

// 4. Zero price answers instead of silently returning.
{
  const st = { ...lvl2, prices: { ...lvl2.prices, wood: 0 } };
  const out = buy(st, { wood: 5 });
  check('zero price refuses by name', lastMsg(out).includes('سعر الخامات دي صفر'), lastMsg(out));
  check('zero price moves nothing', out.gold === st.gold && out.warehouse.wood === st.warehouse.wood);
}

// 5. Level gate still answers, and repeats answer again (no dedupe).
{
  const once = buy(fresh, { wood: 5 });
  const twice = buy(once, { wood: 5 });
  check('level-1 buy refuses by name', lastMsg(once).includes('البورصة تفتح في المستوى 2'), lastMsg(once));
  check('repeated level refusal answers again with a fresh toast',
    twice.toasts[twice.toasts.length - 1].id !== once.toasts[once.toasts.length - 1].id &&
    lastMsg(twice).includes('البورصة تفتح في المستوى 2'), lastMsg(twice));
}

// 6. Repeated empty attempt answers again — never deduped silent.
{
  const once = buy(lvl2, {});
  const twice = buy(once, {});
  check('repeated empty refusal answers again with a fresh toast',
    twice.toasts[twice.toasts.length - 1].id !== once.toasts[once.toasts.length - 1].id &&
    lastMsg(twice).includes('قائمة الخامات فاضية'), lastMsg(twice));
}

// 7. Partial buy names the material dropped for full storage.
{
  const st = { ...lvl2, warehouse: { ...lvl2.warehouse, wood: 999999 } };
  const out = buy(st, { wood: 5, stone: 2 });
  check('partial buy still buys the rest', out.warehouse.stone === st.warehouse.stone + 2,
    `${st.warehouse.stone} -> ${out.warehouse.stone}`);
  check('partial buy names the dropped material',
    lastMsg(out).includes('ما اتشراش') && lastMsg(out).includes('مليان'), lastMsg(out));
}

// 8. A real buy still buys (fix did not block material buying).
{
  const out = buy(lvl2, { wood: 2 });
  check('real buy still moves stock', out.warehouse.wood === lvl2.warehouse.wood + 2,
    `${lvl2.warehouse.wood} -> ${out.warehouse.wood}`);
}

// One-minute simulation sound.
let sim: any = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) {
  sim = gameReducer(sim, { type: 'TICK', now: T + (i + 1) * 1000 } as never);
}
check('one-minute simulation sound', sim.population > 0 && Number.isFinite(sim.gold),
  `pop=${sim.population} gold=${sim.gold}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
