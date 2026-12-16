// V3.368 — top bar overflow at 1280px (Instinct retest on V3.360,
// measured): 11 visible items, notifications clipped to a 24px
// bell with no text, bourse and settings entirely off-screen.
// Bourse had a second route via the price ticker; settings and
// notifications had none. Root cause by class analysis: the
// secondary cluster folded into the labelled «القائمة» pill only
// below lg (1024px); at lg+ every shrink-0 item sat inline in the
// overflow-x-clip header, so 1024–1535px widths clipped the tail
// silently. Fix, nothing removed or silently hidden: the fold now
// runs below 2xl (1536px), the bourse button is visible inside
// the folded menu (it was hidden below lg), and the developer
// inline groups move to 2xl with their floating chip below it.
// Settings stays inline in the header row at every width.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => {
  c ? pass++ : (fail++, console.log('FAIL', n));
};

ok(GAME_VERSION === 'V3.394', `version stamped V3.368 (${GAME_VERSION})`);

const top = readFileSync('src/components/TopBar.tsx', 'utf8');

// The fold wrapper: floating pill below 2xl, contents at 2xl+.
ok(top.includes('max-2xl:fixed') && top.includes('2xl:contents'),
  'cluster folds below 2xl, inline only at 2xl+');
ok(!top.includes('lg:contents') && !top.includes('max-lg:fixed'),
  'old lg fold boundary is gone');
ok(top.includes("sideMenuOpen ? '' : 'max-2xl:hidden'"),
  'folded cluster hidden only below 2xl behind the pill');
ok(top.includes('className="2xl:hidden flex items-center gap-1 min-h-10'),
  'labelled menu pill shows below 2xl (1280 included)');

// Every clipped item keeps a reachable route at 1280.
ok(top.includes('<span>إشعارات</span>')
  && top.includes('max-2xl:min-h-11 max-2xl:justify-start'),
  'notifications item lives in the folded menu at full width');
ok(top.includes('STRINGS.bourseButton')
  && !top.includes('hidden lg:flex items-center gap-1 px-2.5'),
  'bourse button visible inside the folded menu, not hidden below lg');
ok(top.includes('<span className="text-[9px] sm:text-[10px] font-extrabold leading-none whitespace-nowrap">ضبط</span>'),
  'settings stays inline in the header row');

// Developer groups no longer eat inline width at 1280.
ok(!top.includes('hidden xl:flex') && top.includes('hidden 2xl:flex')
  && top.includes('2xl:hidden fixed left-'),
  'developer inline groups at 2xl, floating chip below');

console.log(`v3363 topbar fold 1280: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
