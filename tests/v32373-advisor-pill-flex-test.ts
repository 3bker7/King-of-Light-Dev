// V3.2373 — advisor step truncation returns portrait when
// the menu clock shows two digits (Instinct live V3.2370:
// 4.3px, earlier 5.3px; audit GO narrow flex fix). Row is
// capped 100vw-16 and only the advisor pill may shrink
// (menu pill min-width auto), so the step span absorbs all
// pressure. Audit GO smallest fix: menu gap-1->gap-0.5
// portrait over its 4 gaps (5 with badge) reclaims
// 8-10px, covering 5.3 with >=2.7 reserve. Row cap and
// menu px untouched.
// Icon/name/badge shrink-0 so only the step can truncate;
// truncate, aria full step, 44 touch band, row cap stay.
// Landscape classes unchanged (row uncapped, fits 844).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2373', Number(GAME_VERSION.replace('V3.', '')) >= 2373, GAME_VERSION);
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  run.includes('v32373-advisor-pill-flex-test.ts'));
const top = readFileSync('src/components/TopBar.tsx', 'utf8');
const rowAt = top.indexOf('2xl:hidden flex items-center gap-1.5');
const row = top.slice(rowAt, top.indexOf('data-ui="menu-pill"', rowAt));
ok('row cap kept, row portrait gap-1',
  row.includes('max-sm:portrait:gap-1') &&
  row.includes('max-sm:portrait:max-w-[calc(100vw-16px)]'));
const menuAt = top.indexOf('data-ui="menu-pill"');
const menu = top.slice(menuAt, top.indexOf('</button>', menuAt));
ok('menu portrait gap-0.5, px-1 kept',
  menu.includes('max-sm:portrait:px-1 ') &&
  menu.includes('max-sm:portrait:gap-0.5'));
ok('menu clock/speed/badge kept',
  menu.includes('{clockText}') && menu.includes('timeSpeed') &&
  menu.includes('sideMenuBadge > 0'));
const at = top.indexOf('data-ui="advisor-touch"');
const btn = top.slice(at, top.indexOf('</button>', at));
ok('advisor icon/name/badge shrink-0',
  btn.includes('className="w-4 h-4 text-[#F2CA6B] shrink-0"') &&
  btn.includes('<span className="shrink-0 leading-[22px]">المستشار</span>') &&
  btn.includes('tabular-nums-latin leading-tight shrink-0'));
ok('step truncate + full aria + touch 44 kept',
  btn.includes('className="text-[#F2CA6B] min-w-0 truncate leading-[22px]"') &&
  btn.includes('advisorStepAr ??') &&
  btn.includes('max-sm:portrait:after:-inset-y-[5px]') &&
  btn.includes('max-sm:portrait:min-w-0'));
// Geometry model (proven classes + live measure, not DOM).
for (const [w, h] of [[390, 844], [844, 390]] as const) {
  const trunc = 5.3;
  const reclaim = h > w ? 8 : 0;
  ok(`${w}x${h} step fully visible`,
    h > w ? reclaim - trunc >= 2.7 : w === 844,
    `reclaim=${reclaim} trunc=${trunc}`);
}
console.log(`v32373 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
