// V3.1867 — BuildingInfoCard full-cost materials printed a bare
// multiplier («الخشب ×2») while the same card's production inputs
// (V3.1802) and MaterialRequirementsCard (V3.1845) name units.
// Display only.
import { readFileSync } from 'node:fs';
import { getBuildingInfo } from '../src/game/buildingInfo';
import { unitsCountAr } from '../src/game/countNounAr';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { THEMES } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1867, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31867-building-info-material-units-count-test.ts'"));

// Real definitions carry material amounts 1, 2 and 3.
const amounts = new Set<number>();
for (const themeId of Object.keys(THEMES) as (keyof typeof THEMES)[]) {
  const info = getBuildingInfo(themeId as never);
  for (const amount of Object.values(info?.materialCosts ?? {})) {
    if ((amount ?? 0) > 0) amounts.add(amount as number);
  }
}
ok('real material amount 2 exists', amounts.has(2), [...amounts].join(','));
ok('real material amount 3 exists', amounts.has(3), [...amounts].join(','));
ok('one unit named', unitsCountAr(1) === '1 وحدة', unitsCountAr(1));
ok('two units dual named', unitsCountAr(2) === '2 وحدتان', unitsCountAr(2));
ok('three units few named', unitsCountAr(3) === '3 وحدات', unitsCountAr(3));
ok('eleven units many named', unitsCountAr(11) === '11 وحدة', unitsCountAr(11));
ok('material line under 12 words',
  words(`50 ذهب أساس + ${unitsCountAr(3)} خشب، ${unitsCountAr(2)} حجر`) < 12);

const src = readFileSync('src/components/BuildingInfoCard.tsx', 'utf8');
ok('source names material units',
  src.includes('`${unitsCountAr(amount)} ${resourceName(res as ResourceKey)}`'));
ok('no bare material multiplier', !src.includes('×${amount}'));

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
