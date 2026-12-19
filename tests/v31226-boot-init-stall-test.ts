// V3.1226 — boot init stall (ChatGPT audit 2026-12-19): the 30s
// mark covered only the App/initializeGame import; the phased init
// after it was awaited with no watchdog, so a hang there stranded
// the waking screen with no failure state and no recovery. Phases
// are local work: progress resets the stall clock, and only a full
// stall window with no phase fails entry into the existing honest
// failed screen + bounded auto-retry. The save is never touched.
import { readFileSync } from 'node:fs';
import { awaitBootInit } from '../src/components/bootMilestone';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// A hung init (no phase ever) rejects into the recovery path.
let stalled = false;
try {
  await awaitBootInit(() => new Promise(() => {}), 20, () => { stalled = true; });
  ok('hung init rejects', false);
} catch { ok('hung init rejects', true); }
ok('stall reported', stalled);

// Slow-but-progressing init never false-fires: each phase resets.
let slowStall = false;
const slow = await awaitBootInit(async (progress) => {
  await sleep(15); progress('save-read');
  await sleep(15); progress('save');
  return 'ready';
}, 25, () => { slowStall = true; });
ok('progressing init resolves', slow === 'ready');
ok('progressing init no stall', !slowStall);

// A real init rejection still rejects (unchanged path).
let rejected = false;
try { await awaitBootInit(async () => { throw new Error('save'); }, 50); }
catch { rejected = true; }
ok('rejected init still rejects', rejected);

// main.tsx routes phased init through the stall watchdog.
const main = readFileSync(new URL('../src/main.tsx', import.meta.url), 'utf8');
ok('main uses init stall watchdog', /awaitBootInit\(/.test(main));
ok('no bare phased init await', !/await initializeGamePhased\(/.test(main));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1226, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31226 ok ${pass}/${pass}`);
if (fail) process.exit(1);
