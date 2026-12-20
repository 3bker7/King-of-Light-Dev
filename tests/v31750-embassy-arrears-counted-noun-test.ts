// V3.1750 — embassy fee-arrears faces printed a fixed counted
// noun for every count: «متأخرات الرسوم: 2 شهر» on the card and
// «عليها متأخرات رسوم 3 شهر» in the status, while 2 takes the
// dual and 3-10 the plural. Now via monthsCountAr (V3.1689
// family). Display only; arrears thresholds unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { embassyAllianceView } from '../src/net/worldEmbassies';
import type { EmbassyAgreement } from '../src/net/worldTypes';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1750, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31750-embassy-arrears-counted-noun-test.ts'"));

const ag = (feeArrearsMonths: number): EmbassyAgreement => ({
  id: 'host-guest', hostUid: 'host', guestUid: 'guest',
  status: 'active', priceAgreed: 300, feeArrearsMonths,
  createdMonth: 1, priceSettled: false, dissolveEffectiveMonth: null,
  rejectedMonth: null, hostNameAr: 'المضيفة', guestNameAr: 'الضيفة',
});
const view = embassyAllianceView([ag(1)], 120);
ok('arrears one singular',
  view.statusAr(ag(1)).includes('عليها متأخرات رسوم 1 شهر.'),
  view.statusAr(ag(1)));
ok('arrears two dual',
  view.statusAr(ag(2)).includes('عليها متأخرات رسوم 2 شهران.'),
  view.statusAr(ag(2)));
ok('arrears three plural',
  view.statusAr(ag(3)).includes('عليها متأخرات رسوم 3 أشهر.'),
  view.statusAr(ag(3)));
ok('status lines under 12 words',
  view.statusAr(ag(2)).split('\n').every((l) => words(l) < 12),
  view.statusAr(ag(2)));

const overlay = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
ok('card arrears counted',
  !overlay.includes('{ag.feeArrearsMonths} شهر')
  && overlay.includes('monthsCountAr(ag.feeArrearsMonths)'));
const net = readFileSync('src/net/worldEmbassies.ts', 'utf8');
ok('status arrears counted',
  !net.includes('${Math.floor(agreement.feeArrearsMonths)} شهر')
  && net.includes('monthsCountAr(Math.floor(agreement.feeArrearsMonths))'));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(game.gold) && game.population > 0,
  `gold=${game.gold} pop=${game.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
