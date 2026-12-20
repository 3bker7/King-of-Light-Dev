// V3.1486 — the away report glued citizen spending and the
// collected business tax into one line; with a fractional tax
// («12 ذهب و34 فضة») the glued line reached 13 words on the
// player's face, against احمد's law that full details never
// reach 12 words. Each fact now stands on its own short line;
// no new numbers, no logic change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { formatGoldAmountAr } from '../src/game/silver';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1486, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31486-away-spend-tax-lines-test.ts'"));

// The glued line really reaches 12+ words with a fractional tax.
const glued = `أثناء غيابك: المواطنون أنفقوا 40 ذهب، وضريبة المشاريع المحصّلة ${formatGoldAmountAr(12.34)}`;
ok('glued line reaches 12 words', words(glued) >= 12,
  `${words(glued)}: ${glued}`);
// Each split line stays under 12 words.
ok('spend line under 12 words',
  words('أثناء غيابك: المواطنون أنفقوا 40 ذهب') < 12);
ok('tax line under 12 words',
  words(`وضريبة المشاريع المحصّلة ${formatGoldAmountAr(12.34)}`) < 12);

// The away report must render the two facts as separate lines.
const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
const site = away.match(
  /المواطنون أنفقوا \{report\.citizenSpentTotal \?\? 0\} ذهب([\s\S]{0,300}?)formatGoldAmountAr\(report\.businessTaxTotal/);
ok('spend/tax render site found', !!site);
ok('spend and tax on separate lines',
  !!site && /className="block"/.test(site[1]), site?.[1] ?? 'none');

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim && Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim?.gold} pop=${sim?.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
