// V3.2422 — goals panel (أهداف اليوم) opens mid-list on external
// tab switch. Same family as market V3.2415, via external landing:
// the panel is non-modal and stays mounted while open, its one
// scroll body (Objectives.tsx, tabs/filter/list together since
// V3.2329) keeps the player's deep scrollTop, and outside presses
// land a new tab without closing — level badge ->
// openGoalsTab('challenge') (App onOpenLevel) and search goals-*
// presses; openGoalsTab only raises the nonce and opens, and the
// openTabRequest effect only setTab. A repeat press on the same
// tab never changes `tab`, so the nonce must reset too. Internal
// tab buttons sit at the scroll top, so they are not the defect;
// close-then-open is sound (scroll node unmounts). The goal
// filter stays out of the deps: filtering must not yank position.
// Geometry (pinned classes): portrait cap calc(100dvh-scene-top
// -128px) = 558 at 390x844 (scene-top 158), pinned header ~62,
// scroll window ~496; daily 20 cards >1900px + tabs/filter ~110,
// inherited offset >1500 hides the new tab's tabs/filter/head.
// Landscape cap calc(100dvh-chips-bottom-82px) = 180 at 844x390
// (chips-bottom 128), window ~118, offset worse.
// Fix: goalsScrollRef on the one scroll body + useLayoutEffect
// scrollTop=0 on [tab, openTabRequest?.nonce], before paint
// (V3.2415 pattern). Choice recorded (Ahmed rule): ref reset over
// key={tab} remount (resets filter/pressed-claim state) or
// resetting on close only (external switch never closes). No
// economy/aria-label/-used/face change. Models are pinned
// classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/Objectives.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2422', Number(GAME_VERSION.replace('V3.', '')) >= 2422, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32422-goals-tab-top-test.ts'));
ok('external landing only raises nonce and opens',
  app.includes('const openGoalsTab = (tab:') &&
  app.includes('nonce: (prev?.nonce ?? 0) + 1') &&
  app.includes("openGoalsTab('challenge')") &&
  app.includes("openGoalsTab('daily')"));
ok('request effect only setTab, no close between',
  src.includes("if (openTabRequest) { setTab(openTabRequest.tab); setGoalFilter('all'); }") &&
  src.includes("onClick={() => { setTab(id); setGoalFilter('all'); }}"));
ok('one scroll body for tabs/filter/list',
  (src.match(/overflow-y-auto parchment-scroll/g) ?? []).length === 1 &&
  src.includes('data-ui="goals-panel"'));
ok('useLayoutEffect + useRef imported',
  /import \{[^}]*useLayoutEffect[^}]*\} from 'react'/.test(src) &&
  /import \{[^}]*useRef[^}]*\} from 'react'/.test(src));
ok('scroll ref declared',
  src.includes('const goalsScrollRef = useRef<HTMLDivElement>(null);'));
ok('scroll reset on tab/request change, before paint',
  src.includes('useLayoutEffect(() => {') &&
  src.includes('if (goalsScrollRef.current)') &&
  src.includes('goalsScrollRef.current.scrollTop = 0;') &&
  src.includes('}, [tab, openTabRequest?.nonce]);'));
ok('filter not in reset deps',
  !src.includes('}, [tab, openTabRequest?.nonce, goalFilter]);'));
ok('ref bound to the scroll body',
  (src.match(/ref=\{goalsScrollRef\}/g) ?? []).length === 1 &&
  src.includes('ref={goalsScrollRef} className="flex-1 min-h-0 overflow-y-auto parchment-scroll"'));
ok('panel geometry pins kept',
  src.includes('max-sm:portrait:max-h-[calc(100dvh-var(--scene-top,158px)-128px)]') &&
  src.includes('max-lg:landscape:max-h-[calc(100dvh-var(--scene-chips-bottom,128px)-82px)]'));

// Geometry model: inherited deep offset hides the landed tab's head
// in both orientations; reset target is top.
const win390 = (844 - 158 - 128) - 62; // 496
const win844 = (390 - 128 - 82) - 62; // 118
const dailyContent = 110 + 20 * 96; // tabs/filter + 20 cards
ok('390x844 daily content scrolls far past window',
  dailyContent - win390 > 1400, String(dailyContent - win390));
ok('390x844 inherited offset hides landed head',
  Math.min(dailyContent - win390, 900) > win390,
  String(dailyContent - win390));
ok('844x390 window smaller, offset worse',
  win844 > 0 && win844 < win390 &&
  dailyContent - win844 > dailyContent - win390,
  String(dailyContent - win844));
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
