// Fullscreen gate suite — state-machine contract (defect 4 of 4,
// 2026-12-07; supersedes the one-shot first-tap contract whose fake
// requester counted a rejected promise as a pass).
// Run: bun tests/fullscreen-first-tap-test.ts   (from the worktree root)
//
//  A. No request before a qualifying click (pointerdown does not count).
//  B. Exactly one request on the first qualifying click; entry verified
//     against the document, not the promise.
//  C. Sign-in taps (data-no-fullscreen) never spend the gesture.
//  D. Manual exit: recorded, never auto re-requested (no-fight law).
//  E. A rejected request is a visible `rejected` state — NOT a pass —
//     and a later qualifying click retries (capped).
//  F. Missing API (iPhone Safari class) reports `unsupported`, no throw.
//  G. Source scan pins the wiring in EntryExperience.tsx.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createFullscreenController,
  installFirstTapFullscreen,
} from '../src/components/fullscreen';

const here = dirname(fileURLToPath(import.meta.url));
let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (cond) pass += 1;
  else fail += 1;
};
const tick = () => new Promise((r) => setTimeout(r, 10));

class FakeTarget {
  listeners = new Map<string, Set<(e?: unknown) => void>>();
  addEventListener(t: string, fn: (e?: unknown) => void) {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)!.add(fn);
  }
  removeEventListener(t: string, fn: (e?: unknown) => void) {
    this.listeners.get(t)?.delete(fn);
  }
  fire(t: string, e?: unknown) {
    for (const fn of [...(this.listeners.get(t) ?? [])]) fn(e);
  }
}
const plainClick = { target: { closest: () => null, tagName: 'DIV' } };
const fakeDoc = () => {
  const doc = new FakeTarget() as FakeTarget & Record<string, unknown>;
  doc.documentElement = {};
  doc.fullscreenElement = null;
  doc.webkitFullscreenElement = null;
  return doc;
};

// A–D: qualifying click, verified entry, no-fight after manual exit
{
  const doc = fakeDoc();
  let calls = 0;
  (doc.documentElement as Record<string, unknown>).requestFullscreen = () => {
    calls += 1;
    doc.fullscreenElement = doc.documentElement;
    doc.fire('fullscreenchange');
    return Promise.resolve();
  };
  const controller = createFullscreenController({ doc: doc as never });
  const target = new FakeTarget();
  installFirstTapFullscreen({ target: target as never, controller });
  target.fire('pointerdown', plainClick);
  await tick();
  check('A: no request on pointerdown alone', calls === 0);
  target.fire('click', {
    target: { closest: () => ({}), tagName: 'BUTTON' },
  });
  await tick();
  check('C: sign-in-marked tap does not request', calls === 0);
  target.fire('click', plainClick);
  await tick();
  check(
    'B: one request on first qualifying click, active',
    calls === 1 && controller.getSnapshot().status === 'active',
  );
  doc.fullscreenElement = null;
  doc.fire('fullscreenchange');
  check('D: manual exit recorded as exited', controller.getSnapshot().status === 'exited');
  target.fire('click', plainClick);
  await tick();
  check('D: later clicks do NOT auto re-request', calls === 1);
}

// E: rejection is a visible failure with a capped retry, never a pass
{
  const doc = fakeDoc();
  let calls = 0;
  (doc.documentElement as Record<string, unknown>).requestFullscreen = () => {
    calls += 1;
    return Promise.reject(new Error('refused'));
  };
  const controller = createFullscreenController({ doc: doc as never });
  const target = new FakeTarget();
  installFirstTapFullscreen({
    target: target as never,
    controller,
    maxAutoAttempts: 2,
  });
  target.fire('click', plainClick);
  await tick();
  check(
    'E: rejected request -> rejected state (not success)',
    controller.getSnapshot().status === 'rejected',
  );
  check('E: refusal reason recorded', !!controller.getSnapshot().error);
  const afterFirst = calls;
  target.fire('click', plainClick);
  await tick();
  check('E: next qualifying click retries', calls > afterFirst);
  const capped = calls;
  target.fire('click', plainClick);
  target.fire('click', plainClick);
  await tick();
  check('E: automatic retries are capped', calls === capped);
}

// F: no API at all
{
  const doc = fakeDoc();
  const controller = createFullscreenController({ doc: doc as never });
  let threw = false;
  try {
    const snap = await controller.request();
    check('F: missing API reports unsupported', snap.status === 'unsupported');
  } catch {
    threw = true;
  }
  check('F: missing API does not throw', !threw);
}

// G: wiring pinned in the entry component
{
  const src = readFileSync(
    join(here, '../src/components/EntryExperience.tsx'),
    'utf8',
  );
  check(
    'G: EntryExperience installs the fullscreen trigger',
    src.includes('installFirstTapFullscreen'),
  );
  check('G: sign-in buttons excluded', src.includes('data-no-fullscreen'));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
