// V3.1953 — the Inspector production line printed the output amount
// bare before the resource name («ينتج 2 سمك في كل دورة»), while
// the building-info sibling names its units («هذا ينتج سمك: 2
// وحدتان») through the countedNounAr family (V3.1689) and
// unitsObjectCountAr was already imported in strings.ts. The line
// now names units in the object form after the verb. Display only;
// no output amount or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { unitsObjectCountAr } from '../src/game/countNounAr';
import { createSeededRng } from '../src/game/rng';
import { STRINGS } from '../src/game/strings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1953, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31953-inspector-output-units-counted-noun-test.ts'"));

ok('one unit singular',
  STRINGS.inspector.outputPerCycle(1, 'سمك') === 'ينتج 1 وحدة سمك في كل دورة',
  STRINGS.inspector.outputPerCycle(1, 'سمك'));
ok('two units object dual',
  STRINGS.inspector.outputPerCycle(2, 'سمك') === 'ينتج 2 وحدتين سمك في كل دورة',
  STRINGS.inspector.outputPerCycle(2, 'سمك'));
ok('three units plural',
  STRINGS.inspector.outputPerCycle(3, 'قمح') === 'ينتج 3 وحدات قمح في كل دورة',
  STRINGS.inspector.outputPerCycle(3, 'قمح'));
ok('eleven units accusative',
  STRINGS.inspector.outputPerCycle(11, 'قمح') === 'ينتج 11 وحدة قمح في كل دورة',
  STRINGS.inspector.outputPerCycle(11, 'قمح'));
ok('helper agrees', unitsObjectCountAr(2) === '2 وحدتين', unitsObjectCountAr(2));

const src = readFileSync('src/game/strings.ts', 'utf8');
ok('no bare output amount left',
  !src.includes('`ينتج ${amount} ${resourceName} في كل دورة`'));
ok('output line names units',
  src.includes('`ينتج ${unitsObjectCountAr(amount)} ${resourceName} في كل دورة`'));
ok('output line under 12 words',
  STRINGS.inspector.outputPerCycle(2, 'سمك')
    .split(/\s+/).filter(Boolean).length < 12);

// 60 ticks stay sound.
let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31953 OK ${pass}/${pass}` : `v31953 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
