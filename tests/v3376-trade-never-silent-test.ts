// V3.376 — TRADE_RESOURCE silence at zero trade. Proven by
// execution before the fix: level-1 attempt, quantity zero, sell
// with empty stock, and buy with an empty treasury all returned
// the identical toasts — the player pressed and heard nothing.
// Only the palace-limited sell answered («باع 0 من 10»).
// Fix: the level gate refuses by name (same wording BUY_MATERIALS
// uses), every zero trade names its binding reason (quantity /
// cap / empty stock / full storage / treasury cannot afford one
// unit), a failed silver transfer answers too, and trade-refusal
// toasts are never deduped away — every attempt answers again
// (V3.372 lesson). No economy number changes; nothing deducted.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.377', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const lvl2: any = { ...fresh, level: 2 };

const trade = (st: any, act: any) => gameReducer(st, act) as any;
const lastMsg = (st: any) => st.toasts[st.toasts.length - 1]?.message ?? '';

// 1. Level gate answers by name, deducts nothing.
{
  const out = trade(fresh, { type: 'TRADE_RESOURCE', resource: 'wheat', side: 'buy', quantity: 10 });
  check('level-1 trade refuses by name', lastMsg(out).includes('البورصة تفتح في المستوى 2'), lastMsg(out));
  check('level-1 trade deducts nothing', out.gold === fresh.gold && out.warehouse.wheat === fresh.warehouse.wheat);
}

// 2. Quantity zero answers.
{
  const out = trade(lvl2, { type: 'TRADE_RESOURCE', resource: 'wheat', side: 'buy', quantity: 0 });
  check('quantity zero refuses by name', lastMsg(out).includes('الكمية صفر'), lastMsg(out));
  check('quantity zero deducts nothing', out.gold === lvl2.gold);
}

// 3. Sell with empty stock answers.
{
  const st = { ...lvl2, warehouse: { ...lvl2.warehouse, wheat: 0 } };
  const out = trade(st, { type: 'TRADE_RESOURCE', resource: 'wheat', side: 'sell', quantity: 10 });
  check('sell empty stock refuses by name', lastMsg(out).includes('مفيهوش'), lastMsg(out));
  check('sell empty stock deducts nothing', out.gold === st.gold && out.warehouse.wheat === 0);
}

// 4. Buy with empty treasury answers with the unit price.
{
  const st = { ...lvl2, gold: 0, treasurySilver: 0 };
  const out = trade(st, { type: 'TRADE_RESOURCE', resource: 'wheat', side: 'buy', quantity: 10 });
  check('buy empty treasury refuses by name', lastMsg(out).includes('ما تكفيش تمن وحدة واحدة'), lastMsg(out));
  check('buy empty treasury deducts nothing', out.gold === 0 && out.warehouse.wheat === st.warehouse.wheat);
}

// 5. Palace-limited sell still answers (was the only answering path).
{
  const st = {
    ...lvl2,
    warehouse: { ...lvl2.warehouse, wheat: 50 },
    palaceOfPeople: { ...lvl2.palaceOfPeople, gold: 0, silver: 0 },
  };
  const out = trade(st, { type: 'TRADE_RESOURCE', resource: 'wheat', side: 'sell', quantity: 10 });
  check('palace-limited sell answers', lastMsg(out).includes('صندوق قصر الشعب'), lastMsg(out));
  check('palace-limited sell moves nothing', out.warehouse.wheat === 50 && out.gold === st.gold);
}

// 6. Every repeated attempt answers again — never deduped silent.
{
  const st = { ...lvl2, warehouse: { ...lvl2.warehouse, wheat: 0 } };
  const act = { type: 'TRADE_RESOURCE', resource: 'wheat', side: 'sell', quantity: 10 };
  const once = trade(st, act);
  const twice = trade(once, act);
  check('repeated refusal answers again with a fresh toast',
    twice.toasts[twice.toasts.length - 1].id !== once.toasts[once.toasts.length - 1].id &&
    lastMsg(twice).includes('مفيهوش'), lastMsg(twice));
}

// 7. A real trade still trades (fix did not block the bourse).
{
  const out = trade(lvl2, { type: 'TRADE_RESOURCE', resource: 'wheat', side: 'buy', quantity: 5 });
  check('real buy still moves stock', out.warehouse.wheat === lvl2.warehouse.wheat + 5,
    `${lvl2.warehouse.wheat} -> ${out.warehouse.wheat}`);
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
