// V3.2493 — place ring sole writer (per-frame
// tracker); locate no longer races a stale mark,
// absent/off-screen mark clears ring.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean) => {
  c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };
const read = (p: string) => readFileSync(p, 'utf8');
const overlay = read('src/components/TutorialOverlay.tsx');
ok('version at least V3.2493', Number(GAME_VERSION.replace('V3.', '')) >= 2493);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32493-place-ring-owner-test.ts'));
ok('locate never writes place ring',
  overlay.includes("if (beat?.target.kind !== 'place') setRing(ringRect)"));
ok('no direct stale getMarkRect call',
  !overlay.includes('getMarkRect?.()'));
ok('absent mark clears ring',
  overlay.includes('prev === null ? prev : null'));
ok('off-screen mark clears ring',
  overlay.includes('pt.x > window.innerWidth'));
let s = createFreshGameState();
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', seconds: 1 } as never);
ok('sim60 finite', Number.isFinite(s.gold));
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
