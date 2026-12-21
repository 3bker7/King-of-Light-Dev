// V3.1919 — embassy request line printed bare counts
// («وارد مستني موافقتك 2 ، ومرسل منك مستني المضيف 3 ،
// ومقاعدك المستعملة 2 من 4 (فاضي 2 )» and price floor
// «بين 100 و100000 ذهب») while sibling embassy faces name
// the counted noun (embassiesCountAr, V3.1787). Name
// requests/seats via the V3.1689 counted-noun family and
// gold on both price bounds. Display only; no embassy cap,
// price or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { embassyRequestFeePrivilegeView } from '../src/net/worldEmbassies';
import type { EmbassyAgreement } from '../src/net/worldTypes';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1919, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31919-embassy-request-bare-count-test.ts'"));

const ag = (id: string, hostUid: string, guestUid: string,
  status: EmbassyAgreement['status']): EmbassyAgreement => ({
  id, hostUid, guestUid, status,
  priceAgreed: 300, feeArrearsMonths: 0, createdMonth: 1,
  priceSettled: true, dissolveEffectiveMonth: null, rejectedMonth: null,
  hostNameAr: 'المضيفة', guestNameAr: 'الضيفة',
});
// 2 incoming pending + 3 outgoing pending; slots used = 5? cap 4,
// so use 2 incoming + 1 outgoing + ... keep slots <= cap for sense:
// 2 incoming, 3 outgoing would exceed; face still prints counts.
// Use 2 incoming + 2 outgoing: slots 4/4, free 0.
const face = embassyRequestFeePrivilegeView({
  agreements: [
    ag('i1', 'me', 'a1', 'pending'), ag('i2', 'me', 'a2', 'pending'),
    ag('o1', 'b1', 'me', 'pending'), ag('o2', 'b2', 'me', 'pending'),
  ],
  myUid: 'me', worldInflationIndex: 120, pendingPaymentGold: 0,
  embassyPlotAgreementIds: [],
}).linesAr[0];
ok('incoming requests counted', face.includes('وارد مستني موافقتك 2 طلبان'), face);
ok('outgoing requests counted', face.includes('ومرسل منك مستني المضيف 2 طلبان'), face);
ok('slots used counted', face.includes('ومقاعدك المستعملة 4 مقاعد من 4 مقاعد'), face);
ok('slots free counted', face.includes('(فاضي 0 مقعد)'), face);
ok('price floor gold named', face.includes('بين 100 ذهب و100000 ذهب'), face);
ok('no bare incoming', !/موافقتك \d+ ،/.test(face), face);

// Singular/plural forms: 1 incoming, 3 outgoing.
const face2 = embassyRequestFeePrivilegeView({
  agreements: [
    ag('i1', 'me', 'a1', 'pending'),
    ag('o1', 'b1', 'me', 'pending'), ag('o2', 'b2', 'me', 'pending'),
    ag('o3', 'b3', 'me', 'pending'),
  ],
  myUid: 'me', worldInflationIndex: 120, pendingPaymentGold: 0,
  embassyPlotAgreementIds: [],
}).linesAr[0];
ok('one request singular', face2.includes('موافقتك 1 طلب'), face2);
ok('three requests plural', face2.includes('المضيف 3 طلبات'), face2);

for (const f of [face, face2]) {
  for (const line of f.split('\n'))
    ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);
}

const src = readFileSync('src/net/worldEmbassies.ts', 'utf8');
for (const needle of [
  'موافقتك ${incomingPending}',
  'المضيف ${outgoingPending}',
  'المستعملة ${slotsUsed}',
  '(فاضي ${slotsFree}',
  'بين ${EMBASSY_MIN_PRICE} و${',
]) {
  ok(`no bare template ${needle}`, !src.includes(needle));
}
ok('requests counted via helper', src.includes('requestsCountAr(incomingPending)'));
ok('seats counted via helper', src.includes('seatsCountAr(slotsUsed)'));

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(fail === 0 ? `v31919 OK ${pass}/${pass}` : `v31919 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
