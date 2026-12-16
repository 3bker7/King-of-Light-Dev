// V3.399 — bank successes name amount/plot, never merge.
// Proven by execution before the fix: buying back a bank plot paid
// 144 gold and changed owner, but its generic success toast merged
// into the standing identical toast — the redemption read as
// silence. Loan/repay/istisna successes were likewise generic.
// Now every bank success names its amount (and plot for buyback),
// kind action-success. No economy number changed.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import { isEligibleCollateralCube } from '../src/game/bank';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.399', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const act = (st: any, a: any) => gameReducer(st, a) as any;
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));

// Buyback names plot + exact price, never merges.
let st: any = { ...fresh, toasts: [], gold: 100000 };
const ids = st.cubes.slice(0, 2).map((c: any) => c.id);
st.cubes = st.cubes.map((c: any) => ids.includes(c.id) ? { ...c, owner: 'bank' } : c);
const b1 = act(st, { type: 'BUYBACK_CUBE', cubeId: ids[0] });
const s1 = b1.toasts.find((t: any) => t.kind === 'action-success');
check('buyback success names plot and price',
  !!s1 && s1.message.includes(`(${st.cubes[ids[0]].row + 1}،${st.cubes[ids[0]].col + 1})`)
    && s1.message.includes(`${st.gold - b1.gold} ذهب`),
  JSON.stringify(b1.toasts.map((t: any) => t.message)));
const b2 = act({ ...b1, toasts: [s1] }, { type: 'BUYBACK_CUBE', cubeId: ids[1] });
check('second buyback answers by its own plot',
  b2.toasts.some((t: any) => t.kind === 'action-success'
    && t.message.includes(`(${st.cubes[ids[1]].row + 1}،${st.cubes[ids[1]].col + 1})`)),
  JSON.stringify(b2.toasts.map((t: any) => t.message)));

// Loan success names principal + term; repay names amount.
const palaceId = fresh.cubes.find((c: any) => c.themeId === 'palace')?.id ?? null;
const owned = fresh.cubes
  .filter((c: any) => isEligibleCollateralCube(fresh.cubes, c, palaceId))
  .map((c: any) => c.id);
const loan = act({ ...fresh, toasts: [] },
  { type: 'TAKE_LOAN', principal: 100, termMonths: 6, collateralCubeIds: owned });
const ls = loan.toasts.find((t: any) => t.kind === 'action-success');
check('loan success names principal and term',
  loan.bankLoans.length > fresh.bankLoans.length
    && !!ls && ls.message.includes('100 ذهب') && ls.message.includes('6 أشهر'),
  JSON.stringify(loan.toasts.map((t: any) => t.message)));
const repaid = act({ ...loan, gold: loan.gold + 10000, toasts: [] }, { type: 'REPAY_LOAN_FULL' });
check('repay success names amount',
  repaid.toasts.some((t: any) => t.kind === 'action-success'
    && /السداد الكامل للقرض الحسن \(\d+ ذهب\)/.test(t.message)),
  JSON.stringify(repaid.toasts.map((t: any) => t.message)));

// Istisna activate + repay successes are action-success, repay names amount.
const actIst = act({ ...fresh, toasts: [] }, { type: 'ACTIVATE_ISTISNA' });
check('istisna activation is action-success',
  actIst.toasts.some((t: any) => t.kind === 'action-success' && t.message.includes('استصناع')),
  JSON.stringify(actIst.toasts.map((t: any) => t.message)));
const istState: any = {
  ...fresh, toasts: [], gold: 100000,
  constructionIstisna: {
    ...fresh.constructionIstisna, status: 'active', repayable: 300, paidSoFar: 100,
  },
};
const istRepaid = act(istState, { type: 'REPAY_ISTISNA_FULL' });
check('istisna repay success names amount',
  istRepaid.toasts.some((t: any) => t.kind === 'action-success'
    && t.message.includes('(200 ذهب)')),
  JSON.stringify(istRepaid.toasts.map((t: any) => t.message)));

// One-minute simulation clean.
let sim = b2;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK' });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
