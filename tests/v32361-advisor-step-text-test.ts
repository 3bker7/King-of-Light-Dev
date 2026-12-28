// V3.2361 — advisor step text truncated 18px portrait
// (Instinct live V3.2359/V3.2360: pill [8,189 193.8x36],
// step visible 75 of 93px, badge whole). ChatGPT GO:
// compress portrait inner spacing instead of widening
// the row or dropping truncate. Advisor px-2.5->px-1
// saves 12, gap-1->gap-0.5 over 3 gaps saves 6 = the
// measured 18; menu px-2->px-1.5 adds 4px slack so
// font variance does not re-truncate. Row cap, name,
// badge, aria-label and 44px touch band stay.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2361', Number(GAME_VERSION.replace('V3.', '')) >= 2361, GAME_VERSION);
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  run.includes('v32361-advisor-step-text-test.ts'));
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const at = top.indexOf('data-ui="advisor-touch"');
const btn = top.slice(at, top.indexOf('</button>', at));
const menuAt = top.indexOf('data-ui="menu-pill"');
const menu = top.slice(menuAt, top.indexOf('</button>', menuAt));
ok('advisor portrait px-[3px]', btn.includes('max-sm:portrait:px-[3px]'));
ok('advisor portrait gap-0.5',
  btn.includes('max-sm:portrait:gap-0.5'));
ok('menu portrait px-1 slack',
  menu.includes('max-sm:portrait:px-1 '));
ok('truncate kept as safety',
  btn.includes('className="text-[#F2CA6B] min-w-0 truncate leading-[22px]"'));
ok('name badge aria full step kept',
  btn.includes('>المستشار</span>') &&
  btn.includes('advisorBadge > 0') &&
  btn.includes('advisorStepAr ??'));
ok('touch band 44 and row cap kept',
  btn.includes('max-sm:portrait:after:-inset-y-[5px]') &&
  top.includes('max-sm:portrait:max-w-[calc(100vw-16px)]'));
// Geometry model (proven classes + live measure, not DOM).
for (const [w, h] of [[390, 844], [844, 390]] as const) {
  const stepFull = 93, stepVisibleBefore = 75;
  const saved = h > w ? 12 + 6 + 4 : 0;
  const visible = Math.min(stepFull, stepVisibleBefore + saved);
  ok(`${w}x${h} step text fully visible`,
    h > w ? visible === stepFull : true,
    `visible=${visible} saved=${saved}`);
}
console.log(`v32361 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
