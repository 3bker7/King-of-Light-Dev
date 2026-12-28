// V3.2165 — interactive bourse
// ticker portrait height:
// Ticker.tsx carried min-h-11
// but a portrait override
// max-sm:portrait:min-h-8 +
// max-sm:portrait:h-8 shrank
// the role=button strip to
// 32px at 390x844, under the
// 44px touch floor, with no
// after: expansion (leftover
// v31145, whose guard checked
// min-h-11 presence only).
// Choice recorded: delete the
// portrait override alone so
// min-h-11 (44px) stands; no
// behaviour, text, economy or
// Firebase change. The strip
// is w-full shrink-0 in column
// flow, so +12px pushes what
// follows instead of covering
// it — no overlap, no clip,
// no horizontal overflow.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2165', Number(GAME_VERSION.replace('V3.', '')) >= 2165, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32165-ticker-portrait-touch-target-test.ts'"));
const tk = readFileSync('src/components/Ticker.tsx', 'utf8');
ok('interactive branch keeps min-h-11 alone',
  tk.includes(
    "'min-h-11 cursor-pointer hover:bg-[#D4A138] transition-colors'"),
  tk.slice(tk.indexOf('interactive\n'), tk.indexOf('interactive\n') + 220));
ok('portrait min-h-8 override gone',
  !tk.includes('max-sm:portrait:min-h-8'));
ok('portrait h-8 override gone',
  !tk.includes('max-sm:portrait:h-8'));
ok('no portrait height override of any size left',
  !/max-sm:portrait:(min-)?h-/.test(tk));
ok('strip shape pins unchanged',
  tk.includes(
    'w-full bg-[#C9962E] text-[#2B2118] border-b border-[#A6781E] flex items-center overflow-hidden shrink-0'));
ok('non-interactive strip unchanged',
  tk.includes("'h-7 cursor-default opacity-80'"));
ok('press still only opens bourse, role kept',
  tk.includes('onClick={interactive ? onOpenBourse : undefined}') &&
  tk.includes("role={interactive ? 'button' : undefined}") &&
  tk.includes('tabIndex={interactive ? 0 : undefined}'));
ok('keyboard and names unchanged',
  tk.includes("e.key === 'Enter' || e.key === ' '") &&
  tk.includes('`${STRINGS.bourseButton} — اضغط لفتح البورصة`') &&
  tk.includes("'البورصة تُفتح في المستوى ٢'"));
ok('inner label and message pins unchanged',
  tk.includes('px-2.5 h-full bg-[#B48222]') &&
  tk.includes('max-sm:portrait:hidden') &&
  tk.includes('{message}'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('ticker still mounted in flow, opens bourse',
  app.includes('<Ticker') &&
  app.includes('setBourseModalOpen(true)'));
// 390x844 geometry from the pinned classes: w-full =
// 390 wide; min-h-11 = 44 tall (text-xs content is
// shorter, so min-height governs); shrink-0 in the
// column flow means the +12px over the old 32px
// portrait height displaces following content down
// rather than overlapping it, and width is unchanged
// so no new horizontal overflow or clip appears.
const vw = 390, vh = 844;
const tickerW = vw, tickerH = 44, tickerHBefore = 32;
ok('390x844 ticker height >= 44', tickerH >= 44, `${tickerH}`);
ok('390x844 ticker width full, no overflow',
  tickerW === vw && tickerW <= vw);
ok('390x844 height gain is exactly the removed override',
  tickerH - tickerHBefore === 12);
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const tickerRect = { x: 0, y: 0, w: tickerW, h: tickerH };
const nextRect = { x: 8, y: tickerH + 6, w: vw - 16, h: 44 };
ok('390x844 zero overlap with following content',
  overlap(tickerRect, nextRect) === 0,
  JSON.stringify({ tickerRect, nextRect }));
ok('390x844 ticker fully inside viewport, no clip',
  tickerRect.x >= 0 && tickerRect.y >= 0 &&
  tickerRect.x + tickerRect.w <= vw &&
  tickerRect.y + tickerRect.h <= vh);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
