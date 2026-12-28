// V3.2791 — search everyday synonyms round 2: تعليم/صحة/أمن/
// ترفيه/دفن/رواتب/ضرائب returned zero though the places
// exist (school/clinic/police office/theater/cafe/restaurant/
// cemetery/bank). Aliases only widen the haystack; press
// opens the same place as the exact name, existing first.
import { readFileSync } from 'node:fs';
import { searchEverything } from '../src/game/globalSearch';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2791',
  Number(GAME_VERSION.replace('V3.', '')) >= 2791, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32791-search-everyday-synonyms-2-test.ts'"));

const has = (q: string, label: string) =>
  searchEverything(q, 12).some((r) => r.labelAr.includes(label));
ok('تعليم finds مدرسة', has('تعليم', 'مدرسة'));
ok('صحة finds عيادة', has('صحة', 'عيادة'));
ok('أمن finds الشرطة', has('أمن', 'الشرطة'));
ok('ترفيه finds مسرح', has('ترفيه', 'مسرح'));
ok('ترفيه finds مقهى', has('ترفيه', 'مقهى'));
ok('دفن finds مقبرة', has('دفن', 'مقبرة'));
ok('رواتب finds البنك', has('رواتب', 'البنك'));
ok('ضرائب finds البنك', has('ضرائب', 'البنك'));

// Existing building by synonym comes first, press to place.
const ctx = { cubes: [{ id: 7, row: 2, col: 3, owner: 'player',
  themeId: 'school', secondThemeId: null }] };
const first = searchEverything('تعليم', 12, ctx)[0] as any;
ok('existing school by تعليم first',
  first?.kind === 'existingBuilding' && first?.cubeId === 7,
  JSON.stringify(first));

// 60 searches stable, no duplicates by identity label.
for (let i = 0; i < 60; i++) searchEverything('تعليم', 12, ctx);
ok('60 searches stable', has('تعليم', 'مدرسة'));

const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100,
  `gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
