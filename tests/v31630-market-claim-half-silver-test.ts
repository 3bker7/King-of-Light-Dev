// V3.1630 — market claim notification floored silver: a real
// half-silver claim (0.5) read «0 فضة», 199.5 hid its half.
// Claim now keeps half-silver steps and names gold/silver.
import { readFileSync } from 'node:fs';
import { buildActionNotifications } from '../src/game/actionNotifications';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1630, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31630-market-claim-half-silver-test.ts'"));

const claim = (silver: number) => buildActionNotifications({
  faxes: [], embassyAgreements: [], pendingMarketClaimSilver: silver,
  pendingEmbassyPaymentGold: 0, myUid: 'me',
}).find((i) => i.id === 'claim:market');

const half = claim(0.5);
ok('half silver claim exists', !!half);
ok('half silver named', !!half && half.bodyAr.includes('0.5 فضة'), half?.bodyAr);
ok('half silver amount exact', half?.amountSilver === 0.5, String(half?.amountSilver));
const mixed = claim(199.5);
ok('gold and half named', !!mixed && mixed.bodyAr.includes('1 ذهب و99.5 فضة'), mixed?.bodyAr);
ok('mixed amount exact', mixed?.amountSilver === 199.5, String(mixed?.amountSilver));
ok('whole claim unchanged', claim(500)?.bodyAr.includes('5 ذهب') === true, claim(500)?.bodyAr);
ok('zero claim silent', claim(0) === undefined);
ok('negative claim silent', claim(-50) === undefined);
ok('NaN claim silent', claim(NaN) === undefined);
ok('body under 12 words', !!mixed && mixed.bodyAr.split(/\s+/).length < 12, mixed?.bodyAr);

let s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 4242);
for (let i = 0; i < 60; i++) s = gameReducer(s, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(s.gold) && s.population >= 0,
  `${s.gold}/${s.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
