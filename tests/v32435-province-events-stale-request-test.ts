// V3.2435 — stale province-section search request re-jumps on
// manual reopen. provinceSectionRequest is never cleared in App
// (last search-section request with no clear and no consumption,
// V3.2432/V3.2433 family), ProvincePanel stays mounted and its
// landing effect depends on [isOpen, openSectionRequest] with no
// consumed check — so closing and manually reopening the panel
// re-runs the effect with the same request and scrolls straight
// back to the events (or camp) section instead of opening at the
// top. Geometry pinned classes: panel cap
// max-lg:landscape:max-h-[calc(100dvh-var(--scene-chips-bottom,128px)-82px)]
// = 180 at 844x390 and 634 at 390x844, pinned hero 76 + panel
// border 4, body window 100 landscape / 554 portrait; events
// section depth 194 with one province (88 with zero), content
// 257 — landscape jump unconditional (even zero provinces:
// content 151 > body 100), portrait once 4 provinces overflow
// the body (3 with a full events list). Fix one file ProvincePanel.tsx: track the
// last consumed nonce in a useRef (panel never unmounts, so the
// ref survives close/reopen; clearing in App is bigger and more
// fragile across the close paths) and scroll only when the nonce
// differs; repeat search press raises a new nonce and lands
// again. Choice recorded: consumed-nonce ref over clearing the
// request in App on every close path, or dropping isOpen from
// the deps (search press while closed must still land on open).
// No economy/aria-label/-used/face-text change. Pinned classes,
// not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2435', Number(GAME_VERSION.replace('V3.', '')) >= 2435, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32435-province-events-stale-request-test.ts'));
ok('request never cleared in App (defect root)',
  (app.match(/setProvinceSectionRequest\(/g) ?? []).length === 1 &&
  !app.includes('setProvinceSectionRequest(null)'));
ok('search press raises nonce and opens',
  app.includes('setProvinceSectionRequest((prev) => ({ section, nonce: (prev?.nonce ?? 0) + 1 }));') &&
  app.includes('setProvincesOpen(true);'));
ok('panel always mounted, isOpen prop',
  app.includes('<ProvincePanel') &&
  app.includes('isOpen={provincesOpen}') &&
  app.includes('openSectionRequest={provinceSectionRequest}'));
ok('landing effect deps include isOpen (reopen reruns)',
  src.includes('}, [isOpen, openSectionRequest]);'));
ok('consumed nonce ref declared',
  src.includes('const consumedSectionNonceRef = useRef(0);'));
ok('consumed check guards the scroll',
  src.includes('if (consumedSectionNonceRef.current === openSectionRequest.nonce) return;'));
ok('nonce marked consumed before scrolling',
  src.indexOf('consumedSectionNonceRef.current = openSectionRequest.nonce;') !== -1 &&
  src.indexOf('consumedSectionNonceRef.current = openSectionRequest.nonce;') <
    src.indexOf("target?.scrollIntoView({ block: 'start' });"));
ok('section targets kept camp/events',
  src.includes("openSectionRequest.section === 'camp'") &&
  src.includes('campRef.current : eventsRef.current'));
ok('closed panel returns null after hooks (reopen at top)',
  src.indexOf('if (!isOpen) return null;') >
    src.indexOf('}, [isOpen, openSectionRequest]);'));
ok('panel cap class pinned',
  src.includes('max-lg:landscape:max-h-[calc(100dvh-var(--scene-chips-bottom,128px)-82px)]'));
ok('body scroll class pinned',
  src.includes('flex-1 overflow-y-auto parchment-scroll px-3 py-2.5 space-y-2.5'));

// Geometry model (pinned classes, not live DOM):
const hero = 80; // m-2 top 8 + py-2.5 20 + icon row 44 + hero border 4 + panel border 4
const capLandscape = 390 - 128 - 82;
const capPortrait = 844 - 128 - 82;
const bodyLandscape = capLandscape - hero;
const bodyPortrait = capPortrait - hero;
const eventsDepth = 194;
const contentOneProvince = 257;
ok('landscape body 100, events depth 194 below fold',
  capLandscape === 180 && bodyLandscape === 100 &&
  eventsDepth > bodyLandscape && contentOneProvince > bodyLandscape);
ok('portrait body 554 fits one province, scrolls at four',
  capPortrait === 634 && bodyPortrait === 554 &&
  contentOneProvince < bodyPortrait &&
  contentOneProvince + 3 * 112 > bodyPortrait);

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
