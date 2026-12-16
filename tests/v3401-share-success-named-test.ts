// V3.401 — share-offer successes name the deal and never merge.
// Proven by execution before the fix: a second identical share offer
// raised shareOffers 1 -> 2 and a second identical cancellation
// lowered it 1 -> 0, but each generic success merged into the
// standing identical toast (count stayed 1) — the action read as
// silence. Successes now name seller/buyer, fraction, land and price
// and carry kind 'action-success'. No share rule or price changed.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean, extra = '') => {
  if (cond) { pass++; console.log('ok -', name); }
  else { fail++; console.log('FAIL -', name, extra); }
};

check('version stamp V3.401', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const T = Date.UTC(2026, 11, 16, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const successes = (st: any) => st.toasts.filter((t: any) => t.kind === 'action-success');
const citizens = fresh.citizens.slice(0, 2).map((c: any, i: number) => ({
  ...c,
  name: i ? 'بائع النصيب' : 'مشتري النصيب',
  birthMonth: fresh.totalMonths - 360,
  wealth: i ? 0 : 20,
  wageSilver: 0,
}));
const buyer = citizens[0];
const seller = citizens[1];
const cube = fresh.cubes.find((c: any) => c.themeId === 'shop') ?? fresh.cubes[20];
const st: any = {
  ...fresh,
  toasts: [],
  citizens,
  citizenWealth: 20,
  assetShares: [{
    cubeId: cube.id,
    originCitizenId: 999,
    managerId: seller.id,
    shares: [
      { citizenId: buyer.id, num: 1, den: 2 },
      { citizenId: seller.id, num: 1, den: 2 },
    ],
    palaceNum: 0,
    palaceDen: 1,
    createdMonth: 0,
  }],
  shareOffers: [],
};
const create = (s: any) => act(s, {
  type: 'CREATE_SHARE_OFFER',
  sellerId: seller.id,
  cubeId: cube.id,
  num: 1,
  den: 4,
  priceSilver: 1000,
});

// Two identical offers: both recorded, both answer by name.
const o1 = create(st);
const t1 = successes(o1)[0];
check('offer success names seller, fraction, land and price',
  o1.shareOffers.length === 1 && !!t1
    && t1.message.includes('بائع النصيب')
    && t1.message.includes('1/4')
    && t1.message.includes(`أرض (${cube.row + 1}،${cube.col + 1})`)
    && t1.message.includes('1000 فضة'),
  JSON.stringify(o1.toasts));
const o2 = create({ ...o1, toasts: [t1] });
check('second identical offer answers again, not merged',
  o2.shareOffers.length === 2 && successes(o2).length === 2,
  JSON.stringify(o2.toasts));

// Two identical cancellations: both apply, both answer by name.
const c1 = act({ ...o2, toasts: [] }, {
  type: 'CANCEL_SHARE_OFFER', offerId: o2.shareOffers[0].id, byCitizenId: seller.id,
});
const ct1 = successes(c1)[0];
check('cancel success names the cancelled offer',
  c1.shareOffers.length === 1 && !!ct1 && ct1.message.includes('أُلغي عرض بائع النصيب'),
  JSON.stringify(c1.toasts));
const c2 = act({ ...c1, toasts: [ct1] }, {
  type: 'CANCEL_SHARE_OFFER', offerId: c1.shareOffers[0].id, byCitizenId: seller.id,
});
check('second identical cancel answers again, not merged',
  c2.shareOffers.length === 0 && successes(c2).length === 2,
  JSON.stringify(c2.toasts));

// Buying both offers settles exactly; each success names the deal,
// and the second declares sole ownership restored to the buyer.
const b1 = act({ ...o2, toasts: [] }, {
  type: 'ACCEPT_SHARE_OFFER', offerId: o2.shareOffers[0].id, buyerId: buyer.id,
});
const bt1 = successes(b1)[0];
check('buy success names buyer, seller, fraction and price',
  b1.shareOffers.length === 1 && !!bt1
    && bt1.message.includes('اشترى مشتري النصيب')
    && bt1.message.includes('من بائع النصيب')
    && bt1.message.includes('1/4')
    && bt1.message.includes('1000 فضة'),
  JSON.stringify(b1.toasts));
const b2 = act({ ...b1, toasts: [bt1] }, {
  type: 'ACCEPT_SHARE_OFFER', offerId: b1.shareOffers[0].id, buyerId: buyer.id,
});
check('second buy answers again and names sole ownership',
  b2.shareOffers.length === 0 && b2.assetShares.length === 0
    && successes(b2).length === 2
    && successes(b2)[1].message.includes('ملكًا كاملًا لمشتري النصيب'),
  JSON.stringify(b2.toasts));
check('spot prices moved exactly, nothing invented',
  b2.citizens.find((c: any) => c.id === buyer.id).wealth === 0
    && b2.citizens.find((c: any) => c.id === seller.id).wealth === 20);

// One-minute simulation clean after the share actions.
let sim = b2;
for (let i = 0; i < 60; i++) sim = act(sim, { type: 'TICK', now: T + i * 1000 });
check('one-minute simulation clean',
  Number.isFinite(sim.gold) && sim.citizens.length > 0);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
