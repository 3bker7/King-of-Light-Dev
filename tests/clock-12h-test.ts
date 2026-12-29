// Noor Al-Shaab — R8 CLOCK 12-HOUR FORMAT (owner ruling 2026-12-05 22:17, decision 114)
// Failing-first probe: every surface that renders game time must read 12-hour
// with Arabic صباحًا/مساءً markers (V3.718). Midnight -> 12:00 صباحًا, noon -> 12:00 مساءً,
// 13:00 -> 1:00 مساءً, 23:00 -> 11:00 مساءً. No 0:00 or 13:00 may leak anywhere.
// Run: bun tests/clock-12h-test.ts
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// Path of a file inside the game checkout the tests run against:
// tests/ live inside the checkout; paths are relative to the repo root.
const repoPath = (rel: string) => fileURLToPath(new URL(`../${rel}`, import.meta.url));
import { createFreshGameState } from '../src/game/gameState';
import {
  CLOCK_CONSTANTS,
  formatClock,
  minuteOfDayOf,
} from '../src/game/clock';
import { getNextPrayer, getPrayerTimesForDay } from '../src/game/prayer';
import {
  formatCitizenScheduleLineAr,
  SCHEDULE_CONSTANTS,
} from '../src/game/schedules';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

// Independent 12-hour oracle (written from the ruling, not from formatClock).
function oracle12h(minuteOfDay: number): string {
  const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const h24 = Math.floor(m / 60);
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mm = String(m % 60).padStart(2, '0');
  return `${h12}:${mm} ${h24 < 12 ? 'صباحًا' : 'مساءً'}`;
}

// 1. Day-boundary table — the ruling's own examples, plus the edges around them.
const boundary: Array<[number, string]> = [
  [0, '12:00 صباحًا'],
  [1, '12:01 صباحًا'],
  [60, '1:00 صباحًا'],
  [300, '5:00 صباحًا'],
  [360, '6:00 صباحًا'],
  [480, '8:00 صباحًا'],
  [719, '11:59 صباحًا'],
  [720, '12:00 مساءً'],
  [721, '12:01 مساءً'],
  [780, '1:00 مساءً'],
  [875, '2:35 مساءً'],
  [1080, '6:00 مساءً'],
  [1320, '10:00 مساءً'],
  [1380, '11:00 مساءً'],
  [1439, '11:59 مساءً'],
];
for (const [minute, expected] of boundary) {
  check(
    `formatClock(${minute}) = ${expected}`,
    formatClock(minute) === expected,
    `got ${formatClock(minute)}`
  );
}

// 2. Exhaustive sweep: every minute of the day matches the oracle —
// no 0:00, no 13:00..23:00, no missing marker, anywhere in the day.
{
  let bad = 0;
  let firstBad = '';
  for (let m = 0; m < 1440; m++) {
    if (formatClock(m) !== oracle12h(m)) {
      bad++;
      if (!firstBad) firstBad = `${m} -> ${formatClock(m)} (want ${oracle12h(m)})`;
    }
  }
  check('all 1440 minutes match the 12-hour oracle', bad === 0, firstBad || `${bad} mismatches`);
  const leaked = Array.from({ length: 1440 }, (_, m) => formatClock(m)).filter((s) =>
    /(^|\D)(0\d|1[3-9]|2[0-3]):[0-5]\d(\D|$)/.test(s)
  );
  check('no 24-hour hour leaks in any rendered minute', leaked.length === 0, leaked.slice(0, 3).join(', '));
}

// 3. Header surface (TopBar): the clock text is formatClock(minuteOfDayOf(state)).
{
  const atMinute = (minute: number) => {
    const s: any = createFreshGameState(1_000_000);
    s.clock = { secondsOfDay: minute * 60, totalGameSeconds: ((minute * 60 - 8 * 3600) + 86400) % 86400 }; // V3.2771 one-clock invariant
    return s;
  };
  for (const [minute, expected] of [[0, '12:00 صباحًا'], [720, '12:00 مساءً'], [780, '1:00 مساءً'], [1380, '11:00 مساءً']] as const) {
    const st = atMinute(minute);
    check(
      `header clock at minute ${minute} = ${expected}`,
      formatClock(minuteOfDayOf(st)) === expected,
      `got ${formatClock(minuteOfDayOf(st))}`
    );
  }
  // The next-prayer line in the header tooltip is the same shared formatter.
  const st = atMinute(700);
  const next = getNextPrayer(st);
  check(
    'header next-prayer time is 12-hour',
    formatClock(next.minute) === oracle12h(next.minute),
    `got ${formatClock(next.minute)}`
  );
}

// 4. Inspector prayer grid + timing line (sunrise / sunset are game times too).
{
  const st: any = createFreshGameState(1_000_000);
  for (const day of [1, 100, 200]) {
    const s2 = { ...st, day };
    const times = getPrayerTimesForDay(s2);
    check(
      `prayer grid day ${day}: all 5 times 12-hour`,
      times.every((p) => formatClock(p.minute) === oracle12h(p.minute)),
      times.map((p) => `${p.nameAr} ${formatClock(p.minute)}`).join(', ')
    );
  }
  check(
    'inspector sunrise reads 6:00 صباحًا',
    formatClock(CLOCK_CONSTANTS.SUNRISE_MINUTE) === '6:00 صباحًا',
    `got ${formatClock(CLOCK_CONSTANTS.SUNRISE_MINUTE)}`
  );
  check(
    'inspector sunset reads 6:00 مساءً',
    formatClock(CLOCK_CONSTANTS.SUNSET_MINUTE) === '6:00 مساءً',
    `got ${formatClock(CLOCK_CONSTANTS.SUNSET_MINUTE)}`
  );
}

// 5. Citizen schedule lines (CitizenCard "جدوله اليوم" via schedules.ts).
{
  const rawBase: any = createFreshGameState(1_000_000);
  const themeByCubeId: Record<number, string> = { 118: 'bakery', 129: 'quarry' };
  const base: any = {
    ...rawBase,
    cubes: rawBase.cubes.map((c: any) => (themeByCubeId[c.id] ? { ...c, owner: 'player', themeId: themeByCubeId[c.id], secondThemeId: null } : c)),
  };
  const TM = base.totalMonths;
  const atMinute = (st: any, minute: number) => ({ ...st, clock: { secondsOfDay: minute * 60, totalGameSeconds: ((minute * 60 - 8 * 3600) + 86400) % 86400 } });
  const mkCit = (id: number, patch: any): any => ({
    ...base.citizens[0], id, householdId: 9000 + id, spouseId: null,
    birthMonth: TM - 30, jobCubeId: null, jobThemeId: null, ...patch,
  });
  const baker = mkCit(201, { jobCubeId: 118, jobSlot: 0, jobThemeId: 'bakery' });
  const quarryman = mkCit(203, { jobCubeId: 129, jobSlot: 0, jobThemeId: 'quarry' });
  base.citizens = [...base.citizens, baker, quarryman];
  const has24h = (s: string) => /(^|\D)(0\d|1[3-9]|2[0-3]):[0-5]\d(\D|$)/.test(s);
  const has12h = (s: string) => /\b(1[0-2]|[1-9]):[0-5]\d (صباحًا|مساءً)/.test(s);
  const line1 = formatCitizenScheduleLineAr(baker, atMinute(base, 420));
  check('baker schedule line at 07:00 carries a 12-hour time', has12h(line1) && !has24h(line1), line1);
  const line2 = formatCitizenScheduleLineAr(quarryman, atMinute(base, 720));
  check('day-worker schedule line at noon carries a 12-hour time', has12h(line2) && !has24h(line2), line2);
  const line3 = formatCitizenScheduleLineAr(baker, atMinute(base, 300));
  check('baker pre-shift line at 05:00 carries a 12-hour time', has12h(line3) && !has24h(line3), line3);
}

// 6. CitizenCard police guard range (05:00–22:00) goes through the same formatter.
check(
  'guard range opens 5:00 صباحًا',
  formatClock(SCHEDULE_CONSTANTS.SLEEP_END_MINUTE) === '5:00 صباحًا',
  `got ${formatClock(SCHEDULE_CONSTANTS.SLEEP_END_MINUTE)}`
);
check(
  'guard range closes 10:00 مساءً',
  formatClock(SCHEDULE_CONSTANTS.SLEEP_START_MINUTE) === '10:00 مساءً',
  `got ${formatClock(SCHEDULE_CONSTANTS.SLEEP_START_MINUTE)}`
);

// 7. No hand-written 24-hour clock literal may survive in a rendered surface.
// Comments (owner-amendment timestamps, shift-template notes) are stripped first;
// what remains must contain no HH:MM literal at all.
{
  const stripComments = (src: string) =>
    src
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/(^|[^\S\r\n])\/\/.*$/gm, '$1');
  const files = [
    'src/components/TopBar.tsx',
    'src/components/Inspector.tsx',
    'src/components/CitizenCard.tsx',
    'src/game/schedules.ts',
  ];
  for (const rel of files) {
    const src = stripComments(readFileSync(repoPath(rel), 'utf8'));
    const hits = src.match(/\b([01][0-9]|2[0-3]):[0-5][0-9]\b/g) ?? [];
    check(`no 24-hour literal left in ${rel}`, hits.length === 0, hits.slice(0, 5).join(', '));
  }
  const inspector = readFileSync(repoPath('src/components/Inspector.tsx'), 'utf8');
  check('inspector sunrise/sunset literal gone', !inspector.includes('الشروق 06:00') && !inspector.includes('الغروب 18:00'));
  const card = readFileSync(repoPath('src/components/CitizenCard.tsx'), 'utf8');
  check('citizen-card guard literal gone', !card.includes('05:00–22:00'));
}

console.log(`\n==== CLOCK-12H RESULT: ${pass} passed, ${fail} failed ====`);
