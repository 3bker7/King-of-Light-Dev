// V3.2225 — objectives empty line announces politely.
// The empty line in the goals panel (Objectives.tsx
// ~:243) was a plain li with no live region: a
// screen-reader player switching tab/filter to an
// empty view heard silence, while a sighted player
// saw «مفيش أهداف هنا دلوقتي». One mount (App.tsx
// renders Objectives once), writers are the player's
// own tab/filter presses (visibleTabCards from
// tabCards + goalCardMatchesFilter), the line mounts
// only when the visible list is empty and unmounts
// as soon as a card exists, so no stale announce;
// goal cards carry no live role, so no double
// announce. Choice recorded (Ahmed choices rule):
// aria-live="polite" only, NOT role="status" — the
// element is an li inside a ul, and role="status"
// would override its listitem semantics (status is
// not an allowed role on li); aria-live alone keeps
// the list item and adds the polite live region.
// Not role="alert": an empty filter view is
// information, not a refusal (press refusals stay
// alert V3.2210-V3.2221), mirroring search-empty
// V3.2224. No new aria-label, so no tutorial glow
// candidate; tab/filter presses keep their own
// objectives-used latch path, unchanged.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2225', Number(GAME_VERSION.replace('V3.', '')) >= 2225, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32225-objectives-empty-live-test.ts'"));
const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const cls = 'className="rounded-2xl border ' +
  'border-[#E8D9B5] bg-[#FDF8EC] px-3 py-3 ' +
  'text-center text-xs font-extrabold text-[#6F5C43]"';
const plain = `<li ${cls}>مفيش أهداف هنا دلوقتي</li>`;
const live = `<li aria-live="polite" ${cls}>` +
  'مفيش أهداف هنا دلوقتي</li>';
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('empty line is a polite live region',
  count(obj, live) === 1, String(count(obj, live)));
ok('no plain empty line remains',
  count(obj, plain) === 0, String(count(obj, plain)));
ok('empty line keeps listitem, no status/alert role',
  !/role="(status|alert)"[^>]*>مفيش أهداف/.test(obj) &&
  obj.includes('<ul className="space-y-1.5 pb-2">'));
ok('text unchanged, under 12 words',
  obj.includes('مفيش أهداف هنا دلوقتي</li>'));
ok('mounts only when visible list is empty',
  count(obj, '{visibleTabCards.length === 0 && (') === 1);
ok('writers are real tab and filter state',
  count(obj, 'const tabCards = goalCards.filter(' +
    '(c) => c.period === tab);') === 1 &&
  count(obj, 'const visibleTabCards = tabCards.filter(' +
    '(c) => goalCardMatchesFilter(c, goalFilter));') === 1 &&
  count(obj, "onClick={() => { setTab(id); setGoalFilter('all'); }}") === 1 &&
  count(obj, 'setGoalFilter(f.id);') === 1);
ok('one Objectives mount in App',
  count(app, '<Objectives\n') === 1);
ok('tabs and filters keep 44px',
  obj.includes('className={`min-h-[44px] rounded-xl border') &&
  obj.includes('className={`min-h-11 flex-1 rounded-2xl border'));
ok('empty line carries no aria-label for glow scan',
  !/aria-live="polite"[^>]*aria-label[^>]*>مفيش/.test(obj));
// Geometry 390x844 from proven classes (not live DOM):
// panel w-[340px] capped at calc(100vw-24px)=366, so
// 340 inside 390; phone portrait top 210 + max-h
// calc(100dvh-286px)=558 gives 768, 12 above the 64px dock (V3.2310).
ok('390x844 panel width inside screen',
  obj.includes('w-[340px] max-w-[calc(100vw-24px)]') &&
  Math.min(340, 390 - 24) <= 390);
ok('390x844 panel height inside screen',
  obj.includes('max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]') &&
  obj.includes('max-sm:portrait:max-h-[calc(100dvh-var(--scene-top,158px)-128px)]') &&
  210 + (844 - 286) <= 844 - 64 - 12);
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
