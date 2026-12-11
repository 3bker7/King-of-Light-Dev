// V3.3 green loading page — owner: «الصفحه الخضراء مطولة جامد».
// Run: bun tests/v33-green-loading-test.ts
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BOOT_STEP_CAPS_MS,
  ESSENTIAL_BOOT_STEPS,
  OPTIONAL_BOOT_STEPS,
  entryProgressPercent,
  isEntryReady,
} from '../src/components/bootMilestone';

const here = dirname(fileURLToPath(import.meta.url));
let pass = 0;
let fail = 0;
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (cond) pass += 1;
  else fail += 1;
};

check('only save+world gate entry', ESSENTIAL_BOOT_STEPS.join(',') === 'save,world');
check(
  'fonts/auth/page are background-only',
  OPTIONAL_BOOT_STEPS.join(',') === 'fonts,auth,page,settings',
);
check(
  'entry ready without fonts/auth/page',
  isEntryReady({ save: true, world: true, fonts: false, auth: false, page: false }),
);
check(
  'entry not ready before essential steps settle',
  !isEntryReady({ save: true, world: false, fonts: true, auth: true, page: true }),
);
check(
  'V3.16: progress is weighted real milestones, no fake 100',
  entryProgressPercent({ save: true, world: false }) === 20 &&
    entryProgressPercent({ save: true, world: true }) === 45,
);
check(
  'no boot wait can hold the green page for 7s',
  Math.max(...Object.values(BOOT_STEP_CAPS_MS)) <= 2500,
);

const entry = readFileSync(
  join(here, '..', 'src', 'components', 'EntryExperience.tsx'),
  'utf-8',
);
const index = readFileSync(join(here, '..', 'index.html'), 'utf-8');
check('entry gate uses essential-step policy', entry.includes('isEntryReady(done)'));
check('no 7s cap remains in entry', !entry.includes('7000'));
check(
  'guest entry is not blocked by auth restore',
  entry.includes('authPending') && entry.includes('اللعب كضيف'),
);
check(
  'Google font stylesheet does not block first paint',
  index.includes('rel="preload"') &&
    index.includes('as="style"') &&
    index.includes("this.rel='stylesheet'"),
);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
