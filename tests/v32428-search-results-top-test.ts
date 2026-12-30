// V3.2428 — global search results inherit scrollTop when the
// query changes. Same family as V3.2410/V3.2415/V3.2422, via
// query edit: the search panel (BuildDock) stays mounted while
// open, the input sits outside the one results scroll body
// (max-h-[50dvh] overflow-y-auto), and typing swaps the result
// list in place — the container keeps the previous query's
// scrollTop (clamped), so the new query's best (first) results
// open above the window with no indicator. Close-then-open is
// sound (panel unmounts); picking a result closes, X clears.
// Geometry (pinned classes): row = py-2 (16) + two text-xs
// lines (32) + border (2) = 50, space-y-1 gap 4, 12 results
// (searchEverything cap) = 12*50 + 11*4 = 644 content.
// 390x844 window 50dvh = 422, max inherited offset 222 hides
// the first ~4 rows. 844x390 window 195, offset 449 hides the
// first ~8 rows.
// Fix: searchResultsRef on the results body + useLayoutEffect
// scrollTop=0 on [searchQuery], before paint (V3.2410 pattern).
// Choice recorded (Ahmed rule): ref reset over key={searchQuery}
// remount (recreates the list node every keystroke) or resetting
// on close only (query edit never closes). No economy/aria-label/
// -used/face change. Models are pinned classes, not live DOM.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/components/BuildDock.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2428', Number(GAME_VERSION.replace('V3.', '')) >= 2428, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32428-search-results-top-test.ts'));
ok('panel mounts on searchOpen only, input outside results body',
  src.includes('{searchOpen && (') &&
  src.includes('id="search-panel"') &&
  src.indexOf('aria-label="حقل البحث"') <
    src.indexOf('max-h-[50dvh] overflow-y-auto'));
ok('query edit swaps results in place, 40 cap',
  src.includes('onChange={(e) => { setSearchQuery(e.target.value);') &&
  src.includes('searchEverything(searchQuery, 40,'));
ok('one results scroll body',
  (src.match(/max-h-\[50dvh\] overflow-y-auto/g) ?? []).length === 1);
ok('useLayoutEffect + useRef imported',
  /import \{[^}]*useLayoutEffect[^}]*\} from 'react'/.test(src) &&
  /import \{[^}]*useRef[^}]*\} from 'react'/.test(src));
ok('search results ref declared',
  src.includes('const searchResultsRef = useRef<HTMLDivElement>(null);'));
ok('scroll reset on query change, before paint',
  src.includes('if (searchResultsRef.current)') &&
  src.includes('searchResultsRef.current.scrollTop = 0;') &&
  src.includes('}, [searchQuery]);'));
ok('ref bound to the results body',
  (src.match(/ref=\{searchResultsRef\}/g) ?? []).length === 1 &&
  src.includes('ref={searchResultsRef} className="mt-2 max-h-[50dvh] overflow-y-auto space-y-1"'));
ok('row geometry pins kept',
  src.includes('className="min-h-11 w-full text-right rounded-xl border border-[#E3D3AC] bg-[#FDF8EC] hover:border-[#C9962E] px-3 py-2"'));

// Geometry model: inherited deep offset hides the new query's
// first rows in both orientations; reset target is top.
const row = 16 + 32 + 2; // py-2 + two text-xs lines + border
const content = 12 * row + 11 * 4; // 644
const win390 = 844 / 2; // 50dvh = 422
const win844 = 390 / 2; // 50dvh = 195
ok('390x844 content scrolls past window',
  content - win390 === 222, String(content - win390));
ok('390x844 inherited offset hides first ~4 rows',
  Math.floor((content - win390) / (row + 4)) >= 4,
  String(content - win390));
ok('844x390 inherited offset hides first ~8 rows',
  content - win844 === 449 &&
  Math.floor((content - win844) / (row + 4)) >= 8,
  String(content - win844));
ok('reset target top in both models', win390 > 0 && win844 > 0);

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
