// V3.1186 — FPS must read truly even when the game is very slow.
// Owner: "fps مش بيقرا صح". A frame slower than the old 250ms gap
// reset the evidence window every frame, so under ~4fps no sample
// ever published and the display kept a stale number.
import { createFpsSampler } from '../src/game/fpsSampler';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };

function drive(gapsMs: number[], windowMs = 500) {
  const samples: { fps: number; frameTimeP95Ms: number }[] = [];
  let cb: ((t: number) => void) | null = null;
  const sampler = createFpsSampler({
    windowMs,
    now: () => 0,
    requestFrame: (fn) => { cb = fn; return 1; },
    cancelFrame: () => {},
    onSample: (s) => samples.push(s),
  });
  sampler.start();
  let t = 0;
  for (const gap of gapsMs) { t += gap; const fn = cb; cb = null; fn?.(t); }
  sampler.stop();
  return { samples, latest: sampler.latestFps };
}

// ~2.2fps (Instinct live): 450ms frames must publish a true ~2.
const slow = drive(Array(12).fill(450));
ok('slow frames publish a sample', slow.samples.length >= 2, `samples=${slow.samples.length}`);
ok('slow fps reads about 2', slow.latest !== null && slow.latest >= 1 && slow.latest <= 3, `latest=${slow.latest}`);
ok('slow frame time kept', slow.samples.some((s) => s.frameTimeP95Ms >= 400));

// Normal 60fps still reads about 60.
const fast = drive(Array(70).fill(16.7));
ok('fast fps reads about 60', fast.latest !== null && fast.latest >= 55 && fast.latest <= 65, `latest=${fast.latest}`);

// A hidden-tab pause of seconds is not a 1fps scene: no bogus sample.
const paused = drive([16.7, 16.7, 16.7, 6000, 16.7, 16.7]);
ok('hidden pause publishes no bogus fps', paused.samples.every((s) => s.fps >= 10), JSON.stringify(paused.samples));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1186, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31186 ok ${pass}/${pass}`);
if (fail) process.exit(1);
