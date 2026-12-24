// V3.2710 — Instinct V3.2709 cold: each texture downloaded twice
// full. #1 st3718 dur4193, #2 st7720 (cap 4000ms expiry): the
// cache-busted retry started while the original was still in
// flight and finished 193ms later. +307645 transfer bytes.
// Fix: a cap timeout is not death — no retry while the attempt
// is in flight; final failure declares at 2x cap (same bound as
// the old retry path). Error (proven dead) still retries once.
import assert from 'node:assert/strict';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const { preloadTextureUnit } = await import('../src/components/bootMilestone');

// Slow-but-alive: loads just past the cap -> exactly one download.
let slowInstances = 0;
class SlowOkImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor() { slowInstances++; }
  set src(_v: string) { setTimeout(() => this.onload?.(), 50); }
}
let slowLate: boolean | null = null;
const slowFirst = await preloadTextureUnit(
  '/textures/terrain-patterns.jpg', SlowOkImage as never, 30,
  (okv) => { slowLate = okv; },
);
ok(slowFirst === false, 'slow texture first answers not-done at cap');
await sleep(120);
ok(slowInstances === 1, `no duplicate download while in flight, got ${slowInstances}`);
ok(slowLate === true, 'late genuine load upgrades the unit');

// Hung forever: one download, final failure by 2x cap, bounded.
let hangInstances = 0;
class HangImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor() { hangInstances++; }
  set src(_v: string) { /* hangs */ }
}
let hangLate: boolean | null = null;
const hangFirst = await preloadTextureUnit(
  '/textures/ground-atlas.jpg', HangImage as never, 30,
  (okv) => { hangLate = okv; },
);
ok(hangFirst === false, 'hung texture first answers not-done');
await sleep(160);
ok(hangInstances === 1, `hung texture not re-downloaded, got ${hangInstances}`);
ok(hangLate === false, 'hung texture final failure declared');

// Error (proven dead): cache-busted retry still rescues.
let errInstances = 0;
const errSrcs: string[] = [];
class ErrThenOkImage {
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private mine = ++errInstances;
  set src(v: string) {
    errSrcs.push(v);
    if (this.mine === 1) setTimeout(() => this.onerror?.(), 5);
    else setTimeout(() => this.onload?.(), 5);
  }
}
let errLate: boolean | null = null;
const errFirst = await preloadTextureUnit(
  '/textures/water-flow.jpg', ErrThenOkImage as never, 1000,
  (okv) => { errLate = okv; },
);
ok(errFirst === false, 'erroring texture answers not-done');
await sleep(80);
ok(errInstances === 2, `error retry starts, got ${errInstances}`);
ok(errSrcs[1] !== errSrcs[0], 'error retry is cache-busted');
ok(errLate === true, 'error retry genuine load upgrades');

console.log(`v32710-texture-retry-no-duplicate ${checks}/${checks}`);
