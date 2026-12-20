// V3.1571 — the world newsletter named yesterday's largest market
// sale as a raw silver count («أكبر صفقة 250 فضة», and the legacy
// gold field converts x100 so «300 فضة» for 3 gold), hiding the
// gold part on the player's face in the bourse panel.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import { buildNewsletterLines } from '../src/net/worldNewsletter';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1571, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31571-newsletter-largest-sale-silver-name-test.ts'"));

function saleLine(stats: Record<string, unknown>): string {
  const lines = buildNewsletterLines({
    yesterdayMarketStats: {
      day: 1, totalVolume: 40, currencyVersion: 2,
      largestSaleSellerNameAr: 'مملكة النور', updatedAt: 1,
      ...stats,
    } as never,
  });
  return lines.find((l) => l.includes('أكبر')) ?? '';
}

// Silver field above one gold: names gold and silver.
{
  const line = saleLine({ largestSaleAmountSilver: 250, largestSaleAmount: 0 });
  ok('largest sale line present', !!line, line);
  ok('largest sale names gold and silver',
    line.includes(`صفقة ${formatSilverAr(250)} لمملكة`), line);
  ok('largest sale not raw silver', !line.includes('250 فضة'), line);
  ok('largest sale lines under 12 words',
    line.split('\n').every((seg) =>
      seg.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12),
    line);
}

// Legacy gold field converts x100: 3 gold names «3 ذهب», not 300 silver.
{
  const line = saleLine({ largestSaleAmount: 3 });
  ok('legacy largest sale names gold',
    line.includes(`صفقة ${formatSilverAr(300)} لمملكة`), line);
  ok('legacy largest sale not raw silver', !line.includes('300 فضة'), line);
}

// Under one gold: silver naming unchanged.
{
  const line = saleLine({ largestSaleAmountSilver: 40, largestSaleAmount: 0 });
  ok('under-gold sale keeps silver naming',
    line.includes(`صفقة ${formatSilverAr(40)} لمملكة`), line);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31571 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
