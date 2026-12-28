// V3.2828 — tutorial glow neighbours healed: exact version
// pins -> integer floors; picker body extraction follows the
// current function order (fraction ranking stands).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2828',
  Number(GAME_VERSION.replace('V3.', '')) >= 2828, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32828-tutorial-glow-neighbours-healed-test.ts'"));
const files = [
  'tests/v32073-tutorial-glow-sliver-test.ts',
  'tests/v32074-tutorial-glow-clip-test.ts',
  'tests/v32075-tutorial-glow-best-twin-test.ts',
  'tests/v32076-tutorial-glow-scroll-clip-test.ts',
  'tests/v32077-tutorial-glow-occlusion-test.ts',
];
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  ok(`${f} no exact version pin`, !/GAME_VERSION\s*===/.test(s));
}
const tut = readFileSync('src/game/tutorial.ts', 'utf8');
const at = tut.indexOf('export function glowBounds');
const body = tut.slice(at, tut.indexOf('export function pickTypedGlowTarget'));
ok('picker ranks by visible fraction',
  body.includes('fraction') && body.includes('glowBounds'));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
