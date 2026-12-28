// V3.2813 — root App render had no error boundary; a render
// throw left a blank green screen with no return path.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2813',
  Number(GAME_VERSION.replace('V3.', '')) >= 2813, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32813-root-error-boundary-test.ts'"));
const main = readFileSync('src/main.tsx', 'utf8');
ok('root boundary class exists', main.includes('class RootErrorBoundary'));
ok('App wrapped in boundary',
  main.includes('<RootErrorBoundary><App bootInit={bootInit} /></RootErrorBoundary>'));
ok('plain Arabic face under 12 words',
  main.includes('حصل عطل في العرض، مملكتك محفوظة'));
ok('reload button 44px', main.includes('min-h-11') && main.includes('حدّث الصفحة'));
ok('reload actually reloads', main.includes('window.location.reload()'));
ok('no save deletion in boundary', !main.includes('removeItem(\'noor:save'));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
