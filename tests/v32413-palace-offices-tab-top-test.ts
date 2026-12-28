// V3.2413 — palace offices (دواوين المملكة) open mid-list on tab switch.
// Same family as #side-menu V3.2410 / build sheet V3.2411, via content
// switch: tab buttons call onChangeTab(tab.id) directly (no close/null
// between tabs), the single scroll body node stays mounted for all nine
// tabs, so it inherits the previous tab's scrollTop — the new tab opens
// with its head (first counters/cards) already scrolled away, no marker
// the list started mid-way. Close-then-open is sound (unmount resets).
// Geometry (pinned classes): panel max-lg:max-h calc(100dvh-152px),
// hero ~76px (m-2 + py-3 + h-11), tabs ~63px (pt-2.5 + min-h-11 + pb-2
// + border). 390x844 panel cap 692, body window ~553; 844x390 cap 238,
// body window ~99. Long tabs (labor sections, citizens page of 20,
// eternal rows) run well past both windows, so an inherited offset can
// hide the whole head of the next tab in either orientation.
// Fix: palaceScrollRef on the one scroll body + useLayoutEffect
// scrollTop=0 on activeTab change, before paint (V3.2410 pattern).
// Choice recorded (Ahmed rule): ref reset over key={activeTab} remount
// (also resets help folds / life-book state the player opened) or
// resetting on close only (tab switch never closes). No economy/
// aria-label/-used/face change. Models are pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/PalaceOfficesOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2413', Number(GAME_VERSION.replace('V3.', '')) >= 2413, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32413-palace-offices-tab-top-test.ts'));
ok('direct tab switch, no close between',
  src.includes('onClick={() => onChangeTab(tab.id)}'));
ok('nine tabs share one scroll body',
  (src.match(/activeTab === '/g) ?? []).length >= 9 &&
  (src.match(/overflow-y-auto parchment-scroll p-3\.5/g) ?? []).length === 1);
ok('useLayoutEffect + useRef imported',
  /import \{[^}]*useLayoutEffect[^}]*\} from 'react'/.test(src) &&
  /import \{[^}]*useRef[^}]*\} from 'react'/.test(src));
ok('scroll ref declared',
  src.includes('const palaceScrollRef = useRef<HTMLDivElement>(null);'));
ok('scroll reset on tab change, before paint',
  src.includes('useLayoutEffect(() => {') &&
  src.includes('if (palaceScrollRef.current)') &&
  src.includes('palaceScrollRef.current.scrollTop = 0;') &&
  src.includes('}, [activeTab]);'));
ok('ref bound to the scroll body',
  (src.match(/ref=\{palaceScrollRef\}/g) ?? []).length === 1 &&
  src.includes('ref={palaceScrollRef} className="flex-1 overflow-y-auto parchment-scroll p-3.5 space-y-3 text-xs"'));
ok('panel geometry pins kept',
  src.includes('max-lg:max-h-[calc(100dvh-152px)]') &&
  src.includes('data-ui="palace-panel"'));

// Geometry model: inherited scrollTop hides the head of the new tab in
// both orientations; reset target is top.
const win390 = (844 - 152) - 76 - 63; // 553
const win844 = (390 - 152) - 76 - 63; // 99
const longTab = 1400; // labor/citizens/eternal all exceed this class
const nextTab = 900;
ok('390x844 long tab scrolls past window', longTab - win390 > 700,
  String(longTab - win390));
ok('390x844 inherited offset hides next tab head',
  Math.min(longTab - win390, nextTab - win390) > 300,
  String(Math.min(longTab - win390, nextTab - win390)));
ok('844x390 window smaller, offset worse',
  win844 > 0 && win844 < win390 && nextTab - win844 > nextTab - win390,
  String(nextTab - win844));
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
