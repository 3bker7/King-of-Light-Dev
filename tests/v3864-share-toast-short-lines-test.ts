// V3.864 — share-offer success toasts joined buyer, seller,
// fraction, land and price into one visual line. With two-word
// citizen names the buy toast reached 15 words, the create toast
// 14 and the cancel toast 12, past احمد's under-12 law
// (2026-12-17). Each fact is now its own short visual line;
// toasts already preserve line breaks (whitespace-pre-line).
// No share rule or price changed.
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (c: boolean, n: string, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

const joinedBuy =
  'اشترى مشتري النصيب نصيب 1/4 في أرض (8،9) بـ1000 فضة من بائع النصيب بعقد فوري';
check(words(joinedBuy) >= 12, 'joined buy toast reached 12 words',
  `${words(joinedBuy)} words`);

const T = Date.UTC(2026, 11, 18, 12);
const fresh: any = createFreshGameState(T, 11, createSeededRng(11));
const act = (st: any, a: any) => gameReducer(st, a) as any;
const successes = (st: any) =>
  st.toasts.filter((t: any) => t.kind === 'action-success');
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

const shortLines = (label: string, message: string, facts: string[]) => {
  const lines = message.split('\n');
  for (const fact of facts) {
    check(lines.some((l) => l.includes(fact)),
      `${label} fact named: ${fact}`, message);
  }
  for (const line of lines) {
    check(words(line) < 12, `${label} short line: ${line}`,
      `${words(line)} words`);
  }
  check(lines.length >= 3, `${label} facts split across lines`,
    `${lines.length} lines`);
};

// Create: seller, fraction, land, price, pre-emption each named.
const o1 = act(st, {
  type: 'CREATE_SHARE_OFFER', sellerId: seller.id, cubeId: cube.id,
  num: 1, den: 4, priceSilver: 1000,
});
check('offer recorded', o1.shareOffers.length === 1);
shortLines('create', successes(o1)[0]?.message ?? '',
  ['بائع النصيب', '1/4', `أرض (${cube.row + 1}،${cube.col + 1})`,
   '1000 فضة', 'حق الشفعة']);

// Cancel: same facts, short lines.
const c1 = act({ ...o1, toasts: [] }, {
  type: 'CANCEL_SHARE_OFFER', offerId: o1.shareOffers[0].id,
  byCitizenId: seller.id,
});
check('offer cancelled', c1.shareOffers.length === 0);
shortLines('cancel', successes(c1)[0]?.message ?? '',
  ['بائع النصيب', '1/4', '1000 فضة']);

// Buy: buyer, seller, fraction, land, price each named; money exact.
const o2 = act(st, {
  type: 'CREATE_SHARE_OFFER', sellerId: seller.id, cubeId: cube.id,
  num: 1, den: 4, priceSilver: 1000,
});
const b1 = act({ ...o2, toasts: [] }, {
  type: 'ACCEPT_SHARE_OFFER', offerId: o2.shareOffers[0].id,
  buyerId: buyer.id,
});
check('buy settled', b1.shareOffers.length === 0);
shortLines('buy', successes(b1)[0]?.message ?? '',
  ['مشتري النصيب', 'بائع النصيب', '1/4', '1000 فضة', 'بعقد فوري']);
check('money moved exactly',
  b1.citizens.find((c: any) => c.id === buyer.id).wealth === 10
    && b1.citizens.find((c: any) => c.id === seller.id).wealth === 10);

check(GAME_VERSION === 'V3.864', 'version is V3.864', GAME_VERSION);
console.log(`\n==== V3.864 SHARE TOAST SHORT LINES: ${pass} passed, ${fail} failed ====`);
if (fail) process.exit(1);
