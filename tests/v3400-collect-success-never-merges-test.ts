// V3.400 — market/embassy collect successes never merge.
// Proven by execution before the fix: a second identical market
// collect (500 silver) moved gold 1394 -> 1399 and a second
// identical embassy collect (50 gold) moved gold 1439 -> 1489,
// but each success toast merged into the standing identical toast
// (count stayed 1) — the collect read as silence. Amounts were
// already named; successes now carry kind action-success.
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

check('version stamp V3.400', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;

// Market collect twice, same amount: both answer, gold moves twice.
const m1 = act({ ...fresh, toasts: [] },
  { type: 'COLLECT_MARKET_CLAIMS', collectedSilver: 500, claimUpdatedAt: 1000 });
const mt = m1.toasts.find((t: any) => t.message.includes('تحصيل'));
check('market collect names amount, action-success',
  !!mt && mt.kind === 'action-success' && mt.message.includes('500 فضة'),
  JSON.stringify(m1.toasts.map((t: any) => [t.message, t.kind])));
const m2 = act({ ...m1, toasts: [mt] },
  { type: 'COLLECT_MARKET_CLAIMS', collectedSilver: 500, claimUpdatedAt: 2000 });
check('second identical market collect answers again',
  m2.gold === m1.gold + 5
    && m2.toasts.filter((t: any) => t.kind === 'action-success').length === 2,
  JSON.stringify(m2.toasts.map((t: any) => [t.message, t.kind])));

// Embassy collect twice, same amount: both answer, gold moves twice.
const e1 = act({ ...fresh, toasts: [] },
  { type: 'COLLECT_EMBASSY_PAYMENTS', collectedGold: 50, claimUpdatedAt: 1000 });
const et = e1.toasts.find((t: any) => t.message.includes('تحصيل'));
check('embassy collect names amount, action-success',
  !!et && et.kind === 'action-success' && et.message.includes('50 ذهب'),
  JSON.stringify(e1.toasts.map((t: any) => [t.message, t.kind])));
const e2 = act({ ...e1, toasts: [et] },
  { type: 'COLLECT_EMBASSY_PAYMENTS', collectedGold: 50, claimUpdatedAt: 2000 });
check('second identical embassy collect answers again',
  e2.gold === e1.gold + 50
    && e2.toasts.filter((t: any) => t.kind === 'action-success').length === 2,
  JSON.stringify(e2.toasts.map((t: any) => [t.message, t.kind])));

// Zero collect still changes nothing (no grant invented).
const z = act({ ...fresh, toasts: [] },
  { type: 'COLLECT_EMBASSY_PAYMENTS', collectedGold: 0, claimUpdatedAt: 3000 });
check('zero embassy collect grants nothing', z.gold === fresh.gold);

// One-minute simulation clean.
let sim = e2;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK' });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
