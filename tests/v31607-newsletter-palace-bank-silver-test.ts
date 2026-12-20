// V3.1607 — the world newsletter floored the world-palace treasury
// and the People's Bank net worth to whole gold: the palace doc
// carries exact silver (deposit fees land in silver, dual-written
// gold mirror floors it away) and bank net worth includes
// peoplesBank.silver / 100, so 12 gold + 34 silver read «12 ذهب»
// and a silver-only treasury read «0 ذهب» on the player's face.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';
import { buildNewsletterLines } from '../src/net/worldNewsletter';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1607, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31607-newsletter-palace-bank-silver-test.ts'"));

const shortLines = (line: string) =>
  line.split('\n').every((seg) =>
    seg.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12);

// Palace treasury keeps its silver fraction.
{
  const lines = buildNewsletterLines({ worldPalaceGold: 12.34 });
  const line = lines.find((l) => l.includes('خزينة قصر العالم')) ?? '';
  ok('palace line present', !!line, JSON.stringify(lines));
  ok('palace names gold and silver',
    line.includes(formatGoldAmountAr(12.34)), line);
  ok('palace not floored to whole gold', !line.includes('12 ذهب.'), line);
  ok('palace line under 12 words', shortLines(line), line);
}

// Silver-only palace treasury is not zero gold.
{
  const lines = buildNewsletterLines({ worldPalaceGold: 0.4 });
  const line = lines.find((l) => l.includes('خزينة قصر العالم')) ?? '';
  ok('silver-only palace names silver',
    line.includes(formatGoldAmountAr(0.4)), line);
  ok('silver-only palace not zero gold', !line.includes('0 ذهب'), line);
}

// People's Bank net worth keeps its silver fraction.
{
  const lines = buildNewsletterLines({
    peoplesBankNetWorth: 56.78,
    kingdoms: [{
      uid: 'k1', nameAr: 'مملكة النور', updatedAt: 1, goldBand: 'rich',
    }] as never,
  });
  const line = lines.find((l) => l.includes('بنك الشعب')) ?? '';
  ok('bank line present', !!line, JSON.stringify(lines));
  ok('bank names gold and silver',
    line.includes(formatGoldAmountAr(56.78)), line);
  ok('bank not floored to whole gold', !line.includes('56 ذهب،'), line);
  ok('bank line under 12 words', shortLines(line), line);
}

// The fetch path reads the palace exact silver, not the gold mirror.
{
  const src = readFileSync('src/net/worldNewsletter.ts', 'utf8');
  ok('palace read via palaceSilver', src.includes('palaceSilver('), '');
  ok('palace gold mirror not read alone', !src.includes('palaceRawGold'), '');
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31607 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
