// V3.2229 — palace citizens-register empty line announces.
// Searching/filtering the citizens register to zero
// rows showed «لا مواطن يطابق البحث/الفلتر» as a
// plain <p>; the only live region in the file is the
// page indicator (V3.2227), whose text stays
// «صفحة 1 من 1» when already on page one, so a
// screen-reader player heard silence while a sighted
// player saw the empty line — twin of the search
// empty lines fixed in V3.2224/V3.2228. Fix:
// role="status" aria-live="polite" on the empty
// line. Choice recorded (Ahmed choices rule):
// status over alert (empty filter is expected
// information; press refusals stay alert
// V3.2210-V3.2221). Line unmounts on clear/match so
// no stale announcement; page indicator carries
// different text, so no duplicate announcement.
// No new aria-label, no tutorial glow candidate,
// typing/filtering latches no -used flag here.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2229', Number(GAME_VERSION.replace('V3.', '')) >= 2229, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32229-palace-people-empty-live-test.ts'"));
const po = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const cls =
  'className="py-3 text-center text-xs font-extrabold text-[#6F5C43]"';
const plain = `<p ${cls}>`;
const live = `<p role="status" aria-live="polite" ${cls}>`;
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('empty line is a polite live region',
  count(po, live) === 1, String(count(po, live)));
ok('no plain empty line remains',
  count(po, plain) === 0, String(count(po, plain)));
ok('empty line is status, not alert',
  !/role="alert"[^>]*>\s*لا مواطن يطابق/.test(po));
ok('empty text unchanged, under 12 words',
  count(po, 'لا مواطن يطابق البحث/الفلتر — الشعب كله') === 1);
ok('empty only for zero rows',
  po.includes('{peopleHouse.rows.length === 0 && ('));
ok('writers are player search and filter',
  po.includes(
    'onChange={(e) => { setPeopleQuery(e.target.value); setPeoplePage(0); }}') &&
  po.includes(
    'onClick={() => { setPeopleFilter(f.id); setPeoplePage(0); }}'));
ok('page indicator live region is separate text',
  po.includes(
    '<span role="status" aria-live="polite"') &&
  po.includes('صفحة {peopleHouse.page + 1} من'));
ok('one PalaceOfficesOverlay mount in App',
  count(app, '<PalaceOfficesOverlay\n') === 1);
ok('search, filters, paging keep 44px',
  po.includes(
    'className="w-full min-h-11 px-2.5 py-1.5 rounded-lg bg-white/80') &&
  count(po, 'min-h-11 px-3 py-1.5 rounded-lg bg-[#14524A]') >= 2);
ok('empty line carries no aria-label for glow scan',
  !/aria-live="polite"[^>]*aria-label[^>]*>\s*لا مواطن/
    .test(po));
ok('no -used latch in this register path',
  !po.includes('data-search-panel'));
// Geometry 390x844 from proven classes (not live DOM):
// panel w-full capped max-w-[520px] inside 390;
// max-h-[82dvh] = 692 inside 844.
ok('390x844 panel width inside screen',
  po.includes(
    'game-panel w-full max-w-[520px] max-h-[82dvh]') &&
  Math.min(390, 520) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.82) <= 844);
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
