// V3.1269 — v3302-alliance-embassy-honesty pre-existing failure
// (4/22 on V3.1267 and V3.1268) diagnosed: STALE TEST, not a
// misleading face. Three assertions pinned phrases that the current
// face still says word for word, but split across display line
// wraps («من غير\nنقل ملكيتها», «عقوبات\nأو طرد»,
// «مش بتثبت\nهدف», fee payer/destination and «مرة واحدة\nبس»), so
// raw substring checks broke on the newline alone. The fourth
// pinned the pre-shortening alliance-card wording with the
// technical word «موثوق» («لا سجل تحالف جماعي موثوق») that the
// player-face law removed; the current card honestly says
// «لا يُحسب: مفيش سجل تحالف جماعي مؤكد بعد.». The face itself
// separates bilateral embassies from the absent collective
// alliance, names active-only market privilege, and names fee
// payer, destination and arrears thresholds. v3302 now pins the
// same phrases by execution with whitespace flattened (same
// assertions, wrap-proof) and the current card wording. No
// alliance/embassy logic and no economy number changed.
import { readFileSync } from 'node:fs';
import {
  createOpenGoalsState, openGoalCards,
} from '../src/game/openGoals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  computeEmbassyFee, embassyAllianceView, getActiveAlliedUids,
} from '../src/net/worldEmbassies';
import { computeSaleSplit } from '../src/net/worldMarket';
import type { EmbassyAgreement } from '../src/net/worldTypes';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const flat = (s: string) => s.replace(/\s+/g, ' ');

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1269, GAME_VERSION);

const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31269-embassy-face-current-wording-test.ts'"));

const v3302 = readFileSync(
  'tests/v3302-alliance-embassy-honesty-test.ts', 'utf8');
ok('v3302 no longer pins the removed technical wording',
  !v3302.includes('لا سجل تحالف جماعي موثوق'));
ok('v3302 pins the current no-collective-record declaration',
  v3302.includes('مفيش سجل تحالف جماعي مؤكد بعد'));
ok('v3302 flattens display line wraps before pinning phrases',
  v3302.includes("replace(/\\s+/g, ' ')"));

// Face by execution: works / does-not-work / fee say it all.
const ag = (status: EmbassyAgreement['status']): EmbassyAgreement => ({
  id: `host-${status}`, hostUid: 'host', guestUid: 'guest', status,
  priceAgreed: 300, feeArrearsMonths: 0, createdMonth: 1,
  priceSettled: false, dissolveEffectiveMonth: null, rejectedMonth: null,
  hostNameAr: 'المضيفة', guestNameAr: 'الضيفة',
});
const agreements = [ag('pending'), ag('active'), ag('suspended'), ag('dissolved')];
const view = embassyAllianceView(agreements, 120);
const works = flat(view.worksAr);
ok('works: request, host consent, plot without ownership transfer',
  works.includes('طلب سفارة وموافقة أو رفض المضيف')
  && works.includes('من غير نقل ملكيتها'), works);
ok('works: active-only market privilege, 80%, palace zero',
  works.includes('السفارة النشطة بس')
  && works.includes('يدفع 80%')
  && works.includes('قصر الشعب ياخد صفر'), works);
const absent = flat(view.doesNotWorkAr);
ok('does-not-work: no collective political alliance or joint defence',
  absent.includes('تحالف جماعي سياسي')
  && absent.includes('دفاع مشترك')
  && absent.includes('نقل أرض')
  && absent.includes('تصويت وقرارات جماعية')
  && absent.includes('عقوبات أو طرد'), absent);
ok('does-not-work: no bourse discount, embassies do not prove goal',
  absent.includes('مفيش خصم سفارات في البورصة')
  && absent.includes('مش بتثبت هدف'), absent);
const fee = flat(view.feeAr);
ok('fee: guest pays 300 to the palace, not the host, once-only hosting',
  fee.includes('الضيف يدفع الرسم الشهري 300 ذهب لقصر الشعب، مش للمضيف')
  && fee.includes('مرة واحدة بس'), fee);
ok('fee: two months suspends, three dissolves',
  fee.includes('تأخير شهرين يوقف')
  && fee.includes('3 شهور يحلّ'), fee);
ok('no technical word on the embassy face',
  ![view.worksAr, view.doesNotWorkAr, view.feeAr]
    .some((s) => s.includes('موثوق')));

// Alliance goal card by execution: honest, not ready, no receipt.
const now = Date.UTC(2026, 11, 19, 12, 0, 0);
const goals = { ...createOpenGoalsState(), accountCreatedMs: now };
const card = openGoalCards(goals, 0, now, 0).find((c) => c.id === 'alliance');
ok('alliance card waits for a confirmed collective record',
  !!card && !card.ready && card.claimIds.length === 0
  && card.statusAr.includes('مفيش سجل تحالف جماعي مؤكد بعد'),
  card?.statusAr ?? 'no card');

// Logic unchanged: fee formula, allied set, market split.
ok('fee formula unchanged',
  computeEmbassyFee(120) === 300 && computeEmbassyFee(80) === 200);
ok('only active embassy counts as allied',
  getActiveAlliedUids(agreements, 'guest').size === 1
  && getActiveAlliedUids([ag('pending'), ag('suspended')], 'guest').size === 0);
const allied = computeSaleSplit(1000, true);
ok('allied market split unchanged',
  allied.buyerPaysSilver === 800 && allied.sellerGetsSilver === 800
  && allied.palaceGetsSilver === 0);

// 60-tick simulation from the fresh state: no crash, clock advances.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks run without crash', sim.clock.totalGameSeconds > 0,
  `total=${sim.clock.totalGameSeconds}`);

console.log(`\n==== V31269 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
