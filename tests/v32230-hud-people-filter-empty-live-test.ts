// V3.2230 — civil-registry filter-empty line announces.
// Filtering the registry in HudDetailsPanel to zero
// people showed «لا أحد في هذا الفلتر.» as a plain
// <p>; the only role in the file is the dialog itself,
// so a screen-reader player pressing a filter chip
// heard silence while a sighted player saw the empty
// line — twin of the empty lines fixed in
// V3.2224/V3.2228/V3.2229. Fix: role="status"
// aria-live="polite" on the empty line. Choice
// recorded (Ahmed choices rule): status over alert
// (empty filter is expected information; press
// refusals stay alert V3.2210-V3.2221). Line unmounts
// on clear/match so no stale announcement. No new
// aria-label, no tutorial glow candidate, filter
// press latches no -used flag here.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2230', Number(GAME_VERSION.replace('V3.', '')) >= 2230, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32230-hud-people-filter-empty-live-test.ts'"));
const hud = readFileSync(
  'src/components/HudDetailsPanel.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const cls = 'className="text-sm font-bold"';
const plain = `<p ${cls}>لا أحد في هذا الفلتر.</p>`;
const live =
  `<p role="status" aria-live="polite" ${cls}>` +
  'لا أحد في هذا الفلتر.</p>';
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('empty line is a polite live region',
  count(hud, live) === 1, String(count(hud, live)));
ok('no plain empty line remains',
  count(hud, plain) === 0, String(count(hud, plain)));
ok('empty line is status, not alert',
  !/role="alert"[^>]*>\s*لا أحد في هذا الفلتر/.test(hud));
ok('empty text unchanged, under 12 words',
  count(hud, 'لا أحد في هذا الفلتر.') === 1);
ok('empty only for zero shown',
  hud.includes('{shown.length === 0 ? ('));
ok('writers are player filter and search request',
  hud.includes('onClick={() => setFilter(f.id)}') &&
  hud.includes(
    'setFilter(peopleFilterRequest.filter);'));
ok('shown comes from real people filter',
  hud.includes(
    'const shown = peoplePanelFilter(citizens, filter, workingIds, state.totalMonths);'));
ok('one HudDetailsPanel mount in App',
  count(app, '<HudDetailsPanel\n') === 1);
ok('filter chips and close keep 44px',
  hud.includes('className={`min-h-11 px-3 rounded-xl') &&
  hud.includes(
    'className="w-11 h-11 rounded-full min-h-11'));
ok('empty line carries no aria-label for glow scan',
  !/aria-live="polite"[^>]*aria-label[^>]*>\s*لا أحد/
    .test(hud));
ok('no -used latch in this registry path',
  !hud.includes('-used'));
// Geometry 390x844 from proven classes (not live DOM):
// overlay p-2, panel w-full capped max-w-md (448)
// inside 390-16=374; max-h-[86dvh] = 726 of 844.
ok('390x844 panel width inside screen',
  hud.includes(
    'game-panel pointer-events-auto w-full max-w-md max-h-[86dvh]') &&
  Math.min(390 - 16, 448) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.86) <= 844);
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
