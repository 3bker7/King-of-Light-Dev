// V3.2430 — world-map kingdom search results inherit
// scrollTop when the query changes. Twin of V3.2428 (global
// search) in WorldMapOverlay: the overlay stays mounted while
// open, the input sits outside the one results scroll body
// (max-h-32 overflow-y-auto, no ref), and typing swaps the
// result list in place (searchKingdoms slice 0,8) as long as
// the query stays non-empty — so the container keeps the
// previous query's scrollTop (clamped) and the new query's
// best (first) kingdoms open above the window, no indicator.
// Clearing the query unmounts the list (sound); picking a
// row keeps the panel open by design.
// Geometry (pinned classes): row min-h-11 = 44, gap-1 = 4,
// 8 rows content = 8*44 + 7*4 = 380, window max-h-32 = 128
// at both 390x844 and 844x390 (fixed cap), max inherited
// offset 252 hides the first ~5 rows. Needs >=3 matches to
// scroll at all (3*44+2*4=140 > 128).
// Fix: worldSearchResultsRef on the results body +
// useLayoutEffect scrollTop=0 on [searchQuery], before paint
// (V3.2410/V3.2428 pattern; no reset on tick re-render with
// the same query, so reading position is never yanked).
// Choice recorded (Ahmed rule): ref reset over
// key={searchQuery} remount every keystroke, useEffect (one
// painted mid-list frame), onChange reset (misses
// programmatic query change), or close-only reset (query
// edit never closes). No economy/aria-label/-used/face
// change. Models are pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2430', Number(GAME_VERSION.replace('V3.', '')) >= 2430, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32430-worldmap-search-top-test.ts'));
ok('input outside results body, query swaps list in place',
  src.indexOf('type="search"') <
    src.indexOf('max-h-32 overflow-y-auto') &&
  src.includes('onChange={(e) => setSearchQuery(e.target.value)}') &&
  src.includes('searchKingdoms(kingdoms, searchQuery, myUid).slice(0, 8)'));
ok('results list mounts only on non-empty query',
  src.includes('{searchQuery.trim() && ('));
ok('one results scroll body',
  (src.match(/max-h-32 overflow-y-auto/g) ?? []).length === 1);
ok('useLayoutEffect + useRef imported',
  /import \{[^}]*useLayoutEffect[^}]*\} from 'react'/.test(src) &&
  /import \{[^}]*useRef[^}]*\} from 'react'/.test(src));
ok('world search results ref declared',
  src.includes('const worldSearchResultsRef = useRef<HTMLDivElement>(null);'));
ok('scroll reset on query change, before paint',
  src.includes('if (worldSearchResultsRef.current)') &&
  src.includes('worldSearchResultsRef.current.scrollTop = 0;') &&
  src.includes('}, [searchQuery]);'));
ok('ref bound to the results body',
  (src.match(/ref=\{worldSearchResultsRef\}/g) ?? []).length === 1 &&
  src.includes('ref={worldSearchResultsRef} className="mt-1.5 flex flex-col gap-1 max-h-32 overflow-y-auto"'));
ok('row geometry pins kept',
  src.includes('className="min-h-11 text-right px-2.5 py-1.5 rounded-lg bg-[#F7EED8] hover:bg-[#EFE2C2] text-xs font-extrabold text-[#2B2118]"'));

// Geometry model: inherited deep offset hides the new
// query's first rows at both orientations (fixed cap).
const row = 44; // min-h-11
const content = 8 * row + 7 * 4; // 380
const win = 128; // max-h-32, 390x844 and 844x390 alike
ok('content scrolls past window both orientations',
  content - win === 252, String(content - win));
ok('inherited offset hides first ~5 rows',
  Math.floor((content - win) / (row + 4)) >= 5,
  String(content - win));
ok('three matches already scroll, two fit',
  3 * row + 2 * 4 > win && 2 * row + 4 <= win);
ok('reset target top in both models', win > 0);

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
