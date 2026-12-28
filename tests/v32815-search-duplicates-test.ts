// V3.2815 — repeated context rows (same cube / bridge segment)
// produced duplicate search rows with the same identity key;
// the player saw the same place twice. Dedupe by result key.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { searchEverything, searchResultKey } from '../src/game/globalSearch';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2815',
  Number(GAME_VERSION.replace('V3.', '')) >= 2815, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32815-search-duplicates-test.ts'"));
const cube = { id: 7, row: 2, col: 3, owner: 'player', themeId: 'bakery', secondThemeId: null };
const dup = searchEverything('مخبز', 20, { cubes: [cube, { ...cube }, { ...cube }] });
const keys = dup.map(searchResultKey);
ok('no duplicate result keys', new Set(keys).size === keys.length, keys.join(','));
ok('existing bakery appears once',
  dup.filter((r) => r.kind === 'existingBuilding').length === 1,
  JSON.stringify(dup));
const lands = searchEverything('أرض', 20, { cubes: [cube, { ...cube }] });
ok('same land appears once',
  lands.filter((r) => r.kind === 'land').length === 1, JSON.stringify(lands));
const bridges = searchEverything('كوبري', 20, {
  cubes: [cube],
  bridges: [
    { row: 2, col: 3, kind: 'wooden', id: 1, dir: 'E' },
    { row: 2, col: 3, kind: 'wooden', id: 1, dir: 'E' },
  ] as never,
});
ok('same bridge segment appears once',
  bridges.filter((r) => r.kind === 'bridgeSegment').length === 1,
  JSON.stringify(bridges));
const distinct = searchEverything('مخبز', 20, {
  cubes: [cube, { ...cube, id: 8, col: 4 }],
});
ok('two real bakeries both appear',
  distinct.filter((r) => r.kind === 'existingBuilding').length === 2,
  JSON.stringify(distinct));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
