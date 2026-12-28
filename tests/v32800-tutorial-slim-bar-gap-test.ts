// V3.2800 — v32287 pinned the old five-control card row
// (mt-2 flex-wrap gap-2, فهمت، التالي/⋯/إعادة المرحلة).
// Slim-bar law: one bar, gap-2, وديني هناك/فهمت + ✕ skip,
// every control min-h-11, skip 44x44 with aria-label.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2800',
  Number(GAME_VERSION.replace('V3.', '')) >= 2800, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32800-tutorial-slim-bar-gap-test.ts'"));
const ov = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('slim bar gap-2', ov.includes('tutorial-in pointer-events-auto absolute flex items-center gap-2'));
ok('guide button 44px', ov.includes('وديني هناك') && ov.includes('min-h-11 shrink-0 whitespace-nowrap'));
ok('skip 44x44 labelled', ov.includes('min-h-11 w-11 shrink-0') && ov.includes("aria-label={replay ? 'إغلاق' : 'تخطي'}"));
const t = readFileSync('tests/v32287-tutorial-button-gap-test.ts', 'utf8');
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
