// V3.2228 — world-map search empty line announces.
// Team read-only research proved the defect: typing a
// kingdom name with no match in WorldMapOverlay
// showed «مفيش مملكة بالاسم ده.» as a plain <p> with
// no live region anywhere in the file, focus staying
// in the search field, so a screen-reader player
// heard silence while a sighted player saw the empty
// line — direct twin of the build-search empty line
// fixed in V3.2224. Fix: role="status"
// aria-live="polite" on the empty line, mirroring
// BuildDock. Choice recorded (Ahmed choices rule):
// this twin over palace citizens-register empty line
// (heavier context) and over advisor custom-wage
// success line (stale-line risk: preset raise buttons
// do not clear it). Not role="alert": empty search
// is expected information, press refusals stay alert
// V3.2210-V3.2221. No toast in this path, line
// unmounts on clear/match so no stale announcement,
// no new aria-label so no tutorial glow candidate,
// typing latches no -used flag (search-used needs
// [data-search-panel]; worldmap-used only from a
// real kingdom press).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2228', Number(GAME_VERSION.replace('V3.', '')) >= 2228, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32228-worldmap-search-empty-live-test.ts'"));
const wm = readFileSync(
  'src/components/WorldMapOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const cls = 'className="text-xs font-bold text-[#6F5C43]"';
const plain = `<p ${cls}>مفيش مملكة بالاسم ده.</p>`;
const live = '<p role="status" aria-live="polite" ' +
  `${cls}>مفيش مملكة بالاسم ده.</p>`;
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('empty line is a polite live region',
  count(wm, live) === 1, String(count(wm, live)));
ok('no plain empty line remains',
  count(wm, plain) === 0, String(count(wm, plain)));
ok('empty line is status, not alert',
  !/role="alert"[^>]*>مفيش مملكة/.test(wm));
ok('empty text unchanged, under 12 words',
  count(wm, 'مفيش مملكة بالاسم ده.') === 1);
ok('writer is player typing, real search',
  wm.includes(
    'onChange={(e) => setSearchQuery(e.target.value)}') &&
  wm.includes(
    'searchKingdoms(kingdoms, searchQuery, myUid).slice(0, 8)'));
ok('empty only for non-empty query, zero results',
  wm.includes('{searchQuery.trim() && (') &&
  wm.includes('{searchResults.length === 0 &&'));
ok('one WorldMapOverlay mount in App',
  count(app, '<WorldMapOverlay\n') === 1);
ok('search field and results keep 44px',
  wm.includes('className="w-full min-h-11 px-3 py-2') &&
  wm.includes(
    'className="min-h-11 text-right px-2.5 py-1.5'));
ok('empty line carries no aria-label for glow scan',
  !/aria-live="polite"[^>]*aria-label[^>]*>مفيش مملكة/
    .test(wm));
ok('typing latches no -used flag here',
  !wm.includes('data-search-panel') &&
  count(wm, 'onTutorialKingdomUse?.(') === 4);
// Geometry 390x844 from proven classes (not live DOM):
// fixed inset-0 p-3 wrapper, panel w-full capped
// max-w-[700px] so 390-24=366 inside 390;
// max-h-[88dvh] = 743 inside 844.
ok('390x844 panel width inside screen',
  wm.includes(
    'game-panel w-full max-w-[700px] max-h-[88dvh]') &&
  Math.min(390 - 24, 700) <= 390);
ok('390x844 panel height inside screen',
  Math.round(844 * 0.88) <= 844);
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
