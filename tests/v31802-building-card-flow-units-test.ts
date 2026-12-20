// V3.1802 — building info card production flow printed raw amounts
// with no unit: «يدخل: 2 القمح», «يخرج: 2 الخبز». Now via
// unitsCountAr from the countedNounAr family (V3.1689), matching the
// building-info difference lines fixed in V3.1798. Display only.
import { readFileSync } from 'node:fs';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { unitsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1802, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31802-building-card-flow-units-test.ts'"));

ok('one unit singular', unitsCountAr(1) === '1 وحدة', unitsCountAr(1));
ok('two units dual', unitsCountAr(2) === '2 وحدتان', unitsCountAr(2));
ok('three units plural', unitsCountAr(3) === '3 وحدات', unitsCountAr(3));
ok('eleven units singular', unitsCountAr(11) === '11 وحدة', unitsCountAr(11));

const mill = getBuildingInfo('mill');
ok('mill flow amounts real',
  mill?.inputs[0]?.amount === 2 && mill?.output?.amount === 2,
  JSON.stringify(mill && { inputs: mill.inputs, output: mill.output }));
const bakery = getBuildingInfo('bakery');
ok('bakery flow amounts real',
  bakery?.inputs.every((i) => i.amount === 1)
  && bakery?.output?.amount === 2,
  JSON.stringify(bakery && { inputs: bakery.inputs, output: bakery.output }));

const src = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
ok('card inputs named units',
  src.includes('unitsCountAr(i.amount)')
  && !src.includes('`${i.amount} ${resourceName(i.resource)}`'));
ok('card output named units',
  src.includes('unitsCountAr(info.output.amount)')
  && !src.includes('يخرج: {info.output.amount}'));
ok('card imports units helper',
  /import \{[^}]*unitsCountAr[^}]*\} from '\.\.\/game\/countNounAr'/.test(src));

for (const line of [
  'يدخل: 2 وحدتان القمح',
  'يخرج: 2 وحدتان الخبز كل 60 ثانية',
  'يدخل: 1 وحدة الدقيق + 1 وحدة المياه',
]) {
  ok('line under 12 words', words(line) < 12, line);
}

let state = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  state = gameReducer(state, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(state.gold) && state.population > 0,
  `gold=${state.gold} pop=${state.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
