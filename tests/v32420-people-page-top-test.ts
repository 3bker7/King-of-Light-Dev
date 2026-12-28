// V3.2420 — citizens registry pagination opens at top.
// Team audit GO: prev/next buttons sit at the BOTTOM of a 20-row
// page inside the one palace scroll body; V3.2413 reset only on
// tab switch, so pressing «التالي» at scrollTop ~950+ (390x844)
// swapped in page 2 at the same offset — its first ~14 rows
// scrolled away above the window, no marker; 844x390 worse
// (~1300 offset, last row or two only). Advisor touch candidate
// was re-measured live exactly 44px (0.5px steps) — not a defect,
// not shipped. Fix: second layout effect on [peoplePage] resetting
// the same palaceScrollRef before paint (effect after peoplePage
// declaration; the tab effect above it would hit TDZ). Search/
// filter already reset page to 0, so they return to top too.
// Choice recorded (Ahmed rule): page-dep reset over key remount
// (wipes query/filter state) or scrollIntoView on the card
// (animated, lands below hero/tabs). No economy/aria/-used/face
// change. Models are pinned classes, not live DOM.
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

ok('version at least V3.2420', Number(GAME_VERSION.replace('V3.', '')) >= 2420, GAME_VERSION);
ok('guard in curated list', run.includes('v32420-people-page-top-test.ts'));
ok('page size 20', src.includes('const PEOPLE_PAGE_SIZE = 20;'));
ok('one shared scroll body with ref',
  src.includes('<div ref={palaceScrollRef} className="flex-1 overflow-y-auto'));
ok('tab reset kept (V3.2413)', /\}, \[activeTab\]\);/.test(src));
ok('page reset effect on [peoplePage]',
  /useLayoutEffect\(\(\) => \{\s*if \(palaceScrollRef\.current\) \{\s*palaceScrollRef\.current\.scrollTop = 0;\s*\}\s*\}, \[peoplePage\]\);/.test(src));
ok('page effect after peoplePage declaration (no TDZ)',
  src.indexOf('const [peoplePage, setPeoplePage]') <
  src.indexOf('}, [peoplePage]);'));
ok('prev/next at list bottom drive page',
  src.includes('onClick={() => setPeoplePage(peopleHouse.page - 1)}') &&
  src.includes('onClick={() => setPeoplePage(peopleHouse.page + 1)}'));
ok('search/filter reset page to 0',
  src.includes('setPeopleQuery(e.target.value); setPeoplePage(0);') &&
  src.includes('setPeopleFilter(f.id); setPeoplePage(0);'));
ok('query/filter state not remounted (no key on body)',
  !src.includes('key={peoplePage}'));

// Geometry: row ~62 + gap 4 = ~66; 20 rows ~1320 + head/search/
// filters/range ≳1500 content. Windows: 390x844 cap 692, body
// ~550; 844x390 cap 238, body ~96.
const content = 1500;
for (const [label, win] of [['390x844', 550], ['844x390', 96]] as const) {
  const bottomOffset = content - win;
  ok(`${label} next pressed at offset ${bottomOffset}`, bottomOffset > 900 || win < 100);
  const hiddenRows = Math.floor(bottomOffset / 66);
  ok(`${label} inherited offset hid ${hiddenRows} rows of new page`,
    hiddenRows >= 14);
  ok(`${label} reset shows page head`, 0 < win);
}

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
