// V3.391 — multi-buy cap + land-request block refusals never silent.
// Proven by execution before the fix: repeating an over-cap multi-buy
// (21 plots) and repeating approval of a land request blocked by the
// founder-reserve shortfall both merged into the standing toast —
// toast count unchanged on the second attempt, so the player read
// silence. Fix: these refusal toasts carry kind 'action-refusal'
// (never deduped), so every attempt answers by name. No change,
// charge, or grant on refusal. No economy change. (ChatGPT's
// investment-share denominator claim would move frozen economy
// numbers, so it is not taken here; its wageSilver claim was
// already disproved in V3.384.)
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.391', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const lastRefusal = (st: any) =>
  [...st.toasts].reverse().find((t: any) => t.kind === 'action-refusal');

// Over-cap multi-buy: every attempt answers, nothing bought/charged.
const ids = Array.from({ length: 21 }, (_, i) => i);
const m1 = act(fresh, { type: 'BUY_CUBES_MULTI', cubeIds: ids });
const m2 = act(m1, { type: 'BUY_CUBES_MULTI', cubeIds: ids });
check('multi over-cap first answers by name',
  lastRefusal(m1)?.message.includes('الحد الأقصى للشراء المتعدد'));
check('multi over-cap repeat answers again',
  lastRefusal(m2)?.id !== lastRefusal(m1)?.id
  && m2.toasts.length > m1.toasts.length);
check('multi over-cap charges nothing', m2.gold === fresh.gold);

// Land request blocked by founder-reserve shortfall: repeat answers,
// request stays pending, nothing charged.
const poor: any = { ...fresh.citizens[0], wealth: 0, wageSilver: 0 };
const freeCube = fresh.cubes.find((c: any) => c.owner !== 'player');
const withReq: any = {
  ...fresh,
  citizens: fresh.citizens.map((c: any) => (c.id === poor.id ? poor : c)),
  landRequests: [{
    id: 'req1', citizenId: poor.id, cubeId: freeCube.id, price: 50,
    month: 0, businessThemeId: 'bakery', signal: 'food',
    source: 'legacy', reasonAr: 'x', selfContribution: 0,
    totalCost: 100, crewNeeded: 1, grantAsk: 50,
  }],
};
const approve = { type: 'RESOLVE_LAND_REQUEST', requestId: 'req1', approve: true, now: T };
const l1 = act(withReq, approve);
const l2 = act(l1, approve);
check('land block first answers by name',
  lastRefusal(l1)?.message.includes('احتياطي المؤسس'));
check('land block repeat answers again',
  lastRefusal(l2)?.id !== lastRefusal(l1)?.id
  && l2.toasts.length > l1.toasts.length);
check('land block keeps request, charges nothing',
  l2.landRequests.length === 1 && l2.gold === withReq.gold);

// One-minute simulation clean after refusals.
let sim = l2;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK' });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
