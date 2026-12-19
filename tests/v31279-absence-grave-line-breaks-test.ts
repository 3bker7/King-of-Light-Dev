// V3.1279 — v3939/v3961 each failed 1. Grave line: stale class
// pin (font raised to text-xs), break preserved in display.
// Absence summary: real defect — summary lines carry explicit
// \n breaks but AwayReport dropped whitespace-pre-line, so the
// breaks were swallowed and lines ran together.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1279, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('this guard is in the curated run-tests list',
  runTests.includes("'tests/v31279-absence-grave-line-breaks-test.ts'"));

const away = readFileSync('src/components/AwayReport.tsx', 'utf8');
ok('absence summary lines preserve breaks',
  away.includes('className="text-xs tabular-nums-latin whitespace-pre-line">{line}'));
const palace = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
ok('grave line display preserves breaks at readable size',
  palace.includes('className="text-xs font-bold text-[#5E5142] tabular-nums-latin whitespace-pre-line"'));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 game ticks run without crash', sim.clock.totalGameSeconds > 0);

console.log(`${fail} FAIL (${pass} pass)`);
process.exit(fail ? 1 : 0);
