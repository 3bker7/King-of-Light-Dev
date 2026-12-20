// V3.1596 — upkeep faces still named fractional gold bare
// («صيانة الشهر القادم 1.5 ذهب», «دُفع 0.5 من 1.5») hiding silver,
// while advisor upcoming-upkeep lines name gold/silver since V3.1592.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { crownUpkeepDue } from '../src/game/classes';
import { formatGoldAmountAr } from '../src/game/silver';
import { checkGrammar } from '../src/game/grammarGate';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1596, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31596-upkeep-name-test.ts'"));

// Upkeep really settles in fractional gold (half gold per built place
// in month two), so a bare decimal face hides real silver.
const base: any = createFreshGameState(1_700_000_000_000, 4242);
const cubes = base.cubes.map((c: any, i: number) =>
  i < 3 ? { ...c, owner: 'player', themeId: 'house' } : c);
const due = crownUpkeepDue(cubes, base.population, 2);
ok('upkeep fractional in month two', due % 1 !== 0, String(due));
ok('formatter names gold/silver',
  formatGoldAmountAr(1.5) === '1 ذهب و50 فضة', formatGoldAmountAr(1.5));

const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok('palace upkeep uses formatter',
  inspector.includes('{formatGoldAmountAr(upkeep)}'));
ok('palace upkeep not raw decimal gold',
  !inspector.includes('{upkeep} ذهب'));

const advisor = readFileSync('src/game/advisor.ts', 'utf8');
ok('last-month upkeep paid uses formatter',
  advisor.includes('دُفع ${formatGoldAmountAr(stats.upkeepPaid)}'));
ok('last-month upkeep due uses formatter',
  advisor.includes('من ${formatGoldAmountAr(stats.upkeepDue)}'));
ok('last-month upkeep not bare amounts',
  !advisor.includes('دُفع ${stats.upkeepPaid} من ${stats.upkeepDue}'));

const houses = readFileSync('src/components/HousePanels.tsx', 'utf8');
ok('shop ledger upkeep uses formatter',
  houses.includes('صيانة {formatGoldAmountAr(l.upkeep)}'));
ok('shop ledger upkeep not bare amount',
  !houses.includes('صيانة {l.upkeep}'));
ok('shop ledger net uses formatter',
  houses.includes('صافي الربح {formatGoldAmountAr(l.net)}'));
ok('shop ledger net not raw decimal gold',
  !houses.includes('صافي الربح {l.net} ذهب'));

const line = `صيانة الشهر الماضي ناقصة:\nدُفع ${formatGoldAmountAr(0.5)} من ${formatGoldAmountAr(1.5)}.`;
ok('advisor line names gold/silver',
  line.includes('50 فضة') && line.includes('1 ذهب و50 فضة'), line);
ok('advisor line not decimal gold', !/\d+\.\d+\s*ذهب/.test(line), line);
for (const part of line.split('\n')) {
  ok('advisor line under 12 words',
    part.split(/\s+/).filter(Boolean).length < 12, part);
}
ok('advisor line grammar gate passes', checkGrammar(line).pass, line);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60-tick simulation sound', !!sim && Number.isFinite(sim.gold));

console.log(`\n==== V31596 RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail ? 1 : 0);
