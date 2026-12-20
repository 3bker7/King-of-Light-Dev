// V3.1686 — bourse card counts and entity gold printed bare
// («المخزون: 40», «تداول اليوم: شراء 4 · بيع 2», «مسجل 1234.5 ·
// متاح 100») with no unit or currency named, while neighbouring
// lines name «وحدة» and gold/silver. Name every unit. Display only.
import { readFileSync } from 'node:fs';
import { STRINGS } from '../src/game/strings';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1686, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31686-bourse-count-money-units-test.ts'"));

const volume = STRINGS.bourse.volumeLine(4, 2);
ok('volume names unit', volume === 'تداول اليوم: شراء 4 وحدات · بيع 2 وحدتين', volume);
ok('volume under 12 words', words(volume) < 12, volume);

const panel = readFileSync('src/components/BoursePanel.tsx', 'utf8');
ok('stock names unit', /\{stock\} وحدة/.test(panel));
ok('entity recorded names gold/silver',
  panel.includes('مسجل {formatGoldAmountAr(e.recorded)}'));
ok('entity available names gold/silver',
  panel.includes('متاح {formatGoldAmountAr(e.available)}'));
ok('no bare entity amounts',
  !panel.includes('مسجل {e.recorded}') && !panel.includes('متاح {e.available}'));

// 60 ticks stay sound.
let t = createFreshGameState(1767225600000, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31686 OK ${pass}/${pass}` : `v31686 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
