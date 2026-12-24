// V3.2577 — advisor tab strip jumps on tab switch.
// Relayed live measure (390x844): choosing a tab moved
// the strip from y249 to y176.8 (72.2px) and the panel
// jumped with it. Root in source: the panel height was
// content-driven (max-h only) inside a centred flex
// backdrop, so a short tab (empty decrees) centred a
// short panel and a tall tab (briefing) centred a tall
// one — strip y = pad + (availH - panelH)/2 + hero, so
// every 144.4px of content-height difference moved the
// strip exactly 72.2px. The panel now takes the full
// reserved height it already capped at; the body keeps
// scrolling inside, so strip and hero never move.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
const src = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2577', num(GAME_VERSION) >= 2577,
  GAME_VERSION);
ok('guard listed', run.includes(
  "'tests/v32577-advisor-panel-stable-height-test.ts'"));

// The panel element itself: fixed reserved height, not
// a content-driven max-h.
const panelClass = /data-ui="advisor-panel"[\s\S]{0,600}?className="([^"]+)"/.exec(src)?.[1] ?? '';
ok('advisor panel class found', panelClass.length > 0);
ok('portrait panel takes full reserved height',
  panelClass.includes('max-lg:h-[calc(100dvh-152px)]'),
  panelClass);
ok('wide panel takes full reserved height',
  /(?:^|\s)h-\[86dvh\]/.test(panelClass), panelClass);
ok('no content-driven max-h left on panel',
  !panelClass.includes('max-h-'), panelClass);
ok('panel stays flex column clipped',
  panelClass.includes('flex flex-col overflow-hidden'));
ok('backdrop stays centred',
  src.includes('fixed inset-0 z-50 flex items-center justify-center p-3'));
ok('hero and strip stay pinned shrink-0',
  src.includes('data-ui="advisor-hero"') &&
  src.includes('panel-pinned-header') &&
  /advisorTabStripRef[\s\S]{0,200}shrink-0/.test(src));
ok('body still scrolls inside the fixed panel',
  src.includes('ref={advisorScrollRef} className="flex-1 overflow-y-auto'));
ok('portrait two-row tabs kept (V3.2572)',
  src.includes('grid grid-cols-2 min-[640px]:flex'));
ok('tab switch still resets body scroll (V3.2416)',
  src.includes('advisorScrollRef.current.scrollTop = 0;'));

// Geometry: strip y under the class law actually in
// source. Fixed height => panelH constant; max-h only
// => panelH = min(content, cap), reproducing the jump.
const fixedPortrait = panelClass.includes('max-lg:h-[calc(100dvh-152px)]');
const fixedWide = /(?:^|\s)h-\[86dvh\]/.test(panelClass);
const stripY = (vh: number, cap: number, content: number,
  fixed: boolean) => {
  const panelH = fixed ? cap : Math.min(content, cap);
  // p-3 backdrop pad 12, hero block ~104 (m-2 + 60 hero
  // + strip offset); only the delta matters.
  return 12 + ((vh - 24) - panelH) / 2 + 104;
};
// 390x844: cap 844-152=692. Short tab content 547.6 vs
// tall tab at cap: old law delta = (692-547.6)/2=72.2,
// the relayed live jump.
const pShort = stripY(844, 692, 547.6, fixedPortrait);
const pTall = stripY(844, 692, 692, fixedPortrait);
ok('390x844 strip does not move between tabs',
  Math.abs(pShort - pTall) < 0.01,
  `short=${pShort.toFixed(1)} tall=${pTall.toFixed(1)} delta=${Math.abs(pShort - pTall).toFixed(1)}`);
ok('390x844 panel bottom clears dock reserve',
  12 + ((844 - 24) - 692) / 2 + 692 <= 844 - 64,
  String(12 + ((844 - 24) - 692) / 2 + 692));
// 844x390 landscape: cap 86dvh = 335.4.
const lShort = stripY(390, 335.4, 200, fixedWide);
const lTall = stripY(390, 335.4, 335.4, fixedWide);
ok('844x390 strip does not move between tabs',
  Math.abs(lShort - lTall) < 0.01,
  `short=${lShort.toFixed(1)} tall=${lTall.toFixed(1)} delta=${Math.abs(lShort - lTall).toFixed(1)}`);
ok('844x390 panel inside viewport',
  12 + ((390 - 24) - 335.4) / 2 >= 0 &&
  12 + ((390 - 24) - 335.4) / 2 + 335.4 <= 390);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
