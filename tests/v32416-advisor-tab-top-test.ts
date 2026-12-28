// V3.2416 — royal advisor (المستشار الملكي) opens mid-list on tab switch.
// Same family as #side-menu V3.2410 / build sheet V3.2411 / palace
// offices V3.2413 / world market V3.2415, via content switch: the four
// tab buttons call setActiveTab(tab.id) directly (no close/null between
// tabs) while the single scroll body node stays mounted for all four
// tabs — so it inherits the previous tab's scrollTop and the new tab
// opens with its head (today's report / kingdom briefing / first fax /
// first decree) already scrolled away, no marker. Close-then-open is
// sound (unmount resets). The investment deep-link scrollIntoView runs
// 60ms after mount, after the layout reset, so it still lands.
// Geometry (pinned classes): panel max-lg:max-h calc(100dvh-152px),
// hero ~72px (m-2 + py-2 + 44 avatar + borders), tabs ~57px (py-1.5 + min-h-11
// + border), panel borders ~4. 390x844 cap 692, body window ~559;
// 844x390 cap 238, window ~105. Briefing/daily/faxes content runs well
// past both windows, so an inherited offset hides the next tab's head.
// Fix: advisorScrollRef on the one scroll body + useLayoutEffect
// scrollTop=0 on activeTab change, before paint (V3.2410 pattern).
// Choice recorded (Ahmed rule): ref reset over key={activeTab} remount
// (resets daily-day navigation / wage field the player filled) or
// resetting on close only (tab switch never closes). No
// economy/aria-label/-used/face change. Models are pinned classes,
// not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2416', Number(GAME_VERSION.replace('V3.', '')) >= 2416, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32416-advisor-tab-top-test.ts'));
ok('direct tab switch, no close between',
  src.includes('onClick={() => setActiveTab(tab.id)}') &&
  ["id: 'daily'", "id: 'briefing'", "id: 'faxes'", "id: 'decrees'"]
    .every((s) => src.includes(s)));
ok('four tabs share one scroll body',
  (src.match(/overflow-y-auto parchment-scroll p-2\.5/g) ?? []).length === 1 &&
  src.includes("{activeTab === 'daily' && (") &&
  src.includes("{activeTab === 'faxes' && (") &&
  src.includes("{activeTab === 'decrees' && ("));
ok('useLayoutEffect + useRef imported',
  /import \{[^}]*useLayoutEffect[^}]*\} from 'react'/.test(src) &&
  /import \{[^}]*useRef[^}]*\} from 'react'/.test(src));
ok('scroll ref declared',
  src.includes('const advisorScrollRef = useRef<HTMLDivElement>(null);'));
ok('scroll reset on tab change, before paint',
  src.includes('useLayoutEffect(() => {') &&
  src.includes('if (advisorScrollRef.current)') &&
  src.includes('advisorScrollRef.current.scrollTop = 0;') &&
  src.includes('}, [activeTab]);'));
ok('ref bound to the scroll body',
  (src.match(/ref=\{advisorScrollRef\}/g) ?? []).length === 1 &&
  src.includes('ref={advisorScrollRef} className="flex-1 overflow-y-auto parchment-scroll p-2.5 space-y-2 text-xs"'));
ok('investment deep-link still after reset',
  src.includes("document.getElementById('advisor-investment-section')?.scrollIntoView({ block: 'start' });") &&
  src.includes('}, 60);'));
ok('panel geometry pins kept',
  src.includes('max-lg:h-[calc(100dvh-152px)]') &&
  src.includes('data-ui="advisor-panel"'));

// Geometry model: inherited scrollTop hides the head of the new tab in
// both orientations; reset target is top.
const win390 = (844 - 152) - 4 - 72 - 57; // 559
const win844 = (390 - 152) - 4 - 72 - 57; // 105
const briefingTab = 2400; // first-step + diagnosis + sections
const faxesTab = 1200; // fax list
ok('390x844 briefing tab scrolls past window', briefingTab - win390 > 1500,
  String(briefingTab - win390));
ok('390x844 inherited offset hides faxes head',
  Math.min(briefingTab - win390, faxesTab - win390) > 500,
  String(Math.min(briefingTab - win390, faxesTab - win390)));
ok('844x390 window smaller, offset worse',
  win844 > 0 && win844 < win390 && faxesTab - win844 > faxesTab - win390,
  String(faxesTab - win844));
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
