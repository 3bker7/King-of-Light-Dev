// V3.1963 — neighbour-trade per-good lines printed the moved
// quantity bare before the resource name («2 سمك», «11 ماء»),
// while the rebuilt totals in the same face name their units
// («صدّرنا 3 وحدات», V3.1749) and sibling stock lines use
// unitsCountAr from the countedNounAr family (V3.1689).
// Display only; no trade quantity, price or frozen-economy
// number moves.
import { readFileSync } from 'node:fs';
import { BASE_BUY_PRICES, createEmptyWarehouse } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  createWorldDemandState, runWorldDemandMonth,
} from '../src/game/worldDemand';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1963, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31963-neighbour-trade-good-units-counted-noun-test.ts'"));

const warehouse = createEmptyWarehouse();
warehouse.crops = 900; warehouse.fish = 800; warehouse.wood = 500;
warehouse.stone = 500; warehouse.water = 900; warehouse.cotton = 500;
warehouse.oil = 500;
const res = runWorldDemandMonth({
  demand: createWorldDemandState(), warehouse,
  prices: { ...BASE_BUY_PRICES },
  population: 50, month: 1, treasurySilver: 0, minimumWageGold: 12,
});
const lines = res.demand.lastTradeAr.split('\n');
const goodLines = lines.filter((l) => /^\d+ /.test(l));
ok('real trade happened for the probe',
  res.exportUnits > 0 && goodLines.length > 0,
  `${res.exportUnits} ${res.demand.lastTradeAr}`);
ok('every per-good line names its units',
  goodLines.every((l) => /^\d+ (وحدة|وحدتان|وحدات) /.test(l)),
  goodLines.join(' | '));
ok('no bare quantity before a resource name',
  !goodLines.some((l) => /^\d+ \S+$/.test(l) || /^\d+ (سمك|ماء|محاصيل|خشب|حجر|قطن|زيت)$/.test(l)),
  goodLines.join(' | '));
ok('trade lines under 12 words',
  lines.every((l) => l.split(/\s+/).filter(Boolean).length < 12),
  res.demand.lastTradeAr);

const src = readFileSync('src/game/worldDemand.ts', 'utf8');
ok('source counts both moved quantities',
  (src.match(/unitsCountAr\(movedHere\)/g) ?? []).length === 2
  && !src.includes('${movedHere} ${RESOURCE_AR'));

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31963 OK ${pass}/${pass}` : `v31963 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
