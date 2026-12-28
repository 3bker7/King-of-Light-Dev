// V3.2359 — advisor pill clipped left portrait (Instinct
// live V3.2357: -12.8px at 390x844): menu pill + advisor
// pill sit in one nowrap flex row fixed to the right;
// the advisor step text is unbounded, so a long step
// pushes the row past the left edge. Fix caps the
// advisor pill portrait width and truncates the step
// span; name, badge and 44px touch stay.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2359', Number(GAME_VERSION.replace('V3.', '')) >= 2359, GAME_VERSION);
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  run.includes('v32359-advisor-pill-clip-test.ts'));

const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const at = top.indexOf('data-ui="advisor-touch"');
const btn = top.slice(at, top.indexOf('</button>', at));
// Portrait cap: menu pill ~160 + gap 6 + right 8 + left
// margin 8 = 182 reserved; 186 keeps 4px slack. At
// 390 advisor <= 204, row left edge >= 12; at 360
// advisor <= 174, left edge >= 12. Landscape 844 the
// cap is portrait-only, row fits by width.
const rowAt = top.indexOf('2xl:hidden flex items-center gap-1.5');
ok('row portrait max-width cap',
  top.slice(rowAt, rowAt+160)
    .includes('max-sm:portrait:max-w-[calc(100vw-16px)]'));
ok('advisor pill can shrink (min-w-0 portrait)',
  btn.includes('max-sm:portrait:min-w-0'));
ok('step span truncates',
  btn.includes('className="text-[#F2CA6B] min-w-0 truncate leading-[22px]"'));
ok('name and badge stay untruncated',
  btn.includes('<span className="shrink-0 leading-[22px]">المستشار</span>') &&
  btn.includes('advisorBadge > 0'));
ok('touch band 44 kept',
  btn.includes('max-sm:portrait:after:-inset-y-[5px]') &&
  btn.includes('max-sm:portrait:min-h-9'));
// Geometry model (proven classes, not live DOM).
for (const [w, h, menu] of [[390,844,156],[390,844,212],
    [360,740,179],[844,390,212]] as const) {
  const gap = 6, right = 8, floor = 128;
  const rowCap = h > w ? w - 16 : Infinity;
  const advisor = Math.min(295, rowCap - menu - gap);
  const left = w - right - menu - gap - advisor;
  ok(`${w}x${h} menu=${menu} left edge on screen, name floor kept`,
    left >= 8 && advisor >= floor, `left=${left} advisor=${advisor}`);
}
console.log(`v32359 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
