// V3.1552 — absence arrears settle in exact silver (half-silver
// steps), and the away summary names them gold-and-silver through
// formatSilverAr, but the AwayReport warning named the raw silver
// count: arrears up 250.5 silver read «250.5 فضة» instead of
// «2 ذهب و50.5 فضة», hiding the gold part from the player.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { formatSilverAr } from '../src/game/silver';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1552, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31552-away-arrears-silver-name-test.ts'"));

const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('away arrears named gold and silver',
  away.includes('formatSilverAr(report.absence.arrearsDeltaSilver)'));
ok('away arrears not raw silver count',
  !away.includes('${report.absence.arrearsDeltaSilver} فضة'));

ok('mixed arrears named by gold and half silver',
  formatSilverAr(250.5) === '2 ذهب و50.5 فضة', formatSilverAr(250.5));
ok('half silver alone named by its half',
  formatSilverAr(0.5) === '0.5 فضة', formatSilverAr(0.5));
ok('whole silver unchanged',
  formatSilverAr(46) === '46 فضة', formatSilverAr(46));

const line = `متأخرات رواتب مجمعة زادت وانت غايب: ${formatSilverAr(250.5)}`;
ok('line under 12 words', line.split(/\s+/).filter(Boolean).length < 12, line);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31552 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
