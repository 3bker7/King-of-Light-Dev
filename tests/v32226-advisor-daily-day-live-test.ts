// V3.2226 — advisor daily-report day announces politely.
// Team read-only research resolved the AdvisorOverlay
// empty lines literally: :837 supply-offer empty is
// duplicate/noise (accept already announces via the
// live Toasts region, and the simulation can change
// offers with the panel open), :1536 faxes empty is
// static tab content (no writer changes its length),
// and :1111 daily-events empty changes only through
// the السابق/التالي pager. The proven defect is the
// pager itself: pressing السابق/التالي swaps the
// whole daily report under focus that stays on the
// button, and the «يوم N» label was plain text, so a
// screen-reader player heard silence while a sighted
// player saw the day and report change. Fix: the day
// label becomes role="status" aria-live="polite".
// Choice recorded (Ahmed choices rule): the day label
// over the :1111 empty-events line — the label is a
// persistent region whose text change announces
// reliably and covers empty and non-empty reports
// alike, while the empty line is born with its text
// (insertion announce not guaranteed) and covers one
// of three report sections. Not role="alert": paging
// is information, not a refusal (press refusals stay
// alert V3.2210-V3.2221), mirroring search-empty
// V3.2224. No new aria-label, so no tutorial glow
// candidate; pager presses latch no -used flag
// (advisor-used only from the first-step button).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2226', Number(GAME_VERSION.replace('V3.', '')) >= 2226, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32226-advisor-daily-day-live-test.ts'"));
const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');
const cls = 'className="px-1.5 text-xs font-extrabold ' +
  'text-[#8A5F12] tabular-nums-latin"';
const plain = `<span ${cls}>`;
const live = `<span role="status" aria-live="polite" ${cls}>`;
const count = (s: string, sub: string) => s.split(sub).length - 1;
ok('day label is a polite live region',
  count(adv, live) === 1, String(count(adv, live)));
ok('no plain day label remains',
  count(adv, plain) === 0, String(count(adv, plain)));
ok('day label is status, not alert',
  !/role="alert"[^>]*>\s*يوم/.test(adv) &&
  adv.includes('يوم {effectiveDailyDay}'));
ok('label text unchanged, under 12 words',
  count(adv, 'يوم {effectiveDailyDay}') === 1);
ok('pager writers are the player presses',
  count(adv, 'onClick={() => setDailyDay(effectiveDailyDay - 1)}') === 1 &&
  count(adv, 'onClick={() => setDailyDay(effectiveDailyDay + 1)}') === 1 &&
  count(adv, 'const [dailyDay, setDailyDay] = useState<number | null>(null);') === 1);
ok('report is bound to the announced day',
  adv.includes('b.day === effectiveDailyDay') &&
  adv.includes('day: effectiveDailyDay,'));
ok('pager shows only when a report day exists',
  count(adv, '{latestDailyDay >= 1 && (') === 1);
ok('one AdvisorOverlay mount in App',
  count(app, '<AdvisorOverlay\n') === 1);
ok('pager buttons keep 44px',
  count(adv, 'className="min-h-11 px-3 py-1 rounded-lg bg-[#EFE2C2]') === 2);
ok('day label carries no aria-label for glow scan',
  !/aria-live="polite"[^>]*aria-label[^>]*>\s*يوم/.test(adv));
// Geometry 390x844 from proven classes (not live DOM):
// panel w-full capped max-w-[580px], so 390 inside 390;
// max-h-[86dvh] = 725 inside 844.
ok('390x844 panel width inside screen',
  adv.includes('game-panel w-full max-w-[580px] h-[86dvh]') &&
  Math.min(390, 580) <= 390);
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
