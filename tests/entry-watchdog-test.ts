// Entry watchdog — gate suite (sandbox/fast-fixes-entry; findings 4–5 =
// beta smoke D2 + D3, 2026-12-05).
// Run: bun tests/entry-watchdog-test.ts   (from the worktree root)
//
// Contract:
//  A. awaitMilestone resolves 'ready' when the milestone settles in time.
//  B. awaitMilestone resolves 'timeout' when the milestone NEVER settles —
//     a never-fired ready event must still complete the entry flow (D2).
//  C. A full boot where save+world never fire still completes all steps.
//  D. A rejecting milestone promise settles the step instead of hanging.
//  E. Source scans pin the wiring in EntryExperience.tsx: every boot
//     milestone (fonts/save/world/page) goes through the cap, timed-out
//     steps carry a player-visible note, the account classification races
//     a timeout with a 'returning' fallback, and the «جارٍ فتح حسابك…»
//     panel gains an escape (enter now / sign out and continue as guest)
//     when classification is stuck (D3).
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { awaitMilestone } from '../src/components/bootMilestone';

const here = dirname(fileURLToPath(import.meta.url));

let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (cond) pass += 1;
  else fail += 1;
};

const CAP = 40;
const never = new Promise<void>(() => {});

// A
check(
  "A: fast milestone resolves 'ready'",
  (await awaitMilestone(Promise.resolve(), CAP)) === 'ready',
);

// B
{
  const t0 = Date.now();
  const r = await awaitMilestone(never, CAP);
  check("B: never-settling milestone resolves 'timeout'", r === 'timeout');
  check('B: timeout fires at the cap, not before', Date.now() - t0 >= CAP - 5);
}

// C — the D2 repro at logic level: save + world events never fire.
{
  const steps = ['fonts', 'save', 'world', 'auth', 'page'] as const;
  const done: Record<string, boolean> = {};
  await Promise.all(
    steps.map(async (id) => {
      const ready =
        id === 'save' || id === 'world' ? never : Promise.resolve();
      await awaitMilestone(ready, CAP);
      done[id] = true; // the component marks the step done either way
    }),
  );
  check(
    'C: boot completes even when save/world never fire',
    steps.every((id) => done[id]),
  );
}

// D
check(
  "D: rejecting milestone settles as 'failed', never success (V3.86)",
  (await awaitMilestone(Promise.reject(new Error('boom')), CAP)) === 'failed',
);

// E — source scans pin the component wiring.
const src = readFileSync(
  join(here, '..', 'src', 'components', 'EntryExperience.tsx'),
  'utf-8',
);
check(
  'E1: EntryExperience uses the shared watchdog',
  src.includes("from './bootMilestone'") && src.includes('awaitMilestone('),
);
for (const id of ['fonts', 'save', 'world', 'page']) {
  check(
    `E2: milestone '${id}' is awaited through the cap`,
    new RegExp(`settle\\(\\s*'${id}'`).test(src),
  );
}
check(
  'E3: timed-out steps carry a player-visible Arabic note',
  src.includes('STEP_TIMEOUT_NOTES') &&
    src.includes('timedOutSteps') &&
    src.includes('المتابعة على جهازك متاحة'),
);
check(
  'E4: classification races a timeout (D3)',
  src.includes('Promise.race') && src.includes('getFirebaseAuthServices()') &&
    !src.includes('getFirebaseServices()'),
);
check(
  'E5: stuck classification shows an escape to guest/local play (D3)',
  src.includes('classifyStuck') && src.includes('المتابعة كضيف'),
);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
