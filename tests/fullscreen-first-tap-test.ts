// Fullscreen on first tap anywhere — gate suite (owner ruling 2026-12-06).
// Run: bun tests/fullscreen-first-tap-test.ts   (from the worktree root)
//
// Contract:
//  A. No fullscreen request before the first tap.
//  B. Exactly one request on the first pointer interaction.
//  C. No second request on subsequent taps.
//  D. After a manual exit (fullscreenchange to null), further taps do NOT
//     re-request — never fight the player.
//  E. A rejected requestFullscreen promise does not throw / unhandled-reject.
//  F. Missing API degrades silently (no throw, listener still one-shot).
//  G. Source scan pins the wiring in EntryExperience.tsx.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installFirstTapFullscreen } from '../src/components/firstTapFullscreen';

const here = dirname(fileURLToPath(import.meta.url));

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (cond) pass += 1;
  else fail += 1;
};

class FakeTarget {
  listeners = new Map<string, Set<(e?: unknown) => void>>();
  addEventListener(t: string, fn: (e?: unknown) => void) {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)!.add(fn);
  }
  removeEventListener(t: string, fn: (e?: unknown) => void) {
    this.listeners.get(t)?.delete(fn);
  }
  fire(t: string) {
    for (const fn of [...(this.listeners.get(t) ?? [])]) fn();
  }
  count(t: string) {
    return this.listeners.get(t)?.size ?? 0;
  }
}

const tick = () => new Promise((r) => setTimeout(r, 5));

// A–D: happy path + no-fight law
{
  const target = new FakeTarget();
  const doc = new FakeTarget();
  let calls = 0;
  let fullscreenEl: unknown = null;
  installFirstTapFullscreen({
    target: target as never,
    doc: doc as never,
    request: () => {
      calls += 1;
      fullscreenEl = {};
      return Promise.resolve();
    },
    isFullscreen: () => fullscreenEl !== null,
  });
  check('A: no request before first tap', calls === 0);
  target.fire('pointerdown');
  check('B: exactly one request on first pointerdown', calls === 1);
  target.fire('pointerdown');
  target.fire('click');
  target.fire('touchstart');
  check('C: no second request on subsequent taps', calls === 1);
  // Manual exit: browser fires fullscreenchange with element -> null.
  fullscreenEl = null;
  doc.fire('fullscreenchange');
  target.fire('pointerdown');
  target.fire('click');
  check('D: after manual exit, taps do NOT re-request', calls === 1);
  check(
    'D: listener removed itself (one-shot)',
    target.count('pointerdown') === 0 &&
      target.count('click') === 0 &&
      target.count('touchstart') === 0,
  );
}

// E: rejection is swallowed
{
  const target = new FakeTarget();
  let unhandled = false;
  const onUnhandled = () => {
    unhandled = true;
  };
  process.on('unhandledRejection', onUnhandled);
  let calls = 0;
  let threw = false;
  try {
    installFirstTapFullscreen({
      target: target as never,
      doc: new FakeTarget() as never,
      request: () => {
        calls += 1;
        return Promise.reject(new Error('refused'));
      },
      isFullscreen: () => false,
    });
    target.fire('pointerdown');
  } catch {
    threw = true;
  }
  await tick();
  process.off('unhandledRejection', onUnhandled);
  check('E: rejected request attempted once, no throw', calls === 1 && !threw);
  check('E: no unhandled rejection', !unhandled);
}

// F: no API at all
{
  const target = new FakeTarget();
  let threw = false;
  try {
    installFirstTapFullscreen({
      target: target as never,
      doc: new FakeTarget() as never,
      request: undefined,
      isFullscreen: () => false,
    });
    target.fire('pointerdown');
    target.fire('pointerdown');
  } catch {
    threw = true;
  }
  check('F: missing API degrades silently', !threw);
}

// G: wiring pinned in the entry component
{
  const src = readFileSync(
    join(here, '../src/components/EntryExperience.tsx'),
    'utf8',
  );
  check(
    'G: EntryExperience installs the first-tap fullscreen trigger',
    src.includes('installFirstTapFullscreen'),
  );
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
