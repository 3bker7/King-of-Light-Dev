// V3.1922 — embassy privilege/dissolve lines printed bare
// counts («نشطة عندك كمضيف 2 وكضيف 3 ، وموقوفة 1 ومنحلّة 11 .»
// and «طلبات حلّ مجدولة 3») while sibling embassy faces name
// the counted noun (embassiesCountAr, V3.1787; requests line
// V3.1919). Name embassies/requests via the V3.1689
// counted-noun family. Display only; no embassy cap, fee or
// frozen-economy number changed.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1922, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31922-embassy-privilege-bare-count-test.ts'"));

const ag = (id: string, hostUid: string, guestUid: string,
  status: EmbassyAgreement['status'],
  dissolveEffectiveMonth: number | null = null): EmbassyAgreement => ({
  id, hostUid, guestUid, status,
  priceAgreed: 300, feeArrearsMonths: 0, createdMonth: 1,
  priceSettled: true, dissolveEffectiveMonth, rejectedMonth: null,
  hostNameAr: 'المضيفة', guestNameAr: 'الضيفة',
});
// 2 active as host, 3 active as guest, 1 suspended,
// 11 dissolved, 3 dissolve-scheduled (on active ones).
const agreements: EmbassyAgreement[] = [
  ag('h1', 'me', 'a1', 'active', 5), ag('h2', 'me', 'a2', 'active', 5),
  ag('g1', 'b1', 'me', 'active', 5), ag('g2', 'b2', 'me', 'active'),
  ag('g3', 'b3', 'me', 'active'),
  ag('s1', 'me', 'a3', 'suspended'),
  ...Array.from({ length: 11 }, (_, i) =>
    ag(`d${i}`, 'me', `x${i}`, 'dissolved')),
];
const view = embassyRequestFeePrivilegeView({
  agreements, myUid: 'me', worldInflationIndex: 120,
  pendingPaymentGold: 0, embassyPlotAgreementIds: [],
});
const privilege = view.linesAr[3];
const dissolve = view.linesAr[4];
ok('active host counted', privilege.includes('كمضيف 2 سفارتان'), privilege);
ok('active guest counted', privilege.includes('وكضيف 3 سفارات'), privilege);
ok('suspended counted', privilege.includes('وموقوفة 1 سفارة'), privilege);
ok('dissolved counted', privilege.includes('ومنحلّة 11 سفارة'), privilege);
ok('no bare privilege count', !/كمضيف \d+ وكضيف/.test(privilege), privilege);
ok('dissolve scheduled counted',
  dissolve.includes('طلبات حلّ مجدولة 3 طلبات'), dissolve);
ok('no bare dissolve count', !/مجدولة \d+،/.test(dissolve), dissolve);
ok('counts unchanged', view.activeAsHost === 2 && view.activeAsGuest === 3
  && view.suspendedCount === 1 && view.dissolvedCount === 11
  && view.dissolveScheduledCount === 3,
  `${view.activeAsHost}/${view.activeAsGuest}/${view.suspendedCount}/`
  + `${view.dissolvedCount}/${view.dissolveScheduledCount}`);

for (const f of [privilege, dissolve]) {
  for (const line of f.split('\n'))
    ok('line under 12 words', words(line) < 12, `${words(line)} ${line}`);
}

const src = readFileSync('src/net/worldEmbassies.ts', 'utf8');
for (const needle of [
  'كمضيف ${activeAsHost}',
  'وكضيف ${activeAsGuest}',
  'وموقوفة ${suspended.length}',
  'ومنحلّة ${dissolvedCount}',
  'مجدولة ${dissolveScheduledCount}',
]) {
  ok(`no bare template ${needle}`, !src.includes(needle));
}
ok('privilege counted via helper',
  src.includes('embassiesCountAr(activeAsHost)'));
ok('dissolve counted via helper',
  src.includes('requestsCountAr(dissolveScheduledCount)'));

let s = createFreshGameState(Date.UTC(2026, 11, 21, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(fail === 0 ? `v31922 OK ${pass}/${pass}` : `v31922 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
