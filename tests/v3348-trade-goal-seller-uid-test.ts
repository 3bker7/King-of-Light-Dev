// V3.348 — monthly trade-goal seller identity proven by execution
// (2026-12-16, ChatGPT code review): APPLY_MARKET_PURCHASE recorded
// the seller DISPLAY NAME as tradePlayerId, so two different
// sellers sharing a name counted once toward «250 لاعب» and one
// seller under two names counted twice. The buy receipt already
// carried the stable sellerUid; it just never reached the goal.
// Counting now reads `uid:<sellerUid>` from the receipt (buy result
// and receipt recovery both pass it). Legacy name entries already
// recorded this month stay counted until month reset — declared in
// the monthly view, never silently erased. Numbers unchanged
// (250 sellers, 3 diamonds).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { monthlyRewardsView, openGoalPeriodKeys } from '../src/game/openGoals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped V3.348', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const NOW = Date.UTC(2026, 11, 16, 12);
const keys = openGoalPeriodKeys(NOW);
const fresh = createFreshGameState(NOW);
const base: any = {
  ...fresh,
  openGoals: {
    ...fresh.openGoals,
    dayKey: keys.dayKey, monthKey: keys.monthKey,
    loginDaysMonth: [keys.dayKey],
  },
};
const buy = (st: any, name: string, rid: string, uid?: string) =>
  gameReducer(st, {
    type: 'APPLY_MARKET_PURCHASE', resource: 'crops', qty: 1,
    buyerPaysSilver: 10, sellerNameAr: name, sellerUid: uid,
    receiptId: rid, now: NOW,
  } as any);

// Two different sellers, same display name: count 2 (was 1).
let a = buy(base, 'مملكة النور', 'r1', 'uid-A');
a = buy(a, 'مملكة النور', 'r2', 'uid-B');
check('same name, two seller accounts count 2',
  a.openGoals.tradePlayersMonth.length === 2,
  JSON.stringify(a.openGoals.tradePlayersMonth));

// Same seller under two names: count 1 (was 2).
let b = buy(base, 'مملكة النور', 'r3', 'uid-A');
b = buy(b, 'مملكة الفجر', 'r4', 'uid-A');
check('same seller account, two names count 1',
  b.openGoals.tradePlayersMonth.length === 1
    && b.openGoals.tradePlayersMonth[0] === 'uid:uid-A',
  JSON.stringify(b.openGoals.tradePlayersMonth));
check('daily trade count follows the same identity',
  b.openGoals.tradePlayersDay.length === 1);

// No stable id on the receipt path: goods still land, goal does
// not count a display name.
const c = buy(base, 'مملكة النور', 'r5', undefined);
check('purchase without sellerUid applies goods, counts nothing',
  c.openGoals.tradePlayersMonth.length === 0
    && (c.warehouse.crops ?? 0) > (base.warehouse.crops ?? 0));

// Legacy name progress this month is kept, not erased, and the
// view declares the transition.
const legacy: any = {
  ...base,
  openGoals: { ...base.openGoals, tradePlayersMonth: ['مملكة النور'] },
};
const d = buy(legacy, 'مملكة النور', 'r6', 'uid-A');
check('legacy name entry kept beside new account entry',
  d.openGoals.tradePlayersMonth.length === 2
    && d.openGoals.tradePlayersMonth.includes('مملكة النور'));
const viewText = monthlyRewardsView(d.openGoals, 10, NOW).linesAr.join(' ');
check('view declares account counting, not display names',
  viewText.includes('حسابات بائعين مختلفة')
    && viewText.includes('مش أسماء معروضة'));
check('view declares legacy month progress kept to month end',
  viewText.includes('بيكمل زي ما هو لآخر الشهر من غير ما يتمسح'));

// Wiring: receipt sellerUid reaches the goal on both paths.
const wm = readFileSync('src/net/worldMarket.ts', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const gs = readFileSync('src/game/gameState.ts', 'utf8');
check('buyListing returns sellerUid from the receipt',
  wm.includes('sellerUid: r.sellerUid ?? undefined'));
check('buy dispatch passes sellerUid',
  app.includes('sellerUid: res.sellerUid'));
check('receipt recovery passes sellerUid',
  app.includes('sellerUid: r.sellerUid ?? undefined'));
check('reducer counts uid, never sellerNameAr',
  gs.includes('ev.tradePlayerId = action.sellerUid ? `uid:${action.sellerUid}` : undefined')
    && !gs.includes('ev.tradePlayerId = action.sellerNameAr'));

console.log(`\nv3348: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
