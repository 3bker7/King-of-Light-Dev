// V3.392 — bourse partial-fill notice never silent.
// Proven by execution before the fix: selling wheat 50 with a palace
// fund for only 14 answered «باع 14 من 50 — صندوق قصر الشعب لا يملك
// أكثر من ذلك», then selling flour 50 under the same fund produced
// the identical toast, which merged into the standing one — toast
// count unchanged, oldest toast retained, so the second partial
// trade read as silence and neither notice named its resource.
// Fix: the notice names the resource and carries kind
// 'trade-refusal' (never deduped), so every partial fill answers.
// No economy number changed.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.392', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const partials = (st: any) =>
  st.toasts.filter((t: any) => t.message.includes('صندوق قصر الشعب لا يملك'));

const st: any = {
  ...fresh,
  level: 2,
  warehouse: { ...fresh.warehouse, wheat: 100, flour: 100 },
  prices: { ...fresh.prices, wheat: 10, flour: 10 },
  palaceOfPeople: { ...fresh.palaceOfPeople, gold: 1, silver: 0 },
  toasts: [],
};
const sell = (s: any, r: string) =>
  act(s, { type: 'TRADE_RESOURCE', resource: r, side: 'sell', quantity: 50 });

const a = sell(st, 'wheat');
check('first partial fill answers and names wheat',
  partials(a).length === 1 && partials(a)[0].message.includes('قمح'),
  JSON.stringify(a.toasts.map((t: any) => t.message)));
check('first partial fill really traded part only',
  a.warehouse.wheat < 100 && a.warehouse.wheat > 50, String(a.warehouse.wheat));

// Same palace fund again, different resource, identical quantities.
const a2 = { ...a, palaceOfPeople: { ...a.palaceOfPeople, gold: 1, silver: 0 } };
const b = sell(a2, 'flour');
check('second partial fill answers again, not merged',
  partials(b).length === 2, JSON.stringify(b.toasts.map((t: any) => t.message)));
check('second partial fill names flour',
  partials(b).some((t: any) => t.message.includes('دقيق')));
check('second partial fill really traded part only',
  b.warehouse.flour < 100 && b.warehouse.flour > 50, String(b.warehouse.flour));

// Identical repeat of the same resource also answers again.
const b2 = { ...b, palaceOfPeople: { ...b.palaceOfPeople, gold: 1, silver: 0 } };
const c = sell(b2, 'flour');
check('identical partial repeat answers again',
  partials(c).filter((t: any) => t.message.includes('دقيق')).length === 2,
  JSON.stringify(c.toasts.map((t: any) => t.message)));

// One-minute simulation clean after partial fills.
let sim = c;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK' });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
