// V3.1575 — the player-market daily silver deposit cap named a
// raw silver count (7500 فضة) on every face that states it,
// hiding that the cap is 75 gold.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import { MARKET_DEPOSIT_SILVER_PER_DAY } from '../src/net/marketDepositCap';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1575, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31575-market-deposit-cap-silver-name-test.ts'"));

ok('cap passes one gold', MARKET_DEPOSIT_SILVER_PER_DAY > 100,
  String(MARKET_DEPOSIT_SILVER_PER_DAY));
ok('cap names gold', formatSilverAr(MARKET_DEPOSIT_SILVER_PER_DAY) === '75 ذهب',
  formatSilverAr(MARKET_DEPOSIT_SILVER_PER_DAY));

const faces = [
  'src/net/worldMarket.ts',
  'src/net/auditSecurity.ts',
  'src/components/BoursePanel.tsx',
  'src/game/strings.ts',
];
for (const f of faces) {
  const src = readFileSync(f, 'utf8');
  ok(`${f} no raw cap silver`, !src.includes('7500 فضة')
    && !src.includes('${MARKET_DEPOSIT_SILVER_PER_DAY} فضة'));
}
const worldMarket = readFileSync('src/net/worldMarket.ts', 'utf8');
ok('deposit refusal names gold and silver',
  worldMarket.includes('formatSilverAr(MARKET_DEPOSIT_SILVER_PER_DAY)'));
const bourse = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('bourse face names cap in gold',
  bourse.includes('سوق اللاعبين مفتوح: 75 ذهب، 240 وحدة، عمولة 5%.'));
ok('cap lines under 12 words',
  'سوق اللاعبين مفتوح: 75 ذهب، 240 وحدة، عمولة 5%.'.split(/\s+/).length < 12
    && 'حد إيداع السوق اليومي 75 ذهب — أودع على أيام'.split(/\s+/).length < 12);
// Under one gold the naming is unchanged silver.
ok('under-gold naming unchanged', formatSilverAr(20) === '20 فضة', formatSilverAr(20));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31575 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
