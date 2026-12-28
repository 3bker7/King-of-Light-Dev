// V3.2411 — build sheet opens mid-list on direct category switch.
// Same family as #side-menu before V3.2410, via content switch not
// close/reopen: dock category button calls onToggleCategory(cat)
// and App setOpenBuildCategory(cat) directly (no null between
// categories), the sheet condition (openCategory && themes > 0)
// stays true for every category (food 17, industry 14, mines 8,
// welfare 7, trade 5 cards), so the scroll container node stays
// mounted and inherits the previous category's scrollTop — the
// new category opens with «تفاصيل القائمة» and its first cards
// already scrolled away, no marker the list started mid-way.
// Close-then-open is sound (unmount resets).
// Geometry (pinned classes): sheet max-h-[45dvh], header ~61px
// (py-2 + h-11 close). 390x844 window <= ~319px; content details
// ~57 + cards >=66 each + 6 gap: food >= ~1281, industry >=
// ~1065, so inherited scrollTop can clamp at ~746 in industry.
// 844x390 window ~114px (45dvh=175.5 - 61), worse.
// Fix: one ref shared by both scroll containers (desktop panel +
// mobile sheet, only one mounted per isNarrow) + useLayoutEffect
// scrollTop=0 on openCategory change, before paint (V3.2410
// pattern). Choice recorded (Ahmed rule): ref reset over
// key={openCategory} remount (also resets the details fold the
// player opened) or resetting on close only (switch never
// closes). No economy/aria-label/-used/face change. Models are
// pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2411', Number(GAME_VERSION.replace('V3.', '')) >= 2411, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32411-build-sheet-category-top-test.ts'));
ok('direct category switch, no null between',
  dock.includes('onClick={() => onToggleCategory(isOpen ? null : cat)}') &&
  app.includes('setOpenBuildCategory(cat)'));
ok('sheet stays mounted across switch',
  dock.includes('{isNarrow && openCategory && openThemes.length > 0 && (') &&
  dock.includes('{!isNarrow && openCategory && openThemes.length > 0 && ('));
ok('useLayoutEffect imported',
  /import \{[^}]*useLayoutEffect[^}]*\} from 'react'/.test(dock));
ok('scroll ref declared',
  dock.includes('const buildScrollRef = useRef<HTMLDivElement>(null);'));
ok('scroll reset on category change, before paint',
  dock.includes('useLayoutEffect(() => {') &&
  dock.includes('if (buildScrollRef.current)') &&
  dock.includes('buildScrollRef.current.scrollTop = 0;') &&
  dock.includes('}, [openCategory]);'));
ok('ref bound to both scroll containers',
  (dock.match(/ref=\{buildScrollRef\}/g) ?? []).length === 2);
ok('containers keep scroll classes',
  (dock.match(/className="flex-1 overflow-y-auto parchment-scroll p-2\.5"/g) ?? []).length === 2);
ok('sheet geometry pins kept',
  dock.includes('max-h-[45dvh]') && dock.includes('bottom-[64px]'));

// Geometry model: inherited scrollTop hides the head of the new
// category in both orientations; reset target is top.
const win390 = 0.45 * 844 - 61;
const win844 = 0.45 * 390 - 61;
const food = 57 + 17 * 72;
const industry = 57 + 14 * 72;
ok('390x844 food scrolls far past window', food - win390 > 700,
  String(food - win390));
ok('390x844 inherited offset hides industry head',
  Math.min(food - win390, industry - win390) > 57 + 5 * 72,
  String(Math.min(food - win390, industry - win390)));
ok('844x390 window smaller, offset worse',
  win844 < win390 && industry - win844 > industry - win390,
  String(industry - win844));
ok('reset target top in all models', win390 > 0 && win844 > 0);

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
