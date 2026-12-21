// V3.1985 — the liquidation unsold-goods cause printed each
// quantity bare before the good's name («5 القمح», «2 وجبة»),
// while counted quantity faces name their units through
// countedNounAr (V3.1689). Now each line names its units
// («5 وحدات القمح», «2 وحدتان وجبة»). Display only; no sale,
// rescue or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { liquidationUnsoldCauseAr } from '../src/game/insolvency';
import { sanitizeMarketStoryOnHydrate } from '../src/game/marketStory';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1985, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31985-liquidation-unsold-units-test.ts'"));

const cause = liquidationUnsoldCauseAr([
  { resource: 'wheat', amount: 5 },
  { resource: 'meal', amount: 2 },
  { resource: 'flour', amount: 1 },
  { resource: 'clothes', amount: 11 },
  { resource: 'mystery_good' as never, amount: 3 },
]) ?? '';
const lines = cause.split('\n');
ok('five wheat named with units',
  lines.some((l) => l.trim() === '5 وحدات القمح'), cause);
ok('two meals dual units',
  lines.some((l) => l.trim() === '2 وحدتان وجبة'), cause);
ok('one flour singular unit',
  lines.some((l) => l.trim() === '1 وحدة الدقيق'), cause);
ok('eleven clothes accusative unit',
  lines.some((l) => l.trim() === '11 وحدة الملابس'), cause);
ok('unknown good units, raw key hidden',
  cause.includes('3 وحدات سلعة غير معروفة')
  && !cause.includes('mystery_good'), cause);
ok('no bare quantity lines',
  !lines.some((l) => /^\d+ (القمح|وجبة|الدقيق|الملابس)$/.test(l.trim())),
  cause);
ok('lines each under 12 words',
  lines.every((l) => l.split(/\s+/).filter(Boolean).length < 12), cause);
ok('empty stays silent', liquidationUnsoldCauseAr([]) === null);

// Old saves rebuild with units too: joined raw-key form and the
// multi-line bare form saved since V3.826.
const hydrated = sanitizeMarketStoryOnHydrate([{
  day: 10, month: 1, kind: 'liquidated', cubeId: 3, ownerId: 2,
  textAr: 'صُفّي عمل فلان',
  causes: [
    'بضاعة لم تُبع وبقيت للإنقاذ: 5 wheat، 2 meal',
    'بضاعة لم تُبع وبقيت للإنقاذ:\n5 القمح\n2 وجبة',
  ],
}]);
const rebuilt = hydrated[0]?.causes ?? [];
ok('old joined cause rebuilds with units',
  rebuilt[0]?.includes('5 وحدات القمح')
  && rebuilt[0]?.includes('2 وحدتان وجبة'), rebuilt.join(' | '));
ok('old bare-lines cause rebuilds with units',
  rebuilt[1]?.includes('5 وحدات القمح')
  && rebuilt[1]?.includes('2 وحدتان وجبة'), rebuilt.join(' | '));

const src = readFileSync('src/game/insolvency.ts', 'utf8');
ok('source uses counted helper', src.includes('unitsCountAr(u.amount)'));
ok('no bare amount in source',
  !src.includes('`${u.amount} ${names[u.resource]'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31985 OK ${pass}/${pass}` : `v31985 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
