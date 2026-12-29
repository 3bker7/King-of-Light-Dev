// V3.2927 — absence chain fixture grants adjacent bought land.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2927',
  Number(GAME_VERSION.replace('V3.', '')) >= 2927, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32927-absence-fixture-current-law-test.ts'"));
const s = createFreshGameState();
const empty = s.cubes.filter(
  (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null);
ok('founding empty plots fewer than chain needs (fixture must grant land)',
  empty.length < 4, `empty=${empty.length}`);
const legacy = readFileSync('tests/absence-v393-test.ts', 'utf8');
ok('legacy fixture grants adjacent block', legacy.includes('bought land'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
