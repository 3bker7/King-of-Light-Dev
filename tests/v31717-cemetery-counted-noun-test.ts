// V3.1717 — cemetery header counts printed one fixed counted
// form for every plot/grave/queued/visit count («3 قطعة»,
// «3 قبر», «3 بانتظار قبر» with no noun, «3 زيارة», «زاره
// أهله 3 مرة»), while the counted noun 3-10 takes the plural,
// 2 the dual and 11-99 the accusative singular. Now via
// countedNounAr («3 قطع», «3 قبور», «3 متوفون بانتظار قبر»,
// «3 زيارات», «3 مرات»). Display only.
import { readFileSync } from 'node:fs';
import {
  deceasedCountAr, gravesCountAr, plotsCountAr, timesCountAr,
  visitsCountAr,
} from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1717, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31717-cemetery-counted-noun-test.ts'"));

// Behavioural: every counted branch for the cemetery nouns.
ok('plots 1/2/3/11',
  plotsCountAr(1) === '1 قطعة' && plotsCountAr(2) === '2 قطعتان'
  && plotsCountAr(3) === '3 قطع' && plotsCountAr(11) === '11 قطعة');
ok('graves 1/2/3/11',
  gravesCountAr(1) === '1 قبر' && gravesCountAr(2) === '2 قبران'
  && gravesCountAr(3) === '3 قبور' && gravesCountAr(11) === '11 قبرًا');
ok('queued deceased 1/2/3/11',
  deceasedCountAr(1) === '1 متوفى' && deceasedCountAr(2) === '2 متوفيان'
  && deceasedCountAr(3) === '3 متوفون' && deceasedCountAr(11) === '11 متوفى');
ok('visits 1/2/3/11',
  visitsCountAr(1) === '1 زيارة' && visitsCountAr(2) === '2 زيارتان'
  && visitsCountAr(3) === '3 زيارات' && visitsCountAr(11) === '11 زيارة');
ok('grave visits times 2/3/11',
  timesCountAr(2) === '2 مرتان' && timesCountAr(3) === '3 مرات'
  && timesCountAr(11) === '11 مرة');

// Source scan: no raw fixed forms left on the cemetery face.
const overlay = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('header uses counted helpers',
  overlay.includes('plotsCountAr(cemeteryStats.plots)')
  && overlay.includes('deceasedCountAr(cemeteryStats.queued)')
  && overlay.includes('visitsCountAr(cemeteryStats.totalVisits)')
  && overlay.includes('timesCountAr(grave.visits)'));
ok('no raw plot form', !overlay.includes('{cemeteryStats.plots} قطعة'));
ok('no raw grave form', !overlay.includes('{cemeteryStats.capacity} قبر'));
ok('no raw queued form', !overlay.includes('${cemeteryStats.queued} بانتظار قبر'));
ok('no raw visit form', !overlay.includes('${cemeteryStats.totalVisits} زيارة'));
ok('no raw times form', !overlay.includes('${grave.visits} مرة'));
const inheritance = readFileSync('src/game/inheritance.ts', 'utf8');
ok('fax and grave line use counted helpers',
  inheritance.includes('deceasedCountAr(unburied)')
  && inheritance.includes('timesCountAr(grave.visits)'));
ok('no raw deceased/times forms in inheritance',
  !inheritance.includes('${unburied} متوفى')
  && !inheritance.includes('${grave.visits} مرة'));

let state = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
