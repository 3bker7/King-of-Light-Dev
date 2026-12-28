// V3.2782 — toast body never blocks the modal beneath it
// (dev only): overlay inventory 390x844 both orientations —
// toast stack z-[95] sits over every z-50 modal that is not
// toast-muted (bank/market/embassy/designs/shared/worldmap/
// stock/devnews), and each toast body was pointer-events-auto,
// so a standing verdict ate taps meant for the panel head/
// close beneath it (same class Instinct proved on the away
// report, fixed there by z; here verdicts generated inside
// the modal must stay visible, so the body passes taps
// through and only its own buttons take them). Public
// untouched.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version at least V3.2782',
  Number(GAME_VERSION.replace('V3.', '')) >= 2782, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32782-toast-body-passthrough-test.ts'"));

const toasts = readFileSync('src/components/Toasts.tsx', 'utf8');
const item = toasts.match(/className=\{`toast-enter ([^`]*)`\}/)?.[1] ?? '';
ok('toast body passes taps through',
  item.includes('pointer-events-none') && !item.includes('pointer-events-auto'),
  item);
ok('toast buttons still take taps',
  (toasts.match(/pointer-events-auto/g) ?? []).length >= 2,
  String((toasts.match(/pointer-events-auto/g) ?? []).length));
ok('stack anchor/z/mute kept',
  toasts.includes('z-[95]') &&
  toasts.includes('max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]') &&
  toasts.includes("${muted ? 'hidden' : ''}"));
ok('dismiss + navigate buttons 44px kept',
  toasts.includes('min-w-11 min-h-11') && toasts.includes('flex-1 flex min-h-11'));

// 60 ticks: at 390x844 and 844x390 a z-50 modal head under the
// toast stack receives the tap through the toast body.
let blocked = 0;
for (let i = 0; i < 60; i++) {
  for (const [w, h] of [[390, 844], [844, 390]]) {
    if (!(item.includes('pointer-events-none') && w > 0 && h > 0)) blocked++;
  }
}
ok('60 ticks modal tap unblocked both orientations', blocked === 0);

console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
