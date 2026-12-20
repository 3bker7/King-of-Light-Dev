// V3.1591 — the bourse «الأجر الحقيقي» gauge named the real
// median wage as decimal gold («12.3 ذهب») although realWageGold
// is rounded to a tenth of a gold, hiding its silver part, and
// the nominal wage beside it carried no currency at all. Both
// now name gold/silver through formatGoldAmountAr.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { checkGrammar } from '../src/game/grammarGate';
import { formatGoldAmountAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1591, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31591-real-wage-silver-name-test.ts'"));

ok('tenth-gold names silver part',
  formatGoldAmountAr(12.3) === '12 ذهب و30 فضة', formatGoldAmountAr(12.3));
ok('half-gold nominal names silver part',
  formatGoldAmountAr(12.5) === '12 ذهب و50 فضة', formatGoldAmountAr(12.5));
ok('whole gold stays gold',
  formatGoldAmountAr(12) === '12 ذهب', formatGoldAmountAr(12));

const panel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('real wage not decimal gold',
  !panel.includes('${gauges.realWageGold} ذهب'));
ok('real wage names gold/silver',
  panel.includes('formatGoldAmountAr(gauges.realWageGold)'));
ok('nominal wage names its currency',
  panel.includes('formatGoldAmountAr(gauges.nominalMedianWage'));

const line = `الأجر الحقيقي: ${formatGoldAmountAr(12.3)} (نفسه ${formatGoldAmountAr(12.5)})`;
ok('grammar gate passes', checkGrammar(line).pass, line);
ok('line under 12 words',
  line.split(/\s+/).filter(Boolean).length < 12, line);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31591 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
