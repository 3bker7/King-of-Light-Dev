// V3.2801 — slim bar dropped the ⋯ options button, leaving
// restart-chapter and skip-all unreachable (showMore never
// set true, optionsVisible always false) against tutorial
// law skip/restart available. Restore ⋯ in the bar revealing
// the pair, aria-expanded bound to showMore, confirm-first.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2801',
  Number(GAME_VERSION.replace('V3.', '')) >= 2801, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32801-tutorial-options-reachable-test.ts'"));
const ov = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const at = ov.indexOf('aria-label="خيارات التعليم"');
const door = at >= 0 ? ov.slice(Math.max(0, at - 200), at + 400) : '';
ok('options button reachable once', at >= 0 &&
  ov.indexOf('aria-label="خيارات التعليم"', at + 1) === -1 &&
  door.includes('setShowMore(!showMore)'), door);
ok('aria-expanded bound to showMore', door.includes('aria-expanded={showMore}'));
ok('options touch 44x44', door.includes('min-h-11') && door.includes('w-11'));
ok('restart and skip-all revealed by showMore',
  ov.includes('onClick={restart}') && ov.includes('onClick={skipAll}') &&
  ov.indexOf('onClick={restart}') < ov.indexOf('onClick={skipAll}'));
ok('confirm-first labels present',
  ov.includes('متأكد؟ إعادة') && ov.includes('متأكد؟ تخطي الكل'));
const t = readFileSync('tests/v32140-tutorial-options-expanded-test.ts', 'utf8');
ok('neighbour no exact old version pin', !/GAME_VERSION === 'V3\./.test(t));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
