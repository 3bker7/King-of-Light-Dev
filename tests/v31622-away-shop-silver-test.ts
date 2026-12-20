// V3.1622 — shop earnings while away settle in silver, but the
// entry scene floored them to whole gold (0.995 gold of shop
// profit vanished, 12.995 read «12 ذهب») and the away report row
// printed the raw decimal with no currency at all. Both faces now
// name gold and silver exactly; forged/NaN/negative read zero.
// Display only; no frozen-economy number changes.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { deriveEntryScene } from '../src/game/entryScreen';
import { formatGoldAmountAr } from '../src/game/silver';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1622, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31622-away-shop-silver-test.ts'"));

const state: any = createFreshGameState(1_700_000_000_000, 4242);
const report = (goldEarnedByShops: number): any => ({
  daysElapsed: 3, births: 0, marriages: 0, populationDelta: 0,
  goldEarnedByShops,
});
const awayGold = (v: number) =>
  deriveEntryScene(state, report(v), true).away?.goldEarnedByShops;

ok('half silver kept', awayGold(12.995) === 12.995, String(awayGold(12.995)));
ok('silver only kept', awayGold(0.995) === 0.995, String(awayGold(0.995)));
ok('nan reads zero', awayGold(NaN) === 0, String(awayGold(NaN)));
ok('negative reads zero', awayGold(-5) === 0, String(awayGold(-5)));

const line = STRINGS.entry.awayGold(12.995);
ok('entry line names gold and silver',
  line === 'متاجر شعبك ربحت 12 ذهب و99.5 فضة', line);
ok('entry line silver only',
  STRINGS.entry.awayGold(0.995) === 'متاجر شعبك ربحت 99.5 فضة',
  STRINGS.entry.awayGold(0.995));
ok('entry line under 12 words', words(line) < 12, line);

const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('away row names currency',
  away.includes('formatGoldAmountAr(report.goldEarnedByShops)') &&
  !away.includes('+{report.goldEarnedByShops}'));
ok('away row value exact',
  `+${formatGoldAmountAr(12.995)}` === '+12 ذهب و99.5 فضة');

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31622 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
