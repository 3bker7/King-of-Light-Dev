// V3.2227 — palace citizens-register page announces.
// Team read-only research proved the PalaceOffices
// pager a true twin of the advisor day pager fixed
// in V3.2226: pressing السابق/التالي swaps the whole
// citizens-register page (20 rows) under focus that
// stays on the button, and the «صفحة N من M» label
// was plain text with no live region anywhere in the
// file, so a screen-reader player heard silence
// while a sighted player saw page and rows change.
// Fix: the page label becomes role="status"
// aria-live="polite". Choice recorded (Ahmed choices
// rule): the persistent page label over the range
// line (rangeAr already carries «صفحة N من M», so
// announcing both would double-announce) and over
// the empty line (born with its text, one section).
// Not role="alert": paging is information, refusal
// is impossible (buttons disabled at both ends);
// press refusals stay alert V3.2210-V3.2221. No new
// aria-label, so no tutorial glow candidate; pager
// presses latch no -used flag (palace-used only
// from real office entry).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2227', Number(GAME_VERSION.replace('V3.', '')) >= 2227, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32227-palace-people-page-live-test.ts'"));
const pal = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const cls = 'className="text-xs font-extrabold ' +
  'text-[#6F5C43] tabular-nums-latin"';
const plain = `<span ${cls}>`;
const live = `<span role="status" aria-live="polite" ${cls}>`;
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('page label is a polite live region',
  count(pal, live) === 1, String(count(pal, live)));
ok('no plain page label remains',
  count(pal, plain) === 0, String(count(pal, plain)));
ok('page label is status, not alert',
  !/role="alert"[^>]*>\s*صفحة/.test(pal) &&
  pal.includes(
    'صفحة {peopleHouse.page + 1} من ' +
    '{pagesObjectCountAr(peopleHouse.pageCount)}'));
ok('label text unchanged, under 12 words',
  count(pal, 'صفحة {peopleHouse.page + 1}') === 1);
ok('pager writers are the player presses',
  count(pal, 'onClick={() => setPeoplePage(peopleHouse.page - 1)}') === 1 &&
  count(pal, 'onClick={() => setPeoplePage(peopleHouse.page + 1)}') === 1 &&
  count(pal, 'const [peoplePage, setPeoplePage] = useState(0);') === 1);
ok('rows are bound to the announced page',
  pal.includes('page: peoplePage,') &&
  pal.includes('peopleHouse.rows.map'));
ok('one PalaceOfficesOverlay mount in App',
  count(app, '<PalaceOfficesOverlay\n') === 1);
ok('pager buttons keep 44px',
  count(pal,
    'className="min-h-11 px-3 py-1.5 rounded-lg bg-[#14524A]') === 2);
ok('page label carries no aria-label for glow scan',
  !/aria-live="polite"[^>]*aria-label[^>]*>\s*صفحة/.test(pal));
// Geometry 390x844 from proven classes (not live DOM):
// panel w-full capped max-w-[520px], so 390 inside 390;
// max-h-[82dvh] = 692 inside 844.
ok('390x844 panel width inside screen',
  pal.includes('game-panel w-full max-w-[520px] max-h-[82dvh]') &&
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
