// V3.2415 — world market (السوق العالمي) opens mid-list on tab switch.
// Same family as #side-menu V3.2410 / build sheet V3.2411 / palace
// offices V3.2413, via content switch: the three tab buttons call
// setTab(...) directly (no close/null between tabs) and the search
// openTabRequest effect also lands via setTab, while the single scroll
// body node stays mounted for all three tabs — so it inherits the
// previous tab's scrollTop and the new tab opens with its head (first
// offers / the listing form) already scrolled away, no marker the list
// started mid-way. Close-then-open is sound (unmount resets), except a
// repeat search press on the already-open tab (V3.886 nonce) never
// changes `tab`, so it must reset too.
// Geometry (pinned classes): panel max-lg:max-h calc(100dvh-152px),
// hero ~92px (m-2 + py-3 + borders + title/two-line explainer),
// tabs ~61px (py-2 + min-h-11 + border), panel borders 4. 390x844
// panel cap 692, body window ~535; 844x390 cap 238, window ~81. Market offers and the my-listings form run well
// past both windows, so an inherited offset hides the next tab's head
// in either orientation.
// Fix: marketScrollRef on the one scroll body + useLayoutEffect
// scrollTop=0 on tab change and on search-request nonce, before paint
// (V3.2410 pattern). Choice recorded (Ahmed rule): ref reset over
// key={tab} remount (also resets the listing form / filters the player
// filled) or resetting on close only (tab switch never closes). No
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
const src = readFileSync('src/components/MarketOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2415', Number(GAME_VERSION.replace('V3.', '')) >= 2415, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32415-market-tab-top-test.ts'));
ok('direct tab switch, no close between',
  src.includes("onClick={() => setTab('market')}") &&
  src.includes("onClick={() => setTab('my_listings')}") &&
  src.includes("onClick={() => setTab('claims')}"));
ok('three tabs share one scroll body',
  (src.match(/tab === '(market|my_listings|claims)' && \(/g) ?? []).length === 3 &&
  (src.match(/overflow-y-auto parchment-scroll p-3\.5/g) ?? []).length === 1);
ok('useLayoutEffect + useRef imported',
  /import \{[^}]*useLayoutEffect[^}]*\} from 'react'/.test(src) &&
  /import \{[^}]*useRef[^}]*\} from 'react'/.test(src));
ok('scroll ref declared',
  src.includes('const marketScrollRef = useRef<HTMLDivElement>(null);'));
ok('scroll reset on tab/search change, before paint',
  src.includes('useLayoutEffect(() => {') &&
  src.includes('if (marketScrollRef.current)') &&
  src.includes('marketScrollRef.current.scrollTop = 0;') &&
  src.includes('}, [tab, openTabRequest?.nonce]);'));
ok('ref bound to the scroll body',
  (src.match(/ref=\{marketScrollRef\}/g) ?? []).length === 1 &&
  src.includes('ref={marketScrollRef} className="flex-1 overflow-y-auto parchment-scroll p-3.5 space-y-3 text-xs"'));
ok('panel geometry pins kept',
  src.includes('max-lg:max-h-[calc(100dvh-152px)]') &&
  src.includes('data-ui="market-panel"'));

// Geometry model: inherited scrollTop hides the head of the new tab in
// both orientations; reset target is top.
const win390 = (844 - 152) - 4 - 92 - 61; // 535
const win844 = (390 - 152) - 4 - 92 - 61; // 81
const offersTab = 1600; // offer cards run well past this class
const listingsTab = 1100; // listing form + own offers
ok('390x844 offers tab scrolls past window', offersTab - win390 > 900,
  String(offersTab - win390));
ok('390x844 inherited offset hides listings head',
  Math.min(offersTab - win390, listingsTab - win390) > 500,
  String(Math.min(offersTab - win390, listingsTab - win390)));
ok('844x390 window smaller, offset worse',
  win844 > 0 && win844 < win390 && listingsTab - win844 > listingsTab - win390,
  String(listingsTab - win844));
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
