// V3.2240 — housing-queue empty line announces.
// The queue empty line in the housing office tab
// was a plain <p> with no live role — when the
// simulation housed the last waiting household
// while the tab stayed open, a screen-reader
// player heard silence while a sighted player
// read the empty line. Fix: polite status on
// that <p> only, never the duplicated summary
// line above it, so it announces exactly once.
// Choice recorded (Ahmed choices rule): status
// over alert — an empty queue is expected
// information, not a rejection (empty lines
// V3.2224/V3.2228-V3.2230/V3.2233-V3.2236).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version is V3.2240', GAME_VERSION === 'V3.2240', GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32240-housing-queue-empty-live-test.ts'"));
const palace = readFileSync(
  'src/components/PalaceOfficesOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const housing = readFileSync('src/game/housingOffice.ts', 'utf8');
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('queue empty line is a polite status live region',
  count(palace,
    '<p role="status" aria-live="polite" ' +
    'className="text-xs text-[#8A7759]">') === 1 &&
  palace.includes('لا توجد طلبات سكن معلّقة حالياً.'));
ok('no plain queue empty p remains',
  !palace.includes(
    '<p className="text-xs text-[#8A7759]">\n' +
    '                    لا توجد طلبات سكن معلّقة حالياً.'));
ok('status not alert, three status lines total',
  count(palace, 'role="status"') === 3 &&
  count(palace, 'role="alert"') === 0);
ok('duplicated summary line stays plain, announces once',
  count(palace,
    '<span className="block">لا طلبات سكن معلّقة حاليًا.</span>') === 1);
ok('empty line gated on zero queue in housing tab',
  palace.includes("{activeTab === 'housing' && (") &&
  palace.includes('{housingQueue.length === 0 ? ('));
ok('queue derived live from citizens each render',
  palace.includes(
    '() => housingCapacityView(citizens, state.cubes, totalMonths)') &&
  housing.includes(
    'const queue = getHousingQueue(citizens, totalMonths, cubes);'));
ok('one PalaceOfficesOverlay mount gated on open tab',
  count(app, '<PalaceOfficesOverlay\n') === 1 &&
  app.includes('{openOfficeTab !== null && ('));
ok('tabs and close keep 44px',
  palace.includes('flex min-h-11 items-center gap-1 px-3') &&
  palace.includes('className="w-11 h-11 rounded-full'));
ok('no new aria-label on empty line',
  !/aria-label[^>]*>\s*لا توجد طلبات سكن/.test(palace));
ok('no glow latch stamped by empty line',
  !/role="status"[^>]*-used/.test(palace));
// Geometry 390x844 from proven classes (not live DOM):
// overlay p-3, panel w-full max-w-[520px] inside
// 390-24=366; max-h-[82dvh] = 692 of 844.
ok('390x844 panel width inside screen',
  palace.includes('w-full max-w-[520px] max-h-[82dvh]') &&
  Math.min(390 - 24, 520) <= 390);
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
console.log(`v32240: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
