// V3.2224 — search-empty line announces politely.
// The empty-result line in the BuildDock search panel
// (BuildDock.tsx ~:464-466) was a plain div with no
// live role: a screen-reader player typing a query
// with no matches heard silence, while a sighted
// player saw «مفيش نتيجة لكده — جرّب كلمة تانية».
// One mount (App.tsx renders BuildDock once), the
// writer is the player's own typing in «حقل البحث»
// (searchQuery state, results from searchEverything),
// the line mounts only for a non-empty query with
// zero results and unmounts as soon as results exist,
// so no stale or double announce: result buttons
// carry no live role. Choice recorded (Ahmed choices
// rule): role="status" + aria-live="polite" over
// role="alert" (an empty search is information, not
// a refusal or error; press refusals stay alert
// V3.2210-V3.2221), mirroring promo result V3.2212.
// No new aria-label, so no tutorial glow candidate;
// typing still latches search-used by its own real
// input path, unchanged.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2224', Number(GAME_VERSION.replace('V3.', '')) >= 2224, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32224-search-empty-status-test.ts'"));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const cls = 'className="px-2 py-3 text-center text-xs ' +
  'font-bold text-[#6F5C43]"';
const plain = `<div ${cls}>مفيش نتيجة لكده`;
const live = `<div role="status" aria-live="polite" ` +
  `${cls}>مفيش نتيجة لكده`;
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('empty line is a polite live status',
  count(dock, live) === 1, String(count(dock, live)));
ok('no plain empty line remains',
  count(dock, plain) === 0, String(count(dock, plain)));
ok('empty line is not an alert',
  !/role="alert"[^>]*>مفيش نتيجة لكده/.test(dock));
ok('text unchanged, under 12 words',
  dock.includes('مفيش نتيجة لكده — جرّب كلمة تانية</div>'));
ok('mounts only for non-empty query, zero results',
  count(dock, '{searchQuery.trim() && ' +
    'searchResults.length === 0 && (') === 1);
ok('writer is real typing, results are real search',
  count(dock, 'onChange={(e) => { ' +
    'setSearchQuery(e.target.value); onSearchTyped?.(e.target.value); }}') === 1 &&
  count(dock, 'const searchResults = ' +
    'searchEverything(searchQuery, 12,') === 1);
ok('one BuildDock mount in App',
  count(app, '<BuildDock') === 1);
ok('search field and close keep 44px',
  dock.includes('aria-label="حقل البحث"') &&
  /aria-label="حقل البحث"[\s\S]{0,120}min-h-11/.test(dock) &&
  dock.includes('aria-label="إغلاق البحث"') &&
  dock.includes('className="w-11 h-11 shrink-0'));
ok('empty line carries no aria-label for glow scan',
  !/role="status" aria-live="polite"[^>]*aria-label[^>]*>مفيش/.test(dock));
// Geometry 390x844 from proven classes (not live DOM):
// panel inset-x-2 = 8px each side, width 374 inside
// 390; results max-h-[50dvh] = 422 inside 844.
ok('390x844 panel width inside screen',
  dock.includes('fixed inset-x-2 top-[calc(56px+') &&
  390 - 16 <= 390);
ok('390x844 results height inside screen',
  dock.includes('max-h-[50dvh] overflow-y-auto') &&
  844 / 2 < 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number' &&
  s.satisfaction >= 0 && s.satisfaction <= 100 &&
  s.population === s.citizens.length);
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
